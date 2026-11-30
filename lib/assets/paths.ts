/** Caminhos preferindo WebP (JPEG mantido como fallback legado). */
export const asset = {
  backgrounds: {
    forestArena: "/assets/backgrounds/night-forest.svg",
    forestAuth: "/assets/backgrounds/night-forest.svg",
  },
  ui: {
    heroPlayBanner: "/assets/ui/play-hero.svg",
    depositBanner: "/assets/ui/deposit-scene.svg",
    welcomeBanner: "/assets/ui/welcome-banner.svg",
    handPointer: "/assets/ui/hand-pointer.svg",
  },
  brand: {
    logo: "/assets/brand/logo.svg",
    icon192: "/assets/brand/icon-192.webp",
    icon512: "/assets/brand/icon-512.webp",
  },
  tutorialAudio: (step: string) => `/assets/audio/tutorial/${step}.ogg`,
  tutorialAudioMp3: (step: string) => `/assets/audio/tutorial/${step}.mp3`,
} as const;