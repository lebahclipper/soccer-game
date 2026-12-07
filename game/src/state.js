// Striker Valley — state: builds a fresh match, places both teams in
// formation, and owns the small helpers that reset play after a goal.

import { FORMATION, MATCH, PITCH, TEAMS } from './config.js';

export function makePlayer(teamId, index, x, y) {
  return {
    team: teamId,
    index,
    number: FORMATION.numbers[index],
    role: index === 0 ? 'goalkeeper' : index < 3 ? 'defender' : index === 3 ? 'midfielder' : 'forward',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 17,
    stamina: 100,
    sprinting: false,
    // Where the player drifts back to when the ball is elsewhere.
    homeX: x,
    homeY: y,
  };
}

export function placeFormation(players, team, direction) {
  const left = PITCH.x;
  const right = PITCH.x + PITCH.width;
  FORMATION.spots.forEach((spot, i) => {
    const fx = direction === 1 ? spot.fx : 1 - spot.fx;
    const x = left + fx * PITCH.width;
    const y = PITCH.y + spot.fy * PITCH.height;
    players[i].x = x;
    players[i].y = y;
    players[i].homeX = x;
    players[i].homeY = y;
    players[i].vx = 0;
    players[i].vy = 0;
    players[i].stamina = 100;
  });
}

export function makeBall() {
  return {
    x: PITCH.x + PITCH.width / 2,
    y: PITCH.y + PITCH.height / 2,
    vx: 0,
    vy: 0,
    radius: 11,
    owner: null, // the player currently dribbling it, or null when loose
    spin: 0,
  };
}

export function makeState() {
  const home = FORMATION.spots.map((_, i) => makePlayer('home', i, 0, 0));
  const away = FORMATION.spots.map((_, i) => makePlayer('away', i, 0, 0));
  placeFormation(home, TEAMS.home, 1);
  placeFormation(away, TEAMS.away, -1);
  return {
    screen: 'title', // title | playing | goal | fulltime
    clock: MATCH.durationSeconds,
    score: { home: 0, away: 0 },
    players: { home, away },
    ball: makeBall(),
    controlled: home[4], // the forward starts under the player's thumb
    lastScorer: null, // 'home' | 'away' — who scored the latest goal
    goalTimer: 0,
    kickoffTimer: 0,
    crowdExcitement: 0, // 0..1, the stands bounce while this is high
    confetti: [],
    message: '',
    messageTimer: 0,
    goalFlash: 0,
    winner: null, // 'home' | 'away' | 'draw', set at full time
    shotFrozen: false, // set by ?shot= staging: the pose holds for screenshots
    buttons: [], // { id, x, y, w, h, label } — hit targets for mouse clicks
    stats: { shots: 0, passes: 0, goals: 0 },
  };
}

/** Put the ball back at the centre spot and both teams in formation. */
export function resetKickoff(state) {
  placeFormation(state.players.home, TEAMS.home, 1);
  placeFormation(state.players.away, TEAMS.away, -1);
  state.ball = makeBall();
  state.controlled = state.players.home[4];
  state.kickoffTimer = MATCH.kickoffPauseSeconds;
}

/** Start a fresh match from the title screen. */
export function startMatch(state) {
  state.score = { home: 0, away: 0 };
  state.clock = MATCH.durationSeconds;
  state.lastScorer = null;
  state.winner = null;
  state.confetti = [];
  state.crowdExcitement = 0;
  state.goalFlash = 0;
  state.stats = { shots: 0, passes: 0, goals: 0 };
  resetKickoff(state);
  state.screen = 'playing';
}
