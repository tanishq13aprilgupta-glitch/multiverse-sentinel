let ac = null;
let musicInterval = null;
window.audioOn = true;

function initSfx() {
  if (!ac) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) ac = new Ctx();
  }
  if (ac && ac.state === "suspended") ac.resume();
}

function toggleAudio() {
  initSfx();
  window.audioOn = !window.audioOn;
  const b = document.getElementById("sndBtn");
  if (b) b.textContent = window.audioOn ? "ON" : "OFF";
  if (!window.audioOn) stopMusic();
}

function playTone(freq, endFreq, dur, type, vol) {
  if (!window.audioOn) return;
  initSfx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), ac.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.1, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur + 0.02);
}

function sfxBlast(pitchMul) {
  const m = pitchMul || 1;
  playTone(680 * m, 150 * m, 0.22, "sawtooth", 0.09);
  playTone(320 * m, 90, 0.25, "triangle", 0.08);
}

function sfxHit() {
  playTone(160, 45, 0.15, "square", 0.1);
}

function sfxShield() {
  playTone(260, 520, 0.3, "sine", 0.08);
}

function sfxDash() {
  playTone(420, 980, 0.18, "triangle", 0.08);
}

function sfxJump() {
  playTone(180, 460, 0.2, "sine", 0.07);
}

function sfxUlt() {
  playTone(140, 35, 0.75, "sawtooth", 0.14);
  playTone(540, 120, 0.65, "triangle", 0.1);
}

function sfxVictory() {
  [440, 554, 659, 880].forEach((f, i) => {
    setTimeout(() => playTone(f, f * 1.02, 0.25, "triangle", 0.08), i * 110);
  });
}

function startMusic() {
  if (!window.audioOn || musicInterval) return;
  initSfx();
  const notes = [110, 130.8, 146.8, 98];
  let idx = 0;
  musicInterval = setInterval(() => {
    if (!window.audioOn) return;
    playTone(notes[idx % notes.length], notes[idx % notes.length] * 0.98, 0.9, "triangle", 0.025);
    idx++;
  }, 1100);
}

function stopMusic() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
}
