// JEWELGARDEN — Canvas Rendering Engine (1280x720)
import { VIEW, LAYOUT, BUTTONS, LEVEL_COUNT, THEMES, MODES, PALETTE, FONT } from './config.js';
import { DIRS, cellIndex } from './maze.js';

export function formatTime(seconds) {
  if (isNaN(seconds) || seconds < 0) seconds = 0;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  const secStr = secs < 10 && mins > 0 ? '0' + secs : '' + secs;
  return `${mins}:${secStr}.${tenths}`;
}

// Helper: rounded rectangle path
function roundRect(ctx, x, y, w, h, r) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Deterministic pseudo-random number generator for visual consistency without Math.random
function pseudoRandom(seed) {
  const x = Math.sin(seed * 997.3) * 10000;
  return x - Math.floor(x);
}

export function drawScene(ctx, game) {
  ctx.save();
  
  // Guard: if game.level missing, draw background + title only
  if (!game || !game.level) {
    drawBackground(ctx);
    drawTitleFallback(ctx);
    ctx.restore();
    return;
  }

  // 1. Background
  drawBackground(ctx);

  // 2. Top HUD bar (y 0..74)
  drawHUD(ctx, game);

  // 3. Maze panel & 4. Walls & 5. Entities & Decor & Paths
  drawMazePanel(ctx, game);

  // 6. Right panel
  drawRightPanel(ctx, game);

  // 7. Message banner
  if (game.message && game.messageT > 0) {
    drawMessageBanner(ctx, game);
  }

  // 8. State overlays ('title', 'complete', 'paused')
  if (game.state === 'title' || game.state === 'complete' || game.state === 'paused') {
    drawStateOverlay(ctx, game);
  }

  ctx.restore();
}

