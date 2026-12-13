/**
 * JEWELGARDEN Maze Generation Engines:
 * 1. Recursive Backtracker (Iterative DFS with stack)
 * 2. Prim (Randomized Prim's algorithm with frontier edge list)
 * 3. Kruskal (Randomized Kruskal's algorithm with Union-Find over internal edges)
 * 4. Wilson (Loop-erased random walks)
 * 5. Aldous-Broder (Uniform random walk carving into unvisited cells)
 */

import { shuffle } from './random.js';

export const DIRS = [
  { dx: 0, dy: -1, name: 'N' },
  { dx: 1, dy: 0, name: 'E' },
  { dx: 0, dy: 1, name: 'S' },
  { dx: -1, dy: 0, name: 'W' }
];

export function cellIndex(cols, x, y) {
  return y * cols + x;
}

export function createGrid(cols, rows) {
  const cells = new Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells[cellIndex(cols, x, y)] = {
        x,
        y,
        walls: [true, true, true, true]
      };
    }
  }
  return { cols, rows, cells };
}

export function carve(maze, x, y, d) {
  const { cols, rows, cells } = maze;
  if (x < 0 || x >= cols || y < 0 || y >= rows) return;
  const dir = DIRS[d];
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) return;

  const c1 = cells[cellIndex(cols, x, y)];
  const c2 = cells[cellIndex(cols, nx, ny)];

  c1.walls[d] = false;
  c2.walls[(d + 2) % 4] = false;
}

export function hasWall(maze, x, y, d) {
  const { cols, rows, cells } = maze;
  if (x < 0 || x >= cols || y < 0 || y >= rows) return true;
  return cells[cellIndex(cols, x, y)].walls[d];
}

export function openDirs(maze, x, y) {
  const { cols, rows, cells } = maze;
  const result = [];
  if (x < 0 || x >= cols || y < 0 || y >= rows) return result;
  const c = cells[cellIndex(cols, x, y)];
  for (let d = 0; d < 4; d++) {
    if (!c.walls[d]) {
      const dir = DIRS[d];
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
        result.push(d);
      }
    }
  }
  return result;
}

