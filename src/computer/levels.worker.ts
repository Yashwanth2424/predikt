import type { Match, Presence } from '../game/match';
import type { Move } from '../game/protocol';
import { moveOf, type Level } from './levels';

export interface Question {
  match: Match;
  level: Level;
  presence: Presence;
}

addEventListener('message', ({ data }: MessageEvent<Question>) => {
  const move: Move | null = moveOf(data.match, data.level, data.presence);
  postMessage(move);
});
