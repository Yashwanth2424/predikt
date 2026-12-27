import { useState } from 'react';
import { dealerText } from '../components/dealerText';
import { Hand } from '../components/Hand';
import { Heading, Screen } from '../components/Layout';
import { Table } from '../components/Table';
import {
  allNames,
  dealerOf,
  forbiddenPrediction,
  nextToPredict,
  playerName,
  predictionOf,
  range,
  totalPredicted,
  turnOrder,
} from '../game/game';
import { useAdvice } from '../hooks/useAdvice';
import { useApp } from '../hooks/useApp';

function OthersPrediction({ player }: { player: number }) {
  const { game, dispatch } = useApp();
  const name = playerName(game, player);
  const forbidden = forbiddenPrediction(game, player);
  return (
    <Screen
      back={{ label: 'Back', onClick: () => dispatch({ type: 'back' }) }}
      next={{ label: `Tap what ${name} says` }}
    >
      <Heading title={`What does ${name} say?`}>
        {forbidden === null
          ? `Tap how many tricks ${name} wants to win.`
          : `${name} predicts last and can't say ${forbidden}.`}
      </Heading>
      <Table
        names={allNames(game)}
        dealer={dealerOf(game)}
        current={player}
        slot={(p) => {
          const said = predictionOf(game, p);
          return said === null ? null : <i className="slot said">{said}</i>;
        }}
      >
        <strong>
          {totalPredicted(game)} / {game.round}
        </strong>
        tricks predicted
      </Table>
      <div className="numbers numbers-small">
        {range(game.round + 1).map((tricks) => (
          <button
            key={tricks}
            type="button"
            disabled={tricks === forbidden}
            aria-label={`${name} says ${tricks}`}
            onClick={() => dispatch({ type: 'predict', tricks })}
          >
            {tricks}
          </button>
        ))}
      </div>
    </Screen>
  );
}

function MyPrediction() {
  const { game, dispatch } = useApp();
  const advice = useAdvice(game, true);
  const [ownChoice, setOwnChoice] = useState<number | null>(null);
  const tricks = ownChoice ?? advice?.pick ?? null;
  const forbidden = forbiddenPrediction(game, 0);

  const explain = () => {
    if (tricks !== null && tricks === forbidden) {
      return `You can't say ${tricks}, because the predictions would add up to ${game.round}.`;
    }
    if (!advice) return 'Trying out many possible deals…';
    if (tricks !== advice.pick) return `The app suggests ${advice.pick}.`;
    const chance = Math.round(advice.exactChance * 100);
    return `Best choice: about ${chance}% chance to get it exactly right.`;
  };

  return (
    <Screen
      back={{ label: 'Back', onClick: () => dispatch({ type: 'back' }) }}
      next={{
        label: tricks === null ? 'Thinking…' : `Say ${tricks}`,
        onClick: () => tricks !== null && dispatch({ type: 'predict', tricks }),
        disabled: tricks === null || tricks === forbidden,
      }}
    >
      <Heading title="How many tricks will you win?">{dealerText(game)}</Heading>
      <div className="said-so-far">
        {turnOrder(game)
          .filter((p) => p !== 0)
          .map((p) => (
            <span key={p} className={`player-${p}`}>
              {playerName(game, p)} <b>{predictionOf(game, p) ?? '?'}</b>
            </span>
          ))}
      </div>
      <Hand small={game.hand.length > 4} />
      <div className="dial">
        <button
          type="button"
          aria-label="One trick less"
          disabled={!tricks}
          onClick={() => setOwnChoice((tricks ?? 1) - 1)}
        >
          −
        </button>
        <strong>{tricks ?? '…'}</strong>
        <button
          type="button"
          aria-label="One trick more"
          disabled={tricks === null || tricks >= game.round}
          onClick={() => setOwnChoice((tricks ?? 0) + 1)}
        >
          +
        </button>
        <p>{explain()}</p>
      </div>
    </Screen>
  );
}

export function PredictScreen() {
  const player = nextToPredict(useApp().game);
  if (player === null) return null;
  return player === 0 ? <MyPrediction /> : <OthersPrediction player={player} />;
}
