"use client";

import React from "react";
import {
  Film,
  LayoutGrid,
  FileText,
  Type,
  Activity,
  UploadCloud,
  Sparkles,
  ArrowRight,
} from "lucide-react";

export type ActiveTab = "editor" | "storyboard" | "transcript" | "ocr" | "system";

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onUploadClick: () => void;
  hasVideo: boolean;
  hasTimeline: boolean;
  totalClips?: number;
  totalText?: number;
  totalTranscript?: number;
  onSwitchToMakeEdit?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  onUploadClick,
  hasTimeline,
  totalClips = 0,
  totalText = 0,
  totalTranscript = 0,
  onSwitchToMakeEdit,
}) => {
  const tabs = [
    {
      id: "editor" as ActiveTab,
      label: "Timeline",
      sublabel: "Multitrack",
      icon: Film,
      badge: hasTimeline ? `${totalClips}` : undefined,
    },
    {
      id: "storyboard" as ActiveTab,
      label: "Storyboard",
      sublabel: "Shot Inventory",
      icon: LayoutGrid,
      badge: hasTimeline ? `${totalClips}` : undefined,
    },
    {
      id: "transcript" as ActiveTab,
      label: "Speech",
      sublabel: "Whisper VAD",
      icon: FileText,
      badge: totalTranscript > 0 ? `${totalTranscript}` : undefined,
    },
    {
      id: "ocr" as ActiveTab,
      label: "Text",
      sublabel: "PP-OCR",
      icon: Type,
      badge: totalText > 0 ? `${totalText}` : undefined,
    },
    {
      id: "system" as ActiveTab,
      label: "Engine",
      sublabel: "Local Hardware",
      icon: Activity,
    },
  ];

  return (
    <aside className="w-full lg:w-56 bg-editor-card border-b lg:border-b-0 lg:border-r border-editor-border flex flex-col justify-between select-none py-2 lg:py-3 z-10 shrink-0">
      {/* Compact Horizontal Strip on Mobile/Tablet, Vertical Sidebar on Desktop */}
      <div className="px-2 sm:px-3 lg:px-2 flex lg:flex-col items-center lg:items-stretch gap-2 lg:space-y-4 overflow-x-auto">
        {/* Upload Button */}
        <button
          type="button"
          onClick={onUploadClick}
          className="shrink-0 lg:w-full flex items-center justify-center lg:justify-start space-x-2 bg-gradient-to-r from-cyan-600/90 to-blue-600/90 hover:from-cyan-500 hover:to-blue-500 text-white px-3 py-2 lg:p-2.5 min-h-[40px] rounded-lg border border-cyan-400/30 shadow-md shadow-cyan-600/10 transition group"
          aria-label="Upload Media"
        >
          <UploadCloud className="w-4 h-4 lg:w-5 lg:h-5 flex-shrink-0 text-cyan-200 group-hover:scale-110 transition" />
          <div className="text-left">
            <div className="text-xs font-semibold whitespace-nowrap">Upload</div>
            <div className="hidden lg:block text-[10px] text-cyan-200/80">MP4 / MOV / MKV</div>
          </div>
        </button>

        {/* Navigation Tabs */}
        <nav
          aria-label="Reverse Studio sections"
          className="flex lg:flex-col items-center lg:items-stretch gap-1 lg:space-y-1 flex-1"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`shrink-0 lg:w-full flex items-center justify-between px-2.5 py-2 lg:p-2 min-h-[40px] rounded-lg text-left transition whitespace-nowrap ${
                  isActive
                    ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/40"
                    : "text-editor-muted hover:text-white hover:bg-editor-panel border border-transparent"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                <div className="flex items-center space-x-1.5 lg:space-x-2.5">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-cyan-400" : "text-slate-400"}`} />
                  <div>
                    <div className="text-xs font-medium leading-none">{tab.label}</div>
                    <div className="hidden lg:block text-[10px] text-slate-500 leading-tight mt-0.5">{tab.sublabel}</div>
                  </div>
                </div>

                {tab.badge && (
                  <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded font-mono bg-editor-panel text-slate-300 border border-editor-border">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Make Your Edit Quick Switcher on Mobile Strip */}
        {onSwitchToMakeEdit && (
          <button
            type="button"
            onClick={onSwitchToMakeEdit}
            className="lg:hidden shrink-0 flex items-center space-x-1.5 px-2.5 py-2 min-h-[40px] rounded-lg bg-purple-950/30 border border-purple-500/40 text-purple-200 text-xs font-semibold whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Remix</span>
          </button>
        )}
      </div>

      {/* Desktop Make Your Edit Module Switcher & Footer Info */}
      <div className="hidden lg:block">
        {onSwitchToMakeEdit && (
          <div className="px-2 mb-3">
            <button
              type="button"
              onClick={onSwitchToMakeEdit}
              className="w-full flex items-center justify-between p-2 rounded-lg text-left bg-purple-950/20 hover:bg-purple-900/40 border border-purple-500/30 hover:border-purple-500/60 text-purple-300 transition group shadow-md shadow-purple-950/20"
              title="Switch to Make Your Edit module"
            >
              <div className="flex items-center space-x-2 min-w-0">
                <Sparkles className="w-4 h-4 text-purple-400 group-hover:scale-110 transition flex-shrink-0" />
                <div className="truncate">
                  <div className="text-xs font-semibold text-purple-200">Make Your Edit</div>
                  <div className="text-[10px] text-purple-400/80">Reconstruct &amp; Remix</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-purple-400 group-hover:translate-x-0.5 transition flex-shrink-0 ml-1" />
            </button>
          </div>
        )}

        <div className="px-3 text-[10px] text-slate-500 space-y-1 border-t border-editor-border pt-3">
          <div className="flex items-center justify-between">
            <span>Engine:</span>
            <span className="text-cyan-400 font-mono">CPU-Only</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Mode:</span>
            <span className="text-emerald-400 font-mono">100% Offline</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
