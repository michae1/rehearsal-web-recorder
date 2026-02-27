/**
 * Local filesystem storage for development mode.
 * Files are written to `public/recordings/` and served at `/recordings/<filename>`.
 *
 * storagePath convention: `local://recordings/<filename>`
 */
import * as fs from "fs/promises";
import * as path from "path";

const DEV_STORAGE_PREFIX = "local://";
const PUBLIC_DIR = path.join(process.cwd(), "public", "recordings");

export const isDevStoragePath = (p: string) => p.startsWith(DEV_STORAGE_PREFIX);

/** Convert a local:// storagePath to a public URL path. */
export function devStoragePathToUrl(storagePath: string): string {
  // local://recordings/abc.wav → /recordings/abc.wav
  return storagePath.slice(DEV_STORAGE_PREFIX.length - 1);
}

/** Save a buffer to local public dir. Returns the local:// storagePath. */
export async function devUploadFile(
  filename: string,
  buffer: Buffer | Uint8Array,
): Promise<string> {
  await fs.mkdir(PUBLIC_DIR, { recursive: true });
  const dest = path.join(PUBLIC_DIR, filename);
  await fs.writeFile(dest, buffer);
  return `${DEV_STORAGE_PREFIX}recordings/${filename}`;
}

/** Delete a file from local public dir. Silently ignores missing files. */
export async function devDeleteFile(storagePath: string): Promise<void> {
  const url = devStoragePathToUrl(storagePath); // /recordings/abc.wav
  const filename = path.basename(url);
  try {
    await fs.unlink(path.join(PUBLIC_DIR, filename));
  } catch {
    // file already gone – that's fine
  }
}
