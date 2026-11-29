"use client";

import { useEffect } from "react";
import { startAmbientMusic, stopAmbientMusic } from "@/lib/audio/soundManager";
import { useUiStore } from "@/stores/uiStore";

export function SoundSettings() {
  const musicEnabled = useUiStore((s) => s.musicEnabled);
  const sfxEnabled = useUiStore((s) => s.sfxEnabled);
  const narrationEnabled = useUiStore((s) => s.narrationEnabled);
  const setMusicEnabled = useUiStore((s) => s.setMusicEnabled);
  const setSfxEnabled = useUiStore((s) => s.setSfxEnabled);
  const setNarrationEnabled = useUiStore((s) => s.setNarrationEnabled);
  const narrationVolume = useUiStore((s) => s.narrationVolume);
  const setNarrationVolume = useUiStore((s) => s.setNarrationVolume);

  useEffect(() => {
    if (musicEnabled) startAmbientMusic(true);
    else stopAmbientMusic();
    return () => stopAmbientMusic();
  }, [musicEnabled]);

  return (
    <details className="relative">
      <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full border border-violet-400/30 bg-[#1a0a2e]/80 text-sm marker:content-none">
        🔊
      </summary>
      <div className="absolute right-0 top-10 z-50 w-48 rounded-2xl border border-violet-400/25 bg-[#12061f] p-3 text-xs text-violet-100 shadow-magic">
        <label className="flex items-center justify-between gap-2 py-1">
          Música
          <input type="checkbox" checked={musicEnabled} onChange={(e) => setMusicEnabled(e.target.checked)} />
        </label>
        <label className="flex items-center justify-between gap-2 py-1">
          Efeitos
          <input type="checkbox" checked={sfxEnabled} onChange={(e) => setSfxEnabled(e.target.checked)} />
        </label>
        <label className="flex items-center justify-between gap-2 py-1">
          Narração
          <input type="checkbox" checked={narrationEnabled} onChange={(e) => setNarrationEnabled(e.target.checked)} />
        </label>
        <label className="flex flex-col gap-1 py-1">
          Volume da narração
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={narrationVolume}
            onChange={(e) => setNarrationVolume(Number(e.target.value))}
          />
        </label>
      </div>
    </details>
  );
}