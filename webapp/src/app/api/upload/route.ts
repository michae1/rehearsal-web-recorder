import { NextRequest, NextResponse } from "next/server";
import { err } from "@/lib/api-helpers";
import { getAuthenticatedUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";
import {
  isValidWavBuffer,
  isValidFileSize,
  generateStoragePath,
} from "@/lib/utils/validation";
import { devUploadFile, devStoragePathToUrl } from "@/lib/dev-storage";

const STORAGE_BUCKET = "recordings";
const IS_DEV = process.env.NODE_ENV === "development";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) return err.unauthorized();

  // Parse multipart form data
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return err.badRequest("Expected multipart/form-data");
  }

  const file = formData.get("file");
  if (!file || !(file instanceof Blob)) {
    return err.badRequest("Missing or invalid 'file' field");
  }

  // Validate file size
  if (!isValidFileSize(file.size)) {
    return err.badRequest(`File exceeds maximum allowed size`);
  }

  // Read file as ArrayBuffer for WAV validation
  const arrayBuffer = await file.arrayBuffer();

  if (!isValidWavBuffer(arrayBuffer)) {
    return err.badRequest(
      "Recording appears corrupted. Please try recording again.",
    );
  }

  // Derive filename from the form field or use a generated name
  const originalName =
    (formData.get("filename") as string | null) ?? "recording.wav";

  // ── DEV MODE: local filesystem storage ──────────────────────────────────
  if (IS_DEV) {
    const filename = `${Date.now()}.wav`;
    const storagePath = await devUploadFile(filename, Buffer.from(arrayBuffer));
    const signedUrl = devStoragePathToUrl(storagePath); // /recordings/xxx.wav
    return NextResponse.json(
      { storagePath, filename: originalName, signedUrl },
      { status: 201 },
    );
  }
  // ────────────────────────────────────────────────────────────────────────

  const storagePath = generateStoragePath("wav");

  // Upload to Supabase Storage
  const supabase = createSupabaseAdminClient();
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, arrayBuffer, {
      contentType: "audio/wav",
      upsert: false,
    });

  if (uploadError) {
    const msg = uploadError.message.toLowerCase();
    if (msg.includes("quota") || msg.includes("limit")) {
      return NextResponse.json(
        {
          error:
            "Storage quota exceeded. Please delete older recordings or upgrade your plan.",
        },
        { status: 507 },
      );
    }
    console.error("Upload error:", uploadError.message);
    return err.internal(
      "Upload failed due to network error. Please try again.",
    );
  }

  // Generate a signed URL so the client can immediately start playback
  const { data: signedData, error: signedError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600);

  if (signedError || !signedData?.signedUrl) {
    console.error("Signed URL error:", signedError?.message);
    // Non-fatal: upload succeeded, just return path without URL
    return NextResponse.json(
      {
        storagePath: `${STORAGE_BUCKET}/${storagePath}`,
        filename: originalName,
        signedUrl: null,
      },
      { status: 201 },
    );
  }

  return NextResponse.json(
    {
      storagePath: `${STORAGE_BUCKET}/${storagePath}`,
      filename: originalName,
      signedUrl: signedData.signedUrl,
    },
    { status: 201 },
  );
}
