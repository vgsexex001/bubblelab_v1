"use client";

import type { SfxKind } from "@/lib/engine/types";

export type { SfxKind };

let ctx: AudioContext | null = null;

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

export function playSfx(kind: SfxKind) {
  const audio = getCtx();
  if (!audio) return;
  if (audio.state === "suspended") void audio.resume();

  switch (kind) {
    case "shoot":
      tone(520, 0.06, "square", 0.05);
      tone(780, 0.04, "sine", 0.03, 0.02);
      break;
    case "pop":
      tone(420, 0.08, "sine", 0.06);
      tone(280, 0.1, "triangle", 0.04, 0.03);
      break;
    case "combo":
      tone(600, 0.07, "sine", 0.07);
      tone(900, 0.08, "sine", 0.05, 0.05);
      break;
    case "bomb":
      tone(120, 0.25, "sawtooth", 0.09);
      tone(80, 0.3, "square", 0.06, 0.05);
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

export function resumeAudioContext() {
  const audio = getCtx();
  if (audio?.state === "suspended") void audio.resume();
}