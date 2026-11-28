// Synthesized WebAudio for Gobble Rescue 2: gobbles, coin pops, danger
// stings and a little folk loop. Nothing is loaded; every sound is built
// from oscillators, and the music tempo follows the zone.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let tempo = 116;
  let step = 0;

  // A bouncy folk line in C major pentatonic, one bar looping.
  const MELODY = [72, 76, 79, 81, 79, 76, 74, 72, 69, 72, 76, 79, 81, 79, 76, 72];
  const BASS = [48, 48, 55, 48, 53, 48, 55, 48];

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch { return false; }
    return true;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ctx || muted) return;
    try {
      const t0 = ctx.currentTime + when;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch { /* sound is garnish, never fatal */ }
  }

  function playStep() {
    if (!ctx || muted) return;
    const beat = 60 / tempo / 2;
    const note = MELODY[step % MELODY.length];
    const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
    tone(midi(note), beat * 0.9, 'triangle', 0.10);
    if (step % 2 === 0) tone(midi(BASS[(step / 2 | 0) % BASS.length]), beat * 1.6, 'sine', 0.12);
    step += 1;
  }

  return {
    unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    setTempo(bpm) { tempo = bpm; },
    startMusic() {
      if (!ensure() || musicTimer) return;
      musicTimer = setInterval(playStep, 60 / tempo / 2 * 1000);
    },
    stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } },
    toggleMute() { muted = !muted; return muted; },
    gobble() { tone(420, 0.09, 'sawtooth', 0.12, 0, 260); tone(520, 0.08, 'sawtooth', 0.10, 0.09, 300); tone(380, 0.12, 'sawtooth', 0.10, 0.17, 240); },
    coin() { tone(880, 0.08, 'sine', 0.14); tone(1320, 0.14, 'sine', 0.12, 0.07); },
    feather() { tone(660, 0.1, 'sine', 0.13, 0, 990); tone(990, 0.1, 'sine', 0.13, 0.08, 1320); tone(1320, 0.18, 'sine', 0.12, 0.16, 1760); },
    hurt() { tone(220, 0.25, 'sawtooth', 0.16, 0, 90); },
    sting() { tone(311, 0.3, 'sawtooth', 0.14, 0, 233); tone(233, 0.4, 'sawtooth', 0.12, 0.12, 155); },
    jump() { tone(300, 0.12, 'square', 0.06, 0, 520); },
    stomp() { tone(140, 0.18, 'sine', 0.22, 0, 55); tone(90, 0.12, 'square', 0.10, 0.02, 45); },
    spring() { tone(220, 0.22, 'sine', 0.16, 0, 880); },
    cage() { tone(523, 0.1, 'triangle', 0.14); tone(659, 0.1, 'triangle', 0.14, 0.09); tone(784, 0.22, 'triangle', 0.14, 0.18); },
    hawk() { tone(1200, 0.15, 'sawtooth', 0.09, 0, 700); tone(900, 0.2, 'sawtooth', 0.08, 0.12, 500); },
    tractor() { tone(70, 0.3, 'sawtooth', 0.12, 0, 55); tone(105, 0.2, 'square', 0.06, 0.1, 80); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.14, i * 0.13)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.16)); },
  };
}
