// Card sounds built from short bursts of noise, the way real cards sound:
// a slide over the table, a slap when a card lands, a rattle when the deck is shuffled.

type Audio = BaseAudioContext;

interface Noise {
  at: number;
  length: number;
  volume: number;
  type: BiquadFilterType;
  from: number;
  to?: number;
  attack?: number;
}

const buffers = new WeakMap<Audio, AudioBuffer>();

function noiseBuffer(audio: Audio) {
  const saved = buffers.get(audio);
  if (saved) return saved;
  const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  buffers.set(audio, buffer);
  return buffer;
}

const between = (low: number, high: number) => low + Math.random() * (high - low);

function noise(
  audio: Audio,
  { at, length, volume, type, from, to = from, attack = 0.001 }: Noise,
) {
  const start = audio.currentTime + at;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noiseBuffer(audio);
  filter.type = type;
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  if (attack > 0.01) gain.gain.linearRampToValueAtTime(0, start + length);
  else gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(start, Math.random() * 0.5, length + 0.02);
}

function thump(audio: Audio, at: number, pitch: number, length: number, volume: number) {
  const start = audio.currentTime + at;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.setValueAtTime(pitch, start);
  oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.55, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

const slide = (audio: Audio, at: number, length: number, volume: number) =>
  noise(audio, {
    at,
    length,
    volume,
    type: 'bandpass',
    from: between(3200, 3900),
    to: 1500,
    attack: length * 0.45,
  });

function slap(audio: Audio, at: number, volume: number) {
  noise(audio, { at, length: 0.035, volume, type: 'highpass', from: 2300 });
  noise(audio, { at, length: 0.07, volume: volume * 0.9, type: 'lowpass', from: 950 });
  thump(audio, at, between(140, 165), 0.08, volume * 0.8);
}

function knock(audio: Audio, at: number, volume: number) {
  noise(audio, { at, length: 0.03, volume: volume * 0.5, type: 'bandpass', from: 1300 });
  thump(audio, at, 620, 0.04, volume * 0.5);
  thump(audio, at, 310, 0.07, volume * 0.9);
  thump(audio, at, 190, 0.1, volume * 0.8);
}

function riffle(audio: Audio, at: number, length: number, cards: number, volume: number) {
  for (let i = 0; i < cards; i++) {
    // The cards fall faster and faster.
    const time = at + length * (1 - (1 - i / cards) ** 1.5) + between(0, 0.006);
    noise(audio, {
      at: time,
      length: between(0.016, 0.03),
      volume: volume * between(0.55, 1),
      type: 'bandpass',
      from: between(1700, 3600),
    });
  }
  // Paper rubbing on paper under the single cards.
  noise(audio, {
    at,
    length: length + 0.05,
    volume: volume * 0.22,
    type: 'bandpass',
    from: 2400,
    to: 3400,
    attack: length * 0.6,
  });
}

export function shuffle(audio: Audio) {
  riffle(audio, 0, 0.44, 40, 0.95);
  slide(audio, 0.45, 0.15, 0.4);
  slap(audio, 0.6, 0.38);
}

export function dealCard(audio: Audio) {
  slide(audio, 0, 0.1, 0.42);
  slap(audio, 0.08, 0.2);
}

export function putCard(audio: Audio) {
  slide(audio, 0, 0.14, 0.42);
  slap(audio, 0.12, 0.52);
}

export function flipCard(audio: Audio) {
  noise(audio, {
    at: 0,
    length: 0.16,
    volume: 0.45,
    type: 'bandpass',
    from: 1100,
    to: 4200,
    attack: 0.09,
  });
  slap(audio, 0.17, 0.34);
}

export function knockTwice(audio: Audio) {
  knock(audio, 0, 0.42);
  knock(audio, 0.15, 0.5);
}

export const tapCard = (audio: Audio) => slap(audio, 0, 0.28);

export function collect(audio: Audio) {
  slide(audio, 0, 0.27, 0.5);
  slap(audio, 0.27, 0.24);
  slap(audio, 0.36, 0.17);
}