export function generateMaze(cols, rows, algorithm, rng) {
  const maze = createGrid(cols, rows);
  maze.algorithm = algorithm;

  if (cols < 3 || rows < 3) {
    // Fallback or minimal handling for small grids
    // Still ensure some carving if possible
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (x + 1 < cols) carve(maze, x, y, 1);
        if (y + 1 < rows) carve(maze, x, y, 2);
      }
    }
    return maze;
  }

  const totalCells = cols * rows;

  switch (algorithm) {
    case 'Recursive Backtracker': {
      const visited = new Uint8Array(totalCells);
      const stack = [];
      const startX = Math.floor(rng() * cols);
      const startY = Math.floor(rng() * rows);
      const startIndex = cellIndex(cols, startX, startY);

      visited[startIndex] = 1;
      stack.push({ x: startX, y: startY });

      while (stack.length > 0) {
        const curr = stack[stack.length - 1];
        const neighbors = [];

        for (let d = 0; d < 4; d++) {
          const nx = curr.x + DIRS[d].dx;
          const ny = curr.y + DIRS[d].dy;
          if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
            if (!visited[cellIndex(cols, nx, ny)]) {
              neighbors.push({ x: nx, y: ny, d });
            }
          }
        }

        if (neighbors.length > 0) {
          const next = neighbors[Math.floor(rng() * neighbors.length)];
          carve(maze, curr.x, curr.y, next.d);
          visited[cellIndex(cols, next.x, next.y)] = 1;
          stack.push({ x: next.x, y: next.y });
        } else {
          stack.pop();
        }
      }
      break;
    }

    case 'Prim': {
      const visited = new Uint8Array(totalCells);
      const edges = [];

      const startX = Math.floor(rng() * cols);
      const startY = Math.floor(rng() * rows);
      const startIndex = cellIndex(cols, startX, startY);
      visited[startIndex] = 1;

      const addFrontier = (x, y) => {
        for (let d = 0; d < 4; d++) {
          const nx = x + DIRS[d].dx;
          const ny = y + DIRS[d].dy;
          if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
            if (!visited[cellIndex(cols, nx, ny)]) {
              edges.push({ x, y, d });
            }
          }
        }
      };

      addFrontier(startX, startY);

      while (edges.length > 0) {
        const index = Math.floor(rng() * edges.length);
        const edge = edges[index];
        edges[index] = edges[edges.length - 1];
        edges.pop();

        const nx = edge.x + DIRS[edge.d].dx;
        const ny = edge.y + DIRS[edge.d].dy;
        const nIndex = cellIndex(cols, nx, ny);

        if (!visited[nIndex]) {
          visited[nIndex] = 1;
          carve(maze, edge.x, edge.y, edge.d);
          addFrontier(nx, ny);
        }
      }
      break;
    }

    case 'Kruskal': {
      const parent = new Int32Array(totalCells);
      for (let i = 0; i < totalCells; i++) parent[i] = i;

      function find(i) {
        let root = i;
        while (root !== parent[root]) {
          root = parent[root];
        }
        let curr = i;
        while (curr !== root) {
          const next = parent[curr];
          parent[curr] = root;
          curr = next;
        }
        return root;
      }

      function union(i, j) {
        const rootI = find(i);
        const rootJ = find(j);
        if (rootI !== rootJ) {
          parent[rootI] = rootJ;
          return true;
        }
        return false;
      }

      const edges = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const u = cellIndex(cols, x, y);
          if (x + 1 < cols) edges.push({ x, y, d: 1 }); // E
          if (y + 1 < rows) edges.push({ x, y, d: 2 }); // S
        }
      }

      shuffle(rng, edges);

      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const u = cellIndex(cols, e.x, e.y);
        const nx = e.x + DIRS[e.d].dx;
        const ny = e.y + DIRS[e.d].dy;
        const v = cellIndex(cols, nx, ny);

        if (union(u, v)) {
          carve(maze, e.x, e.y, e.d);
        }
      }
      break;
    }

    case 'Wilson': {
      const visited = new Uint8Array(totalCells);
      const startX = Math.floor(rng() * cols);
      const startY = Math.floor(rng() * rows);
      visited[cellIndex(cols, startX, startY)] = 1;

      let unvisitedCount = totalCells - 1;

      while (unvisitedCount > 0) {
        let cx = Math.floor(rng() * cols);
        let cy = Math.floor(rng() * rows);
        let cIndex = cellIndex(cols, cx, cy);

        if (visited[cIndex]) continue;

        const path = [];
        while (!visited[cIndex]) {
          const validDirs = [];
          for (let d = 0; d < 4; d++) {
            const nx = cx + DIRS[d].dx;
            const ny = cy + DIRS[d].dy;
            if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
              validDirs.push({ x: nx, y: ny, d });
            }
          }

          const step = validDirs[Math.floor(rng() * validDirs.length)];
          path.push({ x: cx, y: cy, d: step.d });

          cx = step.x;
          cy = step.y;
          cIndex = cellIndex(cols, cx, cy);

          // Loop erasure check
          const existingIndex = path.findIndex(p => p.x === cx && p.y === cy);
          if (existingIndex !== -1) {
            path.length = existingIndex;
          }
        }

        // Carve path into visited
        let currX = startX; // placeholder for walker start, path has sequence
        for (let i = 0; i < path.length; i++) {
          const p = path[i];
          carve(maze, p.x, p.y, p.d);
          const idx = cellIndex(cols, p.x, p.y);
          if (!visited[idx]) {
            visited[idx] = 1;
            unvisitedCount--;
          }
        }
      }
      break;
    }

    case 'Aldous-Broder': {
      const visited = new Uint8Array(totalCells);
      let cx = Math.floor(rng() * cols);
      let cy = Math.floor(rng() * rows);
      let visitedCount = 1;
      visited[cellIndex(cols, cx, cy)] = 1;

      while (visitedCount < totalCells) {
        const validDirs = [];
        for (let d = 0; d < 4; d++) {
          const nx = cx + DIRS[d].dx;
          const ny = cy + DIRS[d].dy;
          if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
            validDirs.push({ x: nx, y: ny, d });
          }
        }

        const step = validDirs[Math.floor(rng() * validDirs.length)];
        const nIndex = cellIndex(cols, step.x, step.y);

        if (!visited[nIndex]) {
          visited[nIndex] = 1;
          visitedCount++;
          carve(maze, cx, cy, step.d);
        }

        cx = step.x;
        cy = step.y;
      }
      break;
    }

    default: {
      // Fallback to Recursive Backtracker
      return generateMaze(cols, rows, 'Recursive Backtracker', rng);
    }
  }

  return maze;
}

