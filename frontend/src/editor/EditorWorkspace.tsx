"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Film,
  Sparkles,
  Download,
  Share2,
  Save,
  Undo2,
  Redo2,
  Play,
  Pause,
  ArrowLeft,
  ChevronDown,
  Layers,
  FileCode,
  Sliders,
  Check,
  Image as ImageIcon,
  Menu,
  X,
  ChevronUp,
} from "lucide-react";
import {
  EditorProject,
  EditorTrack,
  EditorClip,
  AspectRatioPreset,
  TimelineMarker,
} from "./types";
import {
  createEditorProject,
  listEditorProjects,
  getEditorProject,
  saveEditorProject,
} from "./api";
import { EditorPlayer } from "./EditorPlayer";
import { EditorTimeline } from "./EditorTimeline";
import { EditorSidebar } from "./EditorSidebar";
import { EditorInspector } from "./EditorInspector";
import { ShotcutExportModal } from "./ShotcutExportModal";
import { EditorRenderModal } from "./EditorRenderModal";

interface EditorWorkspaceProps {
  onBackToPortal: () => void;
  onSwitchToReverseStudio: () => void;
  onSwitchToMakeEdit: () => void;
  onSwitchToAIVideo?: () => void;
  onSwitchToPhotoEdit?: () => void;
}

