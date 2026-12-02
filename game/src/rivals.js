// The three rival cars.
//
// Each rival follows the centreline at its own pace, easing off when
// the road ahead bends. A gentle lane wander keeps them from looking
// like they are on rails, and each one races the same three laps as
// the player.

import { gridPosition, pointAtDistance } from './track.js';

const RIVAL_DEFS = [
  { name: 'VEX', color: '#3fa7ff', stripe: '#ffffff', baseSpeed: 256, lane: -12 },
  { name: 'MIRA', color: '#39d98a', stripe: '#123524', baseSpeed: 242, lane: 11 },
  { name: 'ORO', color: '#ff5fa2', stripe: '#ffffff', baseSpeed: 229, lane: -3 },
];

export const RACE_LAPS = 3;

function angleDifference(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function createRivals(track) {
  return RIVAL_DEFS.map((def, i) => {
    const start = gridPosition(track, i + 1);
    return {
      ...def,
      isPlayer: false,
      s: start.s,
      total: start.s,
      speed: 0,
      x: start.x,
      y: start.y,
      angle: start.angle,
      lanePhase: i * 1.7,
      finished: false,
      finishTime: null,
    };
  });
}

export function placeRival(rival, track, total, speed) {
  rival.total = total;
  rival.s = total;
  rival.speed = speed;
  const lane = rival.lane + Math.sin(total * 0.004 + rival.lanePhase) * 5;
  const p = pointAtDistance(track, total);
  rival.x = p.x + p.nx * lane;
  rival.y = p.y + p.ny * lane;
  rival.angle = p.angle;
}

export function updateRivals(rivals, dt, track, raceTime) {
  for (const rival of rivals) {
    if (rival.finished) continue;
    const here = pointAtDistance(track, rival.s);
    const ahead = pointAtDistance(track, rival.s + 48);
    const bend = Math.abs(angleDifference(ahead.angle, here.angle));
    const target = rival.baseSpeed * (1 - Math.min(bend * 1.7, 0.48));
    if (rival.speed < target) {
      rival.speed = Math.min(target, rival.speed + 190 * dt);
    } else {
      rival.speed = Math.max(target, rival.speed - 320 * dt);
    }
    rival.s += rival.speed * dt;
    rival.total += rival.speed * dt;
    placeRival(rival, track, rival.total, rival.speed);
    if (rival.total >= track.length * RACE_LAPS) {
      rival.finished = true;
      rival.finishTime = raceTime;
      rival.speed = 0;
    }
  }
}
