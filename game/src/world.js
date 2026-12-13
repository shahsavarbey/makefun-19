/**
 * JEWELGARDEN - Procedural level building for bright saturated jewel-garden maze game.
 */

import { THEMES, MODES, ALGORITHMS } from './config.js';
import { createRandom, shuffle, pick } from './random.js';
import { DIRS, cellIndex, generateMaze, braid, deadEnds, solveMaze, distancesFrom } from './maze.js';

export function levelMeta(index) {
  const themeIndex = Math.floor(index / 6) % 8;
  const theme = THEMES[themeIndex];
  const mode = MODES[index % 5];
  const algorithm = ALGORITHMS[index % 5];

  let cols = 21 + 2 * Math.floor(index / 6);
  if (cols > 35) cols = 35;
  if ((index % 2) === 1) {
    cols += 2;
    if (cols > 35) cols = 35;
  }
  if (cols % 2 === 0) cols += 1;

  let rows = 15 + 2 * Math.floor(index / 8);
  if (rows > 25) rows = 25;
  if (rows % 2 === 0) rows += 1;

  const name = theme.name + ' ' + (index % 6 + 1);

  return {
    index,
    number: index + 1,
    themeIndex,
    theme,
    mode,
    algorithm,
    cols,
    rows,
    name
  };
}

