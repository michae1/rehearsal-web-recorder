import {
  generateStoragePath,
  isValidFileSize,
  isValidWavBuffer,
} from "@/lib/utils/validation";

// ─────────────────────────────── helpers ──────────────────────────────────
function buildWavHeader(dataBytes = 100): ArrayBuffer {
  // Minimal 44-byte WAV header followed by dummy audio data.
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  // "RIFF"
  view.setUint8(0, 0x52);
  view.setUint8(1, 0x49);
  view.setUint8(2, 0x46);
  view.setUint8(3, 0x46);
  // Chunk size (file size - 8)
  view.setUint32(4, 36 + dataBytes, true);
  // "WAVE"
  view.setUint8(8, 0x57);
  view.setUint8(9, 0x41);
  view.setUint8(10, 0x56);
  view.setUint8(11, 0x45);
  return buffer;
}

// ─────────────────────────────── isValidWavBuffer ─────────────────────────
describe("isValidWavBuffer", () => {
  it("returns true for a valid WAV header", () => {
    expect(isValidWavBuffer(buildWavHeader())).toBe(true);
  });

  it("returns false for an empty buffer", () => {
    expect(isValidWavBuffer(new ArrayBuffer(0))).toBe(false);
  });

  it("returns false for a buffer smaller than 44 bytes", () => {
    expect(isValidWavBuffer(new ArrayBuffer(10))).toBe(false);
  });

  it("returns false for a buffer with wrong RIFF magic", () => {
    const buf = buildWavHeader();
    const view = new DataView(buf);
    view.setUint8(0, 0x00); // corrupt first byte
    expect(isValidWavBuffer(buf)).toBe(false);
  });

  it("returns false for a buffer with wrong WAVE magic", () => {
    const buf = buildWavHeader();
    const view = new DataView(buf);
    view.setUint8(8, 0x00); // corrupt WAVE marker
    expect(isValidWavBuffer(buf)).toBe(false);
  });
});

// ─────────────────────────────── isValidFileSize ──────────────────────────
describe("isValidFileSize", () => {
  it("accepts a normal WAV file size", () => {
    expect(isValidFileSize(1_000_000)).toBe(true);
  });

  it("rejects a file that is too small (< 44 bytes)", () => {
    expect(isValidFileSize(10)).toBe(false);
  });

  it("accepts the minimum valid size (44 bytes)", () => {
    expect(isValidFileSize(44)).toBe(true);
  });

  it("accepts the maximum valid size (100 MB)", () => {
    expect(isValidFileSize(100 * 1024 * 1024)).toBe(true);
  });

  it("rejects a file larger than 100 MB", () => {
    expect(isValidFileSize(100 * 1024 * 1024 + 1)).toBe(false);
  });

  it("rejects 0 bytes", () => {
    expect(isValidFileSize(0)).toBe(false);
  });
});

// ─────────────────────────────── generateStoragePath ──────────────────────
describe("generateStoragePath", () => {
  it("returns a path starting with 'recordings/'", () => {
    expect(generateStoragePath()).toMatch(/^recordings\//);
  });

  it("ends with '.wav' by default", () => {
    expect(generateStoragePath()).toMatch(/\.wav$/);
  });

  it("uses the provided extension", () => {
    expect(generateStoragePath("mp3")).toMatch(/\.mp3$/);
  });

  it("generates unique paths on successive calls", () => {
    const a = generateStoragePath();
    const b = generateStoragePath();
    expect(a).not.toBe(b);
  });

  it("includes a timestamp and UUID in the filename", () => {
    const path = generateStoragePath();
    // Format: recordings/{timestamp}-{uuid}.wav
    expect(path).toMatch(
      /^recordings\/\d{13}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.wav$/,
    );
  });
});
