import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Confirm } from '../components/Confirm';
import { HowToPlay } from '../components/HowToPlay';
import { MenuIcon } from '../components/Icons';
import { Heading, Screen } from '../components/Layout';
import { Ranking } from '../components/Ranking';
import { RoundResult } from '../components/RoundResult';
import type { Level } from '../computer/levels';
import { MIN_PLAYERS, type ClientMessage, type MatchView } from '../game/protocol';
import { totals, winnerTitle } from '../game/scores';
import { useBigScreen } from '../hooks/useMedia';
import { useScreenAwake } from '../hooks/useScreenAwake';
import { NewBadges } from '../profile/NewBadges';
import { animateTable, COLLECT_TIME } from '../utils/cardMotion';
import { plural } from '../utils/text';
import { Awards } from './Awards';
import { addToHistory } from './history';
import { LastTrick } from './LastTrick';
import { Menu } from './Menu';
import { ReactButton, Reactions, type Reaction } from './Reactions';
import { ShareButton } from './ShareButton';
import { SideScores } from './SideScores';
import { TableScreen } from './TableScreen';
import { isMyMove, namesOf } from './texts';
import { TrumpCard, TrumpChip } from './Trump';
import { useDeal } from './useDeal';
import { useMatchSounds } from './useMatchSounds';

