(function (Chain) {
  const ui = Chain.mountUi();
  const state = Chain.createState();
  const input = Chain.blankInput();
  const audio = Chain.createAudio();

  state.ui = "boot";
  state.bootT = 0;

  let profile = Chain.blankProfile();
  let coach = true;
  let skipTutorial = false;
  let wantGuide = true;
  let guide = null;
  let sheet = "home";
  let rows = Chain.loadBoard();
  let note = "";
  let name = "";
  let view = null;
  let ready = false;
  let booted = false;
  let cell = 32;
  let drag = null;
  let playSeconds = 0;
  let reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (event) => {
    reduced = event.matches;
  });

  function extra() {
    return { sheet, skipTutorial, rows, note, name };
  }

  function syncProfile() {
    profile = {
      ...profile,
      best: state.mode === "arcade" ? state.best : profile.best,
      sound: state.soundOn,
      coach,
      name,
      mode: state.mode,
      career: state.career,
      skipTutorial,
      dayKey: state.dayKey,
      todayBest: state.todayBest,
      yesterdayBest: state.yesterdayBest,
    };
    Chain.writeProfile(profile);
  }

  function paint() {
    const next = Chain.snapshot(state, coach);
    ui.paintHud(next);
    ui.paintOverlay(next, extra());
    if (state.ui === "reward") ui.setReward(Math.min(1, state.rewardT / 4.2));
    view = next;
  }

  function openGuide(step) {
    guide = step;
    ui.paintGuide(step);
  }

  function closeGuide() {
    wantGuide = false;
    guide = null;
    ui.paintGuide(null);
  }

  function maybeGuide() {
    if (!wantGuide || guide !== null) return;
    if (state.ui === "boot" || state.ui === "play" || state.ui === "reward") return;
    openGuide(0);
  }

  function apply(next) {
    Chain.applyProfile(state, next);
    profile = next;
    coach = next.coach;
    skipTutorial = next.skipTutorial;
    name = next.name;
    wantGuide = !next.skipTutorial;
    if (skipTutorial) guide = null;
    audio.setMuted(!next.sound);
    paint();
  }

  Chain.loadProfile(() => profile, apply);

  function bootProgress(amount) {
    if (ready) return;
    ui.setBootProgress(amount);
  }

  function finishBoot() {
    if (!Chain.leaveBoot(state)) return;
    booted = true;
    ui.hideBoot();
    paint();
    maybeGuide();
    ui.stage.focus();
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button || button.disabled) return;
    const act = button.dataset.act;
    audio.unlock();
    if (act === "enter") {
      finishBoot();
      return;
    }
    if (act === "play") {
      input.start = true;
      return;
    }
    if (act === "resume") {
      input.resume = true;
      return;
    }
    if (act === "menu") {
      Chain.toMenu(state);
      sheet = "home";
      syncProfile();
      paint();
      maybeGuide();
      return;
    }
    if (act === "mode") {
      const mode = button.dataset.mode === "career" ? "career" : "arcade";
      if (state.mode !== mode) {
        state.mode = mode;
        state.best = mode === "career" ? state.career.best : profile.best;
        if (state.ui === "menu" || state.ui === "over" || state.ui === "boot") Chain.resetQueue(state);
        profile.mode = mode;
        syncProfile();
      }
      paint();
      return;
    }
    if (act === "sheet") {
      sheet = button.dataset.sheet || "home";
      if (sheet === "ranks") rows = Chain.loadBoard();
      paint();
      return;
    }
    if (act === "help") {
      openGuide(0);
      return;
    }
    if (act === "guide-next") {
      if (guide === null) return;
      if (guide >= Chain.GUIDE.length - 1) closeGuide();
      else openGuide(guide + 1);
      return;
    }
    if (act === "guide-back") {
      if (guide !== null) openGuide(Math.max(0, guide - 1));
      return;
    }
    if (act === "guide-skip") {
      closeGuide();
      return;
    }
    if (act === "perk") {
      if (Chain.spendPerk(state.career, button.dataset.perk)) {
        syncProfile();
        paint();
      }
      return;
    }
    if (act === "buy-raze" && Chain.buyRaze(state.career)) {
      syncProfile();
      paint();
      return;
    }
    if (act === "buy-wipe" && Chain.buyWipe(state.career)) {
      syncProfile();
      paint();
      return;
    }
    if (act === "buy-boost" && Chain.buyBoost(state.career)) {
      syncProfile();
      paint();
      return;
    }
    if (act === "arm" && Chain.toggleBoost(state.career)) {
      syncProfile();
      paint();
      return;
    }
    if (act === "respec" && Chain.respec(state.career)) {
      syncProfile();
      paint();
      return;
    }
    if (act === "well") {
      const id = button.dataset.well;
      if (!Chain.owns(state.career, id)) {
        if (!Chain.buyWell(state.career, id)) return;
      } else if (!Chain.equipWell(state.career, id)) return;
      syncProfile();
      paint();
      return;
    }
    if (act === "upgrade") {
      input.upgrade = Number(button.dataset.upgrade) || 0;
      return;
    }
    if (act === "hold") {
      input.reward = true;
      return;
    }
    if (act === "end") {
      input.draftSkip = true;
      return;
    }
    if (act === "give-up") {
      input.rewardCancel = true;
      return;
    }
    if (act === "boost" && Chain.useBoost(state)) {
      syncProfile();
      paint();
      return;
    }
    if (act === "way" && Chain.buyWayBack(state)) {
      syncProfile();
      paint();
      return;
    }
    if (act === "raze-now") {
      const before = state.career.coins;
      const ok = state.career.razes > 0 ? Chain.useRaze(state) : Chain.buyRazeNow(state);
      if (ok) {
        syncProfile();
        paint();
      } else if (state.career.coins !== before) {
        syncProfile();
      }
    }
  });

  document.addEventListener("change", (event) => {
    if (!event.target.matches("[data-act='skip']")) return;
    skipTutorial = event.target.checked;
    if (skipTutorial) {
      wantGuide = false;
      guide = null;
      ui.paintGuide(null);
    }
    profile.skipTutorial = skipTutorial;
    syncProfile();
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "cc-name") name = event.target.value;
  });

  document.addEventListener("submit", (event) => {
    const form = event.target.closest("form[data-act='submit']");
    if (!form) return;
    event.preventDefault();
    const field = form.querySelector("#cc-name");
    const result = Chain.submitScore(field ? field.value : name, state.score);
    note = result.message;
    if (result.rows) rows = result.rows;
    if (result.ok) {
      name = Chain.cleanName(field ? field.value : name) || name;
      profile.name = name;
      syncProfile();
    }
    paint();
  });

  document.getElementById("sound").addEventListener("click", () => {
    audio.unlock();
    state.soundOn = !state.soundOn;
    audio.setMuted(!state.soundOn);
    profile.sound = state.soundOn;
    syncProfile();
    paint();
  });
  document.getElementById("pause").addEventListener("click", () => {
    input.pause = true;
  });
  document.getElementById("resume").addEventListener("click", () => {
    input.resume = true;
  });
  for (const id of ["pad-raze", "dock-raze"]) {
    document.getElementById(id).addEventListener("click", () => {
      audio.unlock();
      if (state.ui === "play") input.raze = true;
      else if ((state.career.razes > 0 ? Chain.useRaze(state) : Chain.buyRazeNow(state))) {
        syncProfile();
        paint();
      }
    });
  }
  for (const id of ["pad-wipe", "dock-wipe"]) {
    document.getElementById(id).addEventListener("click", () => {
      audio.unlock();
      input.wipe = true;
    });
  }

  function bindHold(button) {
    const kind = button.dataset.hold;
    const down = (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      audio.unlock();
      if (kind === "left") {
        input.left = true;
        input.nudge -= 1;
      } else if (kind === "right") {
        input.right = true;
        input.nudge += 1;
      } else if (kind === "turn") input.rotate += 1;
      else if (kind === "drop") input.hard += 1;
    };
    const up = () => {
      if (kind === "left") input.left = false;
      if (kind === "right") input.right = false;
    };
    button.addEventListener("pointerdown", down);
    button.addEventListener("pointerup", up);
    button.addEventListener("pointercancel", up);
    button.addEventListener("lostpointercapture", up);
    button.addEventListener("contextmenu", (event) => event.preventDefault());
  }
  document.querySelectorAll("[data-hold]").forEach(bindHold);

  ui.well.addEventListener("pointerdown", (event) => {
    if (state.ui !== "play" || state.play !== "control" || !state.piece) return;
    audio.unlock();
    event.preventDefault();
    ui.well.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: state.piece.x, moved: 0 };
  });
  ui.well.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    const size = cell || 32;
    if (Math.abs(dx) > Math.max(8, size * 0.2)) {
      input.drag = true;
      Chain.dragTo(state, drag.origin + Math.round(dx / size));
    }
  });
  function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const size = cell || 32;
    const slop = Math.max(16, size * 0.35);
    if (dy > Math.max(36, size * 0.85) && dy > Math.abs(dx) * 1.15) input.hard += 1;
    else if (drag.moved < slop) input.rotate += 1;
    input.drag = false;
    drag = null;
  }
  ui.well.addEventListener("pointerup", endDrag);
  ui.well.addEventListener("pointercancel", endDrag);
  ui.well.addEventListener("contextmenu", (event) => event.preventDefault());

  window.addEventListener("keydown", (event) => {
    const target = event.target;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
    if (target && target.closest("button") && (event.key === " " || event.key === "Enter")) return;
    const key = event.key;
    if (key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowDown" || key === "ArrowUp" || key === " ") {
      event.preventDefault();
    }
    audio.unlock();
    if (state.ui !== "boot" && guide !== null) {
      if ((key === "Enter" || key === " ") && !event.repeat) {
        event.preventDefault();
        if (guide >= Chain.GUIDE.length - 1) closeGuide();
        else openGuide(guide + 1);
      } else if (key === "Escape") closeGuide();
      return;
    }
    if (key === "ArrowLeft") {
      input.left = true;
      if (!event.repeat) input.nudge -= 1;
    } else if (key === "ArrowRight") {
      input.right = true;
      if (!event.repeat) input.nudge += 1;
    } else if (key === "ArrowDown") {
      input.soft = true;
    } else if ((key === "ArrowUp" || key === "x" || key === "X") && !event.repeat) {
      input.rotate += 1;
    } else if ((key === "z" || key === "Z") && !event.repeat) {
      input.rotate -= 1;
    } else if (key === " " || key === "Enter") {
      if (state.ui === "boot" && ready) finishBoot();
      else if (state.ui === "menu" || state.ui === "over" || state.ui === "pause") input.start = true;
      else if (state.ui === "play" && !event.repeat && key === " ") input.hard += 1;
    } else if ((key === "v" || key === "V") && !event.repeat && state.mode === "career") {
      input.wipe = true;
    } else if ((key === "r" || key === "R") && !event.repeat && state.mode === "career") {
      input.raze = true;
    } else if (key === "p" || key === "P" || key === "Escape") {
      if (state.ui === "play") input.pause = true;
      else if (state.ui === "pause") input.resume = true;
      else if (state.ui === "reward") input.rewardCancel = true;
      else if (state.ui === "draft") input.draftSkip = true;
    }
  });
  window.addEventListener("keyup", (event) => {
    if (event.key === "ArrowLeft") input.left = false;
    else if (event.key === "ArrowRight") input.right = false;
    else if (event.key === "ArrowDown") input.soft = false;
  });
  window.addEventListener("blur", () => {
    input.left = false;
    input.right = false;
    input.soft = false;
    input.drag = false;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (state.ui === "play") input.pause = true;
      input.left = false;
      input.right = false;
      input.soft = false;
      input.drag = false;
      syncProfile();
    } else {
      audio.resume();
      last = performance.now();
    }
  });
  window.addEventListener("pagehide", syncProfile);
  window.addEventListener("pointerdown", () => audio.unlock(), { once: false });

  let last = performance.now();
  let careerStamp = "";

  function careerKey() {
    const career = state.career;
    return [
      career.xp,
      career.level,
      career.coins,
      career.wipeouts,
      career.razes,
      career.boosts,
      career.boostArmed ? 1 : 0,
      career.well,
      career.ownedWells.join(","),
      career.unspent,
      career.luck,
      career.speed,
      career.intensity,
      career.best,
      career.runs,
      career.spark ? 1 : 0,
    ].join(":");
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const before = state.ui;
    Chain.step(state, input, dt);
    if (state.ui !== "play" || state.play !== "control") {
      input.rotate = 0;
      input.hard = 0;
      input.nudge = 0;
    }
    for (const event of state.events.splice(0)) audio.play(event);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = ui.well.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      cell = Chain.drawBoard(ui.well, state, rect.width, rect.height, dpr, reduced) || cell;
    }
    const queue = state.queue;
    ui.minis.forEach((canvas, index) => Chain.drawPreview(canvas, queue[index % 2], dpr));
    const energy =
      state.ui === "boot" || state.ui === "over"
        ? 0
        : state.ui === "menu"
          ? 1
          : state.level + (state.chain > 1 ? 1 : 0) + (state.ui === "reward" ? 1 : 0);
    audio.pump(energy);

    if (state.ui === "play") playSeconds += dt;
    else if (state.ui === "menu") playSeconds = 0;
    if (coach && state.ui === "play" && (state.actions >= 3 || playSeconds > 7)) {
      coach = false;
      syncProfile();
    }
    if (state.mode === "arcade" && state.best !== profile.best) syncProfile();
    if (
      state.dayKey !== profile.dayKey ||
      state.todayBest !== profile.todayBest ||
      state.yesterdayBest !== profile.yesterdayBest
    ) {
      syncProfile();
    }
    if (state.mode === "career") {
      const key = careerKey();
      if (key !== careerStamp) {
        careerStamp = key;
        profile.career = state.career;
        syncProfile();
      }
    }

    if (!ready && state.ui === "boot") {
      const posterReady = !ui.poster || ui.poster.complete;
      const drawn = rect.width > 0;
      bootProgress(drawn && posterReady ? 1 : drawn ? 0.72 : 0.4);
      if (drawn && posterReady) {
        ready = true;
        ui.setBoot(true);
      }
    }
    if (state.ui !== "boot" && !booted) {
      booted = true;
      ui.hideBoot();
    }
    if (before !== state.ui && state.ui === "play") ui.stage.focus();
    if (before !== state.ui) maybeGuide();
    paint();
    requestAnimationFrame(frame);
  }

  paint();
  bootProgress(0.4);
  requestAnimationFrame(frame);
})(window.Chain || (window.Chain = {}));
