// JEWELGARDEN - Configuration constants for the bright saturated jewel-garden maze browser game.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const LAYOUT = { hudH: 74, mazeX: 24, mazeY: 90, mazeW: 812, mazeH: 606, panelX: 856, panelY: 90, panelW: 400, panelH: 606 };
export const BUTTONS = [ { id: 'hint', label: 'HINT  H', x: 876, y: 632, w: 112, h: 42 }, { id: 'restart', label: 'RESTART  R', x: 1000, y: 632, w: 112, h: 42 }, { id: 'next', label: 'NEXT  N', x: 1124, y: 632, w: 112, h: 42 } ];
export const LEVEL_COUNT = 48;
export const PLAYER = { speed: 7.2, radius: 0.34, reveal: 3, hearts: 3 };
export const SCORING = { gem: 250, key: 150, door: 300, explore: 5, hintCost: 200, complete: 1000, parBonus: 500 };
export const ALGORITHMS = ['Recursive Backtracker', 'Prim', 'Kruskal', 'Wilson', 'Aldous-Broder'];
export const MODES = [ { id: 'sprint', name: 'SPRINT', desc: 'Beat the par clock' }, { id: 'explorer', name: 'EXPLORER', desc: 'Fill the map to 90%' }, { id: 'keykeeper', name: 'KEYKEEPER', desc: 'Keys open jewel doors' }, { id: 'treasure', name: 'TREASURE', desc: 'Grab every gem' }, { id: 'guardian', name: 'GUARDIAN', desc: 'Dodge patrol beetles' } ];
export const THEMES = [
  { name: 'Emerald Garden', sky: '#e0f7fa', floorA: '#e8f5e9', floorB: '#c8e6c9', floorDim: '#e2edd5', wall: '#00897b', wallTop: '#26a69a', wallEdge: '#004d40', accent: '#ff7043', accent2: '#ffca28', gem: '#00e676', plant: '#4caf50', path: '#a5d6a7' },
  { name: 'Coral Reef', sky: '#e1f5fe', floorA: '#e0f2f1', floorB: '#b2dfdb', floorDim: '#d2ebec', wall: '#ff5252', wallTop: '#ff8a80', wallEdge: '#d50000', accent: '#00bcd4', accent2: '#ff4081', gem: '#00e5ff', plant: '#26a69a', path: '#80cbc4' },
  { name: 'Amber Desert', sky: '#fff8e1', floorA: '#fffde7', floorB: '#fff9c4', floorDim: '#fbf5d6', wall: '#ffa000', wallTop: '#ffb300', wallEdge: '#ff6f00', accent: '#00acc1', accent2: '#d81b60', gem: '#ffea00', plant: '#ffb300', path: '#ffe082' },
  { name: 'Violet Crystal', sky: '#f3e5f5', floorA: '#ede7f6', floorB: '#d1c4e9', floorDim: '#e1dbee', wall: '#7c4dff', wallTop: '#b388ff', wallEdge: '#512da8', accent: '#00e5ff', accent2: '#ff4081', gem: '#e040fb', plant: '#7c4dff', path: '#b39ddb' },
  { name: 'Rose Orchard', sky: '#fce4ec', floorA: '#fce8ef', floorB: '#f8bbd0', floorDim: '#f1d6e0', wall: '#e91e63', wallTop: '#f06292', wallEdge: '#880e4f', accent: '#8bc34a', accent2: '#ffb300', gem: '#ff1744', plant: '#e91e63', path: '#f48fb1' },
  { name: 'Azure Lagoon', sky: '#e8f4fd', floorA: '#e3f2fd', floorB: '#bbdefb', floorDim: '#d6e9fc', wall: '#0288d1', wallTop: '#29b6f6', wallEdge: '#01579b', accent: '#ff9800', accent2: '#76ff03', gem: '#00b0ff', plant: '#0288d1', path: '#90caf9' },
  { name: 'Lime Canopy', sky: '#f1f8e9', floorA: '#f1f8e9', floorB: '#dcedc8', floorDim: '#e5f2d7', wall: '#7cb342', wallTop: '#9ccc65', wallEdge: '#33691e', accent: '#ab47bc', accent2: '#ff7043', gem: '#76ff03', plant: '#689f38', path: '#c5e1a5' },
  { name: 'Magenta Carnival', sky: '#fce4ec', floorA: '#fce4ec', floorB: '#f8bbd0', floorDim: '#f4d1df', wall: '#c2185b', wallTop: '#e91e63', wallEdge: '#880e4f', accent: '#00b8d4', accent2: '#ffab00', gem: '#ff007f', plant: '#d81b60', path: '#f48fb1' }
];
export const PALETTE = { bg: '#fff6e5', bg2: '#ffe9f2', ink: '#26324d', muted: '#6b7694', panel: '#ffffff', panelEdge: '#f0d9b5', gold: '#ffb703', coral: '#ff5d73', teal: '#00b4a2', violet: '#7b5cff', pink: '#ff4fa3', lime: '#58cc02', sky: '#35b6ff', fox: '#ff8c42', foxCream: '#fff3e0', beetle: '#5b3df0' };
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'jewelgarden.best';
