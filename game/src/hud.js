// Heads-up display: lap counter, position, timers, gate dots, speed.
//
// Everything is sized to stay readable when the 768x480 canvas is shown
// at face value: big bold numbers on dark bars at the top and bottom,
// with the circuit kept clear between them.

import { speedToKmh } from './car.js';
import { formatTime, TOTAL_LAPS } from './race.js';

export const START_BUTTON = { x: 284, y: 322, w: 200, h: 54, label: 'START RACE' };
export const RESTART_BUTTON = { x: 284, y: 356, w: 200, h: 54, label: 'RACE AGAIN' };

const GATE_COLORS = ['#37c8e8', '#ff9f2e', '#c07dff'];

export function pointInButton(button, x, y) {
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
}

export function drawButton(ctx, button) {
  ctx.save();
  ctx.fillStyle = '#ffd23f';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  ctx.restore();
}

function barText(ctx, text, x, y, size, color, align = 'left') {
  ctx.font = `bold ${size}px Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawCheckpointDots(ctx, passed, next) {
  barText(ctx, 'GATES', 16, 458, 17, '#cfd8e3');
  for (let i = 0; i < 3; i++) {
    const cx = 96 + i * 30;
    ctx.beginPath();
    ctx.arc(cx, 458, 10, 0, Math.PI * 2);
    if (i < passed) {
      ctx.fillStyle = GATE_COLORS[i];
      ctx.fill();
    } else {
      ctx.strokeStyle = i === next ? '#ffffff' : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = i === next ? 3 : 2;
      ctx.stroke();
    }
    barText(ctx, String(i + 1), cx, 459, 12, i < passed ? '#111111' : '#ffffff', 'center');
  }
}

export function drawSpeedReadout(ctx, speed) {
  barText(ctx, `${speedToKmh(speed)}`, 672, 457, 32, '#ffd23f', 'right');
  barText(ctx, 'km/h', 682, 462, 17, '#cfd8e3', 'left');
}

export function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(10,14,20,0.88)';
  ctx.fillRect(0, 0, 768, 52);
  ctx.fillRect(0, 436, 768, 44);

  barText(ctx, `LAP ${state.lap}/${TOTAL_LAPS}`, 16, 27, 27, '#ffffff');
  barText(ctx, `P${state.position}/4`, 168, 27, 27, '#ffd23f');
  barText(ctx, formatTime(state.raceTime), 262, 27, 27, '#ffffff');
  barText(ctx, `BEST ${formatTime(state.bestLap)}`, 408, 27, 22, '#cfd8e3');
  barText(ctx, `LAP TIME ${formatTime(state.lapTime)}`, 752, 27, 20, '#cfd8e3', 'right');

  drawCheckpointDots(ctx, state.checkpointsPassed, state.nextCheckpoint);
  barText(ctx, state.player.onTrack ? '' : 'GRASS!', 300, 458, 19, '#ff9f2e', 'center');
  drawSpeedReadout(ctx, state.player.speed);
}

export function drawFlashText(ctx, state) {
  if (state.flashTime <= 0 || !state.flash) return;
  const alpha = Math.min(1, state.flashTime / 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(state.flash).width + 48;
  ctx.fillStyle = 'rgba(10,14,20,0.85)';
  ctx.beginPath();
  ctx.roundRect(384 - w / 2, 84, w, 60, 12);
  ctx.fill();
  ctx.fillStyle = state.flash === 'GATE MISSED' ? '#ff7a59' : '#ffd23f';
  ctx.fillText(state.flash, 384, 115);
  ctx.restore();
}

export function drawCountdown(ctx, state) {
  const remaining = Math.ceil(state.countdown);
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const cx = 344 + i * 40;
    ctx.beginPath();
    ctx.arc(cx, 92, 14, 0, Math.PI * 2);
    ctx.fillStyle = remaining >= 3 - i ? '#e33f2e' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 6;
  const label = remaining > 0 ? String(remaining) : 'GO!';
  ctx.strokeText(label, 384, 160);
  ctx.fillText(label, 384, 160);
  ctx.restore();
}
