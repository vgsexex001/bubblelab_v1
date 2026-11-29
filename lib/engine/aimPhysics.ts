export interface Point {
  x: number;
  y: number;
}

export interface AimTraceResult {
  points: Point[];
  end: Point;
  finalAngle: number;
}

export function traceAim(
  startX: number,
  startY: number,
  aimAngle: number,
  width: number,
  stopY: number,
  wallPad: number,
  step = 4,
  maxSteps = 400
): AimTraceResult {
  let x = startX;
  let y = startY;
  let angle = aimAngle;
  const points: Point[] = [{ x, y }];
  const minX = wallPad;
  const maxX = width - wallPad;

  for (let i = 0; i < maxSteps; i++) {
    const nx = x + Math.cos(angle) * step;
    const ny = y + Math.sin(angle) * step;

    if (ny <= stopY) {
      const t = (stopY - y) / (ny - y);
      const hx = x + (nx - x) * t;
      points.push({ x: hx, y: stopY });
      return { points, end: { x: hx, y: stopY }, finalAngle: angle };
    }

    if (nx <= minX) {
      x = minX;
      angle = Math.PI - angle;
      points.push({ x, y });
      continue;
    }
    if (nx >= maxX) {
      x = maxX;
      angle = Math.PI - angle;
      points.push({ x, y });
      continue;
    }

    x = nx;
    y = ny;
    if (i % 4 === 0) points.push({ x, y });
  }

  return { points, end: { x, y }, finalAngle: angle };
}

export function rayHitsCircle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  radius: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return false;
  let t = ((cx - x1) * dx + (cy - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = x1 + t * dx;
  const py = y1 + t * dy;
  const d2 = (px - cx) ** 2 + (py - cy) ** 2;
  return d2 <= (radius + 2) ** 2;
}

export function firstBubbleHitOnPath(
  points: Point[],
  bubblePositions: { x: number; y: number; row: number; col: number }[],
  bubbleRadius: number
): { row: number; col: number; x: number; y: number } | null {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    for (const bub of bubblePositions) {
      if (rayHitsCircle(a.x, a.y, b.x, b.y, bub.x, bub.y, bubbleRadius)) {
        return bub;
      }
    }
  }
  return null;
}