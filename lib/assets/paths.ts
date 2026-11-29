/** Caminhos preferindo WebP (JPEG mantido como fallback legado). */
export const asset = {
  backgrounds: {
    forestArena: "/assets/backgrounds/forest-arena.webp",
    forestAuth: "/assets/backgrounds/forest-auth.webp",
  },
  ui: {
    heroPlayBanner: "/assets/ui/hero-play-banner.webp",
    depositBanner: "/assets/ui/deposit-banner.webp",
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