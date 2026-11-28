(function (Chain) {
  const D4 = 293.66;
  const E4 = 329.63;
  const F4 = 349.23;
  const G4 = 392;
  const A4 = 440;
  const Bb4 = 466.16;
  const C5 = 523.25;
  const D5 = 587.33;

  const MELODY = [
    [D5, 2],
    0,
    [A4, 1],
    [F4, 1],
    [G4, 2],
    0,
    [A4, 2],
    0,
    [D5, 2],
    0,
    [C5, 2],
    0,
    [A4, 2],
    0,
    [F4, 1],
    0,
    [G4, 2],
    0,
    [Bb4, 2],
    0,
    [A4, 1],
    [G4, 1],
    [F4, 2],
    0,
    [D4, 1],
    [F4, 1],
    [E4, 1],
    [D4, 1],
    [A4, 2],
    0,
    [D5, 2],
    0,
  ];

  const CHORDS = [
    [146.83, 220, 293.66],
    [174.61, 220, 349.23],
    [174.61, 220, 261.63],
    [110, 164.81, 220],
  ];

  Chain.createAudio = function createAudio() {
    let ctx = null;
    let master = null;
    let sfx = null;
    let music = null;
    let lead = null;
    let tone = null;
    let noise = null;
    let muted = false;
    let lastShift = 0;
    let playing = false;
    let step = 0;
    let nextAt = 0;

    function ensure() {
      if (ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.78;
      sfx = ctx.createGain();
      sfx.gain.value = 0.38;
      const sfxFilter = ctx.createBiquadFilter();
      sfxFilter.type = "lowpass";
      sfxFilter.frequency.value = 2800;
      sfx.connect(sfxFilter);
      sfxFilter.connect(master);

      music = ctx.createGain();
      music.gain.value = 0.62;
      tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = 1800;
      tone.Q.value = 0.6;
      music.connect(tone);
      tone.connect(master);

      lead = ctx.createGain();
      lead.gain.value = 1;
      const delay = ctx.createDelay();
      delay.delayTime.value = 0.14;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.16;
      const wet = ctx.createGain();
      wet.gain.value = 0.14;
      lead.connect(music);
      lead.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(music);

      const rate = ctx.sampleRate;
      noise = ctx.createBuffer(1, rate, rate);
      const data = noise.getChannelData(0);
      let seed = 1;
      for (let i = 0; i < rate; i++) {
        seed = (seed * 16807) % 2147483647;
        data[i] = (seed / 2147483647) * 2 - 1;
      }
      master.connect(ctx.destination);
    }

    function toneAt(dest, freq, dur, type, gain, when, slide) {
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), when);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), when + dur);
      amp.gain.setValueAtTime(1e-4, when);
      amp.gain.exponentialRampToValueAtTime(Math.max(2e-4, gain), when + 0.012);
      amp.gain.exponentialRampToValueAtTime(1e-4, when + dur);
      osc.connect(amp);
      amp.connect(dest);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    }

    function noiseAt(when, dur, gain, bright) {
      if (!ctx || !music || !noise) return;
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = bright ? "highpass" : "lowpass";
      filter.frequency.value = bright ? 4200 : 220;
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(gain, when);
      amp.gain.exponentialRampToValueAtTime(1e-4, when + dur);
      source.connect(filter);
      filter.connect(amp);
      amp.connect(music);
      source.start(when);
      source.stop(when + dur + 0.02);
    }

    function startBed() {
      if (!ctx || playing) return;
      playing = true;
      step = 0;
      nextAt = ctx.currentTime + 0.05;
    }

    function stopBed() {
      playing = false;
    }

    function pump(energy) {
      ensure();
      if (!ctx || !music || !lead || !tone) return;
      const level = Math.max(0, Math.floor(energy));
      if (level <= 0 || muted || ctx.state === "suspended") {
        if (playing && (level <= 0 || muted)) stopBed();
        return;
      }
      if (!playing) startBed();
      const beat = 60 / Math.min(132, 94 + Math.min(10, level - 1) * 4) / 2;
      const cutoff = Math.min(2000, 980 + (level - 1) * 120);
      tone.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.2);
      music.gain.setTargetAtTime(0.42 + Math.min(0.16, (level - 1) * 0.018), ctx.currentTime, 0.15);
      const horizon = ctx.currentTime + 0.28;
      while (nextAt < horizon) {
        const index = step % MELODY.length;
        const chord = CHORDS[Math.floor(index / 8) % CHORDS.length] || CHORDS[0];
        if (index % 8 === 0) {
          for (const note of chord) toneAt(music, note, beat * 7.4, "sine", 0.012, nextAt);
          toneAt(music, chord[0] || 146, beat * 3.2, "triangle", 0.045, nextAt);
        } else if (level >= 2 && index % 8 === 4) {
          toneAt(music, chord[1] || 220, beat * 2.4, "triangle", 0.03, nextAt);
        }
        const note = MELODY[index] || 0;
        if (note !== 0) {
          const [freq, length] = note;
          toneAt(lead, freq, beat * length * 0.96, "triangle", 0.042, nextAt);
          if (level >= 4) toneAt(music, freq / 2, beat * length * 0.9, "sine", 0.016, nextAt);
        }
        if (level >= 3 && (index % 8 === 0 || index % 8 === 4)) {
          toneAt(music, 72, 0.16, "sine", 0.04, nextAt);
        }
        if (level >= 7 && index % 4 === 2) noiseAt(nextAt, 0.03, 0.006, true);
        step += 1;
        nextAt += beat;
      }
    }

    function unlock() {
      ensure();
      if (ctx && ctx.state === "suspended") ctx.resume();
      if (master) master.gain.value = muted ? 0 : 0.78;
    }

    function resume() {
      if (ctx && ctx.state === "suspended") ctx.resume();
    }

    function setMuted(next) {
      muted = next;
      if (master) master.gain.value = next ? 0 : 0.78;
      if (next) stopBed();
    }

    function play(event) {
      if (!ctx || !sfx) return;
      const bus = sfx;
      const now = ctx.currentTime;
      if (event.type === "shift") {
        if (now - lastShift < 0.05) return;
        lastShift = now;
        toneAt(bus, 740, 0.045, "triangle", 0.009, now);
      } else if (event.type === "rotate") {
        toneAt(bus, 523.25, 0.06, "triangle", 0.014, now);
        toneAt(bus, 784, 0.07, "sine", 0.01, now + 0.04);
      } else if (event.type === "lock") {
        toneAt(bus, 146.83, 0.07, "square", 0.028, now);
        toneAt(bus, 293.66, 0.05, "triangle", 0.014, now);
      } else if (event.type === "clear") {
        const root = 523.25 * 1.18 ** Math.min(5, event.chain - 1);
        toneAt(bus, root, 0.14, "square", 0.03, now);
        toneAt(bus, root * 1.5, 0.16, "triangle", 0.02, now + 0.05);
        if (event.chain >= 3) toneAt(bus, root * 2, 0.18, "square", 0.016, now + 0.09);
      } else if (event.type === "allclear") {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
          toneAt(bus, freq, 0.2, "square", 0.028, now + index * 0.07);
        });
      } else if (event.type === "lastchance") {
        toneAt(bus, 220, 0.08, "square", 0.04, now);
        toneAt(bus, 440, 0.1, "square", 0.035, now + 0.08);
        toneAt(bus, 880, 0.16, "square", 0.03, now + 0.16);
      } else if (event.type === "wild") {
        toneAt(bus, 523.25, 0.08, "square", 0.03, now);
        toneAt(bus, 659.25, 0.1, "triangle", 0.028, now + 0.06);
        toneAt(bus, 987.77, 0.16, "square", 0.022, now + 0.12);
      } else if (event.type === "levelup") {
        [523.25, 659.25, 783.99].forEach((freq, index) => {
          toneAt(bus, freq, 0.16, "square", 0.026, now + index * 0.06);
        });
      } else if (event.type === "coins") {
        toneAt(bus, 1318.5, 0.07, "square", 0.016, now);
        toneAt(bus, 1760, 0.08, "triangle", 0.012, now + 0.05);
      } else if (event.type === "wipe" || event.type === "raze") {
        toneAt(bus, 196, 0.12, "triangle", 0.035, now);
        toneAt(bus, event.type === "raze" ? 523.25 : 392, 0.16, "triangle", 0.02, now + 0.05);
      } else if (event.type === "over") {
        stopBed();
        toneAt(bus, 392, 0.42, "triangle", 0.035, now);
        toneAt(bus, 196, 0.5, "sine", 0.028, now);
      } else if (event.type === "continue") {
        startBed();
        toneAt(bus, 659.25, 0.1, "square", 0.028, now);
        toneAt(bus, 880, 0.14, "triangle", 0.018, now + 0.06);
      } else if (event.type === "start") {
        startBed();
      }
    }

    return { unlock, resume, setMuted, play, pump };
  };
})(window.Chain || (window.Chain = {}));
