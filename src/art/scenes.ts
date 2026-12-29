import type { Special, Suit } from '../game/cards';
import { CROWN, EYE } from './logo';

// Original card pictures, 100 x 140 each. They are set as CSS variables,
// so every card can use them as a background image.

const pointOn = (x: number, y: number, r: number, a: number) =>
  [(x + r * Math.cos(a)).toFixed(1), (y + r * Math.sin(a)).toFixed(1)].join();
const dots = (list: number[][], fill: string) =>
  list
    .map(
      ([x, y, r, o = 1]) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${o}"/>`,
    )
    .join('');
const sparkle = (x: number, y: number, r: number, f = '#fff') =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}" fill="${f}"/>`;
type Stop = [number, string, number?];
const radialGradient = (id: string, cx: number, cy: number, r: number, ...c: Stop[]) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${c.map(([o, k, a = 1]) => `<stop offset="${o}" stop-color="${k}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const linearGradient = (
  id: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ...c: Stop[]
) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${c.map(([o, k, a = 1]) => `<stop offset="${o}" stop-color="${k}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rays = (x: number, y: number, n: number, c: string, o: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n;
    return `<path d="M${x} ${y}L${pointOn(x, y, 150, a)}L${pointOn(x, y, 150, a + Math.PI / n)}z" fill="${c}" opacity="${o}"/>`;
  }).join('');
const star = (x: number, y: number, R: number, q: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const p = (k: number) =>
      pointOn(x, y, k % 2 ? R * q : R, -Math.PI / 2 + (k * Math.PI) / 5);
    return `<path d="M${x} ${y}L${p(i)}L${p(i + 1)}z" fill="${['#fff3b0', '#e98a00', '#ffd84a', '#c96a00', '#ffe27a', '#b95a00', '#f5a50f', '#ffcf3d', '#d87a00', '#ffe88c'][i]}"/>`;
  }).join('');
const crystal = (x: number, y: number, w: number, h: number, lean: number) => {
  const t = x + lean;
  return `<path d="M${x - w} ${y}L${t - w} ${y - h * 0.72}L${t - w * 0.2} ${y - h}L${x - w * 0.2} ${y}z" fill="url(#g1)"/><path d="M${x - w * 0.2} ${y}L${t - w * 0.2} ${y - h}L${t + w} ${y - h * 0.7}L${x + w} ${y}z" fill="url(#g2)"/><path d="M${t - w} ${y - h * 0.72}L${t - w * 0.2} ${y - h}L${t + w} ${y - h * 0.7}L${t} ${y - h * 0.6}z" fill="#eaffd8" opacity=".75"/><path d="M${t - w * 0.75} ${y - h * 0.6}L${x - w * 0.75} ${y - 4}" stroke="#fff" stroke-width="1.200" opacity=".6"/>`;
};
const cloud = (y: number, f: string, o: number) =>
  `<path d="M-5 ${y + 40}V${y + 8}q8-12 20-6 8-14 24-5 12-9 22 1 14-8 22 4 12-4 22 6v${32}z" fill="${f}" opacity="${o}"/>`;