export const EditorWorkspace: React.FC<EditorWorkspaceProps> = ({
  onBackToPortal,
  onSwitchToReverseStudio,
  onSwitchToMakeEdit,
  onSwitchToAIVideo,
  onSwitchToPhotoEdit,
}) => {
  const [project, setProject] = useState<EditorProject | null>(null);
  const [allProjects, setAllProjects] = useState<EditorProject[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedClip, setSelectedClip] = useState<EditorClip | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"sidebar" | "inspector" | null>("sidebar");

  // Modals
  const [isShotcutModalOpen, setIsShotcutModalOpen] = useState(false);
  const [isRenderModalOpen, setIsRenderModalOpen] = useState(false);

  // Load or create initial project
  useEffect(() => {
    async function init() {
      try {
        const projs = await listEditorProjects();
        setAllProjects(projs);
        if (projs.length > 0) {
          const loaded = await getEditorProject(projs[0].id);
          setProject(loaded);
        } else {
          const created = await createEditorProject("My Creative Edit", "16:9");
          setProject(created);
          setAllProjects([created]);
        }
      } catch (err) {
        console.error("Editor initialization error:", err);
      }
    }
    init();
  }, []);

  // Playback timer loop
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());

  useEffect(() => {
    if (!isPlaying) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    lastTimeRef.current = performance.now();

    const loop = (now: number) => {
      const deltaSec = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      setCurrentTime((prev) => {
        if (!project) return 0;
        const nextTime = prev + deltaSec;
        if (nextTime >= project.total_duration_sec && project.total_duration_sec > 0) {
          setIsPlaying(false);
          return 0;
        }
        return nextTime;
      });

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, project]);

  // Undo / Redo History Stacks
  const [pastStates, setPastStates] = useState<EditorProject[]>([]);
  const [futureStates, setFutureStates] = useState<EditorProject[]>([]);

  const recordHistory = useCallback((curr: EditorProject) => {
    setPastStates((prev) => [...prev.slice(-30), JSON.parse(JSON.stringify(curr))]);
    setFutureStates([]);
  }, []);

  const handleUndo = useCallback(() => {
    if (pastStates.length === 0 || !project) return;
    const previous = pastStates[pastStates.length - 1];
    const newPast = pastStates.slice(0, pastStates.length - 1);
    setFutureStates((prev) => [JSON.parse(JSON.stringify(project)), ...prev]);
    setPastStates(newPast);
    setProject(previous);
    if (selectedClip && !previous.tracks.some((t) => t.clips.some((c) => c.id === selectedClip.id))) {
      setSelectedClip(null);
    }
    handleSave(previous);
  }, [pastStates, project, selectedClip]);

  const handleRedo = useCallback(() => {
    if (futureStates.length === 0 || !project) return;
    const next = futureStates[0];
    const newFuture = futureStates.slice(1);
    setPastStates((prev) => [...prev, JSON.parse(JSON.stringify(project))]);
    setFutureStates(newFuture);
    setProject(next);
    handleSave(next);
  }, [futureStates, project]);

  // Spacebar and Undo/Redo keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === "z" || e.key === "Z")) {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && ((e.shiftKey && (e.key === "z" || e.key === "Z")) || e.key === "y" || e.key === "Y")) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleUndo, handleRedo]);

  // Save project helper
  const handleSave = useCallback(
    async (projToSave?: EditorProject) => {
      const target = projToSave || project;
      if (!target) return;
      try {
        setIsSaving(true);
        const updated = await saveEditorProject(target.id, target);
        setProject(updated);
        setLastSaved(new Date().toLocaleTimeString());
      } catch (err) {
        console.error("Save error:", err);
      } finally {
        setIsSaving(false);
      }
    },
    [project]
  );

  // Timeline Clip Manipulations
  const handleUpdateClip = (clipId: string, partial: Partial<EditorClip>) => {
    if (!project) return;
    const nextTracks = project.tracks.map((track) => ({
      ...track,
      clips: track.clips.map((c) => (c.id === clipId ? { ...c, ...partial } : c)),
    }));

    // Update total duration
    const maxDur = Math.max(
      ...nextTracks.flatMap((t) => t.clips.map((c) => c.start_time + c.duration)),
      0
    );

    const updatedProj: EditorProject = {
      ...project,
      tracks: nextTracks,
      total_duration_sec: Math.max(maxDur, 0),
    };

    setProject(updatedProj);
    if (selectedClip && selectedClip.id === clipId) {
      setSelectedClip({ ...selectedClip, ...partial });
    }
  };

  const handleDeleteClip = (clipId: string) => {
    if (!project) return;
    recordHistory(project);
    const nextTracks = project.tracks.map((track) => ({
      ...track,
      clips: track.clips.filter((c) => c.id !== clipId),
    }));

    const maxDur = Math.max(
      ...nextTracks.flatMap((t) => t.clips.map((c) => c.start_time + c.duration)),
      0
    );

    const updatedProj: EditorProject = {
      ...project,
      tracks: nextTracks,
      total_duration_sec: Math.max(maxDur, 0),
    };

    setProject(updatedProj);
    if (selectedClip?.id === clipId) {
      setSelectedClip(null);
    }
    handleSave(updatedProj);
  };

  const handleRippleDeleteClip = (clipId: string) => {
    if (!project) return;
    recordHistory(project);

    let clipToDelete: EditorClip | null = null;
    for (const track of project.tracks) {
      const found = track.clips.find((c) => c.id === clipId);
      if (found) {
        clipToDelete = found;
        break;
      }
    }
    if (!clipToDelete) return;

    const deletedDuration = clipToDelete.duration;
    const deletedStart = clipToDelete.start_time;

    const nextTracks = project.tracks.map((track) => {
      const hasClip = track.clips.some((c) => c.id === clipId);
      if (!hasClip) return track;

      const newClips = track.clips
        .filter((c) => c.id !== clipId)
        .map((c) => {
          if (c.start_time > deletedStart) {
            return {
              ...c,
              start_time: Math.max(0, c.start_time - deletedDuration),
            };
          }
          return c;
        });

      return { ...track, clips: newClips };
    });

    const maxDur = Math.max(
      ...nextTracks.flatMap((t) => t.clips.map((c) => c.start_time + c.duration)),
      0
    );

    const updatedProj: EditorProject = {
      ...project,
      tracks: nextTracks,
      total_duration_sec: Math.max(maxDur, 0),
    };

    setProject(updatedProj);
    if (selectedClip?.id === clipId) {
      setSelectedClip(null);
    }
    handleSave(updatedProj);
  };

  const handleDuplicateClip = (clipId: string) => {
    if (!project) return;
    recordHistory(project);

    let targetClip: EditorClip | null = null;
    let targetTrackId: string | null = null;

    for (const track of project.tracks) {
      const found = track.clips.find((c) => c.id === clipId);
      if (found) {
        targetClip = found;
        targetTrackId = track.id;
        break;
      }
    }

    if (!targetClip || !targetTrackId) return;

    const duplicatedClip: EditorClip = {
      ...JSON.parse(JSON.stringify(targetClip)),
      id: `clip_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: `${targetClip.name} (Copy)`,
      start_time: targetClip.start_time + targetClip.duration,
    };

    const nextTracks = project.tracks.map((track) => {
      if (track.id !== targetTrackId) return track;
      return {
        ...track,
        clips: [...track.clips, duplicatedClip],
      };
    });

    const maxDur = Math.max(
      ...nextTracks.flatMap((t) => t.clips.map((c) => c.start_time + c.duration)),
      0
    );

    const updatedProj: EditorProject = {
      ...project,
      tracks: nextTracks,
      total_duration_sec: Math.max(maxDur, 0),
    };

    setProject(updatedProj);
    setSelectedClip(duplicatedClip);
    handleSave(updatedProj);
  };

  const handleFreezeFrame = (clipId: string, freezeTime: number) => {
    if (!project) return;
    const track = project.tracks.find((t) => t.clips.some((c) => c.id === clipId));
    if (!track) return;

    const clip = track.clips.find((c) => c.id === clipId);
    if (!clip) return;

    const firstHalfDuration = freezeTime - clip.start_time;
    const secondHalfDuration = clip.duration - firstHalfDuration;
    if (firstHalfDuration < 0.1 || secondHalfDuration < 0.1) return;

    recordHistory(project);
    const freezeDuration = 3.0; // 3 seconds freeze

    const clipPart1: EditorClip = {
      ...clip,
      duration: firstHalfDuration,
    };

    const freezeClip: EditorClip = {
      ...JSON.parse(JSON.stringify(clip)),
      id: `${clip.id}_freeze_${Date.now().toString().slice(-4)}`,
      name: `${clip.name} (Freeze)`,
      start_time: freezeTime,
      duration: freezeDuration,
      speed: 0.0001,
    };

    const clipPart2: EditorClip = {
      ...clip,
      id: `${clip.id}_part2_${Date.now().toString().slice(-4)}`,
      start_time: freezeTime + freezeDuration,
      duration: secondHalfDuration,
      trim_in: (clip.trim_in || 0) + firstHalfDuration,
    };

    const nextTracks = project.tracks.map((t) => {
      if (t.id !== track.id) return t;
      const newClips: EditorClip[] = [];
      for (const c of t.clips) {
        if (c.id === clipId) {
          newClips.push(clipPart1, freezeClip, clipPart2);
        } else if (c.start_time > freezeTime) {
          newClips.push({
            ...c,
            start_time: c.start_time + freezeDuration,
          });
        } else {
          newClips.push(c);
        }
      }
      return { ...t, clips: newClips };
    });

    const maxDur = Math.max(
      ...nextTracks.flatMap((t) => t.clips.map((c) => c.start_time + c.duration)),
      0
    );

    const updatedProj: EditorProject = {
      ...project,
      tracks: nextTracks,
      total_duration_sec: Math.max(maxDur, 0),
    };

    setProject(updatedProj);
    setSelectedClip(freezeClip);
    handleSave(updatedProj);
  };

  const handleSplitClip = (clipId: string, splitTime: number) => {
    if (!project) return;
    const track = project.tracks.find((t) => t.clips.some((c) => c.id === clipId));
    if (!track) return;

    const clip = track.clips.find((c) => c.id === clipId);
    if (!clip) return;

    const firstHalfDuration = splitTime - clip.start_time;
    const secondHalfDuration = clip.duration - firstHalfDuration;
    if (firstHalfDuration < 0.1 || secondHalfDuration < 0.1) return;

    recordHistory(project);

    const clip1: EditorClip = {
      ...clip,
      duration: firstHalfDuration,
    };

    const clip2: EditorClip = {
      ...clip,
      id: `${clip.id}_part2_${Date.now().toString().slice(-4)}`,
      start_time: splitTime,
      duration: secondHalfDuration,
      trim_in: (clip.trim_in || 0) + firstHalfDuration,
    };

    const nextTracks = project.tracks.map((t) => {
      if (t.id !== track.id) return t;
      const newClips = t.clips.flatMap((c) => (c.id === clipId ? [clip1, clip2] : [c]));
      return { ...t, clips: newClips };
    });

    const updatedProj: EditorProject = {
      ...project,
      tracks: nextTracks,
    };

    setProject(updatedProj);
    setSelectedClip(clip2);
    handleSave(updatedProj);
  };

  const handleAddMarker = (time: number, label?: string) => {
    if (!project) return;
    recordHistory(project);
    const newMarker: TimelineMarker = {
      id: `m_${Date.now()}`,
      time,
      label: label || `Marker ${Math.round(time)}s`,
      color: "#06b6d4",
    };
    const updatedProj: EditorProject = {
      ...project,
      markers: [...(project.markers || []), newMarker],
    };
    setProject(updatedProj);
    handleSave(updatedProj);
  };

  const handleDeleteMarker = (markerId: string) => {
    if (!project) return;
    recordHistory(project);
    const updatedProj: EditorProject = {
      ...project,
      markers: (project.markers || []).filter((m) => m.id !== markerId),
    };
    setProject(updatedProj);
    handleSave(updatedProj);
  };

  const handleAddClipToTrack = (newClip: EditorClip) => {
    if (!project) return;
    recordHistory(project);
    const nextTracks = project.tracks.map((track) => {
      if (track.id === newClip.track_id) {
        return { ...track, clips: [...track.clips, newClip] };
      }
      return track;
    });

    const maxDur = Math.max(
      ...nextTracks.flatMap((t) => t.clips.map((c) => c.start_time + c.duration)),
      0
    );

    const updatedProj: EditorProject = {
      ...project,
      tracks: nextTracks,
      total_duration_sec: Math.max(maxDur, 0),
    };

    setProject(updatedProj);
    setSelectedClip(newClip);
    handleSave(updatedProj);
  };

  const handleAspectRatioChange = (aspect: AspectRatioPreset) => {
    if (!project) return;
    recordHistory(project);
    const updated = { ...project, aspect_ratio: aspect };
    setProject(updated);
    handleSave(updated);
  };

  const handleToggleTrackMute = (trackId: string) => {
    if (!project) return;
    const nextTracks = project.tracks.map((t) => (t.id === trackId ? { ...t, is_muted: !t.is_muted } : t));
    setProject({ ...project, tracks: nextTracks });
  };

  const handleToggleTrackLock = (trackId: string) => {
    if (!project) return;
    const nextTracks = project.tracks.map((t) => (t.id === trackId ? { ...t, is_locked: !t.is_locked } : t));
    setProject({ ...project, tracks: nextTracks });
  };

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center bg-editor-bg select-none">
        <div className="flex items-center space-x-3 text-cyan-400">
          <Film className="w-6 h-6 animate-pulse" />
          <span className="font-semibold text-sm">Loading CapCut + Shotcut Combined Editor...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden bg-editor-bg select-none">
      {/* Top Application Header */}
      <header className="bg-editor-card border-b border-editor-border px-3 sm:px-4 z-20 shrink-0">
        <div className="min-h-14 py-2 lg:py-0 flex items-center justify-between gap-2">
          {/* Left: Brand & Return Navigation */}
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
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

            <div className="flex items-center space-x-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-600/30 shrink-0">
                <Film className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-xs sm:text-sm bg-gradient-to-r from-white via-slate-200 to-cyan-400 bg-clip-text text-transparent truncate">
                Creative Editor
              </span>
            </div>

            <div className="hidden xl:block h-4 w-[1px] bg-editor-border" />

            {/* Module Switcher Pills (Desktop) */}
            <div className="hidden xl:flex items-center bg-editor-panel p-0.5 rounded-lg border border-editor-border">
              <button
                type="button"
                onClick={onSwitchToReverseStudio}
                className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-slate-400 hover:text-white transition"
              >
                <Film className="w-3.5 h-3.5" />
                <span>Reverse Studio</span>
              </button>
              <button
                type="button"
                onClick={onSwitchToMakeEdit}
                className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-purple-300 hover:text-white transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Make Your Edit</span>
              </button>
              <button
                type="button"
                className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-cyan-600 text-white shadow-sm"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-200" />
                <span>Creative Editor</span>
              </button>
              {onSwitchToAIVideo && (
                <button
                  type="button"
                  onClick={onSwitchToAIVideo}
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-emerald-400 hover:text-white transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>AI Video Generate</span>
                </button>
              )}
              {onSwitchToPhotoEdit && (
                <button
                  type="button"
                  onClick={onSwitchToPhotoEdit}
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-cyan-400 hover:text-white transition"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Photo Edit</span>
                </button>
              )}
            </div>
          </div>

          {/* Center: Project Title & Aspect Ratio (Desktop/Tablet) */}
          <div className="hidden md:flex items-center space-x-2">
            <label htmlFor="editor-project-title" className="sr-only">
              Project title
            </label>
            <input
              id="editor-project-title"
              type="text"
              value={project.name}
              onChange={(e) => setProject({ ...project, name: e.target.value })}
              onBlur={() => handleSave()}
              className="bg-transparent hover:bg-editor-panel border border-transparent hover:border-editor-border focus:border-cyan-500 rounded px-2 py-1 text-white font-bold text-xs text-center focus:outline-none transition max-w-[160px]"
            />

            <label htmlFor="editor-aspect-ratio" className="sr-only">
              Aspect ratio
            </label>
            <select
              id="editor-aspect-ratio"
              value={project.aspect_ratio}
              onChange={(e) => handleAspectRatioChange(e.target.value as AspectRatioPreset)}
              className="bg-editor-panel border border-editor-border text-xs text-cyan-300 rounded-md px-2 py-1 font-mono focus:outline-none cursor-pointer min-h-[34px]"
            >
              <option value="16:9">16:9 (Landscape)</option>
              <option value="9:16">9:16 (TikTok/Reels)</option>
              <option value="1:1">1:1 (Square)</option>
              <option value="4:5">4:5 (Portrait)</option>
              <option value="21:9">21:9 (Cinematic)</option>
            </select>
          </div>

          {/* Right: Export & Render Actions */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            {/* Undo / Redo */}
            <div className="flex items-center bg-editor-panel rounded-lg border border-editor-border p-0.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={pastStates.length === 0}
                aria-label="Undo"
                className="p-1.5 rounded hover:bg-slate-700 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition min-h-[32px] min-w-[32px] flex items-center justify-center"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={futureStates.length === 0}
                aria-label="Redo"
                className="p-1.5 rounded hover:bg-slate-700 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition min-h-[32px] min-w-[32px] flex items-center justify-center"
                title="Redo (Ctrl+Y)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Save Status */}
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={isSaving}
              aria-label="Save Project"
              className="hidden sm:flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-editor-panel hover:bg-slate-700 text-slate-300 text-xs border border-editor-border transition min-h-[36px]"
              title="Save Project"
            >
              <Save className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden lg:inline">{isSaving ? "Saving..." : lastSaved ? `Saved ${lastSaved}` : "Save"}</span>
            </button>

            {/* Export to Shotcut Desktop */}
            <button
              type="button"
              onClick={() => setIsShotcutModalOpen(true)}
              className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-editor-panel hover:bg-slate-700 border border-editor-border hover:border-cyan-500/50 text-slate-200 hover:text-white text-xs font-semibold transition min-h-[36px]"
            >
              <FileCode className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden lg:inline">Shotcut Desktop (.mlt)</span>
              <span className="lg:hidden">.mlt</span>
            </button>

            {/* Render Final MP4 */}
            <button
              type="button"
              onClick={() => setIsRenderModalOpen(true)}
              className="flex items-center space-x-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-600/20 transition min-h-[36px]"
            >
              <Film className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Render Video</span>
              <span className="sm:hidden">Render</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close editor navigation menu" : "Open editor navigation menu"}
              aria-expanded={mobileMenuOpen}
              className="xl:hidden p-2 rounded-lg bg-editor-panel border border-editor-border text-slate-300 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Collapsible Mobile/Tablet Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-editor-border py-2.5 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:hidden">
              <div>
                <label htmlFor="editor-project-title-mobile" className="text-[10px] text-editor-muted uppercase block mb-1">
                  Project Name
                </label>
                <input
                  id="editor-project-title-mobile"
                  type="text"
                  value={project.name}
                  onChange={(e) => setProject({ ...project, name: e.target.value })}
                  onBlur={() => handleSave()}
                  className="w-full bg-editor-panel border border-editor-border rounded-lg px-2.5 py-1.5 text-white text-xs"
                />
              </div>
              <div>
                <label htmlFor="editor-aspect-ratio-mobile" className="text-[10px] text-editor-muted uppercase block mb-1">
                  Aspect Ratio
                </label>
                <select
                  id="editor-aspect-ratio-mobile"
                  value={project.aspect_ratio}
                  onChange={(e) => handleAspectRatioChange(e.target.value as AspectRatioPreset)}
                  className="w-full bg-editor-panel border border-editor-border text-xs text-cyan-300 rounded-lg px-2.5 py-1.5 font-mono"
                >
                  <option value="16:9">16:9 (Landscape)</option>
                  <option value="9:16">9:16 (TikTok/Reels)</option>
                  <option value="1:1">1:1 (Square)</option>
                  <option value="4:5">4:5 (Portrait)</option>
                  <option value="21:9">21:9 (Cinematic)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSwitchToReverseStudio();
                }}
                className="flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-slate-300 hover:text-white"
              >
                <Film className="w-3.5 h-3.5" />
                <span>Reverse Studio</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSwitchToMakeEdit();
                }}
                className="flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-purple-300"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Make Edit</span>
              </button>
              {onSwitchToAIVideo && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSwitchToAIVideo();
                  }}
                  className="flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-emerald-400"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Video</span>
                </button>
              )}
              {onSwitchToPhotoEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSwitchToPhotoEdit();
                  }}
                  className="flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-cyan-400"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Photo Edit</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  handleSave();
                  setMobileMenuOpen(false);
                }}
                className="sm:hidden flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-slate-200"
              >
                <Save className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isSaving ? "Saving..." : "Save"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsShotcutModalOpen(true);
                }}
                className="sm:hidden flex items-center justify-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-editor-panel border border-editor-border text-cyan-300"
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Export .mlt</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Workspace Layout: Center Player Top on Mobile + Collapsible Sidebar/Inspector */}
      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden">
        {/* Center Live Video & Overlay Player */}
        <div className="order-1 lg:order-2 flex-1 flex flex-col min-w-0 lg:overflow-hidden">
          <EditorPlayer
            project={project}
            currentTime={currentTime}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onSeek={setCurrentTime}
            selectedClip={selectedClip}
          />
        </div>

        {/* Mobile Panel Toggle Tabs */}
        <div className="order-2 lg:hidden flex items-center gap-2 px-3 py-2 bg-editor-card border-y border-editor-border">
          <button
            type="button"
            onClick={() => setMobilePanel((p) => (p === "sidebar" ? null : "sidebar"))}
            className={`flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition min-h-[38px] ${
              mobilePanel === "sidebar"
                ? "bg-cyan-600/20 border-cyan-500/50 text-cyan-300"
                : "bg-editor-panel border-editor-border text-slate-300"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Media & Tools</span>
            {mobilePanel === "sidebar" ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setMobilePanel((p) => (p === "inspector" ? null : "inspector"))}
            className={`flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition min-h-[38px] ${
              mobilePanel === "inspector"
                ? "bg-purple-600/20 border-purple-500/50 text-purple-300"
                : "bg-editor-panel border-editor-border text-slate-300"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Clip Inspector</span>
            {mobilePanel === "inspector" ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Left Media & Presets Sidebar */}
        <div className={`order-3 lg:order-1 lg:flex lg:overflow-hidden ${mobilePanel === "sidebar" ? "flex max-h-[430px] lg:max-h-none" : "hidden"}`}>
          <EditorSidebar
            project={project}
            onAddClipToTrack={handleAddClipToTrack}
            onProjectUpdated={(updated) => setProject(updated)}
          />
        </div>

        {/* Right Clip Inspector */}
        <div className={`order-4 lg:order-3 lg:flex lg:overflow-hidden ${mobilePanel === "inspector" ? "flex max-h-[460px] lg:max-h-none" : "hidden"}`}>
          <EditorInspector
            clip={selectedClip}
            currentTime={currentTime}
            onUpdateClip={handleUpdateClip}
            onDeleteClip={handleDeleteClip}
          />
        </div>
      </div>

      {/* Bottom Multitrack Timeline */}
      <EditorTimeline
        project={project}
        currentTime={currentTime}
        onSeek={setCurrentTime}
        selectedClip={selectedClip}
        onSelectClip={setSelectedClip}
        onUpdateClip={handleUpdateClip}
        onDeleteClip={handleDeleteClip}
        onRippleDeleteClip={handleRippleDeleteClip}
        onDuplicateClip={handleDuplicateClip}
        onFreezeFrame={handleFreezeFrame}
        onSplitClip={handleSplitClip}
        onToggleTrackMute={handleToggleTrackMute}
        onToggleTrackLock={handleToggleTrackLock}
        onAddMarker={handleAddMarker}
        onDeleteMarker={handleDeleteMarker}
      />

      {/* Export & Render Modals */}
      <ShotcutExportModal
        isOpen={isShotcutModalOpen}
        onClose={() => setIsShotcutModalOpen(false)}
        project={project}
      />

      <EditorRenderModal
        isOpen={isRenderModalOpen}
        onClose={() => setIsRenderModalOpen(false)}
        project={project}
      />
    </div>
  );
};
