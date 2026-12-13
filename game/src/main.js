/**
 * JEWELGARDEN - Main game loop, rules, state management and interaction.
 */

import { VIEW, STEP, LAYOUT, BUTTONS, LEVEL_COUNT, PLAYER, SCORING, MODES, BEST_KEY } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawScene, formatTime } from './render.js';
import { buildLevel, findPath, doorAt, gemAt, keyAt, padAt, exitDistance } from './world.js';
import { cellIndex, hasWall, DIRS } from './maze.js';
import { stageShot } from './shots.js';

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('status');

  let best = 0;
  try {
    const saved = localStorage.getItem(BEST_KEY);
    if (saved) best = parseInt(saved, 10) || 0;
  } catch (e) {
    // ignore
  }

  const game = {
    state: 'title', // title, play, paused, complete
    levelIndex: 0,
    level: null,
    player: { x: 0, y: 0, px: 0.5, py: 0.5, face: 'down', invuln: 0 },
    explored: new Set(),
    trail: [],
    time: 0,
    moves: 0,
    score: 0,
    gemsGot: 0,
    keysHeld: 0,
    hearts: PLAYER.hearts,
    message: '',
    messageT: 0,
    particles: [],
    path: [],
    hintPath: [],
    hintT: 0,
    stars: 0,
    best,
    totalScore: 0,
    animT: 0,
    exitSteps: 0,
    target: null,
    queue: [],
    padCooldown: null
  };

  function loadLevel(index, modeId) {
    game.level = buildLevel(index, modeId);
    game.levelIndex = index;
    const start = game.level.start;
    game.player.x = start.x;
    game.player.y = start.y;
    game.player.px = start.x + 0.5;
    game.player.py = start.y + 0.5;
    game.player.face = 'down';
    game.player.invuln = 0;
    game.explored = new Set();
    reveal();
    game.trail = [{ x: start.x, y: start.y }];
    game.time = 0;
    game.moves = 0;
    game.gemsGot = 0;
    game.keysHeld = 0;
    game.hearts = PLAYER.hearts;
    game.message = '';
    game.messageT = 0;
    game.particles = [];
    game.path = [];
    game.queue = [];
    game.target = null;
    game.hintPath = [];
    game.hintT = 0;
    game.stars = 0;
    game.exitSteps = exitDistance(game.level, start);
    game.padCooldown = null;
  }

  function reveal() {
    if (!game.level || game.state !== 'play') return;
    const { cols, rows } = game.level;
    const cx = game.player.x;
    const cy = game.player.y;
    const r = PLAYER.reveal;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (x >= 0 && x < cols && y >= 0 && y < rows) {
          const dx = x - cx;
          const dy = y - cy;
          if (dx * dx + dy * dy <= r * r + 0.5) {
            const idx = cellIndex(cols, x, y);
            if (!game.explored.has(idx)) {
              game.explored.add(idx);
              game.score += SCORING.explore;
            }
          }
        }
      }
    }
  }

  function burst(x, y, colors, n = 20) {
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0.8 + Math.random() * 0.8,
        maxLife: 1.6,
        size: 0.05 + Math.random() * 0.05
      });
    }
  }

  function completeLevel() {
    game.state = 'complete';
    const parTime = game.level.parTime;
    const parMoves = game.level.parMoves;
    const bonus = SCORING.complete + (game.time <= parTime ? SCORING.parBonus : 0) + game.gemsGot * 50;
    game.score += bonus;
    game.totalScore = game.score;
    game.stars = 1 + (game.time <= parTime ? 1 : 0) + (game.moves <= parMoves ? 1 : 0);
    game.best = Math.max(game.best, game.score);
    try {
      localStorage.setItem(BEST_KEY, game.best.toString());
    } catch (e) {
      // ignore
    }
    audio.win();
    burst(game.level.exit.x + 0.5, game.level.exit.y + 0.5, ['#ff4fa3', '#35b6ff', '#ffb703', '#58cc02', '#7b5cff'], 80);
    game.message = '';
  }

  // Check shot mode
  const urlParams = new URLSearchParams(window.location.search);
  const shotParam = urlParams.get('shot');
  const input = createInput(canvas);
  const audio = createAudio();

  if (shotParam) {
    stageShot(shotParam, game);
    drawScene(ctx, game);
    window.__shotReady = true;
    globalThis.__shotReady = true;
    return;
  }

  // Initial load title
  loadLevel(0);
  game.state = 'title';

  let lastTime = performance.now();
  let accumulator = 0;

  function loop(now) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += dt;

    let steps = 0;
    while (accumulator >= STEP && steps < 5) {
      update(STEP);
      accumulator -= STEP;
      steps++;
    }

    drawScene(ctx, game);

    if (statusEl) {
      statusEl.textContent = game.state + ' level ' + (game.levelIndex + 1) + ' score ' + game.score;
    }

    requestAnimationFrame(loop);
  }

  function update(dt) {
    game.animT += dt;
    if (game.messageT > 0) game.messageT = Math.max(0, game.messageT - dt);
    if (game.hintT > 0) game.hintT = Math.max(0, game.hintT - dt);
    if (game.player.invuln > 0) game.player.invuln = Math.max(0, game.player.invuln - dt);

    // Particles update
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 3 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        game.particles.splice(i, 1);
      }
    }

    // Hazards update
    if (game.state === 'play' && game.level && game.level.hazards) {
      for (const h of game.level.hazards) {
        h.t += h.speed * dt * h.dir;
        if (h.t >= 1) {
          h.t = 1;
          h.seg++;
          if (h.seg >= h.path.length - 1) {
            h.seg = h.path.length - 2;
            h.dir = -1;
          } else {
            h.dir = 1;
          }
        } else if (h.t <= 0) {
          h.t = 0;
          h.seg--;
          if (h.seg < 0) {
            h.seg = 0;
            h.dir = 1;
          } else {
            h.dir = -1;
          }
        }
        const p1 = h.path[h.seg];
        const p2 = h.path[Math.min(h.path.length - 1, h.seg + 1)];
        h.px = p1.x + (p2.x - p1.x) * h.t + 0.5;
        h.py = p1.y + (p2.y - p1.y) * h.t + 0.5;

        // Collision with player
        if (game.state === 'play' && Math.hypot(game.player.px - h.px, game.player.py - h.py) < 0.45) {
          if (game.player.invuln <= 0) {
            game.hearts--;
            audio.hazard();
            burst(game.player.px, game.player.py, ['#5b3df0', '#ff5d73'], 25);
            if (game.hearts <= 0) {
              game.message = 'OUT OF HEARTS — try again';
              game.messageT = 3;
              game.score = Math.max(0, game.score - 500);
              loadLevel(game.levelIndex);
              game.state = 'play';
            } else {
              game.message = 'BEETLE BUMP! -1 heart';
              game.messageT = 2;
              game.player.invuln = 2;
              game.queue = [];
              game.path = [];
              // Knock back to start cell
              const st = game.level.start;
              game.player.x = st.x;
              game.player.y = st.y;
              game.player.px = st.x + 0.5;
              game.player.py = st.y + 0.5;
              game.trail.push({ x: st.x, y: st.y });
            }
          }
        }
      }
    }

    // Input handling / state machine
    if (game.state === 'title') {
      audio.start(); // safe initialization
      if (input.consume('start') || input.consumeClick()) {
        audio.start();
        game.score = 0;
        game.totalScore = 0;
        loadLevel(0);
        game.state = 'play';
      }
      return;
    }

    if (game.state === 'complete') {
      if (input.consume('start') || input.consume('next') || input.consumeClick()) {
        const nextIdx = (game.levelIndex + 1) % LEVEL_COUNT;
        loadLevel(nextIdx);
        game.state = 'play';
      }
      return;
    }

    if (game.state === 'paused') {
      if (input.consume('pause')) {
        game.state = 'play';
      }
      return;
    }

    // Play state actions
    if (input.consume('pause')) {
      game.state = 'paused';
      return;
    }
    if (input.consume('restart')) {
      audio.click();
      loadLevel(game.levelIndex);
      return;
    }
    if (input.consume('next')) {
      audio.click();
      const nextIdx = (game.levelIndex + 1) % LEVEL_COUNT;
      loadLevel(nextIdx);
      return;
    }
    if (input.consume('mode')) {
      audio.click();
      const currentModeId = game.level.mode.id;
      const curIdx = MODES.findIndex(m => m.id === currentModeId);
      const nextMode = MODES[(curIdx + 1) % MODES.length];
      loadLevel(game.levelIndex, nextMode.id);
      game.message = 'MODE: ' + nextMode.name;
      game.messageT = 2.5;
      return;
    }
    if (input.consume('hint')) {
      const cost = SCORING.hintCost;
      audio.hint();
      game.hintPath = findPath(game.level, { x: game.player.x, y: game.player.y }, game.level.exit, game.keysHeld);
      game.hintT = 4;
      game.score = Math.max(0, game.score - cost);
      game.message = 'HINT REVEALED (-' + cost + ' pts)';
      game.messageT = 2;
      return;
    }

    // Click handling
    if (input.consumeClick()) {
      const mouse = input.mouse;
      // Check buttons
      let clickedButton = false;
      for (const btn of BUTTONS) {
        if (mouse.x >= btn.x && mouse.x <= btn.x + btn.w && mouse.y >= btn.y && mouse.y <= btn.y + btn.h) {
          clickedButton = true;
          audio.click();
          if (btn.id === 'hint') {
            game.hintPath = findPath(game.level, { x: game.player.x, y: game.player.y }, game.level.exit, game.keysHeld);
            game.hintT = 4;
            game.score = Math.max(0, game.score - SCORING.hintCost);
            game.message = 'HINT REVEALED';
            game.messageT = 2;
          } else if (btn.id === 'restart') {
            loadLevel(game.levelIndex);
          } else if (btn.id === 'next') {
            const nextIdx = (game.levelIndex + 1) % LEVEL_COUNT;
            loadLevel(nextIdx);
          }
          break;
        }
      }

      if (!clickedButton) {
        // Check maze panel click
        const mx = mouse.x;
        const my = mouse.y;
        if (mx >= LAYOUT.mazeX && mx <= LAYOUT.mazeX + LAYOUT.mazeW && my >= LAYOUT.mazeY && my <= LAYOUT.mazeY + LAYOUT.mazeH) {
          const cols = game.level.cols;
          const rows = game.level.rows;
          const cellW = LAYOUT.mazeW / cols;
          const cellH = LAYOUT.mazeH / rows;
          const cellSz = Math.min(cellW, cellH);
          const gridW = cellSz * cols;
          const gridH = cellSz * rows;
          const offsetX = LAYOUT.mazeX + (LAYOUT.mazeW - gridW) / 2;
          const offsetY = LAYOUT.mazeY + (LAYOUT.mazeH - gridH) / 2;

          if (mx >= offsetX && mx <= offsetX + gridW && my >= offsetY && my <= offsetY + gridH) {
            const targetX = Math.floor((mx - offsetX) / cellSz);
            const targetY = Math.floor((my - offsetY) / cellSz);
            if (targetX >= 0 && targetX < cols && targetY >= 0 && targetY < rows) {
              const pCell = { x: game.player.x, y: game.player.y };
              const found = findPath(game.level, pCell, { x: targetX, y: targetY }, game.keysHeld);
              if (found.length > 1) {
                audio.click();
                game.path = found;
                game.queue = found.slice(1);
              }
            }
          }
        }
      }
    }

    game.time += dt;

    // Player movement execution
    const player = game.player;
    const speed = PLAYER.speed;

    if (!game.target) {
      let nextCell = null;
      if (game.queue.length > 0) {
        nextCell = game.queue.shift();
      } else {
        const d = input.dir();
        if (d.dx !== 0 || d.dy !== 0) {
          // Manual direction input clears queue/path
          game.queue = [];
          game.path = [];
          nextCell = { x: player.x + d.dx, y: player.y + d.dy };
        }
      }

      if (nextCell) {
        const cols = game.level.cols;
        const rows = game.level.rows;
        if (nextCell.x >= 0 && nextCell.x < cols && nextCell.y >= 0 && nextCell.y < rows) {
          const dx = nextCell.x - player.x;
          const dy = nextCell.y - player.y;
          let dDir = -1;
          if (dx === 0 && dy === -1) dDir = 0;
          else if (dx === 1 && dy === 0) dDir = 1;
          else if (dx === 0 && dy === 1) dDir = 2;
          else if (dx === -1 && dy === 0) dDir = 3;

          if (dDir !== -1) {
            const wallBlocked = hasWall(game.level.maze, player.x, player.y, dDir);
            const door = doorAt(game.level, nextCell.x, nextCell.y);

            if (!wallBlocked) {
              if (door && !door.open) {
                if (game.keysHeld > 0) {
                  game.keysHeld--;
                  door.open = true;
                  game.score += SCORING.door;
                  audio.door();
                  burst(nextCell.x + 0.5, nextCell.y + 0.5, ['#ffb703', '#35b6ff'], 25);
                  game.message = 'DOOR UNLOCKED!';
                  game.messageT = 2;
                  game.target = nextCell;
                } else {
                  audio.bump();
                  game.message = 'LOCKED — find a key';
                  game.messageT = 2;
                  game.queue = [];
                  game.path = [];
                }
              } else {
                game.target = nextCell;
              }
            } else {
              audio.bump();
              game.queue = [];
              game.path = [];
            }
          }
        }
      }
    }

    if (game.target) {
      const targetPx = game.target.x + 0.5;
      const targetPy = game.target.y + 0.5;
      const dx = targetPx - player.px;
      const dy = targetPy - player.py;
      const dist = Math.hypot(dx, dy);
      const stepDist = speed * dt;

      if (dx > 0.01) player.face = 'right';
      else if (dx < -0.01) player.face = 'left';
      else if (dy > 0.01) player.face = 'down';
      else if (dy < -0.01) player.face = 'up';

      if (dist <= stepDist) {
        player.px = targetPx;
        player.py = targetPy;
        player.x = game.target.x;
        player.y = game.target.y;
        game.target = null;
        game.moves++;
        audio.step();
        game.trail.push({ x: player.x, y: player.y });
        if (game.trail.length > 400) game.trail.shift();

        reveal();
        game.path = game.queue.slice();
        onEnterCell();
      } else {
        player.px += (dx / dist) * stepDist;
        player.py += (dy / dist) * stepDist;
      }
    }

    // Pad cooldown management
    if (game.padCooldown) {
      const p = padAt(game.level, player.x, player.y);
      if (!p || (p.x !== game.padCooldown.x || p.y !== game.padCooldown.y)) {
        game.padCooldown = null;
      }
    }

    if (game.level && game.level.exit) {
      game.exitSteps = exitDistance(game.level, { x: player.x, y: player.y });
    }
  }

  function onEnterCell() {
    const player = game.player;
    const x = player.x;
    const y = player.y;

    // Gem check
    const g = gemAt(game.level, x, y);
    if (g) {
      g.taken = true;
      game.gemsGot++;
      game.score += SCORING.gem;
      audio.gem();
      burst(x + 0.5, y + 0.5, [g.color, '#ffb703'], 18);
      game.message = '+250 GEM';
      game.messageT = 1.2;
    }

    // Key check
    const k = keyAt(game.level, x, y);
    if (k) {
      k.taken = true;
      game.keysHeld++;
      game.score += SCORING.key;
      audio.key();
      burst(x + 0.5, y + 0.5, [k.color, '#ffffff'], 22);
      game.message = 'KEY FOUND!';
      game.messageT = 2;
    }

    // Pad check
    const pad = padAt(game.level, x, y);
    if (pad && (!game.padCooldown || game.padCooldown.x !== pad.x || game.padCooldown.y !== pad.y)) {
      const otherPad = game.level.pads.find(p => p.id !== pad.id);
      if (otherPad) {
        audio.pad();
        burst(pad.x + 0.5, pad.y + 0.5, ['#7b5cff', '#00b4a2'], 20);
        player.x = otherPad.x;
        player.y = otherPad.y;
        player.px = otherPad.x + 0.5;
        player.py = otherPad.y + 0.5;
        burst(otherPad.x + 0.5, otherPad.y + 0.5, ['#7b5cff', '#00b4a2'], 20);
        game.message = 'FLOWER PAD!';
        game.messageT = 1.5;
        player.invuln = 0.5;
        game.queue = [];
        game.path = [];
        game.padCooldown = { x: otherPad.x, y: otherPad.y };
        reveal();
      }
    }

    // Exit check
    if (x === game.level.exit.x && y === game.level.exit.y) {
      completeLevel();
    }
  }

  requestAnimationFrame(loop);
});
