import { CardPicker } from '../components/CardPicker';
import { Fan } from '../components/Fan';
import { SuitIcon } from '../components/Icons';
import { Screen } from '../components/Layout';
import { PlayingCard } from '../components/PlayingCard';
import { Table } from '../components/Table';
import { isSureWin, type Advice } from '../game/advisor';
import {
  cardName,
  fromCode,
  isSpecial,
  sortCards,
  SUIT_NAMES,
  toCode,
} from '../game/cards';
import {
  allNames,
  dealerOf,
  playerName,
  predictionOf,
  replay,
  trumpOf,
  type Game,
  type RoundState,
} from '../game/game';
import { legalCards } from '../game/trick';
import { useAdvice } from '../hooks/useAdvice';
import { useApp } from '../hooks/useApp';
import { useLastTrick } from '../hooks/useLastTrick';

function explain(state: RoundState, advice: Advice) {
  if (state.hand.length === 1) return 'Your last card';
  if (legalCards(state.hand, state.trick).length === 1) return 'Your only legal card';
  const need = (state.target ?? 0) - state.wins[0];
  const chance = Math.round(advice.winChance * 100);

  if (need > 0) {
    if (isSureWin(state, advice.pick)) return `Sure win · ${need} more needed`;
    if (chance >= 50) return `${chance}% to win this trick · ${need} more needed`;
    return `${chance}% to win this trick · Saves better cards`;
  }
  const reason = need === 0 ? 'Goal reached' : 'Over your goal';
  return `${reason} · ${chance}% to win this trick`;
}

function winnerText(game: Game, { table, lastWinner }: RoundState) {
  if (table.length || !lastWinner) return '';
  const { player, card } = lastWinner;
  const name = player === 0 ? 'You win' : `${playerName(game, player)} wins`;
  return `${name} with ${isSpecial(card) ? 'a ' : ''}${cardName(card)}`;
}

function MyTurn({ state, advice }: { state: RoundState; advice: Advice | null }) {
  const { game, note, dispatch } = useApp();
  const legal = legalCards(state.hand, state.trick);
  const message = note || winnerText(game, state);
  return (
    <>
      <h1 className="visually-hidden" tabIndex={-1}>
        Your turn
      </h1>
      {message && (
        <p className={note ? 'warning' : undefined} role="status">
          {message}
        </p>
      )}
      <div className="advice">
        {advice ? (
          <>
            <PlayingCard card={fromCode(advice.pick)} text="name" />
            <p>
              <b>Play {cardName(fromCode(advice.pick))}</b>
              {explain(state, advice)}
              <br />
              {Math.round(advice.exactChance * 100)}% to finish on {predictionOf(game, 0)}
            </p>
          </>
        ) : (
          <p>
            <b>Your turn</b>
            Calculating…
          </p>
        )}
      </div>
      <Fan
        small
        cards={sortCards(state.hand.map(fromCode))}
        renderCard={(card) => {
          const code = toCode(card);
          const look = !legal.includes(code)
            ? 'blocked'
            : code === advice?.pick
              ? 'hint'
              : undefined;
          return (
            <PlayingCard
              card={card}
              state={look}
              onClick={() => dispatch({ type: 'play', card })}
            />
          );
        }}
      />
    </>
  );
}

function OthersTurn({ state }: { state: RoundState }) {
  const { game, note, dispatch } = useApp();
  const left = (code: number) => state.unseen.filter((c) => c === code).length;
  return (
    <>
      <h1 className="question" tabIndex={-1}>
        {playerName(game, state.turn)}'s card
      </h1>
      <p className={note ? 'warning' : undefined} role="status">
        {note || winnerText(game, state)}
      </p>
      <CardPicker
        stateOf={(card) => (left(toCode(card)) ? undefined : 'blocked')}
        noteFor={(card) => `${left(toCode(card))} left`}
        onPick={(card) => dispatch({ type: 'play', card })}
      />
    </>
  );
}

interface Props {
  isEnding?: boolean;
  onShowResult?: () => void;
}

export function PlayScreen({ isEnding = false, onShowResult }: Props) {
  const { game, dispatch } = useApp();
  const state = replay(game);
  const isMyTurn = !isEnding && state.turn === 0;
  const advice = useAdvice(game, isMyTurn);
  const lastTrick = useLastTrick(state);
  const table = lastTrick?.cards ?? state.table;
  const winner = lastTrick?.winner;
  const trump = trumpOf(game);

  const nextLabel = () => {
    if (!isMyTurn) return 'Select a card';
    return advice ? `Play ${cardName(fromCode(advice.pick))}` : 'Thinking…';
  };

  return (
    <Screen
      className="play-screen"
      back={{ label: 'Undo', onClick: () => dispatch({ type: 'undo' }) }}
      next={
        isEnding
          ? { label: 'Show points', onClick: onShowResult }
          : {
              label: nextLabel(),
              onClick: () =>
                advice && dispatch({ type: 'play', card: fromCode(advice.pick) }),
              disabled: !isMyTurn || !advice,
            }
      }
    >
      <Table
        names={allNames(game)}
        dealer={dealerOf(game)}
        current={isEnding || lastTrick ? null : state.turn}
        winner={winner}
        slot={(p) => {
          const played = table.find((c) => c.player === p);
          return played ? (
            <PlayingCard
              key={played.index}
              card={played.card}
              text="name"
              state={
                winner === undefined ? undefined : p === winner ? 'winner' : 'beaten'
              }
              motionId={`table-${played.index}`}
            />
          ) : null;
        }}
        tally={(p) => (p === 0 ? null : `${state.wins[p]}/${predictionOf(game, p)}`)}
      >
        <strong>
          {state.wins[0]} / {predictionOf(game, 0)}
        </strong>
        tricks won
        <span>
          {trump ? (
            <>
              <i>
                <SuitIcon suit={trump} />
              </i>
              {SUIT_NAMES[trump]} trump
            </>
          ) : (
            'No trump'
          )}
        </span>
      </Table>
      {isEnding ? (
        <h1 className="question" tabIndex={-1}>
          {winnerText(game, state)}
        </h1>
      ) : isMyTurn ? (
        <MyTurn state={state} advice={advice} />
      ) : (
        <OthersTurn state={state} />
      )}
    </Screen>
  );
}
