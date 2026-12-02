// Deterministic screenshot presets, selected with ?shot=<name>.
//
// Each preset parks the race in a fixed state and renders it through
// the same drawing code as live play, so a screenshot always shows the
// real game. With a fixed seed the frame is identical on every load.

import { placeRival } from './rivals.js';
import { pointAtDistance, wrapDistance } from './track.js';

function placePlayer(state, track, total, speed, lateral = 0) {
  const p = pointAtDistance(track, total);
  state.player.x = p.x + p.nx * lateral;
  state.player.y = p.y + p.ny * lateral;
  state.player.angle = p.angle;
  state.player.speed = speed;
  state.player.onTrack = true;
  state.playerS = wrapDistance(track, total);
  state.playerTotal = total;
}

function refreshPosition(state) {
  state.position = 1 + state.rivals.filter((r) => r.total > state.playerTotal).length;
}

function coverShot(state, track) {
  const L = track.length;
  state.phase = 'racing';
  state.lap = 2;
  state.raceTime = 72.3;
  state.lapTime = 31.4;
  state.bestLap = 38.7;
  state.lapTimes = [38.7];
  state.checkpointsPassed = 3;
  state.nextCheckpoint = 3;
  state.crossedStart = true;
  placePlayer(state, track, 2 * L - 74, 298, -10);
  placeRival(state.rivals[0], track, 2 * L - 34, 290);
  placeRival(state.rivals[1], track, 2 * L - 168, 262);
  placeRival(state.rivals[2], track, 2 * L - 302, 240);
  refreshPosition(state);
}

function raceShot(state, track) {
  const L = track.length;
  state.phase = 'racing';
  state.lap = 1;
  state.raceTime = 24.6;
  state.lapTime = 24.6;
  state.bestLap = null;
  state.checkpointsPassed = 1;
  state.nextCheckpoint = 1;
  state.crossedStart = true;
  const hairpin = 0.62 * L;
  placePlayer(state, track, hairpin, 168, 6);
  state.player.steer = -1;
  placeRival(state.rivals[0], track, hairpin + 52, 180);
  placeRival(state.rivals[1], track, hairpin - 54, 158);
  placeRival(state.rivals[2], track, hairpin - 105, 150);
  refreshPosition(state);
}

function finishShot(state, track) {
  const L = track.length;
  state.phase = 'finished';
  state.lap = 3;
  state.raceTime = 118.4;
  state.totalTime = 118.4;
  state.lapTime = 37.9;
  state.bestLap = 37.9;
  state.lapTimes = [41.2, 39.3, 37.9];
  state.checkpointsPassed = 3;
  state.nextCheckpoint = 3;
  state.crossedStart = true;
  state.finishedPosition = 1;
  placePlayer(state, track, 3 * L + 26, 120, -6);
  placeRival(state.rivals[0], track, 3 * L - 70, 210);
  placeRival(state.rivals[1], track, 3 * L - 190, 196);
  placeRival(state.rivals[2], track, 3 * L - 320, 180);
  refreshPosition(state);
}

export function applyShotPreset(state, track, shot) {
  if (shot === 'cover') coverShot(state, track);
  else if (shot === 'race') raceShot(state, track);
  else if (shot === 'finish') finishShot(state, track);
  else state.phase = 'title';
}
