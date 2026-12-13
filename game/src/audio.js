/**
 * JEWELGARDEN - Tiny WebAudio synth audio manager.
 */

export function createAudio() {
  let ctx = null;
  let masterGain = null;
  let lastStepTime = 0;

  const getCtx = () => {
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.15, ctx.currentTime);
      masterGain.connect(ctx.destination);
      return ctx;
    } catch {
      return null;
    }
  };

  const playTone = (freq, type, startTime, duration, gainVal = 0.1) => {
    const c = getCtx();
    if (!c || !masterGain) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(gainVal, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(startTime);
      osc.stop(startTime + duration);
    } catch {}
  };

  return {
    start() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        playTone(440, 'triangle', now, 0.15, 0.1);
        playTone(659.25, 'triangle', now + 0.05, 0.2, 0.1);
      } catch {}
    },
    step() {
      const c = getCtx();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      if (now - lastStepTime < 0.09) return;
      lastStepTime = now;
      try {
        playTone(220, 'sine', now, 0.03, 0.03);
      } catch {}
    },
    gem() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, i) => {
          playTone(freq, 'sine', now + i * 0.06, 0.12, 0.1);
        });
      } catch {}
    },
    key() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        playTone(880, 'triangle', now, 0.25, 0.12);
        playTone(1320, 'sine', now + 0.04, 0.2, 0.08);
      } catch {}
    },
    door() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        const chord = [261.63, 329.63, 392.00, 523.25];
        chord.forEach((freq, i) => {
          playTone(freq, 'triangle', now + i * 0.04, 0.3, 0.1);
        });
      } catch {}
    },
    hazard() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(60, now + 0.25);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.25);
      } catch {}
    },
    pad() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(900, now + 0.35);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.1, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.35);
      } catch {}
    },
    bump() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        playTone(110, 'sine', now, 0.08, 0.08);
      } catch {}
    },
    hint() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        playTone(783.99, 'sine', now, 0.2, 0.08);
        playTone(987.77, 'sine', now + 0.08, 0.2, 0.08);
      } catch {}
    },
    click() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        playTone(600, 'sine', now, 0.03, 0.05);
      } catch {}
    },
    win() {
      const c = getCtx();
      if (!c || !masterGain) return;
      try {
        const now = c.currentTime;
        const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
        notes.forEach((freq, i) => {
          playTone(freq, 'triangle', now + i * 0.09, 0.3, 0.12);
        });
      } catch {}
    }
  };
}
