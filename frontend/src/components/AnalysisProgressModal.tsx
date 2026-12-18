"use client";

import React, { useEffect, useRef } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Terminal,
  Activity,
  RefreshCw,
  X,
} from "lucide-react";
import { JobStatus } from "../lib/types";
import { cancelJob } from "../lib/api";

export interface JobPollError {
  message: string;
  isMissingJob?: boolean;
}

interface AnalysisProgressModalProps {
  job: JobStatus | null;
  isOpen: boolean;
  onClose: () => void;
  jobError?: JobPollError | null;
  onRetryAnalysis?: () => void;
  onRetryPoll?: () => void;
}

const STAGES = [
  "Media Ingestion",
  "Stream Probing",
  "Shot Boundary Detection",
  "Frame Snapping",
  "Clip Inventory",
  "Visual & OCR Understanding",
  "Whisper Speech & Librosa Beats",
  "Camera Motion & Transitions",
  "Unified Timeline Assembly",
  "OpenTimelineIO & EDL Exports",
];

export const AnalysisProgressModal: React.FC<AnalysisProgressModalProps> = ({
  job,
  isOpen,
  onClose,
  jobError = null,
  onRetryAnalysis,
  onRetryPoll,
}) => {
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [job?.logs]);

  if (!isOpen) return null;

  const isCompleted = !jobError && job?.status === "completed";
  const isFailed = Boolean(jobError) || job?.status === "failed";
  const isCancelled = !jobError && job?.status === "cancelled";
  const progressValue = job?.progress ?? 0;
  const currentStage = job?.current_stage ?? 0;
  const stageName = jobError
    ? jobError.isMissingJob
      ? "Job Unavailable (Backend Restarted)"
      : "Connection Interrupted"
    : job?.stage_name || "Initializing Reverse AI...";

  const handleCancel = async () => {
    if (!job) return;
    if (confirm("Are you sure you want to cancel the reverse engineering analysis?")) {
      try {
        await cancelJob(job.id);
      } catch (err) {
        console.error("Failed to cancel job:", err);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analysis-modal-title"
    >
      <div className="bg-editor-card border border-editor-border rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-editor-border bg-editor-panel/50 gap-3">
          <div className="flex items-center space-x-3 min-w-0">
            <div
              className={`p-2 rounded-lg shrink-0 ${
                isCompleted
                  ? "bg-emerald-500/20 text-emerald-400"
                  : isFailed
                  ? "bg-rose-500/20 text-rose-400"
                  : "bg-cyan-500/20 text-cyan-400"
              }`}
            >
              {isCompleted ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : isFailed ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Activity className="w-5 h-5 animate-pulse" />
              )}
            </div>
            <div className="min-w-0">
              <h3 id="analysis-modal-title" className="text-sm font-semibold text-white truncate">
                {isCompleted
                  ? "Reverse Engineering Complete"
                  : isFailed
                  ? jobError?.isMissingJob
                    ? "Analysis Job Lost"
                    : "Analysis Interrupted"
                  : isCancelled
                  ? "Analysis Cancelled"
                  : "Deconstructing Video Timeline..."}
              </h3>
              <p className="text-[11px] text-editor-muted truncate">
                {jobError
                  ? stageName
                  : `Stage ${currentStage}/10: ${stageName}`}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <span className="text-lg sm:text-xl font-bold font-mono text-cyan-400">
              {progressValue}%
            </span>
            {(isCompleted || isFailed || isCancelled) && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close progress dialog"
                className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-editor-muted hover:text-white hover:bg-editor-hover transition"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-editor-panel h-1.5 overflow-hidden shrink-0">
          <div
            className={`h-full transition-all duration-300 ${
              isCompleted
                ? "bg-emerald-500"
                : isFailed
                ? "bg-rose-500"
                : "bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500"
            }`}
            style={{ width: `${progressValue}%` }}
          />
        </div>

        {/* Body: Recoverable Error Banner + Stage Grid + Terminal Logs */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1">
          {jobError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 space-y-3 text-xs"
            >
              <div className="flex items-start space-x-2.5 text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold text-white">
                    {jobError.isMissingJob
                      ? "Analysis job is no longer available on the server"
                      : "Lost connection while polling analysis progress"}
                  </div>
                  <p className="text-rose-200/80 leading-relaxed">{jobError.message}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {onRetryAnalysis && (
                  <button
                    type="button"
                    onClick={onRetryAnalysis}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-2 min-h-[36px] rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Re-run Analysis</span>
                  </button>
                )}
                {!jobError.isMissingJob && onRetryPoll && (
                  <button
                    type="button"
                    onClick={onRetryPoll}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-2 min-h-[36px] rounded-lg bg-editor-panel hover:bg-editor-hover border border-editor-border text-slate-200 font-medium transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Resume Polling</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {job?.status === "failed" && job.error_message && !jobError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200 flex items-start space-x-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{job.error_message}</span>
            </div>
          )}

          {/* 10-Step Horizontal/Grid Stages */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-[11px]">
            {STAGES.map((name, idx) => {
              const stageNum = idx + 1;
              const isDone = currentStage > stageNum || isCompleted;
              const isCurrent = currentStage === stageNum && !isCompleted && !isFailed;
              return (
                <div
                  key={name}
                  className={`p-2 rounded-lg border transition ${
                    isDone
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                      : isCurrent
                      ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-300 font-medium"
                      : "bg-editor-panel/40 border-editor-border text-slate-500"
                  }`}
                >
                  <div className="flex items-center space-x-1.5 mb-1">
                    <span className="font-mono text-[10px]">
                      {isDone ? "✓" : `${stageNum}.`}
                    </span>
                    {isCurrent && (
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                    )}
                  </div>
                  <div className="line-clamp-2 leading-tight">{name}</div>
                </div>
              );
            })}
          </div>

          {/* Terminal Logs */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-editor-muted">
              <span className="flex items-center space-x-1 font-mono">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                <span>Execution Logs</span>
              </span>
              <span className="text-[10px] text-slate-500">
                {job?.logs.length ?? 0} entries
              </span>
            </div>

            <div
              ref={logContainerRef}
              className="bg-black/60 border border-editor-border rounded-lg p-3 font-mono text-[11px] text-slate-300 h-40 sm:h-44 overflow-y-auto space-y-1"
            >
              {job?.logs?.length ? (
                job.logs.map((log, i) => (
                  <div key={i} className="leading-relaxed break-words">
                    {log.includes("ERROR") ? (
                      <span className="text-rose-400">{log}</span>
                    ) : log.includes("Stage") ? (
                      <span className="text-cyan-300">{log}</span>
                    ) : (
                      <span className="text-slate-400">{log}</span>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-slate-500">
                  {jobError ? "Polling stopped." : "Waiting for backend job updates..."}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-editor-border bg-editor-panel/40 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-slate-500">
            Local Windows CPU Inference • Zero Cloud Dependencies
          </div>
          <div className="flex items-center space-x-2 ml-auto">
            {!isCompleted && !isFailed && !isCancelled && job && (
              <button
                type="button"
                onClick={handleCancel}
                className="px-3.5 py-2 min-h-[36px] text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 rounded-md transition"
              >
                Cancel Analysis
              </button>
            )}
            {(isCompleted || isFailed || isCancelled) && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 min-h-[36px] text-xs bg-cyan-600 hover:bg-cyan-500 text-white font-medium rounded-md transition"
              >
                {isCompleted ? "Close & View Timeline" : "Close"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
