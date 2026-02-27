import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { err } from "@/lib/api-helpers";
import { getAuthenticatedUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { isDevStoragePath, devDeleteFile } from "@/lib/dev-storage";

const STORAGE_BUCKET = "recordings";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getAuthenticatedUser(req);
  if (!user) return err.unauthorized();

  const { id } = await params;

  // Verify record belongs to the authenticated user
  const record = await prisma.audioRecord.findUnique({ where: { id } });
  if (!record) return err.notFound("Recording not found");
  if (record.userId !== user.id) return err.notFound("Recording not found");

  // ── DEV MODE: local filesystem storage ──────────────────────────────────
  if (isDevStoragePath(record.storagePath)) {
    await devDeleteFile(record.storagePath);
    await prisma.audioRecord.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  }
  // ────────────────────────────────────────────────────────────────────────

  // Remove file from Supabase Storage
  const supabase = createSupabaseAdminClient();
  const storagePath = record.storagePath.startsWith(`${STORAGE_BUCKET}/`)
    ? record.storagePath.slice(STORAGE_BUCKET.length + 1)
    : record.storagePath;

  const { error: storageError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([storagePath]);

  if (storageError) {
    console.error("Storage deletion error:", storageError.message);
    return err.internal("Failed to delete recording. Please try again.");
  }

  // Remove metadata from database
  await prisma.audioRecord.delete({ where: { id } });

  return new NextResponse(null, { status: 204 });
}
