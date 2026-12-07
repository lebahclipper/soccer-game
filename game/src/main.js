// Striker Valley — main: the game loop, the screen state machine, and the
// player's shooting and passing. Boots from game/index.html, no build step.

import { MATCH, PHYSICS, VIEW } from './config.js';
import { makeState, resetKickoff, startMatch } from './state.js';
import { stepAI } from './ai.js';
import { attachInput, buttonAt, consumeClick, makeInput, pressed, readMove } from './input.js';
import { dribbleBall, kickBall, movePlayer, nearestPlayer, opponentGoalCenter, stepBall, stepConfetti, tryCapture } from './physics.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, playClick, playWhistle } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = makeState();
const input = makeInput();
attachInput(input, canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) stageShot(state, shot);

// A handle for automated play-testing: drive the match from the console or
// a headless browser without touching the game's own code paths.
window.__strikerValley = {
  state,
  startMatch: () => startMatch(state),
  forceGoal: (team) => {
    const ball = state.ball;
    ball.owner = null;
    // Park the ball just inside the net mouth, flying in, so the next
    // physics step carries it over the goal line.
    ball.x = team === 'home' ? 1200 : 80;
    ball.y = 360;
    ball.vx = team === 'home' ? 400 : -400;
    ball.vy = 0;
  },
  setClock: (seconds) => { state.clock = seconds; },
  restart: () => startMatch(state),
};

let lastTime = performance.now();
let shootCooldown = 0;

function passToTeammate() {
  const ball = state.ball;
  const me = state.controlled;
  if (ball.owner !== me) return;
  const mates = state.players.home.filter((p) => p !== me);
  const goal = opponentGoalCenter('home');
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    // Prefer a mate ahead of the ball, toward the goal.
    const ahead = (mate.x - ball.x) * 1 + (goal.x - ball.x) * 0.001;
    const score = ahead - Math.hypot(mate.x - ball.x, mate.y - ball.y) * 0.4;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return;
  kickBall(state, me, best.x, best.y, PHYSICS.passPower);
  state.stats.passes += 1;
  shootCooldown = 0.25;
}

function shootAt(targetX, targetY) {
  const ball = state.ball;
  const me = state.controlled;
  if (ball.owner !== me) return;
  // Aim slightly inside the far post so shots stay on target.
  const goal = opponentGoalCenter('home');
  const aimX = targetX === goal.x ? goal.x : targetX;
  kickBall(state, me, aimX, targetY, PHYSICS.shootPower);
  state.stats.shots += 1;
  shootCooldown = 0.35;
}

function handleShooting(dt) {
  shootCooldown = Math.max(0, shootCooldown - dt);
  if (shootCooldown > 0) return;
  if (pressed(input, 'Space')) {
    const goal = opponentGoalCenter('home');
    shootAt(goal.x, goal.y + (state.controlled.y < 360 ? -30 : 30));
    return;
  }
  if (pressed(input, 'KeyX')) {
    passToTeammate();
    return;
  }
  const click = consumeClick(input);
  if (click) {
    const button = buttonAt(state, click.x, click.y);
    if (button) return; // buttons are handled by the screen logic below
    shootAt(click.x, click.y);
  }
}

function switchControlIfNeeded() {
  const ball = state.ball;
  if (!ball.owner || ball.owner.team !== 'home') {
    // No home player has it: control the home outfielder nearest the ball.
    const outfield = state.players.home.slice(1);
    state.controlled = nearestPlayer(outfield, ball.x, ball.y);
  } else if (ball.owner.team === 'home') {
    state.controlled = ball.owner;
  }
}

function updatePlaying(dt) {
  if (state.kickoffTimer > 0) {
    state.kickoffTimer -= dt;
    return;
  }
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.winner = state.score.home > state.score.away ? 'home' : state.score.away > state.score.home ? 'away' : 'draw';
    state.screen = 'fulltime';
    playWhistle(2);
    return;
  }
  switchControlIfNeeded();
  const move = readMove(input);
  movePlayer(state.controlled, move.dx, move.dy, dt, move.sprint);
  handleShooting(dt);
  stepAI(state, dt);
  tryCapture(state);
  stepBall(state, dt);
  dribbleBall(state, dt);
  state.crowdExcitement = Math.max(0, state.crowdExcitement - dt * 0.25);
  state.goalFlash = Math.max(0, state.goalFlash - dt * 0.5);
}

function update(dt) {
  // A staged screenshot pose holds still; only real play advances the match.
  if (state.shotFrozen) return;
  if (state.screen === 'title') {
    const click = consumeClick(input);
    if (click) {
      const button = buttonAt(state, click.x, click.y);
      if (button && button.id === 'start') {
        ensureAudio();
        playClick();
        startMatch(state);
        playWhistle(1);
      }
    }
    if (pressed(input, 'Enter', 'Space')) {
      ensureAudio();
      startMatch(state);
      playWhistle(1);
    }
    return;
  }
  if (state.screen === 'goal') {
    state.goalTimer += dt;
    stepConfetti(state, dt);
    state.crowdExcitement = Math.max(0, state.crowdExcitement - dt * 0.2);
    state.goalFlash = Math.max(0, state.goalFlash - dt * 0.4);
    if (state.goalTimer >= MATCH.goalCelebrationSeconds) {
      resetKickoff(state);
      state.screen = 'playing';
    }
    return;
  }
  if (state.screen === 'fulltime') {
    const click = consumeClick(input);
    if (click) {
      const button = buttonAt(state, click.x, click.y);
      if (button && button.id === 'restart') {
        ensureAudio();
        playClick();
        startMatch(state);
        playWhistle(1);
      }
    }
    if (pressed(input, 'Enter')) {
      ensureAudio();
      startMatch(state);
      playWhistle(1);
    }
    return;
  }
  updatePlaying(dt);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
