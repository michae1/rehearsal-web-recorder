"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  Collapse,
  Divider,
  Fab,
  IconButton,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Slider,
  Switch,
  Typography,
} from "@mui/material";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import StopIcon from "@mui/icons-material/Stop";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";
import LogoutIcon from "@mui/icons-material/Logout";
import GraphicEqIcon from "@mui/icons-material/GraphicEq";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { useRecorder } from "@/hooks/useRecorder";
import { useSoundActivation } from "@/hooks/useSoundActivation";
import { formatDate, formatDuration } from "@/lib/utils/date";

// ── types ────────────────────────────────────────────────────────────────────

interface AudioRecord {
  id: string;
  filename: string;
  duration: number;
  storagePath: string;
  createdAt: string;
}

interface Pagination {
  total: number;
  totalPages: number;
  page: number;
}

const BAR_HEIGHTS = [
  0.3, 0.7, 0.45, 0.9, 0.35, 0.8, 0.55, 1.0, 0.4, 0.65, 0.25, 0.85, 0.5, 0.75,
  0.3, 0.95, 0.45, 0.6, 0.8, 0.35, 0.7, 0.5, 0.9, 0.3, 0.65, 0.85, 0.4, 0.55,
  0.75, 0.25,
];

// ── component ────────────────────────────────────────────────────────────────

