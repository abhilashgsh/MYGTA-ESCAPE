// ============================================================
// AUDIO SYSTEM (Web Audio API - procedural sounds)
// ============================================================
let audioCtx = null, engineOsc = null, engineGain = null, sirenOsc = null, sirenGain = null;
let audioReady = false;

function initAudio() {
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    // Engine sound
    engineOsc = audioCtx.createOscillator();
    engineGain = audioCtx.createGain();
    const engineFilter = audioCtx.createBiquadFilter();
    engineFilter.type = 'lowpass'; engineFilter.frequency.value = 400;
    engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(audioCtx.destination);
    engineOsc.start();

    // Siren sound
    sirenOsc = audioCtx.createOscillator();
    sirenGain = audioCtx.createGain();
    const sirenFilter = audioCtx.createBiquadFilter();
    sirenFilter.type = 'bandpass'; sirenFilter.frequency.value = 700; sirenFilter.Q.value = 2;
    sirenOsc.type = 'sine'; sirenOsc.frequency.value = 600;
    sirenGain.gain.value = 0;
    sirenOsc.connect(sirenFilter);
    sirenFilter.connect(sirenGain);
    sirenGain.connect(audioCtx.destination);
    sirenOsc.start();

    audioReady = true;
  } catch (e) { console.warn('Audio init failed:', e); }
}

function updateAudio(playerSpeed, maxSpeed, nearestPoliceDist, time) {
  if (!audioReady) return;
  const t = audioCtx.currentTime;
  // Engine: pitch and volume vary with speed
  const spdRatio = Math.abs(playerSpeed) / maxSpeed;
  engineOsc.frequency.setTargetAtTime(55 + spdRatio * 180, t, 0.1);
  engineGain.gain.setTargetAtTime(0.03 + spdRatio * 0.07, t, 0.1);
  // Siren: alternate frequency, volume based on distance
  const sirenFreq = Math.sin(time * 4) > 0 ? 780 : 620;
  sirenOsc.frequency.setTargetAtTime(sirenFreq, t, 0.05);
  const sirenVol = nearestPoliceDist < 800 ? Math.max(0, 0.08 * (1 - nearestPoliceDist / 800)) : 0;
  sirenGain.gain.setTargetAtTime(sirenVol, t, 0.1);
}

function playCrash() {
  if (!audioReady) return;
  const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.15, audioCtx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() - 0.5) * Math.exp(-i / (audioCtx.sampleRate * 0.03));
  const src = audioCtx.createBufferSource(); src.buffer = buf;
  const g = audioCtx.createGain(); g.gain.value = 0.2;
  src.connect(g); g.connect(audioCtx.destination); src.start();
}

function stopAudio() {
  if (!audioReady) return;
  engineGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.1);
  sirenGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.1);
}
