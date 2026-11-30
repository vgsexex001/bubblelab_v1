"use client";

import type { TutorialStep } from "@/stores/tutorialStore";
import { TUTORIAL_VOICES } from "@/lib/tutorial/script";
import { asset } from "@/lib/assets/paths";

let generation = 0;
let audio: HTMLAudioElement | null = null;
let currentStep: TutorialStep | null = null;
let currentVolume = 1;
let heldForVisibility = false;

function clampVolume(volume: number) {
  return Math.min(1, Math.max(0, volume));
}

function element() {
  if (!audio) {
    audio = new Audio();
    audio.preload = "auto";
    audio.setAttribute("playsinline", "true");
  }
  return audio;
}

function cancelSpeech() {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function sourcesFor(step: TutorialStep) {
  const ogg = asset.tutorialAudio(step);
  const mp3 = asset.tutorialAudioMp3(step);
  const probe = element();
  const oggOk = probe.canPlayType?.('audio/ogg; codecs="opus"') !== "";
  return oggOk ? [ogg, mp3] : [mp3, ogg];
}

function speakFallback(step: TutorialStep, volume: number, token: number) {
  if (token !== generation || typeof window === "undefined" || !window.speechSynthesis) return;
  cancelSpeech();
  const utterance = new SpeechSynthesisUtterance(TUTORIAL_VOICES[step]);
  utterance.lang = "pt-BR";
  utterance.volume = volume;
  const voices = window.speechSynthesis.getVoices();
  const pt = voices.find((voice) => voice.lang.toLowerCase().startsWith("pt"));
  if (pt) utterance.voice = pt;
  window.speechSynthesis.speak(utterance);
}

async function playSource(step: TutorialStep, list: string[], index: number, token: number) {
  if (token !== generation) return;
  if (index >= list.length) {
    speakFallback(step, currentVolume, token);
    return;
  }
  const clip = element();
  clip.pause();
  clip.src = list[index];
  clip.volume = currentVolume;
  clip.currentTime = 0;
  try {
    await clip.play();
    publishNarration();
  } catch {
    if (token !== generation) return;
    await playSource(step, list, index + 1, token);
  }
}

export function unlockNarration() {
  const clip = element();
  if (heldForVisibility && currentStep && !clip.ended) {
    heldForVisibility = false;
    void clip.play().catch(() => {
      heldForVisibility = true;
    });
  }
}

export function setNarrationVolume(volume: number) {
  currentVolume = clampVolume(volume);
  if (audio) audio.volume = currentVolume;
}

export function stopTutorialNarration() {
  generation += 1;
  heldForVisibility = false;
  currentStep = null;
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
  cancelSpeech();
  publishNarration();
}

export function pauseTutorialNarration() {
  if (!audio || audio.paused || audio.ended) return;
  audio.pause();
  heldForVisibility = true;
  publishNarration();
}

export function resumeTutorialNarration() {
  if (!heldForVisibility || !audio || audio.ended || !currentStep) return;
  heldForVisibility = false;
  void audio.play().catch(() => {
    heldForVisibility = true;
  });
}

export function playTutorialNarration(step: TutorialStep, volume = currentVolume, force = false) {
  if (!force && currentStep === step && audio && !audio.paused && !audio.ended) return;
  const token = ++generation;
  currentStep = step;
  currentVolume = clampVolume(volume);
  heldForVisibility = false;
  cancelSpeech();
  void playSource(step, sourcesFor(step), 0, token);
}

export function replayNarration(step: TutorialStep | null = currentStep) {
  if (!step) return;
  unlockNarration();
  playTutorialNarration(step, currentVolume, true);
}

export function ensureNarration(step: TutorialStep, volume = currentVolume) {
  unlockNarration();
  playTutorialNarration(step, volume, false);
}

export function narrationSnapshot() {
  return {
    step: currentStep,
    paused: audio ? audio.paused : true,
    src: audio?.src ?? "",
    currentTime: audio?.currentTime ?? 0,
    generation,
  };
}

function publishNarration() {
  if (typeof window === "undefined") return;
  (window as Window & { __narration?: ReturnType<typeof narrationSnapshot> }).__narration = narrationSnapshot();
}
