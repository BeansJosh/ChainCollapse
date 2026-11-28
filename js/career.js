(function (Chain) {
  const XP_BASE = 20000;
  const XP_GROWTH = 1.45;
  const SPARK_AT = 8000;
  const BASE_WILD = 0.05;
  const CALM_SLOW = 1.4;
  const CALM_SECONDS = 16;
  const WILD_DAILY = 0.04;
  const CRYSTAL_PAY = 100;
  const WIPE_PAY = 60;

  const DAILY_KINDS = ["wild", "gold", "heavy", "calm"];
  const DAILIES = {
    wild: {
      title: "Wild tide",
      line: "Career wild shards drop more often today.",
    },
    gold: { title: "Gold vein", line: "Career chains pay double gold today." },
    heavy: {
      title: "Heavy rain",
      line: "Heavy shards show up more. They fall fast and pay extra when they match.",
    },
    calm: {
      title: "Still well",
      line: "Career runs start a little slower today.",
    },
  };

  Chain.SPARK_AT = SPARK_AT;
  Chain.CALM_SLOW = CALM_SLOW;
  Chain.CALM_SECONDS = CALM_SECONDS;
  Chain.WILD_DAILY = WILD_DAILY;
  Chain.CRYSTAL_PAY = CRYSTAL_PAY;
  Chain.WIPE_PAY = WIPE_PAY;

  function blankCareer() {
    return {
      xp: 0,
      level: 1,
      unspent: 0,
      luck: 0,
      speed: 0,
      intensity: 0,
      coins: 0,
      wipeouts: 0,
      razes: 0,
      boosts: 0,
      boostArmed: false,
      well: "standard",
      ownedWells: [],
      spark: false,
      best: 0,
      runs: 0,
    };
  }

  function clampInt(value, max) {
    if (typeof value !== "number" || !Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(max, Math.floor(value)));
  }

  function owns(career, id) {
    const well = Chain.findWell(id);
    if (!Chain.WELLS.some((item) => item.id === id) && id !== well.id) return false;
    if (well.kind === "start") return true;
    if (well.kind === "unlock") return career.level >= well.need;
    return career.ownedWells.includes(well.id);
  }

  function tidyWells(career) {
    const shop = new Set(Chain.WELLS.filter((well) => well.kind === "shop").map((well) => well.id));
    const owned = [];
    for (const id of career.ownedWells) {
      if (shop.has(id) && !owned.includes(id)) owned.push(id);
    }
    career.ownedWells = owned;
    if (!owns(career, career.well)) career.well = "standard";
    return career;
  }

  function sanitizeCareer(raw) {
    const career = blankCareer();
    if (!raw || typeof raw !== "object") return career;
    const boosts = Math.min(2, clampInt(raw.boosts, 2));
    const owned = Array.isArray(raw.ownedWells)
      ? raw.ownedWells.filter((id) => typeof id === "string")
      : [];
    return tidyWells({
      xp: clampInt(raw.xp, 5e7),
      level: Math.max(1, clampInt(raw.level, 200) || 1),
      unspent: clampInt(raw.unspent, 200),
      luck: clampInt(raw.luck, 80),
      speed: clampInt(raw.speed, 80),
      intensity: clampInt(raw.intensity, 80),
      coins: clampInt(raw.coins, 1e6),
      wipeouts: Math.min(2, clampInt(raw.wipeouts, 2)),
      razes: Math.min(2, clampInt(raw.razes, 2)),
      boosts,
      boostArmed: raw.boostArmed === true && boosts > 0,
      well: typeof raw.well === "string" ? raw.well : "standard",
      ownedWells: owned,
      spark: raw.spark === true,
      best: clampInt(raw.best, 2e7),
      runs: clampInt(raw.runs, 1e5),
    });
  }

  function xpForLevel(level) {
    const raw = XP_BASE * XP_GROWTH ** (Math.max(1, Math.floor(level)) - 1);
    return Math.round(raw / 100) * 100;
  }

  function grantXp(career, amount) {
    const gain = Math.max(0, Math.floor(amount));
    if (!gain) return 0;
    career.xp += gain;
    let gained = 0;
    for (let i = 0; i < 40; i++) {
      const need = xpForLevel(career.level);
      if (career.xp < need) break;
      career.xp -= need;
      career.level += 1;
      career.unspent += 1;
      gained += 1;
    }
    return gained;
  }

  function wellsUnlocked(before, after) {
    return Chain.WELLS.filter((well) => well.kind === "unlock" && before < well.need && after >= well.need);
  }

  // First time career xp crosses 8,000: 50 gold, and a Raze if there's room in the bank.
  function firstSpark(career) {
    if (career.spark || (career.level <= 1 && career.xp < SPARK_AT)) return null;
    career.spark = true;
    career.coins += 50;
    if (career.razes < 2) {
      career.razes += 1;
      return "raze";
    }
    career.coins += 100;
    return "gold";
  }

  function wildChance(luck) {
    const curve = 0.22 * (1 - Math.exp(-Math.max(0, luck) * 0.18));
    return Math.min(0.27, BASE_WILD + curve);
  }

  function intensityPay(intensity) {
    return 1 + 2.05 * (1 - Math.exp(-Math.max(0, intensity) * 0.16));
  }

  function waySlow(speed) {
    const points = Math.max(0, speed);
    return {
      secs: Math.round((16 + points * 2.4) * 10) / 10,
      mult: Math.min(3.6, 2.15 + points * 0.14),
    };
  }

  function chainSlow(speed) {
    const points = Math.max(0, speed);
    if (points <= 0) return { secs: 0, mult: 1 };
    return {
      secs: Math.min(4.8, Math.round((0.9 + points * 0.38) * 10) / 10),
      mult: Math.min(2.35, 1.28 + points * 0.1),
    };
  }

  function chainGold(chain) {
    if (chain === 3) return 5;
    if (chain === 4) return 10;
    if (chain === 5) return 20;
    if (chain >= 6) return 40;
    return 0;
  }

  function spendPerk(career, stat) {
    if (career.unspent <= 0) return false;
    if (stat !== "luck" && stat !== "speed" && stat !== "intensity") return false;
    career.unspent -= 1;
    career[stat] += 1;
    return true;
  }

  function respec(career) {
    const spent = career.luck + career.speed + career.intensity;
    if (spent <= 0 || career.coins < 80) return false;
    career.coins -= 80;
    career.unspent += spent;
    career.luck = 0;
    career.speed = 0;
    career.intensity = 0;
    return true;
  }

  function buyRaze(career) {
    if (career.razes >= 2 || career.coins < 100) return false;
    career.coins -= 100;
    career.razes += 1;
    return true;
  }

  function buyWipe(career) {
    if (career.wipeouts >= 2 || career.coins < 100) return false;
    career.coins -= 100;
    career.wipeouts += 1;
    return true;
  }

  function buyBoost(career) {
    if (career.boosts >= 2 || career.coins < 250) return false;
    career.coins -= 250;
    career.boosts += 1;
    return true;
  }

  function toggleBoost(career) {
    if (career.boosts <= 0) {
      career.boostArmed = false;
      return false;
    }
    career.boostArmed = !career.boostArmed;
    return true;
  }

  function buyWell(career, id) {
    const well = Chain.WELLS.find((item) => item.id === id);
    if (!well || well.kind !== "shop" || career.ownedWells.includes(id) || career.coins < 50) {
      return false;
    }
    career.coins -= 50;
    career.ownedWells = [...career.ownedWells, id];
    career.well = id;
    return true;
  }

  function equipWell(career, id) {
    if (!owns(career, id)) return false;
    career.well = id;
    return true;
  }

  function dateKey(date = new Date()) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function dayNumber(key) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!match) return NaN;
    return Math.floor(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000);
  }

  function dailyFor(key) {
    const index = dayNumber(key);
    const kind = DAILY_KINDS[Number.isFinite(index) ? ((index % DAILY_KINDS.length) + DAILY_KINDS.length) % DAILY_KINDS.length : 0];
    return { kind, ...DAILIES[kind] };
  }

  function blankDay(date = new Date()) {
    return { key: dateKey(date), todayBest: 0, yesterdayBest: 0 };
  }

  function rollDay(record, date = new Date()) {
    const key = dateKey(date);
    if (record.key === key) return record;
    return {
      key,
      todayBest: 0,
      yesterdayBest: dayNumber(record.key) === dayNumber(key) - 1 ? record.todayBest : 0,
    };
  }

  function beatYesterday(todayBest, yesterdayBest, score) {
    return {
      todayBest: Math.max(todayBest, Math.floor(score)),
      beat: yesterdayBest > 0 && score > yesterdayBest && !(yesterdayBest > 0 && todayBest > yesterdayBest),
    };
  }

  Object.assign(Chain, {
    blankCareer,
    sanitizeCareer,
    owns,
    tidyWells,
    xpForLevel,
    grantXp,
    wellsUnlocked,
    firstSpark,
    wildChance,
    intensityPay,
    waySlow,
    chainSlow,
    chainGold,
    spendPerk,
    respec,
    buyRaze,
    buyWipe,
    buyBoost,
    toggleBoost,
    buyWell,
    equipWell,
    dateKey,
    dailyFor,
    blankDay,
    rollDay,
    beatYesterday,
  });
})(window.Chain || (window.Chain = {}));
