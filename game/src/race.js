// Race rules: laps, checkpoint gates, timing, and positions.
//
// A lap only counts when the car crosses the finish line after passing
// all three checkpoint gates in order. That is what gives the chequered
// line its meaning: crossing it early just earns a warning. Positions
// come from each car's total distance along the circuit.

import { createPlayerCar, updatePlayerCar } from './car.js';
import { createRivals, updateRivals, RACE_LAPS } from './rivals.js';
import { gridPosition, wrapDistance } from './track.js';

export const TOTAL_LAPS = RACE_LAPS;

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return '--:--.-';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  const whole = Math.floor(rest);
  const tenth = Math.floor((rest - whole) * 10);
  return `${String(minutes).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenth}`;
}

export function createRace(track) {
  const start = gridPosition(track, 0);
  return {
    phase: 'title',
    countdown: 3.2,
    raceTime: 0,
    lap: 1,
    lapTime: 0,
    bestLap: null,
    lapTimes: [],
    nextCheckpoint: 0,
    checkpointsPassed: 0,
    crossedStart: false,
    player: createPlayerCar(start),
    rivals: createRivals(track),
    playerS: wrapDistance(track, start.s),
    playerTotal: start.s,
    position: 4,
    flash: '',
    flashTime: 0,
    totalTime: null,
    finishedPosition: null,
    events: [],
  };
}

export function startRace(state, track) {
  const fresh = createRace(track);
  Object.assign(state, fresh);
  state.phase = 'countdown';
  state.countdown = 3.2;
}

function crossedLine(lastS, s, target, length) {
  const forward = wrapDistance({ length }, s - lastS);
  if (forward > length / 2) return false;
  const offset = wrapDistance({ length }, target - lastS);
  return offset > 0 && offset <= forward;
}

function computePosition(state) {
  return 1 + state.rivals.filter((r) => r.total > state.playerTotal).length;
}

function finishRace(state) {
  state.phase = 'finished';
  state.totalTime = state.raceTime;
  state.finishedPosition = 1 + state.rivals.filter((r) => r.finished).length;
  state.flash = 'FINISH';
  state.flashTime = 2;
  state.events.push('finish');
}

function completeLap(state) {
  state.lapTimes.push(state.lapTime);
  if (state.bestLap === null || state.lapTime < state.bestLap) {
    state.bestLap = state.lapTime;
  }
  state.events.push('lap');
  if (state.lap >= TOTAL_LAPS) {
    finishRace(state);
    return;
  }
  state.lap += 1;
  state.lapTime = 0;
  state.nextCheckpoint = 0;
  state.checkpointsPassed = 0;
  state.flash = state.lap === TOTAL_LAPS ? 'FINAL LAP' : `LAP ${state.lap}`;
  state.flashTime = 1.8;
}

export function updateRace(state, input, dt, track) {
  state.events = [];
  if (state.flashTime > 0) state.flashTime -= dt;

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    if (state.countdown <= 0) {
      state.phase = 'racing';
      state.flash = 'GO!';
      state.flashTime = 0.9;
      state.events.push('go');
    }
    return;
  }
  if (state.phase !== 'racing') return;

  state.raceTime += dt;
  state.lapTime += dt;

  const near = updatePlayerCar(state.player, input, dt, track);
  const s = near.s;
  const delta = wrapDistance(track, s - state.playerS);
  const signedDelta = delta > track.length / 2 ? delta - track.length : delta;
  if (Math.abs(signedDelta) < 80 && Math.abs(near.lateral) < 95) {
    state.playerTotal += signedDelta;
  }

  if (state.nextCheckpoint < track.checkpoints.length) {
    const gate = track.checkpoints[state.nextCheckpoint];
    if (crossedLine(state.playerS, s, gate, track.length) && Math.abs(near.lateral) <= 60) {
      state.checkpointsPassed += 1;
      state.nextCheckpoint += 1;
      state.events.push('checkpoint');
    }
  }

  if (crossedLine(state.playerS, s, 0, track.length)) {
    if (!state.crossedStart) {
      state.crossedStart = true;
    } else if (state.checkpointsPassed >= track.checkpoints.length) {
      completeLap(state);
    } else {
      state.flash = 'GATE MISSED';
      state.flashTime = 1.4;
      state.events.push('missed');
    }
  }
  state.playerS = s;

  updateRivals(state.rivals, dt, track, state.raceTime);
  state.position = computePosition(state);
}
