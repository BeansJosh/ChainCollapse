(function (Chain) {
  function hash(n) {
    const value = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  function vignette(ctx, width, height) {
    const shade = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.2,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72,
    );
    shade.addColorStop(0, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,0.38)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }

  function paintBrick(ctx, width, height, cell) {
    ctx.fillStyle = "#3a2218";
    ctx.fillRect(0, 0, width, height);
    const brickH = Math.max(7, cell * 0.38);
    const brickW = Math.max(14, cell * 0.86);
    const gap = Math.max(2, cell * 0.07);
    let row = 0;
    for (let y = gap; y < height; y += brickH + gap, row++) {
      const offset = row % 2 === 0 ? 0 : brickW * 0.5;
      for (let x = -brickW + offset; x < width; x += brickW + gap) {
        const n = hash(row * 19 + Math.round(x));
        const span = Math.min(brickW, width - x);
        if (x + span <= 0 || span <= 1) continue;
        const left = Math.max(0, x);
        const drawW = x < 0 ? span + x : span;
        ctx.fillStyle = `rgb(${(132 + n * 58) | 0},${(48 + n * 28) | 0},${(34 + n * 12) | 0})`;
        ctx.fillRect(left, y, drawW, brickH);
        ctx.fillStyle = `rgba(255, 214, 180, ${0.06 + n * 0.1})`;
        ctx.fillRect(left, y, drawW, Math.max(1, brickH * 0.16));
        if (n > 0.86) {
          ctx.strokeStyle = "rgba(48, 18, 12, 0.7)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + brickW * 0.25, y + 2);
          ctx.lineTo(x + brickW * 0.72, y + brickH - 2);
          ctx.stroke();
        }
      }
    }
  }

  function paintEmber(ctx, width, height, cell, time) {
    const plank = width / 6;
    for (let i = 0; i < 6; i++) {
      const n = hash(i + 4);
      const gradient = ctx.createLinearGradient(i * plank, 0, (i + 1) * plank, 0);
      gradient.addColorStop(0, "#2a160c");
      gradient.addColorStop(0.18, `rgb(${108 + n * 36},${64 + n * 18},30)`);
      gradient.addColorStop(0.82, `rgb(${78 + n * 16},46,24)`);
      gradient.addColorStop(1, "#1c100a");
      ctx.fillStyle = gradient;
      ctx.fillRect(i * plank, 0, plank - 1, height);
      ctx.strokeStyle = "rgba(36, 16, 8, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let knot = 0; knot < 4; knot++) {
        const y = height * (0.12 + knot * 0.22 + n * 0.04);
        ctx.moveTo(i * plank + 4, y);
        ctx.bezierCurveTo(i * plank + plank * 0.35, y - 5, i * plank + plank * 0.65, y + 6, (i + 1) * plank - 4, y);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(42, 18, 8, 0.65)";
      ctx.beginPath();
      ctx.ellipse(i * plank + plank * (0.35 + n * 0.3), height * (0.18 + n * 0.55), plank * 0.1, cell * 0.16, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const soot = ctx.createLinearGradient(0, height * 0.48, 0, height);
    soot.addColorStop(0, "rgba(0,0,0,0)");
    soot.addColorStop(0.4, "rgba(20, 8, 2, 0.2)");
    soot.addColorStop(1, "rgba(48, 10, 0, 0.55)");
    ctx.fillStyle = soot;
    ctx.fillRect(0, height * 0.45, width, height * 0.55);
    const glow = ctx.createRadialGradient(width * 0.5, height, cell, width * 0.5, height, height * 0.42);
    glow.addColorStop(0, "rgba(255, 120, 30, 0.55)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, height * 0.4, width, height * 0.6);
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * (width / 8);
      const sway = Math.sin(time * 7 + i * 1.7) * cell * 0.22;
      const flame = cell * (1.15 + (i % 3) * 0.4) + sway;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255, 148, 32, 0.9)" : "rgba(255, 78, 16, 0.82)";
      ctx.beginPath();
      ctx.moveTo(x - cell * 0.28, height);
      ctx.quadraticCurveTo(x - cell * 0.08, height - flame * 0.62, x, height - flame);
      ctx.quadraticCurveTo(x + cell * 0.1, height - flame * 0.5, x + cell * 0.28, height);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 236, 170, 0.9)";
      ctx.beginPath();
      ctx.moveTo(x - cell * 0.1, height - 1);
      ctx.quadraticCurveTo(x, height - flame * 0.42, x + cell * 0.1, height - 1);
      ctx.fill();
    }
  }

  function paintMoss(ctx, width, height, cell) {
    ctx.fillStyle = "#1a2218";
    ctx.fillRect(0, 0, width, height);
    const brickH = Math.max(16, cell * 0.92);
    const brickW = Math.max(28, cell * 1.7);
    const gap = Math.max(2, cell * 0.08);
    let row = 0;
    for (let y = gap; y < height; y += brickH + gap, row++) {
      const offset = row % 2 === 0 ? 0 : brickW * 0.5;
      for (let x = -brickW + offset; x < width; x += brickW + gap) {
        const n = hash(row * 13 + Math.round(x * 0.5));
        const tone = 78 + n * 36;
        const left = Math.max(0, x);
        const span = Math.min(brickW, width - x) - Math.max(0, -x);
        if (span <= 1) continue;
        ctx.fillStyle = `rgb(${tone - 10},${tone + 8},${tone - 16})`;
        ctx.fillRect(left, y, span, brickH);
        ctx.fillStyle = `rgba(210, 220, 180, ${0.05 + n * 0.06})`;
        ctx.fillRect(left, y, span, 2);
      }
    }
    ctx.strokeStyle = "rgba(46, 110, 58, 0.85)";
    ctx.lineWidth = Math.max(2, cell * 0.09);
    ctx.lineCap = "round";
    const vines = [
      [cell * 0.2, 0, cell * 1.4, height * 0.72],
      [width - cell * 0.3, height * 0.05, width - cell * 1.6, height * 0.9],
      [width * 0.46, height * 0.15, width * 0.3, height],
    ];
    for (const [x0, y0, x1, y1] of vines) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2 + cell, (y0 + y1) / 2, x1, y1);
      ctx.stroke();
    }
    ctx.fillStyle = "#3d8f46";
    for (let i = 0; i < 18; i++) {
      const n = hash(i + 9);
      ctx.save();
      ctx.translate(n * width, hash(i * 3 + 2) * height);
      ctx.rotate(n * 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, cell * 0.22, cell * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "rgba(90, 140, 70, 0.45)";
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.arc(hash(i + 40) * width, hash(i + 80) * height, 1.6 + hash(i) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function paintSand(ctx, width, height, cell) {
    ctx.fillStyle = "#6a4a28";
    ctx.fillRect(0, 0, width, height);
    const brickH = Math.max(18, cell * 1.05);
    const brickW = Math.max(36, cell * 2.1);
    const gap = Math.max(2, cell * 0.07);
    let row = 0;
    for (let y = gap; y < height; y += brickH + gap, row++) {
      const offset = row % 2 === 0 ? 0 : brickW * 0.45;
      for (let x = -brickW + offset; x < width; x += brickW + gap) {
        const n = hash(row * 11 + Math.round(x));
        const left = Math.max(0, x);
        const span = Math.min(brickW, width - x) - Math.max(0, -x);
        if (span <= 1) continue;
        ctx.fillStyle = `rgb(${(196 + n * 36) | 0},${(150 + n * 28) | 0},${(86 + n * 16) | 0})`;
        ctx.fillRect(left, y, span, brickH);
        ctx.fillStyle = "rgba(255, 236, 200, 0.18)";
        ctx.fillRect(left, y, span, 2);
        ctx.fillStyle = "rgba(90, 56, 24, 0.2)";
        ctx.fillRect(left, y + brickH - 3, span, 3);
      }
    }
    const dune = ctx.createLinearGradient(0, height * 0.72, 0, height);
    dune.addColorStop(0, "rgba(212, 176, 110, 0)");
    dune.addColorStop(1, "rgba(196, 150, 80, 0.55)");
    ctx.fillStyle = dune;
    ctx.fillRect(0, height * 0.7, width, height * 0.3);
  }

  function paintTide(ctx, width, height, cell, time) {
    paintSand(ctx, width, height, cell);
    ctx.fillStyle = "rgba(8, 40, 58, 0.72)";
    ctx.fillRect(0, 0, width, height);
    ctx.lineWidth = Math.max(2, cell * 0.08);
    for (let band = 0; band < 6; band++) {
      const base = height * (0.12 + band * 0.15);
      ctx.strokeStyle = `rgba(150, 220, 255, ${0.12 + (band % 3) * 0.05})`;
      ctx.beginPath();
      for (let x = 0; x <= width; x += cell * 0.7) {
        const y = base + Math.sin(x * 0.04 + time * 0.9 + band) * cell * 0.28;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(220, 245, 255, 0.35)";
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc((hash(i + 2) * width + time * 12) % width, hash(i + 6) * height, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function paintIron(ctx, width, height, cell) {
    const steel = ctx.createLinearGradient(0, 0, 0, height);
    steel.addColorStop(0, "#2c333e");
    steel.addColorStop(1, "#12161c");
    ctx.fillStyle = steel;
    ctx.fillRect(0, 0, width, height);
    const plateW = cell * 2.15;
    const plateH = cell * 2.4;
    ctx.strokeStyle = "rgba(180, 190, 205, 0.28)";
    ctx.lineWidth = Math.max(2, cell * 0.08);
    let row = 0;
    for (let y = cell * 0.3; y < height; y += plateH, row++) {
      const offset = row % 2 ? plateW * 0.5 : 0;
      for (let x = -plateW + offset; x < width; x += plateW) {
        ctx.strokeRect(x + 3, y, plateW - 8, plateH - 8);
        ctx.fillStyle = "rgba(255,255,255,0.04)";
        ctx.fillRect(x + 4, y + 1, plateW - 10, 2);
        for (const [dx, dy] of [
          [10, 10],
          [plateW - 18, 10],
          [10, plateH - 18],
          [plateW - 18, plateH - 18],
        ]) {
          ctx.fillStyle = "#8b7355";
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, Math.max(1.6, cell * 0.07), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 230, 190, 0.55)";
          ctx.beginPath();
          ctx.arc(x + dx - 0.6, y + dy - 0.6, 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 28; i++) {
      const n = hash(i + 21);
      if (n < 0.55) continue;
      ctx.globalAlpha = 0.25 + n * 0.6;
      ctx.fillRect(hash(i + 3) * width, hash(i + 8) * height * 0.7, n > 0.85 ? 1.6 : 1, 1);
    }
    ctx.globalAlpha = 1;
    const lamp = ctx.createRadialGradient(width * 0.5, height * 0.22, cell * 0.2, width * 0.5, height * 0.22, cell * 1.5);
    lamp.addColorStop(0, "rgba(186, 220, 255, 0.85)");
    lamp.addColorStop(0.55, "rgba(80, 120, 170, 0.35)");
    lamp.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.22, cell * 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c4ccd6";
    ctx.lineWidth = Math.max(3, cell * 0.12);
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.22, cell * 1.55, 0, Math.PI * 2);
    ctx.stroke();
  }

  function paintRift(ctx, width, height, cell) {
    paintIron(ctx, width, height, cell);
    ctx.fillStyle = "rgba(8, 40, 44, 0.55)";
    ctx.fillRect(cell * 0.45, cell * 0.45, width - cell * 0.9, height - cell * 0.9);
    const pool = ctx.createRadialGradient(width * 0.5, height * 0.48, cell, width * 0.5, height * 0.5, height * 0.48);
    pool.addColorStop(0, "rgba(120, 255, 220, 0.22)");
    pool.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(190, 255, 236, 0.55)";
    ctx.lineWidth = Math.max(1.2, cell * 0.05);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      let x = width * (0.18 + (i % 3) * 0.28);
      let y = height * (0.08 + Math.floor(i / 3) * 0.4);
      ctx.moveTo(x, y);
      for (let step = 0; step < 5; step++) {
        x += Math.sin(i * 2.2 + step * 1.8) * cell * 0.7;
        y += height * 0.1;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function paintPrism(ctx, width, height) {
    const night = ctx.createLinearGradient(0, 0, 0, height);
    night.addColorStop(0, "#241438");
    night.addColorStop(1, "#100818");
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, width, height);
    const colW = width / 4;
    const rowH = height / 7;
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 4; col++) {
        const n = hash(row * 5 + col);
        const x = col * colW;
        const y = row * rowH;
        ctx.beginPath();
        ctx.moveTo(x, y + rowH);
        ctx.lineTo(x + colW * 0.5, y);
        ctx.lineTo(x + colW, y + rowH);
        ctx.closePath();
        ctx.fillStyle = n > 0.5 ? `rgba(190, 150, 255, ${0.16 + n * 0.2})` : `rgba(255, 140, 200, ${0.1 + n * 0.16})`;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 236, 255, 0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function paintNova(ctx, width, height, cell, time, still) {
    paintIron(ctx, width, height, cell);
    const pulse = 0.8 + (still ? 0 : 0.2 * (0.5 + 0.5 * Math.sin(time * 1.6)));
    const cx = width * 0.5;
    const cy = height * 0.46;
    const core = ctx.createRadialGradient(cx, cy, cell * 0.2, cx, cy, height * 0.36);
    core.addColorStop(0, `rgba(255, 236, 190, ${0.7 * pulse})`);
    core.addColorStop(0.28, `rgba(255, 140, 40, ${0.35 * pulse})`);
    core.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(210, 214, 222, 0.8)";
    ctx.lineWidth = Math.max(4, cell * 0.16);
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 2.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 196, 90, 0.75)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + time * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * cell * 2.7, cy + Math.sin(angle) * cell * 2.7);
      ctx.lineTo(cx + Math.cos(angle) * cell * 4.4, cy + Math.sin(angle) * cell * 4.4);
      ctx.stroke();
    }
  }

  function paintCrown(ctx, width, height, cell, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#1a1024");
    sky.addColorStop(1, "#07040c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    const cx = width * 0.5;
    const cy = height * 0.4;
    const radius = Math.min(width, height) * 0.2;
    ctx.lineWidth = Math.max(8, cell * 0.28);
    ctx.strokeStyle = "#3a342c";
    ctx.beginPath();
    ctx.arc(cx, cy, radius + cell * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(3, cell * 0.12);
    ctx.strokeStyle = "#ffc14d";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#07040c";
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const angle = time * 0.25 + (i / 8) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? "#ffc14d" : "#d7c4a2";
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(angle) * (radius + cell * 1.3),
        cy + Math.sin(angle) * (radius + cell * 1.3) * 0.7,
        cell * 0.12,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }

  function paintGlass(ctx, width, height, cell) {
    const frost = ctx.createLinearGradient(0, 0, 0, height);
    frost.addColorStop(0, "#d5e8f2");
    frost.addColorStop(1, "#8eacbc");
    ctx.fillStyle = frost;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = Math.max(2, cell * 0.08);
    const colW = width / 3;
    const rowH = height / 5;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.strokeRect(col * colW + 4, row * rowH + 4, colW - 8, rowH - 8);
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.beginPath();
        ctx.moveTo(col * colW + 8, row * rowH + 8);
        ctx.lineTo(col * colW + colW * 0.45, row * rowH + 8);
        ctx.lineTo(col * colW + 8, row * rowH + rowH * 0.4);
        ctx.fill();
      }
    }
    for (const [fx, fy, petal] of [
      [0.22, 0.3, "#f3b6d0"],
      [0.7, 0.62, "#f7c3d8"],
      [0.48, 0.18, "#fff"],
      [0.8, 0.28, "#e7f6c8"],
      [0.3, 0.74, "#f6d7e6"],
    ]) {
      const x = fx * width;
      const y = fy * height;
      ctx.fillStyle = petal;
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(angle) * cell * 0.22, y + Math.sin(angle) * cell * 0.22, cell * 0.16, cell * 0.1, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.arc(x, y, cell * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function lattice(ctx, width, height, cell, time, still, vert, horiz) {
    ctx.lineWidth = 1;
    for (let col = 1; col < 8; col++) {
      const alpha = still ? 0.07 : 0.045 + 0.07 * (0.5 + 0.5 * Math.sin(time * 0.9 + col * 0.55));
      ctx.strokeStyle = `rgba(${vert[0]}, ${vert[1]}, ${vert[2]}, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(col * cell + 0.5, 0);
      ctx.lineTo(col * cell + 0.5, height);
      ctx.stroke();
    }
    for (let row = 1; row < 14; row++) {
      const alpha = still ? 0.06 : 0.04 + 0.06 * (0.5 + 0.5 * Math.cos(time * 0.8 + row * 0.48));
      ctx.strokeStyle = `rgba(${horiz[0]}, ${horiz[1]}, ${horiz[2]}, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, row * cell + 0.5);
      ctx.lineTo(width, row * cell + 0.5);
      ctx.stroke();
    }
  }

  Chain.paintWell = function paintWell(ctx, id, width, height, cell, time, still) {
    const well = Chain.findWell(id);
    const clock = still ? 0 : time;
    ctx.save();
    if (well.id === "rift") paintRift(ctx, width, height, cell);
    else if (well.id === "tide") paintTide(ctx, width, height, cell, clock);
    else if (well.id === "prism") paintPrism(ctx, width, height);
    else if (well.id === "nova") paintNova(ctx, width, height, cell, clock, still);
    else if (well.id === "crown") paintCrown(ctx, width, height, cell, clock);
    else if (well.id === "ember") paintEmber(ctx, width, height, cell, clock);
    else if (well.id === "moss") paintMoss(ctx, width, height, cell);
    else if (well.id === "dune") paintSand(ctx, width, height, cell);
    else if (well.id === "ink") paintIron(ctx, width, height, cell);
    else if (well.id === "glass") paintGlass(ctx, width, height, cell);
    else paintBrick(ctx, width, height, cell);
    vignette(ctx, width, height);
    ctx.restore();
    lattice(ctx, width, height, cell, time, still, well.vert, well.horiz);
    return well;
  };
})(window.Chain || (window.Chain = {}));
