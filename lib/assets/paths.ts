/** Caminhos preferindo WebP (JPEG mantido como fallback legado). */
export const asset = {
  backgrounds: {
    forestArena: "/assets/backgrounds/background-arena.webp",
    forestAuth: "/assets/backgrounds/background-main.webp",
    forestMain: "/assets/backgrounds/background-main.webp",
  },
  ui: {
    heroPlayBanner: "/assets/ui/hero-main.webp",
    depositBanner: "/assets/backgrounds/background-main.webp",
    welcomeBanner: "/assets/ui/tutorial-banner.webp",
    tutorialBanner: "/assets/ui/tutorial-banner.webp",
    handPointer: "/assets/ui/hand-pointer.svg",
  },
  brand: {
    logo: "/assets/brand/logo-bubble-cash.png",
    icon192: "/assets/brand/icon-192.webp",
    icon512: "/assets/brand/icon-512.webp",
  },
  character: {
    mascot: "/assets/characters/mascot-wizard.png",
  },
  tutorialAudio: (step: string) => `/assets/audio/tutorial/${step}.ogg`,
  tutorialAudioMp3: (step: string) => `/assets/audio/tutorial/${step}.mp3`,
} as const;