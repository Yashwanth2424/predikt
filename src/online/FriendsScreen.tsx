import { useState } from 'react';
import { FannedCards } from '../components/FannedCards';
import { Heading } from '../components/Layout';
import { TopBar } from '../components/TopBar';
import { cleanCode, CODE_LENGTH, isCode, NAME_LENGTH, type Seat } from '../game/protocol';
import { goTo } from '../hooks/useRoute';
import { loadProfile, saveProfile } from '../profile/profile';
import { ProfileButton } from '../profile/ProfileButton';
import { createRoom, TooManyRoomsError } from './connection';
import { loadOnline, takeSeat } from './seat';
import { SeatBack } from './SeatBack';

interface Props {
  invitedTo?: string;
  problem: string;
  emptySeats: Seat[];
  onSeat: () => void;
}

export function FriendsScreen({ invitedTo, problem, emptySeats, onSeat }: Props) {
  const saved = loadOnline();
  const [name, setName] = useState(() => loadProfile().name);
  const [typedCode, setTypedCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const hasName = name.trim() !== '';
  const code = invitedTo ?? typedCode;

  const enter = (roomCode: string) => {
    takeSeat(roomCode);
    onSeat();
    goTo({ page: 'room', code: roomCode });
  };

  const create = async () => {
    setIsCreating(true);
    setError('');
    try {
      enter(await createRoom());
    } catch (reason) {
      setError(
        reason instanceof TooManyRoomsError
          ? 'Too many new rooms from your network. Wait a minute and try again.'
          : "Couldn't create a room. Check your connection and try again.",
      );
      setIsCreating(false);
    }
  };

  return (
    <div className="app">
      <TopBar />
      <main className="friends-page">
        <Heading title={invitedTo ? `Room ${invitedTo}` : 'Play with friends'}>
          {invitedTo
            ? 'Enter your name to join'
            : 'Create a private room or join with a code'}
        </Heading>
        <FannedCards cards={['r13', 'W', 'b12', 'J', 'g11']} />
        <form
          className="friends"
          onSubmit={(event) => {
            event.preventDefault();
            if (hasName && isCode(code)) enter(code);
          }}
        >
          <label htmlFor="name">Your name</label>
          <div className="name-row">
            <ProfileButton
              className="picture-button"
              onChange={(profile) => setName(profile.name)}
            />
            <input
              id="name"
              className="field"
              value={name}
              maxLength={NAME_LENGTH}
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="done"
              onChange={(event) => {
                setName(event.target.value);
                saveProfile({ name: event.target.value.trim() });
              }}
            />
          </div>
          {invitedTo ? (
            <button type="submit" className="primary" disabled={!hasName}>
              Join room
            </button>
          ) : (
            <>
              <button
                type="button"
                className="primary"
                disabled={!hasName || isCreating}
                onClick={create}
              >
                {isCreating ? 'Creating room…' : 'Create room'}
              </button>
              <p className="or">Have a code?</p>
              <div className="join">
                <input
                  className="field code-field"
                  value={typedCode}
                  placeholder={'•'.repeat(CODE_LENGTH)}
                  aria-label="Room code"
                  autoComplete="off"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  onChange={(event) => setTypedCode(cleanCode(event.target.value))}
                />
                <button type="submit" disabled={!hasName || !isCode(typedCode)}>
                  Join
                </button>
              </div>
            </>
          )}
        </form>
        <p className="note" role="status">
          {error || problem}
        </p>
        {invitedTo && emptySeats.length > 0 && (
          <SeatBack code={invitedTo} seats={emptySeats} onAccepted={onSeat} />
        )}
        {!invitedTo && saved.seat && (
          <button
            type="button"
            className="link centred"
            onClick={() => goTo({ page: 'room', code: saved.seat!.code })}
          >
            Return to room {saved.seat.code}
          </button>
        )}
      </main>
      <footer>
        <button type="button" onClick={() => goTo({ page: 'home' })}>
          Home
        </button>
      </footer>
    </div>
  );
}
