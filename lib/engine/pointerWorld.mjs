/** Converte o toque visual para o mundo do jogo, sem usar pageX. */

export function clientToWorld(clientX, clientY, rect, worldWidth, worldHeight) {
  const width = rect?.width || 0;
  const height = rect?.height || 0;
  if (!(width > 0) || !(height > 0)) return null;
  const x = ((clientX - rect.left) / width) * worldWidth;
  const y = ((clientY - rect.top) / height) * worldHeight;
  return { x, y };
}

/**
 * Densidade usada no canvas. Nunca amplia o fundo além dos pixels originais.
 * sourceWidth é a largura nativa de background-arena.webp.
 */
export function renderScale(cssWidth, deviceRatio, sourceWidth = 941) {
  const dpr = Number.isFinite(deviceRatio) && deviceRatio > 0 ? deviceRatio : 1;
  const cap = sourceWidth / Math.max(1, cssWidth);
  const raw = Math.min(dpr, cap, 3);
  const stepped = Math.floor(raw * 4) / 4;
  return Math.max(1, stepped);
}

export function worldSize(cssWidth, cssHeight, scale) {
  return {
    w: Math.max(1, Math.round(cssWidth * scale)),
    h: Math.max(1, Math.round(cssHeight * scale)),
  };
}

const AIM_MIN = -Math.PI + 0.22;
const AIM_MAX = -0.22;

/** Ângulo de tela: para cima é negativo, como o traço da física. */
export function aimAngleFromPoints(shooterX, shooterY, pointerX, pointerY) {
  const angle = Math.atan2(pointerY - shooterY, pointerX - shooterX);
  return Math.min(AIM_MAX, Math.max(AIM_MIN, angle));
}
