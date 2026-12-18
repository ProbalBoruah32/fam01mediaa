"use client";

import React from "react";
import { X, ShieldCheck, Cpu, Code2, Layers, ExternalLink } from "lucide-react";

interface PhotoEditInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PhotoEditInfoModal: React.FC<PhotoEditInfoModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-[#12141a] border border-white/10 rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#171a23]">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">About FAMONEMEDIA Photo Edit</h2>
              <p className="text-[11px] text-slate-400 font-mono">Engine & Third-Party Attribution</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-300">
          <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-800/30">
            <h3 className="font-semibold text-cyan-300 text-xs mb-1 flex items-center space-x-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>WebAssembly Graphics Engine</span>
            </h3>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              FAMONEMEDIA Photo Edit runs the complete open-source PhotoCraft photo editing application compiled directly to WebAssembly with WebGPU and WebGL2 hardware acceleration.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-slate-200 mb-1.5">Capabilities</h4>
            <ul className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>68 Professional Tools</span>
              </li>
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>27 Photorealistic Blend Modes</span>
              </li>
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Non-Destructive Adjustments</span>
              </li>
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>PSD, KRA, ORA, PDN Decoders</span>
              </li>
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Vector Shapes & Pen Paths</span>
              </li>
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Live Filters & Blurs</span>
              </li>
            </ul>
          </div>

          <div className="pt-2 border-t border-white/5">
            <h4 className="font-semibold text-slate-200 mb-1.5">Open Source Licensing & Notices</h4>
            <div className="space-y-2 text-[11px] text-slate-400 bg-black/30 p-3 rounded-lg font-mono">
              <p>
                <strong className="text-slate-300">PhotoCraft Core:</strong> Copyright &copy; Storytold authors. Dual-licensed under the Apache License, Version 2.0 and the MIT License.
              </p>
              <p>
                <strong className="text-slate-300">Inter Font:</strong> Copyright &copy; Rasmus Andersson. Licensed under the SIL Open Font License, Version 1.1.
              </p>
              <p>
                <strong className="text-slate-300">JetBrains Mono:</strong> Copyright &copy; JetBrains s.r.o. Licensed under the Apache License, Version 2.0.
              </p>
              <p>
                <strong className="text-slate-300">Lucide Icons:</strong> Copyright &copy; Lucide Contributors. Licensed under ISC / MIT License.
              </p>
              <p>
                <strong className="text-slate-300">libfacedetection:</strong> Copyright &copy; Shiqi Yu. Licensed under BSD 3-Clause License.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#13151c] border-t border-white/5 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
