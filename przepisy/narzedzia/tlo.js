// Rysuje delikatny wzór tła: node przepisy/narzedzia/tlo.js (zapisuje przepisy/tlo.svg)
"use strict";
const fs = require("fs"), path = require("path");
// line drawings in a 48 × 48 box
const M = {
  trzepaczka: '<path d="M24 46V29M24 29c-9-5-11-13-8-20 2-5 5-7 8-7s6 2 8 7c3 7 1 15-8 20zM24 29c-4-6-5-14-3-21 1-4 2-6 3-6s2 2 3 6c2 7 1 15-3 21z"/>',
  garnek: '<path d="M9 20h30v16a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5zM6 20h36M9 26H4v5h5M39 26h5v5h-5M18 14c-2-3 2-4 0-7M25 14c-2-3 2-4 0-7M32 14c-2-3 2-4 0-7"/>',
  marchew: '<path d="M29 18c4 4 3 8-1 11L8 42c-2 1-3 0-2-2l13-20c3-4 7-5 10-2zM29 18c0-6 2-10 6-13M30 19c4-4 8-6 13-6M30 18c3-5 6-7 10-9M20 25l4 4M14 33l3 3"/>',
  walek: '<path d="M14 18h20a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM11 22H4c-2 0-2 4 0 4h7M37 22h7c2 0 2 4 0 4h-7"/>',
  babeczka: '<path d="M12 27l4 15h16l4-15M10 27c-3-5 1-9 5-9 0-6 5-9 9-9s9 3 9 9c4 0 8 4 5 9zM20 28l1 13M28 28l-1 13M24 9c-2-3 1-6 4-5"/>',
  sztucce: '<path d="M13 4v10a4 4 0 0 0 8 0V4M17 4v40M34 26c-5 0-6-6-6-11 0-6 3-11 6-11s6 5 6 11c0 5-1 11-6 11zM34 26v18"/>',
  jajko: '<path d="M24 5c7 0 13 11 13 20a13 13 0 0 1-26 0C11 16 17 5 24 5zM16 27c0 5 3 8 7 8"/>',
  listek: '<path d="M8 41C8 20 20 8 41 7c1 21-10 32-28 29M8 41c6-12 13-19 23-25M19 26v-8M26 20l8 1M14 32l10 1"/>',
  filizanka: '<path d="M8 18h26v12a9 9 0 0 1-9 9h-8a9 9 0 0 1-9-9zM34 21h4a5 5 0 0 1 0 11h-5M5 43h32M16 13c-2-3 2-4 0-7M25 13c-2-3 2-4 0-7"/>',
  grzyb: '<path d="M5 25C5 13 13 6 24 6s19 7 19 19c0 2-38 2-38 0zM18 27c1 6 0 9-1 13 0 4 14 4 14 0-1-4-2-7-1-13M17 14h1M27 12h1M33 19h1"/>',
  cytryna: '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="14"/><path d="M24 24V10M24 24l12-7M24 24l12 7M24 24v14M24 24l-12 7M24 24l-12-7"/>',
  jablko: '<path d="M24 15c-4-4-15-3-15 9 0 10 7 18 11 18 2 0 3-1 4-1s2 1 4 1c4 0 11-8 11-18 0-12-11-13-15-9zM24 15c0-5 1-8 4-11M26 9c3-5 8-5 11-4-1 5-6 7-11 4"/>',
  chleb: '<path d="M8 40V23c-6-4-3-14 6-14h20c9 0 12 10 6 14v17zM16 17l3 6M23 17l3 6M30 17l3 6"/>',
  lyzka: '<path d="M10 38L31 17M31 17c-3-5 0-11 5-13s9 2 7 7-8 9-12 6zM10 38c-2 2-5 5-3 6s5-1 6-3z"/>',
  wisnie: '<circle cx="14" cy="34" r="8"/><circle cx="34" cy="36" r="8"/><path d="M15 26C17 16 22 9 32 5M33 28C33 18 32 10 32 5M32 5c5-2 10 0 12 5-5 2-10 0-12-5"/>',
  papryka: '<path d="M24 14c-5-4-15-2-14 9 1 10 5 19 9 19 2 0 3-2 5-2s3 2 5 2c4 0 8-9 9-19 1-11-9-13-14-9zM24 14c0-4 1-6 4-9M24 15c-3 6-3 14 0 20"/>'
};
const ORDER = ["garnek", "listek", "babeczka", "cytryna", "trzepaczka", "jablko", "sztucce", "grzyb", "filizanka", "marchew", "jajko", "walek", "wisnie", "chleb", "lyzka", "papryka"];
const TURN = [-8, 14, 6, 0, 24, -10, -16, 8, 5, 0, 18, -28, -6, -9, 10, 12], W = 384, CELL = 96, K = .92, INK = ["#b8694a", "#6f8fa3", "#c99a3c", "#7d9471"];
let out = "";
ORDER.forEach((name, i) => {
  const row = i >> 2, y = row * CELL + CELL / 2, x = (i % 4) * CELL + (row % 2 ? 0 : CELL / 2);
  // what sticks out on the left comes back on the right, so the tiles join without a seam
  for (const dx of x < CELL / 2 ? [0, W] : [0]) out += `<g stroke="${INK[(i + (i >> 2)) % 4]}" transform="translate(${x + dx} ${y}) rotate(${TURN[i]}) scale(${K}) translate(-24 -24)">${M[name]}</g>\n`;
});
fs.writeFileSync(path.join(__dirname, "..", "tlo.svg"), `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">\n${out}</svg>\n`);
