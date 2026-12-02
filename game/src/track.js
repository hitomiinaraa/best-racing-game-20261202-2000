// Track geometry for the Kidney Grand Prix circuit.
//
// The whole circuit lives in a 752x368 local box that is drawn at
// TRACK_ORIGIN on the 768x480 canvas, between the two HUD bars. The
// centreline is a closed Catmull-Rom loop through hand-placed control
// points: a bottom straight with the finish line, a climb up the right
// side, an S-bend across the top, a tight hairpin on the left, and a
// run back along the bottom. Everything else (physics, AI, gates) asks
// this module where the road is.

export const TRACK_ORIGIN = { x: 8, y: 58 };
export const TRACK_WIDTH = 64;
export const TRACK_HALF = TRACK_WIDTH / 2;
export const CURB_HALF = 42;

const CONTROL_POINTS = [
  { x: 500, y: 320 },
  { x: 620, y: 318 },
  { x: 690, y: 285 },
  { x: 700, y: 210 },
  { x: 655, y: 150 },
  { x: 560, y: 175 },
  { x: 470, y: 120 },
  { x: 360, y: 150 },
  { x: 250, y: 105 },
  { x: 150, y: 120 },
  { x: 95, y: 180 },
  { x: 120, y: 255 },
  { x: 190, y: 300 },
  { x: 300, y: 322 },
  { x: 400, y: 318 },
];

const CHECKPOINT_FRACTIONS = [0.28, 0.52, 0.78];
const GATE_COLORS = ['#37c8e8', '#ff9f2e', '#c07dff'];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function buildCenterline(samplesPerSegment = 24) {
  const points = [];
  const n = CONTROL_POINTS.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let j = 0; j < samplesPerSegment; j++) {
      points.push(catmullRom(p0, p1, p2, p3, j / samplesPerSegment));
    }
  }
  const segments = [];
  let length = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    segments.push({ a, b, start: length, len: segLen });
    length += segLen;
  }
  const checkpoints = CHECKPOINT_FRACTIONS.map((f) => f * length);
  return { points, segments, length, checkpoints };
}

export function wrapDistance(track, d) {
  const L = track.length;
  return ((d % L) + L) % L;
}

export function pointAtDistance(track, d) {
  const target = wrapDistance(track, d);
  let seg = track.segments[track.segments.length - 1];
  for (const s of track.segments) {
    if (target >= s.start && target <= s.start + s.len) {
      seg = s;
      break;
    }
  }
  const t = seg.len === 0 ? 0 : (target - seg.start) / seg.len;
  const x = seg.a.x + (seg.b.x - seg.a.x) * t;
  const y = seg.a.y + (seg.b.y - seg.a.y) * t;
  const tx = seg.len === 0 ? 1 : (seg.b.x - seg.a.x) / seg.len;
  const ty = seg.len === 0 ? 0 : (seg.b.y - seg.a.y) / seg.len;
  return { x, y, tx, ty, nx: -ty, ny: tx, angle: Math.atan2(ty, tx), s: target };
}

export function nearestTrackPoint(track, x, y) {
  let best = null;
  for (const seg of track.segments) {
    const abx = seg.b.x - seg.a.x;
    const aby = seg.b.y - seg.a.y;
    const len2 = abx * abx + aby * aby;
    let t = len2 === 0 ? 0 : ((x - seg.a.x) * abx + (y - seg.a.y) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = seg.a.x + abx * t;
    const py = seg.a.y + aby * t;
    const dist = Math.hypot(x - px, y - py);
    if (best === null || dist < best.distance) {
      const inv = seg.len === 0 ? 0 : 1 / seg.len;
      const nx = -aby * inv;
      const ny = abx * inv;
      best = {
        s: wrapDistance(track, seg.start + seg.len * t),
        lateral: (x - px) * nx + (y - py) * ny,
        distance: dist,
        x: px,
        y: py,
      };
    }
  }
  return best;
}

export function isOnTrack(track, x, y) {
  return Math.abs(nearestTrackPoint(track, x, y).lateral) <= TRACK_HALF;
}

export function gridPosition(track, index) {
  const row = Math.floor(index / 2);
  const col = index % 2;
  const s = -38 - row * 36;
  const lateral = col === 0 ? -15 : 15;
  const p = pointAtDistance(track, s);
  return {
    s,
    lateral,
    x: p.x + p.nx * lateral,
    y: p.y + p.ny * lateral,
    angle: p.angle,
  };
}

function traceCenterline(ctx, track) {
  ctx.beginPath();
  track.points.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
}

export function drawTrack(ctx, track) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Red and white curbs: a white band with red dashes over it.
  ctx.setLineDash([]);
  ctx.strokeStyle = '#f4f4f4';
  ctx.lineWidth = CURB_HALF * 2;
  traceCenterline(ctx, track);
  ctx.stroke();
  ctx.strokeStyle = '#d43d2a';
  ctx.setLineDash([30, 30]);
  traceCenterline(ctx, track);
  ctx.stroke();

  // White edge lines, then the asphalt itself.
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = TRACK_WIDTH + 5;
  traceCenterline(ctx, track);
  ctx.stroke();
  ctx.strokeStyle = '#3d424b';
  ctx.lineWidth = TRACK_WIDTH;
  traceCenterline(ctx, track);
  ctx.stroke();
  ctx.strokeStyle = '#464d58';
  ctx.lineWidth = TRACK_WIDTH - 10;
  traceCenterline(ctx, track);
  ctx.stroke();

  // Dashed centre line.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 24]);
  traceCenterline(ctx, track);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawFinishLine(ctx, track) {
  const p = pointAtDistance(track, 0);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const cols = 8;
  const rows = 2;
  const cellW = 8;
  const cellH = TRACK_WIDTH / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#ffffff';
      ctx.fillRect(-cellW + r * cellW, -TRACK_HALF + c * cellH, cellW, cellH);
    }
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(-cellW, -TRACK_HALF, cellW * rows, TRACK_WIDTH);
  ctx.restore();
}

export function drawCheckpointGates(ctx, track, nextCheckpoint, pulse) {
  track.checkpoints.forEach((dist, i) => {
    const p = pointAtDistance(track, dist);
    const isNext = i === nextCheckpoint;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.globalAlpha = isNext ? 0.55 + 0.25 * Math.sin(pulse * 6) : 0.28;
    ctx.fillStyle = GATE_COLORS[i];
    ctx.fillRect(-3, -TRACK_HALF, 6, TRACK_WIDTH);
    ctx.globalAlpha = 1;
    ctx.fillStyle = GATE_COLORS[i];
    ctx.beginPath();
    ctx.arc(0, -TRACK_HALF - 7, 6, 0, Math.PI * 2);
    ctx.arc(0, TRACK_HALF + 7, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), 0, -TRACK_HALF - 7);
    ctx.fillText(String(i + 1), 0, TRACK_HALF + 7);
    ctx.restore();
  });
}
