import { roundsFor } from '../game/cards';
import { sum, type RoundScore } from '../game/scores';
import { load, save } from '../utils/storage';
import { newGame, STEPS, type Game } from './game';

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
  const game = { ...newGame, ...saved };
  const { step, hand, names, predictions, played, scores } = game;
  const hasLists = [hand, names, predictions, played, scores].every(Array.isArray);
  if (!hasLists || !STEPS.includes(step)) return newGame;
  return { ...game, scores: game.scores.filter((s) => isValidScore(s, game.players)) };
}

export const saveGame = (game: Game) => save(KEY, game);
