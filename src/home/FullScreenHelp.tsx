import { Sheet } from '../components/Sheet';

export const FullScreenHelp = ({ onClose }: { onClose: () => void }) => (
  <Sheet title="Play in full screen" onClose={onClose}>
    <p>Put Predikt on your home screen. It opens like an app, without browser bars.</p>
    <ol className="steps">
      <li>
        <span>
          Open the browser&apos;s <b>Share</b> menu. If you don&apos;t see it, look behind
          the <b>…</b> button.
        </span>
      </li>
      <li>
        <span>
          Scroll down and tap <b>Add to Home Screen</b>.
        </span>
      </li>
      <li>
        <span>
          Open <b>Predikt</b> from your home screen and join with the room code.
        </span>
      </li>
    </ol>
  </Sheet>
);
