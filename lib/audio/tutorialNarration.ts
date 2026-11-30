"use client";

import type { TutorialStep } from "@/stores/tutorialStore";
import { TUTORIAL_VOICES } from "@/lib/tutorial/script";
import { asset } from "@/lib/assets/paths";

let activeAudio: HTMLAudioElement | null = null;
let resumeOnVisible = false;

export function stopTutorialNarration() {
  resumeOnVisible = false;
  if (!activeAudio) return;
  activeAudio.pause();
  activeAudio.currentTime = 0;
  activeAudio = null;
}

export function pauseTutorialNarration() {
  if (!activeAudio || activeAudio.paused) return;
  activeAudio.pause();
  resumeOnVisible = true;
}

export function resumeTutorialNarration() {
  if (!activeAudio || !resumeOnVisible) return;
  resumeOnVisible = false;
  void activeAudio.play().catch(() => {
    resumeOnVisible = false;
  });
}

function speakFallback(step: TutorialStep, volume: number) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(TUTORIAL_VOICES[step]);
  utterance.lang = "pt-BR";
  utterance.volume = volume;
  const voices = window.speechSynthesis.getVoices();
  const pt = voices.find((v) => v.lang.toLowerCase().startsWith("pt"));
  if (pt) utterance.voice = pt;
  window.speechSynthesis.speak(utterance);
}

/** Tenta OGG (Safari/iOS), depois MP3, depois TTS. */
export async function playTutorialNarration(
  step: TutorialStep,
  volume: number
): Promise<void> {
  stopTutorialNarration();
  if (typeof window === "undefined") return;

  const sources = [asset.tutorialAudio(step), asset.tutorialAudioMp3(step)];

  for (const src of sources) {
    try {
      const audio = new Audio(src);
      audio.volume = Math.min(1, Math.max(0, volume));
      activeAudio = audio;
      await new Promise<void>((resolve, reject) => {
        const done = () => {
          audio.removeEventListener("ended", done);
          audio.removeEventListener("error", onErr);
          resolve();
        };
        const onErr = () => reject(new Error("load failed"));
        audio.addEventListener("ended", done);
        audio.addEventListener("error", onErr);
        void audio.play().catch(reject);
      });
      return;
    } catch {
      activeAudio = null;
    }
  }

  speakFallback(step, volume);
}