const bgmFiles = import.meta.glob?.('../../assets/Sound/*.wav', {
  eager: true,
  import: 'default',
}) ?? {};

const resolveBgmUrl = (filename) => {
  const entry = Object.entries(bgmFiles).find(([path]) => path.endsWith(`/${filename}`));
  return entry ? entry[1] : null;
};

const MAP_BGM_TRACKS = {
  classic: { type: 'file', file: 'sound.wav' },
  fog: { type: 'file', file: 'sound2.wav' },
  chaotiles: { type: 'file', file: 'sound3.wav' },
  mix: {
    type: 'synth',
    notes: [262, 330, 392, 523, 392, 330, 294, 349, 440, 587, 440, 349],
    stepMs: 210,
  },
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.lastDotAt = 0;
    this.dotToggle = false;
    this.bgmAudio = null;
    this.bgmSynthTimer = null;
    this.bgmUnlockCleanup = null;
    this.activeMapId = null;
  }

  getContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.08, type = 'sine', volume = 0.12, delay = 0 } = {}) {
    const ctx = this.getContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.01);
  }

  playMapBgm(mapId) {
    const id = String(mapId ?? 'classic').toLowerCase();
    if (this.activeMapId === id && (this.bgmAudio || this.bgmSynthTimer)) return;
    this.stopBgm();
    if (typeof window === 'undefined') return;

    const track = MAP_BGM_TRACKS[id] ?? MAP_BGM_TRACKS.classic;
    this.activeMapId = id;

    if (track.type === 'file' && typeof Audio !== 'undefined') {
      const url = resolveBgmUrl(track.file);
      if (!url) return;
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = 0.28;
      this.bgmAudio = audio;

      const tryPlay = () => {
        if (this.bgmAudio !== audio) return;
        audio.play().catch(() => {
          this.scheduleBgmUnlock(tryPlay);
        });
      };
      tryPlay();
      return;
    }

    if (track.type === 'synth') {
      let step = 0;
      this.bgmSynthTimer = window.setInterval(() => {
        if (this.activeMapId !== id) return;
        const freq = track.notes[step % track.notes.length];
        step += 1;
        this.playTone({ freq, duration: 0.16, type: 'triangle', volume: 0.045 });
      }, track.stepMs);
    }
  }

  scheduleBgmUnlock(callback) {
    if (this.bgmUnlockCleanup || typeof window === 'undefined') return;
    const unlock = () => {
      this.clearBgmUnlock();
      callback();
    };
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('pointerdown', unlock, { once: true });
    this.bgmUnlockCleanup = () => {
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('pointerdown', unlock);
    };
  }

  clearBgmUnlock() {
    this.bgmUnlockCleanup?.();
    this.bgmUnlockCleanup = null;
  }

  stopBgm() {
    this.activeMapId = null;
    this.clearBgmUnlock();
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio.currentTime = 0;
      this.bgmAudio = null;
    }
    if (this.bgmSynthTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmSynthTimer);
      this.bgmSynthTimer = null;
    }
  }

  playDot() {
    const now = Date.now();
    if (now - this.lastDotAt < 90) return;
    this.lastDotAt = now;
    this.dotToggle = !this.dotToggle;
    this.playTone({
      freq: this.dotToggle ? 460 : 560,
      duration: 0.055,
      type: 'triangle',
      volume: 0.07,
    });
  }

  playFruit() {
    this.playTone({ freq: 587, duration: 0.08, type: 'triangle', volume: 0.12, delay: 0 });
    this.playTone({ freq: 784, duration: 0.08, type: 'triangle', volume: 0.12, delay: 0.07 });
    this.playTone({ freq: 1046, duration: 0.12, type: 'triangle', volume: 0.14, delay: 0.14 });
  }

  playEatGhost() {
    this.playTone({ freq: 320, endFreq: 880, duration: 0.18, type: 'sawtooth', volume: 0.11 });
  }

  playSkill() {
    this.playTone({ freq: 520, endFreq: 980, duration: 0.16, type: 'sine', volume: 0.1 });
  }

  playRollCommon() {
    this.playTone({ freq: 523, duration: 0.09, type: 'triangle', volume: 0.1 });
  }

  playRollRare() {
    this.playTone({ freq: 587, duration: 0.09, type: 'triangle', volume: 0.11, delay: 0 });
    this.playTone({ freq: 880, duration: 0.13, type: 'triangle', volume: 0.12, delay: 0.08 });
  }

  playLoseLife() {
    this.playTone({ freq: 440, endFreq: 160, duration: 0.32, type: 'sawtooth', volume: 0.12 });
  }

  playWin() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      this.playTone({ freq, duration: 0.14, type: 'triangle', volume: 0.13, delay: i * 0.11 });
    });
  }

  playLose() {
    [392, 349, 311, 261].forEach((freq, i) => {
      this.playTone({ freq, duration: 0.18, type: 'sawtooth', volume: 0.1, delay: i * 0.14 });
    });
  }
}

export const soundEngine = new SoundEngine();
