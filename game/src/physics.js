// Striker Valley — physics: dribbling, kicking, ball flight, bounces and
// the goal line. Nothing here draws or reads input; it only moves the state.

import { PHYSICS, PITCH } from './config.js';
import { playGoalCheer, playKick } from './audio.js';

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function clampSpeed(body, max) {
  const speed = Math.hypot(body.vx, body.vy);
  if (speed > max) {
    body.vx = (body.vx / speed) * max;
    body.vy = (body.vy / speed) * max;
  }
}

/** Move a player by a direction vector for one step, with sprint + stamina. */
export function movePlayer(player, dx, dy, dt, wantSprint) {
  const length = Math.hypot(dx, dy);
  if (length < 0.01) {
    player.vx = 0;
    player.vy = 0;
    player.sprinting = false;
    return;
  }
  const sprinting = wantSprint && player.stamina > 1;
  const speed = sprinting ? PHYSICS.sprintSpeed : PHYSICS.playerSpeed;
  player.vx = (dx / length) * speed;
  player.vy = (dy / length) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.sprinting = sprinting;
  player.stamina = sprinting
    ? Math.max(0, player.stamina - PHYSICS.sprintDrainPerSecond * dt)
    : Math.min(100, player.stamina + PHYSICS.staminaRegenPerSecond * dt);
  keepInsidePitch(player);
}

function keepInsidePitch(player) {
  const r = player.radius;
  player.x = Math.max(PITCH.x - 6 + r, Math.min(PITCH.x + PITCH.width + 6 - r, player.x));
  player.y = Math.max(PITCH.y + r, Math.min(PITCH.y + PITCH.height - r, player.y));
}

/** The closest player of a team to a point. */
export function nearestPlayer(players, x, y) {
  let best = players[0];
  let bestDistance = Infinity;
  for (const p of players) {
    const d = distance(p.x, p.y, x, y);
    if (d < bestDistance) {
      bestDistance = d;
      best = p;
    }
  }
  return best;
}

/**
 * Give the ball to the nearest player standing on it. Called every frame
 * while the ball is loose and slow enough to trap.
 */
export function tryCapture(state) {
  const ball = state.ball;
  if (ball.owner) return;
  if (Math.hypot(ball.vx, ball.vy) > 420) return;
  for (const team of ['home', 'away']) {
    for (const player of state.players[team]) {
      if (distance(player.x, player.y, ball.x, ball.y) < PHYSICS.captureRadius) {
        ball.owner = player;
        ball.vx = 0;
        ball.vy = 0;
        return;
      }
    }
  }
}

/** A dribbled ball rides a step ahead of its owner's movement. */
export function dribbleBall(state, dt) {
  const ball = state.ball;
  if (!ball.owner) return;
  const owner = ball.owner;
  const moving = Math.hypot(owner.vx, owner.vy) > 10;
  const aheadX = moving ? owner.vx / Math.hypot(owner.vx, owner.vy) : 0;
  const aheadY = moving ? owner.vy / Math.hypot(owner.vx, owner.vy) : 0;
  ball.x = owner.x + aheadX * PHYSICS.dribbleDistance;
  ball.y = owner.y + aheadY * PHYSICS.dribbleDistance;
  ball.spin += dt * 2;
}

/** Boot the ball from `kicker` toward a point, with the given power. */
export function kickBall(state, kicker, targetX, targetY, power) {
  const ball = state.ball;
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const length = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / length) * power;
  ball.vy = (dy / length) * power;
  clampSpeed(ball, PHYSICS.maxBallSpeed);
  ball.owner = null;
  playKick();
}

/** The opponent's goal mouth: where a shot has to end up. */
export function opponentGoalCenter(teamId) {
  const mouthY = PITCH.y + PITCH.height / 2;
  if (teamId === 'home') return { x: PITCH.x + PITCH.width + PITCH.goalDepth, y: mouthY };
  return { x: PITCH.x - PITCH.goalDepth, y: mouthY };
}

/** Fly the loose ball, bounce it off the boards, and spot a goal. */
export function stepBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) return;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(PHYSICS.ballFriction, dt * 60);
  ball.vy *= Math.pow(PHYSICS.ballFriction, dt * 60);
  if (Math.hypot(ball.vx, ball.vy) < PHYSICS.ballStopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  const top = PITCH.y + ball.radius;
  const bottom = PITCH.y + PITCH.height - ball.radius;
  const mouthTop = PITCH.y + (PITCH.height - PITCH.goalMouth) / 2;
  const mouthBottom = mouthTop + PITCH.goalMouth;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.width;

  // Top and bottom boards always bounce.
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy); }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy); }

  // Left end: a goal for the away team when the ball crosses inside the mouth.
  if (ball.x < left - PITCH.goalDepth) {
    if (ball.y > mouthTop && ball.y < mouthBottom) return registerGoal(state, 'away');
    ball.x = left - PITCH.goalDepth;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x < left + ball.radius && ball.y < mouthTop - ball.radius) {
    ball.x = left + ball.radius;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x < left + ball.radius && ball.y > mouthBottom + ball.radius) {
    ball.x = left + ball.radius;
    ball.vx = Math.abs(ball.vx);
  }
  // Right end: a goal for the home team.
  if (ball.x > right + PITCH.goalDepth) {
    if (ball.y > mouthTop && ball.y < mouthBottom) return registerGoal(state, 'home');
    ball.x = right + PITCH.goalDepth;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
  if (ball.x > right - ball.radius && ball.y < mouthTop - ball.radius) {
    ball.x = right - ball.radius;
    ball.vx = -Math.abs(ball.vx);
  }
  if (ball.x > right - ball.radius && ball.y > mouthBottom + ball.radius) {
    ball.x = right - ball.radius;
    ball.vx = -Math.abs(ball.vx);
  }
}

function registerGoal(state, scoringTeam) {
  state.score[scoringTeam] += 1;
  state.stats.goals += 1;
  state.lastScorer = scoringTeam;
  state.screen = 'goal';
  state.goalTimer = 0;
  state.goalFlash = 1;
  state.crowdExcitement = 1;
  state.message = 'GOAL!';
  state.messageTimer = 2.2;
  state.ball.vx = 0;
  state.ball.vy = 0;
  spawnConfetti(state);
  playGoalCheer();
}

function spawnConfetti(state) {
  const colors = ['#f5d76e', '#e5484d', '#3a7bd5', '#ffffff', '#1abc9c'];
  state.confetti = [];
  for (let i = 0; i < 160; i++) {
    state.confetti.push({
      x: 240 + Math.random() * 800,
      y: 60 + Math.random() * 160,
      vx: (Math.random() - 0.5) * 120,
      vy: 60 + Math.random() * 140,
      size: 4 + Math.random() * 6,
      color: colors[i % colors.length],
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 8,
    });
  }
}

export function stepConfetti(state, dt) {
  for (const piece of state.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.vy += 30 * dt;
    piece.rotation += piece.spin * dt;
  }
  state.confetti = state.confetti.filter((piece) => piece.y < 720);
}
