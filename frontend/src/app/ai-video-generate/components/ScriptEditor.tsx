"use client";

import React, { useState } from "react";
import { Mic, Volume2, Play, Pause, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { previewTTS } from "../api";
import { VoiceOption } from "../types";

interface ScriptEditorProps {
  scriptText: string;
  onScriptChange: (text: string) => void;
  voiceId: string;
  onVoiceChange: (voice: string) => void;
  availableVoices: VoiceOption[];
  onAudioReady: (filename: string, url: string, duration: number) => void;
  disabled?: boolean;
}

export const ScriptEditor: React.FC<ScriptEditorProps> = ({
  scriptText,
  onScriptChange,
  voiceId,
  onVoiceChange,
  availableVoices,
  onAudioReady,
  disabled = false,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewDuration, setPreviewDuration] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

  const handleGenerateTTS = async () => {
    if (!scriptText.trim()) {
      setError("Please enter a speech script first.");
      return;
    }

    try {
      setIsGenerating(true);
      setError(null);
      const res = await previewTTS(scriptText.trim(), voiceId);
      setPreviewUrl(res.audio_url);
      setPreviewDuration(res.duration_sec);
      onAudioReady(res.filename, res.audio_url, res.duration_sec);
    } catch (err: any) {
      setError(err.message || "Failed to generate TTS audio");
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlayAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  return (
    <div className="flex flex-col space-y-3">
      <div>
        <label htmlFor="ai-speech-script" className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
          Speech Script
        </label>
        <textarea
          id="ai-speech-script"
          rows={3}
          value={scriptText}
          onChange={(e) => onScriptChange(e.target.value)}
          disabled={disabled || isGenerating}
          placeholder="Hello! Welcome to FAMONEMEDIA. I am your LongCat AI avatar generated directly with speech-driven lip sync."
          className="w-full bg-slate-900/80 border border-slate-700 focus:border-cyan-500 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 outline-none transition resize-none"
        />
        <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
          <span>Words: {scriptText.trim() ? scriptText.trim().split(/\s+/).length : 0}</span>
          <span>{scriptText.length} / 1000 chars</span>
        </div>
      </div>

      <div>
        <label htmlFor="ai-neural-voice" className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
          Select Neural Voice (Zero-Cost Local TTS)
        </label>
        <select
          id="ai-neural-voice"
          value={voiceId}
          onChange={(e) => onVoiceChange(e.target.value)}
          disabled={disabled || isGenerating}
          className="w-full bg-slate-900 border border-slate-700 text-xs text-white rounded-lg p-2 outline-none focus:border-cyan-500 font-mono"
        >
          {availableVoices.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Action & Audio Player Preview */}
      <div className="flex items-center space-x-2 pt-1">
        <button
          onClick={handleGenerateTTS}
          disabled={disabled || isGenerating || !scriptText.trim()}
          className="py-2 px-3.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center space-x-1.5 transition disabled:opacity-50 shadow-md shadow-cyan-600/20"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Generating Speech...</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5" />
              <span>Synthesize Audio</span>
            </>
          )}
        </button>

        {previewUrl && (
          <div className="flex-1 flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700">
            <button
              onClick={togglePlayAudio}
              className="p-1 rounded bg-cyan-600/30 text-cyan-300 hover:bg-cyan-600 hover:text-white transition"
              title={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <span className="text-[11px] font-mono text-cyan-300">
              {previewDuration ? `${previewDuration.toFixed(1)}s` : "Ready"}
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold flex items-center space-x-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Synced</span>
            </span>
            <audio
              ref={audioRef}
              src={`${BASE_URL}${previewUrl}`}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />
          </div>
        )}
      </div>
    </div>
  );
};
