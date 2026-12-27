import { useState } from 'react';
import { Heading } from '../../components/Layout';
import { TopBar } from '../../components/TopBar';
import { goTo } from '../../hooks/useRoute';
import { createRoom } from '../connection';
import { cleanCode, CODE_LENGTH, isCode, NAME_LENGTH } from '../protocol';
import { loadOnline, takeSeat } from '../seat';

interface Props {
  invitedTo?: string;
  problem: string;
  onSeat: () => void;
}

export function FriendsScreen({ invitedTo, problem, onSeat }: Props) {
  const saved = loadOnline();
  const [name, setName] = useState(saved.name);
  const [typedCode, setTypedCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const hasName = name.trim() !== '';
  const code = invitedTo ?? typedCode;

  const enter = (roomCode: string) => {
    takeSeat(roomCode, name.trim());
    onSeat();
    goTo({ page: 'room', code: roomCode });
  };

  const create = async () => {
    setIsCreating(true);
    setError('');
    try {
      enter(await createRoom());
    } catch {
      setError('That did not work. Check your internet and try again.');
      setIsCreating(false);
    }
  };

  return (
    <div className="app">
      <TopBar />
      <main>
        <Heading title={invitedTo ? `Join room ${invitedTo}` : 'Play with friends'}>
          {invitedTo
            ? 'Type your name and you are in.'
            : 'Type your name. Then create a room or join one.'}
        </Heading>
        <form
          className="friends"
          onSubmit={(event) => {
            event.preventDefault();
            if (hasName && isCode(code)) enter(code);
          }}
        >
          <label>
            Your name
            <input
              className="field"
              value={name}
              maxLength={NAME_LENGTH}
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="done"
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          {invitedTo ? (
            <button type="submit" className="primary" disabled={!hasName}>
              Join the room
            </button>
          ) : (
            <>
              <button
                type="button"
                className="primary"
                disabled={!hasName || isCreating}
                onClick={create}
              >
                {isCreating ? 'Creating…' : 'Create a room'}
              </button>
              <p className="or">or join with a code</p>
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
        {!invitedTo && saved.seat && (
          <button
            type="button"
            className="link centred"
            onClick={() => goTo({ page: 'room', code: saved.seat!.code })}
          >
            Go back to room {saved.seat.code}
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
