(function (Chain) {
  function blankInput() {
    return {
      left: false,
      right: false,
      soft: false,
      drag: false,
      rotate: 0,
      hard: 0,
      nudge: 0,
      start: false,
      pause: false,
      resume: false,
      reward: false,
      rewardCancel: false,
      upgrade: 0,
      draftSkip: false,
      wipe: false,
      raze: false,
    };
  }

  function freshParticle() {
    return { c: 0, r: 0, vc: 0, vr: 0, life: 0, max: 1, color: 1, size: 0.15, alive: false };
  }

  function popup(text, row, col, dur, gold) {
    return { text, r: row, c: col, t: 0, dur, gold: !!gold };
  }

  function refillBag(bag) {
    const tiles = Chain.BAG.slice();
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const swap = tiles[i];
      tiles[i] = tiles[j];
      tiles[j] = swap;
    }
    bag.push(...tiles);
  }

  function careerWildChance(state) {
    let chance = Chain.wildChance(state.career.luck);
    if (state.mode === "career" && state.daily === "wild") {
      chance = Math.min(0.32, chance + Chain.WILD_DAILY);
    }
    return chance;
  }

  function deal(state) {
    const forcedWild = state.forceWild;
    state.forceWild = false;
    const forcedHeavy = state.forceHeavy;
    state.forceHeavy = false;
    if (state.mode === "career" && (forcedWild || Math.random() < careerWildChance(state))) {
      return { shape: 2, a: 5, b: 5, variant: 0, heavy: false };
    }
    if (state.shapeBag.length === 0) refillBag(state.shapeBag);
    const shape = state.shapeBag.pop();
    let primary = 1 + Math.floor(Math.random() * 4);
    if (primary === state.lastPrimary) primary = (primary % 4) + 1;
    state.lastPrimary = primary;
    let secondary = 1 + Math.floor(Math.random() * 4);
    while (secondary === primary) secondary = 1 + Math.floor(Math.random() * 4);
    const variant = Math.floor(Math.random() * 6);
    const heavyChance = state.daily === "heavy" ? Chain.HEAVY_RAIN : Chain.HEAVY_CHANCE;
    return { shape, a: primary, b: secondary, variant, heavy: forcedHeavy || Math.random() < heavyChance };
  }

  function fillQueue(state) {
    while (state.queue.length < 2) state.queue.push(deal(state));
  }

  function createState() {
    const state = {
      grid: Chain.emptyGrid(),
      piece: null,
      queue: [],
      shapeBag: [],
      lastPrimary: 0,
      ui: "menu",
      play: "control",
      score: 0,
      best: 0,
      level: 1,
      cleared: 0,
      chain: 0,
      displayChain: 0,
      chainShow: 0,
      peakChain: 0,
      continuesUsed: 0,
      fallAcc: 0,
      fallFrac: 0,
      drawX: 0,
      lockAcc: 0,
      lockResets: 0,
      grounded: false,
      dasDir: 0,
      dasAcc: 0,
      dasOn: false,
      trauma: 0,
      hitstop: 0,
      time: 0,
      rewardT: 0,
      dies: [],
      fallT: 0,
      fallDur: 0.16,
      fallMoves: [],
      particles: Array.from({ length: 280 }, freshParticle),
      popups: [],
      events: [],
      danger: false,
      landPulse: 0,
      landed: [],
      hudRev: 1,
      soundOn: true,
      shakeOn: true,
      attractAcc: 0,
      actions: 0,
      born: 0,
      slowLeft: 0,
      amp: 0,
      lastChanceUsed: false,
      lastChanceT: 0,
      mode: "arcade",
      career: Chain.blankCareer(),
      xpNoted: 0,
      waySlowMul: 2.15,
      chainSlowLeft: 0,
      chainSlowMul: 1,
      wildSlowLeft: 0,
      wildAlertT: 0,
      levelUpT: 0,
      bootT: 0,
      paidDraft: false,
      forceWild: false,
      forceHeavy: false,
      xpMult: 1,
      razesUsed: 0,
      daily: Chain.dailyFor(Chain.dateKey()).kind,
      dayKey: Chain.dateKey(),
      todayBest: 0,
      yesterdayBest: 0,
      dayBeat: false,
      calmLeft: 0,
      heavySeen: false,
    };
    fillQueue(state);
    return state;
  }

  function markDanger(state) {
    let top = Chain.ROWS;
    for (let row = 0; row < Chain.ROWS; row++) {
      if (state.grid[row].some((cell) => cell !== 0)) {
        top = row;
        break;
      }
    }
    state.danger = top <= 5;
  }

  function burst(state, cells, count, speed) {
    for (const cell of cells) {
      for (let n = 0; n < count; n++) {
        const particle = state.particles.find((item) => !item.alive);
        if (!particle) return;
        const angle = Math.random() * Math.PI * 2;
        const kick = speed * (0.45 + Math.random());
        particle.alive = true;
        particle.c = cell.c + 0.5;
        particle.r = cell.r + 0.5;
        particle.vc = Math.cos(angle) * kick;
        particle.vr = Math.sin(angle) * kick - 0.6;
        particle.life = 0.32 + Math.random() * 0.28;
        particle.max = particle.life;
        particle.color = cell.color;
        particle.size = 0.1 + Math.random() * 0.16;
      }
    }
  }

  function tickFx(state, dt) {
    for (const particle of state.particles) {
      if (!particle.alive) continue;
      particle.c += particle.vc * dt;
      particle.r += particle.vr * dt;
      particle.vr += 9 * dt;
      particle.life -= dt;
      if (particle.life <= 0) particle.alive = false;
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const item = state.popups[i];
      item.t += dt;
      if (item.t >= item.dur) state.popups.splice(i, 1);
    }
  }

  function adopt(state, piece) {
    state.piece = piece;
    state.born = state.time;
    state.drawX = piece.x;
    state.fallFrac = 0;
    state.play = "control";
    state.fallAcc = 0;
    state.lockAcc = 0;
    state.lockResets = 0;
    state.grounded = false;
    state.dasDir = 0;
    state.dasAcc = 0;
    state.dasOn = false;
    if (piece.heavy && !state.heavySeen) {
      state.heavySeen = true;
      state.popups.push(popup("HEAVY", 5, 4, 0.9, true));
    }
  }

  function seal(state) {
    state.piece = null;
    state.ui = state.continuesUsed < 2 ? "draft" : "over";
    state.events.push({ type: "over" });
  }

  function slowMul(state) {
    let mul = 1;
    if (state.slowLeft > 0) mul = Math.max(mul, state.waySlowMul);
    if (state.chainSlowLeft > 0) mul = Math.max(mul, state.chainSlowMul);
    if (state.wildSlowLeft > 0) mul = Math.max(mul, 2.25);
    if (state.calmLeft > 0) mul = Math.max(mul, Chain.CALM_SLOW);
    return mul;
  }

  function rollCalendar(state, date = new Date()) {
    if (Chain.dateKey(date) === state.dayKey) return false;
    const next = Chain.rollDay(
      { key: state.dayKey, todayBest: state.todayBest, yesterdayBest: state.yesterdayBest },
      date,
    );
    state.dayKey = next.key;
    state.todayBest = next.todayBest;
    state.yesterdayBest = next.yesterdayBest;
    state.daily = Chain.dailyFor(next.key).kind;
    state.dayBeat = false;
    return true;
  }

  function noteDay(state) {
    rollCalendar(state);
    const result = Chain.beatYesterday(state.todayBest, state.yesterdayBest, state.score);
    state.todayBest = result.todayBest;
    if (result.beat && !state.dayBeat) {
      state.dayBeat = true;
      state.popups.push(popup("BEAT YESTERDAY", 5, 4, 1.15, true));
      state.events.push({ type: "coins" });
    }
  }

  function noteSpark(state) {
    if (state.mode !== "career") return;
    const gift = Chain.firstSpark(state.career);
    if (!gift) return;
    state.popups.push(popup("FIRST SPARK", 8, 4, 1.35, true));
    state.popups.push(popup(gift === "raze" ? "FREE RAZE" : "+150 GOLD", 10, 4, 1.2, true));
    state.events.push({ type: "coins" });
    state.trauma = Math.min(1, state.trauma + 0.35);
  }

  function bankScore(state) {
    if (state.score > state.best) state.best = state.score;
    noteDay(state);
    if (state.mode !== "career") return;
    if (state.score > state.career.best) state.career.best = state.score;
    const gained = state.score - state.xpNoted;
    if (gained <= 0) return;
    state.xpNoted = state.score;
    const before = state.career.level;
    const amount = state.xpMult > 1 ? Math.round(gained * state.xpMult) : gained;
    const levels = Chain.grantXp(state.career, amount);
    const unlocked = Chain.wellsUnlocked(before, state.career.level);
    if (unlocked.length === 1) {
      state.popups.push(popup(unlocked[0].name.toUpperCase(), 9, 4, 1.4, true));
    } else if (unlocked.length > 1) {
      state.popups.push(popup("NEW WELLS", 9, 4, 1.4, true));
    }
    if (levels > 0) {
      state.levelUpT = 1.7;
      state.popups.push(popup(`PLAYER ${state.career.level}`, 7, 4, 1.25, true));
      state.events.push({ type: "levelup" });
      state.trauma = Math.min(1, state.trauma + 0.45);
    }
    noteSpark(state);
  }

  function announceWild(state) {
    state.wildAlertT = 2.3;
    state.wildSlowLeft = Math.max(state.wildSlowLeft, 5);
    state.events.push({ type: "wild" });
    state.popups.push(popup("WILD SHARDS", 6, 4, 1.3, true));
    state.trauma = Math.min(1, state.trauma + 0.4);
  }

  function spawnNext(state) {
    fillQueue(state);
    const spec = state.queue.shift();
    fillQueue(state);
    const wild = spec.a === 5 && spec.b === 5;
    const piece = Chain.spawnPiece(spec);
    if (Chain.fits(state.grid, piece)) {
      if (wild) announceWild(state);
      adopt(state, piece);
      return;
    }
    if (state.continuesUsed < 2) {
      seal(state);
      return;
    }
    if (!state.lastChanceUsed) {
      state.lastChanceUsed = true;
      const cleared = [];
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const color = state.grid[row][col];
          if (color) cleared.push({ r: row, c: col, color });
        }
      }
      burst(state, cleared, 2, 3.2);
      clearTop(state);
      state.lastChanceT = 1.45;
      state.trauma = 1;
      state.hitstop = 0.22;
      state.popups.push(popup("LAST CHANCE!", 8, 4, 1.3, true));
      state.events.push({ type: "lastchance" });
      if (Chain.fits(state.grid, piece)) {
        if (wild) announceWild(state);
        adopt(state, piece);
        return;
      }
    }
    seal(state);
  }

  function finishChain(state) {
    if (state.chain > 0 && Chain.isEmpty(state.grid)) {
      let bonus = Chain.ALL_CLEAR;
      if (state.mode === "career") bonus = Math.round(Chain.ALL_CLEAR * Chain.intensityPay(state.career.intensity));
      state.score += bonus;
      state.displayChain = Math.max(state.displayChain, state.chain);
      state.chainShow = 1.15;
      state.trauma = Math.min(1, state.trauma + 0.85);
      state.events.push({ type: "allclear" });
      state.popups.push(popup("VOID", 10, 4, 0.9, true));
      burst(
        state,
        [1, 2, 3, 4].map((color) => ({ r: 12, c: 3.5, color })),
        10,
        4.2,
      );
    } else if (state.chain > 0) {
      state.displayChain = state.chain;
      state.chainShow = 0.95;
    }
    bankScore(state);
    state.chain = 0;
    state.level = Chain.gameLevel(state.cleared);
    markDanger(state);
    spawnNext(state);
  }

  function resolveMatches(state) {
    const groups = Chain.findGroups(state.grid);
    if (!groups.length) {
      finishChain(state);
      return;
    }
    state.chain += 1;
    if (state.chain > state.peakChain) state.peakChain = state.chain;
    state.displayChain = state.chain;
    state.chainShow = 1.2;
    const amp = state.amp > 0 ? 3 : 1;
    if (state.amp > 0) state.amp = 0;
    const dying = [];
    let sumRow = 0;
    let sumCol = 0;
    let count = 0;
    for (const group of groups) {
      let points = Chain.groupScore(group.cells.length, state.chain) * amp;
      let wilds = 0;
      let heavies = 0;
      let rowSum = 0;
      let colSum = 0;
      for (const cell of group.cells) {
        const value = state.grid[cell.r][cell.c];
        if (Chain.hueOf(value) === 5) wilds += 1;
        if (Chain.isHeavy(value)) heavies += 1;
        dying.push({ r: cell.r, c: cell.c, color: value, t: 0 });
        rowSum += cell.r;
        colSum += cell.c;
        sumRow += cell.r;
        sumCol += cell.c;
        count += 1;
      }
      if (state.mode === "career" && (state.chain >= 3 || wilds > 0)) {
        points = Math.round(points * Chain.intensityPay(state.career.intensity));
      }
      if (heavies > 0) points = Math.round(points * Chain.HEAVY_PAY);
      state.score += points;
      state.cleared += group.cells.length;
      state.popups.push(
        popup(String(points), rowSum / group.cells.length, colSum / group.cells.length, 0.7, state.chain > 1 || wilds > 0 || heavies > 0),
      );
    }
    bankScore(state);
    state.level = Chain.gameLevel(state.cleared);
    if (state.mode === "career") {
      let gold = Chain.chainGold(state.chain) * (state.daily === "gold" ? 2 : 1);
      if (gold > 0) {
        state.career.coins += gold;
        state.events.push({ type: "coins" });
        state.popups.push(popup(`+${gold} GOLD`, 4.4, 4, 0.85, true));
      }
      if (state.chain >= 3) {
        const slow = Chain.chainSlow(state.career.speed);
        if (slow.secs > 0) {
          state.chainSlowLeft = Math.max(state.chainSlowLeft, slow.secs);
          state.chainSlowMul = Math.max(state.chainSlowMul, slow.mult);
        }
      }
    }
    state.dies = dying;
    state.play = "dying";
    state.piece = null;
    state.hitstop = state.chain >= 3 ? 0.075 : state.chain === 2 ? 0.055 : 0.04;
    state.trauma = Math.min(1, state.trauma + (state.chain >= 3 ? 0.72 : state.chain === 2 ? 0.48 : 0.32));
    state.events.push({ type: "clear", chain: state.chain });
    burst(
      state,
      dying.map((cell) => ({ r: cell.r, c: cell.c, color: cell.color })),
      state.chain >= 3 ? 9 : 6,
      state.chain >= 3 ? 4.4 : 3.2,
    );
    if (count && state.chain > 1) {
      state.popups.push(
        popup(Chain.chainName(state.chain), sumRow / count - 1.1, sumCol / count, 0.9, true),
      );
    }
    if (amp > 1 && count) {
      state.popups.push(popup("AMP", sumRow / count - 2.2, sumCol / count, 0.9, true));
    }
    markDanger(state);
  }

  function lock(state) {
    const piece = state.piece;
    if (!piece) return;
    Chain.stamp(state.grid, piece);
    state.landed = Chain.worldCells(piece).map((cell) => ({ x: cell.x, y: cell.y }));
    state.landPulse = 1;
    state.piece = null;
    state.events.push({ type: "lock" });
    state.chain = 0;
    burst(
      state,
      state.landed.map((cell) => ({ r: cell.y, c: cell.x, color: 3 })),
      2,
      1.4,
    );
    resolveMatches(state);
  }

  function afterMove(state) {
    state.grounded = !!(
      state.piece && !Chain.fits(state.grid, { ...state.piece, y: state.piece.y + 1 })
    );
    if (state.grounded && state.lockResets < Chain.LOCK_RESETS) {
      state.lockAcc = 0;
      state.lockResets += 1;
    }
    state.events.push({ type: "shift" });
    state.actions += 1;
  }

  function nudge(state, dir) {
    if (!state.piece || !dir) return;
    const moved = { ...state.piece, x: state.piece.x + dir };
    if (!Chain.fits(state.grid, moved)) return;
    state.piece = moved;
    afterMove(state);
  }

  function dragTo(state, targetX) {
    if (state.ui !== "play" || state.play !== "control" || !state.piece) return;
    const from = state.piece.x;
    const moved = Chain.slide(state.grid, state.piece, targetX);
    if (moved.x === from) return;
    state.piece = moved;
    afterMove(state);
  }

  function clearTop(state) {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) state.grid[row][col] = 0;
    }
    state.grid = Chain.collapse(state.grid).grid;
  }

  function resumeAfterSave(state) {
    state.continuesUsed += 1;
    state.ui = "play";
    state.chain = 0;
    state.hitstop = 0;
    state.dies = [];
    state.fallMoves = [];
    state.danger = false;
    markDanger(state);
    spawnNext(state);
    state.events.push({ type: "continue" });
    state.trauma = Math.min(1, state.trauma + 0.45);
  }

  function holdStill(state) {
    clearTop(state);
    resumeAfterSave(state);
  }

  function chooseSlow(state) {
    clearTop(state);
    const slow = Chain.waySlow(state.mode === "career" ? state.career.speed : 0);
    state.slowLeft = slow.secs;
    state.waySlowMul = slow.mult;
    resumeAfterSave(state);
  }

  function chooseRaze(state) {
    const cells = [];
    let count = 0;
    for (let row = 0; row < Chain.ROWS; row++) {
      for (let col = 0; col < Chain.COLS; col++) {
        const color = state.grid[row][col];
        if (!color) continue;
        count += 1;
        cells.push({ r: row, c: col, color });
      }
    }
    const points = count * Chain.CRYSTAL_PAY;
    state.score += points;
    bankScore(state);
    burst(state, cells, 1, 3.4);
    state.grid = Chain.emptyGrid();
    state.popups.push(popup(points > 0 ? `RAZE +${points}` : "RAZE", 8, 4, 1.1, true));
    resumeAfterSave(state);
  }

  function chooseAmp(state) {
    clearTop(state);
    state.amp = 1;
    resumeAfterSave(state);
  }

  function razeWell(state, fromBank) {
    if (state.mode !== "career" || state.razesUsed >= 1) return false;
    if (fromBank && state.career.razes <= 0) return false;
    const dying = new Set(state.dies.map((cell) => `${cell.r},${cell.c}`));
    const cells = [];
    let left = 0;
    for (let row = 0; row < Chain.ROWS; row++) {
      for (let col = 0; col < Chain.COLS; col++) {
        const color = state.grid[row][col];
        if (!color) continue;
        cells.push({ r: row, c: col, color });
        if (!dying.has(`${row},${col}`)) left += 1;
      }
    }
    if (left === 0 && dying.size === 0) return false;
    if (fromBank) state.career.razes -= 1;
    state.razesUsed += 1;
    const points = left * Chain.CRYSTAL_PAY;
    state.score += points;
    bankScore(state);
    burst(state, cells, 2, 3.8);
    state.grid = Chain.emptyGrid();
    state.piece = null;
    state.dies = [];
    state.fallMoves = [];
    state.chain = 0;
    state.ui = "play";
    state.play = "control";
    state.popups.push(popup(points > 0 ? `RAZE +${points}` : "RAZE", 8, 4, 1.1, true));
    state.events.push({ type: "raze" });
    state.trauma = 1;
    state.hitstop = 0.16;
    markDanger(state);
    spawnNext(state);
    return true;
  }

  function useRaze(state) {
    if (state.mode !== "career" || state.career.razes <= 0) return false;
    if (state.ui === "over") {
      if (state.continuesUsed < 2) return false;
      return razeWell(state, true);
    }
    if (state.ui === "play") return razeWell(state, true);
    return false;
  }

  function buyRazeNow(state) {
    if (state.mode !== "career" || state.ui !== "over" || state.continuesUsed < 2) return false;
    if (state.career.razes > 0) return useRaze(state);
    if (state.career.coins < 100) return false;
    state.career.coins -= 100;
    if (razeWell(state, false)) return true;
    state.career.coins += 100;
    return false;
  }

  function toMenu(state) {
    state.ui = "menu";
    state.piece = null;
    state.play = "control";
    state.dies = [];
    state.fallMoves = [];
    state.paidDraft = false;
    state.hitstop = 0;
  }

  function useBoost(state) {
    if (state.mode !== "career" || state.xpMult > 1) return false;
    if (state.ui !== "play" && state.ui !== "pause") return false;
    if (state.career.boosts <= 0) return false;
    state.career.boosts -= 1;
    if (state.career.boosts <= 0) state.career.boostArmed = false;
    state.xpMult = 2;
    state.popups.push(popup("XP ×2", 6, 4, 1.3, true));
    return true;
  }

  function useWipe(state) {
    if (state.mode !== "career" || state.career.wipeouts <= 0 || state.ui !== "play") return false;
    const dying = new Set(state.dies.map((cell) => `${cell.r},${cell.c}`));
    const cells = [];
    let left = 0;
    for (let row = 0; row < Chain.ROWS; row++) {
      for (let col = 0; col < Chain.COLS; col++) {
        const color = state.grid[row][col];
        if (!color) continue;
        cells.push({ r: row, c: col, color });
        if (!dying.has(`${row},${col}`)) left += 1;
      }
    }
    if (left === 0 && dying.size === 0) return false;
    state.career.wipeouts -= 1;
    const points = left * Chain.WIPE_PAY;
    state.score += points;
    bankScore(state);
    burst(state, cells, 2, 3.6);
    state.grid = Chain.emptyGrid();
    state.piece = null;
    state.dies = [];
    state.fallMoves = [];
    state.chain = 0;
    state.play = "control";
    state.popups.push(popup(points > 0 ? `WIPE +${points}` : "WIPE", 8, 4, 1.05, true));
    state.events.push({ type: "wipe" });
    state.trauma = 1;
    state.hitstop = 0.14;
    markDanger(state);
    spawnNext(state);
    return true;
  }

  function resetQueue(state) {
    state.queue = [];
    state.shapeBag = [];
    fillQueue(state);
  }

  function beginRun(state, keepQueue) {
    state.grid = Chain.emptyGrid();
    state.piece = null;
    if (!keepQueue) {
      state.queue = [];
      state.shapeBag = [];
    }
    state.score = 0;
    state.level = 1;
    state.cleared = 0;
    state.chain = 0;
    state.displayChain = 0;
    state.chainShow = 0;
    state.peakChain = 0;
    state.continuesUsed = 0;
    state.fallAcc = 0;
    state.fallFrac = 0;
    state.lockAcc = 0;
    state.lockResets = 0;
    state.grounded = false;
    state.dasDir = 0;
    state.dasAcc = 0;
    state.dasOn = false;
    state.dies = [];
    state.fallMoves = [];
    state.popups = [];
    state.landed = [];
    state.landPulse = 0;
    state.danger = false;
    state.hitstop = 0;
    state.trauma = 0;
    state.actions = 0;
    state.play = "control";
    state.ui = "play";
    state.slowLeft = 0;
    state.amp = 0;
    state.lastChanceUsed = false;
    state.lastChanceT = 0;
    state.xpNoted = 0;
    state.wildSlowLeft = 0;
    state.chainSlowLeft = 0;
    state.chainSlowMul = 1;
    state.wildAlertT = 0;
    state.levelUpT = 0;
    state.paidDraft = false;
    state.forceWild = false;
    state.forceHeavy = false;
    state.xpMult = 1;
    state.razesUsed = 0;
    state.calmLeft = 0;
    state.heavySeen = false;
    state.waySlowMul = Chain.waySlow(state.mode === "career" ? state.career.speed : 0).mult;
    for (const particle of state.particles) particle.alive = false;
    fillQueue(state);
    spawnNext(state);
    state.events.push({ type: "start" });
    if (state.mode === "career") {
      state.career.runs += 1;
      if (state.career.boostArmed && state.career.boosts > 0) {
        state.career.boosts -= 1;
        state.career.boostArmed = false;
        state.xpMult = 2;
        state.popups.push(popup("XP ×2", 6, 4, 1.3, true));
      }
      if (state.daily === "calm") state.calmLeft = Chain.CALM_SECONDS;
    }
    noteSpark(state);
  }

  function buyWayBack(state) {
    if (state.mode !== "career" || state.ui !== "over" || state.career.coins < 100) return false;
    state.career.coins -= 100;
    state.paidDraft = true;
    state.ui = "draft";
    state.events.push({ type: "continue" });
    return true;
  }

  function control(state, input, dt) {
    if (!state.piece) return;
    let used = 0;
    while (input.nudge !== 0 && used < 6) {
      const dir = Math.sign(input.nudge);
      nudge(state, dir);
      input.nudge -= dir;
      used += 1;
    }
    for (used = 0; state.piece && input.rotate !== 0 && used < 4; ) {
      const dir = input.rotate > 0 ? 1 : -1;
      const turned = Chain.rotate(state.grid, state.piece, dir);
      if (turned) {
        state.piece = turned;
        afterMove(state);
        state.events.push({ type: "rotate" });
      }
      input.rotate -= dir;
      used += 1;
    }
    if (!input.drag && state.piece && state.play === "control") {
      const dir = input.left && !input.right ? -1 : input.right && !input.left ? 1 : 0;
      if (dir === 0) {
        state.dasDir = 0;
        state.dasOn = false;
        state.dasAcc = 0;
      } else if (dir !== state.dasDir) {
        state.dasDir = dir;
        state.dasOn = false;
        state.dasAcc = 0;
      } else {
        state.dasAcc += dt;
        const wait = state.dasOn ? Chain.DAS_REPEAT : Chain.DAS_DELAY;
        if (state.dasAcc >= wait) {
          state.dasAcc = 0;
          state.dasOn = true;
          nudge(state, dir);
        }
      }
    }
    if (!state.piece || state.play !== "control") return;
    if (input.hard > 0) {
      input.hard = 0;
      const dropped = Chain.dropPiece(state.grid, state.piece);
      state.piece = dropped.piece;
      state.score += dropped.rows * 2;
      bankScore(state);
      lock(state);
      return;
    }
    const heavy = state.piece && state.piece.heavy ? Chain.HEAVY_FALL : 1;
    const interval = Chain.fallInterval(state.level) * (input.soft ? 0.065 : 1) * slowMul(state) * heavy;
    let steps = 0;
    while (state.piece && state.play === "control" && steps < 3) {
      const piece = state.piece;
      const down = { ...piece, y: piece.y + 1 };
      if (!Chain.fits(state.grid, down)) {
        state.grounded = true;
        state.fallAcc = 0;
        state.lockAcc += dt;
        if (state.lockAcc >= Chain.LOCK_DELAY) lock(state);
        break;
      }
      state.grounded = false;
      state.lockAcc = 0;
      state.fallAcc += steps === 0 ? dt : 0;
      if (state.fallAcc < interval) break;
      state.fallAcc -= interval;
      state.piece = down;
      if (input.soft) {
        state.score += 1;
        bankScore(state);
      }
      steps += 1;
    }
    if (state.piece && state.play === "control") {
      state.fallFrac = state.grounded ? 0 : Math.min(1, state.fallAcc / Math.max(0.05, interval));
      const target = state.piece.x;
      state.drawX += (target - state.drawX) * (1 - Math.exp(-dt * 22));
      if (Math.abs(state.drawX - target) < 0.003) state.drawX = target;
    }
  }

  function leaveBoot(state) {
    if (state.ui !== "boot") return false;
    state.ui = "menu";
    state.bootT = 99;
    state.hudRev += 1;
    return true;
  }

  function step(state, input, dt) {
    const rolled = rollCalendar(state);
    if (rolled) state.hudRev += 1;
    const start = input.start;
    const pause = input.pause;
    const resume = input.resume;
    const reward = input.reward;
    const rewardCancel = input.rewardCancel;
    const upgrade = input.upgrade;
    const draftSkip = input.draftSkip;
    const wipe = input.wipe;
    const raze = input.raze;
    input.start = false;
    input.pause = false;
    input.resume = false;
    input.reward = false;
    input.rewardCancel = false;
    input.upgrade = 0;
    input.draftSkip = false;
    input.wipe = false;
    input.raze = false;

    let dirty = false;
    const touch = () => {
      dirty = true;
    };

    if (state.ui === "boot") {
      state.bootT += dt;
      state.time += dt;
      return;
    }
    if (start && state.ui !== "play" && state.ui !== "reward") {
      beginRun(state, state.ui === "menu" && state.queue.length > 0);
      touch();
      state.hudRev += 1;
      return;
    }
    if (pause && state.ui === "play") {
      state.ui = "pause";
      touch();
    }
    if (resume && state.ui === "pause") {
      state.ui = "play";
      touch();
    }
    if (reward && (state.ui === "over" || state.ui === "draft") && (state.continuesUsed < 2 || state.paidDraft)) {
      state.paidDraft = false;
      state.ui = "reward";
      state.rewardT = 0;
      touch();
    }
    if (rewardCancel && state.ui === "reward") {
      state.continuesUsed += 1;
      state.ui = "over";
      touch();
    }
    if (state.ui === "draft" && upgrade) {
      state.paidDraft = false;
      if (upgrade === 1) chooseSlow(state);
      else if (upgrade === 2) chooseRaze(state);
      else if (upgrade === 3) chooseAmp(state);
      touch();
      state.hudRev += 1;
      return;
    }
    if (draftSkip && state.ui === "draft") {
      if (state.paidDraft) {
        state.paidDraft = false;
        state.career.coins += 100;
      }
      state.ui = "over";
      touch();
      state.hudRev += 1;
      return;
    }

    state.time += dt;
    if (state.ui !== "pause") {
      state.trauma = Math.max(0, state.trauma - dt * 1.7);
      if (state.landPulse > 0) state.landPulse = Math.max(0, state.landPulse - dt * 6);
      if (state.chainShow > 0) {
        state.chainShow -= dt;
        if (state.chainShow <= 0) touch();
      }
    }
    if (state.ui === "menu") {
      state.attractAcc += dt;
      if (state.attractAcc > 0.22) {
        state.attractAcc = 0;
        burst(
          state,
          [{ r: 2 + Math.random() * 14, c: Math.random() * 8, color: 1 + Math.floor(Math.random() * 4) }],
          1,
          1.2,
        );
      }
      tickFx(state, dt);
      if (dirty) state.hudRev += 1;
      return;
    }
    if (state.ui === "pause" || state.ui === "over" || state.ui === "draft") {
      tickFx(state, dt * 0.35);
      if (dirty) state.hudRev += 1;
      return;
    }
    if (state.ui === "reward") {
      state.rewardT += dt;
      tickFx(state, dt);
      if (state.rewardT >= 4.2) holdStill(state);
      touch();
      state.hudRev += 1;
      return;
    }

    tickFx(state, dt);
    if (state.slowLeft > 0) state.slowLeft = Math.max(0, state.slowLeft - dt);
    if (state.chainSlowLeft > 0) state.chainSlowLeft = Math.max(0, state.chainSlowLeft - dt);
    if (state.wildSlowLeft > 0) state.wildSlowLeft = Math.max(0, state.wildSlowLeft - dt);
    if (state.calmLeft > 0) state.calmLeft = Math.max(0, state.calmLeft - dt);
    if (state.wildAlertT > 0) state.wildAlertT = Math.max(0, state.wildAlertT - dt);
    if (state.levelUpT > 0) state.levelUpT = Math.max(0, state.levelUpT - dt);
    if (state.lastChanceT > 0) state.lastChanceT = Math.max(0, state.lastChanceT - dt);

    if ((raze && useRaze(state)) || (wipe && useWipe(state))) {
      input.hard = 0;
      input.rotate = 0;
      input.nudge = 0;
      touch();
      state.hudRev += 1;
      return;
    }
    if (state.hitstop > 0) {
      state.hitstop -= dt;
      if (dirty) state.hudRev += 1;
      return;
    }
    if (state.play === "dying") {
      let done = true;
      for (const cell of state.dies) {
        cell.t += dt / 0.18;
        if (cell.t < 1) done = false;
      }
      if (done) {
        state.grid = Chain.erase(
          state.grid,
          state.dies.map((cell) => ({ r: cell.r, c: cell.c })),
        );
        const fallen = Chain.collapse(state.grid);
        state.grid = fallen.grid;
        state.dies = [];
        if (fallen.moves.length) {
          const span = Math.max(...fallen.moves.map((move) => move.to - move.from));
          state.fallMoves = fallen.moves;
          state.fallT = 0;
          state.fallDur = Math.min(0.32, 0.07 + span * 0.04);
          state.play = "falling";
        } else {
          resolveMatches(state);
          touch();
        }
      }
      if (dirty) state.hudRev += 1;
      return;
    }
    if (state.play === "falling") {
      state.fallT += dt;
      if (state.fallT >= state.fallDur) {
        state.fallMoves = [];
        resolveMatches(state);
        touch();
      }
      if (dirty) state.hudRev += 1;
      return;
    }

    const score = state.score;
    const ui = state.ui;
    const chain = state.displayChain;
    const danger = state.danger;
    const level = state.level;
    control(state, input, dt);
    if (state.score !== score || state.ui !== ui || state.displayChain !== chain || state.danger !== danger || state.level !== level) {
      touch();
    }
    if (dirty) state.hudRev += 1;
  }

  function shownChain(state) {
    if (state.chain > 1) return state.chain;
    if (state.chainShow > 0 && state.displayChain > 1) return state.displayChain;
    return 0;
  }

  function snapshot(state, coach) {
    const career = state.career;
    const daily = Chain.dailyFor(state.dayKey);
    return {
      ui: state.ui,
      score: state.score,
      best: state.best,
      level: state.level,
      chain: shownChain(state),
      continuesUsed: state.continuesUsed,
      danger: state.danger,
      actions: state.actions,
      peakChain: state.peakChain,
      soundOn: state.soundOn,
      shakeOn: state.shakeOn,
      coach,
      slow: Math.ceil(Math.max(state.slowLeft, state.chainSlowLeft, state.wildSlowLeft)),
      amp: state.amp > 0,
      mode: state.mode,
      rank: career.level,
      xp: career.xp,
      xpNeed: Chain.xpForLevel(career.level),
      unspent: career.unspent,
      luck: career.luck,
      speed: career.speed,
      intensity: career.intensity,
      coins: career.coins,
      wipeouts: career.wipeouts,
      razes: career.razes,
      boosts: career.boosts,
      boostArmed: career.boostArmed,
      xpOn: state.xpMult > 1,
      well: career.well,
      ownedWells: career.ownedWells.slice(),
      paidDraft: state.paidDraft,
      spark: career.spark,
      razesUsed: state.razesUsed,
      calm: state.calmLeft > 0,
      dailyTitle: daily.title,
      dailyLine: daily.line,
      todayBest: state.todayBest,
      yesterdayBest: state.yesterdayBest,
    };
  }

  function sameView(a, b) {
    if (!a || !b) return false;
    const keys = [
      "ui",
      "score",
      "best",
      "level",
      "chain",
      "continuesUsed",
      "danger",
      "actions",
      "peakChain",
      "soundOn",
      "shakeOn",
      "coach",
      "slow",
      "amp",
      "mode",
      "rank",
      "xp",
      "xpNeed",
      "unspent",
      "luck",
      "speed",
      "intensity",
      "coins",
      "wipeouts",
      "razes",
      "boosts",
      "boostArmed",
      "xpOn",
      "well",
      "paidDraft",
      "spark",
      "razesUsed",
      "calm",
      "dailyTitle",
      "dailyLine",
      "todayBest",
      "yesterdayBest",
    ];
    for (const key of keys) if (a[key] !== b[key]) return false;
    return a.ownedWells.join() === b.ownedWells.join();
  }

  function applyProfile(state, profile) {
    const modeChanged = state.mode !== profile.mode;
    state.mode = profile.mode;
    state.career = profile.career;
    state.best = profile.mode === "career" ? profile.career.best : profile.best;
    state.soundOn = profile.sound;
    state.shakeOn = true;
    state.dayKey = profile.dayKey;
    state.todayBest = profile.todayBest;
    state.yesterdayBest = profile.yesterdayBest;
    state.daily = Chain.dailyFor(profile.dayKey).kind;
    state.dayBeat = profile.yesterdayBest > 0 && profile.todayBest > profile.yesterdayBest;
    if (modeChanged && (state.ui === "boot" || state.ui === "menu")) resetQueue(state);
  }

  Object.assign(Chain, {
    blankInput,
    createState,
    step,
    snapshot,
    sameView,
    leaveBoot,
    beginRun,
    toMenu,
    dragTo,
    useRaze,
    buyRazeNow,
    useWipe,
    useBoost,
    buyWayBack,
    resetQueue,
    applyProfile,
    shownChain,
  });
})(window.Chain || (window.Chain = {}));