export function buildLevel(index, modeOverrideId) {
  const meta = levelMeta(index);
  const seed = 20261212 + index * 7919;
  const rng = createRandom(seed);

  const mode = modeOverrideId ? (MODES.find(m => m.id === modeOverrideId) || meta.mode) : meta.mode;
  const { cols, rows } = meta;

  const maze = generateMaze(cols, rows, meta.algorithm, rng);
  const braidAmount = 4 + Math.floor(index / 4);
  braid(maze, rng, braidAmount);

  const start = { x: 0, y: rows - 1 };
  const exit = { x: cols - 1, y: 0 };
  const solution = solveMaze(maze, start, exit);

  const isStartOrExit = (x, y) => (x === start.x && y === start.y) || (x === exit.x && y === exit.y);

  // Gems
  const gemCount = 8 + (index % 5);
  const gems = [];
  const gemColors = ['#ff4fa3', '#35b6ff', '#ffb703', '#58cc02', '#7b5cff', '#ff5d73'];

  // Prefer dead ends and cells far from solution
  const dists = distancesFrom(maze, start);
  const allCells = [];
  const deadEndCells = deadEnds(maze);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!isStartOrExit(x, y)) {
        allCells.push({ x, y });
      }
    }
  }

  // Sort candidates by preference: dead ends first, then higher distance from start / far from solution
  const gemCandidates = [...deadEndCells.filter(c => !isStartOrExit(c.x, c.y))];
  shuffle(rng, allCells);
  for (const c of allCells) {
    if (!gemCandidates.some(gc => gc.x === c.x && gc.y === c.y)) {
      gemCandidates.push(c);
    }
  }

  let colorIdx = 0;
  for (let i = 0; i < gemCandidates.length && gems.length < gemCount; i++) {
    const c = gemCandidates[i];
    if (!gems.some(g => g.x === c.x && g.y === c.y)) {
      gems.push({
        x: c.x,
        y: c.y,
        taken: false,
        color: gemColors[colorIdx % gemColors.length]
      });
      colorIdx++;
    }
  }

  // Doors and Keys
  const doorCount = mode.id === 'keykeeper' ? 3 : (index >= 6 ? 2 : 1);
  const doors = [];
  const keys = [];
  const doorColors = ['#ffb703', '#35b6ff', '#ff4fa3'];

  if (solution.length > 8 && doorCount > 0) {
    // Pick solution indices roughly at 40%, 65%, 85% (avoiding first/last 3 cells)
    const minSolIdx = 3;
    const maxSolIdx = solution.length - 4;
    const targetFracs = doorCount === 1 ? [0.5] : (doorCount === 2 ? [0.4, 0.7] : [0.35, 0.6, 0.85]);

    for (let i = 0; i < doorCount; i++) {
      const frac = targetFracs[i] || (0.3 + 0.5 * (i / Math.max(1, doorCount - 1)));
      let solIdx = Math.round(minSolIdx + frac * (maxSolIdx - minSolIdx));
      if (solIdx < minSolIdx) solIdx = minSolIdx;
      if (solIdx > maxSolIdx) solIdx = maxSolIdx;

      // Ensure distinct position from existing doors
      while (doors.some(d => d.x === solution[solIdx].x && d.y === solution[solIdx].y)) {
        solIdx++;
        if (solIdx > maxSolIdx) solIdx = minSolIdx;
      }

      const dPos = solution[solIdx];
      const doorColor = doorColors[i % doorColors.length];

      doors.push({
        x: dPos.x,
        y: dPos.y,
        open: false,
        color: doorColor
      });

      // Place key at least 6 steps BEFORE that door along solution or nearby dead end reachable before it
      let keyPos = null;
      const keySolTargetIdx = Math.max(0, solIdx - 6);
      
      // Try searching backwards along solution for a good spot or branching dead end
      const candidateKeyCells = [];
      for (let s = 0; s <= keySolTargetIdx; s++) {
        candidateKeyCells.push(solution[s]);
      }
      // Also add dead ends near the early solution path
      for (const de of deadEndCells) {
        if (!isStartOrExit(de.x, de.y)) {
          candidateKeyCells.push(de);
        }
      }
      shuffle(rng, candidateKeyCells);

      for (const ck of candidateKeyCells) {
        if (!isStartOrExit(ck.x, ck.y) && !keys.some(k => k.x === ck.x && k.y === ck.y) && !doors.some(d => d.x === ck.x && d.y === ck.y)) {
          keyPos = ck;
          break;
        }
      }

      if (!keyPos) {
        keyPos = solution[keySolTargetIdx] || solution[0];
      }

      keys.push({
        x: keyPos.x,
        y: keyPos.y,
        taken: false,
        color: doorColor
      });
    }
  }

  // Hazards (patrol beetles)
  const hazardCount = mode.id === 'guardian' ? 5 : (2 + Math.floor(index / 12));
  const actualHazardCount = Math.min(5, hazardCount);
  const hazards = [];

  const hazardCandidates = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!isStartOrExit(x, y) && distancesFrom(maze, start)[cellIndex(cols, x, y)] > 3) {
        hazardCandidates.push({ x, y });
      }
    }
  }
  shuffle(rng, hazardCandidates);

  for (let i = 0; i < actualHazardCount && hazardCandidates.length > 0; i++) {
    const startCell = hazardCandidates.pop();
    // Build random walk path of 5-9 steps through open walls
    const path = [{ x: startCell.x, y: startCell.y }];
    let currX = startCell.x;
    let currY = startCell.y;
    const pathLength = 5 + Math.floor(rng() * 5); // 5 to 9 steps

    for (let step = 0; step < pathLength; step++) {
      const validDirs = [];
      const cell = maze.cells[cellIndex(cols, currX, currY)];
      for (let d = 0; d < 4; d++) {
        if (!cell.walls[d]) {
          const nx = currX + DIRS[d].dx;
          const ny = currY + DIRS[d].dy;
          if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
            validDirs.push({ x: nx, y: ny });
          }
        }
      }
      if (validDirs.length > 0) {
        const next = validDirs[Math.floor(rng() * validDirs.length)];
        currX = next.x;
        currY = next.y;
        path.push({ x: currX, y: currY });
      } else {
        break;
      }
    }

    if (path.length > 1) {
      hazards.push({
        x: startCell.x,
        y: startCell.y,
        px: startCell.x + 0.5,
        py: startCell.y + 0.5,
        path,
        seg: 0,
        t: rng(),
        dir: 1,
        speed: 1.1 + rng() * 0.9,
        color: '#5b3df0'
      });
    }
  }

  // Teleport flower pads (one pair on two far-apart dead ends or far cells)
  const padCandidates = [...deadEndCells.filter(c => !isStartOrExit(c.x, c.y))];
  if (padCandidates.length < 2) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!isStartOrExit(x, y)) padCandidates.push({ x, y });
      }
    }
  }
  shuffle(rng, padCandidates);
  const pads = [];
  if (padCandidates.length >= 2) {
    const p1 = padCandidates[0];
    const p2 = padCandidates[padCandidates.length - 1];
    pads.push({ x: p1.x, y: p1.y, id: 0 });
    pads.push({ x: p2.x, y: p2.y, id: 1 });
  }

  // Decor (about cols*rows/3 entries, kind 0..3)
  const decorCount = Math.round((cols * rows) / 3);
  const decor = [];
  const decorCandidates = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!isStartOrExit(x, y)) {
        decorCandidates.push({ x, y });
      }
    }
  }
  shuffle(rng, decorCandidates);

  for (let i = 0; i < decorCount && i < decorCandidates.length; i++) {
    const dc = decorCandidates[i];
    decor.push({
      x: dc.x,
      y: dc.y,
      kind: Math.floor(rng() * 4),
      seed: rng()
    });
  }

  const parTime = Math.round(solution.length * 0.55 + 20);
  const parMoves = Math.round(solution.length * 1.35);

  return {
    index,
    number: index + 1,
    name: meta.name,
    theme: meta.theme,
    themeIndex: meta.themeIndex,
    mode,
    algorithm: meta.algorithm,
    cols,
    rows,
    maze,
    start,
    exit,
    solution,
    gems,
    keys,
    doors,
    hazards,
    pads,
    decor,
    parTime,
    parMoves,
    seed
  };
}

