// Striker Valley — AI: the away team presses and shoots, the home
// teammates support the player's run, and both goalkeepers guard their line.
// Every decision here is a small readable rule, no black box.

import { PHYSICS, PITCH } from './config.js';
import { kickBall, movePlayer, nearestPlayer, opponentGoalCenter } from './physics.js';

function steerToward(player, tx, ty, dt, sprint = false) {
  movePlayer(player, tx - player.x, ty - player.y, dt, sprint);
}

function driftHome(player, dt, weight = 0.5) {
  const dx = player.homeX - player.x;
  const dy = player.homeY - player.y;
  if (Math.hypot(dx, dy) > 24) movePlayer(player, dx * weight, dy * weight, dt, false);
  else {
    player.vx = 0;
    player.vy = 0;
  }
}

/** A goalkeeper shadows the ball along his line and rushes out on a loose ball. */
export function stepGoalkeeper(state, keeper, dt) {
  const ball = state.ball;
  const ownGoalX = keeper.team === 'home'
    ? PITCH.x + 14
    : PITCH.x + PITCH.width - 14;
  const lineY = PITCH.y + PITCH.height / 2;
  const ballClose = Math.abs(ball.x - ownGoalX) < 260;
  const ballFast = Math.hypot(ball.vx, ball.vy) > 300;
  if (!ball.owner && ballClose && ballFast) {
    // Dive at the shot: charge the ball's path, not its spot.
    steerToward(keeper, ball.x + ball.vx * 0.15, ball.y + ball.vy * 0.15, dt, true);
    return;
  }
  const guardY = lineY + (ball.y - lineY) * 0.42;
  const guardX = ownGoalX + (keeper.team === 'home' ? 1 : -1) * 0;
  steerToward(keeper, guardX, guardY, dt, false);
}

/** An outfield AI player: chase the ball, support, or mark — by role. */
export function stepOutfieldAI(state, player, dt) {
  const ball = state.ball;
  const myTeam = state.players[player.team];
  const otherTeam = state.players[player.team === 'home' ? 'away' : 'home'];
  const closestMine = nearestPlayer(myTeam, ball.x, ball.y);
  const iAmClosest = closestMine === player;

  // I have the ball: drive at the goal and shoot when in range.
  if (ball.owner === player) {
    const goal = opponentGoalCenter(player.team);
    const distToGoal = Math.hypot(goal.x - player.x, goal.y - player.y);
    steerToward(player, goal.x, goal.y + (Math.random() - 0.5) * 60, dt, distToGoal < 320);
    if (distToGoal < 250 && Math.random() < dt * 2.2) {
      kickBall(state, player, goal.x, goal.y + (Math.random() - 0.5) * 70, PHYSICS.shootPower);
      state.stats.shots += 1;
    }
    return;
  }

  // A teammate has it: spread out to offer a passing lane.
  if (ball.owner && ball.owner.team === player.team) {
    const goal = opponentGoalCenter(player.team);
    const laneX = player.homeX + (goal.x - player.homeX) * 0.25;
    const laneY = player.homeY + (ball.y - player.homeY) * 0.2;
    if (Math.hypot(laneX - player.x, laneY - player.y) > 30) {
      steerToward(player, laneX, laneY, dt, false);
    }
    return;
  }

  // The ball is loose or theirs: the nearest man presses, the rest mark up.
  if (iAmClosest) {
    steerToward(player, ball.x, ball.y, dt, true);
    if (!ball.owner && Math.hypot(ball.x - player.x, ball.y - player.y) < 40) {
      // Win it and clear it upfield at once.
      const goal = opponentGoalCenter(player.team);
      kickBall(state, player, goal.x, goal.y, PHYSICS.kickPower);
    }
    return;
  }
  const mark = nearestPlayer(otherTeam, player.homeX, player.homeY);
  const markX = (player.homeX + mark.x) / 2;
  const markY = (player.homeY + mark.y) / 2;
  if (Math.hypot(markX - player.x, markY - player.y) > 26) {
    steerToward(player, markX, markY, dt, false);
  } else {
    driftHome(player, dt);
  }
}

/** Run one AI step for every player the human does not control. */
export function stepAI(state, dt) {
  for (const team of ['home', 'away']) {
    for (const player of state.players[team]) {
      if (player === state.controlled) continue;
      if (player.role === 'goalkeeper') stepGoalkeeper(state, player, dt);
      else stepOutfieldAI(state, player, dt);
    }
  }
}