function drawBackground(ctx) {
  // Vertical cream-to-pink gradient
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.bg);
  grad.addColorStop(1, PALETTE.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Scattered soft confetti dots/stars (deterministic pseudo-random)
  ctx.save();
  const colors = [PALETTE.gold, PALETTE.coral, PALETTE.teal, PALETTE.violet, PALETTE.pink, PALETTE.sky];
  for (let i = 0; i < 70; i++) {
    const px = pseudoRandom(i * 13.1) * VIEW.width;
    const py = pseudoRandom(i * 27.7) * VIEW.height;
    const size = 2 + pseudoRandom(i * 41.3) * 4;
    const colIdx = Math.floor(pseudoRandom(i * 59.9) * colors.length);
    ctx.fillStyle = colors[colIdx];
    ctx.globalAlpha = 0.35 + pseudoRandom(i * 83.2) * 0.3;

    if (i % 3 === 0) {
      // Small star / sparkle
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();
    } else if (i % 3 === 1) {
      // Tiny diamond / square
      ctx.fillRect(px - size/2, py - size/2, size, size);
    } else {
      // Soft dot
      ctx.beginPath();
      ctx.arc(px, py, size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawTitleFallback(ctx) {
  ctx.save();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 48px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('JEWELGARDEN', VIEW.width / 2, VIEW.height / 2 - 30);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Loading / Preparing Labyrinth...', VIEW.width / 2, VIEW.height / 2 + 25);
  ctx.restore();
}

function drawHUD(ctx, game) {
  ctx.save();
  
  // HUD wrapper white rounded bar with soft shadow
  ctx.shadowColor = 'rgba(38, 50, 77, 0.12)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 24, 12, VIEW.width - 48, 62, 16);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Left: Rainbow gem logo + 'JEWELGARDEN' + small 'THE PRISM LABYRINTH'
  ctx.save();
  // Drawn diamond logo
  const logoX = 52;
  const logoY = 43;
  ctx.beginPath();
  ctx.moveTo(logoX, logoY - 14);
  ctx.lineTo(logoX + 11, logoY);
  ctx.lineTo(logoX, logoY + 14);
  ctx.lineTo(logoX - 11, logoY);
  ctx.closePath();
  const logoGrad = ctx.createLinearGradient(logoX - 11, logoY - 14, logoX + 11, logoY + 14);
  logoGrad.addColorStop(0, PALETTE.coral);
  logoGrad.addColorStop(0.5, PALETTE.gold);
  logoGrad.addColorStop(1, PALETTE.teal);
  ctx.fillStyle = logoGrad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Text title
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 24px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('JEWELGARDEN', 76, logoY - 5);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText('THE PRISM LABYRINTH', 76, logoY + 13);
  ctx.restore();

  // Centre stat chips (rounded, coloured)
  const levelText = `LEVEL ${game.levelIndex + 1}/${LEVEL_COUNT}`;
  const themeObj = (game.level && typeof game.level.theme === 'object' && game.level.theme !== null) 
    ? game.level.theme 
    : (THEMES.find(t => t.name === game.level.theme) || THEMES[0]);
  const themeName = themeObj.name || 'Garden';
  const modeObj = (game.level && typeof game.level.mode === 'object' && game.level.mode !== null)
    ? game.level.mode
    : (MODES.find(m => m.id === game.level.mode) || MODES[0]);
  const modeName = modeObj.name || 'Sprint';

  drawStatChip(ctx, 330, 24, 110, 38, PALETTE.bg2, PALETTE.ink, levelText, `bold 13px ${FONT}`);
  drawStatChip(ctx, 452, 24, 150, 38, '#e0f7fa', '#00796b', themeName, `bold 13px ${FONT}`);
  drawStatChip(ctx, 614, 24, 130, 38, '#f3e5f5', '#6a1b9a', modeName, `bold 13px ${FONT}`);

  // Right stat chips with big numbers: TIME, MOVES, SCORE
  const timeStr = formatTime(game.time);
  const parTimeStr = game.level.parTime ? `par ${formatTime(game.level.parTime)}` : 'par 1:24';
  const movesStr = `${game.moves}`;
  const parMovesStr = game.level.parMoves ? `par ${game.level.parMoves}` : 'par 182';
  const scoreStr = `${game.score}`;

  drawBigStatChip(ctx, 756, 20, 135, 46, 'TIME', timeStr, parTimeStr, PALETTE.teal);
  drawBigStatChip(ctx, 903, 20, 125, 46, 'MOVES', movesStr, parMovesStr, PALETTE.gold);
  drawBigStatChip(ctx, 1040, 20, 120, 46, 'SCORE', scoreStr, 'pts', PALETTE.violet);

  ctx.restore();
}

function drawStatChip(ctx, x, y, w, h, bgCol, textCol, text, font) {
  ctx.save();
  ctx.fillStyle = bgCol;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = textCol;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2);
  ctx.restore();
}

function drawBigStatChip(ctx, x, y, w, h, label, mainVal, subVal, accentCol) {
  ctx.save();
  ctx.fillStyle = '#faf7f2';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#f0e6d8';
  ctx.stroke();

  // Accent vertical pill on left
  ctx.fillStyle = accentCol;
  roundRect(ctx, x + 4, y + 6, 4, h - 12, 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 9px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(label, x + 14, y + 6);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textBaseline = 'bottom';
  ctx.fillText(mainVal, x + 14, y + h - 5);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `9px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(subVal, x + w - 8, y + h - 6);

  ctx.restore();
}

function drawMazePanel(ctx, game) {
  const { mazeX, mazeY, mazeW, mazeH } = LAYOUT;
  ctx.save();

  // White rounded panel with shadow
  ctx.shadowColor = 'rgba(38, 50, 77, 0.1)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, mazeX, mazeY, mazeW, mazeH, 16);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Inner clip for maze content
  ctx.save();
  roundRect(ctx, mazeX, mazeY, mazeW, mazeH, 16);
  ctx.clip();

  const cols = game.level.cols;
  const rows = game.level.rows;
  const cellSize = Math.min((mazeW - 32) / cols, (mazeH - 32) / rows);
  const totalGridW = cols * cellSize;
  const totalGridH = rows * cellSize;
  const offsetX = mazeX + (mazeW - totalGridW) / 2;
  const offsetY = mazeY + (mazeH - totalGridH) / 2;

  const theme = (game.level && typeof game.level.theme === 'object' && game.level.theme !== null)
    ? game.level.theme
    : (THEMES.find(t => t.name === game.level.theme) || THEMES[0]);

  // 3. Floor & Explored Cells
  const explored = game.explored || new Set();
  const trail = game.trail || [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = cellIndex(cols, x, y);
      const isExplored = explored.has(idx);
      const cx = offsetX + x * cellSize;
      const cy = offsetY + y * cellSize;

      // Checkerboard floor
      const isAlt = (x + y) % 2 === 1;
      if (isExplored) {
        ctx.fillStyle = isAlt ? theme.floorB : theme.floorA;
      } else {
        ctx.fillStyle = isAlt ? theme.floorDim : '#f3ede0';
      }
      ctx.fillRect(cx, cy, cellSize, cellSize);

      // Decor (flowers, crystals, mushrooms, grass tufts) on explored or faint on unexplored
      if (isExplored || (idx % 5 === 0)) {
        ctx.save();
        ctx.globalAlpha = isExplored ? 0.85 : 0.25;
        drawCellDecor(ctx, cx, cy, cellSize, idx, theme);
        ctx.restore();
      }
    }
  }

  // Explored trail soft dots
  if (trail.length > 0) {
    ctx.save();
    ctx.fillStyle = theme.path || PALETTE.teal;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      if (p.x >= 0 && p.x < cols && p.y >= 0 && p.y < rows) {
        const px = offsetX + (p.x + 0.5) * cellSize;
        const py = offsetY + (p.y + 0.5) * cellSize;
        ctx.beginPath();
        ctx.arc(px, py, cellSize * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Hint path (if hintT > 0)
  if (game.hintT > 0 && game.hintPath && game.hintPath.length > 0) {
    ctx.save();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = Math.max(3, cellSize * 0.15);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 0; i < game.hintPath.length; i++) {
      const p = game.hintPath[i];
      const px = offsetX + (p.x + 0.5) * cellSize;
      const py = offsetY + (p.y + 0.5) * cellSize;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Click path dots
  if (game.path && game.path.length > 0) {
    ctx.save();
    ctx.fillStyle = PALETTE.teal;
    for (let i = 0; i < game.path.length; i++) {
      const p = game.path[i];
      const px = offsetX + (p.x + 0.5) * cellSize;
      const py = offsetY + (p.y + 0.5) * cellSize;
      ctx.beginPath();
      ctx.arc(px, py, cellSize * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Walls
  drawMazeWalls(ctx, game, offsetX, offsetY, cellSize, theme);

  // 5. Entities (Start, Exit, Gems, Keys, Doors, Pads, Hazards, Player, Particles)
  drawMazeEntities(ctx, game, offsetX, offsetY, cellSize, theme);

  ctx.restore(); // restore clip
  ctx.restore();
}

function drawCellDecor(ctx, cx, cy, size, idx, theme) {
  const decorType = idx % 4;
  const dx = cx + size * 0.5;
  const dy = cy + size * 0.5;
  const seed = idx * 37.1;

  if (decorType === 0) {
    // Flower (5 petals + centre)
    const petalCol = theme.accent || PALETTE.pink;
    ctx.fillStyle = petalCol;
    for (let p = 0; p < 5; p++) {
      const angle = (p * Math.PI * 2) / 5 + seed;
      const px = dx + Math.cos(angle) * (size * 0.18);
      const py = dy + Math.sin(angle) * (size * 0.18);
      ctx.beginPath();
      ctx.arc(px, py, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(dx, dy, size * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (decorType === 1) {
    // Crystal (faceted triangle)
    ctx.fillStyle = theme.gem || PALETTE.teal;
    ctx.beginPath();
    ctx.moveTo(dx, dy - size * 0.25);
    ctx.lineTo(dx + size * 0.18, dy + size * 0.15);
    ctx.lineTo(dx - size * 0.18, dy + size * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha *= 0.6;
    ctx.beginPath();
    ctx.moveTo(dx, dy - size * 0.25);
    ctx.lineTo(dx + size * 0.08, dy);
    ctx.lineTo(dx, dy + size * 0.15);
    ctx.closePath();
    ctx.fill();
  } else if (decorType === 2) {
    // Mushroom
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dx - size * 0.06, dy, size * 0.12, size * 0.2);
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.arc(dx, dy, size * 0.18, Math.PI, 0, false);
    ctx.fill();
  } else {
    // Grass tufts
    ctx.strokeStyle = theme.plant || PALETTE.lime;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dx - size * 0.15, dy + size * 0.2);
    ctx.lineTo(dx - size * 0.2, dy - size * 0.1);
    ctx.moveTo(dx, dy + size * 0.2);
    ctx.lineTo(dx, dy - size * 0.18);
    ctx.moveTo(dx + size * 0.15, dy + size * 0.2);
    ctx.lineTo(dx + size * 0.2, dy - size * 0.08);
    ctx.stroke();
  }
}

function drawMazeWalls(ctx, game, offsetX, offsetY, cellSize, theme) {
  const { cols, rows, maze } = game.level;
  const wallCol = theme.wall || PALETTE.ink;
  const topCol = theme.wallTop || '#ffffff';
  const edgeCol = theme.wallEdge || '#000000';
  const thick = cellSize * 0.34;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Draw N and W wall of each cell, plus far S and E borders
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const cell = maze.cells[cellIndex(cols, x, y)];
      const cx = offsetX + x * cellSize;
      const cy = offsetY + y * cellSize;

      // North wall (wall[0])
      if (cell.walls[0]) {
        drawWallSegment(ctx, cx, cy, cx + cellSize, cy, thick, wallCol, topCol, edgeCol);
        drawWallDecor(ctx, cx + cellSize * 0.5, cy, x * 7 + y * 13);
      }
      // West wall (wall[3])
      if (cell.walls[3]) {
        drawWallSegment(ctx, cx, cy, cx, cy + cellSize, thick, wallCol, topCol, edgeCol);
        drawWallDecor(ctx, cx, cy + cellSize * 0.5, x * 11 + y * 17);
      }
      // Far South border (if y === rows - 1 and cell.walls[2])
      if (y === rows - 1 && cell.walls[2]) {
        drawWallSegment(ctx, cx, cy + cellSize, cx + cellSize, cy + cellSize, thick, wallCol, topCol, edgeCol);
      }
      // Far East border (if x === cols - 1 and cell.walls[1])
      if (x === cols - 1 && cell.walls[1]) {
        drawWallSegment(ctx, cx + cellSize, cy, cx + cellSize, cy + cellSize, thick, wallCol, topCol, edgeCol);
      }
    }
  }

  ctx.restore();
}

function drawWallSegment(ctx, x1, y1, x2, y2, thick, wallCol, topCol, edgeCol) {
  ctx.save();
  ctx.lineWidth = thick;
  ctx.strokeStyle = wallCol;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Highlight line on top / center
  ctx.lineWidth = thick * 0.35;
  ctx.strokeStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.restore();
}

function drawWallDecor(ctx, x, y, seed) {
  if (pseudoRandom(seed) > 0.4) return; // only some segments get leaf dots/sparkles
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x, y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMazeEntities(ctx, game, offsetX, offsetY, cellSize, theme) {
  const level = game.level;
  const animT = game.animT || 0;

  // 1. Start banner/flag
  if (level.start) {
    const sx = offsetX + (level.start.x + 0.5) * cellSize;
    const sy = offsetY + (level.start.y + 0.5) * cellSize;
    ctx.save();
    ctx.fillStyle = PALETTE.lime;
    ctx.fillRect(sx - 2, sy - cellSize * 0.3, 4, cellSize * 0.6);
    ctx.fillStyle = PALETTE.teal;
    roundRect(ctx, sx - 16, sy - cellSize * 0.35, 32, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('START', sx, sy - cellSize * 0.27);
    ctx.restore();
  }

  // 2. Exit portal: Rainbow portal (concentric rainbow rings, glowing centre, flag on top, bold 'EXIT' label pill placed to the LEFT of the portal so it is never clipped)
  if (level.exit) {
    const ex = offsetX + (level.exit.x + 0.5) * cellSize;
    const ey = offsetY + (level.exit.y + 0.5) * cellSize;
    ctx.save();

    const portalR = cellSize * 0.48;
    const rainbowColors = [PALETTE.coral, PALETTE.gold, PALETTE.lime, PALETTE.teal, PALETTE.sky, PALETTE.violet, PALETTE.pink];
    
    // Concentric rings
    for (let i = 0; i < rainbowColors.length; i++) {
      const r = portalR * (1 - i * 0.12);
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fillStyle = rainbowColors[(i + Math.floor(animT * 4)) % rainbowColors.length];
      ctx.fill();
    }

    // Glowing centre
    ctx.beginPath();
    ctx.arc(ex, ey, portalR * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 15;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Label pill to the LEFT of the portal
    ctx.fillStyle = PALETTE.ink;
    roundRect(ctx, ex - portalR - 56, ey - 10, 48, 20, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', ex - portalR - 32, ey);

    ctx.restore();
  }

  // 3. Gems: faceted diamonds with dark outline and white sparkle, gentle bob by animT
  if (level.gems) {
    for (let i = 0; i < level.gems.length; i++) {
      const g = level.gems[i];
      if (g.taken) continue; // already collected
      const gx = offsetX + (g.x + 0.5) * cellSize;
      const bob = Math.sin(animT * 5 + i) * 3;
      const gy = offsetY + (g.y + 0.5) * cellSize + bob;

      ctx.save();
      const gemCol = g.color || theme.gem || PALETTE.teal;
      const gSize = cellSize * 0.25;
      ctx.beginPath();
      ctx.moveTo(gx, gy - gSize);
      ctx.lineTo(gx + gSize * 0.85, gy);
      ctx.lineTo(gx, gy + gSize);
      ctx.lineTo(gx - gSize * 0.85, gy);
      ctx.closePath();
      ctx.fillStyle = gemCol;
      ctx.shadowColor = gemCol;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = PALETTE.ink;
      ctx.stroke();

      // White sparkle facet
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(gx, gy - gSize);
      ctx.lineTo(gx + gSize * 0.4, gy);
      ctx.lineTo(gx, gy + gSize * 0.3);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  // 4. Keys: gold/coloured key (ring + shaft + teeth)
  if (level.keys) {
    const keysHeld = game.keysHeld || 0;
    // Assuming uncollected keys are stored or level.keys has items
    for (let i = 0; i < level.keys.length; i++) {
      const k = level.keys[i];
      if (k.collected) continue;
      const kx = offsetX + (k.x + 0.5) * cellSize;
      const ky = offsetY + (k.y + 0.5) * cellSize;

      ctx.save();
      ctx.strokeStyle = PALETTE.gold;
      ctx.fillStyle = PALETTE.gold;
      ctx.lineWidth = 3;

      // Ring
      ctx.beginPath();
      ctx.arc(kx - 4, ky, 6, 0, Math.PI * 2);
      ctx.stroke();

      // Shaft
      ctx.beginPath();
      ctx.moveTo(kx + 2, ky);
      ctx.lineTo(kx + 14, ky);
      ctx.stroke();

      // Teeth
      ctx.beginPath();
      ctx.moveTo(kx + 10, ky);
      ctx.lineTo(kx + 10, ky + 5);
      ctx.moveTo(kx + 14, ky);
      ctx.lineTo(kx + 14, ky + 4);
      ctx.stroke();

      ctx.restore();
    }
  }

  // 5. Doors: filled arched gate in the door colour with bars and lock, filling most of the cell
  if (level.doors) {
    for (let i = 0; i < level.doors.length; i++) {
      const d = level.doors[i];
      const dx = offsetX + d.x * cellSize;
      const dy = offsetY + d.y * cellSize;

      ctx.save();
      if (d.open) {
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = d.color || PALETTE.violet;
        roundRect(ctx, dx + 2, dy + 2, cellSize - 4, cellSize - 4, 8);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 16px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('v', dx + cellSize / 2, dy + cellSize / 2);
      } else {
        const doorCol = d.color || PALETTE.violet;
        ctx.fillStyle = doorCol;
        roundRect(ctx, dx + 2, dy + 2, cellSize - 4, cellSize - 4, 8);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        // Vertical bars
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        const barSpacing = (cellSize - 4) / 4;
        for (let b = 1; b < 4; b++) {
          const bx = dx + 2 + b * barSpacing;
          ctx.beginPath();
          ctx.moveTo(bx, dy + 6);
          ctx.lineTo(bx, dy + cellSize - 6);
          ctx.stroke();
        }

        // Lock icon
        ctx.beginPath();
        ctx.arc(dx + cellSize / 2, dy + cellSize / 2, cellSize * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.gold;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = PALETTE.ink;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 6. Pads: glowing flower rings (pink/teal pair)
  if (level.pads) {
    for (let i = 0; i < level.pads.length; i++) {
      const p = level.pads[i];
      const px = offsetX + (p.x + 0.5) * cellSize;
      const py = offsetY + (p.y + 0.5) * cellSize;

      ctx.save();
      ctx.strokeStyle = p.type === 'teleport' ? PALETTE.teal : PALETTE.pink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, cellSize * 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 7. Hazards: purple patrol beetles (body radius about 0.34 * cellSize, purple with white eyes and legs, clearly visible)
  if (game.hazards) {
    for (let i = 0; i < game.hazards.length; i++) {
      const h = game.hazards[i];
      const hx = offsetX + (h.x + (h.px !== undefined ? h.px : 0.5)) * cellSize;
      const hy = offsetY + (h.y + (h.py !== undefined ? h.py : 0.5)) * cellSize;

      ctx.save();
      ctx.fillStyle = PALETTE.beetle;
      ctx.strokeStyle = '#3a22a0';
      ctx.lineWidth = 2;

      const bRad = cellSize * 0.34;

      // Legs (6 lines, white/light)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      for (let l = 0; l < 3; l++) {
        const lx = hx - bRad * 0.6 + l * (bRad * 0.6);
        ctx.beginPath();
        ctx.moveTo(lx, hy - bRad * 0.7);
        ctx.lineTo(lx - 4, hy - bRad * 1.2);
        ctx.moveTo(lx, hy + bRad * 0.7);
        ctx.lineTo(lx - 4, hy + bRad * 1.2);
        ctx.stroke();
      }

      // Round purple body
      ctx.fillStyle = PALETTE.beetle;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, bRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shell line
      ctx.beginPath();
      ctx.moveTo(hx - bRad, hy);
      ctx.lineTo(hx + bRad, hy);
      ctx.stroke();

      // White eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx + bRad * 0.4, hy - bRad * 0.4, 3.5, 0, Math.PI * 2);
      ctx.arc(hx + bRad * 0.4, hy + bRad * 0.4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(hx + bRad * 0.4, hy - bRad * 0.4, 1.5, 0, Math.PI * 2);
      ctx.arc(hx + bRad * 0.4, hy + bRad * 0.4, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // 8. Player fox: draw LAST (on top of walls/entities), noticeably bigger (head radius about 0.46 * cellSize), with a white outline ring and soft shadow so it pops instantly in a screenshot
  if (game.player) {
    const pl = game.player;
    const invuln = pl.invuln || 0;
    if (invuln > 0 && Math.floor(animT * 20) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.4;
    }

    const pX = offsetX + (pl.x + (pl.px !== undefined ? pl.px : 0.5)) * cellSize;
    const pY = offsetY + (pl.y + (pl.py !== undefined ? pl.py : 0.5)) * cellSize;
    const pRadius = cellSize * 0.46;
    const bob = Math.sin(animT * 12) * 2;

    ctx.save();
    ctx.translate(pX, pY + bob);

    // Soft shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;

    // White outline ring background
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, pRadius * 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Tail with cream tip
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath();
    ctx.ellipse(-pRadius * 0.6, pRadius * 0.3, pRadius * 0.35, pRadius * 0.2, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.foxCream;
    ctx.beginPath();
    ctx.arc(-pRadius * 0.85, pRadius * 0.5, pRadius * 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath();
    ctx.arc(0, 4, pRadius * 0.7, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.arc(0, -4, pRadius * 0.75, 0, Math.PI * 2);
    ctx.fill();

    // Pointy ears with cream inners
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath();
    ctx.moveTo(-pRadius * 0.5, -pRadius * 0.8);
    ctx.lineTo(-pRadius * 0.8, -pRadius * 1.3);
    ctx.lineTo(-pRadius * 0.2, -pRadius * 1.0);
    ctx.closePath();
    ctx.moveTo(pRadius * 0.5, -pRadius * 0.8);
    ctx.lineTo(pRadius * 0.8, -pRadius * 1.3);
    ctx.lineTo(pRadius * 0.2, -pRadius * 1.0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.foxCream;
    ctx.beginPath();
    ctx.moveTo(-pRadius * 0.45, -pRadius * 0.85);
    ctx.lineTo(-pRadius * 0.68, -pRadius * 1.15);
    ctx.lineTo(-pRadius * 0.3, -pRadius * 0.95);
    ctx.closePath();
    ctx.moveTo(pRadius * 0.45, -pRadius * 0.85);
    ctx.lineTo(pRadius * 0.68, -pRadius * 1.15);
    ctx.lineTo(pRadius * 0.3, -pRadius * 0.95);
    ctx.closePath();
    ctx.fill();

    // Cream muzzle
    ctx.fillStyle = PALETTE.foxCream;
    ctx.beginPath();
    ctx.arc(0, 0, pRadius * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Black nose & eyes
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(0, -2, 4, 0, Math.PI * 2);
    ctx.arc(-9, -11, 3, 0, Math.PI * 2);
    ctx.arc(9, -11, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    if (invuln > 0) ctx.restore();
  }

  // 9. Particles as coloured circles/stars
  if (game.particles && game.particles.length > 0) {
    ctx.save();
    for (let i = 0; i < game.particles.length; i++) {
      const pt = game.particles[i];
      const px = offsetX + (pt.x + 0.5) * cellSize;
      const py = offsetY + (pt.y + 0.5) * cellSize;
      ctx.fillStyle = pt.color || PALETTE.gold;
      ctx.globalAlpha = Math.max(0, pt.life / 1.0);
      ctx.beginPath();
      ctx.arc(px, py, pt.size || 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawRightPanel(ctx, game) {
  const { panelX, panelY, panelW, panelH } = LAYOUT;
  ctx.save();

  // White rounded panel with shadow
  ctx.shadowColor = 'rgba(38, 50, 77, 0.1)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, panelX, panelY, panelW, panelH, 16);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const padX = panelX + 20;
  let currY = panelY + 20;

  // Title 'MAP — fills as you explore'
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('MAP — fills as you explore', padX, currY);
  currY += 22;

  // Minimap box (~360x170)
  const mapW = 360;
  const mapH = 170;
  ctx.fillStyle = '#faf5ee';
  roundRect(ctx, padX, currY, mapW, mapH, 10);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#f0e3d0';
  ctx.stroke();

  // Render minimap contents
  drawMinimap(ctx, padX + 8, currY + 8, mapW - 16, mapH - 16, game);

  currY += mapH + 10;

  // Explored percent big ('MAP 62% FILLED') with rainbow progress bar
  const cols = game.level.cols;
  const rows = game.level.rows;
  const totalCells = cols * rows;
  const exploredCount = game.explored ? game.explored.size : 0;
  const pct = Math.min(100, Math.round((exploredCount / totalCells) * 100));

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText(`MAP ${pct}% FILLED`, padX, currY);

  const exitSteps = game.exitSteps !== undefined ? game.exitSteps : (game.level.solution ? game.level.solution.length : 37);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText(`EXIT: ${exitSteps} steps away`, panelX + panelW - 20, currY + 2);
  currY += 18;

  // Rainbow progress bar
  const barW = panelW - 40;
  ctx.fillStyle = '#eee6dc';
  roundRect(ctx, padX, currY, barW, 8, 4);
  ctx.fill();

  if (pct > 0) {
    const fillW = Math.max(8, (barW * pct) / 100);
    const progGrad = ctx.createLinearGradient(padX, currY, padX + barW, currY);
    progGrad.addColorStop(0, PALETTE.coral);
    progGrad.addColorStop(0.5, PALETTE.gold);
    progGrad.addColorStop(1, PALETTE.teal);
    ctx.fillStyle = progGrad;
    roundRect(ctx, padX, currY, fillW, 8, 4);
    ctx.fill();
  }
  currY += 16;

  // Legend row with drawn icons + labels
  drawLegendRow(ctx, padX, currY, barW);
  currY += 28;

  // Fill empty middle: GARDENS label + 48-dot level progress grid (12 per row) & BEST line
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('GARDENS', padX, currY);

  const bestVal = game.best !== undefined ? game.best : 41230;
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText(`BEST ${bestVal}`, panelX + panelW - 20, currY);
  currY += 16;

  // 48-dot grid (12 cols per row, 4 rows)
  const gridRows = 4;
  const gridCols = 12;
  const dotSize = 8;
  const dotSpacingX = 26;
  const dotSpacingY = 16;
  const currentLvlIdx = game.levelIndex !== undefined ? game.levelIndex : 0;

  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const idx = r * gridCols + c;
      const dx = padX + 4 + c * dotSpacingX;
      const dy = currY + r * dotSpacingY;

      ctx.save();
      if (idx < currentLvlIdx) {
        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath();
        ctx.arc(dx, dy, dotSize / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (idx === currentLvlIdx) {
        ctx.fillStyle = PALETTE.panel;
        ctx.beginPath();
        ctx.arc(dx, dy, dotSize / 2 + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = PALETTE.teal;
        ctx.stroke();
        ctx.fillStyle = PALETTE.teal;
        ctx.beginPath();
        ctx.arc(dx, dy, dotSize / 2 - 1, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#e8dfd2';
        ctx.beginPath();
        ctx.arc(dx, dy, dotSize / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  currY += gridRows * dotSpacingY + 12;

  // Info cards: Garden, Engine, Mode
  const themeObj = (game.level && typeof game.level.theme === 'object' && game.level.theme !== null)
    ? game.level.theme
    : (THEMES.find(t => t.name === game.level.theme) || THEMES[0]);
  const themeName = themeObj.name || 'Emerald Garden';
  const engineName = game.level.algorithm || 'Prim';
  const modeObj = (game.level && typeof game.level.mode === 'object' && game.level.mode !== null)
    ? game.level.mode
    : (MODES.find(m => m.id === game.level.mode) || MODES[0]);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`GARDEN: ${themeName} • ENGINE: ${engineName}`, padX, currY);
  currY += 15;
  ctx.fillText(`MODE: ${modeObj.name} — ${modeObj.desc}`, padX, currY);
  currY += 18;

  // Scope strip, bold: '48 LEVELS • 8 GARDENS • 5 ENGINES • 5 MODES'
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillText('48 LEVELS • 8 GARDENS • 5 ENGINES • 5 MODES', padX, currY);
  currY += 18;

  // Gems/keys/hearts row
  drawStatusIconsRow(ctx, padX, currY, game);
  currY += 24;

  // Buttons from BUTTONS
  for (let i = 0; i < BUTTONS.length; i++) {
    const btn = BUTTONS[i];
    drawButton(ctx, btn);
  }
  currY += 40;

  // Controls footer small muted
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Arrows/WASD move • Click cell to walk • H hint • R restart', panelX + panelW / 2, currY);

  ctx.restore();
}

function drawMinimap(ctx, x, y, w, h, game) {
  ctx.save();
  const cols = game.level.cols;
  const rows = game.level.rows;
  const cellW = w / cols;
  const cellH = h / rows;
  const explored = game.explored || new Set();
  const theme = (game.level && typeof game.level.theme === 'object' && game.level.theme !== null)
    ? game.level.theme
    : (THEMES.find(t => t.name === game.level.theme) || THEMES[0]);

  // 1. Draw floor for all cells (explored vs unexplored)
  for (let ry = 0; ry < rows; ry++) {
    for (let rx = 0; rx < cols; rx++) {
      const idx = cellIndex(cols, rx, ry);
      const isExp = explored.has(idx);
      const cx = x + rx * cellW;
      const cy = y + ry * cellH;

      if (isExp) {
        ctx.fillStyle = theme.floorA;
        ctx.fillRect(cx, cy, cellW, cellH);
      } else {
        ctx.fillStyle = '#e8dfd2';
        ctx.fillRect(cx, cy, cellW, cellH);
      }
    }
  }

  // 2. For EXPLORED cells draw actual maze walls as solid theme.wall line segments (N and W walls of each explored cell)
  ctx.save();
  ctx.strokeStyle = theme.wall || PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  const mazeData = game.level.maze;

  for (let ry = 0; ry < rows; ry++) {
    for (let rx = 0; rx < cols; rx++) {
      const idx = cellIndex(cols, rx, ry);
      if (!explored.has(idx)) continue;
      if (!mazeData || !mazeData.cells) continue;
      const cell = mazeData.cells[idx];
      const cx = x + rx * cellW;
      const cy = y + ry * cellH;

      // North wall
      if (cell.walls[0]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + cellW, cy);
        ctx.stroke();
      }
      // West wall
      if (cell.walls[3]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy + cellH);
        ctx.stroke();
      }
      // South border if bottom-most explored and wall[2]
      if (ry === rows - 1 && cell.walls[2]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + cellH);
        ctx.lineTo(cx + cellW, cy + cellH);
        ctx.stroke();
      }
      // East border if right-most explored and wall[1]
      if (rx === cols - 1 && cell.walls[1]) {
        ctx.beginPath();
        ctx.moveTo(cx + cellW, cy);
        ctx.lineTo(cx + cellW, cy + cellH);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // Player dot with white ring
  if (game.player) {
    const px = x + (game.player.x + 0.5) * cellW;
    const py = y + (game.player.y + 0.5) * cellH;
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3.5, cellW * 0.9), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Exit: rainbow-ringed star/dot larger than now
  if (game.level.exit) {
    const ex = x + (game.level.exit.x + 0.5) * cellW;
    const ey = y + (game.level.exit.y + 0.5) * cellH;
    const rainbowColors = [PALETTE.coral, PALETTE.gold, PALETTE.lime, PALETTE.teal, PALETTE.violet];
    const rBase = Math.max(4, cellW * 1.1);

    for (let i = 0; i < rainbowColors.length; i++) {
      const r = rBase * (1 - i * 0.18);
      ctx.fillStyle = rainbowColors[i];
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, ey, rBase * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLegendRow(ctx, x, y, w) {
  ctx.save();
  const items = [
    { label: 'Gem', col: PALETTE.teal },
    { label: 'Key', col: PALETTE.gold },
    { label: 'Door', col: PALETTE.violet },
    { label: 'Beetle', col: PALETTE.beetle },
    { label: 'Portal', col: PALETTE.pink }
  ];

  const colW = w / items.length;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const ix = x + i * colW + 14;
    const iy = y + 8;

    ctx.fillStyle = item.col;
    ctx.beginPath();
    ctx.arc(ix, iy, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.muted;
    ctx.font = `10px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, ix + 8, iy);
  }
  ctx.restore();
}

function drawStatusIconsRow(ctx, x, y, game) {
  ctx.save();
  // Gems got / total
  const levelGems = game.level.gems ? game.level.gems.length : 0;
  const gemsGot = game.gemsGot || 0;

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`GEMS: ${gemsGot}/${levelGems}`, x, y);

  // Keys held
  const keysHeld = game.keysHeld || 0;
  ctx.fillText(`KEYS: ${keysHeld}`, x + 120, y);

  // Hearts
  const hearts = game.level.hearts !== undefined ? game.level.hearts : 3;
  ctx.fillText(`HEARTS: ${hearts}`, x + 230, y);

  ctx.restore();
}

function drawButton(ctx, btn) {
  ctx.save();
  ctx.shadowColor = 'rgba(38, 50, 77, 0.08)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#f3ede2';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.lineWidth = 1;
  ctx.strokeStyle = '#e2d3be';
  ctx.stroke();

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
  ctx.restore();
}

function drawMessageBanner(ctx, game) {
  ctx.save();
  const bannerW = 440;
  const bannerH = 44;
  const bx = (VIEW.width - bannerW) / 2;
  const by = LAYOUT.mazeY + 16;

  ctx.shadowColor = 'rgba(38, 50, 77, 0.2)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = PALETTE.ink;
  roundRect(ctx, bx, by, bannerW, bannerH, 22);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(game.message, bx + bannerW / 2, by + bannerH / 2);
  ctx.restore();
}

function drawStateOverlay(ctx, game) {
  ctx.save();
  // Translucent backdrop over the whole canvas without washing out the maze completely (or draw centred panel for complete/title)
  ctx.fillStyle = 'rgba(28, 36, 52, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const cx = VIEW.width / 2;
  const cy = VIEW.height / 2;

  if (game.state === 'title') {
    // Centred rounded white panel (about 520x340)
    const panelW = 520;
    const panelH = 340;
    const px = cx - panelW / 2;
    const py = cy - panelH / 2;

    ctx.shadowColor = 'rgba(38, 50, 77, 0.25)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#fffdf9';
    roundRect(ctx, px, py, panelW, panelH, 20);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f0e3d0';
    ctx.stroke();

    let innerY = py + 36;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 38px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JEWELGARDEN', cx, innerY);
    innerY += 32;

    ctx.fillStyle = PALETTE.coral;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('THE PRISM LABYRINTH', cx, innerY);
    innerY += 45;

    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('• Reach the rainbow EXIT to complete each garden', cx, innerY);
    innerY += 22;
    ctx.fillText('• Collect gems and keys, dodge patrol beetles', cx, innerY);
    innerY += 22;
    ctx.fillText('• Map fills as you explore; timed and counted runs', cx, innerY);
    innerY += 50;

    ctx.fillStyle = PALETTE.teal;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('Press ENTER or Click to Start', cx, innerY);

  } else if (game.state === 'complete') {
    // Centred rounded white panel (about 520x300)
    const panelW = 520;
    const panelH = 300;
    const px = cx - panelW / 2;
    const py = cy - panelH / 2;

    ctx.shadowColor = 'rgba(38, 50, 77, 0.25)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#fffdf9';
    roundRect(ctx, px, py, panelW, panelH, 20);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f0e3d0';
    ctx.stroke();

    let innerY = py + 36;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 32px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LEVEL COMPLETE!', cx, innerY);
    innerY += 45;

    // Three big star shapes filled gold per game.stars (pale outline for unearned)
    const earnedStars = game.stars !== undefined ? game.stars : 3;
    const starSpacing = 50;
    for (let s = 0; s < 3; s++) {
      const sx = cx + (s - 1) * starSpacing;
      const sy = innerY;
      ctx.save();
      ctx.translate(sx, sy);
      if (s < earnedStars) {
        ctx.fillStyle = PALETTE.gold;
        drawStarPath(ctx, 0, 0, 16, 8, 5);
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        drawStarPath(ctx, 0, 0, 16, 8, 5);
        ctx.stroke();
      }
      ctx.restore();
    }
    innerY += 48;

    // Time / moves / score / gems lines
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `15px ${FONT}`;
    const timeStr = formatTime(game.time);
    const movesVal = game.moves || 0;
    const scoreVal = game.score || 0;
    const gemsVal = game.gemsGot || 0;
    ctx.fillText(`Time: ${timeStr}   •   Moves: ${movesVal}   •   Score: ${scoreVal}   •   Gems: ${gemsVal}`, cx, innerY);
    innerY += 50;

    // 'Press ENTER for Next Garden'
    ctx.fillStyle = PALETTE.teal;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('Press ENTER for Next Garden', cx, innerY);

  } else if (game.state === 'paused') {
    ctx.fillStyle = PALETTE.ink;
    roundRect(ctx, cx - 180, cy - 35, 360, 70, 35);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — P to resume', cx, cy);
  }

  ctx.restore();
}

function drawStarPath(ctx, cx, cy, rOuter, rInner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
