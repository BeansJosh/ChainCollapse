(function (Chain) {
  const COLS = 8;
  const ROWS = 16;
  // Rows 0 and 1 sit above the lip. Pieces spawn there and fall into view.
  const LIP = 2;

  const SHAPES = [
    [
      [0, 0],
      [1, 0],
    ],
    [
      [0, 0],
      [2, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [0, 1],
    ],
  ];

  // Three short pairs, one split pair, two bars, one corner. Shuffled and dealt.
  const BAG = [0, 0, 0, 1, 2, 2, 3];
  Chain.BAG = BAG;

  const KICKS = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [2, 0],
    [-2, 0],
    [0, -1],
    [0, 1],
    [0, -2],
    [0, 2],
    [1, -1],
    [-1, -1],
    [1, 1],
    [-1, 1],
    [2, -1],
    [-2, -1],
  ];

  const ALL_CLEAR = 2500;
  const HEAVY_PAY = 1.25;
  const HEAVY_FALL = 0.58;
  const HEAVY_CHANCE = 0.07;
  const HEAVY_RAIN = 0.18;
  const LOCK_DELAY = 0.26;
  const LOCK_RESETS = 12;
  const DAS_DELAY = 0.16;
  const DAS_REPEAT = 0.04;
  const CHAIN_NAMES = ["", "", "RIFT", "SURGE", "NOVA", "STAR", "MYTH"];

  Chain.COLS = COLS;
  Chain.ROWS = ROWS;
  Chain.LIP = LIP;
  Chain.ALL_CLEAR = ALL_CLEAR;
  Chain.HEAVY_PAY = HEAVY_PAY;
  Chain.HEAVY_FALL = HEAVY_FALL;
  Chain.HEAVY_CHANCE = HEAVY_CHANCE;
  Chain.HEAVY_RAIN = HEAVY_RAIN;
  Chain.LOCK_DELAY = LOCK_DELAY;
  Chain.LOCK_RESETS = LOCK_RESETS;
  Chain.DAS_DELAY = DAS_DELAY;
  Chain.DAS_REPEAT = DAS_REPEAT;
  Chain.CHAIN_NAMES = CHAIN_NAMES;

  function hueOf(cell) {
    return cell > 100 ? cell - 100 : cell;
  }

  function isHeavy(cell) {
    return cell > 100;
  }

  function emptyGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }

  function cloneGrid(grid) {
    return grid.map((row) => row.slice());
  }

  // Two-cell shards swap which end is the second hue. Longer shards rotate which cell is.
  function oriented(shape, primary, secondary, variant) {
    const cells = SHAPES[shape] || SHAPES[0];
    if (cells.length <= 2) {
      const flip = variant % 2 === 1;
      return cells.map(([x, y], index) => ({
        x,
        y,
        color: (index === 0) === flip ? secondary : primary,
      }));
    }
    const marked = variant % cells.length;
    return cells.map(([x, y], index) => ({
      x,
      y,
      color: index === marked ? secondary : primary,
    }));
  }

  function spawnPiece(spec) {
    const cells = oriented(spec.shape, spec.a, spec.b, spec.variant);
    const minX = Math.min(...cells.map((cell) => cell.x));
    const maxX = Math.max(...cells.map((cell) => cell.x));
    const minY = Math.min(...cells.map((cell) => cell.y));
    const width = maxX - minX + 1;
    return {
      x: Math.floor((COLS - width) / 2) - minX,
      y: LIP - minY,
      cells,
      heavy: spec.heavy === true,
    };
  }

  function worldCells(piece) {
    return piece.cells.map((cell) => ({
      x: cell.x + piece.x,
      y: cell.y + piece.y,
      color: cell.color,
    }));
  }

  function fits(grid, piece) {
    for (const cell of worldCells(piece)) {
      if (cell.x < 0 || cell.x >= COLS || cell.y < 0 || cell.y >= ROWS) return false;
      if (grid[cell.y][cell.x] !== 0) return false;
    }
    return true;
  }

  function slide(grid, piece, targetX) {
    let next = piece;
    const step = Math.sign(targetX - piece.x);
    if (!step) return piece;
    while (next.x !== targetX) {
      const moved = { ...next, x: next.x + step };
      if (!fits(grid, moved)) break;
      next = moved;
    }
    return next;
  }

  function rotate(grid, piece, dir) {
    const cells = piece.cells.map((cell) => ({
      x: dir === 1 ? -cell.y : cell.y,
      y: dir === 1 ? cell.x : -cell.x,
      color: cell.color,
    }));
    for (const [kx, ky] of KICKS) {
      const kicked = { x: piece.x + kx, y: piece.y + ky, cells, heavy: piece.heavy };
      if (fits(grid, kicked)) return kicked;
    }
    return null;
  }

  function dropPiece(grid, piece) {
    let rows = 0;
    let next = piece;
    for (;;) {
      const down = { ...next, y: next.y + 1 };
      if (!fits(grid, down)) break;
      next = down;
      rows += 1;
    }
    return { piece: next, rows };
  }

  // Heavy shards keep their hue in the low bits and a +100 flag so they pay extra later.
  function stamp(grid, piece) {
    for (const cell of worldCells(piece)) {
      if (cell.y < 0 || cell.y >= ROWS || cell.x < 0 || cell.x >= COLS) continue;
      grid[cell.y][cell.x] = piece.heavy && cell.color !== 5 ? cell.color + 100 : cell.color;
    }
  }

  function touches(a, b) {
    return a === 5 || b === 5 || a === b;
  }

  function findGroups(grid) {
    const seen = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const groups = [];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const start = hueOf(grid[row][col]);
        if (!start || seen[row][col]) continue;
        const cells = [];
        const stack = [{ r: row, c: col }];
        seen[row][col] = true;
        while (stack.length) {
          const cell = stack.pop();
          cells.push(cell);
          const here = hueOf(grid[cell.r][cell.c]);
          for (const [dr, dc] of dirs) {
            const r = cell.r + dr;
            const c = cell.c + dc;
            if (r < 0 || c < 0 || r >= ROWS || c >= COLS || seen[r][c]) continue;
            const next = hueOf(grid[r][c]);
            if (next && touches(here, next)) {
              seen[r][c] = true;
              stack.push({ r, c });
            }
          }
        }
        if (cells.length < 4) continue;
        const counts = [0, 0, 0, 0, 0, 0];
        for (const cell of cells) {
          const hue = hueOf(grid[cell.r][cell.c]);
          if (hue > 0 && hue < counts.length) counts[hue] += 1;
        }
        let color = start === 5 ? 5 : start;
        let best = 0;
        for (let hue = 1; hue <= 4; hue++) {
          if (counts[hue] > best) {
            best = counts[hue];
            color = hue;
          }
        }
        groups.push({ color: best > 0 ? color : 5, cells });
      }
    }
    return groups;
  }

  function erase(grid, cells) {
    const next = cloneGrid(grid);
    for (const cell of cells) next[cell.r][cell.c] = 0;
    return next;
  }

  function collapse(grid) {
    const next = emptyGrid();
    const moves = [];
    for (let col = 0; col < COLS; col++) {
      const stack = [];
      for (let row = 0; row < ROWS; row++) {
        const color = grid[row][col];
        if (color) stack.push({ row, color });
      }
      const floor = ROWS - stack.length;
      stack.forEach((cell, index) => {
        const to = floor + index;
        next[to][col] = cell.color;
        if (cell.row !== to) {
          moves.push({ c: col, from: cell.row, to, color: cell.color });
        }
      });
    }
    return { grid: next, moves };
  }

  function isEmpty(grid) {
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (grid[row][col]) return false;
      }
    }
    return true;
  }

  function groupScore(count, chain) {
    return count * 100 * chain;
  }

  function gameLevel(cleared) {
    return 1 + Math.floor(cleared / 20);
  }

  function fallInterval(level) {
    return Math.max(0.11, 0.46 - (level - 1) * 0.04);
  }

  function chainName(chain) {
    return CHAIN_NAMES[Math.min(CHAIN_NAMES.length - 1, chain)] || "RIFT";
  }

  // Used by the ghost: "if I land here, what lights up?"
  function stamped(grid, piece) {
    const next = cloneGrid(grid);
    stamp(next, piece);
    return next;
  }

  // Instant version of a cascade, for the rules check. The live game animates the same steps.
  function resolve(grid) {
    let board = cloneGrid(grid);
    let steps = 0;
    let score = 0;
    let cleared = 0;
    for (;;) {
      const groups = findGroups(board);
      if (!groups.length) break;
      steps += 1;
      const gone = [];
      for (const group of groups) {
        score += groupScore(group.cells.length, steps);
        cleared += group.cells.length;
        gone.push(...group.cells);
      }
      board = collapse(erase(board, gone)).grid;
    }
    const allClear = steps > 0 && isEmpty(board);
    if (allClear) score += ALL_CLEAR;
    return { grid: board, steps, score, cleared, allClear };
  }

  // Three-of-a-kind, same hue only. Wilds do not bridge this hint.
  function chargedCells(state) {
    const seen = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const hot = new Set();
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const hue = hueOf(state.grid[row][col]);
        if (!hue || seen[row][col]) continue;
        const cells = [];
        const stack = [{ r: row, c: col }];
        seen[row][col] = true;
        while (stack.length) {
          const cell = stack.pop();
          cells.push(cell);
          for (const [dr, dc] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const r = cell.r + dr;
            const c = cell.c + dc;
            if (r < 0 || c < 0 || r >= ROWS || c >= COLS || seen[r][c]) continue;
            if (hueOf(state.grid[r][c]) !== hue) continue;
            seen[r][c] = true;
            stack.push({ r, c });
          }
        }
        if (cells.length === 3) {
          for (const cell of cells) hot.add(`${cell.c},${cell.r}`);
        }
      }
    }
    return hot;
  }

  function selfTest() {
    const failures = [];
    const check = (name, ok) => {
      if (!ok) failures.push(name);
    };

    const row = emptyGrid();
    for (let col = 0; col < 4; col++) row[15][col] = 1;
    const rowGroup = findGroups(row);
    check("row of 4 is one group", rowGroup.length === 1 && rowGroup[0].cells.length === 4);

    const short = emptyGrid();
    for (let col = 0; col < 3; col++) short[15][col] = 1;
    check("row of 3 is not a group", findGroups(short).length === 0);

    const diagonal = emptyGrid();
    diagonal[10][2] = 1;
    diagonal[11][3] = 1;
    diagonal[10][3] = 2;
    diagonal[11][2] = 2;
    check("diagonals do not connect", findGroups(diagonal).length === 0);

    const bridged = emptyGrid();
    bridged[15][0] = 1;
    bridged[15][1] = 1;
    bridged[15][2] = 5;
    bridged[15][3] = 2;
    const bridge = findGroups(bridged);
    check("a wild shard bridges unlike hues", bridge.length === 1 && bridge[0].cells.length === 4);

    const lone = emptyGrid();
    lone[15][0] = 5;
    check("one wild shard is not a group", findGroups(lone).length === 0);

    const heavy = emptyGrid();
    heavy[15][0] = 1;
    heavy[15][1] = 101;
    heavy[15][2] = 1;
    heavy[15][3] = 101;
    const heavyGroup = findGroups(heavy);
    check("heavy shards match their own hue", heavyGroup.length === 1 && heavyGroup[0].cells.length === 4);

    const floaters = emptyGrid();
    floaters[1][0] = 3;
    floaters[3][0] = 2;
    floaters[4][0] = 2;
    const packed = collapse(floaters);
    check(
      "gravity packs to the floor",
      packed.grid[15][0] === 2 && packed.grid[14][0] === 2 && packed.grid[13][0] === 3,
    );
    check("gravity reports the moved cells", packed.moves.length === 3);

    const cascade = emptyGrid();
    cascade[15][0] = 1;
    cascade[15][1] = 1;
    cascade[15][2] = 1;
    cascade[15][3] = 1;
    cascade[13][0] = 2;
    cascade[11][0] = 2;
    cascade[10][0] = 2;
    cascade[9][0] = 2;
    const chain = resolve(cascade);
    check("chain is two steps", chain.steps === 2);
    check("chain score includes void bonus", chain.score === 3700);
    check("chain empties the well", chain.allClear);

    for (let shape = 0; shape < SHAPES.length; shape++) {
      for (let variant = 0; variant < 6; variant++) {
        const piece = spawnPiece({ shape, a: 1, b: 2, variant });
        const board = emptyGrid();
        check(`spawn ${shape}.${variant} fits`, fits(board, piece));
        stamp(board, piece);
        check(`shard ${shape}.${variant} does not self-clear`, findGroups(board).length === 0);
        const turned = rotate(board, spawnPiece({ shape, a: 1, b: 3, variant }), 1);
        check(`rotate ${shape}.${variant} fits somewhere`, turned !== null && fits(emptyGrid(), turned));
      }
    }

    const line = spawnPiece({ shape: 0, a: 1, b: 2, variant: 0 });
    const column = rotate(emptyGrid(), line, 1);
    check("line can rotate", column !== null);
    if (column) {
      check("line rotates to a column", new Set(worldCells(column).map((cell) => cell.x)).size === 1);
    }

    const against = spawnPiece({ shape: 0, a: 1, b: 2, variant: 0 });
    against.x = 0;
    const stopped = slide(emptyGrid(), against, -6);
    check("slide stops at the wall", stopped.x === 0 && worldCells(stopped).every((cell) => cell.x >= 0));

    const full = emptyGrid();
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) full[row][col] = 1;
    }
    check("full well rejects a spawn", !fits(full, spawnPiece({ shape: 1, a: 1, b: 2, variant: 0 })));
    check("level rises", gameLevel(0) === 1 && gameLevel(20) === 2);
    check("fall speeds up then floors", fallInterval(1) > fallInterval(8) && fallInterval(40) === 0.11);
    return failures;
  }

  Object.assign(Chain, {
    hueOf,
    isHeavy,
    emptyGrid,
    cloneGrid,
    oriented,
    spawnPiece,
    worldCells,
    fits,
    slide,
    rotate,
    dropPiece,
    stamp,
    findGroups,
    erase,
    collapse,
    isEmpty,
    groupScore,
    gameLevel,
    fallInterval,
    chainName,
    stamped,
    resolve,
    chargedCells,
    selfTest,
  });
})(window.Chain || (window.Chain = {}));
