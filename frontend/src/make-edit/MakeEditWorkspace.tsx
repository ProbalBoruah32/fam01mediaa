"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Sparkles,
  Film,
  UploadCloud,
  Layers,
  History,
  Download,
  Video,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Plus,
  RefreshCw,
  FolderOpen,
  ArrowRight,
  Sliders,
  CheckCircle2,
  ChevronDown,
  Split,
  Eye,
  Menu,
  X,
  ChevronUp,
} from "lucide-react";
import {
  MakeEditProject,
  ComponentItem,
  ComponentCategory,
  ReplacementData,
  AssetLibraryItem,
} from "./types";
import {
  listMakeEditProjects,
  getMakeEditProject,
  createMakeEditProject,
  replaceComponent,
  resetComponent,
  bulkReplaceCategory,
} from "./api";
import { listProjects as listReverseProjects } from "../lib/api";
import { Project as ReverseProject } from "../lib/types";
import { ComponentLibrary } from "./ComponentLibrary";
import { ComponentInspector } from "./ComponentInspector";
import { EditTimeline } from "./EditTimeline";
import { AssetLibraryModal } from "./AssetLibraryModal";
import { SmartMatchModal } from "./SmartMatchModal";
import { RenderExportModal } from "./RenderExportModal";
import { VersionHistoryModal } from "./VersionHistoryModal";

interface MakeEditWorkspaceProps {
  onSwitchToReverseStudio?: () => void;
}