interface Props {
  match: MatchView;
  isAlone?: boolean;
  isLesson?: boolean;
  level?: Level;
  guide?: ReactNode;
  hasJustStarted: boolean;
  reactions?: Reaction[];
  chatButton?: ReactNode;
  onReact?: (emoji: number) => boolean;
  endsAt: number | null;
  isHost: boolean;
  canStart: boolean;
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

function readyLabel({ ready, players, round, rounds }: MatchView) {
  if (!ready[0]) return round === rounds ? 'Final scores' : 'Next round';
  const waiting = players.filter(
    (p, i) => !ready[i] && !p.isComputer && p.status === 'here',
  );
  return waiting.length === 1
    ? `Waiting for ${waiting[0].name}`
    : `Waiting for ${plural(waiting.length, 'player')}`;
}

export function MatchScreen({
  match,
  isAlone = false,
  isLesson = false,
  level,
  guide,
  hasJustStarted,
  reactions = [],
  chatButton,
  onReact,
  endsAt,
  isHost,
  canStart,
  isConnected,
  send,
  onLeave,
}: Props) {
  const [scoresFor, setScoresFor] = useState<number | null>(null);
  const [question, setQuestion] = useState<'leave' | 'end' | null>(null);
  const [sheet, setSheet] = useState<'menu' | 'rules' | 'trick' | null>(null);
  // Closes by itself when a round ends.
  const showsScores = scoresFor === match.scores.length;
  const showsResult = useShowsResult(match);
  const names = namesOf(match);
  const scores = totals(match.scores, names.length);
  const isOver = match.phase === 'over';
  const deal = useDeal(match, hasJustStarted);
  const isMyTurn = isMyMove(match) && !deal.isDealing;

  useLayoutEffect(() => animateTable(), [match]);
  useEffect(() => {
    if (isMyTurn) navigator.vibrate?.(60);
  }, [isMyTurn]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [showsResult, showsScores]);
  useEffect(() => {
    if (isOver && !isLesson) addToHistory(match, isAlone);
  }, [isOver, match, isAlone, isLesson]);
  useScreenAwake(!isOver);
  useMatchSounds(match, { ...deal, isMyTurn, showsResult });

  const reactButton = onReact && <ReactButton onReact={onReact} />;
  const social = !isAlone && (
    <div className="social">
      {chatButton}
      {reactButton}
    </div>
  );
  const isPlaying = !showsScores && !showsResult && !isOver;
  const isWide = useBigScreen() && isPlaying;
  const isBetween = match.phase === 'result' && !showsResult;
  const showsGuide =
    guide && !showsScores && !isBetween && !deal.isDealing && !deal.showsTrump;

  const page = () => {
    if (showsScores || isOver) {
      return (
        <Screen
          back={{
            label: 'Leave',
            onClick: isOver && isAlone ? onLeave : () => setQuestion('leave'),
          }}
          next={
            !isOver
              ? {
                  label: isMyTurn ? 'Your turn' : 'Back to game',
                  onClick: () => setScoresFor(null),
                }
              : isHost
                ? {
                    label: canStart ? 'Play again' : `${MIN_PLAYERS} players needed`,
                    onClick: canStart ? () => send({ type: 'start' }) : undefined,
                  }
                : { label: 'Waiting for host' }
          }
        >
          <Heading title={isOver ? winnerTitle(names, scores) : 'Scores'}>
            {isOver ? 'Final scores' : `After ${plural(match.scores.length, 'round')}`}
          </Heading>
          {isOver && (
            <div className="social">
              {!isAlone && chatButton}
              {reactButton}
              {!isLesson && <ShareButton match={match} />}
            </div>
          )}
          {isOver && !isLesson && <NewBadges match={match} level={level} />}
          <Ranking
            names={names}
            totals={scores}
            hasScores={match.scores.length > 0}
            isOver={isOver}
          />
          {isOver && match.scores.length > 0 && (
            <Awards names={names} scores={match.scores} />
          )}
          {isHost && (isOver || !isAlone) && (
            <button
              type="button"
              className="link centred"
              onClick={() => (isOver ? send({ type: 'endGame' }) : setQuestion('end'))}
            >
              {!isOver
                ? 'End game for everyone'
                : isAlone
                  ? 'Change game'
                  : 'Back to room'}
            </button>
          )}
        </Screen>
      );
    }
    if (showsResult) {
      return (
        <Screen
          extra={social}
          next={{
            label: readyLabel(match),
            onClick: match.ready[0] ? undefined : () => send({ type: 'ready' }),
          }}
        >
          <RoundResult
            names={names}
            scores={match.scores}
            round={match.round}
            reacting={reactions.map(({ player }) => player)}
          />
        </Screen>
      );
    }
    return (
      <TableScreen
        match={match}
        endsAt={endsAt}
        isDealing={deal.isDealing}
        showsTrump={deal.showsTrump}
        chatButton={chatButton}
        reactButton={reactButton}
        onLastTrick={() => setSheet('trick')}
        onMove={send}
      />
    );
  };

  return (
    <div className={isWide ? 'app wide' : 'app'}>
      <header>
        <p className="round-title" role="status">
          {isConnected ? (
            <>
              <span>Round </span>
              {match.round} of {match.rounds}
            </>
          ) : (
            'Reconnecting…'
          )}
        </p>
        {isPlaying && (
          <TrumpChip match={match} isHidden={deal.isDealing} onClick={deal.showTrump} />
        )}
        {!isOver && !isWide && (
          <button
            type="button"
            className="small-button"
            onClick={() => setScoresFor(showsScores ? null : match.scores.length)}
          >
            {showsScores ? 'Close' : 'Scores'}
          </button>
        )}
        <button
          type="button"
          className="small-button menu-button"
          aria-label="Menu"
          onClick={() => setSheet('menu')}
        >
          <MenuIcon />
        </button>
      </header>
      {isWide ? (
        <div className="beside">
          <div>
            {showsGuide && guide}
            {page()}
          </div>
          <SideScores
            match={match}
            onEndGame={isHost && !isAlone ? () => setQuestion('end') : undefined}
          />
        </div>
      ) : (
        <>
          {showsGuide && guide}
          {page()}
        </>
      )}
      {isPlaying && deal.showsTrump && (
        <TrumpCard match={match} isNew={deal.isDealing} onClose={deal.hideTrump} />
      )}
      {sheet === 'menu' && (
        <Menu
          isAlone={isAlone}
          onHelp={() => setSheet('rules')}
          onLeave={() => {
            setSheet(null);
            setQuestion('leave');
          }}
          onClose={() => setSheet(null)}
        />
      )}
      <Reactions list={reactions} names={names} />
      {sheet === 'trick' && match.lastTrick && (
        <LastTrick trick={match.lastTrick} names={names} onClose={() => setSheet(null)} />
      )}
      {sheet === 'rules' && <HowToPlay onClose={() => setSheet(null)} />}
      {question === 'leave' && (
        <Confirm
          question={isOver ? 'Leave the room?' : 'Leave the game?'}
          detail={
            isOver
              ? undefined
              : isAlone
                ? isLesson
                  ? 'You can start the lesson again at any time.'
                  : 'Your game is saved. You can continue later.'
                : 'Auto-play will finish your cards.'
          }
          answer="Leave"
          onYes={onLeave}
          onNo={() => setQuestion(null)}
        />
      )}
      {question === 'end' && (
        <Confirm
          question="End the game for everyone?"
          detail="The scores will be lost."
          answer="End game"
          onYes={() => send({ type: 'endGame' })}
          onNo={() => setQuestion(null)}
        />
      )}
    </div>
  );
}
