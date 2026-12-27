import { useEffect, useLayoutEffect, useState } from 'react';
import { Heading, Screen } from '../../components/Layout';
import { Ranking } from '../../components/Ranking';
import { RoundResult } from '../../components/RoundResult';
import { TopBar } from '../../components/TopBar';
import { totals, winnerTitle } from '../../game/scores';
import { animateTable, COLLECT_TIME } from '../../hooks/cardMotion';
import { useScreenAwake } from '../../hooks/useScreenAwake';
import { Confirm } from '../Confirm';
import type { ClientMessage, MatchView } from '../protocol';
import { TableScreen } from './TableScreen';
import { namesOf } from './texts';

interface Props {
  match: MatchView;
  endsAt: number | null;
  isHost: boolean;
  isConnected: boolean;
  send: (message: ClientMessage) => void;
  onLeave: () => void;
}

// Lets the winner collect the last trick before the points appear.
function useShowsResult({ phase }: MatchView) {
  const [isShown, setIsShown] = useState(false);
  const isDone = phase === 'result' || phase === 'over';
  useEffect(() => {
    const timer = window.setTimeout(() => setIsShown(isDone), isDone ? COLLECT_TIME : 0);
    return () => window.clearTimeout(timer);
  }, [isDone]);
  return isShown && isDone;
}

function useTurnSignal({ phase, turn }: MatchView) {
  const isMyTurn =
    turn === 0 && (phase === 'play' || phase === 'predict' || phase === 'trump');
  useEffect(() => {
    if (isMyTurn) navigator.vibrate?.(60);
  }, [isMyTurn]);
}

function readyLabel({ ready, players, round, rounds }: MatchView) {
  if (!ready[0]) return round === rounds ? 'See the winner' : 'Next round';
  const waiting = players.filter((p, i) => !ready[i] && p.status === 'here');
  return waiting.length === 1
    ? `Waiting for ${waiting[0].name}…`
    : `Waiting for ${waiting.length} players…`;
}

export function MatchScreen({
  match,
  endsAt,
  isHost,
  isConnected,
  send,
  onLeave,
}: Props) {
  const [showsScores, setShowsScores] = useState(false);
  const [question, setQuestion] = useState<'leave' | 'end' | null>(null);
  const showsResult = useShowsResult(match);
  const names = namesOf(match);
  const scores = totals(match.scores, names.length);
  const isOver = match.phase === 'over';

  useLayoutEffect(() => animateTable(), [match]);
  useTurnSignal(match);
  useScreenAwake(!isOver);

  const page = () => {
    if (showsScores || isOver) {
      return (
        <Screen
          back={{ label: 'Leave', onClick: () => setQuestion('leave') }}
          next={
            !isOver
              ? { label: 'Back to the table', onClick: () => setShowsScores(false) }
              : isHost
                ? { label: 'Play again', onClick: () => send({ type: 'start' }) }
                : { label: 'Waiting for the host…' }
          }
        >
          <Heading title={isOver ? winnerTitle(names, scores) : 'Scores'}>
            {isOver
              ? `All ${match.rounds} rounds are finished.`
              : `${match.scores.length} of ${match.rounds} rounds played.`}
          </Heading>
          <Ranking
            names={names}
            totals={scores}
            hasScores={match.scores.length > 0}
            isOver={isOver}
          />
          {isHost && (
            <button
              type="button"
              className="link centred"
              onClick={() => (isOver ? send({ type: 'endGame' }) : setQuestion('end'))}
            >
              {isOver ? 'Back to the room' : 'End the game for everyone'}
            </button>
          )}
        </Screen>
      );
    }
    if (showsResult) {
      return (
        <Screen
          next={{
            label: readyLabel(match),
            onClick: match.ready[0] ? undefined : () => send({ type: 'ready' }),
          }}
        >
          <RoundResult names={names} scores={match.scores} round={match.round} />
        </Screen>
      );
    }
    return <TableScreen match={match} endsAt={endsAt} onMove={send} />;
  };

  return (
    <div className="app">
      <TopBar
        start={
          <p className="round-title" role="status">
            {isConnected
              ? `Round ${match.round} of ${match.rounds}`
              : 'Connecting again…'}
          </p>
        }
      >
        {!isOver && (
          <button
            type="button"
            className="small-button"
            onClick={() => setShowsScores(!showsScores)}
          >
            {showsScores ? 'Close' : 'Scores'}
          </button>
        )}
      </TopBar>
      {page()}
      {question === 'leave' && (
        <Confirm
          question={
            isOver ? 'Leave the room?' : 'Leave the game? The app will play your cards.'
          }
          answer="Yes, leave"
          onYes={onLeave}
          onNo={() => setQuestion(null)}
        />
      )}
      {question === 'end' && (
        <Confirm
          question="End the game for everyone? The scores will be lost."
          answer="Yes, end it"
          onYes={() => send({ type: 'endGame' })}
          onNo={() => setQuestion(null)}
        />
      )}
    </div>
  );
}
