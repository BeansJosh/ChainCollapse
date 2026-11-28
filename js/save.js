(function (Chain) {
  const KEY = "chain-collapse-v1";
  const COOKIE = "cc_save";
  const DB = "chain-collapse";
  const STORE = "kv";
  const BOARD = "chain-collapse-board";

  function cleanName(value) {
    if (typeof value !== "string") return null;
    const name = value
      .normalize("NFKC")
      .replace(/[^A-Za-z0-9 ]+/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (name.length < 2 || name.length > 12 || !/[A-Za-z0-9]/.test(name)) return null;
    return name;
  }

  Chain.cleanName = cleanName;

  function num(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : 0;
  }

  function worth(json) {
    if (!json) return null;
    try {
      const data = JSON.parse(json);
      const career = data.career || {};
      const owned = Array.isArray(career.ownedWells) ? career.ownedWells.length : 0;
      const level = num(career.level);
      const score =
        num(data.best) +
        num(career.best) +
        num(career.xp) / 100 +
        num(career.coins) +
        Math.max(0, level - 1) * 1000 +
        num(career.runs) * 5 +
        owned * 25 +
        (data.skipTutorial === true ? 40 : 0) +
        num(data.todayBest) +
        (typeof data.name === "string" && data.name.length > 0 ? 5 : 0);
      return { at: num(data.savedAt), score, json };
    } catch {
      return null;
    }
  }

  function prefer(left, right) {
    const a = worth(left);
    const b = worth(right);
    if (!a) return right;
    if (!b) return left;
    if (a.score <= 0 && b.score > 0) return right;
    if (b.score <= 0 && a.score > 0) return left;
    if (a.at === b.at) return a.score >= b.score ? left : right;
    return a.at > b.at ? left : right;
  }

  function keep(next, previous) {
    const incoming = worth(next);
    const current = worth(previous);
    if (!incoming) return false;
    if (current && current.score > 20 && incoming.score <= 0) return false;
    return true;
  }

  function readLocal() {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }

  function readCookie() {
    try {
      const row = document.cookie.split("; ").find((part) => part.startsWith(`${COOKIE}=`));
      return row ? decodeURIComponent(row.slice(COOKIE.length + 1)) : null;
    } catch {
      return null;
    }
  }

  function writeLocal(json) {
    try {
      if (!keep(json, readLocal())) return;
      localStorage.setItem(KEY, json);
    } catch {
      /* private mode */
    }
  }

  function writeCookie(json) {
    try {
      if (!keep(json, readCookie())) return;
      const encoded = encodeURIComponent(json);
      if (encoded.length > 3800) return;
      const secure = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${COOKIE}=${encoded}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    } catch {
      /* ignore */
    }
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function readDb() {
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    return openDb()
      .then(
        (db) =>
          new Promise((resolve, reject) => {
            const request = db.transaction(STORE, "readonly").objectStore(STORE).get(KEY);
            request.onsuccess = () => resolve(typeof request.result === "string" ? request.result : null);
            request.onerror = () => reject(request.error);
          }),
      )
      .catch(() => null);
  }

  function writeDb(json) {
    if (typeof indexedDB === "undefined") return;
    readDb()
      .then((previous) => (keep(json, previous) ? openDb() : null))
      .then((db) => {
        if (db) db.transaction(STORE, "readwrite").objectStore(STORE).put(json, KEY);
      })
      .catch(() => {});
  }

  let asked = false;
  function persist() {
    if (asked || typeof navigator === "undefined" || !navigator.storage || !navigator.storage.persist) return;
    asked = true;
    navigator.storage.persist();
  }

  function blankProfile() {
    const day = Chain.blankDay();
    return {
      best: 0,
      sound: true,
      shake: true,
      coach: true,
      name: "",
      mode: "arcade",
      career: Chain.blankCareer(),
      skipTutorial: false,
      dayKey: day.key,
      todayBest: 0,
      yesterdayBest: 0,
    };
  }

  function parseProfile(json) {
    const profile = blankProfile();
    if (!json) return profile;
    try {
      const data = JSON.parse(json);
      const mode = data.mode === "career" ? "career" : "arcade";
      const day = Chain.rollDay({
        key: typeof data.dayKey === "string" ? data.dayKey : "",
        todayBest: typeof data.todayBest === "number" && Number.isFinite(data.todayBest) ? Math.max(0, data.todayBest) : 0,
        yesterdayBest:
          typeof data.yesterdayBest === "number" && Number.isFinite(data.yesterdayBest)
            ? Math.max(0, data.yesterdayBest)
            : 0,
      });
      return {
        best: typeof data.best === "number" && Number.isFinite(data.best) ? Math.max(0, data.best) : 0,
        sound: data.sound !== false,
        shake: true,
        coach: data.coach !== false,
        name: Chain.cleanName(data.name) || "",
        mode,
        career: Chain.sanitizeCareer(data.career),
        skipTutorial: data.skipTutorial === true || (data.skipTutorial == null && data.helpSeen === true),
        dayKey: day.key,
        todayBest: day.todayBest,
        yesterdayBest: day.yesterdayBest,
      };
    } catch {
      return profile;
    }
  }

  let writing = false;

  function commit(profile) {
    if (!writing || !profile) return;
    const json = JSON.stringify({ ...profile, savedAt: Date.now() });
    writeLocal(json);
    writeCookie(json);
    writeDb(json);
    persist();
  }

  // localStorage and the cookie are sync. IndexedDB can win a moment later if it holds the richer save.
  function loadProfile(getProfile, apply) {
    const initialJson = prefer(readLocal(), readCookie());
    const initial = parseProfile(initialJson);
    apply(initial);
    const snapshot = JSON.stringify(initial);
    let settled = false;
    const finish = (dbJson) => {
      if (settled) return;
      settled = true;
      const live = getProfile();
      if (JSON.stringify(live) === snapshot && dbJson) {
        const better = prefer(initialJson, dbJson);
        if (better && better !== initialJson) apply(parseProfile(better));
      }
      writing = true;
      commit(getProfile());
    };
    const timer = window.setTimeout(() => finish(null), 700);
    readDb().then((json) => {
      window.clearTimeout(timer);
      finish(json);
    });
  }

  function loadBoard() {
    try {
      const raw = JSON.parse(localStorage.getItem(BOARD) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((row) => row && typeof row.handle === "string" && typeof row.score === "number")
        .map((row) => ({ handle: row.handle, score: Math.max(0, Math.floor(row.score)) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 20);
    } catch {
      return [];
    }
  }

  function submitScore(handle, score) {
    const name = Chain.cleanName(handle);
    const points = Math.floor(score);
    if (!name) return { ok: false, message: "Use 2–12 letters or numbers." };
    if (points < 1) return { ok: false, message: "Score a run before submitting." };
    const rows = loadBoard();
    const existing = rows.find((row) => row.handle.toLowerCase() === name.toLowerCase());
    let saved = false;
    if (!existing) {
      rows.push({ handle: name, score: points });
      saved = true;
    } else if (points > existing.score) {
      existing.score = points;
      existing.handle = name;
      saved = true;
    }
    rows.sort((a, b) => b.score - a.score);
    const kept = rows.slice(0, 20);
    try {
      localStorage.setItem(BOARD, JSON.stringify(kept));
    } catch {
      return { ok: false, message: "Couldn't submit. Try again.", rows: kept };
    }
    return {
      ok: true,
      saved,
      rows: kept,
      message: saved ? "Your best is on the board." : "Kept the higher score for that name.",
    };
  }

  Chain.blankProfile = blankProfile;
  Chain.loadProfile = loadProfile;
  Chain.writeProfile = commit;
  Chain.loadBoard = loadBoard;
  Chain.submitScore = submitScore;
  Chain.markSaving = function markSaving() {
    writing = true;
  };
})(window.Chain || (window.Chain = {}));
