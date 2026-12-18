"use client";

import React from "react";
import { Loader2, XCircle, AlertTriangle, CheckCircle2, Film } from "lucide-react";
import { AIVideoJob, WorkerHealthStatus } from "../types";

interface GenerationProgressProps {
  job: AIVideoJob;
  workerHealth: WorkerHealthStatus | null;
  onCancel: () => void;
}

export const GenerationProgress: React.FC<GenerationProgressProps> = ({
  job,
  workerHealth,
  onCancel,
}) => {
  const steps = [
    { title: "Input Validation", pct: 15 },
    { title: "Whisper Audio Embeddings", pct: 35 },
    { title: "LongCat Avatar Diffusion", pct: 70 },
    { title: "VAE Latent Decode", pct: 90 },
    { title: "MP4 Packaging", pct: 100 },
  ];

  return (
    <div className="bg-editor-panel border border-cyan-500/40 rounded-xl p-5 flex flex-col space-y-4 shadow-xl shadow-cyan-950/20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Generating Talking Avatar Video
            </h3>
            <p className="text-[10px] text-slate-400 font-mono">Job ID: {job.job_id}</p>
          </div>
        </div>

        <button
          onClick={onCancel}
          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-slate-700 text-xs font-medium transition"
        >
          Cancel
        </button>
      </div>

      {/* Worker Offline Guidance Banner (if applicable) */}
      {workerHealth && !workerHealth.is_online && (
        <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800 text-amber-300 text-xs flex items-start space-x-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold">Inference Worker Notice:</span> ComfyUI worker is currently in local offline mode. Video motion curves and speech synchronization are being synthesized through the local test pipeline.
          </div>
        </div>
      )}

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-cyan-300 font-medium">{job.step_message}</span>
          <span className="font-mono text-cyan-400 font-bold">{job.progress}%</span>
        </div>
        <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800">
          <div
            className="bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 h-2.5 rounded-full transition-all duration-300"
            style={{ width: `${Math.max(5, job.progress)}%` }}
          />
        </div>
      </div>

      {/* Pipeline Stages Stepper */}
      <div className="grid grid-cols-5 gap-1.5 pt-2">
        {steps.map((s, idx) => {
          const isDone = job.progress >= s.pct;
          const isCurrent = job.progress >= (steps[idx - 1]?.pct || 0) && job.progress < s.pct;
          return (
            <div
              key={s.title}
              className={`p-2 rounded-lg border text-center transition ${
                isDone
                  ? "bg-cyan-950/40 border-cyan-500/50 text-cyan-300"
                  : isCurrent
                  ? "bg-slate-800 border-slate-700 text-white animate-pulse"
                  : "bg-slate-900/60 border-slate-800 text-slate-600"
              }`}
            >
              <div className="flex items-center justify-center mb-1">
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                ) : (
                  <Film className="w-3.5 h-3.5" />
                )}
              </div>
              <p className="text-[9px] font-semibold truncate">{s.title}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