export function deadEnds(maze) {
  const { cols, rows, cells } = maze;
  const ends = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = cells[cellIndex(cols, x, y)];
      let wallCount = 0;
      let openCount = 0;
      for (let d = 0; d < 4; d++) {
        if (c.walls[d]) wallCount++;
        else {
          const nx = x + DIRS[d].dx;
          const ny = y + DIRS[d].dy;
          if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) openCount++;
        }
      }
      // A dead end has 3 walls (or only 1 open neighbor within bounds)
      if (openCount === 1) {
        ends.push({ x, y });
      }
    }
  }
  return ends;
}

export function braid(maze, rng, amount) {
  if (amount <= 0) return 0;
  const ends = deadEnds(maze);
  shuffle(rng, ends);

  let removedCount = 0;
  for (let i = 0; i < ends.length && removedCount < amount; i++) {
    const { x, y } = ends[i];
    // Find closed walls that lead to valid in-bounds neighbors (not outer border unless border is not outer, but we never remove outer border walls)
    const candidates = [];
    for (let d = 0; d < 4; d++) {
      if (maze.cells[cellIndex(maze.cols, x, y)].walls[d]) {
        const nx = x + DIRS[d].dx;
        const ny = y + DIRS[d].dy;
        // Check if neighbor is within bounds (outer border check: x,y is not on edge, or neighbor is in bounds)
        if (nx > 0 && nx < maze.cols - 1 && ny > 0 && ny < maze.rows - 1) {
          candidates.push(d);
        }
      }
    }

    if (candidates.length > 0) {
      const d = candidates[Math.floor(rng() * candidates.length)];
      carve(maze, x, y, d);
      removedCount++;
    }
  }
  return removedCount;
}

export function solveMaze(maze, start, goal) {
  const { cols, rows, cells } = maze;
  const startIndex = cellIndex(cols, start.x, start.y);
  const goalIndex = cellIndex(cols, goal.x, goal.y);

  if (startIndex === goalIndex) return [{ x: start.x, y: start.y }];

  const totalCells = cols * rows;
  const queue = new Int32Array(totalCells);
  const cameFrom = new Int32Array(totalCells);
  cameFrom.fill(-1);

  let head = 0;
  let tail = 0;

  queue[tail++] = startIndex;
  cameFrom[startIndex] = -2; // Mark visited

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
          cameFrom[nIdx] = currIdx;
          queue[tail++] = nIdx;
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

export function distancesFrom(maze, start) {
  const { cols, rows, cells } = maze;
  const totalCells = cols * rows;
  const distances = new Int32Array(totalCells);
  distances.fill(-1);

  const startIndex = cellIndex(cols, start.x, start.y);
  distances[startIndex] = 0;

  const queue = new Int32Array(totalCells);
  let head = 0;
  let tail = 0;
  queue[tail++] = startIndex;

  while (head < tail) {
    const currIdx = queue[head++];
    const cx = currIdx % cols;
    const cy = Math.floor(currIdx / cols);
    const c = cells[currIdx];
    const currentDist = distances[currIdx];

    for (let d = 0; d < 4; d++) {
      if (!c.walls[d]) {
        const nx = cx + DIRS[d].dx;
        const ny = cy + DIRS[d].dy;
        const nIdx = cellIndex(cols, nx, ny);
        if (distances[nIdx] === -1) {
          distances[nIdx] = currentDist + 1;
          queue[tail++] = nIdx;
        }
      }
    }
  }

  return distances;
}