export const MakeEditWorkspace: React.FC<MakeEditWorkspaceProps> = ({
  onSwitchToReverseStudio,
}) => {
  // Projects State
  const [projects, setProjects] = useState<MakeEditProject[]>([]);
  const [currentProject, setCurrentProject] = useState<MakeEditProject | null>(null);
  const [reverseProjects, setReverseProjects] = useState<ReverseProject[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Selection & Playhead State
  const [selectedComponent, setSelectedComponent] = useState<ComponentItem | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewMode, setPreviewMode] = useState<"reference" | "split">("reference");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<"library" | "inspector" | null>("library");

  // Modals
  const [isAssetLibOpen, setIsAssetLibOpen] = useState(false);
  const [isSmartMatchOpen, setIsSmartMatchOpen] = useState(false);
  const [isRenderExportOpen, setIsRenderExportOpen] = useState(false);
  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [assetTargetComponent, setAssetTargetComponent] = useState<ComponentItem | null>(null);

  // Video Ref for syncing
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Load Projects
  const loadData = useCallback(async () => {
    try {
      const [editList, revList] = await Promise.all([
        listMakeEditProjects(),
        listReverseProjects(),
      ]);
      setProjects(editList);
      setReverseProjects(revList);

      if (editList.length > 0 && !currentProject) {
        const fullProj = await getMakeEditProject(editList[0].id);
        setCurrentProject(fullProj);
        if (fullProj.manifest.components.length > 0) {
          setSelectedComponent(fullProj.manifest.components[0]);
        }
      }
    } catch (err) {
      console.error("Failed to load Make Edit projects:", err);
    } finally {
      setLoading(false);
    }
  }, [currentProject]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshCurrentProject = async () => {
    if (!currentProject) return;
    try {
      const updated = await getMakeEditProject(currentProject.id);
      setCurrentProject(updated);
      if (selectedComponent) {
        const refreshedComp = updated.manifest.components.find(
          (c) => c.id === selectedComponent.id
        );
        if (refreshedComp) setSelectedComponent(refreshedComp);
      }
    } catch (err) {
      console.error("Failed to refresh project:", err);
    }
  };

  const handleSelectProject = async (id: string) => {
    try {
      setLoading(true);
      const proj = await getMakeEditProject(id);
      setCurrentProject(proj);
      setSelectedComponent(proj.manifest.components[0] || null);
      setCurrentTime(0);
    } catch (err) {
      console.error("Failed to switch project:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFromReverse = async (reverseProjId: string, name?: string) => {
    try {
      setLoading(true);
      const newProj = await createMakeEditProject(reverseProjId, name);
      setProjects((prev) => [newProj, ...prev]);
      setCurrentProject(newProj);
      setSelectedComponent(newProj.manifest.components[0] || null);
      setIsImportModalOpen(false);
      setCurrentTime(0);
    } catch (err: any) {
      alert("Failed to import Reverse AI project: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Replacement Handlers
  const handleOpenAssetPicker = (comp: ComponentItem) => {
    setAssetTargetComponent(comp);
    setIsAssetLibOpen(true);
  };

  const handleSelectAssetForReplacement = async (asset: AssetLibraryItem) => {
    if (!currentProject || !assetTargetComponent) return;

    try {
      await replaceComponent(currentProject.id, assetTargetComponent.id, {
        replacement_type: asset.media_type as any,
        asset_id: asset.id,
        user_label: asset.name || (asset as any).label || (asset as any).original_filename,
        fit_mode: "center_crop",
        volume: 1.0,
      });
      await refreshCurrentProject();
    } catch (err: any) {
      alert("Failed to replace component: " + err.message);
    } finally {
      setAssetTargetComponent(null);
    }
  };

  const handleResetComponent = async (comp: ComponentItem) => {
    if (!currentProject) return;
    try {
      await resetComponent(currentProject.id, comp.id);
      await refreshCurrentProject();
    } catch (err: any) {
      alert("Failed to reset component: " + err.message);
    }
  };

  const handleUpdateReplacement = async (
    comp: ComponentItem,
    data: Partial<ReplacementData>
  ) => {
    if (!currentProject) return;
    try {
      await replaceComponent(currentProject.id, comp.id, data);
      await refreshCurrentProject();
    } catch (err: any) {
      alert("Failed to update replacement settings: " + err.message);
    }
  };

  const handleBulkReplaceCategory = async (
    category: ComponentCategory,
    data: Partial<ReplacementData>
  ) => {
    if (!currentProject) return;
    try {
      await bulkReplaceCategory(currentProject.id, category, data);
      await refreshCurrentProject();
    } catch (err: any) {
      alert("Bulk replace failed: " + err.message);
    }
  };

  // Video playback
  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleSeek = (time: number) => {
    setCurrentTime(time);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  };

  // Find corresponding Reverse AI project for video stream
  const matchingReverseProject = reverseProjects.find(
    (rp) => rp.id === currentProject?.reverse_ai_project_id
  );

  const replacedCount =
    currentProject?.manifest.components.filter((c) => c.status === "replaced").length || 0;
  const totalComponents = currentProject?.manifest.components.length || 0;

  return (
    <div className="flex-1 flex flex-col min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden bg-editor-bg select-none">
      {/* Top Make Your Edit Toolbar */}
      <header className="bg-editor-card border-b border-editor-border px-3 sm:px-4 select-none z-20 shrink-0">
        <div className="min-h-14 py-2 lg:py-0 flex items-center justify-between gap-2">
          {/* Brand & Project Selector */}
          <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
            <div className="flex items-center space-x-2 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="hidden sm:block">
                <span className="font-bold tracking-wider text-sm bg-gradient-to-r from-white via-slate-200 to-purple-400 bg-clip-text text-transparent">
                  FAMONEMEDIA
                </span>
              </div>
            </div>

            {/* Workspace Switcher (Desktop) */}
            {onSwitchToReverseStudio && (
              <div className="hidden md:flex items-center bg-editor-panel p-0.5 rounded-lg border border-editor-border">
                <button
                  type="button"
                  onClick={onSwitchToReverseStudio}
                  className="flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-semibold text-slate-400 hover:text-white transition"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Reverse Studio</span>
                </button>
                <button
                  type="button"
                  className="flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Make Your Edit</span>
                </button>
              </div>
            )}

            <div className="hidden md:block h-4 w-[1px] bg-editor-border" />

            {/* Project Selector */}
            <div className="flex items-center space-x-1.5 sm:space-x-2 min-w-0">
              <div className="relative min-w-0">
                <label htmlFor="make-edit-project-select" className="sr-only">
                  Active Make Your Edit project
                </label>
                <select
                  id="make-edit-project-select"
                  value={currentProject?.id || ""}
                  onChange={(e) => handleSelectProject(e.target.value)}
                  className="appearance-none bg-editor-panel border border-editor-border hover:border-purple-500/40 text-xs text-white rounded-md pl-2.5 sm:pl-3 pr-7 sm:pr-8 py-1.5 max-w-[140px] sm:max-w-[220px] truncate focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer min-h-[36px]"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.manifest.total_components_count} components)
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-editor-muted absolute right-2 top-2.5 pointer-events-none" />
              </div>

              <button
                type="button"
                onClick={() => setIsImportModalOpen(true)}
                className="hidden sm:flex items-center space-x-1 text-xs bg-editor-panel hover:bg-editor-hover border border-editor-border text-slate-300 hover:text-white px-2.5 py-1.5 rounded-md transition min-h-[36px]"
                title="Import completed Reverse AI project into Make Your Edit"
              >
                <Plus className="w-3.5 h-3.5 text-purple-400" />
                <span className="hidden lg:inline">Import Reference</span>
                <span className="lg:hidden">Import</span>
              </button>
            </div>
          </div>

          {/* Center Status: Replaced count & badge */}
          {currentProject && (
            <div className="hidden xl:flex items-center space-x-3 text-xs">
              <span className="flex items-center space-x-1.5 bg-purple-500/10 text-purple-300 border border-purple-500/20 px-2.5 py-0.5 rounded-full text-[11px] font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                <span>
                  {replacedCount} / {totalComponents} Replaced
                </span>
              </span>

              <span className="text-[11px] text-slate-400">
                Aspect: <strong className="text-white">{currentProject.manifest.aspect_ratio}</strong> •{" "}
                {currentProject.manifest.width}x{currentProject.manifest.height} @ {currentProject.manifest.fps}fps
              </span>
            </div>
          )}

          {/* Right Action Buttons */}
          <div className="flex items-center space-x-1.5 sm:space-x-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsSmartMatchOpen(true)}
              aria-label="Smart Match"
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 bg-purple-950/40 hover:bg-purple-900/50 border border-purple-500/30 text-purple-200 text-xs rounded-lg transition min-h-[36px]"
              title="Auto-match uploaded media to components"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden md:inline">Smart Match</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAssetTargetComponent(null);
                setIsAssetLibOpen(true);
              }}
              aria-label="Asset Library"
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 bg-editor-panel hover:bg-editor-hover border border-editor-border text-slate-300 hover:text-white text-xs rounded-lg transition min-h-[36px]"
              title="Manage uploaded assets"
            >
              <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden md:inline">Asset Library</span>
            </button>

            {currentProject && (
              <button
                type="button"
                onClick={() => setIsVersionHistoryOpen(true)}
                aria-label="Version history"
                className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 bg-editor-panel hover:bg-editor-hover border border-editor-border text-slate-300 hover:text-white text-xs rounded-lg transition min-h-[36px]"
                title="Snapshots and version history"
              >
                <History className="w-3.5 h-3.5 text-slate-400" />
                <span>v{String(currentProject.active_version_number).padStart(3, "0")}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsRenderExportOpen(true)}
              className="flex items-center space-x-1.5 px-2.5 sm:px-3.5 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-lg shadow-md shadow-purple-600/20 transition min-h-[36px]"
            >
              <Video className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Render & Export</span>
              <span className="sm:hidden">Render</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close workspace menu" : "Open workspace menu"}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg bg-editor-panel border border-editor-border text-slate-300 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-editor-border py-2.5 space-y-2">
            {onSwitchToReverseStudio && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSwitchToReverseStudio();
                  }}
                  className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-slate-300 hover:text-white"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Reverse Studio</span>
                </button>
                <span className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-purple-600/20 border border-purple-500/40 text-purple-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Make Your Edit</span>
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsImportModalOpen(true);
                }}
                className="flex items-center justify-center space-x-1.5 px-3 py-2 bg-editor-panel border border-editor-border text-xs text-slate-200 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5 text-purple-400" />
                <span>Import Reference</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsSmartMatchOpen(true);
                }}
                className="flex items-center justify-center space-x-1.5 px-3 py-2 bg-purple-950/40 border border-purple-500/30 text-xs text-purple-200 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Smart Match</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAssetTargetComponent(null);
                  setIsAssetLibOpen(true);
                }}
                className="flex items-center justify-center space-x-1.5 px-3 py-2 bg-editor-panel border border-editor-border text-xs text-slate-200 rounded-lg"
              >
                <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
                <span>Asset Library</span>
              </button>
              {currentProject && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsVersionHistoryOpen(true);
                  }}
                  className="flex items-center justify-center space-x-1.5 px-3 py-2 bg-editor-panel border border-editor-border text-xs text-slate-200 rounded-lg"
                >
                  <History className="w-3.5 h-3.5 text-slate-400" />
                  <span>v{String(currentProject.active_version_number).padStart(3, "0")}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Workspace Body */}
      {currentProject ? (
        <div className="flex-1 flex flex-col lg:overflow-hidden">
          {/* Top Section: Preview First on Mobile + Collapsible Library/Inspector */}
          <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden">
            {/* Center Canvas: Video Player Preview (Always top on phones) */}
            <div className="order-1 lg:order-2 flex-1 flex flex-col bg-black/90 relative min-h-[260px] sm:min-h-[340px] lg:min-h-0 lg:overflow-hidden">
              {/* Player Top Controls */}
              <div className="min-h-9 py-1 px-3 sm:px-4 border-b border-editor-border/40 bg-editor-panel/50 flex items-center justify-between text-xs text-editor-muted gap-2">
                <div className="flex items-center space-x-2 min-w-0">
                  <Eye className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="font-medium text-slate-300 truncate">
                    {previewMode === "reference" ? "Reference Video" : "Split Comparison"}
                  </span>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="lg:hidden text-[10px] font-mono text-purple-300">
                    {replacedCount}/{totalComponents}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewMode((m) => (m === "reference" ? "split" : "reference"))
                    }
                    className={`px-2 py-1 rounded text-[10px] font-mono border transition ${
                      previewMode === "split"
                        ? "bg-purple-600/20 border-purple-500 text-purple-300"
                        : "bg-editor-panel border-editor-border text-slate-400"
                    }`}
                  >
                    <Split className="w-3 h-3 inline mr-1" />
                    Split Mode
                  </button>
                </div>
              </div>

              {/* Player Viewport */}
              <div className="flex-1 flex items-center justify-center p-2 sm:p-4 relative">
                {matchingReverseProject ? (
                  <div className="relative max-h-full max-w-full w-full lg:w-auto aspect-video bg-black rounded-xl overflow-hidden border border-editor-border shadow-2xl flex items-center justify-center">
                    <video
                      ref={videoRef}
                      src={`/api/make-edit/media/project/${encodeURIComponent(matchingReverseProject.id)}/video`}
                      controls
                      playsInline
                      onTimeUpdate={handleTimeUpdate}
                      onEnded={() => setIsPlaying(false)}
                      className="w-full h-full object-contain"
                    />

                    {/* Active Component Overlay Highlight */}
                    {selectedComponent &&
                      currentTime >= selectedComponent.start_time &&
                      currentTime <= selectedComponent.end_time && (
                        <div className="hidden sm:flex absolute top-3 left-3 bg-black/80 backdrop-blur-md border border-purple-500/50 px-3 py-1.5 rounded-lg text-xs pointer-events-none items-center space-x-2 shadow-lg animate-fade-in">
                          <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
                          <span className="font-semibold text-white">
                            {selectedComponent.status === "replaced" &&
                            (selectedComponent.replacement?.original_filename || (selectedComponent as any).replacement_data?.user_label)
                              ? (selectedComponent.replacement?.original_filename || (selectedComponent as any).replacement_data?.user_label)
                              : (selectedComponent.title || (selectedComponent as any).name)}
                          </span>
                          <span className="text-[10px] font-mono text-purple-300">
                            [{selectedComponent.category}]
                          </span>
                        </div>
                      )}
                  </div>
                ) : (
                  <div className="text-center p-6 text-editor-muted text-xs">
                    <Film className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                    <span>No reference video source available for this project.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile Panel Switcher Tabs (Library vs Inspector, collapsible) */}
            <div className="order-2 lg:hidden flex items-center gap-2 px-3 py-2 bg-editor-card border-y border-editor-border">
              <button
                type="button"
                onClick={() => setMobileSection((s) => (s === "library" ? null : "library"))}
                className={`flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition min-h-[38px] ${
                  mobileSection === "library"
                    ? "bg-cyan-600/20 border-cyan-500/50 text-cyan-300"
                    : "bg-editor-panel border-editor-border text-slate-300"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Components ({totalComponents})</span>
                {mobileSection === "library" ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setMobileSection((s) => (s === "inspector" ? null : "inspector"))}
                className={`flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition min-h-[38px] ${
                  mobileSection === "inspector"
                    ? "bg-purple-600/20 border-purple-500/50 text-purple-300"
                    : "bg-editor-panel border-editor-border text-slate-300"
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Inspector</span>
                {mobileSection === "inspector" ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Left Sidebar: Component Library */}
            <div
              className={`order-3 lg:order-1 w-full lg:w-80 flex-shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-editor-border bg-editor-card lg:overflow-hidden ${
                mobileSection === "library" ? "flex max-h-[420px] lg:max-h-none" : "hidden lg:flex"
              }`}
            >
              <ComponentLibrary
                manifest={currentProject.manifest}
                selectedComponent={selectedComponent}
                onSelectComponent={(comp) => {
                  setSelectedComponent(comp);
                  handleSeek(comp.start_time);
                }}
                onReplaceComponent={handleOpenAssetPicker}
                onResetComponent={handleResetComponent}
              />
            </div>

            {/* Right Sidebar: Component Inspector */}
            <div
              className={`order-4 lg:order-3 w-full lg:w-80 flex-shrink-0 flex-col border-b lg:border-b-0 lg:border-l border-editor-border bg-editor-card lg:overflow-hidden ${
                mobileSection === "inspector" ? "flex max-h-[460px] lg:max-h-none" : "hidden lg:flex"
              }`}
            >
              <ComponentInspector
                component={selectedComponent}
                onUpdateReplacement={handleUpdateReplacement}
                onReplaceClick={handleOpenAssetPicker}
                onResetClick={handleResetComponent}
              />
            </div>
          </div>

          {/* Bottom Section: Edit Timeline */}
          <EditTimeline
            manifest={currentProject.manifest}
            currentTime={currentTime}
            onSeek={handleSeek}
            selectedComponent={selectedComponent}
            onSelectComponent={(comp) => {
              setSelectedComponent(comp);
            }}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
          />
        </div>
      ) : (
        /* Empty State */
        <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 text-center bg-editor-panel/20 select-none">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-purple-600/20 to-indigo-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-4 shadow-xl">
            <Sparkles className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Welcome to Make Your Edit</h2>
          <p className="text-xs text-editor-muted max-w-md mb-6 leading-relaxed">
            Transform any video analyzed by Reverse AI into an editable template. Replace original
            clips, graphics, titles, and music with your own media while preserving the original
            timing, speed, and cut structure.
          </p>
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-xs px-5 py-2.5 rounded-lg shadow-lg shadow-purple-600/20 transition min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Select Reference Video to Edit</span>
          </button>
        </div>
      )}

      {/* Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-editor-panel border border-editor-border rounded-xl w-full max-w-lg max-h-[90dvh] flex flex-col p-4 sm:p-6 shadow-2xl overflow-hidden">
            <h3 className="text-sm font-bold text-white mb-1 shrink-0">
              Select Completed Reverse AI Project
            </h3>
            <p className="text-xs text-editor-muted mb-4 shrink-0">
              Make Your Edit creates an independent component manifest from the completed Reverse AI
              analysis. Original outputs are never modified.
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto mb-4 flex-1">
              {reverseProjects.length === 0 ? (
                <div className="text-xs text-editor-muted text-center py-4">
                  No Reverse AI projects found. Run a video analysis in Reverse Studio first.
                </div>
              ) : (
                reverseProjects.map((rp) => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => handleCreateFromReverse(rp.id, `Edit - ${rp.name}`)}
                    className="w-full text-left p-3 rounded-lg bg-editor-card hover:bg-purple-950/30 border border-editor-border hover:border-purple-500/50 cursor-pointer flex items-center justify-between transition group min-h-[48px]"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-xs font-semibold text-white group-hover:text-purple-300 truncate">
                        {rp.name}
                      </div>
                      <div className="text-[10px] text-editor-muted font-mono">
                        {rp.timeline ? `${rp.timeline.total_clips} detected shots` : "Analyzed"}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-purple-400 group-hover:translate-x-1 transition shrink-0" />
                  </button>
                ))
              )}
            </div>

            <div className="flex justify-end shrink-0">
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="px-4 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <AssetLibraryModal
        isOpen={isAssetLibOpen}
        onClose={() => setIsAssetLibOpen(false)}
        targetComponent={assetTargetComponent}
        onSelectForReplacement={handleSelectAssetForReplacement}
      />

      {currentProject && (
        <>
          <SmartMatchModal
            projectId={currentProject.id}
            isOpen={isSmartMatchOpen}
            onClose={() => setIsSmartMatchOpen(false)}
            onApplied={refreshCurrentProject}
          />

          <RenderExportModal
            projectId={currentProject.id}
            projectName={currentProject.name}
            isOpen={isRenderExportOpen}
            onClose={() => setIsRenderExportOpen(false)}
          />

          <VersionHistoryModal
            project={currentProject}
            isOpen={isVersionHistoryOpen}
            onClose={() => setIsVersionHistoryOpen(false)}
            onRestored={refreshCurrentProject}
          />
        </>
      )}
    </div>
  );
};
