"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRecorder } from "@/hooks/useRecorder";

type UploadStatus = "idle" | "uploading" | "success" | "error";

const AUTO_DISCARD_SECONDS = 15;

const BAR_HEIGHTS = [
  0.25, 0.6, 0.4, 0.85, 0.35, 0.75, 0.5, 0.9, 0.3, 0.65, 1.0, 0.45, 0.7, 0.3,
  0.8, 0.55, 0.95, 0.4, 0.6, 0.25, 0.7, 0.5, 0.85, 0.35, 0.65, 0.9, 0.3, 0.5,
  0.75, 0.45,
];

export function RecordingPage() {
  const recorder = useRecorder();
  const {
    status,
    durationLabel,
    durationMs,
    error,
    audioUrl,
    audioBlob,
    cancel,
  } = recorder;

  const [uploadStatus, setUploadStatus] = useState<UploadStatus>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [countdown, setCountdown] = useState(AUTO_DISCARD_SECONDS);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearCountdown = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  const startCountdown = useCallback(() => {
    clearCountdown();
    setCountdown(AUTO_DISCARD_SECONDS);
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearCountdown();
          cancel();
          return AUTO_DISCARD_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
  }, [clearCountdown, cancel]);

  useEffect(() => {
    // defer updates to avoid triggering linter warning
    const id = setTimeout(() => {
      if (status === "stopped") {
        startCountdown();
      } else {
        clearCountdown();
        setCountdown(AUTO_DISCARD_SECONDS);
        if (status === "idle" || status === "recording") {
          setUploadStatus("idle");
          setUploadError(null);
        }
      }
    }, 0);
    return () => clearTimeout(id);
  }, [status, startCountdown, clearCountdown]);

  useEffect(() => () => clearCountdown(), [clearCountdown]);

  function handleAudioPlay() {
    clearCountdown();
  }
  function handleAudioPauseOrEnd() {
    if (status === "stopped" && uploadStatus === "idle") startCountdown();
  }

  async function handleUpload() {
    if (!audioBlob) return;
    clearCountdown();
    setUploadStatus("uploading");
    setUploadProgress(0);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append("file", audioBlob, "recording.wav");
      const filename = `recording-${Date.now()}.wav`;
      formData.append("filename", filename);

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/upload");
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable)
            setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            const data = JSON.parse(xhr.responseText) as {
              storagePath: string;
              filename: string;
            };
            fetch("/api/records", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                filename: data.filename,
                duration: durationMs,
                storagePath: data.storagePath,
              }),
            })
              .then(() => resolve())
              .catch(reject);
          } else if (xhr.status === 507) {
            reject(
              new Error(
                "Storage quota exceeded. Please delete older recordings.",
              ),
            );
          } else {
            reject(new Error("Upload failed. Please try again."));
          }
        };
        xhr.onerror = () =>
          reject(new Error("Upload failed. Please try again."));
        xhr.send(formData);
      });

      setUploadProgress(100);
      setUploadStatus("success");
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed.");
      setUploadStatus("error");
      if (status === "stopped") startCountdown();
    }
  }

  function handleDiscard() {
    clearCountdown();
    cancel();
    setUploadStatus("idle");
    setUploadError(null);
  }

  const isRecording = status === "recording";
  const isStopped = status === "stopped";
  const isRequesting = status === "requesting-permission";
  const isIdle = status === "idle";

  return (
    <div className="flex flex-col h-[100dvh] bg-black text-white select-none">
      {/* Top nav */}
      <div className="flex items-center justify-between px-5 pt-14 pb-4">
        <Link href="/records" className="text-[#0a84ff] text-base">
          \u0412\u0441\u0456 \u0437\u0430\u043f\u0438\u0441\u0438
        </Link>
        {isStopped && uploadStatus === "idle" && (
          <span className="text-xs text-[#8e8e93]">
            \u0410\u0432\u0442\u043e-\u0432\u0438\u0434\u0430\u043b\u0435\u043d\u043d\u044f
            \u0447\u0435\u0440\u0435\u0437 {countdown}\u0441
          </span>
        )}
        {!isStopped && <span className="w-24" />}
      </div>

      {/* Middle */}
      <div className="flex-1 flex flex-col items-center justify-center gap-10 px-6">
        {/* Timer */}
        <div className="text-[80px] leading-none font-light font-mono tracking-tight tabular-nums text-white">
          {durationLabel}
        </div>

        {/* Waveform */}
        {isRecording && (
          <div className="flex items-center gap-[3px] h-14" aria-hidden>
            {BAR_HEIGHTS.map((h, i) => (
              <div
                key={i}
                className="w-[3px] rounded-full bg-red-500 origin-bottom"
                style={{
                  height: `${h * 100}%`,
                  animation: `waveBar ${450 + (i % 7) * 80}ms ease-in-out ${(i % 5) * 60}ms infinite alternate`,
                }}
              />
            ))}
          </div>
        )}

        {isIdle && !error && (
          <p className="text-[#8e8e93] text-sm">
            \u0422\u043e\u0440\u043a\u043d\u0456\u0442\u044c\u0441\u044f
            \u0434\u043b\u044f \u0437\u0430\u043f\u0438\u0441\u0443
          </p>
        )}
        {isRequesting && (
          <p className="text-[#8e8e93] text-sm">
            \u0417\u0430\u043f\u0438\u0442
            \u0434\u043e\u0441\u0442\u0443\u043f\u0443 \u0434\u043e
            \u043c\u0456\u043a\u0440\u043e\u0444\u043e\u043d\u0443\u2026
          </p>
        )}

        {isStopped && audioUrl && uploadStatus === "idle" && (
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <audio
            src={audioUrl}
            controls
            className="w-full max-w-xs"
            onPlay={handleAudioPlay}
            onPause={handleAudioPauseOrEnd}
            onEnded={handleAudioPauseOrEnd}
          />
        )}

        {uploadStatus === "uploading" && (
          <div className="w-full max-w-xs flex flex-col items-center gap-3">
            <p className="text-[#8e8e93] text-sm">
              \u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043d\u043d\u044f\u2026{" "}
              {uploadProgress}%
            </p>
            <div className="w-full bg-white/10 rounded-full h-[3px]">
              <div
                className="bg-red-500 h-[3px] rounded-full transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {uploadStatus === "success" && (
          <div className="flex flex-col items-center gap-5">
            <div className="w-16 h-16 rounded-full bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center">
              <span className="text-2xl">\u2713</span>
            </div>
            <p className="text-white font-medium text-lg">
              \u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043d\u043e
            </p>
            <Link href="/records" className="text-[#0a84ff] text-base">
              \u041f\u0435\u0440\u0435\u0433\u043b\u044f\u043d\u0443\u0442\u0438
              \u0437\u0430\u043f\u0438\u0441\u0438
            </Link>
            <button
              onClick={handleDiscard}
              className="text-[#8e8e93] text-sm mt-2"
            >
              \u041d\u043e\u0432\u0438\u0439 \u0437\u0430\u043f\u0438\u0441
            </button>
          </div>
        )}

        {uploadStatus === "error" && uploadError && (
          <p className="text-red-400 text-sm text-center px-4">{uploadError}</p>
        )}

        {(isIdle || status === "error") && error && (
          <p className="text-red-400 text-sm text-center px-4">{error}</p>
        )}
      </div>

      {/* Bottom controls */}
      <div className="pb-16 flex flex-col items-center">
        {isStopped && (uploadStatus === "idle" || uploadStatus === "error") && (
          <div className="flex items-center justify-between w-full max-w-xs px-2">
            <button
              onClick={handleDiscard}
              className="text-[#0a84ff] text-base w-24 text-left"
            >
              \u0421\u043a\u0430\u0441\u0443\u0432\u0430\u0442\u0438
            </button>
            <div className="w-[72px] h-[72px] rounded-full border-[3px] border-[#3a3a3c] flex items-center justify-center">
              <div className="w-[22px] h-[22px] bg-red-500/60 rounded-[5px]" />
            </div>
            <button
              onClick={handleUpload}
              className="text-[#0a84ff] text-base w-24 text-right"
            >
              {uploadStatus === "error"
                ? "\u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u0438"
                : "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438"}
            </button>
          </div>
        )}

        {(isIdle || isRecording || isRequesting) && (
          <button
            onClick={
              isRecording
                ? recorder.stop
                : isRequesting
                  ? undefined
                  : recorder.start
            }
            disabled={isRequesting}
            className="w-[72px] h-[72px] rounded-full border-[3px] border-[#3a3a3c] flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
            aria-label={isRecording ? "Stop recording" : "Start recording"}
          >
            {isRecording ? (
              <div className="w-[26px] h-[26px] bg-red-500 rounded-[6px]" />
            ) : (
              <div
                className={[
                  "w-[62px] h-[62px] rounded-full bg-red-500",
                  isRequesting ? "animate-pulse" : "",
                ].join(" ")}
              />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
