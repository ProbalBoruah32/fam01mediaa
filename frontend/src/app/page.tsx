"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { Header } from "../components/Header";
import { Sidebar, ActiveTab } from "../components/Sidebar";
import { VideoPlayer } from "../components/VideoPlayer";
import { MultitrackTimeline } from "../components/MultitrackTimeline";
import { ClipInspector } from "../components/ClipInspector";
import { StoryboardView } from "../components/StoryboardView";
import { TranscriptView } from "../components/TranscriptView";
import { OcrView } from "../components/OcrView";
import { UploadModal } from "../components/UploadModal";
import { AnalysisProgressModal, JobPollError } from "../components/AnalysisProgressModal";
import { ExportModal } from "../components/ExportModal";
import { SettingsDrawer } from "../components/SettingsDrawer";
import {
  ApiRequestError,
  listProjects,
  getProject,
  createProject,
  analyzeProject,
  getJobStatus,
  patchTimeline,
  getHardwareInfo,
} from "../lib/api";
import { Project, ClipItem, JobStatus, HardwareInfo } from "../lib/types";
import { UploadCloud, Film, Sparkles, AlertTriangle, RefreshCw, Loader2, X } from "lucide-react";
import { LandingPortal } from "../components/LandingPortal";

const WorkspaceLoader = () => (
  <div className="flex-1 flex flex-col items-center justify-center min-h-[100dvh] bg-[#07090e] text-slate-300 space-y-3">
    <Loader2 className="w-7 h-7 animate-spin text-cyan-400" />
    <span className="text-xs font-mono text-slate-400">Loading workspace...</span>
  </div>
);

const MakeEditWorkspace = dynamic(
  () => import("../make-edit/MakeEditWorkspace").then((mod) => mod.MakeEditWorkspace),
  { ssr: false, loading: WorkspaceLoader }
);

const EditorWorkspace = dynamic(
  () => import("../editor/EditorWorkspace").then((mod) => mod.EditorWorkspace),
  { ssr: false, loading: WorkspaceLoader }
);

const Dashboard = dynamic(
  () => import("../components/Dashboard").then((mod) => mod.Dashboard),
  { ssr: false, loading: WorkspaceLoader }
);

const VideoGenerator = dynamic(
  () => import("./ai-video-generate/components/VideoGenerator").then((mod) => mod.VideoGenerator),
  { ssr: false, loading: WorkspaceLoader }
);

const PhotoEditWorkspace = dynamic(
  () => import("../components/photo-edit/PhotoEditWorkspace").then((mod) => mod.PhotoEditWorkspace),
  { ssr: false, loading: WorkspaceLoader }
);

type ApiConnectionState = "loading" | "connected" | "error";

