'use strict';

// Shared by the normal renderer, procedural fallback and linked clients.
const enemySignals = Object.freeze({
  playerShot: '#ffe260',
  playerCore: '#fffceb',
  hostileShot: '#ff882e',
  hostileHeavy: '#ff5438',
  attack: '#ff614c',
  variant: '#73e6dc',
  fire: '#ffb536',
  gas: '#aac35c',
  blood: '#71252b',
  wakeCoat: '#545963',
  wakeTrim: '#b7bac266',
  outlineWidth: 2,
  outlineDash: [4, 3]
});

const frenzied = Object.freeze({
  firstWave: 9,
  initialChance: 0.05,
  chancePerWave: 0.01,
  maximumChance: 0.30,
  speedMultiplier: 1.25,
  bonusAmmoDrops: 1,
  outlineColor: '#73e6dc',
  outlineWidth: 2.5
});

function frenziedChance(wave) {
  if (wave < frenzied.firstWave) return 0;
  return Math.min(frenzied.maximumChance,
    frenzied.initialChance + (wave - frenzied.firstWave) * frenzied.chancePerWave);
}