const puff = (x: number, y: number, size: number, f: string, o: number) =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="M0 20a10 10 0 0 1 3-19 14 14 0 0 1 26-5 11 11 0 0 1 18 6 9 9 0 0 1 2 18z" fill="${f}" opacity="${o}"/>`;
const tree = (x: number, y: number, h: number, o: number) =>
  `<path d="M${x} ${y}V${y - h}M${x} ${y - h * 0.45}l${-h * 0.2} ${-h * 0.22}M${x} ${y - h * 0.6}l${h * 0.18} ${-h * 0.2}M${x} ${y - h * 0.75}l${-h * 0.13} ${-h * 0.16}" stroke="#22343f" stroke-width="${h * 0.055}" stroke-linecap="round" fill="none" opacity="${o}"/>`;
const wisp = (y: number, o: number, h: number) =>
  `<path d="M-6 ${y}q16-9 32-2t34-1 46 1v${h}q-30 7-46 1t-34 1-32-2z" fill="#f2f8f7" opacity="${o}"/>`;
const GALAXY = Array.from({ length: 34 }, (_, i) => {
  const r = 3 + i * 0.78;
  return [
    50 + r * Math.cos(i * 0.62) * 1.05,
    70 + r * Math.sin(i * 0.62) * 0.62,
    0.5 + (i % 4) * 0.28,
  ].map((n) => Number(n.toFixed(2)));
});
const SIGN = CROWN + EYE;
const SCENES: Record<Suit | Special | 'back', string> = {
  r: `<defs>${radialGradient('a', 50, 88, 95, [0, '#ffb35c'], [0.35, '#d8361f'], [1, '#3a0610'])}${radialGradient('b', 44, 80, 38, [0, '#fff0a0'], [0.35, '#ff8a2a'], [1, '#a80f1c'])}${linearGradient('c', 0, 112, 0, 140, [0, '#7a3018'], [1, '#240608'])}</defs>
<rect width="100" height="140" fill="url(#a)"/>${rays(50, 88, 14, '#ffd08a', 0.08)}
<path d="M0 113h100v27H0z" fill="url(#c)"/><path d="M0 113h100v2H0z" fill="#d97b42"/><path d="M0 125h100M0 134h100" stroke="#1d0405" opacity=".5"/>
<path d="M50 40c-10-8 8-14-2-24s6-12 2-20M57 42c8-8-4-14 4-22" stroke="#ffe2b8" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/>
<ellipse cx="52" cy="119" rx="34" ry="5" fill="#160203" opacity=".6"/>
<path d="M42 44h16v20a29 29 0 1 1-16 0z" fill="#ffd9c0" opacity=".28"/><path d="M23 84q14-7 27 0t28 0a28 28 0 1 1-55 0z" fill="url(#b)"/>
<path d="M42 48v16a29 29 0 1 0 16 0V48" fill="none" stroke="#ffe9d6" stroke-width="2" opacity=".85"/>
<path d="M29 82a23 23 0 0 1 10-13" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/><path d="M72 100a24 24 0 0 1-12 12" stroke="#ffd29a" stroke-width="2.500" fill="none" stroke-linecap="round" opacity=".8"/>
<rect x="39" y="43" width="22" height="6" rx="3" fill="#f6d9c4"/><path d="M43 31h14l-1.500 12h-11z" fill="#a9683a"/><path d="M51 31h6l-1.500 12H51z" fill="#6e3b1c"/>
${dots(
  [
    [42, 96, 3.5, 0.8],
    [56, 103, 2.5, 0.8],
    [61, 93, 4, 0.6],
    [48, 107, 2, 0.8],
    [36, 103, 2, 0.7],
  ],
  '#fff0b0',
)}${dots(
    [
      [14, 70, 1.5, 0.9],
      [84, 62, 2, 0.9],
      [20, 46, 1.2, 0.8],
      [76, 34, 1.5, 0.8],
      [88, 96, 1.3, 0.9],
    ],
    '#ffd27a',
  )}`,
  y: `<defs>${radialGradient('a', 50, 78, 100, [0, '#fff6bd'], [0.4, '#ffb81f'], [1, '#8a3d00'])}${radialGradient('b', 50, 78, 50, [0, '#fff', 0.95], [1, '#fff', 0])}</defs>
