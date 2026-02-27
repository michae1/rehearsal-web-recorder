"use client";

import { useState } from "react";
import { formatDate, formatDateTime, formatDuration } from "@/lib/utils/date";
import { AudioPlayer } from "./AudioPlayer";

export interface AudioRecord {
  id: string;
  userId: string;
  filename: string;
  duration: number;
  storagePath: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecordsTableProps {
  records: AudioRecord[];
  isLoading?: boolean;
  onDelete?: (id: string) => void;
  onGetPlaybackUrl?: (id: string) => Promise<string>;
  onGetDownloadUrl?: (id: string) => Promise<string>;
}

export function RecordsTable({
  records,
  isLoading,
  onDelete,
  onGetPlaybackUrl,
  onGetDownloadUrl,
}: RecordsTableProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [playbackId, setPlaybackId] = useState<string | null>(null);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  async function handleDeleteConfirm(id: string) {
    setConfirmId(null);
    setDeletingId(id);
    try {
      await onDelete?.(id);
    } finally {
      setDeletingId(null);
    }
  }

  async function handleRowTap(id: string) {
    if (playbackId === id) {
      setPlaybackId(null);
      setPlaybackUrl(null);
      setConfirmId(null);
      return;
    }
    setPlaybackError(null);
    setPlaybackUrl(null);
    setPlaybackId(id);
    setLoadingId(id);
    try {
      if (onGetPlaybackUrl) {
        const url = await onGetPlaybackUrl(id);
        setPlaybackUrl(url);
      }
    } catch {
      setPlaybackError(
        "\u041d\u0435 \u0432\u0434\u0430\u043b\u043e\u0441\u044f \u0437\u0430\u0432\u0430\u043d\u0442\u0430\u0436\u0438\u0442\u0438 \u0437\u0430\u043f\u0438\u0441.",
      );
      setPlaybackId(null);
    } finally {
      setLoadingId(null);
    }
  }

  async function handleDownload(id: string) {
    setDownloadingId(id);
    try {
      if (onGetDownloadUrl) {
        const url = await onGetDownloadUrl(id);
        const a = document.createElement("a");
        a.href = url;
        a.download = "";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch {
      setPlaybackError(
        "\u041d\u0435 \u0432\u0434\u0430\u043b\u043e\u0441\u044f \u0437\u0430\u0432\u0430\u043d\u0442\u0430\u0436\u0438\u0442\u0438 \u0437\u0430\u043f\u0438\u0441.",
      );
    } finally {
      setDownloadingId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20" role="status">
        <div className="w-6 h-6 border-2 border-[#8e8e93] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <p className="text-white font-semibold text-lg">
          \u041d\u0435\u043c\u0430\u0454
          \u0437\u0430\u043f\u0438\u0441\u0456\u0432
        </p>
        <p className="text-[#8e8e93] text-sm">
          \u0417\u0440\u043e\u0431\u0456\u0442\u044c
          \u043f\u0435\u0440\u0448\u0438\u0439 \u0437\u0430\u043f\u0438\u0441
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {playbackError && (
        <p role="alert" className="text-red-400 text-sm px-4 py-3">
          {playbackError}
        </p>
      )}

      {records.map((rec, idx) => (
        <div
          key={rec.id}
          className={idx > 0 ? "border-t border-[#2c2c2e]" : ""}
        >
          <button
            className="w-full px-4 py-4 flex items-center gap-3 text-left active:bg-[#1c1c1e] transition-colors"
            onClick={() => handleRowTap(rec.id)}
            aria-expanded={playbackId === rec.id}
          >
            <div className="shrink-0 w-9 h-9 rounded-full bg-[#1c1c1e] flex items-center justify-center">
              {loadingId === rec.id ? (
                <div className="w-4 h-4 border-2 border-[#8e8e93] border-t-transparent rounded-full animate-spin" />
              ) : playbackId === rec.id ? (
                <span className="text-[#0a84ff] text-xs font-bold">\u25a0</span>
              ) : (
                <span className="text-[#0a84ff] text-xs font-bold pl-0.5">
                  \u25b6
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-[15px] truncate leading-snug">
                {rec.filename}
              </p>
              <p
                className="text-[#8e8e93] text-[13px] mt-0.5"
                title={formatDateTime(rec.createdAt)}
              >
                {formatDate(rec.createdAt)}
              </p>
            </div>

            <span className="text-[#8e8e93] text-[13px] shrink-0 tabular-nums">
              {formatDuration(rec.duration)}
            </span>
          </button>

          {playbackId === rec.id && (
            <div className="px-4 pb-4 flex flex-col gap-3">
              {playbackUrl ? (
                <AudioPlayer
                  src={playbackUrl}
                  autoPlay={playbackId === rec.id}
                  label={rec.filename}
                  onError={(msg) => setPlaybackError(msg)}
                />
              ) : (
                !loadingId && (
                  <div className="h-10 flex items-center">
                    <div className="w-5 h-5 border-2 border-[#8e8e93] border-t-transparent rounded-full animate-spin" />
                  </div>
                )
              )}

              <div className="flex items-center justify-between">
                <div>
                  {confirmId === rec.id ? (
                    <div className="flex gap-4">
                      <button
                        onClick={() => handleDeleteConfirm(rec.id)}
                        disabled={deletingId === rec.id}
                        className="text-red-500 text-sm font-medium disabled:opacity-40"
                      >
                        {deletingId === rec.id
                          ? "\u0412\u0438\u0434\u0430\u043b\u0435\u043d\u043d\u044f\u2026"
                          : "\u041f\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0438"}
                      </button>
                      <button
                        onClick={() => setConfirmId(null)}
                        className="text-[#8e8e93] text-sm"
                      >
                        \u0421\u043a\u0430\u0441\u0443\u0432\u0430\u0442\u0438
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmId(rec.id)}
                      disabled={deletingId === rec.id}
                      className="text-red-500 text-sm font-medium disabled:opacity-40"
                      aria-label={`Delete ${rec.filename}`}
                    >
                      \u0412\u0438\u0434\u0430\u043b\u0438\u0442\u0438
                    </button>
                  )}
                </div>
                {onGetDownloadUrl && (
                  <button
                    onClick={() => handleDownload(rec.id)}
                    disabled={downloadingId === rec.id}
                    className="text-[#0a84ff] text-sm font-medium disabled:opacity-40"
                    aria-label={`Download ${rec.filename}`}
                  >
                    {downloadingId === rec.id
                      ? "\u0417\u0430\u0432\u0430\u043d\u0442\u0436\u0435\u043d\u043d\u044f\u2026"
                      : "\u0417\u0430\u0432\u0430\u043d\u0442\u0430\u0436\u0438\u0442\u0438"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
