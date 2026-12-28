import { CROWN, EYE, HOLE, NAME, NAME_DOT, STAR } from '../art/logo';
import { plainScore, rankPlayers, totals, winnerTitle } from '../game/scores';
import { linkTo } from '../hooks/useRoute';
import { COLOURS, PICTURES, type MatchView } from './protocol';

const WIDTH = 1080;
const ROW = 118;
const TOP = 560;
const MINT = '#4df0c0';
const GOLD = '#ffc53d';
const NIGHT = '#1b1144';

function drawLogo(context: CanvasRenderingContext2D) {
  context.save();
  context.translate(150, 90);
  context.scale(1.9, 1.9);
  context.fillStyle = context.strokeStyle = MINT;
  context.lineWidth = 5;
  context.lineJoin = 'round';
  for (const shape of [CROWN, EYE]) {
    context.stroke(new Path2D(shape));
    context.fill(new Path2D(shape));
  }
  context.fillStyle = NIGHT;
  context.fill(new Path2D(HOLE));
  context.fillStyle = MINT;
  context.fill(new Path2D(STAR));
  context.restore();

  context.save();
  context.translate(385, 135);
  context.scale(1.17, 1.17);
  context.fillStyle = '#fff';
  context.fill(new Path2D(NAME));
  context.fillStyle = MINT;
  context.fill(new Path2D(NAME_DOT));
  context.restore();
}

function write(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  { color = '#fff', align = 'left' as CanvasTextAlign, width = WIDTH - 160 } = {},
) {
  context.font = `700 ${size}px Outfit, system-ui, sans-serif`;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.fillText(text, x, y, width);
}

export function drawResult(match: MatchView) {
  const { players, scores, rounds } = match;
  const names = players.map(({ name }) => name);
  const points = totals(scores, players.length);
  const best = Math.max(...points);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = TOP + players.length * ROW + 130;
  const context = canvas.getContext('2d')!;
  const glow = context.createRadialGradient(540, 420, 60, 540, 420, 900);
  glow.addColorStop(0, '#5b34e6');
  glow.addColorStop(1, NIGHT);
  context.fillStyle = glow;
  context.fillRect(0, 0, WIDTH, canvas.height);

  drawLogo(context);
  const isShared = points.filter((total) => total === best).length > 1;
  const winner = names[points.indexOf(best)];
  const title = isShared
    ? winnerTitle(['', ...names], [-Infinity, ...points])
    : `${winner} wins the game!`;
  write(context, title, 540, 390, 72, { color: GOLD, align: 'center' });
  write(context, `Final scores after ${rounds} rounds`, 540, 470, 38, {
    color: '#cfc7f2',
    align: 'center',
  });

  rankPlayers(points).forEach((p, i) => {
    const y = TOP + i * ROW;
    const isWinner = points[p] === best;
    context.fillStyle = isWinner ? GOLD : '#ffffff1f';
    context.beginPath();
    context.roundRect(80, y, WIDTH - 160, ROW - 18, 30);
    context.fill();
    const middle = y + (ROW - 18) / 2;
    const { colour, picture } = players[p].look;
    context.fillStyle = COLOURS[colour];
    context.strokeStyle = '#fff';
    context.lineWidth = 5;
    context.beginPath();
    context.arc(146, middle, 36, 0, 7);
    context.fill();
    context.stroke();
    const face = PICTURES[picture] || ([...names[p]][0]?.toUpperCase() ?? '');
    write(context, face, 146, middle + 3, 42, { color: NIGHT, align: 'center' });
    const color = isWinner ? NIGHT : '#fff';
    write(context, names[p], 210, middle + 2, 46, { color, width: 560 });
    write(context, plainScore(points[p]), WIDTH - 120, middle + 2, 54, {
      color,
      align: 'right',
    });
  });

  const address = linkTo({ page: 'home' }).replace(/^https?:\/\/|\/?#.*$/g, '');
  write(context, address, 540, canvas.height - 62, 34, {
    color: '#cfc7f2',
    align: 'center',
  });
  return canvas;
}

// iPhones only open the share window right after a tap, so the picture is made without waiting.
function toFile(canvas: HTMLCanvasElement) {
  const bytes = atob(canvas.toDataURL('image/png').split(',')[1]);
  const data = Uint8Array.from(bytes, (character) => character.charCodeAt(0));
  return new File([data], 'predikt-result.png', { type: 'image/png' });
}

export async function shareResult(match: MatchView) {
  try {
    const file = toFile(drawResult(match));
    const content = {
      files: [file],
      text: `We played Predikt! ${linkTo({ page: 'home' }).replace(/#.*$/, '')}`,
    };
    if (navigator.canShare?.(content)) {
      await navigator.share(content);
    } else {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    }
    return true;
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError';
  }
}