<rect width="100" height="140" fill="url(#a)"/>${rays(50, 78, 18, '#fff6c8', 0.28)}<circle cx="50" cy="78" r="50" fill="url(#b)"/>
<circle cx="50" cy="78" r="42" fill="none" stroke="#8a4300" stroke-width="1.500" opacity=".55"/><circle cx="50" cy="78" r="38.500" fill="none" stroke="#8a4300" stroke-width=".7" opacity=".55"/>
<g transform="translate(2 4)" opacity=".35"><path d="M50 42L60 66 85 68 66 84 72 108 50 95 28 108 34 84 15 68 40 66z" fill="#5a2600"/></g>${star(50, 78, 36, 0.42)}
${cloud(112, '#ffe6a0', 0.75)}${cloud(121, '#e08a10', 0.85)}${cloud(130, '#8a4300', 0.9)}${sparkle(17, 48, 7)}${sparkle(85, 54, 5)}${sparkle(80, 104, 6)}${sparkle(68, 30, 4)}`,
  g: `<defs>${radialGradient('a', 50, 86, 90, [0, '#c9ff9a'], [0.3, '#2f9e57'], [0.75, '#0a4a35'], [1, '#03201c'])}${linearGradient('g1', 0, 50, 0, 120, [0, '#b6ff9c'], [1, '#1f9e55'])}${linearGradient('g2', 0, 50, 0, 120, [0, '#4fd07a'], [1, '#07573a'])}</defs>
<rect width="100" height="140" fill="url(#a)"/>${rays(50, 96, 16, '#dfffc0', 0.09)}
<path d="M0 0h100v52l-7-16-6 10-8-28-7 14-8-24-9 12-10-10-8 22-8-14-8 26-9-8-6 20-6-6z" fill="#03201c" opacity=".88"/>
${crystal(26, 118, 7, 40, -8)}${crystal(76, 118, 8, 48, 8)}${crystal(38, 120, 9, 62, -4)}${crystal(62, 120, 8, 56, 5)}${crystal(50, 123, 11, 80, 0)}
<path d="M0 140v-20l12-6 10 5 12-3 14 6 16-6 12 4 12-7 12 6v21z" fill="#06302a"/><path d="M0 121l12-7 10 5 12-3 14 6 16-6 12 4 12-7 12 6" fill="none" stroke="#6fdc92" stroke-width="1.200" opacity=".7"/>
${sparkle(30, 62, 5, '#f2ffd9')}${sparkle(72, 54, 6, '#f2ffd9')}${sparkle(86, 92, 4, '#f2ffd9')}${dots(
    [
      [14, 84, 1.3],
      [58, 34, 1.2],
      [90, 72, 1.2],
      [20, 100, 1.1],
    ],
    '#dfffc0',
  )}`,
  b: `<defs>${linearGradient('a', 0, 0, 0, 140, [0, '#0a1450'], [0.55, '#2563d8'], [1, '#8fd0ff'])}${radialGradient('b', 52, 64, 52, [0, '#dff2ff', 0.9], [1, '#7db8ff', 0])}${radialGradient('m', 44, 54, 36, [0, '#ffffff'], [0.6, '#dcecff'], [1, '#8fb2e6'])}</defs>
<rect width="100" height="140" fill="url(#a)"/>${dots(
    [
      [12, 44, 1],
      [24, 60, 0.8],
      [88, 36, 1.2],
      [80, 20, 0.9],
      [62, 16, 1],
      [40, 22, 0.8],
      [92, 66, 0.9],
      [10, 78, 1],
      [72, 30, 0.7],
      [52, 28, 0.7],
    ],
    '#fff',
  )}
