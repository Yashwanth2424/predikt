import { roundsFor } from '../game/cards';
import { sum, type RoundScore } from '../game/scores';
import { load, save } from '../utils/storage';
import { newGame, type Game } from './game';

const KEY = 'trick-helper';

function isValidScore(score: RoundScore, players: number) {
  return (
    score.round >= 1 &&
    score.round <= roundsFor(players) &&
    score.said.length === players &&
    score.won.length === players &&
    sum(score.won) === score.round
  );
}

export function loadGame(): Game {
  const saved = load<Partial<Game>>(KEY, {});
  if (!Array.isArray(saved.hand)) return newGame;
  const game = { ...newGame, ...saved };
  return { ...game, scores: game.scores.filter((s) => isValidScore(s, game.players)) };
}

export const saveGame = (game: Game) => save(KEY, game);
