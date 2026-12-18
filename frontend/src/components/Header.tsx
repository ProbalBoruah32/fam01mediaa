"use client";

import React, { useState } from "react";
import {
  Film,
  Download,
  Settings as SettingsIcon,
  Plus,
  Cpu,
  HardDrive,
  Layers,
  ChevronDown,
  Sparkles,
  Image as ImageIcon,
  Menu,
  X,
} from "lucide-react";
import { Project, HardwareInfo } from "../lib/types";

export type WorkspaceMode =
  | "dashboard"
  | "landing"
  | "reverse"
  | "make-edit"
  | "editor"
  | "ai-video"
  | "photo-edit";

interface HeaderProps {
  currentProject: Project | null;
  projects: Project[];
  onSelectProject: (projectId: string) => void;
  onNewProject: () => void;
  onOpenExport: () => void;
  onOpenSettings: () => void;
  hardware: HardwareInfo | null;
  workspaceMode?: WorkspaceMode;
  onWorkspaceModeChange?: (mode: WorkspaceMode) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentProject,
  projects,
  onSelectProject,
  onNewProject,
  onOpenExport,
  onOpenSettings,
  hardware,
  workspaceMode,
  onWorkspaceModeChange,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSwitchMode = (mode: WorkspaceMode) => {
    setMobileMenuOpen(false);
    onWorkspaceModeChange?.(mode);
  };

