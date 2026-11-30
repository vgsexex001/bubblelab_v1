const SCRIPT_SRC = "/vendor/phaser.min.js";

export function loadPhaserScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const host = window as Window & { Phaser?: unknown };
  if (host.Phaser) return Promise.resolve();

  const existing = document.querySelector<HTMLScriptElement>("script[data-phaser='1']");
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("phaser")), { once: true });
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = false;
    script.dataset.phaser = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Não foi possível carregar o motor do jogo"));
    document.head.appendChild(script);
  });
}
