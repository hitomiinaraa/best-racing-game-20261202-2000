// The player's car: arcade physics and drawing.
//
// One scalar speed along the car's heading keeps the model predictable:
// accelerate, brake and reverse with the up/down keys, steer with a
// speed-sensitive turn rate, and lose pace quickly on the grass. Hard
// steering at speed leaves skid marks that fade over time.

import { TRACK_HALF, nearestTrackPoint } from './track.js';

const TOP_SPEED = 330;
const GRASS_TOP_SPEED = 125;
const REVERSE_TOP_SPEED = -95;
const ACCELERATION = 265;
const BRAKE_FORCE = 430;
const REVERSE_FORCE = 180;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function createPlayerCar(start) {
  return {
    x: start.x,
    y: start.y,
    angle: start.angle,
    speed: 0,
    steer: 0,
    onTrack: true,
    skids: [],
    color: '#ffd23f',
    stripe: '#222222',
    name: 'YOU',
    isPlayer: true,
  };
}

export function updatePlayerCar(car, input, dt, track) {
  const near = nearestTrackPoint(track, car.x, car.y);
  const onTrack = Math.abs(near.lateral) <= TRACK_HALF;
  car.onTrack = onTrack;

  const throttle = input.up || input.mouseAccelerate;
  if (throttle) {
    car.speed += ACCELERATION * dt;
  }
  if (input.down) {
    car.speed -= (car.speed > 5 ? BRAKE_FORCE : REVERSE_FORCE) * dt;
  }

  const drag = onTrack ? 0.32 : 1.5;
  car.speed -= car.speed * drag * dt;

  const cap = onTrack ? TOP_SPEED : GRASS_TOP_SPEED;
  if (car.speed > cap) {
    car.speed = Math.max(cap, car.speed - 300 * dt);
  }
  car.speed = clamp(car.speed, REVERSE_TOP_SPEED, TOP_SPEED);

  const steerInput = clamp((input.left ? -1 : 0) + (input.right ? 1 : 0) + input.mouseSteer, -1, 1);
  car.steer = steerInput;
  const speedFactor = clamp(car.speed / 130, -1, 1);
  const highSpeedCalm = 1 - Math.min(Math.abs(car.speed), TOP_SPEED) / 900;
  car.angle += steerInput * 3.1 * speedFactor * highSpeedCalm * dt;

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;
  car.x = clamp(car.x, 16, 736);
  car.y = clamp(car.y, 14, 354);

  if (onTrack && Math.abs(steerInput) > 0.6 && Math.abs(car.speed) > 215) {
    car.skids.push({ x: car.x, y: car.y, angle: car.angle, life: 1 });
    if (car.skids.length > 500) car.skids.shift();
  }
  for (const skid of car.skids) skid.life -= dt * 0.07;
  car.skids = car.skids.filter((skid) => skid.life > 0);

  return near;
}

export function speedToKmh(speed) {
  return Math.round(Math.abs(speed) * 0.62);
}

export function drawSkidMarks(ctx, skids) {
  ctx.fillStyle = 'rgba(20,20,20,0.55)';
  for (const skid of skids) {
    ctx.save();
    ctx.translate(skid.x, skid.y);
    ctx.rotate(skid.angle);
    ctx.globalAlpha = Math.max(0, skid.life) * 0.6;
    ctx.fillRect(-6, -7, 5, 3);
    ctx.fillRect(-6, 4, 5, 3);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export function drawCar(ctx, car) {
  // Soft shadow first so the car sits on the road.
  ctx.save();
  ctx.translate(car.x + 3, car.y + 4);
  ctx.rotate(car.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  // Wheels.
  ctx.fillStyle = '#151515';
  ctx.fillRect(-11, -9, 7, 4);
  ctx.fillRect(5, -9, 7, 4);
  ctx.fillRect(-11, 5, 7, 4);
  ctx.fillRect(5, 5, 7, 4);

  // Body with a pointed nose so the heading is obvious.
  ctx.fillStyle = car.color;
  roundedRect(ctx, -14, -7.5, 24, 15, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -7.5);
  ctx.lineTo(17, 0);
  ctx.lineTo(10, 7.5);
  ctx.closePath();
  ctx.fill();

  // Racing stripe and cabin.
  ctx.fillStyle = car.stripe;
  ctx.fillRect(-14, -2, 26, 4);
  ctx.fillStyle = '#1d2733';
  roundedRect(ctx, -6, -5, 10, 10, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(1, -4, 3, 8);

  // Rear wing.
  ctx.fillStyle = car.stripe;
  ctx.fillRect(-16, -8, 3, 16);

  ctx.restore();
}

export function drawPlayerLabel(ctx, car) {
  ctx.save();
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = 'YOU';
  const w = ctx.measureText(label).width + 10;
  ctx.fillStyle = 'rgba(10,14,20,0.85)';
  roundedRect(ctx, car.x - w / 2, car.y - 30, w, 15, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(label, car.x, car.y - 22);
  ctx.restore();
}
