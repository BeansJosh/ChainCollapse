(function (Chain) {
  const HIGHLIGHT = ["#000", "#e7fbff", "#ffe3ee", "#fff6d8", "#f3ecff", "#e9ffe9"];

  const ATTRACT = [
    [0, 0, 3],
    [1, 0, 3],
    [3, 1, 4],
    [4, 1, 4],
    [6, 0, 1],
    [7, 0, 1],
    [1, 3, 1],
    [2, 3, 1],
    [5, 4, 2],
    [6, 4, 2],
    [6, 5, 2],
    [2, 8, 3],
    [3, 8, 3],
    [3, 9, 3],
    [0, 12, 4],
    [1, 12, 4],
    [1, 13, 2],
    [5, 12, 1],
    [6, 12, 1],
    [6, 13, 1],
  ];

  const BOOT = [
    { delay: 0.05, col: 1, row: 12, color: 1 },
    { delay: 0.14, col: 2, row: 12, color: 1 },
    { delay: 0.22, col: 3, row: 12, color: 1 },
    { delay: 0.3, col: 4, row: 12, color: 2 },
    { delay: 0.4, col: 2, row: 11, color: 3 },
    { delay: 0.48, col: 5, row: 12, color: 4 },
    { delay: 0.56, col: 3, row: 11, color: 1 },
    { delay: 0.64, col: 4, row: 11, color: 2 },
    { delay: 0.72, col: 1, row: 11, color: 4 },
    { delay: 0.8, col: 6, row: 12, color: 3 },
    { delay: 0.9, col: 5, row: 11, color: 5 },
    { delay: 0.98, col: 2, row: 10, color: 2 },
    { delay: 1.06, col: 4, row: 10, color: 1 },
    { delay: 1.14, col: 3, row: 10, color: 4 },
    { delay: 1.22, col: 6, row: 11, color: 1 },
  ];

  function roundRect(ctx, x, y, w, h, radius) {
    const r = Math.max(0, Math.min(radius, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function mark(ctx, x, y, size, kind) {
    ctx.save();
    ctx.strokeStyle = "rgba(7,6,13,0.72)";
    ctx.fillStyle = "rgba(7,6,13,0.72)";
    ctx.lineWidth = Math.max(1.4, size * 0.18);
    ctx.lineCap = "round";
    if (kind === "circle") {
      ctx.beginPath();
      ctx.arc(x, y, size * 0.46, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === "diamond") {
      ctx.beginPath();
      ctx.moveTo(x, y - size * 0.55);
      ctx.lineTo(x + size * 0.48, y);
      ctx.lineTo(x, y + size * 0.55);
      ctx.lineTo(x - size * 0.48, y);
      ctx.closePath();
      ctx.stroke();
    } else if (kind === "triangle") {
      ctx.beginPath();
      ctx.moveTo(x, y - size * 0.52);
      ctx.lineTo(x + size * 0.5, y + size * 0.4);
      ctx.lineTo(x - size * 0.5, y + size * 0.4);
      ctx.closePath();
      ctx.stroke();
    } else if (kind === "cross") {
      ctx.beginPath();
      ctx.moveTo(x - size * 0.46, y - size * 0.46);
      ctx.lineTo(x + size * 0.46, y + size * 0.46);
      ctx.moveTo(x + size * 0.46, y - size * 0.46);
      ctx.lineTo(x - size * 0.46, y + size * 0.46);
      ctx.stroke();
    } else if (kind === "star") {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const px = x + Math.cos(angle) * size * 0.52;
        const py = y + Math.sin(angle) * size * 0.52;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  function shard(ctx, x, y, cell, color, opt) {
    const hue = Chain.hue(color);
    const scale = opt.scale ?? 1;
    const bob = opt.bob ?? 0;
    const radius = Math.max(3, cell * 0.33 * scale * (opt.charged ? 1.05 : 1));
    const cx = x + cell / 2;
    const cy = y + cell / 2 + bob;
    ctx.save();
    ctx.globalAlpha = opt.alpha ?? 1;
    if (opt.ghost) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.92, 0, Math.PI * 2);
      ctx.strokeStyle = hue.core;
      ctx.globalAlpha = (opt.alpha ?? 1) * 0.4;
      ctx.lineWidth = Math.max(1.5, cell * 0.045);
      ctx.stroke();
      if (opt.hot) {
        ctx.globalAlpha = (opt.alpha ?? 1) * 0.85;
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.lineWidth = Math.max(2, cell * 0.06);
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    const glowR = radius * (opt.live ? 2.5 : opt.charged ? 2.3 : 1.9);
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, glowR);
    glow.addColorStop(0, hue.glow);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.4, radius * 0.1, cx, cy, radius);
    body.addColorStop(0, HIGHLIGHT[color] || hue.core);
    body.addColorStop(0.45, hue.core);
    body.addColorStop(1, hue.deep);
    const spin = opt.spin ?? 0;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = spin + (Math.PI * 2 * i) / 6 - Math.PI / 2;
      const reach = radius * (i % 2 === 0 ? 1 : 0.74);
      const px = cx + Math.cos(angle) * reach;
      const py = cy + Math.sin(angle) * reach;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius * 0.72);
    ctx.lineTo(cx + radius * 0.46, cy + radius * 0.12);
    ctx.lineTo(cx, cy + radius * 0.58);
    ctx.lineTo(cx - radius * 0.46, cy + radius * 0.12);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx - radius * 0.18, cy - radius * 0.26, radius * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.fill();
    mark(ctx, cx, cy + radius * 0.08, radius * 0.62, hue.mark);
    if (opt.hot || opt.charged) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 2.5, 0, Math.PI * 2);
      ctx.strokeStyle = opt.hot ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.45)";
      ctx.lineWidth = opt.hot ? Math.max(2, cell * 0.06) : Math.max(1.25, cell * 0.035);
      ctx.stroke();
    }
    if (opt.heavy) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 3.2, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(232, 196, 140, 0.95)";
      ctx.lineWidth = Math.max(1.6, cell * 0.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - radius * 0.32, cy + radius * 0.02);
      ctx.lineTo(cx, cy + radius * 0.42);
      ctx.lineTo(cx + radius * 0.32, cy + radius * 0.02);
      ctx.strokeStyle = "rgba(255, 244, 220, 0.96)";
      ctx.lineWidth = Math.max(1.5, cell * 0.055);
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    ctx.restore();
  }

  function link(ctx, cells, cell, alpha, dash) {
    const visible = cells.filter((item) => item.y >= 1.8);
    if (visible.length < 2) return;
    ctx.save();
    ctx.strokeStyle = `rgba(244,240,230,${alpha})`;
    ctx.lineWidth = Math.max(2, cell * 0.08);
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(92,225,255,0.65)";
    ctx.shadowBlur = cell * 0.35;
    if (dash) {
      ctx.setLineDash([cell * 0.32, cell * 0.2]);
      ctx.lineDashOffset = -dash;
    }
    ctx.beginPath();
    visible.forEach((item, index) => {
      const x = (item.x + 0.5) * cell;
      const y = (item.y - 2 + 0.5) * cell;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  function neighbours(ctx, state, cell, hidden) {
    ctx.save();
    ctx.lineCap = "round";
    for (let row = 2; row < Chain.ROWS; row++) {
      for (let col = 0; col < Chain.COLS; col++) {
        const value = state.grid[row][col];
        if (!value || hidden.has(`${col},${row}`)) continue;
        for (const [nc, nr] of [
          [col + 1, row],
          [col, row + 1],
        ]) {
          if (nc >= Chain.COLS || nr >= Chain.ROWS) continue;
          if (Chain.hueOf(state.grid[nr][nc]) !== Chain.hueOf(value)) continue;
          if (hidden.has(`${nc},${nr}`)) continue;
          const hue = Chain.hue(Chain.hueOf(value));
          ctx.strokeStyle = hue.core;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = Math.max(3, cell * 0.12);
          ctx.shadowColor = hue.glow;
          ctx.shadowBlur = cell * 0.45;
          ctx.setLineDash([cell * 0.22, cell * 0.16]);
          ctx.lineDashOffset = -state.time * cell * 1.6;
          ctx.beginPath();
          ctx.moveTo((col + 0.5) * cell, (row - 2 + 0.5) * cell);
          ctx.lineTo((nc + 0.5) * cell, (nr - 2 + 0.5) * cell);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function banner(ctx, text, x, y, size) {
    ctx.lineWidth = 8;
    ctx.strokeStyle = "rgba(7,6,13,0.88)";
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
    void size;
  }

  Chain.drawBoard = function drawBoard(canvas, state, cssW, cssH, dpr, still) {
    const ctx = canvas.getContext("2d");
    if (!ctx || cssW < 8 || cssH < 8) return 0;
    const width = Math.max(1, Math.floor(cssW * dpr));
    const height = Math.max(1, Math.floor(cssH * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.imageSmoothingEnabled = true;

    const backdrop = ctx.createLinearGradient(0, 0, cssW, cssH);
    backdrop.addColorStop(0, "#120f1a");
    backdrop.addColorStop(0.5, "#0c0a12");
    backdrop.addColorStop(1, "#09080e");
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, cssW, cssH);

    const blooms = [
      [0.18 + Math.sin(state.time * 0.45) * 0.08, 0.16 + Math.cos(state.time * 0.3) * 0.04, "rgba(92,225,255,0.55)"],
      [0.84 + Math.cos(state.time * 0.38) * 0.06, 0.78 + Math.sin(state.time * 0.33) * 0.05, "rgba(255,93,154,0.48)"],
      [0.5 + Math.sin(state.time * 0.27) * 0.08, 0.42 + Math.cos(state.time * 0.24) * 0.08, "rgba(176,140,255,0.42)"],
      [0.7 + Math.cos(state.time * 0.4) * 0.05, 0.2, "rgba(255,193,77,0.28)"],
    ];
    for (const [px, py, color] of blooms) {
      const x = cssW * px;
      const y = cssH * py;
      const radius = Math.min(cssW, cssH) * 0.48;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, color);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    const cell = Math.floor(Math.min(cssW / Chain.COLS, cssH / 14));
    if (cell < 4) return 0;
    const wellW = cell * Chain.COLS;
    const wellH = cell * 14;
    const originX = Math.floor((cssW - wellW) / 2);
    const originY = Math.floor((cssH - wellH) / 2);
    const shake = still ? 0 : state.trauma * state.trauma * Math.min(12, cell * 0.34);
    const shakeX = Math.sin(state.time * 47) * shake;
    const shakeY = Math.cos(state.time * 38) * shake;

    ctx.save();
    ctx.translate(originX + shakeX, originY + shakeY);
    roundRect(ctx, 0, 0, wellW, wellH, Math.min(22, cell * 0.42));
    const shaft = ctx.createLinearGradient(0, 0, 0, wellH);
    shaft.addColorStop(0, "#1a1724");
    shaft.addColorStop(1, "#0b0a10");
    ctx.fillStyle = shaft;
    ctx.fill();
    ctx.save();
    ctx.shadowColor = Chain.findWell(state.career.well).rim;
    ctx.shadowBlur = 28;
    ctx.strokeStyle = "rgba(244,240,230,0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    roundRect(ctx, 0, 0, wellW, wellH, Math.min(22, cell * 0.42));
    ctx.clip();
    Chain.paintWell(ctx, state.career.well, wellW, wellH, cell, state.time, still);
    if (state.slowLeft > 0 && state.ui === "play") {
      ctx.fillStyle = "rgba(92, 225, 255, 0.1)";
      ctx.fillRect(0, 0, wellW, wellH);
    } else if (state.amp > 0 && state.ui === "play") {
      ctx.fillStyle = "rgba(255, 193, 77, 0.08)";
      ctx.fillRect(0, 0, wellW, wellH);
    }

    const hidden = new Set();
    for (const cellRef of state.dies) hidden.add(`${cellRef.c},${cellRef.r}`);
    for (const move of state.fallMoves) hidden.add(`${move.c},${move.to}`);
    if (state.ui !== "menu") neighbours(ctx, state, cell, hidden);
    const charged = state.ui === "play" ? Chain.chargedCells(state) : new Set();

    if (state.ui === "menu") {
      const floating = [];
      for (let i = 0; i < ATTRACT.length; i++) {
        const spot = ATTRACT[i];
        const phase = state.time * (0.62 + (i % 4) * 0.08) + i * 0.85;
        const ox = still ? 0 : Math.cos(phase) * cell * 0.46;
        const oy = still ? 0 : Math.sin(phase * 1.31) * cell * 0.52;
        floating.push({ x: spot[0] * cell + ox, y: spot[1] * cell + oy, color: spot[2] });
      }
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(2, cell * 0.07);
      for (let i = 0; i < ATTRACT.length; i++) {
        for (let j = i + 1; j < ATTRACT.length; j++) {
          const a = ATTRACT[i];
          const b = ATTRACT[j];
          if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.2) continue;
          const left = floating[i];
          const right = floating[j];
          ctx.strokeStyle = Chain.hue(left.color).core;
          ctx.globalAlpha = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(state.time * 2.2 + i));
          ctx.beginPath();
          ctx.moveTo(left.x + cell / 2, left.y + cell / 2);
          ctx.lineTo(right.x + cell / 2, right.y + cell / 2);
          ctx.stroke();
        }
      }
      ctx.restore();
      floating.forEach((item, index) => {
        shard(ctx, item.x, item.y, cell, item.color, {
          live: true,
          spin: state.time * 0.85 + index,
          scale: 0.94 + Math.sin(state.time * 2.1 + index) * 0.08,
        });
      });
    }

    const landing = new Set();
    let ghostRows = 0;
    if (state.piece && state.ui === "play" && state.play === "control") {
      const dropped = Chain.dropPiece(state.grid, state.piece);
      ghostRows = dropped.rows;
      const preview = Chain.stamped(state.grid, dropped.piece);
      for (const group of Chain.findGroups(preview)) {
        for (const spot of group.cells) landing.add(`${spot.c},${spot.r}`);
      }
      if (ghostRows > 0) {
        link(ctx, Chain.worldCells(dropped.piece), cell, 0.28, 0);
        for (const spot of Chain.worldCells(dropped.piece)) {
          if (spot.y < 2) continue;
          shard(ctx, spot.x * cell, (spot.y - 2) * cell, cell, spot.color, {
            ghost: true,
            heavy: state.piece.heavy === true,
            hot: landing.has(`${spot.x},${spot.y}`),
          });
        }
      }
    }

    const dyingAt = new Map();
    for (const cellRef of state.dies) dyingAt.set(`${cellRef.c},${cellRef.r}`, cellRef);
    const fallingAt = new Map();
    for (const move of state.fallMoves) fallingAt.set(`${move.c},${move.to}`, move);

    for (let row = 0; row < Chain.ROWS; row++) {
      for (let col = 0; col < Chain.COLS; col++) {
        const value = state.grid[row][col];
        if (!value) continue;
        const move = fallingAt.get(`${col},${row}`);
        let drawRow = row;
        if (move && state.fallDur > 0) {
          const t = Math.min(1, state.fallT / state.fallDur);
          const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
          drawRow = move.from + (move.to - move.from) * eased;
        }
        if (drawRow < 1.8) continue;
        const x = col * cell;
        const y = (drawRow - 2) * cell;
        const dying = dyingAt.get(`${col},${row}`);
        if (dying) {
          const t = Math.min(1, dying.t);
          const scale = t < 0.28 ? 1 + t * 0.9 : Math.max(0.15, 1.25 - (t - 0.28) * 1.5);
          shard(ctx, x, y, cell, Chain.hueOf(dying.color), {
            heavy: Chain.isHeavy(dying.color),
            scale,
            alpha: Math.max(0, 1 - t * 0.9),
          });
          if (t < 0.2) {
            ctx.save();
            ctx.globalAlpha = (1 - t / 0.2) * 0.7;
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            ctx.arc(x + cell / 2, y + cell / 2, cell * 0.22, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else {
          const charge = charged.has(`${col},${row}`) ? 1 + Math.sin(state.time * 6 + col) * 0.08 : 1;
          const idle = still ? 1 : 1 + Math.sin(state.time * 1.5 + col * 0.6 + row * 0.4) * 0.04;
          shard(ctx, x, y, cell, Chain.hueOf(value), {
            heavy: Chain.isHeavy(value),
            hot: landing.has(`${col},${row}`),
            charged: charged.has(`${col},${row}`),
            scale: charge * idle,
            spin: still ? 0 : Math.sin(state.time * 0.85 + col * 0.7 + row) * 0.55,
            bob: still ? 0 : Math.sin(state.time * 1.7 + row * 0.45 + col) * cell * 0.045,
          });
        }
      }
    }

    if (state.piece && state.ui === "play" && state.play === "control") {
      const cells = Chain.worldCells(state.piece);
      const slideX = still ? 0 : state.drawX - state.piece.x;
      const fall = still ? 0 : state.fallFrac;
      const drawn = cells.map((item) => ({ ...item, x: item.x + slideX, y: item.y + fall }));
      if (!still && (Math.abs(slideX) > 0.012 || fall > 0.02)) {
        for (let trail = 2; trail >= 1; trail--) {
          const along = trail / 3;
          const tx = slideX * along;
          const ty = -Math.max(fall, Math.abs(slideX)) * 0.9 * along;
          for (const item of drawn) {
            const y = item.y + ty;
            if (y < 2) continue;
            shard(ctx, (item.x + tx) * cell, (y - 2) * cell, cell, item.color, {
              alpha: 0.22,
              scale: 0.86,
              live: true,
              heavy: state.piece.heavy === true,
              spin: state.time * 0.9 + item.color,
            });
          }
        }
      }
      link(ctx, drawn, cell, 0.9, still ? 0 : state.time * cell * 2.4);
      const age = state.time - state.born;
      const pop = age >= 0 && age < 0.18 ? Math.sin((age / 0.18) * Math.PI) * 0.16 : 0;
      for (let i = 0; i < drawn.length; i++) {
        const item = drawn[i];
        const home = cells[i];
        if (item.y < 2) continue;
        shard(ctx, item.x * cell, (item.y - 2) * cell, cell, item.color, {
          live: true,
          heavy: state.piece.heavy === true,
          scale: 1 + pop,
          spin: still ? 0 : state.time * 1.1 + item.x,
          bob: still ? 0 : Math.sin(state.time * 7 + item.x) * cell * 0.03,
          hot: ghostRows === 0 && landing.has(`${home.x},${home.y}`),
        });
      }
    }

    if (state.dies.length && !still) {
      let rowSum = 0;
      let colSum = 0;
      let peak = 0;
      for (const cellRef of state.dies) {
        rowSum += cellRef.r;
        colSum += cellRef.c;
        peak = Math.max(peak, Math.min(1, cellRef.t));
      }
      rowSum /= state.dies.length;
      colSum /= state.dies.length;
      ctx.save();
      ctx.beginPath();
      ctx.arc((colSum + 0.5) * cell, (rowSum - 2 + 0.5) * cell, cell * (0.3 + peak * 3.4), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,244,220,${(1 - peak) * 0.75})`;
      ctx.lineWidth = Math.max(2, cell * 0.08 * (1 - peak));
      ctx.stroke();
      ctx.restore();
    }

    if (state.landPulse > 0) {
      ctx.save();
      ctx.globalAlpha = state.landPulse * 0.4;
      ctx.fillStyle = "#fff";
      for (const spot of state.landed) {
        if (spot.y < 2 || dyingAt.has(`${spot.x},${spot.y}`)) continue;
        roundRect(ctx, spot.x * cell + 2, (spot.y - 2) * cell + 2, cell - 4, cell - 4, 6);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const particle of state.particles) {
      if (!particle.alive) continue;
      const hue = Chain.hue(Chain.hueOf(particle.color));
      const life = Math.max(0, particle.life / particle.max);
      const size = cell * particle.size * (0.45 + life);
      ctx.save();
      ctx.globalAlpha = life;
      ctx.translate(particle.c * cell, (particle.r - 2) * cell);
      ctx.fillStyle = hue.core;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.2, size * 0.55), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const lip = ctx.createLinearGradient(0, 0, 0, cell * 1.15);
    lip.addColorStop(0, "rgba(7,6,13,0.45)");
    lip.addColorStop(1, "rgba(7,6,13,0)");
    ctx.fillStyle = lip;
    ctx.fillRect(0, 0, wellW, cell * 1.15);
    if (state.danger && state.ui === "play") {
      ctx.strokeStyle = `rgba(255,93,122,${0.35 + 0.35 * (0.5 + 0.5 * Math.sin(state.time * 7))})`;
      ctx.lineWidth = Math.max(2, cell * 0.07);
      ctx.strokeRect(2, 2, wellW - 4, wellH - 4);
    }
    const flash = still ? 0 : Math.max(0, state.trauma - 0.55) * 0.28;
    if (flash > 0) {
      ctx.fillStyle = `rgba(255,244,220,${flash})`;
      ctx.fillRect(0, 0, wellW, wellH);
    }

    for (const item of state.popups) {
      const t = item.dur <= 0 ? 1 : item.t / item.dur;
      const alpha = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.max(13, Math.floor(cell * (item.text.length > 4 ? 0.42 : 0.5)))}px Syne, Outfit, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(7,6,13,0.82)";
      ctx.fillStyle = item.gold ? "#ffc14d" : "#f4f0e6";
      const x = item.c * cell;
      const y = (item.r - 2 - t * 1.05) * cell;
      ctx.strokeText(item.text, x, y);
      ctx.fillText(item.text, x, y);
      ctx.restore();
    }

    const chain = Chain.shownChain(state);
    if (chain > 1 && state.ui === "play") {
      const label = `${Chain.chainName(chain)} ×${chain}`;
      ctx.save();
      ctx.font = `800 ${Math.max(18, Math.floor(cell * 0.5))}px Syne, Outfit, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(7,6,13,0.78)";
      ctx.fillStyle = "#ffc14d";
      ctx.strokeText(label, wellW / 2, 10);
      ctx.fillText(label, wellW / 2, 10);
      ctx.restore();
    }
    ctx.restore();

    if (state.ui === "boot") {
      ctx.save();
      ctx.translate(originX + shakeX, originY + shakeY);
      const fade = still ? 1 : Math.min(1, Math.max(0, (state.bootT - 1.7) / 0.55));
      for (const spot of BOOT) {
        const arrive = still ? 1 : Math.min(1, Math.max(0, (state.bootT - spot.delay) / 0.42));
        const eased = 1 - (1 - arrive) ** 3;
        const target = (spot.row - 2) * cell;
        const y = -cell * 1.4 + (target + cell * 1.4) * eased;
        const shrink = 1 - fade * 0.85;
        const alpha = arrive <= 0 ? 0 : 1 - fade * 0.2;
        if (alpha <= 0.02) continue;
        shard(ctx, spot.col * cell, y, cell, spot.color, {
          live: true,
          alpha,
          scale: 0.92 * shrink,
          spin: state.bootT * 1.4 + spot.col,
          bob: still ? 0 : Math.sin(state.bootT * 3 + spot.col) * cell * 0.04 * (1 - fade),
        });
      }
      if (fade > 0.15) {
        ctx.globalAlpha = Math.min(1, fade) * 0.85;
        ctx.fillStyle = "rgba(255, 224, 138, 0.18)";
        ctx.fillRect(0, 0, wellW, wellH);
        ctx.globalAlpha = Math.min(1, (fade - 0.25) / 0.5);
        ctx.font = `800 ${Math.max(22, Math.floor(cell * 0.72))}px Syne, Outfit, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 7;
        ctx.strokeStyle = "rgba(7,6,13,0.88)";
        ctx.fillStyle = "#ffe08a";
        ctx.strokeText("CHAIN", wellW / 2, wellH * 0.42);
        ctx.fillText("CHAIN", wellW / 2, wellH * 0.42);
      }
      ctx.restore();
    }

    if (state.wildAlertT > 0 && state.ui === "play") {
      const pulse = still ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(state.wildAlertT * 14));
      ctx.save();
      ctx.translate(originX + shakeX, originY + shakeY);
      ctx.fillStyle = `rgba(80, 255, 140, ${0.16 * pulse})`;
      ctx.fillRect(0, 0, wellW, wellH);
      ctx.globalAlpha = pulse;
      const size = Math.max(22, Math.floor(cell * 0.7));
      ctx.font = `800 ${size}px Syne, Outfit, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#b8ffc8";
      banner(ctx, "WILD SHARDS", wellW / 2, wellH / 2 - size * 0.55, size);
      banner(ctx, "DROPPED", wellW / 2, wellH / 2 + size * 0.55, size);
      ctx.restore();
    }

    if (state.levelUpT > 0 && state.ui === "play") {
      const pulse = still ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(state.levelUpT * 12));
      ctx.save();
      ctx.translate(originX + shakeX, originY + shakeY);
      ctx.globalAlpha = pulse;
      ctx.font = `800 ${Math.max(20, Math.floor(cell * 0.62))}px Syne, Outfit, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(7,6,13,0.88)";
      ctx.fillStyle = "#ffc14d";
      ctx.strokeText("PLAYER UP", wellW / 2, wellH * 0.28);
      ctx.fillText("PLAYER UP", wellW / 2, wellH * 0.28);
      ctx.restore();
    }

    if (state.lastChanceT > 0 && state.ui === "play") {
      const pulse = still ? 1 : 0.4 + 0.6 * Math.abs(Math.sin(state.lastChanceT * 16));
      ctx.save();
      ctx.translate(originX + shakeX, originY + shakeY);
      ctx.fillStyle = `rgba(255, 64, 104, ${0.22 * pulse})`;
      ctx.fillRect(0, 0, wellW, wellH);
      ctx.globalAlpha = pulse;
      const size = Math.max(26, Math.floor(cell * 0.92));
      ctx.font = `800 ${size}px Syne, Outfit, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffe08a";
      banner(ctx, "LAST", wellW / 2, wellH / 2 - size * 0.55, size);
      banner(ctx, "CHANCE!", wellW / 2, wellH / 2 + size * 0.55, size);
      ctx.restore();
    }

    const ornament = Math.max(16, cell * 0.62);
    for (let i = 0; i < 8; i++) {
      const lane = i % 4;
      const side = i < 4 ? -1 : 1;
      const room = side < 0 ? originX - 8 : cssW - (originX + wellW) - 8;
      if (room < ornament * 0.65) continue;
      const travel = Math.max(0, room - ornament);
      const x = side < 0 ? 6 : originX + wellW + 6;
      const wander = still ? 0.5 : 0.5 + 0.5 * Math.cos(state.time * (0.36 + lane * 0.07) + i);
      const rise = still ? (lane + 0.5) / 4 : 0.5 + 0.5 * Math.sin(state.time * (0.42 + lane * 0.11) + lane * 1.6);
      shard(ctx, x + wander * travel, cssH * (0.1 + 0.76 * rise) - ornament / 2, ornament, (i % 4) + 1, {
        live: true,
        alpha: 0.92,
        spin: state.time * (0.7 + lane * 0.12) + i,
        scale: 0.86 + 0.14 * Math.sin(state.time * 1.5 + i),
      });
    }
    return cell;
  };

  Chain.drawPreview = function drawPreview(canvas, spec, dpr) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx || width < 4 || height < 4) return;
    const pixelW = Math.max(1, Math.floor(width * dpr));
    const pixelH = Math.max(1, Math.floor(height * dpr));
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const time = performance.now() / 1000;
    const wash = ctx.createRadialGradient(
      width * (0.35 + 0.2 * Math.sin(time * 0.8)),
      height * (0.4 + 0.18 * Math.cos(time * 0.7)),
      2,
      width / 2,
      height / 2,
      Math.max(width, height),
    );
    wash.addColorStop(0, "rgba(92,225,255,0.22)");
    wash.addColorStop(0.55, "rgba(176,140,255,0.08)");
    wash.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
    if (!spec) return;
    const cells = Chain.oriented(spec.shape, spec.a, spec.b, spec.variant);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const cell of cells) {
      minX = Math.min(minX, cell.x);
      maxX = Math.max(maxX, cell.x);
      minY = Math.min(minY, cell.y);
      maxY = Math.max(maxY, cell.y);
    }
    const cols = maxX - minX + 1;
    const rows = maxY - minY + 1;
    const size = Math.floor(Math.min((width - 10) / cols, (height - 10) / rows));
    if (size < 4) return;
    const ox = Math.floor((width - cols * size) / 2) - minX * size;
    const oy = Math.floor((height - rows * size) / 2) - minY * size;
    for (const cell of cells) {
      shard(ctx, ox + cell.x * size, oy + cell.y * size, size, cell.color, {
        live: true,
        heavy: spec.heavy === true,
        spin: time * 0.9 + cell.color,
        bob: Math.sin(time * 2.2 + cell.x + cell.y) * size * 0.06,
      });
    }
  };
})(window.Chain || (window.Chain = {}));