export default function App() {
  const [workspaceMode, setWorkspaceMode] = useState<
    "dashboard" | "landing" | "reverse" | "make-edit" | "editor" | "ai-video" | "photo-edit"
  >("landing");
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("editor");
  const [currentTime, setCurrentTime] = useState(0);
  const [activeClip, setActiveClip] = useState<ClipItem | null>(null);
  const [hardware, setHardware] = useState<HardwareInfo | null>(null);

  // API connection & selection state
  const [apiStatus, setApiStatus] = useState<ApiConnectionState>("loading");
  const [apiError, setApiError] = useState<string | null>(null);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [isLoadingProject, setIsLoadingProject] = useState(false);

  // Request sequencing & cancellation refs to prevent stale responses overwriting latest selection
  const projectReqIdRef = useRef(0);
  const projectAbortRef = useRef<AbortController | null>(null);
  const initAbortRef = useRef<AbortController | null>(null);

  // Modals & Drawers
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Background Job Monitoring
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [activeJobProjectId, setActiveJobProjectId] = useState<string | null>(null);
  const [lastFailedJobId, setLastFailedJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
  const [jobError, setJobError] = useState<JobPollError | null>(null);
  const [isProgressOpen, setIsProgressOpen] = useState(false);

  // Initial load with visible connection/loading/error state and stale-response protection
  const loadInitialData = useCallback(async () => {
    initAbortRef.current?.abort();
    const controller = new AbortController();
    initAbortRef.current = controller;

    const initialSelectionId = ++projectReqIdRef.current;
    setApiStatus("loading");
    setApiError(null);

    try {
      const [projResult, hwResult] = await Promise.allSettled([
        listProjects(controller.signal),
        getHardwareInfo(controller.signal),
      ]);

      if (controller.signal.aborted) return;

      const errors: string[] = [];

      if (projResult.status === "fulfilled") {
        setProjects(projResult.value);
        if (projResult.value.length > 0) {
          try {
            const fullProj = await getProject(projResult.value[0].id, controller.signal);
            if (!controller.signal.aborted && initialSelectionId === projectReqIdRef.current) {
              setCurrentProject(fullProj);
              if (fullProj.timeline?.clips?.length) {
                setActiveClip(fullProj.timeline.clips[0]);
              } else {
                setActiveClip(null);
              }
            }
          } catch (projErr: any) {
            if (projErr?.name !== "AbortError") {
              errors.push(projErr?.message || "Failed to load initial project details");
            }
          }
        }
      } else if (projResult.reason?.name !== "AbortError") {
        errors.push(projResult.reason?.message || "Failed to fetch project list");
      }

      if (hwResult.status === "fulfilled") {
        setHardware(hwResult.value);
      } else if (hwResult.reason?.name !== "AbortError") {
        errors.push(hwResult.reason?.message || "Failed to fetch hardware status");
      }

      if (controller.signal.aborted) return;

      if (errors.length > 0) {
        setApiStatus("error");
        setApiError(
          `Backend API connection issue: ${errors.join(" • ")}. Ensure the FastAPI server is running on port 8000.`
        );
      } else {
        setApiStatus("connected");
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      console.error("Initialization error:", err);
      setApiStatus("error");
      setApiError(
        err?.message || "Unable to connect to the FastAPI backend on port 8000."
      );
    }
  }, []);

  useEffect(() => {
    loadInitialData();
    return () => {
      initAbortRef.current?.abort();
      projectAbortRef.current?.abort();
    };
  }, [loadInitialData]);

  // Background Job Polling with explicit failure & 404 recovery
  useEffect(() => {
    if (!activeJobId) return;

    let cancelled = false;
    let inFlight = false;
    let consecutiveErrors = 0;
    const pollController = new AbortController();

    const pollOnce = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const status = await getJobStatus(activeJobId, pollController.signal);
        if (cancelled) return;

        consecutiveErrors = 0;
        setJobError(null);
        setJobStatus(status);

        if (status.status === "completed") {
          clearInterval(interval);
          setActiveJobId(null);
          const targetProjectId = activeJobProjectId || status.project_id;
          if (targetProjectId) {
            try {
              const reqId = ++projectReqIdRef.current;
              const updated = await getProject(targetProjectId);
              if (!cancelled && reqId === projectReqIdRef.current) {
                setCurrentProject(updated);
                setProjects((prev) =>
                  prev.some((p) => p.id === updated.id)
                    ? prev.map((p) => (p.id === updated.id ? updated : p))
                    : [updated, ...prev]
                );
                if (updated.timeline?.clips?.length) {
                  setActiveClip(updated.timeline.clips[0]);
                }
              }
            } catch (reloadErr) {
              console.error("Failed to reload completed project:", reloadErr);
            }
          }
        } else if (status.status === "failed" || status.status === "cancelled") {
          clearInterval(interval);
          setActiveJobId(null);
        }
      } catch (e: any) {
        if (cancelled || e?.name === "AbortError") return;
        console.error("Job poll error:", e);

        if (e instanceof ApiRequestError && e.status === 404) {
          clearInterval(interval);
          setLastFailedJobId(activeJobId);
          setActiveJobId(null);
          setJobError({
            isMissingJob: true,
            message:
              "This analysis job is missing from memory—most likely because the backend server restarted. Re-run analysis on the uploaded video or close this dialog.",
          });
          setIsProgressOpen(true);
          return;
        }

        consecutiveErrors += 1;
        if (consecutiveErrors >= 3) {
          clearInterval(interval);
          setLastFailedJobId(activeJobId);
          setActiveJobId(null);
          setJobError({
            isMissingJob: false,
            message:
              e?.message ||
              "Could not reach the backend server after multiple attempts. Verify the server is running and resume polling or re-run analysis.",
          });
          setIsProgressOpen(true);
        }
      } finally {
        inFlight = false;
      }
    };

    pollOnce();
    const interval = setInterval(pollOnce, 1000);

    return () => {
      cancelled = true;
      pollController.abort();
      clearInterval(interval);
    };
  }, [activeJobId, activeJobProjectId]);

  const handleSelectProject = async (id: string) => {
    if (!id) return;
    const reqId = ++projectReqIdRef.current;
    projectAbortRef.current?.abort();
    const controller = new AbortController();
    projectAbortRef.current = controller;

    setIsLoadingProject(true);
    setProjectError(null);

    try {
      const proj = await getProject(id, controller.signal);
      if (controller.signal.aborted || reqId !== projectReqIdRef.current) return;

      setCurrentProject(proj);
      if (proj.timeline?.clips?.length) {
        setActiveClip(proj.timeline.clips[0]);
        setCurrentTime(0);
      } else {
        setActiveClip(null);
        setCurrentTime(0);
      }
    } catch (e: any) {
      if (e?.name === "AbortError" || reqId !== projectReqIdRef.current) return;
      console.error("Failed to select project:", e);
      setProjectError(e?.message || "Failed to load selected project.");
    } finally {
      if (reqId === projectReqIdRef.current) {
        setIsLoadingProject(false);
      }
    }
  };

  const handleCreateNewProject = async () => {
    const name = prompt("Enter new project title:", "New Reference Project");
    if (!name?.trim()) return;
    try {
      const newProj = await createProject(name.trim());
      projectReqIdRef.current += 1;
      setProjects((prev) => [newProj, ...prev]);
      setCurrentProject(newProj);
      setActiveClip(null);
      setCurrentTime(0);
      setProjectError(null);
      setIsUploadOpen(true);
    } catch (e: any) {
      setProjectError(e?.message || "Failed to create project");
    }
  };

  const handleAnalysisStarted = (jobId: string) => {
    setJobError(null);
    setJobStatus(null);
    setLastFailedJobId(null);
    setActiveJobProjectId(currentProject?.id || null);
    setActiveJobId(jobId);
    setIsProgressOpen(true);
  };

  const handleRetryAnalysis = async () => {
    const targetId = activeJobProjectId || currentProject?.id;
    if (!targetId) return;
    try {
      setJobError(null);
      setJobStatus(null);
      const res = await analyzeProject(targetId);
      setActiveJobProjectId(targetId);
      setActiveJobId(res.job_id);
      setIsProgressOpen(true);
    } catch (err: any) {
      setJobError({
        isMissingJob: false,
        message: err?.message || "Failed to restart analysis. Make sure a video is uploaded and backend is online.",
      });
    }
  };

  const handleRetryPoll = () => {
    if (!lastFailedJobId) return;
    setJobError(null);
    setActiveJobId(lastFailedJobId);
  };

  const handleClipTrim = async (clipId: string, newStart: number, newEnd: number) => {
    if (!currentProject?.timeline) return;
    try {
      const updatedTimeline = await patchTimeline(currentProject.id, {
        clips: [{ id: clipId, start_time: newStart, end_time: newEnd }],
      });
      setCurrentProject((prev) => (prev ? { ...prev, timeline: updatedTimeline } : null));
    } catch (e) {
      console.error("Failed to trim clip:", e);
    }
  };

  const handleUpdateActiveClip = async (updatedData: Partial<ClipItem>) => {
    if (!currentProject?.timeline || !activeClip) return;
    try {
      const updatedTimeline = await patchTimeline(currentProject.id, {
        clips: [{ id: activeClip.id, ...updatedData }],
      });
      setCurrentProject((prev) => (prev ? { ...prev, timeline: updatedTimeline } : null));
      const matched = updatedTimeline.clips.find((c) => c.id === activeClip.id);
      if (matched) setActiveClip(matched);
    } catch (e) {
      console.error("Failed to update clip:", e);
    }
  };

  const hasTimeline = Boolean(currentProject?.timeline);
  const totalClips = currentProject?.timeline?.total_clips || 0;
  const totalText = currentProject?.timeline?.tracks.find((t) => t.type === "text")?.events.length || 0;
  const totalTranscript = currentProject?.timeline?.transcript.length || 0;

  const renderApiStatusBanner = () => {
    if (apiStatus === "connected" && !projectError) return null;

    return (
      <div className="w-full shrink-0 z-30">
        {apiStatus === "loading" && (
          <div
            role="status"
            aria-live="polite"
            className="bg-cyan-950/70 border-b border-cyan-500/30 px-4 py-2 text-xs text-cyan-200 flex items-center justify-center gap-2"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400 shrink-0" />
            <span>Connecting to local FastAPI backend &amp; checking hardware...</span>
          </div>
        )}

        {apiStatus === "error" && (
          <div
            role="alert"
            className="bg-rose-950/80 border-b border-rose-500/40 px-4 py-2.5 text-xs text-rose-100 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="break-words">{apiError}</span>
            </div>
            <button
              type="button"
              onClick={loadInitialData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-md bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {projectError && (
          <div
            role="alert"
            className="bg-amber-950/80 border-b border-amber-500/40 px-4 py-2 text-xs text-amber-100 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">{projectError}</span>
            </div>
            <button
              type="button"
              onClick={() => setProjectError(null)}
              aria-label="Dismiss project error"
              className="p-1 text-amber-200 hover:text-white rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  };

  if (workspaceMode === "dashboard") {
    return (
      <div className="flex-1 flex flex-col min-h-[100dvh] bg-[#07090e]">
        {renderApiStatusBanner()}
        <Dashboard
          onOpenReverseStudio={(projId) => {
            if (projId) handleSelectProject(projId);
            setWorkspaceMode("reverse");
          }}
          onOpenMakeEdit={() => setWorkspaceMode("make-edit")}
          onOpenEditor={() => setWorkspaceMode("editor")}
          onOpenAIVideo={() => setWorkspaceMode("ai-video")}
          onOpenPhotoEdit={() => setWorkspaceMode("photo-edit")}
          hardware={hardware}
        />
      </div>
    );
  }

  if (workspaceMode === "landing") {
    return (
      <div className="flex-1 flex flex-col min-h-[100dvh] bg-[#07090e]">
        {renderApiStatusBanner()}
        <LandingPortal
          onSelectReverseEngine={() => setWorkspaceMode("reverse")}
          onSelectEditor={() => setWorkspaceMode("editor")}
          onSelectMakeEdit={() => setWorkspaceMode("make-edit")}
          onSelectAIVideo={() => setWorkspaceMode("ai-video")}
          onSelectPhotoEdit={() => setWorkspaceMode("photo-edit")}
          onSelectDashboard={() => setWorkspaceMode("dashboard")}
          hardware={hardware}
        />
      </div>
    );
  }

  if (workspaceMode === "editor") {
    return (
      <EditorWorkspace
        onBackToPortal={() => setWorkspaceMode("landing")}
        onSwitchToReverseStudio={() => setWorkspaceMode("reverse")}
        onSwitchToMakeEdit={() => setWorkspaceMode("make-edit")}
        onSwitchToAIVideo={() => setWorkspaceMode("ai-video")}
        onSwitchToPhotoEdit={() => setWorkspaceMode("photo-edit")}
      />
    );
  }

  if (workspaceMode === "make-edit") {
    return (
      <MakeEditWorkspace
        onSwitchToReverseStudio={() => setWorkspaceMode("reverse")}
      />
    );
  }

  if (workspaceMode === "ai-video") {
    return (
      <VideoGenerator
        onBackToPortal={() => setWorkspaceMode("landing")}
        onOpenCreativeStudio={() => setWorkspaceMode("editor")}
        onOpenReverseStudio={() => setWorkspaceMode("reverse")}
        onOpenMakeEdit={() => setWorkspaceMode("make-edit")}
        onOpenPhotoEdit={() => setWorkspaceMode("photo-edit")}
      />
    );
  }

  if (workspaceMode === "photo-edit") {
    return (
      <PhotoEditWorkspace
        onBackToPortal={() => setWorkspaceMode("landing")}
        onSwitchToEditor={() => setWorkspaceMode("editor")}
        onSwitchToReverseStudio={() => setWorkspaceMode("reverse")}
        onSwitchToMakeEdit={() => setWorkspaceMode("make-edit")}
        onSwitchToAIVideo={() => setWorkspaceMode("ai-video")}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden bg-editor-bg select-none">
      {renderApiStatusBanner()}

      {/* Main Top Header */}
      <Header
        currentProject={currentProject}
        projects={projects}
        onSelectProject={handleSelectProject}
        onNewProject={handleCreateNewProject}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        hardware={hardware}
        workspaceMode={workspaceMode}
        onWorkspaceModeChange={setWorkspaceMode}
      />

      {/* Main Studio Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onUploadClick={() => setIsUploadOpen(true)}
          hasVideo={Boolean(currentProject?.video_path)}
          hasTimeline={hasTimeline}
          totalClips={totalClips}
          totalText={totalText}
          totalTranscript={totalTranscript}
          onSwitchToMakeEdit={() => setWorkspaceMode("make-edit")}
        />

        {/* Tab Viewport Routing */}
        <main className="flex-1 flex flex-col lg:overflow-hidden relative min-w-0">
          {isLoadingProject && (
            <div
              role="status"
              className="bg-editor-panel/80 border-b border-editor-border px-4 py-1.5 text-xs text-cyan-300 flex items-center gap-2"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Loading project...</span>
            </div>
          )}

          {activeTab === "editor" && (
            <div className="flex-1 flex flex-col lg:overflow-hidden">
              {currentProject?.timeline ? (
                <>
                  {/* Top Half: Video Player + Clip Inspector */}
                  <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden">
                    <VideoPlayer
                      projectId={currentProject.id}
                      timeline={currentProject.timeline}
                      currentTime={currentTime}
                      onTimeUpdate={setCurrentTime}
                      activeClip={activeClip}
                      onSelectClip={setActiveClip}
                    />

                    <ClipInspector
                      clip={activeClip}
                      onUpdateClip={handleUpdateActiveClip}
                    />
                  </div>

                  {/* Bottom Half: Multitrack Interactive Timeline */}
                  <MultitrackTimeline
                    timeline={currentProject.timeline}
                    currentTime={currentTime}
                    onSeek={setCurrentTime}
                    activeClip={activeClip}
                    onSelectClip={setActiveClip}
                    onClipTrim={handleClipTrim}
                  />
                </>
              ) : (
                /* Empty Project State */
                <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 text-center bg-editor-panel/20 select-none">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-cyan-600/20 to-blue-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4 shadow-xl">
                    <Film className="w-10 h-10" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">
                    {currentProject ? currentProject.name : "FAMONEMEDIA Reverse AI"}
                  </h2>
                  <p className="text-xs text-editor-muted max-w-md mb-6 leading-relaxed">
                    Upload an MP4, MOV, or MKV reference video. Our local CPU engine will analyze shot boundaries, camera motion, on-screen text, speech, tempo beats, and synthesize an editable multitrack timeline approximation.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (currentProject) {
                        setIsUploadOpen(true);
                      } else {
                        handleCreateNewProject();
                      }
                    }}
                    className="flex items-center space-x-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium text-xs px-5 py-3 min-h-[44px] rounded-lg shadow-lg shadow-cyan-600/20 transition"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>{currentProject ? "Upload Reference Video" : "Create Project & Upload"}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "storyboard" && currentProject?.timeline && (
            <StoryboardView
              timeline={currentProject.timeline}
              activeClip={activeClip}
              onSelectClip={setActiveClip}
              onSeek={setCurrentTime}
            />
          )}

          {activeTab === "transcript" && currentProject?.timeline && (
            <TranscriptView
              transcript={currentProject.timeline.transcript}
              currentTime={currentTime}
              onSeek={setCurrentTime}
            />
          )}

          {activeTab === "ocr" && currentProject?.timeline && (
            <OcrView
              timeline={currentProject.timeline}
              onSeek={setCurrentTime}
            />
          )}

          {activeTab === "system" && (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="bg-editor-card border border-editor-border rounded-xl p-6 sm:p-8 max-w-lg text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 mx-auto flex items-center justify-center text-cyan-400">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-white">Local Hardware &amp; Model Hub</h3>
                <p className="text-xs text-editor-muted">
                  Open the Settings drawer to view live CPU thread allocation, RAM usage, and model readiness status.
                </p>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="px-4 py-2.5 min-h-[40px] bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-medium transition"
                >
                  View Engine Audit
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      {currentProject && (
        <>
          <UploadModal
            projectId={currentProject.id}
            isOpen={isUploadOpen}
            onClose={() => setIsUploadOpen(false)}
            onAnalysisStarted={handleAnalysisStarted}
          />

          <ExportModal
            projectId={currentProject.id}
            projectName={currentProject.name}
            isOpen={isExportOpen}
            onClose={() => setIsExportOpen(false)}
          />
        </>
      )}

      <AnalysisProgressModal
        job={jobStatus}
        isOpen={isProgressOpen}
        onClose={() => {
          setIsProgressOpen(false);
          setJobError(null);
        }}
        jobError={jobError}
        onRetryAnalysis={handleRetryAnalysis}
        onRetryPoll={handleRetryPoll}
      />

      <SettingsDrawer
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
