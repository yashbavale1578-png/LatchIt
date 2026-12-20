/**
 * Original Web Audio API sound engine synthesized from scratch for Latch It!
 * Zero external audio files, zero third-party samples, zero copyright risk.
 *
 * Profiles:
 *  - 'calm'  (default): warm low-pass filtered sine/triangle chimes, gentle attack, organic tail.
 *  - 'crisp' (sharper): brighter glass/detent pings with tighter envelope and harmonic snap.
 *  - 'muted': silent.
 */

let sharedCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * Play one soft sculpted tone with optional low-pass warmth and harmonic shimmer.
 */
function playTone(ctx, {
  freq,
  endFreq = null,
  type = 'sine',
  startOffset = 0,
  attack = 0.018,
  decay = 0.36,
  gain = 0.16,
  filterFreq = 1800,
  overtoneGain = 0,
}) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + attack + decay * 0.85);
  }

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, now);
  filter.Q.setValueAtTime(0.7, now);

  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(gain, now + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);

  osc.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + attack + decay + 0.04);

  // Subtle warm harmonic overtone for tactile wooden/glass richness
  if (overtoneGain > 0) {
    const over = ctx.createOscillator();
    const oAmp = ctx.createGain();
    over.type = 'sine';
    over.frequency.setValueAtTime(freq * 2.0, now);
    oAmp.gain.setValueAtTime(0.0001, now);
    oAmp.gain.linearRampToValueAtTime(overtoneGain, now + attack * 0.7);
    oAmp.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay * 0.55);
    over.connect(filter);
    oAmp.connect(amp);
    over.start(now);
    over.stop(now + attack + decay * 0.65);
  }
}

/**
 * Play a short subtle noise burst filtered like a soft felt/key click (Crisp mode only).
 */
function playSoftTick(ctx, { startOffset = 0, gain = 0.04, freq = 3200 }) {
  const now = ctx.currentTime + startOffset;
  const dur = 0.025;
  const bufferSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, now);
  filter.Q.setValueAtTime(1.4, now);

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  src.start(now);
}

/**
 * Public API:
 *   playLatchSound('notify' | 'approve' | 'undo' | 'flag' | 'all_clear', { profile, volume })
 */
export function playLatchSound(kind = 'notify', options = {}) {
  const profile = options.profile || 'calm';
  const volume = typeof options.volume === 'number' ? Math.max(0, Math.min(1, options.volume)) : 0.45;
  if (profile === 'muted' || volume <= 0.005) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const g = volume * 0.28;

  if (profile === 'calm') {
    // Warm, organic felt/marimba & raindrop harmonics (low fatigue, cozy feel)
    if (kind === 'approve') {
      playTone(ctx, { freq: 392.0, type: 'sine', attack: 0.022, decay: 0.38, gain: g * 0.85, filterFreq: 1350, overtoneGain: g * 0.12 });
      playTone(ctx, { freq: 523.25, type: 'sine', startOffset: 0.085, attack: 0.024, decay: 0.56, gain: g * 0.9, filterFreq: 1500, overtoneGain: g * 0.1 });
    } else if (kind === 'all_clear') {
      // Gentle rising pentatonic harp bloom
      playTone(ctx, { freq: 392.0, type: 'sine', startOffset: 0.0, attack: 0.026, decay: 0.65, gain: g * 0.72, filterFreq: 1400 });
      playTone(ctx, { freq: 493.88, type: 'sine', startOffset: 0.11, attack: 0.026, decay: 0.7, gain: g * 0.72, filterFreq: 1500 });
      playTone(ctx, { freq: 587.33, type: 'sine', startOffset: 0.22, attack: 0.028, decay: 0.88, gain: g * 0.78, filterFreq: 1650, overtoneGain: g * 0.08 });
    } else if (kind === 'undo' || kind === 'flag') {
      // Soft descending wooden tap
      playTone(ctx, { freq: 329.63, endFreq: 261.63, type: 'triangle', attack: 0.018, decay: 0.28, gain: g * 0.68, filterFreq: 900 });
    } else {
      // 'notify': gentle water-drop / cloud chime
      playTone(ctx, { freq: 440.0, endFreq: 432.0, type: 'sine', attack: 0.025, decay: 0.42, gain: g * 0.72, filterFreq: 1200, overtoneGain: g * 0.09 });
      playTone(ctx, { freq: 587.33, type: 'sine', startOffset: 0.12, attack: 0.025, decay: 0.5, gain: g * 0.5, filterFreq: 1300 });
    }
    return;
  }

  // 'crisp': sharper glass ping + tactile mechanical key tick
  if (kind === 'approve') {
    playSoftTick(ctx, { startOffset: 0, gain: g * 0.35, freq: 3400 });
    playTone(ctx, { freq: 659.25, type: 'triangle', attack: 0.005, decay: 0.16, gain: g * 0.9, filterFreq: 4200, overtoneGain: g * 0.24 });
    playTone(ctx, { freq: 987.77, type: 'sine', startOffset: 0.06, attack: 0.004, decay: 0.24, gain: g * 0.88, filterFreq: 5200, overtoneGain: g * 0.2 });
  } else if (kind === 'all_clear') {
    playSoftTick(ctx, { startOffset: 0, gain: g * 0.28, freq: 3800 });
    playTone(ctx, { freq: 587.33, type: 'triangle', startOffset: 0.0, attack: 0.005, decay: 0.22, gain: g * 0.78, filterFreq: 4600 });
    playTone(ctx, { freq: 783.99, type: 'triangle', startOffset: 0.07, attack: 0.005, decay: 0.24, gain: g * 0.82, filterFreq: 4800 });
    playTone(ctx, { freq: 1174.66, type: 'sine', startOffset: 0.14, attack: 0.004, decay: 0.38, gain: g * 0.86, filterFreq: 5600, overtoneGain: g * 0.16 });
  } else if (kind === 'undo' || kind === 'flag') {
    playSoftTick(ctx, { startOffset: 0, gain: g * 0.42, freq: 2100 });
    playTone(ctx, { freq: 440.0, endFreq: 293.66, type: 'triangle', attack: 0.004, decay: 0.12, gain: g * 0.76, filterFreq: 2600 });
  } else {
    // 'notify': bright glass bell ping
    playSoftTick(ctx, { startOffset: 0, gain: g * 0.25, freq: 4100 });
    playTone(ctx, { freq: 880.0, type: 'sine', attack: 0.004, decay: 0.28, gain: g * 0.8, filterFreq: 5000, overtoneGain: g * 0.2 });
    playTone(ctx, { freq: 1318.5, type: 'sine', startOffset: 0.055, attack: 0.004, decay: 0.24, gain: g * 0.48, filterFreq: 5600 });
  }
}