export function findPath(level, from, to, keysHeld) {
  const { cols, rows, doors } = level;
  const cells = level.maze.cells;
  const startIndex = cellIndex(cols, from.x, from.y);
  const goalIndex = cellIndex(cols, to.x, to.y);

  if (startIndex === goalIndex) return [{ x: from.x, y: from.y }];

  const totalCells = cols * rows;
  const queue = new Int32Array(totalCells);
  const cameFrom = new Int32Array(totalCells);
  cameFrom.fill(-1);

  let head = 0;
  let tail = 0;

  queue[tail++] = startIndex;
  cameFrom[startIndex] = -2;

  let found = false;

  while (head < tail) {
    const currIdx = queue[head++];
    if (currIdx === goalIndex) {
      found = true;
      break;
    }

    const cx = currIdx % cols;
    const cy = Math.floor(currIdx / cols);
    const c = cells[currIdx];

    for (let d = 0; d < 4; d++) {
      if (!c.walls[d]) {
        const nx = cx + DIRS[d].dx;
        const ny = cy + DIRS[d].dy;
        const nIdx = cellIndex(cols, nx, ny);

        if (cameFrom[nIdx] === -1) {
          // Check if destination cell has a closed door and keysHeld <= 0 and door not open
          const door = doors.find(dr => dr.x === nx && dr.y === ny);
          const isBlockedDoor = door && !door.open && keysHeld <= 0;

          if (!isBlockedDoor) {
            cameFrom[nIdx] = currIdx;
            queue[tail++] = nIdx;
          }
        }
      }
    }
  }

  if (!found) return [];

  const path = [];
  let curr = goalIndex;
  while (curr !== -2) {
    const cx = curr % cols;
    const cy = Math.floor(curr / cols);
    path.push({ x: cx, y: cy });
    curr = cameFrom[curr];
  }
  path.reverse();
  return path;
}

export function doorAt(level, x, y) {
  return level.doors.find(d => d.x === x && d.y === y) || null;
}

export function gemAt(level, x, y) {
  return level.gems.find(g => g.x === x && g.y === y && !g.taken) || null;
}

export function keyAt(level, x, y) {
  return level.keys.find(k => k.x === x && k.y === y && !k.taken) || null;
}

export function padAt(level, x, y) {
  return level.pads.find(p => p.x === x && p.y === y) || null;
}

export function exitDistance(level, from) {
  const dists = distancesFrom(level.maze, level.exit);
  const idx = cellIndex(level.cols, from.x, from.y);
  return dists[idx];
}
