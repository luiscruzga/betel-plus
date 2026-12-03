// Genera todos los iconos de Betel+ a partir del isotipo vectorial: `npm run icons`.
// El isotipo es el "+" en tinta azul encerrado con lápiz rojo (mismo trazo que src/ui/Loader.tsx).
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAPER = '#F5F2EA';
const BLUE = '#1F3FBF';
const RED = '#C92A24';
const HAND_CIRCLE = 'M52 7 C80 3 97 25 95 51 C93 79 72 96 47 95 C21 94 4 75 6 47 C8 21 28 4 58 9';

/** Isotipo en un lienzo de 100×100. `scale` lo encoge hacia el centro (zona segura de los iconos adaptativos). */
function mark({ plus = BLUE, circle = RED, scale = 1 } = {}) {
  const t = (100 - 100 * scale) / 2;
  return `<g transform="translate(${t} ${t}) scale(${scale})" fill="none" stroke-linecap="round">
    <path d="M50 28v44M28 50h44" stroke="${plus}" stroke-width="11"/>
    <path d="${HAND_CIRCLE}" stroke="${circle}" stroke-width="5.5"/>
  </g>`;
}

const svg = (body, { bg, rounded } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${bg ? `<rect width="100" height="100" fill="${bg}"${rounded ? ` rx="${rounded}"` : ''}/>` : ''}${body}</svg>`;

/** Fondo de papel con renglones y margen rojo, muy tenues. */
const paper = `<rect width="100" height="100" fill="${PAPER}"/>${[20, 35, 50, 65, 80].map((y) => `<path d="M0 ${y}H100" stroke="#16223F" stroke-opacity="0.06" stroke-width="0.6"/>`).join('')}<path d="M14 0V100" stroke="${RED}" stroke-opacity="0.22" stroke-width="0.6"/>`;

const targets = [
  ['assets/images/icon.png', 1024, svg(paper + mark({ scale: 0.72 }))],
  ['assets/images/android-icon-foreground.png', 1024, svg(mark({ scale: 0.5 }))],
  ['assets/images/android-icon-background.png', 1024, svg(paper)],
  ['assets/images/android-icon-monochrome.png', 1024, svg(mark({ plus: '#FFFFFF', circle: '#FFFFFF', scale: 0.5 }))],
  ['assets/images/splash-icon.png', 512, svg(mark({ scale: 0.92 }))],
  ['assets/images/notification-icon.png', 96, svg(mark({ plus: '#FFFFFF', circle: '#FFFFFF', scale: 0.94 }))],
  ['assets/images/favicon.png', 96, svg(mark({ scale: 0.8 }), { bg: PAPER, rounded: 22 })],
  ['public/icon-192.png', 192, svg(paper + mark({ scale: 0.72 }))],
  ['public/icon-512.png', 512, svg(paper + mark({ scale: 0.72 }))],
  ['public/apple-touch-icon.png', 180, svg(paper + mark({ scale: 0.72 }))],
  ['public/badge-72.png', 72, svg(mark({ plus: '#FFFFFF', circle: '#FFFFFF', scale: 0.94 }))],
];

for (const [file, size, source] of targets) {
  const out = path.join(root, file);
  await mkdir(path.dirname(out), { recursive: true });
  await sharp(Buffer.from(source), { density: 600 }).resize(size, size).png({ compressionLevel: 9 }).toFile(out);
  console.log(`${file} (${size}px)`);
}

// Vectores para uso fuera de la app (README, redes, impresos).
await writeFile(path.join(root, 'assets/brand/isotipo.svg'), svg(mark()) + '\n');
await writeFile(
  path.join(root, 'assets/brand/logotipo.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 100"><text x="0" y="74" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="84" letter-spacing="-2.5" fill="#16223F">Betel</text><g transform="translate(236 6) scale(0.9)" fill="none" stroke-linecap="round"><path d="M50 28v44M28 50h44" stroke="${BLUE}" stroke-width="11"/><path d="${HAND_CIRCLE}" stroke="${RED}" stroke-width="5.5"/></g></svg>\n`,
);
console.log('assets/brand/isotipo.svg, assets/brand/logotipo.svg');
