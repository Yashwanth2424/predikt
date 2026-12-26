import { dealerOf, playerName, type Game } from '../game/game';

export function dealerText(game: Game) {
  const dealer = dealerOf(game);
  if (dealer === null || game.starter === null) return '';
  const deals = dealer === 0 ? 'You are' : `${playerName(game, dealer)} is`;
  return `${deals} the dealer. ${starterText(game, game.starter)}.`;
}

export const starterText = (game: Game, starter: number) =>
  starter === 0 ? 'You start' : `${playerName(game, starter)} starts`;
