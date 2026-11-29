// Indexed evidence files, not unindexed source images, masks, logs or run metadata.
const { sequenceFiles } = require('./amendments.cjs');
const themes = ['dark', 'light'], widths = ['V16', 'V21', 'V32'], views = ['CRATE', 'SLEEVE', 'TEA', 'ASK', 'CONTACT'];
function files(id, slugs) {
  const tea = require('./amendment16.cjs').files(id); if (tea) return tea;
  if (id.startsWith('SEQ-')) {
    const sequence = sequenceFiles(id); if (sequence) return sequence;
    if (id === 'SEQ-tea') return themes.flatMap(t => [...['MAIN','0500','ready-1','sip-0400','layer-2','layer-3','layer-4'].map(n => `SEQ-tea-${n}-V16-${t}.png`), `SEQ-tea-${t}.png`]);
    if (id === 'SEQ-deal') return themes.flatMap(t => ['before','half-0350','list'].map(n => `SEQ-deal-${n}-${t}.png`));
    if (id === 'SEQ-projects-record') return ['cold','warm'].flatMap(t => [1,4].flatMap(i => [...['0000','0240','0500','before-ready','after-ready','plus-0400','Back-list'].map(n => `${id}-${t}-${i}-${n}.png`), `${id}-${t}-${i}.png`]));
  }
  const bundles = {
    'E3-water': ['E3-water-0.png', 'E3-water-2000.png'],
    'E8-slot': ['EX-gourd-200.png', 'E8-slot-320.png'],
    'E8-card': ['E8-card.png', 'E8-card-320.png'],
    'EX-focus-contact': [1,2,3,4,5,6].map(n => `EX-focus-contact-${n}.png`),
    'E5d-six-compositions': slugs.map(s => `E5d-${s}-part3.png`),
    'EX-field-energy': widths.flatMap(w => ['', '-320'].map(s => `EX-field-energy-${w}${s}.png`)),
    'EX-sleeves-six': [...slugs.flatMap(s => ['part1','masked'].map(n => `EX-sleeve-${s}-${n}.png`)), 'EX-sleeves-six.png'],
    'EX-views': themes.flatMap(t => [...views.flatMap(v => widths.map(w => `EX-views-${v}-${w}-${t}.png`)), `EX-views-${t}.png`]),
    'EX-inert': themes.flatMap(t => views.map(v => `EX-inert-${v}-${t}.png`)),
    'EX-ask-plate': themes.flatMap(t => [...widths,'1366'].flatMap(w => ['questions','answer'].map(s => `EX-ask-plate-${w}-${t}-${s}.png`))),
    'EX-contact-320': themes.flatMap(t => ['', '-320'].map(s => `EX-contact-ready-V16-${t}${s}.png`)),
    'EX-tea-timing': themes.flatMap(t => [1,2,3].map(n => `EX-tea-timing-${n}-${t}.png`)),
    'L1-input-log': ['L1-input-log.md'], 'L2-lamp': ['L2-lamp.md'], 'L3-facts': ['L3-facts.diff'], 'L3-fact-sets': ['L3-fact-sets.txt'], 'L5-ask': ['L5-ask.md'], 'CART-checks': ['navigation-checks.txt'],
  };
  return bundles[id] || [`${id}.png`];
}
function selfCheck() {
  const assert = require('node:assert/strict');
  for (const [id, count] of [['SEQ-tea-sip',46],['SEQ-tea-prev',36],['SEQ-tea-turn',58],['EX-tea-type-200',6],['EX-tea-checks',1],['SEQ-tea',16],['SEQ-deal',6],['SEQ-projects-record',32],['SEQ-sleeve-open',163],['SEQ-part-reduced',4],['EX-views',32]]) {
    const names = files(id, []); assert.equal(names.length, count); assert.equal(new Set(names).size, count);
  }
}
module.exports = { files, selfCheck };
