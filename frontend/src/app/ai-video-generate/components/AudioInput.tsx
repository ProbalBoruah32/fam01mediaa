"use client";

import React, { useRef, useState } from "react";
import { Music, Upload, Volume2, Mic, Play, Pause, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { uploadSpeechAudio } from "../api";
import { VoiceOption } from "../types";
import { ScriptEditor } from "./ScriptEditor";

interface AudioInputProps {
  audioMode: "tts" | "audio_upload";
  onAudioModeChange: (mode: "tts" | "audio_upload") => void;
  scriptText: string;
  onScriptChange: (text: string) => void;
  voiceId: string;
  onVoiceChange: (voice: string) => void;
  availableVoices: VoiceOption[];
  uploadedAudioFilename: string | null;
  uploadedAudioUrl: string | null;
  audioDuration: number | null;
  onAudioConfigured: (filename: string, url: string, duration: number) => void;
  onAudioCleared: () => void;
  disabled?: boolean;
}

export const AudioInput: React.FC<AudioInputProps> = ({
  audioMode,
  onAudioModeChange,
  scriptText,
  onScriptChange,
  voiceId,
  onVoiceChange,
  availableVoices,
  uploadedAudioFilename,
  uploadedAudioUrl,
  audioDuration,
  onAudioConfigured,
  onAudioCleared,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      setError(null);
      const res = await uploadSpeechAudio(file);
      onAudioConfigured(res.filename, res.media_url, res.duration_sec);
    } catch (err: any) {
      setError(err.message || "Failed to upload audio file");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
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
    <div className="bg-editor-panel border border-editor-border rounded-xl p-4 flex flex-col space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Volume2 className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            STEP 2 • Speech Audio Source
          </span>
        </div>
        {uploadedAudioUrl && (
          <span className="text-[10px] text-emerald-400 font-mono flex items-center space-x-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>Audio Linked ({audioDuration?.toFixed(1)}s)</span>
          </span>
        )}
      </div>

      {/* Mode Selector Tabs */}
      <div className="grid grid-cols-2 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
        <button
          type="button"
          onClick={() => onAudioModeChange("tts")}
          disabled={disabled}
          className={`py-2 sm:py-1.5 px-2 sm:px-3 rounded-md text-xs font-semibold flex items-center justify-center space-x-1.5 transition ${
            audioMode === "tts"
              ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Mic className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Mode A: TTS</span>
        </button>

        <button
          type="button"
          onClick={() => onAudioModeChange("audio_upload")}
          disabled={disabled}
          className={`py-2 sm:py-1.5 px-2 sm:px-3 rounded-md text-xs font-semibold flex items-center justify-center space-x-1.5 transition ${
            audioMode === "audio_upload"
              ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Music className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Mode B: Audio</span>
        </button>
      </div>

      {/* Mode A: Script to Speech */}
      {audioMode === "tts" && (
        <ScriptEditor
          scriptText={scriptText}
          onScriptChange={onScriptChange}
          voiceId={voiceId}
          onVoiceChange={onVoiceChange}
          availableVoices={availableVoices}
          onAudioReady={onAudioConfigured}
          disabled={disabled}
        />
      )}

      {/* Mode B: Audio File Upload */}
      {audioMode === "audio_upload" && (
        <div className="space-y-3">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Upload custom speech or voiceover audio (WAV, MP3, M4A). LongCat uses Whisper Large embeddings to extract phonemes and sync mouth movements.
          </p>

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {uploadedAudioUrl ? (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={togglePlayAudio}
                  aria-label={isPlaying ? "Pause speech audio" : "Play speech audio"}
                  className="p-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition shadow-sm"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <div>
                  <p className="text-xs font-semibold text-white truncate max-w-[160px]">
                    {uploadedAudioFilename}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono">
                    {audioDuration ? `${audioDuration.toFixed(1)}s duration` : "Speech Track"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onAudioCleared}
                disabled={disabled}
                aria-label="Remove uploaded audio"
                className="p-2 sm:p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
                title="Remove Audio"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <audio
                ref={audioRef}
                src={`${BASE_URL}${uploadedAudioUrl}`}
                onEnded={() => setIsPlaying(false)}
                className="hidden"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
              disabled={disabled || isUploading}
              className="w-full border-2 border-dashed border-slate-700 hover:border-purple-500/60 rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition bg-slate-900/30 hover:bg-purple-950/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              <Upload className="w-6 h-6 text-slate-500 mb-1.5" />
              <span className="text-xs font-semibold text-slate-200">
                {isUploading ? "Validating Audio..." : "Upload Voice / Speech File"}
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5">WAV, MP3, M4A, AAC • Up to 60s</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/wav,audio/mp3,audio/mpeg,audio/m4a,audio/aac"
            aria-label="Upload speech audio file"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>
      )}
    </div>
  );
};
