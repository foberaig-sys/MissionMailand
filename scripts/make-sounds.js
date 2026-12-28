// Erzeugt die Geräusche der Mini-Games aus reiner Mathematik: node scripts/make-sounds.js
const fs = require('fs');
const path = require('path');

const RATE = 32000;
const OUT = path.join(__dirname, '../assets/sounds');
// Fester Startwert, damit jede Ausführung dieselben Dateien ergibt.
let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

/** Tiefpass, dessen Grenzfrequenz sich mit der Zeit ändern darf. */
const lowpass = (cut) => {
  let y = 0;
  return (x, t) => (y += (1 - Math.exp((-2 * Math.PI * cut(t)) / RATE)) * (x - y));
};
const highpass = (cut) => {
  const low = lowpass(() => cut);
  return (x, t) => x - low(x, t);
};
/** Ton, dessen Höhe sich ändern darf. */
const tone = (freq, shape = Math.sin) => {
  let phase = 0;
  return (t) => shape((phase += (2 * Math.PI * freq(t)) / RATE));
};
const decay = (t, start, length) => (t < start ? 0 : Math.exp(-(t - start) / length));

function save(name, seconds, make, { peak = 0.9, loop = 0 } = {}) {
  const extra = Math.round(loop * RATE);
  const n = Math.round(seconds * RATE);
  const raw = Float64Array.from({ length: n + extra }, (_, i) => make(i / RATE));
  // Für Schleifen blendet das Ende in den Anfang über, sonst knackst es.
  for (let i = 0; i < extra; i++) raw[i] = raw[i] * Math.sqrt(i / extra) + raw[n + i] * Math.sqrt(1 - i / extra);
  const data = raw.subarray(0, n);
  if (!loop) for (let i = 0; i < 400; i++) data[n - 1 - i] *= i / 400;
  const max = data.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + n * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(n * 2, 40);
  data.forEach((x, i) => wav.writeInt16LE(Math.round((x / max) * peak * 32767), 44 + i * 2));
  fs.writeFileSync(path.join(OUT, `${name}.wav`), wav);
}

fs.mkdirSync(OUT, { recursive: true });

// Uhrwerk: „Tick“ hell, „Tack“ etwas tiefer, je mit kurzem Nachklang des Gehäuses.
for (const [name, pitch] of [['tick', 1], ['tack', 0.76]]) {
  const hp = highpass(1800);
  const a = tone(() => 2650 * pitch);
  const b = tone(() => 980 * pitch);
  save(name, 0.16, (t) => hp(noise(), t) * decay(t, 0, 0.0035) + 0.55 * a(t) * decay(t, 0, 0.011) + 0.5 * b(t) * decay(t, 0, 0.026));
}

// Zündschnur: leises Zischen mit unregelmäßigem Knistern.
{
  const hp = highpass(2600);
  const lp = lowpass(() => 9000);
  let crackle = 0;
  save('fuse', 3, (t) => {
    if (noise() > 0.9988) crackle = 1;
    crackle *= 0.985;
    return lp(hp(noise(), t), t) * (0.42 + 0.12 * Math.sin(2 * Math.PI * 7 * t) + crackle * 1.9);
  }, { peak: 0.5, loop: 0.25 });
}

// Explosion: Knall, tiefer Druck, rollendes Grollen und herabfallende Teile.
{
  const rumble = lowpass((t) => 150 + 5200 * Math.exp(-t / 0.16));
  const far = lowpass(() => 170);
  const sub = tone((t) => 34 + 92 * Math.exp(-t / 0.13));
  const debris = highpass(1500);
  let bit = 0;
  save('boom', 3.2, (t) => {
    if (t > 0.35 && noise() > 0.9992) bit = 1 - t / 3.4;
    bit *= 0.991;
    const body = rumble(noise(), t) * decay(t, 0, 0.42) * 2.4 + sub(t) * decay(t, 0, 0.5) * 1.5 + far(noise(), t) * decay(t, 0.05, 1.0) * 6 * (0.7 + 0.3 * Math.sin(2 * Math.PI * 5.3 * t));
    return Math.tanh(body * 1.7) + noise() * decay(t, 0, 0.012) * 0.9 + debris(noise(), t) * bit * 0.16;
  }, { peak: 0.98 });
}

// Streichholz: Anreißen und Aufflammen.
{
  const hp = highpass(1400);
  const lp = lowpass((t) => (t < 0.22 ? 7000 : 2600));
  save('ignite', 0.8, (t) => lp(hp(noise(), t), t) * (t < 0.22 ? 0.5 + 0.5 * noise() : 1.7 * decay(t, 0.22, 0.17)) * Math.min(1, t / 0.02), { peak: 0.7 });
}

// Karte: Luftzug, dann das Aufschnalzen auf dem Tisch.
{
  const hp = highpass(900);
  const lp = lowpass((t) => 2200 + 26000 * t);
  save('card', 0.26, (t) => lp(hp(noise(), t), t) * (0.5 * Math.sin(Math.min(1, t / 0.14) * Math.PI) + 1.6 * decay(t, 0.145, 0.012)), { peak: 0.75 });
}

/** Glockenspiel aus mehreren Tönen: [Beginn, Tonhöhe]. */
const chime = (name, seconds, notes, length, peak) => {
  const voices = notes.map(([start, f]) => ({ start, a: tone(() => f), b: tone(() => f * 2.76), c: tone(() => f * 2) }));
  save(name, seconds, (t) => voices.reduce((sum, v) => sum + (v.a(t) + 0.35 * v.c(t) * decay(t, v.start, length * 0.5) + 0.22 * v.b(t) * decay(t, v.start, 0.05)) * decay(t, v.start, length) * Math.min(1, Math.max(0, t - v.start) / 0.003), 0), { peak });
};
chime('right', 0.75, [[0, 783.99], [0.09, 1174.66]], 0.2, 0.7);
chime('win', 1.6, [[0, 523.25], [0.11, 659.25], [0.22, 783.99], [0.36, 1046.5]], 0.38, 0.75);
chime('beep', 0.16, [[0, 880]], 0.05, 0.55);

// Falsch: zwei dumpfe, absteigende Töne.
{
  const soft = (x) => Math.tanh(2.2 * Math.sin(x));
  const a = tone((t) => (t < 0.15 ? 233 : 174.6), soft);
  const lp = lowpass(() => 1100);
  save('wrong', 0.5, (t) => lp(a(t), t) * (t < 0.15 ? decay(t, 0, 0.12) : decay(t, 0.15, 0.13)) * Math.min(1, t / 0.004), { peak: 0.6 });
}

// Plopp: ein Finger scheidet aus.
{
  const a = tone((t) => 240 + 620 * Math.min(1, t / 0.06));
  save('pop', 0.12, (t) => a(t) * decay(t, 0, 0.028) * Math.min(1, t / 0.002), { peak: 0.65 });
}
