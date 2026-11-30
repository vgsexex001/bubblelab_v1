export interface Point {
  x: number;
  y: number;
}

export interface AimTraceResult {
  points: Point[];
  end: Point;
  finalAngle: number;
}

function normalizeAngle(angle: number) {
  const turn = Math.PI * 2;
  let next = angle % turn;
  if (next <= -Math.PI) next += turn;
  if (next > Math.PI) next -= turn;
  return next;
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
  let angle = normalizeAngle(aimAngle);
  const points: Point[] = [{ x, y }];
  const minX = wallPad;
  const maxX = width - wallPad;

  for (let i = 0; i < maxSteps; i++) {
    const dx = Math.cos(angle) * step;
    const dy = Math.sin(angle) * step;
    const nx = x + dx;
    const ny = y + dy;

    let tWall = 2;
    let wallX = x;
    if (dx < 0 && nx < minX) {
      tWall = (minX - x) / dx;
      wallX = minX;
    } else if (dx > 0 && nx > maxX) {
      tWall = (maxX - x) / dx;
      wallX = maxX;
    }

    let tCeil = 2;
    if (dy < 0 && ny <= stopY) {
      tCeil = (stopY - y) / dy;
    }

    if (tCeil <= 1 && tCeil < tWall) {
      const hx = x + dx * tCeil;
      points.push({ x: hx, y: stopY });
      return { points, end: { x: hx, y: stopY }, finalAngle: angle };
    }

    if (tWall <= 1) {
      x = wallX;
      y = y + dy * tWall;
      angle = normalizeAngle(Math.PI - angle);
      points.push({ x, y });
      continue;
    }

    x = nx;
    y = ny;
    if (i % 4 === 0) points.push({ x, y });
  }

  return { points, end: { x, y }, finalAngle: angle };
}

export function segmentHitsCircle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  radius: number
): number | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const fx = x1 - cx;
  const fy = y1 - cy;
  const a = dx * dx + dy * dy;
  if (a === 0) return null;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - radius * radius;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const root = Math.sqrt(disc);
  const t1 = (-b - root) / (2 * a);
  if (t1 >= 0 && t1 <= 1) return t1;
  const t2 = (-b + root) / (2 * a);
  if (t2 >= 0 && t2 <= 1) return t2;
  return null;
}

export function clipPathAtFirstHit<T extends Point>(
  points: Point[],
  bubbles: T[],
  hitRadius: number
): { points: Point[]; hit: T | null; approach: Point; impact: Point } {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    let nearest: { t: number; bub: T } | null = null;
    for (const bub of bubbles) {
      const t = segmentHitsCircle(a.x, a.y, b.x, b.y, bub.x, bub.y, hitRadius);
      if (t === null) continue;
      if (!nearest || t < nearest.t) nearest = { t, bub };
    }
    if (!nearest) continue;
    const impact = {
      x: a.x + (b.x - a.x) * nearest.t,
      y: a.y + (b.y - a.y) * nearest.t,
    };
    return { points: [...points.slice(0, i), impact], hit: nearest.bub, approach: a, impact };
  }
  const end = points[points.length - 1] ?? { x: 0, y: 0 };
  return { points, hit: null, approach: end, impact: end };
}

export function pointAlong(points: Point[], t: number): Point {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1 || t <= 0) return points[0];
  const spans: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const span = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    spans.push(span);
    total += span;
  }
  if (total === 0 || t >= 1) return points[points.length - 1];
  let remain = t * total;
  for (let i = 1; i < points.length; i++) {
    const span = spans[i - 1];
    if (remain <= span) {
      const u = span === 0 ? 0 : remain / span;
      return {
        x: points[i - 1].x + (points[i].x - points[i - 1].x) * u,
        y: points[i - 1].y + (points[i].y - points[i - 1].y) * u,
      };
    }
    remain -= span;
  }
  return points[points.length - 1];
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
  return segmentHitsCircle(x1, y1, x2, y2, cx, cy, radius + 2) !== null;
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