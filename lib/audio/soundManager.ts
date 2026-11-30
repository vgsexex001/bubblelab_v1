"use client";

import type { SfxKind } from "@/lib/engine/types";

export type { SfxKind };

const SFX_URL: Record<SfxKind, string> = {
  shoot: "/assets/audio/sfx/shoot.ogg",
  pop: "/assets/audio/sfx/pop.ogg",
  combo: "/assets/audio/sfx/combo.ogg",
  bomb: "/assets/audio/sfx/bomb.ogg",
  roundEnd: "/assets/audio/sfx/roundEnd.ogg",
  tap: "/assets/audio/sfx/tap.ogg",
};

let ctx: AudioContext | null = null;
const bufferCache: Partial<Record<SfxKind, AudioBuffer>> = {};
let preloadStarted = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

function tone(
  frequency: number,
  duration: number,
  type: OscillatorType = "sine",
  gain = 0.08,
  when = 0
) {
  const audio = getCtx();
  if (!audio) return;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, audio.currentTime + when);
  g.gain.setValueAtTime(gain, audio.currentTime + when);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + when + duration);
  osc.connect(g);
  g.connect(audio.destination);
  osc.start(audio.currentTime + when);
  osc.stop(audio.currentTime + when + duration);
}

function fallbackSfx(kind: SfxKind) {
  switch (kind) {
    case "shoot":
      tone(520, 0.06, "square", 0.05);
      tone(780, 0.04, "sine", 0.03, 0.02);
      break;
    case "pop":
      tone(420, 0.08, "sine", 0.06);
      break;
    case "combo":
      tone(740, 0.1, "sine", 0.07);
      break;
    case "bomb":
      tone(120, 0.25, "sawtooth", 0.09);
      break;
    case "roundEnd":
      tone(330, 0.15, "sine", 0.06);
      break;
    case "tap":
      tone(880, 0.03, "sine", 0.025);
      break;
    default:
      break;
  }
}

async function loadSfxBuffers() {
  const audio = getCtx();
  if (!audio) return;
  await Promise.all(
    (Object.entries(SFX_URL) as [SfxKind, string][]).map(async ([kind, url]) => {
      if (bufferCache[kind]) return;
      try {
        const res = await fetch(url, { cache: "force-cache" });
        if (!res.ok) return;
        const raw = await res.arrayBuffer();
        bufferCache[kind] = await audio.decodeAudioData(raw.slice(0));
      } catch {
        /* usa fallback sintético até o buffer existir */
      }
    })
  );
}

export function preloadSfx() {
  if (preloadStarted || typeof window === "undefined") return;
  preloadStarted = true;
  void loadSfxBuffers();
}

let musicNodes: { osc: OscillatorNode; g: GainNode } | null = null;

export function startAmbientMusic(enabled: boolean) {
  const audio = getCtx();
  if (!audio) return;
  stopAmbientMusic();
  if (!enabled) return;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = "triangle";
  osc.frequency.value = 196;
  g.gain.value = 0.012;
  const lfo = audio.createOscillator();
  const lfoG = audio.createGain();
  lfo.frequency.value = 0.08;
  lfoG.gain.value = 8;
  lfo.connect(lfoG);
  lfoG.connect(osc.frequency);
  osc.connect(g);
  g.connect(audio.destination);
  lfo.start();
  osc.start();
  musicNodes = { osc, g };
  (musicNodes as unknown as { lfo: OscillatorNode }).lfo = lfo;
}

export function stopAmbientMusic() {
  const audio = getCtx();
  if (!musicNodes || !audio) return;
  try {
    musicNodes.osc.stop();
    const extra = musicNodes as unknown as { lfo?: OscillatorNode };
    extra.lfo?.stop();
  } catch {
    /* noop */
  }
  musicNodes = null;
}

function playBuffer(kind: SfxKind, volume = 0.55) {
  const audio = getCtx();
  const buf = bufferCache[kind];
  if (!audio || !buf) return false;
  const src = audio.createBufferSource();
  const g = audio.createGain();
  src.buffer = buf;
  g.gain.value = volume;
  src.connect(g);
  g.connect(audio.destination);
  src.start();
  return true;
}

export function playSfx(kind: SfxKind, volume = 0.55) {
  const audio = getCtx();
  if (!audio) return;
  if (audio.state === "suspended") void audio.resume();
  preloadSfx();
  if (playBuffer(kind, volume)) return;
  void loadSfxBuffers().then(() => {
    if (!playBuffer(kind, volume)) fallbackSfx(kind);
  });
}

export function suspendAudioContext() {
  if (ctx?.state === "running") void ctx.suspend();
}

export function resumeAudioContext() {
  const audio = getCtx();
  if (audio?.state === "suspended") void audio.resume();
  preloadSfx();
}