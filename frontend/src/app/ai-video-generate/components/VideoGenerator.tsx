"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Film,
  Sparkles,
  ArrowLeft,
  Cpu,
  Layers,
  HardDrive,
  AlertTriangle,
  CheckCircle2,
  Play,
  RotateCw,
  HelpCircle,
  Image as ImageIcon,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  WorkerHealthStatus,
  GeneratorSettingsConfig,
  AIVideoJob,
  LongCatSettings,
} from "../types";
import {
  getWorkerHealth,
  getGeneratorSettings,
  startAvatarGeneration,
  getJobStatus,
  cancelJob,
  getGenerationHistory,
  deleteGeneration,
} from "../api";
import { AvatarUploader } from "./AvatarUploader";
import { AudioInput } from "./AudioInput";
import { GenerationSettings } from "./GenerationSettings";
import { GenerationProgress } from "./GenerationProgress";
import { GeneratedVideoPreview } from "./GeneratedVideoPreview";
import { GenerationHistory } from "./GenerationHistory";

interface VideoGeneratorProps {
  onBackToPortal?: () => void;
  onOpenCreativeStudio?: () => void;
  onOpenReverseStudio?: () => void;
  onOpenMakeEdit?: () => void;
  onOpenPhotoEdit?: () => void;
}

export const VideoGenerator: React.FC<VideoGeneratorProps> = ({
  onBackToPortal,
  onOpenCreativeStudio,
  onOpenReverseStudio,
  onOpenMakeEdit,
  onOpenPhotoEdit,
}) => {
  // Worker & Settings State
  const [workerHealth, setWorkerHealth] = useState<WorkerHealthStatus | null>(null);
  const [settingsConfig, setSettingsConfig] = useState<GeneratorSettingsConfig | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Form State
  const [title, setTitle] = useState("My Talking Avatar");
  const [imageFilename, setImageFilename] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [audioMode, setAudioMode] = useState<"tts" | "audio_upload">("tts");
  const [scriptText, setScriptText] = useState(
    "Hello! Welcome to FAMONEMEDIA. I am your LongCat AI avatar generated directly with speech-driven lip sync."
  );
  const [voiceId, setVoiceId] = useState("en-US-GuyNeural");
  const [audioFilename, setAudioFilename] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);

  const [settings, setSettings] = useState<LongCatSettings>({
    resolution: "720x1280",
    width: 720,
    height: 1280,
    fps: 25,
    num_frames: 75,
    sampling_steps: 20,
    overlap_frames: 8,
    audio_scale: 3.5,
    audio_cfg: 3.5,
    attention_mode: "sdpa",
    block_swap: 12,
    output_format: "mp4",
  });

  // Active Job & History State
  const [activeJob, setActiveJob] = useState<AIVideoJob | null>(null);
  const [history, setHistory] = useState<AIVideoJob[]>([]);
  const [pollError, setPollError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileConfigOpen, setMobileConfigOpen] = useState(true);

  // Load Initial Settings & Worker Health
  const loadInitialData = useCallback(async () => {
    try {
      setLoadingInitial(true);
      const [health, cfg, hist] = await Promise.all([
        getWorkerHealth().catch(() => ({
          is_online: false,
          worker_url: "http://127.0.0.1:8188",
          message: "Worker offline",
          installed_nodes: [],
          models_found: [],
        })),
        getGeneratorSettings().catch(() => null),
        getGenerationHistory().catch(() => []),
      ]);

      setWorkerHealth(health);
      if (cfg) {
        setSettingsConfig(cfg);
        setSettings(cfg.default_settings);
      }
      setHistory(hist);
    } catch (err) {
      console.error("Initialization error:", err);
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Poll Active Job
  useEffect(() => {
    if (!activeJob || activeJob.status === "completed" || activeJob.status === "failed" || activeJob.status === "cancelled") {
      return;
    }

    let failCount = 0;
    const interval = setInterval(async () => {
      try {
        const updated = await getJobStatus(activeJob.job_id);
        failCount = 0;
        setPollError(null);
        setActiveJob(updated);

        if (updated.status === "completed" || updated.status === "failed" || updated.status === "cancelled") {
          clearInterval(interval);
          // Refresh history
          const hist = await getGenerationHistory();
          setHistory(hist);
        }
      } catch (err: any) {
        failCount += 1;
        console.error("Job poll error:", err);
        if (failCount >= 3 || String(err?.message || "").includes("404") || String(err?.message || "").toLowerCase().includes("not found")) {
          clearInterval(interval);
          setPollError(err?.message || "Lost connection to generation job. Refresh status or start a new generation.");
        }
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [activeJob]);

  const handleStartGeneration = async () => {
    if (!imageFilename) {
      alert("Please upload a reference portrait image.");
      return;
    }
    if (audioMode === "tts" && !scriptText.trim()) {
      alert("Please enter a speech script for Text-to-Speech.");
      return;
    }
    if (audioMode === "audio_upload" && !audioFilename) {
      alert("Please upload an audio speech track.");
      return;
    }

    try {
      setPollError(null);
      const job = await startAvatarGeneration({
        title,
        image_filename: imageFilename,
        audio_mode: audioMode,
        script_text: audioMode === "tts" ? scriptText : undefined,
        voice_id: audioMode === "tts" ? voiceId : undefined,
        audio_filename: audioMode === "audio_upload" ? (audioFilename || undefined) : undefined,
        settings,
      });
      setActiveJob(job);
      setMobileConfigOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to start avatar generation");
    }
  };

  const handleCancelActiveJob = async () => {
    if (!activeJob) return;
    try {
      await cancelJob(activeJob.job_id);
      setActiveJob({ ...activeJob, status: "cancelled", step_message: "Cancelled by user" });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteHistoryJob = async (jobId: string) => {
    try {
      await deleteGeneration(jobId);
      setHistory((prev) => prev.filter((j) => j.job_id !== jobId));
      if (activeJob?.job_id === jobId) {
        setActiveJob(null);
      }
    } catch (err) {
      alert("Failed to delete generation record");
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-[100dvh] lg:h-[100dvh] bg-[#07090e] text-white select-none lg:overflow-hidden">
      {/* Top Application Header */}
      <header className="bg-editor-card border-b border-editor-border px-3 sm:px-4 z-20 shrink-0">
        <div className="min-h-14 py-2 lg:py-0 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            {onBackToPortal && (
              <button
                type="button"
                onClick={onBackToPortal}
                aria-label="Return to Suite Portal"
                className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-editor-panel hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-editor-border transition min-h-[36px] shrink-0"
                title="Return to Suite Portal"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Portal</span>
              </button>
            )}

            <div className="flex items-center space-x-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-600/30 shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-xs sm:text-sm bg-gradient-to-r from-white via-slate-200 to-purple-400 bg-clip-text text-transparent truncate block sm:inline">
                  AI Video Generate
                </span>
                <span className="hidden md:inline text-[10px] text-slate-500 font-mono ml-2">LongCat Avatar</span>
              </div>
            </div>

            <div className="hidden xl:block h-4 w-[1px] bg-editor-border" />

            {/* Module Switcher Pills (Desktop) */}
            <div className="hidden xl:flex items-center bg-editor-panel p-0.5 rounded-lg border border-editor-border">
              {onOpenReverseStudio && (
                <button
                  type="button"
                  onClick={onOpenReverseStudio}
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-slate-400 hover:text-white transition"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Reverse Studio</span>
                </button>
              )}
              {onOpenMakeEdit && (
                <button
                  type="button"
                  onClick={onOpenMakeEdit}
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-purple-300 hover:text-white transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  <span>Make Your Edit</span>
                </button>
              )}
              {onOpenCreativeStudio && (
                <button
                  type="button"
                  onClick={onOpenCreativeStudio}
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-cyan-300 hover:text-white transition"
                >
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Creative Editor</span>
                </button>
              )}
              <button type="button" className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-600 text-white shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-purple-200" />
                <span>AI Video Generate</span>
              </button>
              {onOpenPhotoEdit && (
                <button
                  type="button"
                  onClick={onOpenPhotoEdit}
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-cyan-400 hover:text-white transition"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Photo Edit</span>
                </button>
              )}
            </div>
          </div>

          {/* Worker Telemetry Indicator & Mobile Menu */}
          <div className="flex items-center space-x-2 shrink-0">
            {workerHealth ? (
              <div
                className={`hidden sm:flex items-center space-x-2 px-2.5 sm:px-3 py-1 rounded-full text-xs font-mono border ${
                  workerHealth.is_online
                    ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-300"
                    : "bg-slate-900 border-slate-700 text-slate-400"
                }`}
                title={workerHealth.message}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    workerHealth.is_online ? "bg-emerald-400 animate-pulse" : "bg-amber-500"
                  }`}
                />
                <span className="truncate max-w-[160px] lg:max-w-none">
                  {workerHealth.is_online
                    ? `ComfyUI GPU Online (${workerHealth.vram_free_gb || 0}GB Free)`
                    : "ComfyUI Local Mode"}
                </span>
              </div>
            ) : (
              <span className="hidden sm:inline text-xs text-slate-500 font-mono">Checking Worker...</span>
            )}

            <button
              type="button"
              onClick={loadInitialData}
              aria-label="Refresh Worker Status"
              className="p-2 sm:p-1.5 rounded-lg bg-editor-panel border border-editor-border text-slate-400 hover:text-white transition min-h-[36px] min-w-[36px] flex items-center justify-center"
              title="Refresh Worker Status"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close workspace navigation" : "Open workspace navigation"}
              aria-expanded={mobileMenuOpen}
              className="xl:hidden p-2 rounded-lg bg-editor-panel border border-editor-border text-slate-300 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Collapsible Mobile/Tablet Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-editor-border py-2.5 space-y-2">
            {workerHealth && (
              <div className="sm:hidden flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-900 border border-slate-700 text-slate-300">
                <div className={`w-2 h-2 rounded-full ${workerHealth.is_online ? "bg-emerald-400" : "bg-amber-500"}`} />
                <span className="truncate">
                  {workerHealth.is_online
                    ? `ComfyUI GPU Online (${workerHealth.vram_free_gb || 0}GB Free)`
                    : "ComfyUI Local Mode"}
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {onOpenReverseStudio && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenReverseStudio();
                  }}
                  className="flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-slate-300 hover:text-white"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Reverse Studio</span>
                </button>
              )}
              {onOpenMakeEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenMakeEdit();
                  }}
                  className="flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-purple-300"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Make Edit</span>
                </button>
              )}
              {onOpenCreativeStudio && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenCreativeStudio();
                  }}
                  className="flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-cyan-300"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Creative Editor</span>
                </button>
              )}
              {onOpenPhotoEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPhotoEdit();
                  }}
                  className="flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-cyan-400"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Photo Edit</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Workspace Layout: Preview Top on Phones + Collapsible Configurator */}
      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden">
        {/* Mobile Collapsible Configurator Toggle */}
        <div className="order-2 lg:hidden px-3 py-2 bg-editor-card border-y border-editor-border">
          <button
            type="button"
            onClick={() => setMobileConfigOpen((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-editor-panel border border-editor-border text-xs font-semibold text-white"
          >
            <span>{mobileConfigOpen ? "Hide Avatar & Speech Configurator" : "Show Avatar & Speech Configurator"}</span>
            {mobileConfigOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {/* Left Column: Avatar & Speech Input & Settings */}
        <div className={`order-3 lg:order-1 w-full lg:w-[460px] lg:border-r border-editor-border bg-editor-card p-4 sm:p-5 lg:overflow-y-auto space-y-4 shrink-0 ${mobileConfigOpen ? "block" : "hidden lg:block"}`}>
          <div>
            <label htmlFor="ai-video-title" className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Generation Title
            </label>
            <input
              id="ai-video-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Founder Welcome Video"
              className="w-full bg-slate-900 border border-slate-700 focus:border-purple-500 rounded-lg p-2.5 text-xs text-white outline-none font-bold transition"
            />
          </div>

          {/* Step 1: Reference Portrait */}
          <AvatarUploader
            imageFilename={imageFilename}
            imageUrl={imageUrl}
            onImageUploaded={(fn, url) => {
              setImageFilename(fn);
              setImageUrl(url);
            }}
            onImageRemoved={() => {
              setImageFilename(null);
              setImageUrl(null);
            }}
            disabled={activeJob?.status === "processing"}
          />

          {/* Step 2: Audio Source (TTS or Audio File) */}
          <AudioInput
            audioMode={audioMode}
            onAudioModeChange={setAudioMode}
            scriptText={scriptText}
            onScriptChange={setScriptText}
            voiceId={voiceId}
            onVoiceChange={setVoiceId}
            availableVoices={settingsConfig?.available_voices || []}
            uploadedAudioFilename={audioFilename}
            uploadedAudioUrl={audioUrl}
            audioDuration={audioDuration}
            onAudioConfigured={(fn, url, dur) => {
              setAudioFilename(fn);
              setAudioUrl(url);
              setAudioDuration(dur);
            }}
            onAudioCleared={() => {
              setAudioFilename(null);
              setAudioUrl(null);
              setAudioDuration(null);
            }}
            disabled={activeJob?.status === "processing"}
          />

          {/* Step 3: LongCat Settings */}
          <GenerationSettings
            settings={settings}
            onSettingsChange={setSettings}
            availableResolutions={settingsConfig?.available_voices ? (settingsConfig?.available_resolutions || []) : (settingsConfig?.available_resolutions || [])}
            disabled={activeJob?.status === "processing"}
          />

          {/* Generate Button */}
          <button
            type="button"
            onClick={handleStartGeneration}
            disabled={
              activeJob?.status === "processing" ||
              !imageFilename ||
              (audioMode === "tts" && !scriptText.trim()) ||
              (audioMode === "audio_upload" && !audioFilename)
            }
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white font-bold text-xs shadow-xl shadow-purple-600/30 flex items-center justify-center space-x-2 transition disabled:opacity-40 disabled:cursor-not-allowed mt-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate LongCat Video Avatar</span>
          </button>
        </div>

        {/* Right Column: Active Generation Progress, Preview & History (Top on phones so preview stays visible) */}
        <div className="order-1 lg:order-2 flex-1 bg-[#090d16] p-4 sm:p-6 lg:overflow-y-auto space-y-5 sm:space-y-6">
          {pollError && (
            <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 flex items-center justify-between gap-3 text-xs text-rose-200">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{pollError}</span>
              </div>
              <button
                type="button"
                onClick={loadInitialData}
                className="px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-white font-semibold shrink-0"
              >
                Refresh
              </button>
            </div>
          )}

          {/* Active Job Progress View */}
          {activeJob && activeJob.status === "processing" && (
            <GenerationProgress
              job={activeJob}
              workerHealth={workerHealth}
              onCancel={handleCancelActiveJob}
            />
          )}

          {/* Completed Video Preview */}
          {activeJob && activeJob.status === "completed" && (
            <GeneratedVideoPreview
              job={activeJob}
              onGenerateAnother={() => setActiveJob(null)}
              onOpenCreativeStudio={onOpenCreativeStudio}
            />
          )}

          {/* Default Hero Card if No Active Job */}
          {(!activeJob || (activeJob.status !== "processing" && activeJob.status !== "completed")) && (
            <div className="p-5 sm:p-8 rounded-2xl bg-gradient-to-b from-editor-panel/60 to-slate-900/40 border border-editor-border text-center flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600/20 to-cyan-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 shadow-xl">
                <Sparkles className="w-8 h-8" />
              </div>
              <div className="max-w-md">
                <h3 className="text-base font-bold text-white">LongCat Video Avatar Generation</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Transform any portrait character image into realistic, high-fidelity talking videos with synchronized lip movement, natural head motion, and facial expressions driven by speech audio.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-lg pt-2 text-left">
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <p className="text-[11px] font-bold text-cyan-300">Whisper Large v3</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Phoneme extraction for precise lip sync</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <p className="text-[11px] font-bold text-purple-300">Wan 14B Diffusion</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">High visual fidelity character motion</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <p className="text-[11px] font-bold text-emerald-300">1-Click Asset Ingest</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Direct integration with Creative Studio</p>
                </div>
              </div>
            </div>
          )}

          {/* Generation History Drawer */}
          <GenerationHistory
            history={history}
            onSelectJob={(job) => setActiveJob(job)}
            onDeleteJob={handleDeleteHistoryJob}
          />
        </div>
      </div>
    </div>
  );
};
