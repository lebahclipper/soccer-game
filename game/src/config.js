// Striker Valley — configuration: pitch geometry, teams, timing, tuning.
// One place for every number the rest of the game reads, so a tweak here
// retunes the whole match without touching logic or drawing.

export const VIEW = { width: 1280, height: 720 };

// The pitch sits inside the canvas with stands (crowd) around it.
export const PITCH = {
  x: 96,
  y: 96,
  width: 1088,
  height: 528,
  goalDepth: 34,
  goalMouth: 132, // height of the goal opening, centred on the pitch
  lineWidth: 3,
};

export const MATCH = {
  durationSeconds: 120, // a 2-minute match, shown on the clock
  goalCelebrationSeconds: 2.6,
  kickoffPauseSeconds: 0.9,
};

// The two clubs. Original names, kits and colours — nothing borrowed.
export const TEAMS = {
  home: {
    id: 'home',
    name: 'Red Falcons',
    short: 'FAL',
    primary: '#e5484d',
    dark: '#a02c30',
    trim: '#ffffff',
    attackDirection: 1, // attacks the right-hand goal
  },
  away: {
    id: 'away',
    name: 'Blue Sharks',
    short: 'SHK',
    primary: '#3a7bd5',
    dark: '#24508f',
    trim: '#ffffff',
    attackDirection: -1, // attacks the left-hand goal
  },
};

export const PHYSICS = {
  playerSpeed: 255,
  sprintSpeed: 335,
  sprintDrainPerSecond: 34,
  staminaRegenPerSecond: 22,
  ballFriction: 0.985, // per frame at 60 fps
  ballStopSpeed: 6,
  dribbleDistance: 26,
  captureRadius: 30,
  kickPower: 620,
  shootPower: 880,
  passPower: 520,
  maxBallSpeed: 1050,
};

export const FORMATION = {
  // Offsets (fractions of pitch width/height) from each team's own goal.
  // Order: goalkeeper, defender, defender, midfielder, forward.
  spots: [
    { fx: 0.05, fy: 0.5 },
    { fx: 0.26, fy: 0.26 },
    { fx: 0.26, fy: 0.74 },
    { fx: 0.5, fy: 0.5 },
    { fx: 0.68, fy: 0.5 },
  ],
  numbers: [1, 4, 5, 8, 9],
};

export const CROWD = {
  rowsTop: 2,
  rowsBottom: 2,
  gap: 15,
  palette: ['#f5d76e', '#e67e22', '#ecf0f1', '#9b59b6', '#1abc9c', '#e74c3c', '#3498db'],
};