<circle cx="52" cy="66" r="52" fill="url(#b)"/><circle cx="52" cy="66" r="26" fill="url(#m)"/>
${dots(
  [
    [44, 58, 5, 0.5],
    [60, 72, 6.5, 0.5],
    [62, 54, 3, 0.5],
    [47, 78, 3.5, 0.5],
    [54, 62, 2, 0.5],
  ],
  '#8aa9d8',
)}
<path d="M0 118l16-20 10 12 14-24 16 26 12-16 12 12 20-22v54H0z" fill="#173a8f"/><path d="M40 86l6 10-6 4-5-6zM100 86l-9 10 5 4 4-3zM16 98l5 6-5 3-5-3z" fill="#d8ecff" opacity=".9"/>
<path d="M0 118h100v22H0z" fill="#0e2468"/><path d="M36 122h34M42 127h22M46 132h14M50 137h6" stroke="#cfe8ff" stroke-width="1.800" stroke-linecap="round" opacity=".85"/>
<path d="M-4 104q16-10 30-2 14-7 26 1 16-7 52-1v8q-30-5-52 1-14-7-26 1-14-6-30 0z" fill="#e6f4ff" opacity=".4"/>${sparkle(20, 34, 5)}${sparkle(84, 50, 4)}`,
  W: `<defs>${radialGradient('b1', 50, 70, 100, [0, '#c07bff'], [0.35, '#6a2fd0'], [1, '#130534'])}${radialGradient('b2', 42, 56, 46, [0, '#9b7bff'], [0.45, '#3d1fa8'], [1, '#0a0430'])}${radialGradient('b3', 50, 70, 30, [0, '#fff'], [0.18, '#b9fff0', 0.9], [0.6, '#4df0c0', 0.25], [1, '#4df0c0', 0])}${linearGradient('b4', 26, 0, 74, 0, [0, '#fff0a8'], [0.5, '#ffc53d'], [1, '#a85c00'])}</defs>
<rect width="100" height="140" fill="url(#b1)"/>${rays(50, 70, 18, '#f3d0ff', 0.12)}${dots(
    [
      [12, 30, 1],
      [22, 18, 0.8],
      [84, 22, 1],
      [91, 44, 0.9],
      [9, 60, 0.9],
      [73, 12, 0.8],
      [92, 78, 1],
      [8, 88, 1],
    ],
    '#fff',
  )}
<ellipse cx="50" cy="126" rx="34" ry="5.500" fill="#0c0224" opacity=".65"/>
<path d="M33 97h34l3 9-6 5 9 14H27l9-14-6-5z" fill="url(#b4)"/><path d="M27 125h46v3.500H27z" fill="#8a4a00"/><path d="M31 106h38" stroke="#a85c00" stroke-width="1.500"/>${sparkle(50, 117.5, 5, '#5b34e6')}
<circle cx="50" cy="70" r="33" fill="url(#b2)"/>
<g transform="rotate(-18 50 70)"><ellipse cx="50" cy="70" rx="29" ry="17" fill="url(#b3)"/>${dots(GALAXY, '#fff')}</g>
${dots(
  [
    [33, 52, 1],
    [64, 50, 0.9],
    [71, 66, 1],
    [30, 74, 0.9],
    [60, 92, 1],
    [40, 93, 0.8],
  ],
  '#fff',
)}${sparkle(50, 70, 15, '#fff')}${sparkle(50, 70, 8, '#ffe27a')}
<circle cx="50" cy="70" r="33" fill="none" stroke="#ecdcff" stroke-width="1.800"/><path d="M23 60a30 30 0 0 1 14-16" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round" opacity=".85"/><path d="M75 82a30 30 0 0 1-8 11" fill="none" stroke="#4df0c0" stroke-width="2" stroke-linecap="round" opacity=".8"/>
<path d="M35 33l-3-15 11 7 7-12 7 12 11-7-3 15q-15-5-30 0z" fill="url(#b4)" stroke="#7a3f00" stroke-width="1" stroke-linejoin="round"/>${dots(
    [
      [32, 17, 2],
      [68, 17, 2],
      [50, 12, 2.3],
    ],
    '#4df0c0',
  )}<path d="M36 31q14-4.500 28 0" fill="none" stroke="#7a3f00" stroke-width="1" opacity=".6"/>
${sparkle(14, 46, 5, '#fff6c8')}${sparkle(87, 54, 5, '#fff6c8')}${sparkle(13, 104, 4, '#ffe27a')}${sparkle(87, 102, 4, '#ffe27a')}`,
  J: `<defs><linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33505f"/><stop offset=".5" stop-color="#7f9da5"/><stop offset="1" stop-color="#c9d8d6"/></linearGradient><radialGradient id="m2"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#eef6f3" stop-opacity=".55"/><stop offset="1" stop-color="#eef6f3" stop-opacity="0"/></radialGradient><radialGradient id="m3"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".25" stop-color="#ffc861" stop-opacity=".6"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient><linearGradient id="m4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d7a86" stop-opacity="0"/><stop offset="1" stop-color="#3a5664" stop-opacity=".85"/></linearGradient></defs>