  return (
    <header className="bg-editor-card border-b border-editor-border select-none z-30 shrink-0">
      <div className="min-h-14 px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
        {/* Brand & Project Selector */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => handleSwitchMode("dashboard")}
            className="flex items-center space-x-2 text-left group shrink-0 min-h-[40px]"
            aria-label="Return to Dashboard"
            title="Return to Dashboard"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform">
              <Film className="w-4 h-4 text-white" />
            </div>
            <span className="hidden sm:inline font-bold tracking-wider text-sm bg-gradient-to-r from-white via-slate-200 to-cyan-400 bg-clip-text text-transparent group-hover:text-cyan-300">
              FAMONEMEDIA
            </span>
          </button>

          {/* Desktop Workspace Switcher */}
          {onWorkspaceModeChange && (
            <nav
              aria-label="Workspace navigation"
              className="hidden xl:flex items-center bg-editor-panel p-0.5 rounded-lg border border-editor-border shrink-0"
            >
              <button
                type="button"
                onClick={() => handleSwitchMode("dashboard")}
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  workspaceMode === "dashboard"
                    ? "bg-slate-700 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <span>Dashboard</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("reverse")}
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  workspaceMode === "reverse"
                    ? "bg-cyan-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Reverse Studio</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("make-edit")}
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  workspaceMode === "make-edit"
                    ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm"
                    : "text-purple-300 hover:text-white"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Make Your Edit</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("editor")}
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  workspaceMode === "editor"
                    ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-sm"
                    : "text-cyan-300 hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Creative Editor</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("ai-video")}
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  workspaceMode === "ai-video"
                    ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm"
                    : "text-emerald-400 hover:text-white"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>AI Video</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("photo-edit")}
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  workspaceMode === "photo-edit"
                    ? "bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-sm"
                    : "text-cyan-400 hover:text-white"
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                <span>Photo Edit</span>
              </button>
            </nav>
          )}

          <div className="hidden sm:block h-4 w-[1px] bg-editor-border shrink-0" />

          {/* Project Dropdown & New Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 sm:flex-initial">
            <div className="relative min-w-0 flex-1 sm:flex-initial">
              <label htmlFor="reverse-project-select" className="sr-only">
                Select Reverse Studio Project
              </label>
              <select
                id="reverse-project-select"
                value={currentProject?.id || ""}
                onChange={(e) => onSelectProject(e.target.value)}
                className="w-full sm:w-auto max-w-[170px] sm:max-w-[230px] appearance-none bg-editor-panel border border-editor-border hover:border-editor-muted/50 text-xs text-white rounded-md pl-2.5 pr-7 py-2 min-h-[38px] focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer truncate"
              >
                {projects.length === 0 ? (
                  <option value="">No projects yet</option>
                ) : (
                  projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.timeline ? `(${p.timeline.total_clips} shots)` : ""}
                    </option>
                  ))
                )}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-editor-muted absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={onNewProject}
              className="flex items-center space-x-1 text-xs bg-editor-panel hover:bg-editor-hover border border-editor-border text-slate-300 hover:text-white px-2.5 py-2 min-h-[38px] rounded-md transition shrink-0"
              aria-label="Create new reverse engineering project"
              title="Create new reverse engineering project"
            >
              <Plus className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">New</span>
            </button>
          </div>
        </div>

        {/* Right Controls & Hardware Specs */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {hardware && (
            <div className="hidden 2xl:flex items-center space-x-3 text-[11px] text-editor-muted bg-editor-panel/70 border border-editor-border px-2.5 py-1 rounded-md font-mono">
              <div className="flex items-center space-x-1" title="Logical CPU threads">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>{hardware.cpu_count_logical}T ({hardware.cpu_percent}%)</span>
              </div>
              <div className="h-3 w-[1px] bg-editor-border" />
              <div className="flex items-center space-x-1" title="Free physical RAM">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                <span>{hardware.ram_available_gb}GB Free</span>
              </div>
              <div className="h-3 w-[1px] bg-editor-border" />
              <div className="flex items-center space-x-1" title="Free disk storage">
                <HardDrive className="w-3.5 h-3.5 text-amber-400" />
                <span>{hardware.disk_free_gb}GB</span>
              </div>
            </div>
          )}

          {currentProject?.timeline && (
            <button
              type="button"
              onClick={onOpenExport}
              className="hidden sm:flex items-center space-x-1.5 text-xs bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium px-3 py-2 min-h-[38px] rounded-md shadow-md shadow-cyan-600/20 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Timeline</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md bg-editor-panel hover:bg-editor-hover border border-editor-border text-slate-300 hover:text-white transition"
            aria-label="Hardware specs and local model status"
            title="Hardware specs & local model status"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>

          {/* Compact Collapsible Navigation Menu Trigger for Phone / Tablet / Compact Desktop */}
          {onWorkspaceModeChange && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="xl:hidden p-2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md bg-editor-panel hover:bg-editor-hover border border-editor-border text-slate-200 hover:text-white transition"
              aria-label={mobileMenuOpen ? "Close workspace menu" : "Open workspace menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Workspace Navigation Drawer for Small/Medium Screens */}
      {mobileMenuOpen && onWorkspaceModeChange && (
        <div className="xl:hidden border-t border-editor-border bg-editor-panel/95 px-3 py-3 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleSwitchMode("dashboard")}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-lg bg-editor-card border border-editor-border text-xs font-semibold text-slate-200 hover:border-cyan-500/50"
            >
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("reverse")}
              className={`flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-lg border text-xs font-semibold ${
                workspaceMode === "reverse"
                  ? "bg-cyan-600 border-cyan-400 text-white"
                  : "bg-editor-card border-editor-border text-slate-200"
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Reverse Studio</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("make-edit")}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-lg bg-editor-card border border-purple-500/30 text-xs font-semibold text-purple-200"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>Make Your Edit</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("editor")}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-lg bg-editor-card border border-blue-500/30 text-xs font-semibold text-cyan-200"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Creative Editor</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("ai-video")}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-lg bg-editor-card border border-emerald-500/30 text-xs font-semibold text-emerald-300"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>AI Video</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("photo-edit")}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-lg bg-editor-card border border-cyan-500/30 text-xs font-semibold text-cyan-300"
            >
              <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
              <span>Photo Edit</span>
            </button>
          </div>

          {currentProject?.timeline && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenExport();
              }}
              className="sm:hidden w-full flex items-center justify-center space-x-2 text-xs bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-semibold px-3 py-2.5 min-h-[42px] rounded-lg"
            >
              <Download className="w-4 h-4" />
              <span>Export Timeline</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
