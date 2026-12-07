// Striker Valley — render: everything the eye sees, drawn on one canvas:
// the stands and crowd, the marked pitch, the goals, the two kits, the ball,
// the scoreboard with its clock, and the title / goal / full-time screens.

import { CROWD, PITCH, TEAMS, VIEW } from './config.js';

const STRIPES = 12;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, state, time) {
  const bounce = state.crowdExcitement;
  const rows = (y, count) => {
    for (let row = 0; row < count; row++) {
      for (let x = 60; x < VIEW.width - 40; x += CROWD.gap) {
        const seed = (x * 7 + row * 131) % CROWD.palette.length;
        const excited = Math.sin(time * 9 + x * 0.05 + row) > 0.2;
        const lift = bounce > 0.05 && excited ? -7 * bounce : 0;
        ctx.fillStyle = CROWD.palette[seed];
        ctx.beginPath();
        ctx.arc(x, y + row * 16 + lift, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  rows(28, CROWD.rowsTop);
  rows(VIEW.height - 52, CROWD.rowsBottom);
}

function drawPitch(ctx) {
  // Grass with mowing stripes.
  const stripeW = PITCH.width / STRIPES;
  for (let i = 0; i < STRIPES; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8a3e';
    ctx.fillRect(PITCH.x + i * stripeW, PITCH.y, stripeW + 1, PITCH.height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = PITCH.lineWidth;
  // Boundary.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty areas, six-yard boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const baseX = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(
      side === 0 ? PITCH.x : PITCH.x + PITCH.width - 150,
      PITCH.y + 104,
      150,
      PITCH.height - 208,
    );
    ctx.strokeRect(
      side === 0 ? PITCH.x : PITCH.x + PITCH.width - 58,
      PITCH.y + 184,
      58,
      PITCH.height - 368,
    );
    ctx.beginPath();
    ctx.arc(baseX + dir * 108, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(baseX, side === 0 ? PITCH.y : PITCH.y, 14, 0, Math.PI / 2);
    ctx.stroke();
  }
  // Corner arcs (top/bottom drawn separately to keep the angles right).
  ctx.beginPath();
  ctx.arc(PITCH.x, PITCH.y, 14, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width, PITCH.y, 14, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x, PITCH.y + PITCH.height, 14, -Math.PI / 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width, PITCH.y + PITCH.height, 14, Math.PI, Math.PI * 1.5);
  ctx.stroke();
}

function drawGoals(ctx) {
  const mouthTop = PITCH.y + (PITCH.height - PITCH.goalMouth) / 2;
  for (const side of [0, 1]) {
    const outerX = side === 0 ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.width;
    const innerX = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    // Net box.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(outerX, innerX), mouthTop, PITCH.goalDepth, PITCH.goalMouth);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let gx = Math.min(outerX, innerX); gx <= Math.max(outerX, innerX); gx += 8) {
      ctx.beginPath();
      ctx.moveTo(gx, mouthTop);
      ctx.lineTo(gx, mouthTop + PITCH.goalMouth);
      ctx.stroke();
    }
    for (let gy = mouthTop; gy <= mouthTop + PITCH.goalMouth; gy += 8) {
      ctx.beginPath();
      ctx.moveTo(Math.min(outerX, innerX), gy);
      ctx.lineTo(Math.max(outerX, innerX), gy);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(innerX, mouthTop);
    ctx.lineTo(innerX, mouthTop + PITCH.goalMouth);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(outerX, mouthTop);
    ctx.lineTo(outerX, mouthTop + PITCH.goalMouth);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(Math.min(outerX, innerX), mouthTop);
    ctx.lineTo(Math.max(outerX, innerX), mouthTop);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(Math.min(outerX, innerX), mouthTop + PITCH.goalMouth);
    ctx.lineTo(Math.max(outerX, innerX), mouthTop + PITCH.goalMouth);
    ctx.stroke();
  }
}

function drawPlayer(ctx, player, isControlled, time) {
  const team = TEAMS[player.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + player.radius * 0.85, player.radius * 0.9, player.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Control ring for the player's man.
  if (isControlled) {
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Kit: a circle with a darker band and the shirt number.
  ctx.fillStyle = team.primary;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = team.dark;
  ctx.fillRect(player.x - player.radius, player.y - 3, player.radius * 2, 6);
  ctx.fillStyle = team.trim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);
  // Goalkeepers wear a bright sash so they read at a glance.
  if (player.role === 'goalkeeper') {
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius - 6, -0.6, 0.9);
    ctx.stroke();
  }
  // Stamina bar under the controlled player.
  if (isControlled) {
    const w = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, player.x - w / 2, player.y + player.radius + 8, w, 6, 3);
    ctx.fill();
    ctx.fillStyle = player.stamina > 35 ? '#69db7c' : '#ffa94d';
    roundRect(ctx, player.x - w / 2, player.y + player.radius + 8, (w * player.stamina) / 100, 6, 3);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + ball.radius * 0.9, ball.radius, ball.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius - 0.5, 0, Math.PI * 2);
  ctx.stroke();
  // Pentagons that spin with the ball, so it reads at speed.
  ctx.fillStyle = '#222222';
  for (let i = 0; i < 3; i++) {
    const angle = ball.spin + (i * Math.PI * 2) / 3;
    const px = ball.x + Math.cos(angle) * 5;
    const py = ball.y + Math.sin(angle) * 5;
    ctx.beginPath();
    ctx.arc(px, py, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawConfetti(ctx, state) {
  for (const piece of state.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rotation);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** The scoreboard: both clubs, the score, and the match clock. */
export function drawScoreboard(ctx, state) {
  const cx = VIEW.width / 2;
  const w = 430;
  const h = 56;
  const x = cx - w / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(10,20,30,0.85)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home side.
  ctx.fillStyle = TEAMS.home.primary;
  roundRect(ctx, x + 10, y + 10, 26, 36, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS.home.short, x + 44, y + h / 2 + 1);
  // Away side.
  ctx.fillStyle = TEAMS.away.primary;
  roundRect(ctx, x + w - 36, y + 10, 26, 36, 5);
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(TEAMS.away.short, x + w - 44, y + h / 2 + 1);
  // Score and clock, dead centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${state.score.home} - ${state.score.away}`, cx - 52, y + h / 2 + 1);
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(formatClock(state.clock), cx + 62, y + h / 2 + 1);
}

function drawHintBar(ctx) {
  ctx.fillStyle = 'rgba(10,20,30,0.7)';
  roundRect(ctx, 300, VIEW.height - 22, 680, 20, 8);
  ctx.fill();
  ctx.fillStyle = '#e9ecef';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / Arrows — move    Shift — sprint    Space — shoot    X — pass    Click — shoot at cursor', VIEW.width / 2, VIEW.height - 11);
}

function drawButton(ctx, state, id, x, y, w, h, label, accent = '#ffd43b') {
  state.buttons.push({ id, x, y, w, h, label });
  ctx.fillStyle = accent;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#1a1a1a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(8,16,24,${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawTitle(ctx, state, time) {
  overlay(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('STRIKER VALLEY', VIEW.width / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Red Falcons  vs  Blue Sharks', VIEW.width / 2, 245);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ced4da';
  ctx.fillText('A two-minute match. First whistle blows when you press play —', VIEW.width / 2, 300);
  ctx.fillText('dribble, pass, shoot, and outscore the Sharks before full time.', VIEW.width / 2, 324);
  drawButton(ctx, state, 'start', VIEW.width / 2 - 130, 380, 260, 56, '▶  KICK OFF');
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#adb5bd';
  ctx.fillText('WASD / Arrows move  •  Shift sprint  •  Space shoot  •  X pass  •  Click shoots at the cursor', VIEW.width / 2, 470);
  ctx.fillText('Stamina drains when you sprint — ease off to win it back.', VIEW.width / 2, 494);
  void time;
}

function drawGoalBanner(ctx, state) {
  const pop = 1 + Math.sin(Math.min(state.goalTimer * 6, Math.PI)) * 0.08;
  ctx.save();
  ctx.translate(VIEW.width / 2, 250);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  const scorer = state.lastScorer === 'home' ? TEAMS.home.name : TEAMS.away.name;
  ctx.fillText(`${scorer} score — ${state.score.home} : ${state.score.away}`, 0, 52);
  ctx.restore();
}

function drawFullTime(ctx, state) {
  overlay(ctx, 0.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${state.score.home} — ${state.score.away}  ${TEAMS.away.short}`, VIEW.width / 2, 255);
  const line = state.winner === 'home'
    ? 'The Falcons take it — the Valley roars!'
    : state.winner === 'away'
      ? 'The Sharks steal it at the death.'
      : 'Honours even after two minutes of end-to-end football.';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#e9ecef';
  ctx.fillText(line, VIEW.width / 2, 310);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ced4da';
  ctx.fillText(`Shots ${state.stats.shots}   •   Passes ${state.stats.passes}   •   Goals ${state.stats.goals}`, VIEW.width / 2, 348);
  drawButton(ctx, state, 'restart', VIEW.width / 2 - 130, 400, 260, 56, '↻  PLAY AGAIN');
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('or press Enter', VIEW.width / 2, 486);
}

export function render(ctx, state, time) {
  state.buttons = [];
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  // Outer ground around the pitch.
  ctx.fillStyle = '#1d5c2e';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCrowd(ctx, state, time);
  drawPitch(ctx);
  drawGoals(ctx);
  for (const team of ['home', 'away']) {
    for (const player of state.players[team]) {
      drawPlayer(ctx, player, player === state.controlled, time);
    }
  }
  drawBall(ctx, state.ball);
  drawConfetti(ctx, state);
  drawScoreboard(ctx, state);
  if (state.screen === 'playing' || state.screen === 'goal') drawHintBar(ctx);
  if (state.screen === 'goal') drawGoalBanner(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, time);
  if (state.screen === 'fulltime') drawFullTime(ctx, state);
  if (state.goalFlash > 0) {
    ctx.fillStyle = `rgba(255,212,59,${state.goalFlash * 0.18})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