export function MainPage() {
  const router = useRouter();
  const recorder = useRecorder();
  const {
    status,
    durationLabel,
    durationMs,
    audioBlob,
    cancel,
    startRef,
    stopRef,
  } = recorder;

  // During SSR we always render as disabled/threshold 0.03 to avoid
  // hydration mismatches. The real values are read once on the client.
  const [autoRecordEnabled, setAutoRecordEnabled] = useState(false);
  const [autoRecordThreshold, setAutoRecordThreshold] = useState(0.03);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const enabled = localStorage.getItem("autoRecordEnabled") === "true";
    setAutoRecordEnabled(enabled);
    const stored = localStorage.getItem("autoRecordThreshold");
    if (stored) setAutoRecordThreshold(parseFloat(stored));
  }, []);

  const soundActivation = useSoundActivation({
    enabled: autoRecordEnabled,
    threshold: autoRecordThreshold,
    startRef,
    stopRef,
  });
  const { level } = soundActivation;

  async function handleLogout() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function handleAutoRecordToggle() {
    const newValue = !autoRecordEnabled;
    setAutoRecordEnabled(newValue);
    localStorage.setItem("autoRecordEnabled", newValue.toString());
  }

  function handleThresholdChange(value: number) {
    setAutoRecordThreshold(value);
    localStorage.setItem("autoRecordThreshold", value.toString());
  }

  const [records, setRecords] = useState<AudioRecord[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [loadingRecords, setLoadingRecords] = useState(false);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedUrl, setExpandedUrl] = useState<string | null>(null);
  const [loadingPlaybackId, setLoadingPlaybackId] = useState<string | null>(
    null,
  );

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [countdown, setCountdown] = useState(15);

  // ── data ──────────────────────────────────────────────────────────────────
  const fetchRecords = useCallback(async (p = 1) => {
    setLoadingRecords(true);
    try {
      const res = await fetch(`/api/records?page=${p}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        records: AudioRecord[];
        pagination: Pagination;
      };
      setRecords(data.records);
      setPagination(data.pagination);
      setPage(p);
    } finally {
      setLoadingRecords(false);
    }
  }, []);

  useEffect(() => {
    void fetchRecords(1);
  }, [fetchRecords]);

  // ── countdown ─────────────────────────────────────────────────────────────
  const stopCountdown = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  const startCountdown = useCallback(() => {
    stopCountdown();
    setCountdown(15);
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          stopCountdown();
          cancel();
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
  }, [stopCountdown, cancel]);

  useEffect(() => {
    if (status === "stopped") {
      startCountdown();
      if (autoRecordEnabled) {
        handleSave();
      }
    } else {
      stopCountdown();
      setCountdown(15);
    }
    if (status === "idle") setSaveError(null);
  }, [status, startCountdown, stopCountdown, autoRecordEnabled]);

  useEffect(() => () => stopCountdown(), [stopCountdown]);

  // ── save ──────────────────────────────────────────────────────────────────
  async function handleSave() {
    if (!audioBlob) return;
    stopCountdown();
    setSaving(true);
    setSaveError(null);
    try {
      const fd = new FormData();
      fd.append("file", audioBlob, "recording.wav");
      fd.append("filename", `recording-${Date.now()}.wav`);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      if (!upRes.ok) throw new Error("Upload failed");
      const upData = (await upRes.json()) as {
        storagePath: string;
        filename: string;
      };
      const recRes = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: upData.filename,
          duration: durationMs,
          storagePath: upData.storagePath,
        }),
      });
      if (!recRes.ok) throw new Error("Save failed");
      cancel();
      await fetchRecords(1);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save error");
      startCountdown();
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    stopCountdown();
    cancel();
    setSaveError(null);
  }

  // ── playback ──────────────────────────────────────────────────────────────
  async function handleRowTap(rec: AudioRecord) {
    if (expandedId === rec.id) {
      setExpandedId(null);
      setExpandedUrl(null);
      setConfirmDeleteId(null);
      return;
    }
    setExpandedUrl(null);
    setExpandedId(rec.id);
    setLoadingPlaybackId(rec.id);
    try {
      const res = await fetch(`/api/playback/${rec.id}`);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { signedUrl: string };
      setExpandedUrl(data.signedUrl);
    } catch {
      setExpandedId(null);
    } finally {
      setLoadingPlaybackId(null);
    }
  }

  async function handleDownload(id: string) {
    setDownloadingId(id);
    try {
      const res = await fetch(`/api/download/${id}`);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { signedUrl: string };
      window.open(data.signedUrl, "_blank");
    } catch (e) {
      console.error("download failed", e);
    } finally {
      setDownloadingId(null);
    }
  }

  // ── delete ─────────────────────────────────────────────────────────────────
  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/records/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setRecords((prev) => prev.filter((r) => r.id !== id));
      setExpandedId(null);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  const isRecording = status === "recording";
  const isStopped = status === "stopped";
  const isRequesting = status === "requesting-permission";

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100dvh",
        bgcolor: "background.default",
        pb: 16,
      }}
    >
      {/* ── Header ── */}
      <Box
        sx={{
          px: 2,
          pt: 7,
          pb: 1,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700} letterSpacing={-0.5}>
            Records
          </Typography>
          {pagination && !loadingRecords && (
            <Typography variant="body2" color="text.secondary">
              {pagination.total} {pagination.total === 1 ? "record" : "records"}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <GraphicEqIcon fontSize="small" color="action" />
          <Typography variant="caption" sx={{ userSelect: "none" }}>
            Auto
          </Typography>
          <Switch
            checked={autoRecordEnabled}
            onChange={handleAutoRecordToggle}
            size="small"
            color="primary"
          />
          {autoRecordEnabled && (
            <Slider
              value={autoRecordThreshold}
              onChange={(_, value) => handleThresholdChange(value as number)}
              min={0.01}
              max={0.1}
              step={0.01}
              sx={{ width: 80, mx: 1 }}
              size="small"
            />
          )}
          <IconButton
            onClick={handleLogout}
            size="small"
            sx={{ color: "text.secondary", mt: 0.5 }}
          >
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* ── Auto-record level indicator ── */}
      {autoRecordEnabled && !isRecording && !isStopped && (
        <Box
          sx={{
            mx: 1.5,
            mb: 1,
            height: 4,
            bgcolor: "action.disabled",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              height: "100%",
              width: `${level * 100}%`,
              bgcolor: "primary.main",
              transition: "width 0.1s ease",
            }}
          />
        </Box>
      )}

      {/* ── Recording banner ── */}
      <Collapse in={isRecording || isStopped} unmountOnExit>
        <Box
          sx={{
            mx: 1.5,
            mb: 1,
            p: 2,
            bgcolor: "background.paper",
            borderRadius: 3,
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            {/* Timer */}
            <Typography
              sx={{
                fontFamily: "monospace",
                fontSize: 24,
                fontWeight: 300,
                minWidth: 72,
              }}
            >
              {durationLabel}
            </Typography>

            {/* Waveform */}
            {isRecording && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "2px",
                  height: 28,
                  flex: 1,
                }}
                aria-hidden
              >
                {BAR_HEIGHTS.map((h, i) => (
                  <Box
                    key={i}
                    sx={{
                      width: 2,
                      borderRadius: 99,
                      bgcolor: "primary.main",
                      height: `${h * 100}%`,
                      transformOrigin: "bottom",
                      animation: `waveBar ${450 + (i % 7) * 80}ms ease-in-out ${(i % 5) * 60}ms infinite alternate`,
                    }}
                  />
                ))}
              </Box>
            )}

            {/* Stopped actions */}
            {isStopped && (
              <Box
                sx={{
                  flex: 1,
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 1,
                }}
              >
                <Button
                  size="small"
                  color="inherit"
                  sx={{ color: "text.secondary" }}
                  onClick={handleDiscard}
                >
                  Cancel
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  color="primary"
                  onClick={handleSave}
                  disabled={saving}
                  sx={{ borderRadius: 99 }}
                >
                  {saving ? "…" : "Save"}
                </Button>
              </Box>
            )}
          </Box>

          {isStopped && !saving && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ mt: 0.5, display: "block" }}
            >
              Auto-delete in {countdown}s
            </Typography>
          )}
          {saveError && (
            <Typography
              variant="caption"
              color="error"
              sx={{ mt: 0.5, display: "block" }}
            >
              {saveError}
            </Typography>
          )}
        </Box>
      </Collapse>

      {/* ── List ── */}
      <Box sx={{ flex: 1, borderTop: "1px solid", borderColor: "divider" }}>
        {loadingRecords && records.length === 0 && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress
              size={28}
              color="inherit"
              sx={{ color: "text.secondary" }}
            />
          </Box>
        )}

        {!loadingRecords && records.length === 0 && (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              py: 12,
              gap: 1,
            }}
          >
            <Typography fontWeight={600}>Немає записів</Typography>
            <Typography variant="body2" color="text.secondary">
              Натисніть кнопку нижче, щоб записати
            </Typography>
          </Box>
        )}

        <List>
          {records.map((rec, idx) => (
            <Box key={rec.id}>
              {idx > 0 && <Divider />}

              <ListItemButton
                onClick={() => void handleRowTap(rec)}
                sx={{ py: 1.5 }}
              >
                <ListItemAvatar>
                  <Avatar
                    sx={{
                      bgcolor: "background.paper",
                      border: "1px solid",
                      borderColor: "divider",
                      width: 36,
                      height: 36,
                    }}
                  >
                    {loadingPlaybackId === rec.id ? (
                      <CircularProgress
                        size={16}
                        color="inherit"
                        sx={{ color: "text.secondary" }}
                      />
                    ) : expandedId === rec.id ? (
                      <StopIcon
                        fontSize="small"
                        sx={{ color: "secondary.main" }}
                      />
                    ) : (
                      <PlayArrowIcon
                        fontSize="small"
                        sx={{ color: "secondary.main" }}
                      />
                    )}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Typography fontWeight={600} fontSize={15} noWrap>
                      {rec.filename}
                    </Typography>
                  }
                  secondary={formatDate(rec.createdAt)}
                />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {formatDuration(rec.duration)}
                </Typography>
              </ListItemButton>

              {/* Expanded row */}
              <Collapse in={expandedId === rec.id} unmountOnExit>
                <Box
                  sx={{
                    px: 2,
                    pb: 2,
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.5,
                  }}
                >
                  {expandedUrl ? (
                    <Box
                      component="audio"
                      src={expandedUrl}
                      controls
                      autoPlay
                      sx={{ width: "100%" }}
                    />
                  ) : loadingPlaybackId === rec.id ? (
                    <Box
                      sx={{ height: 40, display: "flex", alignItems: "center" }}
                    >
                      <CircularProgress
                        size={20}
                        color="inherit"
                        sx={{ color: "text.secondary" }}
                      />
                    </Box>
                  ) : null}

                  <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                    {confirmDeleteId === rec.id ? (
                      <>
                        <Button
                          size="small"
                          color="error"
                          variant="contained"
                          onClick={() => void handleDelete(rec.id)}
                          disabled={deletingId === rec.id}
                          startIcon={<DeleteIcon />}
                        >
                          {deletingId === rec.id ? "Delete…" : "Confirm"}
                        </Button>
                        <Button
                          size="small"
                          color="inherit"
                          sx={{ color: "text.secondary" }}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="small"
                        color="error"
                        startIcon={<DeleteIcon />}
                        onClick={() => setConfirmDeleteId(rec.id)}
                        sx={{ alignSelf: "flex-start" }}
                      >
                        Delete
                      </Button>
                    )}

                    <Button
                      size="small"
                      color="primary"
                      startIcon={<DownloadIcon />}
                      onClick={() => void handleDownload(rec.id)}
                      disabled={downloadingId === rec.id}
                      sx={{ alignSelf: "flex-start" }}
                    >
                      {downloadingId === rec.id ? "Downloading…" : "Download"}
                    </Button>
                  </Box>
                </Box>
              </Collapse>
            </Box>
          ))}
        </List>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 3,
              py: 2,
              borderTop: "1px solid",
              borderColor: "divider",
            }}
          >
            <Button
              size="small"
              color="secondary"
              onClick={() => void fetchRecords(page - 1)}
              disabled={page === 1 || loadingRecords}
            >
              ← Назад
            </Button>
            <Typography variant="body2" color="text.secondary">
              {page} / {pagination.totalPages}
            </Typography>
            <Button
              size="small"
              color="secondary"
              onClick={() => void fetchRecords(page + 1)}
              disabled={page === pagination.totalPages || loadingRecords}
            >
              Далі →
            </Button>
          </Box>
        )}
      </Box>

      {/* ── FAB bar ── */}
      <Box
        sx={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          pt: 1.5,
          pb: 5,
          bgcolor: "rgba(0,0,0,0.85)",
          backdropFilter: "blur(8px)",
          borderTop: "1px solid",
          borderColor: "divider",
        }}
      >
        {!isStopped ? (
          <Fab
            color="primary"
            onClick={
              isRecording
                ? recorder.stop
                : isRequesting
                  ? undefined
                  : recorder.start
            }
            disabled={
              isRequesting || saving || (autoRecordEnabled && !isRecording)
            }
            aria-label={isRecording ? "Stop recording" : "Start recording"}
            sx={{
              border: "3px solid #3a3a3c",
              bgcolor: isRecording ? "primary.main" : "primary.main",
              "&:hover": { bgcolor: "primary.dark" },
              "&:active": { transform: "scale(0.93)" },
              transition: "transform 0.1s",
            }}
          >
            {isRecording ? (
              <StopIcon sx={{ fontSize: 32, color: "#fff" }} />
            ) : (
              <FiberManualRecordIcon
                sx={{
                  fontSize: 40,
                  color: "#fff",
                  ...(isRequesting && { opacity: 0.6 }),
                }}
              />
            )}
          </Fab>
        ) : (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              maxWidth: 320,
              px: 2,
            }}
          >
            <Button
              color="secondary"
              onClick={handleDiscard}
              sx={{ minWidth: 90 }}
            >
              Cancel
            </Button>
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: "50%",
                border: "3px solid #3a3a3c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Box
                sx={{
                  width: 22,
                  height: 22,
                  bgcolor: "primary.main",
                  opacity: 0.5,
                  borderRadius: 1,
                }}
              />
            </Box>
            <Button
              color="secondary"
              onClick={handleSave}
              disabled={saving}
              sx={{ minWidth: 90, justifyContent: "flex-end" }}
            >
              {saving ? "…" : "Зберегти"}
            </Button>
          </Box>
        )}
      </Box>
    </Box>
  );
}
