// Entry point: wires input, race rules, rendering, and sound together.
//
// The game runs on requestAnimationFrame with a clamped time step. In
// screenshot mode (?shot=...) the race state is parked by a preset and
// rendered unchanged, so captures are deterministic.

import {
  ensureAudio,
  playCheckpointSound,
  playCountdownBeep,
  playFinishSound,
  playLapSound,
  playMissedSound,
} from './audio.js';
import { RESTART_BUTTON, START_BUTTON, pointInButton } from './hud.js';
import { createInput, updateMouseSteering } from './input.js';
import { createRace, startRace, updateRace } from './race.js';
import { buildScenery, drawScene } from './render.js';
import { applyShotPreset } from './shots.js';
import { TRACK_ORIGIN, buildCenterline } from './track.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

const track = buildCenterline();
const scenery = buildScenery(seed);
const state = createRace(track);
if (shot) applyShotPreset(state, track, shot);

let lastCountdownNumber = null;

function handleClick(x, y) {
  ensureAudio();
  if (shot) return;
  if (state.phase === 'title' && pointInButton(START_BUTTON, x, y)) {
    startRace(state, track);
    lastCountdownNumber = null;
  } else if (state.phase === 'finished' && pointInButton(RESTART_BUTTON, x, y)) {
    startRace(state, track);
    lastCountdownNumber = null;
  }
}

const input = createInput(canvas, handleClick);

function playEventSounds() {
  for (const event of state.events) {
    if (event === 'checkpoint') playCheckpointSound();
    else if (event === 'lap') playLapSound();
    else if (event === 'missed') playMissedSound();
    else if (event === 'finish') playFinishSound();
    else if (event === 'go') playCountdownBeep(true);
  }
  if (state.phase === 'countdown') {
    const number = Math.ceil(state.countdown);
    if (number !== lastCountdownNumber && number > 0) {
      lastCountdownNumber = number;
      playCountdownBeep(false);
    }
  }
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;

  if (!shot) {
    if (input.startPressed) {
      ensureAudio();
      if (state.phase === 'title' || state.phase === 'finished') {
        startRace(state, track);
        lastCountdownNumber = null;
      }
      input.startPressed = false;
    }
    if (input.pausePressed) {
      if (state.phase === 'racing') state.phase = 'paused';
      else if (state.phase === 'paused') state.phase = 'racing';
      input.pausePressed = false;
    }
    if (state.phase === 'racing') {
      updateMouseSteering(input, state.player.x + TRACK_ORIGIN.x);
    }
    if (state.phase !== 'paused') {
      updateRace(state, input, dt, track);
      playEventSounds();
    }
  }

  drawScene(ctx, state, track, scenery, shot ? 0 : now / 1000);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
