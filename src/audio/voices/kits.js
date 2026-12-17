// ─── The kits songs are dealt ─────────────────────────────────────────────────
// What each drum style can play, for drums.js to put a song's own kit together from.
//
// Each draw is one part of it: `time`, `between` and `back` are bars, `over` a second layer
// of percussion where the genre has two, `kick` the kick's own bar where the genre has more
// than one. The rest are sounds: `kicks`, `snares`, `hats`, `hands`, `shakers` (null is the
// style's own). A part already playing a piece keeps it when a later one wants it too. `top`
// is how bright the genre's records are: the level of the hats, shakers and tambourines
// together. Bars are the style's length: sixteen steps, or twelve in triplets.
const OPEN8  = '..o...o...o...o.', SHUT4 = 'g...g...g...g...';
const HATS   = [{ hat: 'h909', ohat: 'oh909' }, { hat: 'ht909', ohat: 'oh909' }, { hat: 'h808h', ohat: 'oh808h' }];
const DRUMMER = { hat: 'hatAH', ohat: 'ohatAH' };
const CLUB   = { snare: 'sn909', tamb: 'tambH', ride: 'rideH', rim: 'rimH', bell: 'bellH', congaLo: 'congaLoH', congaHi: 'congaHiH', tomLo: 'tomLoH', tomHi: 'tomHiH' };
const LOOSE   = { hat: 'hatLH', ohat: 'ohatAH' };
const DUST    = { hat: 'hatD', ohat: 'ohatD' };
const BAND    = { ride: 'rideAH', tamb: 'tambH', rim: 'rimH', bell: 'bellH', congaLo: 'congaLoH', congaHi: 'congaHiH', tomLo: 'tomLoH', tomHi: 'tomHiH' };
const PLAYER  = { hats: [DRUMMER, DRUMMER, LOOSE], kicks: [null, 'kdead', 'kbig'], snares: [null, 'sndeep', 'sntight', 'sndead'], hands: ['cwide'], shakers: ['shkS', 'shkH'], pieces: BAND };
const MACHINE = { hats: HATS, kicks: ['k909h', 'ktight', 'kwood'], snares: ['sn909', 'sn808', 'snbig'], hands: ['c909', 'c909d', 'cwide'], shakers: ['shkH', 'shkS'], pieces: CLUB };
export const BUILT = {
  deep_house: {
    time: [
      { ohat: OPEN8, hat: SHUT4 },                           // off-beat open hats
      { hat: '..x...x...x...x.' },                           // the same, shut: dry and small
      { ohat: OPEN8, hat: 'gg.ggg.ggg.ggg.g' },              // with sixteenths running under
      { hat: 'g.ogg.ogg.ogg.og', ohat: '..............o.' }, // sixteenths, one open at the turn
      { ohat: '......o.......o.', hat: '..o.....g.o.....' }, // half the bar each
      { ride: OPEN8, hat: SHUT4 },                           // a ride, jazzier
    ],
    between: [
      {},
      { shaker: '.g.g.g.g.g.g.g.g' },
      { shaker: 'o.ggo.ggo.ggo.gg' },
      { congaHi: '...o..g....o..g.', congaLo: '.......g......o.' },
      { congaLo: '..g....o..g..o..', rim: '......g.........' },
      { rim: '...o..g...o..g..' },
      { tomHi: '......g....o....', tomLo: '.............o..' },
      { tamb: '....g.......g.g.' },
    ],
    back: [
      { clap: '....x.......x...' },
      { clap: '....x.......x...' },
      { clap: '....x.......x..g' },
      { clap: '............x...', rim: '....o...........' },
      { clap: '....o.......o...', snare: '....g.......g..g' },
    ],
    kicks: ['k909h', 'kround', 'kround', 'kwood'],
    hats: HATS, hands: ['c909', 'c909d', 'snapH', 'cwide'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },
  // House: the off-beat hat is the genre; what runs beneath it, the percussion and the
  // clap are the record's own.
  house: {
    top: 0.88,
    time: [
      { ohat: '..x...x...x...x.', hat: SHUT4 },
      { ohat: '..x...x...x...x.', hat: 'ogxgogxgogxgogxg' }, // sixteenths chopped by the open hat
      { ohat: '..x...x...x...x.', ride: 'o...o...o...o...' }, // the ride on the beat, Chicago
      { hat: 'o.xgo.xgo.xgo.xg', ohat: '......o.......x.' },
      { ride: 'x.o.x.o.x.o.x.o.', hat: '..o...o...o...o.' }, // a ride in eighths, peak time
      { hat: 'x.o.x.oox.o.x.oo', ohat: '..............x.' }, // eighths and a skip: jacking
    ],
    between: [
      {},
      { shaker: 'ogogogogogogogog' },
      { shaker: 'o.ggo.ggo.ggo.gg' },
      { tamb: '..o...o...o...o.' },
      { tamb: '....o..g....o..g' },
      { congaHi: '...o..o....o..g.', congaLo: 'g......o......o.' },
      { congaHi: '..o..o...o..o...', congaLo: '.......o......oo' },
      { bell: 'o..o..o...o.o...' },                          // a cowbell's clave
      { rim: 'o..o..o...o.o...' },
      { tomHi: '...o......o.....', tomLo: '......o......o..' },
      { clave: '..o..o....o..o..' },
    ],
    back: [
      { clap: '....x.......x...' },
      { clap: '....x.......x...' },
      { clap: '....x.......x.g.' },
      { clap: '....x..g....x...' },
      { clap: '....x.......x...', snare: '....o.......o...' },
      { snare: '....x.......x...', clap: '............o...' },
    ],
    kicks: ['k909h', 'ktight', 'kwood', 'ktight'],
    hats: HATS, hands: ['c909', 'c909', 'cwide', 'c909d'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },
  // UK garage: two-step, the second kick never where four on the floor would have it, or
  // the four itself (speed garage). The skipping is in the hats and the woodwork.
  garage: {
    kick: [
      'x.........x.....', 'x.........x.....', 'x......x..x.....', 'x.........x..o..',
      'x.....x...x.....', 'x..o......x.....', 'x...x...x...x...',
    ],
    time: [
      { hat: 'x.o.x.ogx.o.x.og' },
      { hat: 'o.x.o.x.o.x.o.xg', ohat: '......o.........' },
      { hat: 'g.xgg.xgg.x.g.xg', ohat: '............o...' },
      { hat: 'x..ox..ox..ox.og' },
      { ohat: '..o...o...o...o.', hat: 'g..gg..gg..gg..g' },
      { ride: '..o...o...o...o.', hat: 'g..gg..gg..gg..g' },
    ],
    between: [
      {},
      { shaker: '.g.o.g.o.g.o.g.o' },
      { shaker: 'ogogogogogogogog' },
      { rim: '...o..o....o..o.' },
      { rim: '.......o.o.....o' },
      { clave: '...o..o........o' },
      { congaHi: '...o...o.o.....o', congaLo: '......o.......o.' },
      { tomHi: '.......o........', tomLo: '.........o.....o' },
      { tamb: '....o.......o...' },
    ],
    back: [
      { snare: '....x.......x...' },
      { snare: '....x.......x..g' },
      { snare: '....x..g.g..x...' },
      { clap: '....x.......x...' },
      { clap: '....x.......x...', snare: '.......g.g.....g' },
      { snare: '....x.......x...', clap: '....o.......o...' },
    ],
    kicks: ['ktight', 'k909h', 'kwood'],
    hats: HATS, hands: ['c909d', 'cwide', 'snapH', 'c909'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },
  // Techno: hats and a hard kick, and one small thing going round. Often no clap at all.
  techno: {
    time: [
      { ohat: '..x...x...x...x.', hat: 'xg.gxg.gxg.gxg.g' },
      { ohat: '..x...x...x...x.' },                          // nothing else: the loop itself
      { hat: 'ogxgogxgogxgogxg' },                           // sixteenths, shut
      { ride: 'x.x.x.x.x.x.x.x.', hat: '..o...o...o...o.' },
      { ohat: '..x...x...x...x.', ride: 'o...o...o...o...' },
      { hat: 'x.xxx.xxx.xxx.xx', ohat: '..............o.' },
    ],
    between: [
      {},
      { rim: '...g.......g..g.' },
      { rim: 'o..o..o..o..o..o' },
      { tomLo: '...o..o....o....', tomHi: '..........o...o.' },
      { tomLo: '.o.....o.o......' },
      { clave: '.......o..o.....' },
      { shaker: 'ogogogogogogogog' },
      { bell: '...o.......o....' },
      { congaLo: '..o..o....o..o..' },
    ],
    back: [
      {},
      { clap: '....o.......o...' },
      { clap: '....x.......x...' },
      { clap: '............x...' },
      { snare: '....o.......o...' },
      { clap: '.......o......o.' },                          // off the beat, dub techno's
    ],
    kicks: ['klong', 'klong', 'k909h', 'kround'],
    hats: HATS, hands: ['c909', 'c909d', 'cwide'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },
  // The softer kit of melodic techno: the same machine, further off and with skins in it.
  melodic: {
    top: 0.62,
    time: [
      { ohat: OPEN8, hat: SHUT4 },
      { hat: '..o...o...o...o.' },
      { hat: 'g.ogg.ogg.ogg.og', ohat: '..............o.' },
      { ohat: OPEN8 },
      { ride: OPEN8, hat: SHUT4 },
      { hat: 'ggogggogggogggog' },
    ],
    between: [
      {},
      { shaker: 'o.ggo.ggo.ggo.gg' },
      { shaker: 'ggogggogggogggog' },
      { tomLo: '......o.......o.', tomHi: '...o......o.....' },
      { tomLo: '...o..o....o..o.' },
      { rim: '...o..g...o..g..' },
      { congaHi: '...o..g....o..g.', congaLo: '......o.......o.' },
      { clave: '...g..o...g.....' },
      { tamb: '....g.......g...' },
    ],
    back: [
      { clap: '....o.......o...' },
      { clap: '....x.......x...' },
      { clap: '............x...' },
      { snare: '....o.......o...' },
      {},
    ],
    kicks: ['kround', 'klong', 'k909h'],
    hats: HATS, hands: ['c909', 'cwide', 'snapH'], shakers: ['shkS', 'shkS', 'shkH'], pieces: CLUB,
  },
  // Trance: the open hat on every off-beat whatever else there is, and speed in what runs
  // between.
  trance: {
    top: 0.9,
    time: [
      { ohat: '..x...x...x...x.', hat: SHUT4 },
      { ohat: '..x...x...x...x.', hat: 'og.gog.gog.gog.g' },
      { ohat: '..x...x...x...x.', ride: 'o...o...o...o...' },
      { ohat: '..x...x...x...x.', ride: 'o.o.o.o.o.o.o.o.' },
      { ohat: '..x...x...x...x.', hat: 'xx.xxx.xxx.xxx.x' },
    ],
    between: [
      {},
      { shaker: 'ogogogogogogogog' },
      { shaker: 'oggooggooggooggo' },
      { tamb: '..o...o...o...o.' },
      { rim: '...o..o....o..o.' },
      { congaHi: '...o..o...o..o..', congaLo: '.......o.......o' },
      { tomLo: '...o..o...o.....', tomHi: '.............o.o' },
    ],
    back: [
      { clap: '....x.......x...' },
      { clap: '....x.......x...' },
      { clap: '....x.......x...', snare: '....x.......x...' },
      { snare: '....x.......x...' },
      { clap: '....x.......x..g' },
    ],
    kicks: ['ktight', 'k909h', 'klong'],
    hats: HATS, hands: ['c909', 'c909d', 'cwide'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },
  // Disco: a drummer, or the French house producer who sampled one and put a 909 beneath.
  // `kicks` and the rest of a drummer's pieces are left as the style has them.
  disco: {
    top: 0.75,
    time: [
      { hat: 'x..gx..gx..gx..g', ohat: '..x...x...x...x.' }, // tss-t
      { hat: 'xo.oxo.oxo.oxo.o', ohat: '..x...x...x...x.' }, // sixteenths, pea soup
      { ohat: '..x...x...x...x.' },
      { hat: 'x.oox.oox.oox.oo', ohat: '......x.......x.' },
      { hat: 'xoxoxoxoxoxoxoxo' },                           // shut, four to the floor
      { ride: 'x.x.x.x.x.x.x.x.', hat: '....o.......o...' },
    ],
    between: [
      {},
      { tamb: 'g.g.x.g.g.g.x.g.' },
      { tamb: '..o...o...o...o.' },
      { congaHi: '..oo..o...oo..o.', congaLo: 'o......oo......o' },
      { congaHi: '...o..o....o..o.', congaLo: '.......o.......o' },
      { bell: 'x...x...x...x...' },                          // the cowbell keeping four
      { bell: 'o.o..o.oo.o..o..' },
      { shaker: 'ogogogogogogogog' },
      { clave: 'o..o..o...o.o...' },
    ],
    back: [
      { snare: '....x.......x...', clap: '....g.......g...' },
      { snare: '....x.......x...' },
      { snare: '....x.......x..g' },
      { snare: '....x..g.g..x...' },
      { clap: '....x.......x...', snare: '....o.......o...' },
      { clap: '....x.......x...' },
    ],
    kicks: [null, null, 'ktight', 'kwood', 'k909h'],
    hats: [DRUMMER, DRUMMER, DRUMMER, HATS[0], HATS[1]], hands: ['cwide', 'cwide', 'c909d'], shakers: ['shkH', 'shkS'],
    pieces: { tamb: 'tambH', rim: 'rimH', bell: 'bellH', congaLo: 'congaLoH', congaHi: 'congaHiH' },
  },
  // Afro house: shakers and skins, two layers of them, over a round four. The hats are the
  // least of it.
  afro_house: {
    top: 0.68,
    time: [
      { shaker: 'xgogxgogxgogxgog' },
      { shaker: 'x.ogx.ogx.ogx.og', ohat: OPEN8 },
      { shaker: 'ogxgogxgogxgogxg' },
      { hat: '..o...o...o...o.', shaker: 'g.g.g.g.g.g.g.g.' },
      { ohat: '..o.......o.....', shaker: 'xggoxggoxggoxggo' },
      { hat: 'g.ogg.ogg.ogg.og' },
    ],
    between: [
      { congaHi: '...o..o....o.o..', congaLo: '.o.....o.o......' },
      { congaHi: 'o..o..o.o..o..o.', congaLo: '.......o.......o' },
      { congaHi: '..o..o....o..o..', congaLo: 'o......o......oo' },
      { congaLo: '...o..o...o...o.' },
      { tomLo: 'o..o..o...o.o...', tomHi: '......o.......o.' },
      { tomLo: '......o..o......', tomHi: '...o..........oo' },
      { tomHi: '..o..o..o..o..o.' },
    ],
    over: [
      {}, {},
      { bell: 'g..g..g...g.g...' },
      { bell: 'g.g.gg.g.g.gg.g.' },
      { rim: 'o..o..o...o.o...' },
      { clave: 'o..o...o..o.o...' },
      { clave: '..o..o..o....o..' },
      { tamb: '....o.......o...' },
    ],
    back: [
      { clap: '....o.......o...' },
      { clap: '............o...' },
      { clap: '....o.......o...' },
      {},
      { rim: '....o.......o...' },
    ],
    kicks: ['kround', 'kround', 'kwood', 'k909h'],
    hats: HATS, hands: ['cwide', 'snapH', 'c909d'], shakers: ['shkS', 'shkH', 'shkS'], pieces: CLUB,
  },
  // Aura's: no sticks. A frame drum, a shaker if anything keeps time, and congas under
  // the fingers.
  hands: {
    human: true,
    kick: ['x...............', 'x.........o.....', 'x.....o.........', 'x.......g.o.....', 'x..o......o.....'],
    time: [
      {}, {},
      { shaker: 'g...o...g...o...' },
      { shaker: 'g.g.o.g.g.g.o.g.' },
      { shaker: '..g...o...g...o.' },
      { tamb: '....g.......g...' },
    ],
    between: [
      { congaHi: '......g.....o...', congaLo: '..............g.' },
      { congaHi: '....o.....g.....', congaLo: '.......g......o.' },
      { congaHi: '...g..o....g..o.', congaLo: '........o.......' },
      { congaLo: '......o...g.....' },
      { tomLo: '......g.......o.', tomHi: '...........g....' },
      { tomHi: '....o..g....o...' },
    ],
    over: [{}, {}, { rim: '........g.......' }, { rim: '....g.....g.....' }],
    kicks: ['frame'], shakers: ['shkS'], pieces: BAND,
  },
  // Amapiano: the shaker is the timekeeper, the log drum the kick's other half, so the kick
  // itself comes and goes.
  amapiano: {
    kick: [
      'x.......x.......', 'x...x...x...x...', 'o...o...o...o...', 'x.....x...x.....', 'x...............',
    ],
    time: [
      { shaker: 'xgogxgogxgogxgog' },
      { shaker: 'xgogxgogxgogxgog', ohat: OPEN8 },
      { shaker: 'ogxgogxgogxgogxg' },
      { shaker: 'x.ogx.ogx.ogx.og', hat: '..g...g...g...g.' },
      { shaker: 'xxoxxxoxxxoxxxox' },
    ],
    between: [
      { rim: '..o..o.o..o..o..' },
      { rim: 'o..o..o...o.o...' },
      { rim: '...o...o..o....o' },
      { clave: 'o..o..o...o.o...' },
      { congaHi: '...o...o..o...oo', congaLo: '......o.......o.' },
      { snare: '...g..g....g..gg' },                         // the rolling ghost snares
      { tomHi: '.......o......o.', tomLo: '..........o.....' },
    ],
    over: [
      {}, {},
      { bell: '..g..g....g..g..' },
      { tamb: '....o.......o...' },
      { congaHi: '.......o......o.' },
    ],
    back: [
      { clap: '....x.......x...' },
      { clap: '....x.......x...' },
      { clap: '............x...' },
      { clap: '....x.......x..o' },
      { rim: '....x.......x...' },
    ],
    kicks: ['kround', 'kwood', 'kround'],
    hats: HATS, hands: ['cwide', 'c909d', 'snapH'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },

  // ─── Laid back ──────────────────────────────────────────────────────────────
  // Boom bap: the kick pushed and dragged round a plain backbeat.
  boombap: {
    kick: [
      'x......x..x.....', 'x.....x...x.....', 'x..x......x.....', 'x.......x.x.....', 'x......o..x..o..',
      'xx........x.....', 'x.x.......x....o', 'x.........xx....',
    ],
    time: [
      { hat: 'x.o.x.o.x.o.x.o.' },
      { hat: 'x.ogx.o.x.ogx.o.' },
      { hat: 'x...x...x...x...' },
      { hat: '..x...x...x...x.' },
      { hat: 'x.o.x.o.x.o.x...', ohat: '..............o.' },
      { hat: 'xgogxgogxgogxgog' },
      { ride: 'x.o.x.o.x.o.x.o.' },
      { hat: 'x..ox..ox..ox.o.' },
    ],
    between: [
      {}, {},
      { rim: '.......g..g.....' },
      { shaker: 'g.o.g.o.g.o.g.o.' },
      { tamb: '....o.......o...' },
      { congaHi: '...o..g....o....', congaLo: '......o.......o.' },
      { clave: '......o.........' },
    ],
    back: [
      { snare: '....x.......x...' },
      { snare: '....x.......x...' },
      { snare: '....x.......x..g' },
      { snare: '....x..g.g..x...' },
      { rim: '....x.......x...' },
      { snare: '....x.......x...', clap: '....o.......o...' },
    ],
    ...PLAYER,
  },
  // A break: the drummer's two bars somebody looped, the kick and snare talking.
  breakbeat: {
    kick: ['x......x..x.....', 'x.x.......x.....', 'x.....x..xx.....', 'x..x..x...x.....', 'x.x....x..x..o..'],
    time: [
      { hat: 'x.og.go.xg.gx.o.' },
      { hat: 'x.o.x.o.x.o.x.o.' },
      { hat: 'xoxoxoxoxoxoxoxo' },
      { ride: 'x.o.x.o.x.o.x.o.' },
      { hat: 'x.x.x.x.x.x.x...', ohat: '..............x.' },
    ],
    between: [
      {}, {},
      { tamb: '....o.......o...' },
      { shaker: 'ogogogogogogogog' },
      { congaHi: '..o..o....o..o..', congaLo: '.......o......o.' },
      { bell: 'x...x...x...x...' },
    ],
    back: [
      { snare: '....x.......x.g.' },
      { snare: '....x..g.g..x..g' },
      { snare: '....x..o.o....x.' },
      { snare: '....x.......x..o' },
      { snare: '....x.gg.g..x.g.' },
    ],
    ...PLAYER,
  },
  // Half time: one on three, and a lot of air.
  halftime: {
    kick: ['x.....x.........', 'x.........x.....', 'x..x......x.....', 'x......x......x.', 'x.x...........x.', 'x...............'],
    time: [
      { hat: 'x.o.x.o.x.o.x.o.' },
      { hat: 'xgogxgogxgogxgog' },
      { hat: 'x.o.x.ogx.o.x...', ohat: '..............o.' },
      { hat: 'x...x...x...x...' },
      { ride: 'x...x...x...x...' },
      { shaker: 'o.g.o.g.o.g.o.g.' },
    ],
    between: [
      {}, {},
      { rim: '...o..o.......o.' },
      { tomLo: '.............o.o', tomHi: '...........o....' },
      { tamb: '........o.......' },
      { clave: '......o.....o...' },
      { shaker: 'g.o.g.o.g.o.g.o.' },
    ],
    back: [
      { snare: '........x.......', clap: '........x.......' },
      { snare: '........x.......' },
      { clap: '........x.......' },
      { snare: '........x.....g.' },
      { clap: '........x.......', snare: '........o......g' },
    ],
    ...MACHINE,
  },
  // Trap: the hats are where it happens. The 808 is the bass, the kick a knock on top.
  drill: {
    kick: ['x.........x.....', 'x......x..x.....', 'x.....x.........', 'x..x......x...x.', 'x......x......x.', 'x.x.......x..x..'],
    time: [
      { hat: 'x..x..x.x..x..x.' },
      { hat: 'x.x.x.x.x.x.x.x.' },
      { hat: 'xoxoxoxoxoxoxoxo' },
      { hat: 'x.xxx.x.x.x.x.xx' },
      { hat: 'x.x.x.x.x.x.x...', ohat: '..............x.' },
      { hat: 'x...x.x.x...x.xx', ohat: '......o.........' },
      { hat: 'x.o.x.oox.o.xoxo' },
    ],
    between: [
      {}, {},
      { rim: '...o......o.....' },
      { clave: '......x...x.....' },
      { tomLo: '...........o..o.', tomHi: '..o.............' },
      { bell: '..........o..o..' },
      { shaker: '..o...o...o...o.' },
      { tamb: '........o.......' },
    ],
    back: [
      { clap: '........x.......' },
      { snare: '........x.......' },
      { clap: '........x.......', snare: '........x.......' },
      { snare: '........x......o' },
      { clap: '........x.......', rim: '........o.....o.' },
      { snare: '........x..o....', clap: '........x.......' },
    ],
    kicks: ['ktight', 'kwood', 'k909h'], hats: HATS, snares: ['sn808', 'sn909', 'snbig', 'sntight'],
    hands: ['c909', 'cwide', 'c909d', 'snapH'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },
  trap: {
    kick: ['x......x.x......', 'x.........x.....', 'x.....x...x.....', 'x..x..x.........', 'x......x..x...x.'],
    time: [
      { hat: 'xoxoxoxoxoxoxoxo' },
      { hat: 'x.x.x.x.x.x.x.x.' },
      { hat: 'x..x..x.x..x..x.' },
      { hat: 'xoxoxoxoxoxoxo..', ohat: '..............x.' },
      { hat: 'x.xxx.x.x.xxx.x.' },
    ],
    between: [
      {}, {},
      { rim: '...o......o.....' },
      { tamb: '....o.......o...' },
      { clave: '......o......o..' },
      { tomHi: '...........o.o..', tomLo: '..............oo' },
    ],
    back: [
      { snare: '........x.......', clap: '........x.......' },
      { clap: '........x.......' },
      { snare: '........x......g' },
      { snare: '........x.......', rim: '........o.......' },
    ],
    kicks: [null, 'ktight', 'klong'], hats: HATS, snares: ['sn808', 'sn909', 'snbig'],
    hands: ['c909', 'cwide', 'snapH'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },
  phonk: {
    kick: ['x...x...x..x.x..', 'x...x...x...x...', 'x..x..x.x..x..x.', 'x......xx..x....', 'x..x....x..x..x.'],
    time: [
      { hat: 'xgxgxgxgxgxgxgxg' },
      { ohat: '..x...x...x...x.' },
      { hat: 'x.x.x.x.x.x.x.x.' },
      { ohat: '..x...x...x...x.', hat: 'gg.ggg.ggg.ggg.g' },
      { hat: 'xoxoxoxoxoxoxo..', ohat: '..............x.' },
    ],
    between: [
      {}, {},
      { shaker: 'ogogogogogogogog' },
      { tamb: '..o...o...o...o.' },
      { tomLo: '...o..o....o..o.' },
      { rim: 'o..o..o..o..o.o.' },
    ],
    back: [
      { clap: '....x.......x...' },
      { snare: '....x.......x...' },
      { clap: '....x.......x...', snare: '....x.......x...' },
      { clap: '....x.......x..o' },
    ],
    kicks: ['klong', 'klong', 'ktight'], hats: HATS, snares: ['sn808', 'snbig', 'sn909'],
    hands: ['c909', 'cwide', 'c909d'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },
  // Motown: the snare on all four, or just the two; the tambourine nailed to it.
  motown: {
    kick: ['x.....x.x.......', 'x..x....x..x....', 'x.......x.x.....', 'x.....x.x.....x.', 'x...x...x...x...'],
    time: [
      { hat: 'x.o.x.o.x.o.x.o.' },
      { hat: 'x...x...x...x...' },
      { ride: 'x.o.x.o.x.o.x.o.' },
      { hat: 'xoxoxoxoxoxoxoxo' },
      { hat: 'x.o.x.o.x.o.x...', ohat: '..............o.' },
    ],
    between: [
      { tamb: '....x.......x...' },
      { tamb: 'g.o.x.o.g.o.x.o.' },
      { congaHi: '..o..o....o..o..', congaLo: 'o......oo......o' },
      { clap: '....o.......o...' },
      { shaker: 'o.g.o.g.o.g.o.g.' },
      {},
    ],
    back: [
      { snare: 'o...x...o...x...' },
      { snare: 'x...x...x...x...' },
      { snare: '....x.......x...' },
      { snare: '....x.......x..g' },
      { snare: '....x..g.g..x...' },
    ],
    ...PLAYER,
  },
  // Dembow: the snare's three against the kick's four is the genre, and never changes; who
  // plays it, and what rides over it, does.
  dembow: {
    time: [
      { hat: 'o.g.o.g.o.g.o.g.' },
      { shaker: 'o.g.o.g.o.g.o.g.' },
      { hat: 'x...x...x...x...' },
      { ohat: '..o...o...o...o.' },
      { hat: 'ogogogogogogogog' },
      { shaker: 'xgogxgogxgogxgog' },
    ],
    between: [
      {}, {},
      { congaHi: '..o....o..o....o', congaLo: '......o.......o.' },
      { bell: 'o...o...o...o...' },
      { tomHi: '..............oo', tomLo: '.......o........' },
      { tamb: '....o.......o...' },
      { clave: 'o..o..o...o.o...' },
    ],
    back: [
      { snare: '...x..x....x..x.' },
      { rim: '...x..x....x..x.' },
      { snare: '...x..x....x..x.', rim: '...o..o....o..o.' },
      { snare: '...x..x....x..x.', clap: '......o.......o.' },
      { clap: '...x..x....x..x.' },
    ],
    kicks: ['ktight', 'kwood', 'k909h'], hats: HATS, snares: ['sn808', 'sntight', 'sn909', 'sndead'],
    hands: ['c909d', 'cwide', 'snapH'], shakers: ['shkH', 'shkS'], pieces: CLUB,
  },
  afrobeats: {
    kick: ['x.......x..x....', 'x.....x...x.....', 'x..x......x.....', 'x...x...x...x...', 'x.........x..x..'],
    time: [
      { shaker: 'xgogxgogxgogxgog' },
      { shaker: 'ogxgogxgogxgogxg' },
      { hat: 'x.o.x.o.x.o.x.o.', shaker: 'g.g.g.g.g.g.g.g.' },
      { shaker: 'x.ogx.ogx.ogx.og', ohat: '......o.......o.' },
      { hat: '..o...o...o...o.', shaker: 'xggoxggoxggoxggo' },
    ],
    between: [
      { congaHi: '..o..o....o..o..', congaLo: 'o.....o.........' },
      { congaHi: '...o..oo...o..o.', congaLo: '.o......o.......' },
      { tomLo: '......o...o..o..', tomHi: '...o............' },
      { bell: 'o..o..o..o..o.o.' },
      { tamb: '....o.......o...' },
      { clave: 'o..o..o...o.o...' },
      {},
    ],
    back: [
      { rim: '...x..x....x..x.' },
      { rim: '...x..x...x..x..' },
      { snare: '...x..x....x..x.' },
      { rim: 'x..x..x...x.x...' },
      { clap: '....x.......x...', rim: '...o..o....o..o.' },
      { snare: '...x..x.......x.', rim: '..........o.....' },
    ],
    kicks: ['kround', 'kwood', 'ktight'], hats: HATS, snares: ['sn808', 'sntight', 'sn909'],
    hands: ['c909d', 'cwide', 'snapH'], shakers: ['shkS', 'shkH'], pieces: CLUB,
  },
  afro: {
    time: [
      { bell: 'x.x.xx.x.x.x', shaker: 'oggoggoggogg' },
      { bell: 'x.x.xx.x.x.x' },
      { shaker: 'xgoxgoxgoxgo' },
      { shaker: 'x.gx.gx.gx.g', clave: 'x.x.x..x.x..' },
      { hat: 'x.ox.ox.ox.o', bell: 'o.o.oo.o.o.o' },
    ],
    between: [
      { congaHi: '...o.x...o.x', congaLo: '........x...' },
      { congaHi: '.oo.oo.oo.oo', congaLo: 'x.....x.....' },
      { congaLo: '..o..x..o..x' },
      { tomLo: 'x.....o..o..', tomHi: '...o.......o' },
    ],
    back: [{}, { rim: '...o.....o..' }, { clap: '...o.....o..' }, { snare: '...o.....o..' }],
    kicks: ['kround', 'kwood'], hats: HATS, snares: ['sntight', 'sn808'], hands: ['cwide', 'snapH'], shakers: ['shkS', 'shkH'], pieces: CLUB,
  },

  // ─── Big and electronic ─────────────────────────────────────────────────────
  big_room: {
    time: [
      { ohat: '..x...x...x...x.' },
      { ohat: '..x...x...x...x.', hat: 'gg.ggg.ggg.ggg.g' },
      { ride: 'x...x...x...x...', ohat: '..x...x...x...x.' },
      { hat: 'x.x.x.x.x.x.x.x.' },
      { ride: 'x.x.x.x.x.x.x.x.' },
    ],
    between: [
      {}, {},
      { shaker: 'g.g.g.g.g.g.g.g.' },
      { tamb: '..o...o...o...o.' },
      { tomLo: '...........o..o.', tomHi: '..............oo' },
      { rim: '...o..o....o..o.' },
    ],
    back: [
      { clap: '....x.......x...', snare: '....o.......o...' },
      { clap: '....x.......x...' },
      { snare: '....x.......x...' },
      { snare: '....x.......x...', clap: '....x.......x...' },
    ],
    ...MACHINE, kicks: ['klong', 'ktight', 'k909h'], snares: ['snbig', 'sn909'],
  },
  // Drum & bass: the two-step, and what the hats make of the speed.
  dnb: {
    kick: ['x.........x.....', 'x.........x.....', 'x.........xx....', 'x..x......x.....', 'x.x.......x.....', 'x......x..x.....'],
    time: [
      { hat: 'x.o.x.o.x.o.x.o.' },
      { hat: 'xgogxgogxgogxgog' },
      { ride: 'x.o.x.o.x.o.x.o.' },
      { ride: 'x...x...x...x...', hat: '..o...o...o...o.' },
      { hat: 'x.o.x.o.x.o.x...', ohat: '..............o.' },
      { hat: '..x...x...x...x.' },
    ],
    between: [
      {},
      { shaker: '.g.g.g.g.g.g.g.g' },
      { shaker: 'ogogogogogogogog' },
      { congaHi: '...o..o....o..o.', congaLo: '.......o........' },
      { tamb: '....o.......o...' },
      { rim: '......o..o.....o' },
    ],
    back: [
      { snare: '....x.......x...' },
      { snare: '....x..g.g..x..g' },
      { snare: '....x..g....x...' },
      { snare: '....x....g..x.g.' },
      { snare: '....x.......x...', clap: '....o.......o...' },
    ],
    ...MACHINE, kicks: ['ktight', 'kwood', 'kdead'], snares: ['sn909', 'sntight', 'snareA', 'snbig'],
  },
  // Jungle: the amen and its cousins, chopped.
  jungle: {
    kick: ['x.x.......xx....', 'x.x...x...x.....', 'x.....x...x..x..', 'x.x.......x...x.', 'x..x......xx....'],
    time: [
      { ride: 'x.x.x.x.x.x.x.x.' },
      { hat: 'xo.ox.oo.oo.xo.o' },
      { hat: 'x.x.x.x.x.x.x.x.' },
      { hat: 'x.x.x.x.x.x.x...', ohat: '..............x.' },
      { hat: 'xoxoxoxoxoxoxoxo' },
    ],
    between: [
      {}, {},
      { shaker: 'ogogogogogogogog' },
      { tamb: '....o.......o...' },
      { congaHi: '..o..o.o..o..o.o', congaLo: 'o.......o.......' },
    ],
    back: [
      { snare: '....x..o.o..x..o' },
      { snare: '....x..o.o....x.' },
      { snare: '....x.gg.g..x.gg' },
      { snare: '....x..x.g..x..g' },
      { snare: '....x..g.x..x...' },
    ],
    ...PLAYER, kicks: [null, 'kdead', 'kdust'], snares: ['sntight', 'sndust2', null, 'sntight'],
  },
  dubstep: {
    kick: ['x..........x....', 'x.....x.........', 'x...............', 'x..x............', 'x......x...x....', 'x.x...........x.'],
    time: [
      { hat: 'x.o.x.oox.o.x...', ohat: '..............x.' },
      { hat: 'x..x..x.x..x..x.' },
      { hat: 'x...x...x...x...' },
      { hat: 'xgogxgogxgogxgog' },
      { ride: 'x...x...x...x...' },
      { hat: '..x...x...x...x.' },
    ],
    between: [
      {}, {},
      { rim: '...o..o......o..' },
      { tomLo: '............o.oo' },
      { shaker: 'g.o.g.o.g.o.g.o.' },
      { clave: '......o....o....' },
    ],
    back: [
      { snare: '........X.......', clap: '........x.......' },
      { snare: '........X.......' },
      { snare: '........X......g' },
      { snare: '........X.......', clap: '........x.....g.' },
    ],
    ...MACHINE, kicks: ['ktight', 'klong', 'kwood'], snares: ['snbig', 'snbig', 'sn909'],
  },
  hardstyle: {
    time: [
      { ohat: '..x...x...x...x.', hat: SHUT4 },
      { ohat: '..x...x...x...x.' },
      { ride: 'x.x.x.x.x.x.x.x.' },
      { ohat: '..x...x...x...x.', ride: 'o...o...o...o...' },
      { hat: 'x.x.x.x.x.x.x.x.', ohat: '..............x.' },
    ],
    between: [{}, {}, { shaker: 'ogogogogogogogog' }, { tamb: '..o...o...o...o.' }, { rim: '...o..o....o..o.' }],
    back: [
      { clap: '....x.......x...' },
      { snare: '....x.......x...' },
      { clap: '....x.......x...', snare: '....x.......x...' },
      {},
    ],
    ...MACHINE, kicks: [null], snares: ['snbig', 'sn909'],
  },
  synthwave: {
    kick: ['x.......x.x.....', 'x.......x.......', 'x.....x.x.......', 'x.......xx......', 'x...x...x...x...'],
    time: [
      { hat: 'x.o.x.o.x.o.x.o.' },
      { hat: 'xoxoxoxoxoxoxoxo' },
      { hat: 'x.o.x.o.x.o.x...', ohat: '..............x.' },
      { hat: 'x...x...x...x...', ohat: '..o...o...o...o.' },
      { hat: 'xgogxgogxgogxgog' },
    ],
    between: [
      {}, {},
      { tamb: '....x.......x...' },
      { shaker: 'ogogogogogogogog' },
      { clap: '....x.......x...' },
      { simHi: '..........o.....', simLo: '.............o.o' },
      { bell: 'o...o...o...o...' },
    ],
    back: [
      { gsnare: '....x.......x...' },
      { gsnare: '....x.......x...' },
      { gsnare: '....x.......x..g' },
      { gsnare: '....x.......x...', clap: '....x.......x...' },
    ],
    ...MACHINE, hats: [HATS[2], HATS[1], HATS[0]], kicks: [null, 'ktight', 'kwood'], pieces: { ...CLUB, gsnare: 'gsnareH' },
  },
  outrun: {
    time: [
      { hat: 'xoxoxoxoxoxoxoxo' },
      { ohat: '..x...x...x...x.', hat: 'gg.ggg.ggg.ggg.g' },
      { hat: 'x.x.x.x.x.x.x.x.' },
      { hat: 'xgogxgogxgogxgog' },
      { ohat: '..x...x...x...x.' },
    ],
    between: [
      {}, {},
      { tamb: '..o...o...o...o.' },
      { shaker: 'ogogogogogogogog' },
      { simHi: '..........o.o...', simLo: '..............oo' },
      { clap: '....x.......x...' },
    ],
    back: [{ gsnare: '....x.......x...' }, { gsnare: '....x.......x...' }, { gsnare: '....x.......x..o' }],
    ...MACHINE, hats: [HATS[2], HATS[1], HATS[0]], pieces: { ...CLUB, gsnare: 'gsnareH' },
  },
  newwave: {
    kick: ['x...x...x...x...', 'x...x...x...x...', 'x.......x.x.....', 'x..x....x..x....', 'x.x...x.x.x...x.'],
    time: [
      { hat: 'xgxgxgxgxgxgxgxg' },
      { hat: 'xgxgxgxgxgxgxgxg', ohat: '..o.......o.....' },
      { hat: 'x.x.x.x.x.x.x.x.' },
      { ohat: '..x...x...x...x.', hat: 'xg.gxg.gxg.gxg.g' },
      { hat: 'x.o.x.o.x.o.x...', ohat: '..............x.' },
    ],
    between: [
      {}, {},
      { tamb: '..o...o...o...o.' },
      { clap: '....x.......x...' },
      { bell: 'o.o.o.o.o.o.o.o.' },
      { tomHi: '..........o.....', tomLo: '............o.o.' },
      { shaker: 'ogogogogogogogog' },
    ],
    back: [
      { gsnare: '....x.......x...' },
      { gsnare: '....x.......x..o' },
      { snare: '....x.......x...' },
      { gsnare: '....x.......x...' },
    ],
    ...MACHINE, hats: [HATS[2], HATS[1], DRUMMER], kicks: [null, 'ktight', 'kwood', 'kdead'], snares: ['sn808', 'sndead', 'sntight'], pieces: { ...CLUB, gsnare: 'gsnareH' },
  },
  chip: {
    kick: ['x.....x.x.....x.', 'x...x...x...x...', 'x..x..x...x.....', 'x.......x.x.....', 'x.x.......x.x...'],
    time: [
      { chat: 'x.o.x.o.x.o.x.o.', cohat: '..............o.' },
      { chat: 'xgogxgogxgogxgog' },
      { cohat: '..x...x...x...x.', chat: 'x...x...x...x...' },
      { chat: 'x.ogx.ogx.ogx.og' },
      { chat: 'xoxoxoxoxoxoxoxo' },
    ],
    between: [
      {}, {},
      { ctomHi: '..........o.....', ctomLo: '.............o.o' },
      { tamb: '....o.......o...' },
      { clap: '....x.......x...' },
      { shaker: 'ogogogogogogogog' },
    ],
    back: [
      { csnare: '....x.......x..?' },
      { csnare: '....x.......x...' },
      { csnare: '....x..g.g..x...' },
      { csnare: '....x.......x.xo' },
      { csnare: '..x...x...x...x.' },
    ],
    kicks: [null, null, 'ktight', 'k909h'], hands: ['c909', 'cwide'], shakers: ['shkH'], pieces: { ...CLUB, chat: 'chatH', cohat: 'cohatH' },
  },
  four_four: {
    kick: ['x.......x.x.....', 'x.......x.......', 'x.....x.x.......', 'x..x....x.x.....', 'x.......xx......', 'x.x.....x.x...x.', 'x...x...x...x...'],
    time: [
      { hat: 'x.o.x.o.x.o.x.o.' },
      { hat: 'x.x.x.x.x.x.x.x.' },
      { hat: 'x...x...x...x...' },
      { ride: 'x.o.x.o.x.o.x.o.' },
      { hat: 'x.o.x.o.x.o.x...', ohat: '..............x.' },
      { hat: 'xoxoxoxoxoxoxoxo' },
      { ohat: 'x...x...x...x...' },
    ],
    between: [
      {}, {}, {},
      { tamb: '....x.......x...' },
      { tamb: 'o.o.o.o.o.o.o.o.' },
      { shaker: 'o.g.o.g.o.g.o.g.' },
      { bell: 'o...o...o...o...' },
    ],
    back: [
      { snare: '....x.......x...' },
      { snare: '....x.......x...' },
      { snare: '....x.......x..g' },
      { snare: '....x..g....x...' },
      { snare: '....x.......x.o.' },
    ],
    ...PLAYER,
  },
  minimal: {
    kick: ['x.......x.......', 'x.........x.....', 'x.....x.........', 'x...............', 'x...x...x...x...'],
    time: [{}, { hat: 'x...x...x...x...' }, { hat: '..o...o...o...o.' }, { shaker: 'o.g.o.g.o.g.o.g.' }, { ride: 'o...o...o...o...' }],
    between: [{}, {}, { rim: '......o.........' }, { tomLo: '..........o...o.' }, { clave: '...o......o.....' }],
    back: [{ snare: '....x.......x...' }, { rim: '....x.......x...' }, { clap: '........x.......' }, { snare: '........x.......' }],
    ...MACHINE,
  },
  ghost: {
    kick: ['x.............x.', 'x...............', 'x.......x.......', 'x.........x.....'],
    time: [{ hat: '..x......x......' }, { hat: 'o...o...o...o...' }, { shaker: 'g...g...g...g...' }, { ride: 'o.......o.......' }, {}],
    between: [{}, { tomLo: '..........o.....' }, { rim: '...o.........o..' }, { tomLo: 'o..o..o.........' }],
    back: [{ snare: '......x.....x...' }, { rim: '......x.....x...' }, { snare: '........x.......' }, { clap: '............x...' }],
    ...PLAYER,
  },

  // ─── Bands and acoustic ─────────────────────────────────────────────────────
  funk: {
    kick: ['x.x....x..x..x..', 'x..x..x...x.....', 'x.....xx..x..x..', 'xx....x.x.....x.', 'x.x.......x..x..', 'x..x....x.x....x'],
    time: [
      { hat: 'xoxoxoxoxoxoxo.o', ohat: '..............x.' },
      { hat: 'x.o.x.o.x.o.x.o.' },
      { hat: 'xoxoxoxoxoxoxoxo' },
      { hat: 'x.xox.xox.xox.xo' },
      { hat: 'xoxoxo.oxoxoxoxo', ohat: '......x.........' },
      { ride: 'x.o.x.oox.o.x.oo' },
    ],
    between: [
      {}, {},
      { tamb: '....x.......x...' },
      { congaHi: '..oo..o...oo..o.', congaLo: 'o......oo......o' },
      { bell: 'x...x...x...x...' },
      { shaker: 'ogogogogogogogog' },
      { clap: '....o.......o...' },
    ],
    back: [
      { snare: '....X..g.g..X..g' },
      { snare: '....X..gg...X.g.' },
      { snare: '....X.......X..g' },
      { snare: '....X..g.gg.X...' },
      { snare: '....X..o.g....X.' },
    ],
    ...PLAYER, kicks: ['kdead', 'kdead', null],
  },
  shuffle: {
    kick: ['x.....x.....', 'x..x..x..x..', 'x....xx.....', 'x.....x....x'],
    time: [
      { hat: 'x.ox.ox.ox.o' },
      { ride: 'x.ox.ox.ox.o' },
      { hat: 'x..x..x..x..' },
      { ride: 'x..x.ox..x.o', hat: '...o.....o..' },
    ],
    between: [{}, {}, {}, { tamb: '...x.....x..' }, { clap: '...o.....o..' }],
    back: [
      { snare: '...x.....x.g' },
      { snare: '...x.....x..' },
      { snare: '...x.g...x.g' },
      { snare: 'g.gx.gg.gx.g' },
      { rim: '...x.....x..' },
    ],
    ...PLAYER,
  },
  swing: {
    kick: ['f..f..f..f..', 'x..f..f..f..', 'f..f..f....g', 'f....gf..f..'],
    time: [
      { ride: 'x..x.xx..x.x', hat: '...o.....o..' },
      { ride: 'x..x.xx..x..', hat: '...o.....o..' },
      { ride: 'x..x.ox..x.o', hat: '...o.....o..' },
      { ride: 'x..x..x..x.x', hat: '...o.....o..' },
      { hat: 'x..x.xx..x.x' },
      { ride: 'x.xx.xx.xx.x', hat: '...o.....o..' },
    ],
    between: [{}],
    back: [
      { snare: '..?..?..?..?' },
      { snare: '.....g..?..g' },
      { snare: '?.?..g?..?..' },
      { rim: '.........o..', snare: '..?..?..?...' },
      { snare: '..g...?..g.?' },
    ],
    ...PLAYER, kicks: [null, 'kbig'], snares: [null, 'sntight', 'sndeep'],
  },
  brushes: {
    kick: ['f..f..f..f..', 'x.....f.....', 'f.....f....g', 'x..f..f..f..'],
    time: [
      { sweep: 'x..x..x..x..', brush: 'o.?x.go.?x.g', chick: '...o.....o..' },
      { sweep: 'x.....x.....', brush: 'o..x.go..x.g', chick: '...o.....o..' },
      { sweep: 'x..x..x..x..', brush: 'o..x..o..x.?', chick: '...o.....o..' },
      { brush: 'x.gx.gx.gx.g', chick: '...o.....o..' },
      { sweep: 'x..x..x..x..', ride: 'o..o.oo..o.o', brush: '...o.....o..' },
    ],
    between: [{}, {}, { rim: '.........o..' }, { tamb: '...g.....g..' }],
    back: [{}],
    kicks: [null, 'kbig', 'kdead'], shakers: ['shkS'], pieces: { ...BAND, sweep: 'sweepH', chick: 'chickH' },
  },
  bossanova: {
    kick: ['x.....x.x.....x.', 'x.....xxx.....xx', 'x.....x.x.....x.'],
    time: [
      { hat: 'o.g.o.g.o.g.o.g.' },
      { hat: 'ogogogogogogogog' },
      { shaker: 'o.g.o.g.o.g.o.g.' },
      { shaker: 'ogogogogogogogog' },
      { ride: 'o.g.o.g.o.g.o.g.' },
      { sweep: 'x...x...x...x...', hat: '....o.......o...' },
    ],
    between: [{}, {}, { congaHi: '....o.......o...', congaLo: '......oo......oo' }, { tamb: '....g.......g...' }, { shaker: 'g.g.g.g.g.g.g.g.' }],
    back: [
      { rim: 'x..x..x...x..x..' },
      { rim: '..x..x...x..x..x' },
      { rim: 'x..x...x..x..x..' },
      { clave: 'x..x..x...x..x..' },
      { rim: '...x..x...x..x..' },
    ],
    ...PLAYER, kicks: [null, 'kdead'], pieces: { ...BAND, sweep: 'sweepH' },
  },
  onedrop: {
    time: [
      { hat: 'x.o.x.ogx.o.x.og' },
      { hat: 'x.o.x.o.x.o.x.o.' },
      { hat: 'x.ogx.o.x.ogx.o.' },
      { hat: 'x.o.x.ogx.o.x...', ohat: '..............o.' },
      { hat: 'o.x.o.x.o.x.o.xg' },
      { ride: 'x.o.x.ogx.o.x.og' },
    ],
    between: [
      {}, {},
      { shaker: 'o.g.o.g.o.g.o.g.' },
      { congaHi: '..o...o...o...oo', congaLo: '.......o........' },
      { tamb: '....o.......o...' },
      { bell: '......o.......o.' },
      { tomHi: '..........o.....', tomLo: '..............o.' },
    ],
    back: [
      { rim: '....x.......x...' },
      { rim: '....x.......x...' },
      { snare: '....x.......x...' },
      { rim: '....x..o....x...' },
      { rim: '....x..o..o.x...' },
    ],
    ...PLAYER, snares: ['sntight', 'sndead', 'sntight'], kicks: ['kdead', 'kbig', null],
  },
  gospel: {
    kick: ['x....ox.....', 'x.....x.....', 'x....xx....x', 'x..o..x.....'],
    time: [
      { hat: 'xooxooxooxoo' },
      { ride: 'xooxooxooxoo' },
      { hat: 'x.ox.ox.ox.o' },
      { ride: 'x.ox.ox.ox.o', hat: '...o.....o..' },
      { hat: 'x..x..x..x..' },
    ],
    between: [{ tamb: '...x.....x..' }, { tamb: 'oggxggoggxgg' }, { clap: '...x.....x..' }, {}],
    back: [
      { snare: '...x.....x..' },
      { snare: '...x.....x.g' },
      { snare: '...x.gg..x..' },
      { rim: '...x.....x..' },
    ],
    ...PLAYER,
  },
  tabla: {
    time: [
      { tNa: 'x...o...o.....o.', tGe: 'x.o.........x...', tTe: '......o...o..g.g', tTin: '............x...' }, // keherwa
      { tNa: '..x...o...x...o.', tGe: 'x.......o.......', tTe: '....o.o.....o.gg', tTin: '........x.......' },
      { tNa: 'x..o..o.x..o..o.', tGe: 'x.....x.....x...', tTe: '.g..g..g.g..g..g' },                           // in threes, laggi
      { tNa: 'x.o.x.o.x.o.x.o.', tGe: 'x...x.......x...', tTin: '........x.......', tTe: '.......g.......g' },     // tintal, light
      { tNa: 'x.....x...x.....', tGe: 'x..x......x.....', tTe: '....o.......o.o.', tTin: '........o.......' },
      { tNa: 'xogoxogoxogoxogo', tGe: 'x.....o.....x...' },
    ],
    between: [{}, {}, {}, { tamb: '....g.......g...' }, { shaker: 'g...g...g...g...' }],
    back: [{}],
    shakers: ['shkS'], pieces: BAND,
  },
  punk: {
    kick: ['x...x...x...x...', 'x.......x.......', 'x..x....x..x....', 'x.x...x.x.x...x.'],
    time: [
      { hat: 'x.o.x.o.x.o.x.o.' },
      { ohat: 'x...x...x...x...' },
      { ride: 'x.o.x.o.x.o.x.o.' },
      { hat: 'x.x.x.x.x.x.x.x.' },
      { hat: 'x...x...x...x...' },
    ],
    between: [{}, {}, {}, { tamb: '..o...o...o...o.' }],
    back: [
      { snare: '..x...x...x...x.' },
      { snare: '....x.......x...' },
      { snare: '....x.......x.x.' },
      { snare: '....x..x....x...' },
    ],
    ...PLAYER, kicks: [null, 'kdead', 'kbig'],
  },
  cinematic: {
    kick: ['X.......x.......', 'X...............', 'X.....x.X.......', 'X..x..x.........', 'X.......x..x....', 'X...x...x...x...'],
    time: [
      { tomLo: 'x..x..x...x..x..' },
      { tomLo: 'x..x..x.x..x..x.' },
      { tomLo: 'x.ogx.ogx.ogx.og' },
      { tomLo: '........x..x..x.' },
      { tomLo: 'xoxoxoxoxoxoxoxo' },
      {},
    ],
    between: [
      { tomHi: '....o.......o.o.' },
      { tomHi: '..o..o......o.oo' },
      { tomHi: '............xoxo' },
      { rim: '....o.......o...' },
      {},
    ],
    back: [{}, {}, { snare: '............g.gx' }, { snare: 'x.ggx.ggx.ggx.gg' }, { clap: '........o.......' }],
    ...PLAYER, kicks: [null], pieces: BAND,
  },
};
BUILT.steppers = { ...BUILT.onedrop, time: [{ hat: 'x.o.x.ogx.o.x.og', ohat: '..............o.' }, ...BUILT.onedrop.time.slice(1)] };

// A style's bars that a genre has its own version of.
export const KIT_FOR = { 'MELODIC TECHNO techno': 'melodic', 'AURA minimal': 'hands' };

// The same bars are played on other drums from one genre to the next.
export const SOUNDS = {
  // A drummer off an old record, through a sampler.
  'LO-FI': { kicks: ['kdust', 'kdust2'], snares: ['sndust', 'sndust2', 'sndust'], hats: [DUST], hands: ['snapH', 'cwide'], shakers: ['shkS'], top: 0.36 },
  'TRIP-HOP': { kicks: ['kdust', 'kdust2', 'kbig'], snares: ['sndust', 'sndust2', 'sndeep'], hats: [DUST, DUST, DRUMMER], hands: ['cwide'], shakers: ['shkS'], top: 1.2 },
  VAPORWAVE: { top: 0.6, crack: 1.15 },
  SOUL: { top: 0.5 },
  JAZZ: { top: 0.7, thump: 0.5 },
  BLUES: { top: 0.42 },
  FUNK: { top: 0.65 },
  'BOSSA NOVA': { top: 0.55 },
  FOLK: { top: 0.6 },
  'NEW WAVE': { top: 1.4 },
  TRAP: { top: 1.5 },
  REGGAETON: { top: 1.3 },
  AFROBEATS: { top: 1.35 },
  JUNGLE: { top: 1.25, crack: 1.35 },
  'LIQUID DNB': { top: 1.3, crack: 1.2 },
  'UK GARAGE': { top: 1.35, crack: 1.2 },
  AMAPIANO: { top: 1.35 },
  EPIC: { top: 0.6 },
  CHIPTUNE: { top: 1.5 },
  PHONK: { top: 1.25 },
  HYPERPOP: { top: 1.4 },
  'CITY POP': { top: 0.6 },
  DREAM: { hats: [HATS[2], DRUMMER], snares: ['sn808', 'sndeep', 'sndust'], top: 1.3 },
  ELEC: { hats: HATS, kicks: ['k909h', 'ktight', 'klong', 'kwood'], snares: ['sn909', 'sn808', 'snbig', 'sntight'], hands: ['c909', 'c909d', 'cwide'] },
};
