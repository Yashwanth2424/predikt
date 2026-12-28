import { useSyncExternalStore } from 'react';
import * as cards from './cardSounds';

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
  if (value) play('shuffle');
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

const melody = (
  ctx: AudioContext,
  pitches: number[],
  gap: number,
  volume: number,
  wait = 0,
) => pitches.forEach((pitch, i) => tone(ctx, pitch, wait + i * gap, 0.4, volume));

const SOUNDS = {
  shuffle: cards.shuffle,
  deal: cards.dealCard,
  card: cards.putCard,
  reveal: cards.flipCard,
  predicted: cards.tapCard,
  turn: cards.knockTwice,
  trick: cards.collect,
  myTrick: (ctx: AudioContext) => {
    cards.collect(ctx);
    melody(ctx, [659, 880], 0.09, 0.07, 0.3);
  },
  perfect: (ctx: AudioContext) => {
    cards.shuffle(ctx);
    melody(ctx, [523, 659, 784, 1047], 0.1, 0.09, 0.15);
  },
  missed: (ctx: AudioContext) => {
    cards.collect(ctx);
    melody(ctx, [330, 262], 0.16, 0.06, 0.3);
  },
  finale: (ctx: AudioContext) => {
    cards.shuffle(ctx);
    melody(ctx, [523, 523, 659, 784, 659, 784, 1047], 0.13, 0.13, 0.6);
  },
  pop: (ctx: AudioContext) => melody(ctx, [520, 780], 0.05, 0.1),
};

export type Sound = keyof typeof SOUNDS;

export function play(sound: Sound) {
  if (isOn && audio?.state === 'running' && document.visibilityState === 'visible') {
    SOUNDS[sound](audio);
  }
}
