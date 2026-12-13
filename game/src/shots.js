/**
 * JEWELGARDEN - Deterministic Screenshot Staging
 */

import { buildLevel } from './world.js';
import { cellIndex } from './maze.js';

export function stageShot(name, game) {
  switch (name) {
    case 'cover':
      loadScene(game, 7, 0.58);
      game.time = 83.4;
      game.moves = 214;
      game.score = 12480;
      game.best = 41230;
      game.totalScore = 38900;
      // Mark first 7 gems taken, first key taken, keysHeld 1
      for (let i = 0; i < Math.min(7, game.level.gems.length); i++) {
        game.level.gems[i].taken = true;
      }
      if (game.level.keys.length > 0) {
        game.level.keys[0].taken = true;
      }
      game.gemsGot = 7;
      game.keysHeld = 1;
      game.message = 'KEY FOUND! The jewel door is ahead';
      game.messageT = 3;
      break;

    case 'map':
      loadScene(game, 19, 0.34);
      game.time = 41.2;
      game.moves = 96;
      game.score = 5230;
      game.best = 28400;
      game.totalScore = 15200;
      for (let i = 0; i < Math.min(3, game.level.gems.length); i++) {
        game.level.gems[i].taken = true;
      }
      game.gemsGot = 3;
      game.keysHeld = 0;
      game.message = 'MAP FILLING AS YOU EXPLORE';
      game.messageT = 3;
      break;

    case 'keys':
      loadScene(game, 32, 0.72);
      game.time = 118.7;
      game.moves = 301;
      game.score = 18950;
      game.best = 52100;
      game.totalScore = 48200;
      const totalGems = game.level.gems.length;
      const takeGems = Math.max(0, totalGems - 1);
      for (let i = 0; i < takeGems; i++) {
        game.level.gems[i].taken = true;
      }
      game.gemsGot = takeGems;
      game.keysHeld = 2;
      game.hearts = 2;
      game.message = 'UNLOCK THE JEWEL DOOR';
      game.messageT = 3;
      break;

    case 'complete':
      loadScene(game, 11, 1.0);
      game.state = 'complete';
      game.stars = 3;
      game.time = 96.3;
      game.moves = 187;
      game.score = 21460;
      game.best = 45000;
      game.totalScore = 64200;
      for (const g of game.level.gems) {
        g.taken = true;
      }
      game.gemsGot = game.level.gems.length;
      game.keysHeld = 1;
      // Explored = radius-3 around EVERY solution cell plus extra rows so map reads ~90%+ filled
      game.explored = new Set();
      const cols = game.level.cols;
      const rows = game.level.rows;
      for (const sc of game.level.solution) {
        for (let ry = sc.y - 3; ry <= sc.y + 3; ry++) {
          for (let rx = sc.x - 3; rx <= sc.x + 3; rx++) {
            if (rx >= 0 && rx < cols && ry >= 0 && ry < rows) {
              game.explored.add(cellIndex(cols, rx, ry));
            }
          }
        }
      }
      // Add extra cells for ~90%+ filled
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if ((x + y) % 2 === 0 || x % 3 === 0) {
            game.explored.add(cellIndex(cols, x, y));
          }
        }
      }
      game.message = '';
      // 90 confetti burst around exit
      game.particles = [];
      const exitPx = game.level.exit.x + 0.5;
      const exitPy = game.level.exit.y + 0.5;
      const colors = ['#ff4fa3', '#35b6ff', '#ffb703', '#58cc02', '#7b5cff'];
      for (let i = 0; i < 90; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 6;
        game.particles.push({
          x: exitPx,
          y: exitPy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1.5 + Math.random() * 1.5,
          maxLife: 3.0,
          size: 0.08 + Math.random() * 0.08
        });
      }
      break;

    default:
      loadScene(game, 0, 0.5);
      break;
  }
}

function loadScene(game, levelIndex, frac) {
  game.levelIndex = levelIndex;
  game.level = buildLevel(levelIndex);
  game.state = 'play';
  game.hearts = 3;
  game.stars = 0;
  game.message = '';
  game.messageT = 0;
  game.hintPath = [];
  game.hintT = 0;
  game.target = null;
  game.queue = [];
  game.animT = 2.4;
  game.exitSteps = game.level.solution.length;

  const sol = game.level.solution;
  const solIdx = Math.min(sol.length - 1, Math.floor(frac * (sol.length - 1)));
  const playerCell = sol[solIdx];

  game.player = {
    x: playerCell.x,
    y: playerCell.y,
    px: playerCell.x + 0.5,
    py: playerCell.y + 0.5,
    face: 'down',
    invuln: 0
  };

  // Trail = solution up to player
  game.trail = [];
  for (let i = 0; i <= solIdx; i++) {
    game.trail.push({ x: sol[i].x, y: sol[i].y });
  }

  // Explored = all cells within Chebyshev radius 3 of every solution cell up to that point
  game.explored = new Set();
  const cols = game.level.cols;
  const rows = game.level.rows;
  for (let i = 0; i <= solIdx; i++) {
    const sc = sol[i];
    for (let ry = sc.y - 3; ry <= sc.y + 3; ry++) {
      for (let rx = sc.x - 3; rx <= sc.x + 3; rx++) {
        if (rx >= 0 && rx < cols && ry >= 0 && ry < rows) {
          game.explored.add(cellIndex(cols, rx, ry));
        }
      }
    }
  }

  // Path = next 14 solution cells
  game.path = [];
  for (let i = solIdx; i < Math.min(sol.length, solIdx + 14); i++) {
    game.path.push({ x: sol[i].x, y: sol[i].y });
  }

  // Particles = ~40 confetti around player/exit
  game.particles = [];
  const pColors = ['#ff4fa3', '#35b6ff', '#ffb703', '#58cc02', '#7b5cff', '#ff5d73'];
  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2 + (i * 1.3);
    const speed = 1 + (i % 4) * 0.8;
    game.particles.push({
      x: game.player.px + (Math.sin(i) * 0.4),
      y: game.player.py + (Math.cos(i) * 0.4),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      color: pColors[i % pColors.length],
      life: 1.0 + (i % 5) * 0.3,
      maxLife: 2.5,
      size: 0.06 + (i % 3) * 0.03
    });
  }

  game.exitSteps = Math.max(0, sol.length - 1 - solIdx);
}
