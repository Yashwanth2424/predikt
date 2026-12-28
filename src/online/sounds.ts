import { useSyncExternalStore } from 'react';

// All sounds are made here, so there are no sound files to load.

const KEY = 'predikt-sound';
let audio: AudioContext | null = null;
let isOn = readSetting();
const listeners = new Set<() => void>();

function readSetting() {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

function setIsOn(value: boolean) {
  isOn = value;
  try {
    localStorage.setItem(KEY, value ? 'on' : 'off');
  } catch {
    // Without storage the choice only lasts until the page closes.
  }
  listeners.forEach((listener) => listener());
  if (value) play('turn');
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useSoundSetting = () =>
  [useSyncExternalStore(subscribe, () => isOn), setIsOn] as const;

// Browsers only allow sound after the first tap.
export function allowSound() {
  const wake = () => {
    if (!audio) {
      // Keeps music from other apps playing and respects the silent switch.
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'ambient';
      audio = new AudioContext();
    }
    if (audio.state !== 'running') audio.resume().catch(() => {});
  };
  document.addEventListener('pointerup', wake);
  return () => document.removeEventListener('pointerup', wake);
}

function tone(
  ctx: AudioContext,
  pitch: number,
  at: number,
  length: number,
  volume: number,
) {
  const start = ctx.currentTime + at;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.value = pitch;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

function paper(ctx: AudioContext, at: number, length: number, volume: number) {
  const start = ctx.currentTime + at;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = 2400;
  filter.Q.value = 0.7;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

const melody = (ctx: AudioContext, pitches: number[], gap: number, volume = 0.13) =>
  pitches.forEach((pitch, i) => tone(ctx, pitch, i * gap, 0.4, volume));

const SOUNDS = {
  deal: (ctx: AudioContext) => paper(ctx, 0, 0.07, 0.3),
  card: (ctx: AudioContext) => {
    paper(ctx, 0, 0.12, 0.5);
    tone(ctx, 170, 0, 0.09, 0.16);
  },
  reveal: (ctx: AudioContext) => melody(ctx, [440, 659], 0.09, 0.09),
  predicted: (ctx: AudioContext) => tone(ctx, 700, 0, 0.1, 0.07),
  turn: (ctx: AudioContext) => melody(ctx, [587, 880], 0.1, 0.11),
  trick: (ctx: AudioContext) => melody(ctx, [494, 587], 0.09, 0.07),
  myTrick: (ctx: AudioContext) => melody(ctx, [523, 659, 784], 0.08),
  perfect: (ctx: AudioContext) => melody(ctx, [523, 659, 784, 1047], 0.1),
  missed: (ctx: AudioContext) => melody(ctx, [392, 330], 0.16, 0.09),
  finale: (ctx: AudioContext) =>
    melody(ctx, [523, 523, 659, 784, 659, 784, 1047], 0.13, 0.15),
  pop: (ctx: AudioContext) => melody(ctx, [520, 780], 0.05, 0.09),
};

export type Sound = keyof typeof SOUNDS;

export function play(sound: Sound) {
  if (isOn && audio?.state === 'running' && document.visibilityState === 'visible') {
    SOUNDS[sound](audio);
  }
}
