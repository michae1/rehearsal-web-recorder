/**
 * WAV audio encoding utilities.
 * Converts raw PCM samples (Float32Array) to a valid WAV Blob.
 */

const WAV_HEADER_SIZE = 44;

/**
 * Encodes raw PCM float samples from a Web Audio API buffer into a 16-bit
 * mono WAV Blob. Multi-channel inputs are down-mixed by averaging.
 */
export function encodeWav(audioBuffer: AudioBuffer): Blob {
  const sampleRate = audioBuffer.sampleRate;
  const numChannels = audioBuffer.numberOfChannels;
  const numSamples = audioBuffer.length;

  // Down-mix to mono
  const pcm = new Float32Array(numSamples);
  for (let ch = 0; ch < numChannels; ch++) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < numSamples; i++) {
      pcm[i] += channelData[i];
    }
  }
  if (numChannels > 1) {
    for (let i = 0; i < numSamples; i++) pcm[i] /= numChannels;
  }

  // Convert float32 → int16 PCM
  const int16 = new Int16Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, pcm[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  const dataSize = int16.byteLength;
  const buffer = new ArrayBuffer(WAV_HEADER_SIZE + dataSize);
  const view = new DataView(buffer);

  writeWavHeader(view, {
    sampleRate,
    numChannels: 1,
    numSamples,
    bitsPerSample: 16,
  });

  // Write PCM samples
  const pcmOffset = WAV_HEADER_SIZE;
  const uint8 = new Uint8Array(buffer, pcmOffset);
  uint8.set(new Uint8Array(int16.buffer));

  return new Blob([buffer], { type: "audio/wav" });
}

interface WavHeaderOptions {
  sampleRate: number;
  numChannels: number;
  numSamples: number;
  bitsPerSample: number;
}

function writeWavHeader(view: DataView, opts: WavHeaderOptions): void {
  const { sampleRate, numChannels, numSamples, bitsPerSample } = opts;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);

  // RIFF header
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true); // ChunkSize
  writeString(view, 8, "WAVE");

  // fmt sub-chunk
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true); // Subchunk1Size (PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // data sub-chunk
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);
}

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}
