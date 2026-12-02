// All drawing: grass, scenery, the circuit, cars, and overlays.
//
// The circuit is drawn inside a translated context at TRACK_ORIGIN so
// track-local coordinates stay simple, while the HUD and overlays use
// full-canvas coordinates. Scenery (trees, a pond, tyre stacks) is
// placed once from a seeded generator so a given seed always renders
// the same frame.

import { drawCar, drawPlayerLabel, drawSkidMarks } from './car.js';
import {
  RESTART_BUTTON,
  START_BUTTON,
  drawButton,
  drawCountdown,
  drawFlashText,
  drawHud,
} from './hud.js';
import { formatTime, TOTAL_LAPS } from './race.js';
import {
  TRACK_ORIGIN,
  drawCheckpointGates,
  drawFinishLine,
  drawTrack,
} from './track.js';

export function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TREE_SPOTS = [
  { x: 330, y: 205 }, { x: 450, y: 235 }, { x: 545, y: 245 }, { x: 250, y: 220 },
  { x: 620, y: 235 }, { x: 180, y: 185 }, { x: 700, y: 90 }, { x: 60, y: 80 },
  { x: 720, y: 320 }, { x: 55, y: 315 }, { x: 400, y: 70 }, { x: 120, y: 55 },
];

const TYRE_SPOTS = [
  { x: 672, y: 262 }, { x: 640, y: 128 }, { x: 520, y: 205 },
  { x: 92, y: 205 }, { x: 150, y: 278 }, { x: 285, y: 290 },
];

export function buildScenery(seed) {
  const random = seededRandom(seed);
  const trees = TREE_SPOTS.map((spot) => ({
    x: spot.x + (random() - 0.5) * 14,
    y: spot.y + (random() - 0.5) * 12,
    size: 11 + random() * 7,
  }));
  return { trees, tyres: TYRE_SPOTS, pond: { x: 392, y: 228, rx: 52, ry: 24 } };
}

function drawGrass(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 480);
  gradient.addColorStop(0, '#357a3d');
  gradient.addColorStop(1, '#2a6531');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 768, 480);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let x = 0; x < 768; x += 96) {
    ctx.fillRect(x, 0, 48, 480);
  }
}

function drawTree(ctx, tree) {
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(tree.x - 2, tree.y + tree.size * 0.4, 4, 7);
  ctx.fillStyle = '#1e5226';
  ctx.beginPath();
  ctx.arc(tree.x, tree.y, tree.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c7a38';
  ctx.beginPath();
  ctx.arc(tree.x - tree.size * 0.3, tree.y - tree.size * 0.3, tree.size * 0.65, 0, Math.PI * 2);
  ctx.fill();
}

function drawTyreStack(ctx, spot) {
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#222222' : '#f0f0f0';
    ctx.beginPath();
    ctx.arc(spot.x, spot.y - i * 5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#555555';
    ctx.beginPath();
    ctx.arc(spot.x, spot.y - i * 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScenery(ctx, scenery) {
  const pond = scenery.pond;
  ctx.fillStyle = '#3f8fd2';
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(pond.x - 14, pond.y - 6, pond.rx * 0.4, pond.ry * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const tree of scenery.trees) drawTree(ctx, tree);
  for (const spot of scenery.tyres) drawTyreStack(ctx, spot);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,16,24,0.92)';
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function centredText(ctx, text, x, y, size, color) {
  ctx.font = `bold ${size}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawTitleScreen(ctx) {
  ctx.fillStyle = 'rgba(6,12,8,0.45)';
  ctx.fillRect(0, 0, 768, 480);
  panel(ctx, 134, 92, 500, 300);
  centredText(ctx, 'KIDNEY GRAND PRIX', 384, 140, 38, '#ffd23f');
  centredText(ctx, 'Three laps, three rivals, one very smug pond.', 384, 176, 17, '#e8eef5');
  centredText(ctx, 'Pass all 3 gates each lap, then cross the line.', 384, 204, 16, '#cfd8e3');
  centredText(ctx, 'Drive: Arrow keys or WASD', 384, 244, 17, '#ffffff');
  centredText(ctx, 'Brake and reverse: Down or S    Pause: P', 384, 270, 16, '#cfd8e3');
  centredText(ctx, 'Mouse: click Start, hold to steer', 384, 296, 16, '#cfd8e3');
  drawButton(ctx, START_BUTTON);
}

export function drawFinishScreen(ctx, state) {
  ctx.fillStyle = 'rgba(6,12,8,0.45)';
  ctx.fillRect(0, 0, 768, 480);
  panel(ctx, 184, 96, 400, 318);
  centredText(ctx, 'RACE COMPLETE', 384, 140, 32, '#ffd23f');
  centredText(ctx, `POSITION  P${state.finishedPosition}/4`, 384, 186, 26, '#ffffff');
  centredText(ctx, `TOTAL TIME  ${formatTime(state.totalTime)}`, 384, 226, 22, '#e8eef5');
  centredText(ctx, `BEST LAP  ${formatTime(state.bestLap)}`, 384, 260, 22, '#e8eef5');
  const laps = state.lapTimes.map((t) => formatTime(t)).join('   ');
  centredText(ctx, laps, 384, 296, 17, '#cfd8e3');
  centredText(ctx, `${TOTAL_LAPS} laps of the Kidney circuit`, 384, 326, 15, '#9fb2c5');
  drawButton(ctx, RESTART_BUTTON);
}

export function drawScene(ctx, state, track, scenery, pulse) {
  drawGrass(ctx);
  ctx.save();
  ctx.translate(TRACK_ORIGIN.x, TRACK_ORIGIN.y);
  drawScenery(ctx, scenery);
  drawTrack(ctx, track);
  drawFinishLine(ctx, track);
  drawCheckpointGates(ctx, track, state.nextCheckpoint, pulse);
  drawSkidMarks(ctx, state.player.skids);
  for (const rival of state.rivals) drawCar(ctx, rival);
  drawCar(ctx, state.player);
  drawPlayerLabel(ctx, state.player);
  ctx.restore();

  if (state.phase === 'title') {
    drawTitleScreen(ctx);
    return;
  }
  drawHud(ctx, state);
  if (state.phase === 'countdown') drawCountdown(ctx, state);
  drawFlashText(ctx, state);
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(6,12,8,0.55)';
    ctx.fillRect(0, 0, 768, 480);
    centredText(ctx, 'PAUSED', 384, 230, 44, '#ffffff');
    centredText(ctx, 'Press P to resume', 384, 272, 18, '#cfd8e3');
  }
  if (state.phase === 'finished') drawFinishScreen(ctx, state);
}
