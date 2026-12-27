import { FannedCards } from '../components/FannedCards';
import { TopBar } from '../components/TopBar';
import { goTo } from '../hooks/useRoute';

export function HomeScreen() {
  return (
    <div className="app">
      <TopBar />
      <main className="home">
        <div className="brand">
          <h1 tabIndex={-1}>Predikt</h1>
          <p>Call your tricks. Win the table.</p>
        </div>
        <button
          type="button"
          className="choice featured"
          onClick={() => goTo({ page: 'friends' })}
        >
          <FannedCards cards={['r13', 'W', 'b12', 'J', 'g11']} />
          <strong>Play with friends</strong>
          <span>3–6 players · No sign-up</span>
        </button>
        <button type="button" className="choice" onClick={() => goTo({ page: 'helper' })}>
          <strong>Trick helper</strong>
          <span>Tips and scores for real-card games</span>
        </button>
      </main>
    </div>
  );
}
