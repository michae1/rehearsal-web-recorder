export class MockMediaRecorder {
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstart: (() => void) | null = null;
  onstop: (() => void) | null = null;

  start() {
    this.onstart?.();
  }

  stop() {
    this.onstop?.();
    this.ondataavailable?.({ data: new Blob() });
  }

  requestData() {
    this.ondataavailable?.({ data: new Blob() });
  }
}

export const mockMediaStream = {
  getTracks: () => [],
  getAudioTracks: () => [],
  addTrack: () => {},
};

export const mockAudioContext = () => ({
  createGain: () => ({ gain: { value: 1, setValueAtTime: () => {} } }),
  createMediaStreamSource: () => ({ connect: () => {} }),
  close: async () => {},
});
