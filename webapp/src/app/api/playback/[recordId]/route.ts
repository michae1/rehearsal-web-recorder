import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { err } from "@/lib/api-helpers";
import { getAuthenticatedUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { isDevStoragePath, devStoragePathToUrl } from "@/lib/dev-storage";

const STORAGE_BUCKET = "recordings";
/** Signed URLs expire after 1 hour (3600 seconds). */
const SIGNED_URL_TTL = 3600;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ recordId: string }> },
) {
  const user = await getAuthenticatedUser(req);
  if (!user) return err.unauthorized();

  const { recordId } = await params;

  // Verify the record exists and belongs to the user
  const record = await prisma.audioRecord.findUnique({
    where: { id: recordId },
  });
  if (!record) return err.notFound("Recording not found");
  if (record.userId !== user.id) return err.notFound("Recording not found");

  // ── DEV MODE: local filesystem storage ──────────────────────────────────
  if (isDevStoragePath(record.storagePath)) {
    const signedUrl = devStoragePathToUrl(record.storagePath);
    return NextResponse.json({
      signedUrl,
      expiresIn: SIGNED_URL_TTL,
      recordId,
    });
  }
  // ────────────────────────────────────────────────────────────────────────

  // Strip the bucket prefix if present in storagePath
  const objectPath = record.storagePath.startsWith(`${STORAGE_BUCKET}/`)
    ? record.storagePath.slice(STORAGE_BUCKET.length + 1)
    : record.storagePath;

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(objectPath, SIGNED_URL_TTL);

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("not found") || msg.includes("does not exist")) {
      return err.notFound("Recording file not found in storage");
    }
    console.error("Signed URL generation error:", error.message);
    return err.internal("Unable to load audio file. Please try again.");
  }

  return NextResponse.json({
    signedUrl: data.signedUrl,
    expiresIn: SIGNED_URL_TTL,
    recordId,
  });
}
