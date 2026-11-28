(function (Chain) {
  const GLOWS = [
    { x: "16.5%", y: "33%", delay: "-0.15s", dur: "2.5s" },
    { x: "31%", y: "15%", delay: "-1.15s", dur: "2.8s" },
    { x: "57%", y: "10%", delay: "-2.1s", dur: "2.4s" },
    { x: "76%", y: "11%", delay: "-0.55s", dur: "2.6s" },
    { x: "80%", y: "29%", delay: "-1.7s", dur: "2.7s" },
    { x: "90%", y: "39%", delay: "-0.85s", dur: "2.9s" },
    { x: "18%", y: "58%", delay: "-1.95s", dur: "2.5s" },
    { x: "21%", y: "80%", delay: "-0.35s", dur: "3s" },
    { x: "33%", y: "82%", delay: "-1.4s", dur: "2.4s" },
    { x: "58%", y: "79%", delay: "-2.3s", dur: "2.8s" },
    { x: "78%", y: "82%", delay: "-0.7s", dur: "2.6s" },
    { x: "85%", y: "61%", delay: "-1.55s", dur: "2.5s" },
  ];

  const GUIDE = [
    {
      title: "Move",
      lines: ["Shards fall down the well.", "Slide left or right to move.", "Tap to turn. Swipe down to drop."],
    },
    {
      title: "Match",
      lines: [
        "Stack 4 of the same color so they touch.",
        "They cave in, and you score.",
        "If more match after that, it is a chain. Chains pay more.",
        "A heavy shard has a gold ring and falls faster. Matching it pays extra.",
      ],
    },
    {
      title: "Way back",
      lines: [
        "If the well fills up, you get two way backs.",
        "Then one Last Chance clears the top half.",
        "After that, the run is over.",
      ],
    },
    {
      title: "Career",
      lines: [
        "Career stays on this phone. Another phone starts at player level 1.",
        "Game level is how fast this run falls. Player level is yours.",
        "Score 8,000 for a First Spark: 50 gold and a free Raze. 20,000 opens player level 2.",
        "Each day has a small twist, and yesterday's score is there to beat.",
        "A bought Raze works once a run. After that the well stays dangerous.",
        "Gold is the shop. Razes and wipeouts are 100. An XP boost is 250 and doubles one career run.",
        "Wells change the background. Five cost 50 gold. Five more unlock at player level 2, 5, 10, 20, and 50.",
      ],
    },
  ];

  const ICONS = {
    left: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>',
    right: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"></path></svg>',
    turn: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path></svg>',
    drop: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"></path><path d="m19 12-7 7-7-7"></path></svg>',
    bag: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>',
    trophy: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>',
    raze: '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#ffc14d" d="M16 2.2 19.4 11H28l-6.9 5.1 2.6 8.7L16 19.6 8.3 24.8l2.6-8.7L4 11h8.6z"></path><path fill="#fff6d2" d="M16 8.4 18.2 14H23l-3.9 2.8 1.5 4.6L16 18.4l-4.6 3 1.5-4.6L9 14h4.8z"></path></svg>',
    wipe: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="9.5" fill="none" stroke="#7dff9a" stroke-width="2.2"></circle><path d="M9 18.5c2.2-4.2 4.8-6.2 7-6.2s4.8 2 7 6.2" fill="none" stroke="#e8ffe9" stroke-width="2" stroke-linecap="round"></path><path d="M8 22.5h16" stroke="#7dff9a" stroke-width="2.2" stroke-linecap="round"></path></svg>',
    boost: '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#b08cff" d="M16 3 27 13 16 29 5 13z"></path><path fill="#f3ecff" d="M16 9.2 21.2 14 16 22.4 10.8 14z"></path><path d="M23.2 8.2 27 4.4M27 4.4v4.2M27 4.4h-4.2" fill="none" stroke="#ffc14d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
    respec: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 7a9 9 0 0 1 7.6 4.2" fill="none" stroke="#d9d3c6" stroke-width="2.2" stroke-linecap="round"></path><path d="M23.2 6.2v4.6h-4.6" fill="none" stroke="#ffc14d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M16 25a9 9 0 0 1-7.6-4.2" fill="none" stroke="#d9d3c6" stroke-width="2.2" stroke-linecap="round"></path><path d="M8.8 25.8v-4.6h4.6" fill="none" stroke="#ffc14d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  };

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }

  function fmt(value) {
    return Math.floor(value).toLocaleString("en-US");
  }

  function fmtCompact(value) {
    const n = Math.floor(value);
    if (n < 100000) return fmt(n);
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  }

  function markSvg(kind, color) {
    if (kind === "circle") return `<circle cx="8" cy="8" r="5" fill="none" stroke="${color}" stroke-width="2"></circle>`;
    if (kind === "diamond") return `<path d="M8 1.5 14 8 8 14.5 2 8Z" fill="none" stroke="${color}" stroke-width="2"></path>`;
    if (kind === "triangle") return `<path d="M8 2.2 14 13.2H2Z" fill="none" stroke="${color}" stroke-width="2"></path>`;
    if (kind === "cross") {
      return `<path d="M3 3 13 13M13 3 3 13" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"></path>`;
    }
    return `<path d="M8 1.8 9.5 6h4.4L10.7 8.7l1.4 4.3L8 10.6 3.9 13l1.4-4.3L2.1 6h4.4Z" fill="${color}"></path>`;
  }

  function hueList(wild) {
    const hues = wild ? Chain.HUES.slice(1) : Chain.HUES.slice(1, 5);
    return hues
      .map(
        (hue) =>
          `<li><svg class="cc-mark" viewBox="0 0 16 16" aria-hidden="true">${markSvg(hue.mark, hue.core)}</svg>${esc(hue.name)}</li>`,
      )
      .join("");
  }

  function legend(wild) {
    const hues = wild ? Chain.HUES.slice(1) : Chain.HUES.slice(1, 5);
    return `<div class="cc-legend">${hues
      .map(
        (hue) =>
          `<span><svg class="cc-mark" viewBox="0 0 16 16" aria-hidden="true">${markSvg(hue.mark, hue.core)}</svg>${esc(hue.name)}</span>`,
      )
      .join("")}</div>`;
  }

  function glowImgs() {
    return GLOWS.map(
      (spot) =>
        `<img class="cc-glow" src="assets/og.jpg" alt="" aria-hidden="true" draggable="false" decoding="async" style="--x:${spot.x};--y:${spot.y};--delay:${spot.delay};--dur:${spot.dur}" />`,
    ).join("");
  }

  function holdButton(label, hold, accent) {
    return `<button type="button" class="cc-btn${accent ? " is-accent" : ""}" aria-label="${label}" data-hold="${hold}">${ICONS[hold] || ""}<span>${label}</span></button>`;
  }

  function controls() {
    return `${holdButton("Left", "left")}${holdButton("Right", "right")}${holdButton("Turn", "turn", true)}${holdButton("Drop", "drop")}`;
  }

  function slots(filled, total) {
    let html = "";
    for (let i = 0; i < total; i++) html += `<i class="${i < filled ? "is-on" : ""}"></i>`;
    return `<span class="cc-slots" aria-label="${filled} of ${total} banked">${html}</span>`;
  }

  function perks(view) {
    const rows = [
      ["luck", "Luck", view.luck, "More wild shards"],
      ["speed", "Speed", view.speed, "Longer, deeper slows"],
      ["intensity", "Intensity", view.intensity, "Surge, nova, wilds pay more"],
    ];
    return `<div class="cc-perks">${rows
      .map(
        ([id, label, value]) =>
          `<button type="button" class="cc-perk" data-act="perk" data-perk="${id}" ${view.unspent <= 0 ? "disabled" : ""}><strong>${label} ${value}${view.unspent > 0 ? " +" : ""}</strong><span>${
            id === "luck" ? "More wild shards" : id === "speed" ? "Longer, deeper slows" : "Surge, nova, wilds pay more"
          }</span></button>`,
      )
      .join("")}</div>`;
  }

  function rankBlock(view) {
    const ratio = Math.max(0, Math.min(1, view.xp / Math.max(1, view.xpNeed)));
    return `<div class="cc-rank">
      <p class="cc-copy">Player level ${view.rank}${view.unspent > 0 ? ` · ${view.unspent} to spend` : ""}</p>
      <div class="cc-bar" aria-hidden="true"><span style="transform:scaleX(${ratio})"></span></div>
      <p class="cc-fine">${fmtCompact(view.xp)} / ${fmtCompact(view.xpNeed)} to next</p>
      ${
        !view.spark && view.rank === 1
          ? `<p class="cc-fine">First Spark at ${fmt(8000)} — 50 gold and a free Raze. You are at ${fmt(view.xp)}.</p>`
          : ""
      }
    </div>`;
  }

  function perkNotes(view) {
    const luck = Math.round(Chain.wildChance(view.luck) * 100);
    const slow = Chain.waySlow(view.speed);
    const pay = Chain.intensityPay(view.intensity).toFixed(1).replace(/\.0$/, "");
    const lines = [
      view.luck > 0 ? `Luck ${view.luck} means about ${luck}% wilds next run.` : "Luck 0 means wilds stay at 5%.",
      view.speed > 0
        ? `Speed ${view.speed} means a ${slow.secs}s way back, and chains slow the well.`
        : "Speed 0 means a 16s way back. A point holds it longer.",
      view.intensity > 0
        ? `Intensity ${view.intensity} means bonuses pay about ×${pay}.`
        : "Intensity 0 means surge, nova, and wilds pay the normal amount.",
    ];
    return `<ul class="cc-perk-now">${lines.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>`;
  }

  function remind(view) {
    if (view.unspent > 0) {
      const points = view.unspent === 1 ? "a skill point" : `${view.unspent} skill points`;
      return `You have ${points}. Luck means more wilds. Speed holds the well longer. Intensity pays more on a surge, a nova, or a wild.`;
    }
    if (!view.spark && view.rank === 1) return `First Spark waits at ${fmt(Chain.SPARK_AT)}. Then 20,000 opens a skill point.`;
    if (view.luck + view.speed + view.intensity > 0) return "These are what your skills do on the next run.";
    return "Score 20,000 to earn a skill point. Spend it and the next run will be better.";
  }

  function wellRow(well, view) {
    const owned = Chain.owns({ level: view.rank, ownedWells: view.ownedWells }, well.id);
    const using = owned && view.well === well.id;
    const locked = well.kind === "unlock" && !owned;
    const broke = well.kind === "shop" && !owned && view.coins < 50;
    let label = "Use";
    if (using) label = "Using";
    else if (locked) label = `Player ${well.need}`;
    else if (!owned) label = "50 gold";
    const meta =
      well.kind === "start" ? well.blurb : well.kind === "unlock" ? `${well.rarity} · player ${well.need}` : `${well.rarity} · 50 gold`;
    return `<div class="cc-well-row${using ? " is-on" : ""}">
      <span class="cc-swatch" style="background:${well.swatch}" aria-hidden="true"></span>
      <span class="cc-well-name"><strong>${esc(well.name)}</strong><span class="cc-rarity is-${well.rarity}">${esc(meta)}</span></span>
      <button type="button" class="cc-ghost" data-act="well" data-well="${well.id}" ${using || locked || broke ? "disabled" : ""}>${esc(label)}</button>
    </div>`;
  }

  function shop(view) {
    const levelWells = Chain.WELLS.filter((well) => well.kind !== "shop");
    const shopWells = Chain.WELLS.filter((well) => well.kind === "shop");
    return `<div class="cc-counter">
      <div class="cc-awning" aria-hidden="true"></div>
      <div class="cc-counter-top"><span class="cc-coin" aria-hidden="true"></span><div><p class="cc-kicker">Shop</p><p class="cc-till">${fmt(view.coins)} gold</p></div></div>
      <div class="cc-wares">
        <button type="button" class="cc-ware" data-act="buy-raze" ${view.coins < 100 || view.razes >= 2 ? "disabled" : ""}>
          <span class="cc-ico is-raze" aria-hidden="true">${ICONS.raze}</span>
          <strong>Raze</strong><span>Once a run. Clears the well. 100 a crystal.</span>
          ${slots(view.razes, 2)}<em>${view.razes >= 2 ? "Full" : "100 gold"}</em>
        </button>
        <button type="button" class="cc-ware" data-act="buy-wipe" ${view.coins < 100 || view.wipeouts >= 2 ? "disabled" : ""}>
          <span class="cc-ico is-wipe" aria-hidden="true">${ICONS.wipe}</span>
          <strong>Wipeout</strong><span>Weaker clear. Pays less.</span>
          ${slots(view.wipeouts, 2)}<em>${view.wipeouts >= 2 ? "Full" : "100 gold"}</em>
        </button>
        <button type="button" class="cc-ware is-wide" data-act="buy-boost" ${view.coins < 250 || view.boosts >= 2 ? "disabled" : ""}>
          <span class="cc-ico is-boost" aria-hidden="true">${ICONS.boost}</span>
          <span class="cc-ware-copy"><strong>XP boost</strong><span>Doubles career XP for one run.</span>${slots(view.boosts, 2)}</span>
          <em>${view.boosts >= 2 ? "Full" : "250 gold"}</em>
        </button>
      </div>
      ${
        view.boosts > 0
          ? `<button type="button" class="cc-arm${view.boostArmed ? " is-on" : ""}" data-act="arm">${ICONS.boost}${
              view.boostArmed ? "Armed for the next career run" : "Arm a boost for the next career run"
            }</button>`
          : ""
      }
      <button type="button" class="cc-ware is-service" data-act="respec" ${view.coins < 80 || view.luck + view.speed + view.intensity <= 0 ? "disabled" : ""}>
        <span class="cc-ico is-respec" aria-hidden="true">${ICONS.respec}</span>
        <span class="cc-ware-copy"><strong>Reset skills</strong><span>Points go back. The skills do not.</span></span>
        <em>80 gold</em>
      </button>
      <p class="cc-fine">Gold only. Surge pays 5, nova 10, star 20, myth 40. Saved on this phone.</p>
      <p class="cc-kicker">Wells</p>
      <p class="cc-fine">50 gold each. The one you pick is the background in every mode.</p>
      <div class="cc-wells">${shopWells.map((well) => wellRow(well, view)).join("")}</div>
      <p class="cc-kicker">Level wells</p>
      <p class="cc-fine">Unlocked at player level 2, 5, 10, 20, and 50. The last one is the rarest.</p>
      <div class="cc-wells">${levelWells.map((well) => wellRow(well, view)).join("")}</div>
    </div>`;
  }

  function board(rows) {
    if (!rows.length) return `<p class="cc-fine">No scores yet. Be the first name up.</p>`;
    return `<ol class="cc-ranks">${rows
      .map(
        (row, index) =>
          `<li><span>${index + 1}</span><b>${esc(row.handle)}</b><em>${fmt(row.score)}</em></li>`,
      )
      .join("")}</ol>`;
  }

  function daily(view) {
    const line =
      view.yesterdayBest > 0
        ? `Yesterday ${fmt(view.yesterdayBest)} · today ${fmt(view.todayBest)}`
        : `Today ${fmt(view.todayBest)}. Tomorrow you can beat it.`;
    return `<div class="cc-daily"><p class="cc-kicker">Today · ${esc(view.dailyTitle)}</p><p class="cc-copy">${esc(view.dailyLine)}</p><p class="cc-fine">${line}</p></div>`;
  }

  function home(view, skipTutorial) {
    const career = view.mode === "career";
    return `<div class="cc-overlay is-home"><div class="cc-home">
      <div class="cc-home-logo"><img src="assets/og.jpg" alt="Chain Collapse" width="1200" height="630" draggable="false" decoding="async" />${glowImgs()}</div>
      <div class="cc-home-scroll">
        <div class="cc-modes" role="tablist" aria-label="Mode">
          <button type="button" class="cc-mode${view.mode === "arcade" ? " is-on" : ""}" data-act="mode" data-mode="arcade">Arcade</button>
          <button type="button" class="cc-mode${career ? " is-on" : ""}" data-act="mode" data-mode="career">Career</button>
        </div>
        <div class="cc-chips">
          ${
            career
              ? `<p class="cc-chip"><span class="cc-coin" aria-hidden="true"></span>${fmt(view.coins)}</p><p class="cc-chip">Player ${view.rank}</p>`
              : `<p class="cc-chip">Best ${fmt(view.best)}</p>`
          }
        </div>
        ${daily(view)}
        ${career ? rankBlock(view) + perks(view) : ""}
        <div class="cc-home-links">
          <label class="cc-check"><input type="checkbox" data-act="skip" ${skipTutorial ? "checked" : ""} />Skip tutorial</label>
          <button type="button" class="cc-textbtn" data-act="help">How to play</button>
        </div>
      </div>
      <div class="cc-launch">
        <button type="button" class="cc-orb" data-act="sheet" data-sheet="shop">${ICONS.bag}<span>Shop</span></button>
        <button type="button" class="cc-play" data-act="play" data-cc-start>Play</button>
        <button type="button" class="cc-orb" data-act="sheet" data-sheet="ranks">${ICONS.trophy}<span>Ranks</span></button>
      </div>
    </div></div>`;
  }

  Chain.GUIDE = GUIDE;

  Chain.mountUi = function mountUi() {
    const $ = (id) => document.getElementById(id);
    const poster = $("poster");
    poster.insertAdjacentHTML("beforeend", glowImgs());
    $("pad").innerHTML = controls();
    $("dock").innerHTML = controls();
    const dockRaze = document.createElement("button");
    dockRaze.type = "button";
    dockRaze.className = "cc-btn is-raze";
    dockRaze.id = "dock-raze";
    dockRaze.hidden = true;
    dockRaze.setAttribute("aria-label", "Raze");
    dockRaze.innerHTML = "Raze<span>0</span>";
    const dockWipe = document.createElement("button");
    dockWipe.type = "button";
    dockWipe.className = "cc-btn is-wipe";
    dockWipe.id = "dock-wipe";
    dockWipe.hidden = true;
    dockWipe.setAttribute("aria-label", "Wipeout");
    dockWipe.innerHTML = "Wipe<span>0</span>";
    $("dock").append(dockRaze, dockWipe);

    let overlayKey = "";
    let guideStep = null;

    function setTool(id, filled, ready, disabled, used) {
      const button = $(id);
      if (!button) return;
      button.hidden = false;
      button.disabled = disabled;
      button.classList.toggle("is-ready", ready);
      const span = button.querySelector("span");
      if (span) span.textContent = used ? "–" : String(filled);
      if (id === "dock-raze") button.setAttribute("aria-label", used ? "Raze used this run" : "Raze");
    }

    function paintHud(view) {
      $("score").textContent = fmt(view.score);
      $("best").textContent = fmt(view.best);
      $("chain").textContent = view.chain > 1 ? `×${view.chain}` : "–";
      $("level").textContent = String(view.level);
      $("stat-score").className = view.danger ? "cc-stat is-danger" : "cc-stat";
      $("stat-chain").className = view.chain > 1 ? "cc-stat is-hot" : "cc-stat";
      $("stage").classList.toggle("is-danger", view.danger && view.ui === "play");
      $("sound").classList.toggle("is-off", !view.soundOn);
      $("sound").setAttribute("aria-pressed", String(view.soundOn));
      $("sound").setAttribute("aria-label", view.soundOn ? "Mute sound" : "Play sound");
      $("sound-on").hidden = !view.soundOn;
      $("sound-off").hidden = view.soundOn;
      $("pause").hidden = view.ui !== "play";
      $("resume").hidden = view.ui !== "pause";
      const hud = $("career-hud");
      if (view.mode === "career" && view.ui !== "boot") {
        hud.hidden = false;
        hud.textContent = `Player ${view.rank} · ${fmtCompact(view.xp)}/${fmtCompact(view.xpNeed)} · ${fmt(view.coins)} gold${view.unspent > 0 ? " · skill ready" : ""}`;
      } else {
        hud.hidden = true;
      }
      const note = $("side-note");
      note.textContent =
        view.mode === "career"
          ? "Green shards are wild. Heavy shards fall faster and pay more when they match."
          : "Four of a hue cave in. A heavy shard falls faster and pays more when it matches.";
      const hues = $("hues");
      const hueKey = view.mode === "career" ? "wild" : "plain";
      if (hues.dataset.mode !== hueKey) {
        hues.dataset.mode = hueKey;
        hues.innerHTML = hueList(view.mode === "career");
      }
      const buff = [];
      if (view.calm) buff.push("Still well");
      if (view.slow > 0) buff.push(`Slow ${view.slow}s`);
      if (view.amp) buff.push("Amp armed");
      if (view.xpOn) buff.push("XP ×2");
      if (view.mode === "career" && view.unspent > 0) buff.push("Perk ready");
      const buffEl = $("buff");
      const showBuff = view.ui === "play" && buff.length > 0;
      buffEl.hidden = !showBuff;
      if (showBuff) buffEl.textContent = buff.join(" · ");
      $("coach").hidden = !(view.ui === "play" && view.coach && view.actions < 3);
      const careerPlay = view.mode === "career";
      for (const id of ["pad-raze", "pad-wipe", "dock-raze", "dock-wipe"]) $(id).hidden = !careerPlay;
      if (careerPlay) {
        const razeUsed = view.razesUsed > 0;
        setTool("pad-raze", view.razes, view.razes > 0, view.razes < 1 || view.ui !== "play", false);
        setTool("dock-raze", view.razes, view.razes > 0 && !razeUsed, view.razes < 1 || view.ui !== "play" || razeUsed, razeUsed);
        setTool("pad-wipe", view.wipeouts, view.wipeouts > 0, view.wipeouts < 1 || view.ui !== "play", false);
        setTool("dock-wipe", view.wipeouts, view.wipeouts > 0, view.wipeouts < 1 || view.ui !== "play", false);
      }
    }

    function overlayHtml(view, extra) {
      if (view.ui === "menu" && extra.sheet === "home") return home(view, extra.skipTutorial);
      if (view.ui === "menu" && extra.sheet === "shop") {
        return `<div class="cc-overlay"><section class="cc-sheet"><button type="button" class="cc-back" data-act="sheet" data-sheet="home">Back</button>${shop(view)}</section></div>`;
      }
      if (view.ui === "menu" && extra.sheet === "ranks") {
        return `<div class="cc-overlay"><section class="cc-sheet"><button type="button" class="cc-back" data-act="sheet" data-sheet="home">Back</button>
          <div class="cc-board"><p class="cc-kicker">Ranks</p><h2>Board</h2><p class="cc-lead">Highest score under each name. Submit yours after a run.</p>${board(extra.rows)}${extra.note ? `<p class="cc-fine">${esc(extra.note)}</p>` : ""}</div>
        </section></div>`;
      }
      if (view.ui === "pause") {
        return `<div class="cc-overlay"><section class="cc-card"><p class="cc-kicker">Paused</p><h2>Hold</h2>
          ${view.mode === "career" && view.unspent > 0 ? `<p class="cc-copy">${view.unspent} perk ${view.unspent === 1 ? "point" : "points"} ready</p>${perks(view)}` : ""}
          <div class="cc-actions-col">
            <button type="button" class="cc-play" data-act="resume">Resume</button>
            <button type="button" class="cc-ghost" data-act="menu">Main menu</button>
            ${
              view.mode === "career" && (view.boosts > 0 || view.xpOn)
                ? `<button type="button" class="cc-ghost" data-act="boost" ${view.xpOn || view.boosts < 1 ? "disabled" : ""}>${view.xpOn ? "XP ×2 this run" : `Use XP boost · ${view.boosts} banked`}</button>`
                : ""
            }
            <button type="button" class="cc-ghost" data-act="play" data-cc-start>Restart</button>
          </div>
        </section></div>`;
      }
      if (view.ui === "draft") {
        const slow = Chain.waySlow(view.mode === "career" ? view.speed : 0);
        return `<div class="cc-overlay"><section class="cc-card"><p class="cc-kicker">The well sealed</p><h2>Way back</h2>
          <p class="cc-copy">${fmt(view.score)} · ${view.paidDraft ? "bought with 100 gold" : `${Math.max(0, 2 - view.continuesUsed)} left this run`}</p>
          <div class="cc-actions-col">
            <button type="button" class="cc-up" data-act="upgrade" data-upgrade="1"><strong>Slow</strong><span>Upper field clears. Shards fall slow for ${slow.secs}s.</span></button>
            <button type="button" class="cc-up" data-act="upgrade" data-upgrade="2"><strong>Raze</strong><span>Wipe the well. Every crystal pays 100.</span></button>
            <button type="button" class="cc-up" data-act="upgrade" data-upgrade="3"><strong>Amp</strong><span>Upper field clears. Your next chain pays triple.</span></button>
            <button type="button" class="cc-ghost" data-act="hold">Hold still</button>
            <button type="button" class="cc-ghost" data-act="end">End run</button>
          </div>
          <p class="cc-fine">${view.paidDraft ? "End run gives the gold back. Leave the timed break early and this way back is gone." : "Hold still is the timed break. Leave it early and that save is gone."}</p>
        </section></div>`;
      }
      if (view.ui === "over") {
        let career = "";
        if (view.mode === "career") {
          const skills =
            view.unspent <= 0 && view.luck + view.speed + view.intensity > 0
              ? `<p class="cc-fine">Luck ${view.luck} · Speed ${view.speed} · Intensity ${view.intensity}</p>`
              : "";
          const razeLine =
            view.continuesUsed >= 2
              ? `<p class="cc-fine">${
                  view.razesUsed > 0
                    ? "Raze was already used this run. The well stays dangerous."
                    : "Way backs are gone. A Raze works once this run: it wipes the well and pays 100 for every crystal."
                }${view.razesUsed < 1 && view.razes > 0 ? " This one is already banked." : ""}${
                  view.razesUsed < 1 && view.razes < 1 ? " 100 gold buys one now." : ""
                }</p>`
              : "";
          const poor =
            view.coins < 100 && view.razes < 1
              ? `<p class="cc-fine">Gold comes slowly from big chains. 100 gold buys a Raze or another way back.</p>`
              : "";
          career = `<p class="cc-remind">${esc(remind(view))}</p>${perkNotes(view)}${view.unspent > 0 ? perks(view) : ""}${skills}${rankBlock(view)}<p class="cc-fine">${fmt(view.coins)} gold · saved on this phone.</p>`;
          career += razeLine + poor;
        }
        const razeButton =
          view.mode === "career" && view.continuesUsed >= 2 && view.razesUsed < 1
            ? `<button type="button" class="cc-up" data-act="raze-now" ${view.razes < 1 && view.coins < 100 ? "disabled" : ""}><strong>${
                view.razes > 0 ? `Raze · ${view.razes} banked` : "Raze · 100 gold"
              }</strong><span>${
                view.razes > 0
                  ? "Already paid for. Once this run. Wipes the well and pays 100 for every crystal."
                  : "Buy with gold and use it now. Once this run. Every crystal pays 100."
              }</span></button>`
            : "";
        const way =
          view.mode === "career"
            ? `<button type="button" class="cc-ghost" data-act="way" ${view.coins < 100 ? "disabled" : ""}>Way back · 100 gold</button>`
            : "";
        const submit =
          view.mode === "arcade"
            ? `<form class="cc-board" data-act="submit">
                <label class="cc-fine" for="cc-name">Public name</label>
                <input id="cc-name" class="cc-name" maxlength="12" autocomplete="nickname" spellcheck="false" placeholder="Your name" value="${esc(extra.name)}" />
                <button type="submit" class="cc-ghost">Submit best</button>
                ${extra.note ? `<p class="cc-fine">${esc(extra.note)}</p>` : ""}
              </form>${board(extra.rows)}`
            : "";
        return `<div class="cc-overlay"><section class="cc-card">
          <p class="cc-kicker">The well sealed</p><h2>Sealed</h2>
          <span class="cc-score">${fmt(view.score)}</span>
          <p class="cc-copy">Best ${fmt(view.best)}${view.peakChain > 1 ? ` · chain ×${view.peakChain}` : ""}</p>
          ${
            view.yesterdayBest > 0
              ? `<p class="cc-fine">${view.todayBest > view.yesterdayBest ? `Yesterday ${fmt(view.yesterdayBest)} is beaten.` : `Yesterday ${fmt(view.yesterdayBest)} is still ahead.`}</p>`
              : ""
          }
          ${career}
          <div class="cc-actions-col">${razeButton}${way}<button type="button" class="cc-play" data-act="play" data-cc-start>Play again</button><button type="button" class="cc-ghost" data-act="menu">Save and menu</button></div>
          ${submit}
        </section></div>`;
      }
      if (view.ui === "reward") {
        return `<div class="cc-overlay"><section class="cc-card">
          <p class="cc-kicker">Continue ${view.continuesUsed + 1} of 2</p>
          <h2>Hold still</h2>
          <p class="cc-lead">The upper field clears when this finishes.</p>
          <div class="cc-bar" id="reward-bar" role="progressbar" aria-label="Break" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="reward-fill"></span></div>
          <div class="cc-actions-col"><button type="button" class="cc-ghost" data-act="give-up">Give up</button></div>
          <p class="cc-fine">Give up and the reward is gone.</p>
        </section></div>`;
      }
      return "";
    }

    function paintOverlay(view, extra) {
      const key = JSON.stringify({
        ui: view.ui,
        sheet: extra.sheet,
        mode: view.mode,
        score: view.ui === "play" ? 0 : view.score,
        best: view.best,
        continuesUsed: view.continuesUsed,
        peakChain: view.peakChain,
        rank: view.rank,
        xp: view.xp,
        unspent: view.unspent,
        luck: view.luck,
        speed: view.speed,
        intensity: view.intensity,
        coins: view.coins,
        wipeouts: view.wipeouts,
        razes: view.razes,
        boosts: view.boosts,
        boostArmed: view.boostArmed,
        xpOn: view.xpOn,
        well: view.well,
        owned: view.ownedWells.join(),
        paidDraft: view.paidDraft,
        spark: view.spark,
        razesUsed: view.razesUsed,
        dailyTitle: view.dailyTitle,
        todayBest: view.todayBest,
        yesterdayBest: view.yesterdayBest,
        skip: extra.skipTutorial,
        note: extra.note,
        rows: extra.rows.map((row) => `${row.handle}:${row.score}`).join("|"),
      });
      if (key === overlayKey) return;
      overlayKey = key;
      $("overlay").innerHTML = overlayHtml(view, extra);
    }

    function paintGuide(step) {
      guideStep = step;
      const host = $("guide");
      if (step === null) {
        host.innerHTML = "";
        return;
      }
      const page = GUIDE[step] || GUIDE[0];
      host.innerHTML = `<div class="cc-overlay cc-guide"><section class="cc-card" role="dialog" aria-label="How to play">
        <p class="cc-kicker">How to play · ${step + 1} of ${GUIDE.length}</p>
        <h2>${esc(page.title)}</h2>
        ${page.lines.map((line) => `<p class="cc-lead">${esc(line)}</p>`).join("")}
        ${step === 1 ? legend(false) : ""}
        <div class="cc-dots" aria-hidden="true">${GUIDE.map((item, index) => `<span class="${index === step ? "is-on" : ""}"></span>`).join("")}</div>
        <div class="cc-actions-col">
          <button type="button" class="cc-play" data-act="guide-next">${step === GUIDE.length - 1 ? "Let's play" : "Next"}</button>
          <div class="cc-shop">
            <button type="button" class="cc-ghost" data-act="guide-back" ${step === 0 ? "disabled" : ""}>Back</button>
            <button type="button" class="cc-ghost" data-act="guide-skip">Skip</button>
          </div>
        </div>
      </section></div>`;
    }

    function setBoot(ready) {
      const slot = $("boot-slot");
      if (!ready) return;
      if (slot.dataset.ready === "1") return;
      slot.dataset.ready = "1";
      slot.innerHTML = `<button type="button" class="cc-enter" data-act="enter" data-cc-enter autofocus>Enter</button>`;
      slot.querySelector("button").focus();
    }

    function setBootProgress(amount) {
      const fill = $("boot-fill");
      if (!fill) return;
      fill.style.transform = `scaleX(${Math.max(0, Math.min(1, amount))})`;
      const bar = $("boot-bar");
      if (bar) bar.setAttribute("aria-valuenow", String(Math.round(amount * 100)));
    }

    function setReward(amount) {
      const fill = $("reward-fill");
      if (!fill) return;
      fill.style.transform = `scaleX(${Math.max(0, Math.min(1, amount))})`;
      const bar = $("reward-bar");
      if (bar) bar.setAttribute("aria-valuenow", String(Math.round(amount * 100)));
    }

    function hideBoot() {
      $("boot").hidden = true;
    }

    return {
      paintHud,
      paintOverlay,
      paintGuide,
      setBoot,
      setBootProgress,
      setReward,
      hideBoot,
      guideStep: () => guideStep,
      well: $("well"),
      minis: [$("mini-a"), $("mini-b"), $("side-a"), $("side-b")],
      stage: $("stage"),
      poster: $("poster-img"),
    };
  };

  Chain.fmt = fmt;
})(window.Chain || (window.Chain = {}));