<rect width="100" height="140" fill="url(#m1)"/><circle cx="60" cy="50" r="40" fill="url(#m2)"/>
<path d="M0 92l18-22 14 14 20-26 20 28 12-12 16 16v50H0z" fill="#4c6a76" opacity=".45"/>${wisp(80, 0.45, 9)}
${tree(16, 122, 62, 0.75)}${tree(86, 120, 54, 0.6)}${tree(31, 112, 34, 0.35)}${tree(72, 110, 30, 0.3)}
${wisp(92, 0.55, 10)}
<circle cx="50" cy="98" r="24" fill="url(#m3)"/><path d="M50 70q7 3 8.500 12 1 6-1.500 9 6 8 9 33H34q3-25 9-33-2.500-3-1.500-9Q43 73 50 70z" fill="#1b2a34"/><path d="M50 77q4.500 3 5 9 0 4-5 4t-5-4q.5-6 5-9z" fill="#0c151b"/><path d="M57 95q6 1 11 1" stroke="#1b2a34" stroke-width="4" stroke-linecap="round" fill="none"/><rect x="65.500" y="99" width="7" height="9" rx="1.500" fill="#ffdf7a" stroke="#1b2a34" stroke-width="1.500"/><circle cx="69" cy="103.500" r="13" fill="url(#m3)" opacity=".9"/>
${wisp(108, 0.6, 11)}${wisp(119, 0.6, 30)}${puff(-10, 118, 1, '#dfe9e8', 0.9)}${puff(26, 122, 1.1, '#cfdcdc', 0.95)}${puff(66, 117, 1.1, '#dfe9e8', 0.9)}<path d="M0 122h100v18H0z" fill="url(#m4)"/>${puff(50, 22, 0.6, '#fff', 0.5)}${puff(8, 44, 0.45, '#fff', 0.4)}`,
  back: `<rect width="100" height="140" fill="#5b34e6"/>${Array.from(
    { length: 63 },
    (_, i) => {
      const row = Math.floor(i / 7);
      return `<path transform="translate(${(i % 7) * 18 - (row % 2 ? 9 : 0)} ${row * 17 - 3}) scale(.1)" d="${SIGN}" fill="#4df0c0" opacity=".22"/>`;
    },
  ).join(
    '',
  )}<rect x="6" y="6" width="88" height="128" rx="5" fill="none" stroke="#4df0c0" stroke-width="1.500" opacity=".7"/><circle cx="50" cy="70" r="29" fill="#1b1144"/><g transform="translate(29 50) scale(.42)"><path d="${SIGN}" fill="#4df0c0" stroke="#4df0c0" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="66" r="15.500" fill="#1b1144"/>${sparkle(50, 66, 11, '#4df0c0')}</g>`,
};

const WIDTH = 100;
const HEIGHT = 140;
// The biggest card is 118 pixels wide.
const BIGGEST = 1.2;

const setArt = (name: string, url: string) =>
  document.documentElement.style.setProperty(`--art-${name}`, `url("${url}")`);

// Phones draw an SVG again and again while its card moves. A photo of it moves smoothly.
async function photoOf(drawing: string) {
  const image = new Image();
  image.src = drawing;
  await image.decode();
  const scale = Math.min(devicePixelRatio, 3) * BIGGEST;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * scale;
  canvas.height = HEIGHT * scale;
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done));
  if (!blob) throw new Error('No picture');
  const url = URL.createObjectURL(blob);
  const photo = new Image();
  photo.src = url;
  await photo.decode();
  return url;
}

export function applyCardArt() {
  for (const [name, scene] of Object.entries(SCENES)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${scene}</svg>`;
    const drawing = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    setArt(name, drawing);
    photoOf(drawing)
      .then((photo) => setArt(name, photo))
      .catch(() => {});
  }
}
