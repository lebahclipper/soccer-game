// Striker Valley — screenshots: each `?shot=` name stages a fixed, readable
// pose straight from the game's own state, so a picture is always a real
// render of the code that plays. Deterministic: no randomness here.

import { MATCH } from './config.js';
import { resetKickoff, startMatch } from './state.js';

/** Stage a shot by name. Returns true when the name is known. */
export function stageShot(state, shot) {
  // A staged pose holds still: the match does not tick, celebrate or reset
  // while the screenshot is taken, so the picture is exactly the pose.
  state.shotFrozen = true;
  switch (shot) {
    case 'title':
      state.screen = 'title';
      return true;
    case 'kickoff': {
      // Two minutes in, mid-attack: the Falcons' forward carries the ball
      // toward the Sharks' box while the clock and the 0-0 score show.
      startMatch(state);
      state.clock = 96;
      state.ball.owner = state.controlled;
      state.controlled.x = 830;
      state.controlled.y = 340;
      state.controlled.vx = 220;
      state.controlled.vy = 20;
      state.ball.x = 858;
      state.ball.y = 344;
      state.players.away[4].x = 900;
      state.players.away[4].y = 300;
      state.players.home[3].x = 700;
      state.players.home[3].y = 430;
      state.players.away[1].x = 980;
      state.players.away[1].y = 400;
      return true;
    }
    case 'goal': {
      // The moment after the net ripples: GOAL! banner, confetti, a
      // bouncing crowd, and 1-0 on the board with 54 seconds left.
      startMatch(state);
      state.score = { home: 1, away: 0 };
      state.clock = 54;
      state.screen = 'goal';
      state.goalTimer = 0.7;
      state.lastScorer = 'home';
      state.message = 'GOAL!';
      state.crowdExcitement = 1;
      state.goalFlash = 0.55;
      state.ball.x = 1170;
      state.ball.y = 360;
      state.ball.vx = 0;
      state.ball.vy = 0;
      state.ball.owner = null;
      state.players.home[4].x = 1050;
      state.players.home[4].y = 360;
      state.players.home[3].x = 900;
      state.players.home[3].y = 300;
      state.players.away[0].x = 1140;
      state.players.away[0].y = 430;
      for (let i = 0; i < 90; i++) {
        const colors = ['#f5d76e', '#e5484d', '#3a7bd5', '#ffffff', '#1abc9c'];
        state.confetti.push({
          x: 320 + ((i * 53) % 640),
          y: 90 + ((i * 37) % 200),
          vx: ((i % 9) - 4) * 14,
          vy: 40 + (i % 5) * 22,
          size: 5 + (i % 4) * 2,
          color: colors[i % colors.length],
          rotation: (i * 0.7) % Math.PI,
          spin: ((i % 7) - 3) * 1.5,
        });
      }
      return true;
    }
    case 'fulltime': {
      // The whistle has gone: 2-1 to the Falcons, the full-time screen
      // with the final score and the Play Again button.
      startMatch(state);
      state.score = { home: 2, away: 1 };
      state.clock = 0;
      state.stats = { shots: 9, passes: 14, goals: 3 };
      state.winner = 'home';
      state.screen = 'fulltime';
      return true;
    }
    default:
      return false;
  }
}
