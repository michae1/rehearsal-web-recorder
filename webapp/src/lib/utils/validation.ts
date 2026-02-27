const WAV_RIFF_MAGIC = "RIFF";
const WAV_WAVE_MAGIC = "WAVE";

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
const MIN_FILE_SIZE_BYTES = 44; // WAV header minimum

/**
 * Verifies that the ArrayBuffer contains a valid WAV file header.
 */
export function isValidWavBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < MIN_FILE_SIZE_BYTES) return false;
  const view = new DataView(buffer);

  // Bytes 0-3: "RIFF"
  const riff = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  );
  // Bytes 8-11: "WAVE"
  const wave = String.fromCharCode(
    view.getUint8(8),
    view.getUint8(9),
    view.getUint8(10),
    view.getUint8(11),
  );

  return riff === WAV_RIFF_MAGIC && wave === WAV_WAVE_MAGIC;
}

/**
 * Validates a file size is within acceptable limits.
 */
export function isValidFileSize(bytes: number): boolean {
  return bytes >= MIN_FILE_SIZE_BYTES && bytes <= MAX_FILE_SIZE_BYTES;
}

/**
 * Generates a unique storage path for an uploaded recording.
 */
export function generateStoragePath(ext = "wav"): string {
  const timestamp = Date.now();
  const uuid = crypto.randomUUID();
  return `recordings/${timestamp}-${uuid}.${ext}`;
}
