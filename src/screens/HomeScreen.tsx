import { FannedCards } from '../components/FannedCards';
import { TopBar } from '../components/TopBar';
import { goTo } from '../hooks/useRoute';

export function HomeScreen() {
  return (
    <div className="app">
      <TopBar />
      <main className="home">
        <h1 tabIndex={-1}>What do you want to do?</h1>
        <button
          type="button"
          className="choice featured"
          onClick={() => goTo({ page: 'friends' })}
        >
          <FannedCards cards={['r13', 'W', 'b12', 'J', 'g11']} />
          <strong>Play with friends</strong>
          <span>Everyone plays on their own phone. For 3 to 6 players.</span>
        </button>
        <button type="button" className="choice" onClick={() => goTo({ page: 'helper' })}>
          <strong>Trick helper</strong>
          <span>For a game with real cards: suggestions and a score sheet.</span>
        </button>
      </main>
    </div>
  );
}
