// Generates the black-and-white mock portrait assets in public/mock/ (SPEC §7.3).
// Run with: npm run mock:assets
// Drawings come from prototype.html (MockApi LAYERS), with grey instead of blue construction lines.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'mock');

const C = 'stroke="#9a9a9a" stroke-width="3" fill="none" stroke-dasharray="10 8"';
const L = 'stroke="#222" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"';

const LAYERS = [
  {
    name: 'Head and shoulders',
    svg: `
  <ellipse cx="420" cy="520" rx="190" ry="250" ${C}/>
  <line x1="420" y1="250" x2="420" y2="790" ${C}/>
  <path d="M350 745 L345 880 M490 745 L495 880" ${C}/>
  <path d="M345 880 Q250 900 120 960 L80 1188 M495 880 Q590 900 720 960 L760 1188" ${C}/>`,
  },
  {
    name: 'Proportion lines',
    svg: `
  <line x1="210" y1="520" x2="630" y2="520" ${C}/>
  <line x1="300" y1="625" x2="540" y2="625" ${C}/>
  <line x1="320" y1="690" x2="520" y2="690" ${C}/>
  <line x1="250" y1="340" x2="590" y2="340" ${C}/>
  <path d="M296 505 v30 M372 505 v30 M468 505 v30 M544 505 v30" ${C}/>`,
  },
  {
    name: 'Eyes and eyebrows',
    svg: `
  <path d="M296 520 Q334 494 372 520 Q334 542 296 520 Z M468 520 Q506 494 544 520 Q506 542 468 520 Z" ${L}/>
  <circle cx="334" cy="519" r="13" fill="#222"/><circle cx="506" cy="519" r="13" fill="#222"/>
  <path d="M290 482 Q334 462 382 476 M458 476 Q506 462 550 482" stroke="#222" stroke-width="8" fill="none" stroke-linecap="round"/>`,
  },
  {
    name: 'Nose, mouth and ears',
    svg: `
  <path d="M232 470 Q236 655 330 738 Q420 795 510 738 Q604 655 608 470" ${L}/>
  <path d="M410 545 L400 608 M395 618 Q420 634 445 618" ${L}/>
  <path d="M368 690 Q420 678 472 690 M386 702 Q420 720 454 702" ${L}/>
  <path d="M232 505 Q204 535 214 580 Q224 612 246 616 M608 505 Q636 535 626 580 Q616 612 594 616" ${L}/>
  <path d="M350 745 L345 880 M490 745 L495 880 M345 880 Q250 900 120 960 M495 880 Q590 900 720 960" ${L}/>`,
  },
  {
    name: 'Hair',
    svg: `
  <path d="M226 560 Q200 300 420 252 Q640 300 614 560" ${L}/>
  <path d="M236 440 Q320 330 470 300 M604 440 Q560 350 440 296 M300 330 Q350 300 400 290" ${L}/>
  <path d="M226 560 Q222 640 250 700 M614 560 Q618 640 590 700" ${L}/>`,
  },
  {
    name: 'Light shading',
    svg: `
  <path d="M226 560 Q200 300 420 252 Q640 300 614 560 Q600 430 540 360 Q470 300 420 300 Q330 310 280 380 Q240 450 236 520 Z" fill="rgba(0,0,0,.22)"/>
  <path d="M240 520 Q245 650 330 735 Q300 650 290 540 Z" fill="rgba(0,0,0,.10)"/>
  <path d="M352 760 Q420 800 488 760 L492 840 Q420 860 348 840 Z" fill="rgba(0,0,0,.14)"/>
  <path d="M400 612 Q420 628 440 612 Q420 640 400 612 Z" fill="rgba(0,0,0,.25)"/>`,
  },
];

const svgDoc = (inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 1188" width="840" height="1188">\n` +
  `  <rect width="840" height="1188" fill="#fff"/>${inner}\n</svg>\n`;

function write(rel, content) {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  console.log('wrote', rel);
}

const pad = (n) => String(n).padStart(2, '0');
const stepPath = (k) => `steps/gen_mock/step_${pad(k)}.svg`;

// The "generated portrait": the finished drawing, without construction lines.
write('generations/gen_mock.svg', svgDoc(LAYERS.slice(2).map((l) => l.svg).join('')));

// Six cumulative steps (step k contains layers 1..k).
LAYERS.forEach((_, i) => write(stepPath(i + 1), svgDoc(LAYERS.slice(0, i + 1).map((l) => l.svg).join(''))));

const manifest = (generationId, steps) => JSON.stringify({ generation_id: generationId, steps }, null, 2) + '\n';

write(
  'steps/gen_mock/manifest.json',
  manifest(
    'gen_mock',
    LAYERS.map((l, i) => ({ index: i + 1, name: l.name, image_path: stepPath(i + 1) })),
  ),
);

// Alternative manifests to prove dynamic step counts (?mockManifest=steps/gen_mock_3/manifest.json).
write(
  'steps/gen_mock_3/manifest.json',
  manifest('gen_mock_3', [
    { index: 1, name: 'Big shapes and guides', image_path: stepPath(2) },
    { index: 2, name: 'Features', image_path: stepPath(4) },
    { index: 3, name: 'Hair and shading', image_path: stepPath(6) },
  ]),
);
write(
  'steps/gen_mock_1/manifest.json',
  manifest('gen_mock_1', [{ index: 1, name: 'Whole portrait', image_path: stepPath(6) }]),
);
