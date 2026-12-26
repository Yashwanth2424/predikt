import { newGame, roundsFor, type Game } from './game';
import { sum, type RoundScore } from './scores';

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
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Game | null;
    if (!saved || !Array.isArray(saved.hand)) return newGame;
    const game = { ...newGame, ...saved };
    return { ...game, scores: game.scores.filter((s) => isValidScore(s, game.players)) };
  } catch {
    return newGame;
  }
}

export function saveGame(game: Game) {
  try {
    localStorage.setItem(KEY, JSON.stringify(game));
  } catch {
    // Private mode or full storage: the app still works, it just forgets.
  }
}
