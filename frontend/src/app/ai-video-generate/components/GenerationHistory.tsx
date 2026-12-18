"use client";

import React from "react";
import { Clock, Play, Download, Trash2, Film, AlertCircle, CheckCircle2 } from "lucide-react";
import { AIVideoJob } from "../types";

interface GenerationHistoryProps {
  history: AIVideoJob[];
  onSelectJob: (job: AIVideoJob) => void;
  onDeleteJob: (jobId: string) => void;
}

export const GenerationHistory: React.FC<GenerationHistoryProps> = ({
  history,
  onSelectJob,
  onDeleteJob,
}) => {
  const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

  if (history.length === 0) {
    return (
      <div className="bg-editor-panel border border-editor-border rounded-xl p-6 text-center text-slate-500 text-xs">
        <Clock className="w-6 h-6 mx-auto mb-2 text-slate-600" />
        <p className="font-semibold text-slate-400">No Generations Yet</p>
        <p className="text-[10px] text-slate-600 mt-0.5">Your generated LongCat avatars will appear here.</p>
      </div>
    );
  }

  return (
    <div className="bg-editor-panel border border-editor-border rounded-xl p-4 flex flex-col space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Clock className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Generation History ({history.length})
          </span>
        </div>
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {history.map((job) => {
          const isCompleted = job.status === "completed";
          const thumbUrl = job.output_thumbnail_url
            ? `${BASE_URL}${job.output_thumbnail_url}`
            : job.reference_image_url
            ? `${BASE_URL}${job.reference_image_url}`
            : null;

          return (
            <div
              key={job.job_id}
              role={isCompleted ? "button" : undefined}
              tabIndex={isCompleted ? 0 : undefined}
              onClick={() => isCompleted && onSelectJob(job)}
              onKeyDown={(e) => {
                if (isCompleted && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onSelectJob(job);
                }
              }}
              className={`p-2.5 rounded-lg border flex items-center justify-between transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isCompleted
                  ? "bg-slate-900/80 border-slate-800 hover:border-cyan-500/50 cursor-pointer group"
                  : "bg-slate-900/40 border-slate-800/60 opacity-60"
              }`}
            >
              <div className="flex items-center space-x-3 truncate">
                {/* Thumbnail */}
                <div className="w-12 h-14 rounded-md overflow-hidden bg-black border border-slate-700 shrink-0 flex items-center justify-center">
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={job.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Film className="w-4 h-4 text-slate-600" />
                  )}
                </div>

                <div className="truncate">
                  <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-cyan-300">
                    {job.title}
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {new Date(job.created_at).toLocaleDateString()} • {job.width}x{job.height}
                  </p>
                  <div className="flex items-center space-x-1.5 mt-1">
                    {isCompleted ? (
                      <span className="text-[9px] font-mono text-emerald-400 flex items-center space-x-0.5">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Completed</span>
                      </span>
                    ) : job.status === "failed" ? (
                      <span className="text-[9px] font-mono text-rose-400 flex items-center space-x-0.5">
                        <AlertCircle className="w-2.5 h-2.5" />
                        <span>Failed</span>
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono text-cyan-400">
                        {job.status}...
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-1 shrink-0 ml-2">
                {isCompleted && job.output_video_url && (
                  <a
                    href={`${BASE_URL}${job.output_video_url}`}
                    download
                    aria-label={`Download ${job.title}`}
                    onClick={(e) => e.stopPropagation()}
                    className="p-2 sm:p-1.5 rounded bg-cyan-600/20 hover:bg-cyan-600 text-cyan-300 hover:text-white transition"
                    title="Download Video"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  aria-label={`Delete ${job.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteJob(job.job_id);
                  }}
                  className="p-2 sm:p-1.5 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
                  title="Delete Record"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
