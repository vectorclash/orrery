// ─── Genres ───────────────────────────────────────────────────────────────────
// Shared by the app (main.js) and the video studio, whose titles say how a song
// differs from its genre (video/youtube.js).

// A genre is a style: a FEEL and a KIT.
//   feel  -- what the genre's button sets: scale, tempo, the sliders, room, pump and sweep.
//            harmony = chord-tone lock (0 loose/roaming … 1 strict/consonant),
//            chord = beats per chord (low = fast harmonic motion, high = slow).
//            RANDOMIZE ALL varies it: a tempo within `bpm`, a scale from `scales`,
//            any root, the sliders nudged.
//   kit   -- what it plays: one drum style and one bass style (null = sometimes
//            none), one voice from each `cores` pool, then `extras` [min, max]
//            more from `extra`.
// `electronic` genres are weighted 2:1 in RANDOMIZE ALL (see weightedGenre):
// before kits, a random pick drew from all 25 instruments evenly, and with
// most of them acoustic, orchestral or folk, most rolls sounded old-fashioned.
// (It was 3:1 with nine electronic genres; 2:1 with seventeen kept the same
// share, about two thirds electronic, and with twenty-six of forty-five it's
// about three quarters.) The UI lists them all together, A to Z.
export const GENRES = [
  // ─── Electronic ─────────────────────────────────────────────────────────────
  { name:'DEEP HOUSE', electronic:true, scaleIdx:1, tempo:122, density:0.62, brightness:0.65, spaciousness:0.60, harmony:0.82, chord:8, room:'hall', pump:0.80,
    bpm:[118,125], scales:[1,0],
    kit:{ drums:['deep_house'], bass:['deep'], cores:[['stab','rhodes']], extra:['pad','juno','vox','texture','glass','solina'], extras:[1,2] } },
  { name:'NU-DISCO', electronic:true, scaleIdx:1, tempo:118, density:0.75, brightness:0.65, spaciousness:0.45, harmony:0.72, chord:4, room:'room', pump:0.45, sweep:0.55,
    bpm:[112,124], scales:[1,7,0],
    kit:{ drums:['disco'], bass:['disco','disco','synth'], cores:[['guitar'],['strings','synthbrass','rhodes']], extra:['clavinet','vox','stab','juno','solina','brass','glass'], extras:[1,2] } },
  { name:'AFRO HOUSE', electronic:true, scaleIdx:0, tempo:122, density:0.70, brightness:0.50, spaciousness:0.60, harmony:0.85, chord:8, room:'hall', pump:0.65,
    bpm:[118,124], scales:[0,1,2],
    kit:{ drums:['afro_house'], bass:['deep','deep','sub'], cores:[['kalimba','mallet']], extra:['vox','pad','flute','choir','stab','texture'], extras:[1,2] } },
  { name:'AMAPIANO', electronic:true, scaleIdx:1, tempo:113, density:0.62, brightness:0.50, spaciousness:0.55, harmony:0.75, chord:4, room:'room',
    bpm:[110,116], scales:[1,0,7],
    kit:{ drums:['amapiano'], bass:['log'], cores:[['rhodes']], extra:['pad','vox','flute','glass','mallet','strings'], extras:[1,2] } },
  { name:'TECHNO', electronic:true, scaleIdx:2, tempo:130, density:0.78, brightness:0.55, spaciousness:0.35, harmony:0.90, chord:8, room:'studio', pump:0.70,
    bpm:[126,134], scales:[2,0,1],
    kit:{ drums:['techno'], bass:['rumble','rumble','acid','deep'], cores:[['arpeggio','stab','sawpluck']], extra:['texture','monolead','glass','pad','drone'], extras:[1,2] } },
  { name:'MELODIC TECHNO', electronic:true, scaleIdx:0, tempo:124, density:0.72, brightness:0.50, spaciousness:0.75, harmony:0.90, chord:8, room:'hall', pump:0.75,
    bpm:[120,126], scales:[0,2,1],
    kit:{ drums:['techno'], bass:['rolling','deep','deep'], cores:[['arpeggio','sawpluck'],['pad','juno','solina']], extra:['monolead','glass','texture','vox','drone'], extras:[1,2] } },
  { name:'TRANCE', electronic:true, scaleIdx:0, tempo:138, density:0.80, brightness:0.70, spaciousness:0.72, harmony:0.90, chord:4, room:'hall', pump:0.75,
    bpm:[134,140], scales:[0,7],
    kit:{ drums:['trance'], bass:['rolling'], cores:[['supersaw'],['sawpluck','arpeggio']], extra:['glass','monolead','pad','vox','solina'], extras:[0,1] } },
  { name:'EDM', electronic:true, scaleIdx:0, tempo:126, density:0.85, brightness:0.80, spaciousness:0.55, harmony:0.90, chord:4, room:'hall', pump:0.80,
    bpm:[124,128], scales:[0,7,3],
    kit:{ drums:['big_room'], bass:['rolling','synth','deep'], cores:[['supersaw'],['sawpluck','vox','monolead']], extra:['glass','arpeggio','vox','solina'], extras:[0,1] } },
  { name:'UK GARAGE', electronic:true, scaleIdx:1, tempo:132, density:0.70, brightness:0.66, spaciousness:0.45, harmony:0.75, chord:4, room:'room', pump:0.25,
    bpm:[128,136], scales:[1,0],
    kit:{ drums:['garage'], bass:['deep','deep','synth'], cores:[['stab','vox']], extra:['rhodes','pad','glass','texture','organ'], extras:[1,2] } },
  { name:'LIQUID DNB', electronic:true, scaleIdx:1, tempo:174, density:0.65, brightness:0.70, spaciousness:0.72, harmony:0.85, chord:8, room:'hall', pump:0.25,
    bpm:[170,176], scales:[1,0,7],
    kit:{ drums:['dnb','dnb','jungle'], bass:['reese','reese','deep'], cores:[['pad','juno','solina'],['rhodes','pluck','arpeggio']], extra:['vox','strings','glass','bell','texture'], extras:[1,2] } },
  { name:'SYNTHWAVE', electronic:true, scaleIdx:0, tempo:104, density:0.70, brightness:0.68, spaciousness:0.65, harmony:0.85, chord:4, room:'hall', pump:0.30,
    bpm:[88,118], scales:[0,2,1],
    kit:{ drums:['synthwave','outrun'], bass:['synth','rolling'], cores:[['juno','solina','synthbrass'],['monolead','arpeggio']], extra:['arpeggio','glass','supersaw','synthbrass'], extras:[0,1] } },
  { name:'FUTURE BASS', electronic:true, scaleIdx:7, tempo:75, density:0.75, brightness:0.75, spaciousness:0.70, harmony:0.90, chord:4, room:'hall', pump:0.70,
    bpm:[70,80], scales:[7,0,4],
    kit:{ drums:['halftime','trap'], bass:['deep'], cores:[['supersaw'],['vox','sawpluck']], extra:['glass','solina','vox','bell'], extras:[0,1] } },
  { name:'TRAP', electronic:true, scaleIdx:0, tempo:70, density:0.70, brightness:0.50, spaciousness:0.55, harmony:0.85, chord:8, room:'room',
    bpm:[64,76], scales:[0,2,3],
    kit:{ drums:['drill'], bass:['808'], cores:[['bell','glass','pluck','flute']], extra:['pad','choir','vox','strings','monolead','texture'], extras:[1,2] } },
  { name:'REGGAETON', electronic:true, scaleIdx:0, tempo:94, density:0.72, brightness:0.60, spaciousness:0.42, harmony:0.85, chord:4, room:'room',
    bpm:[88,100], scales:[0,1,2],
    kit:{ drums:['dembow'], bass:['808','deep'], cores:[['pluck','sawpluck','guitar']], extra:['vox','pad','juno','glass','monolead'], extras:[1,2] } },
  { name:'AFROBEATS', electronic:true, scaleIdx:1, tempo:104, density:0.66, brightness:0.60, spaciousness:0.45, harmony:0.80, chord:4, room:'room',
    bpm:[98,110], scales:[1,7,4],
    kit:{ drums:['afrobeats','afrobeats','afro'], bass:['plucked','deep','synth'], cores:[['guitar','kalimba','mallet']], extra:['pad','vox','rhodes','flute','glass','pluck'], extras:[1,2] } },
  { name:'LO-FI', electronic:true, scaleIdx:1, tempo:80, density:0.45, brightness:0.30, spaciousness:0.45, harmony:0.70, chord:4, room:'room', pump:0.10,
    bpm:[70,88], scales:[1,6,5],
    kit:{ drums:['boombap'], bass:['deep','plucked'], cores:[['rhodes']], extra:['pad','texture','vibraphone','juno','glass','mallet'], extras:[1,2] } },
  { name:'ELEC', electronic:true, scaleIdx:3, tempo:128, density:0.82, brightness:0.72, spaciousness:0.28, harmony:0.85, chord:4, room:'studio',
    bpm:[118,134], scales:[3,0,2],
    kit:{ drums:['four_four','breakbeat','house','minimal'], bass:['synth','sub'], cores:[['arpeggio','supersaw','juno']], extra:['pad','glass','monolead','texture','sawpluck'], extras:[1,2] } },
  // ─── Classic ────────────────────────────────────────────────────────────────
  { name:'AMBIENT', scaleIdx:5, tempo:65,  density:0.25, brightness:0.25, spaciousness:0.88, harmony:0.72, chord:8, room:'cathedral',
    bpm:[56,72], scales:[5,4,0],
    kit:{ drums:[null,null,null,'minimal'], bass:['sub',null,null], cores:[['pad','drone','texture']], extra:['glass','bell','choir','strings','harp','solina'], extras:[1,3] } },
  { name:'DARK',    scaleIdx:2, tempo:72,  density:0.45, brightness:0.12, spaciousness:0.65, harmony:0.75, chord:8, room:'hall',
    bpm:[60,80], scales:[2,0],
    kit:{ drums:['ghost','cinematic','minimal',null], bass:['rumble','sub'], cores:[['drone','choir','strings']], extra:['texture','organ','bell','brass','glass'], extras:[1,2] } },
  { name:'JAZZ',    scaleIdx:1, tempo:112, density:0.75, brightness:0.50, spaciousness:0.40, harmony:0.50, chord:4, room:'room',
    bpm:[96,128], scales:[1,6],
    kit:{ drums:['swing','brushes'], bass:['walking'], cores:[['rhodes','vibraphone','organ']], extra:['brass','melody','clavinet','flute'], extras:[1,2] } },
  { name:'ORCH',    scaleIdx:0, tempo:82,  density:0.60, brightness:0.38, spaciousness:0.78, harmony:0.85, chord:4, room:'hall',
    bpm:[70,96], scales:[0,1,5],
    kit:{ drums:['cinematic',null], bass:['plucked','sub'], cores:[['strings']], extra:['brass','choir','harp','flute','bell','mallet'], extras:[1,3] } },
  { name:'ZEN',     scaleIdx:4, tempo:56,  density:0.18, brightness:0.40, spaciousness:0.94, harmony:0.80, chord:8, room:'cathedral',
    bpm:[50,66], scales:[4,5],
    kit:{ drums:[null], bass:[null,'sub'], cores:[['kalimba','glass','flute']], extra:['drone','bell','texture','harp'], extras:[1,2] } },
  { name:'BLUES',   scaleIdx:3, tempo:88,  density:0.55, brightness:0.42, spaciousness:0.45, harmony:0.45, chord:4, room:'room',
    bpm:[76,100], scales:[3,6],
    kit:{ drums:['shuffle','swing'], bass:['walking','plucked'], cores:[['leadgtr','leadgtr','leadgtr','melody'],['organ','organ','rhodes','piano']], extra:['brass','clavinet','piano'], extras:[0,1] } },
  { name:'FOLK',    scaleIdx:6, tempo:96,  density:0.48, brightness:0.55, spaciousness:0.58, harmony:0.85, chord:4, room:'room',
    bpm:[84,110], scales:[6,4,0],
    kit:{ drums:['brushes','four_four',null], bass:['plucked'], cores:[['pluck','harp']], extra:['flute','strings','kalimba','mallet','melody'], extras:[1,2] } },
  { name:'DREAM',   scaleIdx:5, tempo:72,  density:0.32, brightness:0.72, spaciousness:0.82, harmony:0.72, chord:8, room:'hall',
    bpm:[64,84], scales:[5,7,4],
    kit:{ drums:['halftime','minimal','ghost',null], bass:['sub'], cores:[['pad','juno','solina']], extra:['glass','texture','bell','supersaw','vox'], extras:[1,2] } },
  { name:'FUNK',    scaleIdx:3, tempo:110, density:0.82, brightness:0.68, spaciousness:0.20, harmony:0.55, chord:4, room:'studio',
    bpm:[98,118], scales:[3,1,6],
    kit:{ drums:['funk','boombap'], bass:['plucked','synth'], cores:[['clavinet','rhodes']], extra:['brass','organ','synthbrass','monolead'], extras:[1,2] } },
  { name:'EPIC',    scaleIdx:0, tempo:84,  density:0.62, brightness:0.42, spaciousness:0.74, harmony:0.90, chord:4, room:'hall',
    bpm:[76,92], scales:[0,7],
    kit:{ drums:['cinematic','halftime'], bass:['sub','rumble'], cores:[['strings','choir']], extra:['brass','supersaw','bell','choir'], extras:[1,2] } },
  // ─── Added together, 2026-11 ────────────────────────────────────────────────
  { name:'HOUSE', electronic:true, scaleIdx:0, tempo:124, density:0.75, brightness:0.60, spaciousness:0.45, harmony:0.85, chord:4, room:'room', pump:0.72,
    bpm:[120,128], scales:[0,1,7],
    kit:{ drums:['house'], bass:['deep','deep','synth'], cores:[['piano','piano','organ','stab']], extra:['vox','strings','pad','stab','solina','brass'], extras:[1,2] } },
  { name:'TRIP-HOP', electronic:true, scaleIdx:0, tempo:84, density:0.50, brightness:0.30, spaciousness:0.60, harmony:0.80, chord:8, room:'hall',
    bpm:[72,94], scales:[0,1,2],
    kit:{ drums:['boombap','breakbeat','halftime'], bass:['deep','deep','plucked'], cores:[['rhodes','strings','pad','pluck']], extra:['vox','texture','vibraphone','flute','glass','organ','piano'], extras:[1,3] } },
  { name:'JUNGLE', electronic:true, scaleIdx:0, tempo:165, density:0.75, brightness:0.62, spaciousness:0.55, harmony:0.85, chord:8, room:'hall',
    bpm:[158,170], scales:[0,2,1],
    kit:{ drums:['jungle','jungle','breakbeat'], bass:['reese','reese','deep'], cores:[['pad','strings','solina','choir']], extra:['vox','stab','glass','bell','arpeggio','texture','piano'], extras:[1,2] } },
  { name:'DUBSTEP', electronic:true, scaleIdx:0, tempo:140, density:0.70, brightness:0.50, spaciousness:0.50, harmony:0.90, chord:8, room:'hall',
    bpm:[136,144], scales:[0,2],
    kit:{ drums:['dubstep'], bass:['wobble'], cores:[['pad','strings','choir','texture']], extra:['monolead','vox','bell','glass','sawpluck','stab','piano'], extras:[1,2] } },
  { name:'PHONK', electronic:true, scaleIdx:2, tempo:124, density:0.75, brightness:0.58, spaciousness:0.35, harmony:0.90, chord:8, room:'studio', pump:0.80,
    bpm:[112,134], scales:[2,0,3],
    kit:{ drums:['phonk'], bass:['808'], cores:[['cowbell']], extra:['choir','pad','vox','bell','texture','organ'], extras:[1,2] } },
  { name:'HARDSTYLE', electronic:true, scaleIdx:0, tempo:150, density:0.85, brightness:0.75, spaciousness:0.50, harmony:0.90, chord:4, room:'hall', pump:0.60,
    bpm:[146,154], scales:[0,2,7],
    kit:{ drums:['hardstyle'], bass:['rolling',null], cores:[['supersaw'],['sawpluck','monolead','arpeggio']], extra:['vox','choir','glass','strings'], extras:[0,1] } },
  { name:'BOSSA NOVA', scaleIdx:7, tempo:72, density:0.50, brightness:0.45, spaciousness:0.45, harmony:0.55, chord:4, room:'room',
    bpm:[64,82], scales:[7,1,5],
    kit:{ drums:['bossanova'], bass:['plucked','walking'], cores:[['pluck'],['flute','vibraphone','rhodes','piano']], extra:['strings','mallet','melody','brass','piano'], extras:[0,2] } },
  { name:'REGGAE', scaleIdx:7, tempo:76, density:0.60, brightness:0.45, spaciousness:0.50, harmony:0.85, chord:4, room:'room',
    bpm:[66,86], scales:[7,0,6,1],
    kit:{ drums:['onedrop','onedrop','steppers'], bass:['plucked','plucked','deep','sub'], cores:[['guitar'],['organ','piano','rhodes']], extra:['brass','melody','stab','clavinet','flute','vox'], extras:[1,2] } },
  { name:'RAGA', scaleIdx:5, tempo:84, density:0.50, brightness:0.50, spaciousness:0.65, harmony:0.80, chord:8, room:'hall',
    bpm:[66,108], scales:[5,2,6,1],
    kit:{ drums:['tabla','tabla','tabla',null], bass:[null], cores:[['sitar'],['drone']], extra:['flute','harp','strings','kalimba','bell'], extras:[0,2] } },
  { name:'SOUL', scaleIdx:7, tempo:108, density:0.65, brightness:0.50, spaciousness:0.40, harmony:0.70, chord:4, room:'room',
    bpm:[92,124], scales:[7,6,1],
    kit:{ drums:['motown','motown','boombap'], bass:['plucked'], cores:[['guitar','piano'],['organ','rhodes','strings','piano']], extra:['brass','strings','vibraphone','clavinet','melody','vox'], extras:[1,2] } },
  { name:'CITY POP', scaleIdx:7, tempo:112, density:0.75, brightness:0.70, spaciousness:0.45, harmony:0.60, chord:4, room:'studio',
    bpm:[100,124], scales:[7,1,5],
    kit:{ drums:['disco','funk','synthwave'], bass:['slap','slap','plucked','synth'], cores:[['epiano'],['guitar','synthbrass','strings','juno']], extra:['brass','vibraphone','monolead','glass','solina','clavinet','vox'], extras:[1,2] } },
  { name:'GOSPEL', scaleIdx:7, tempo:76, density:0.65, brightness:0.50, spaciousness:0.60, harmony:0.70, chord:4, room:'hall',
    bpm:[60,92], scales:[7,6,1],
    kit:{ drums:['gospel','gospel','shuffle','motown'], bass:['plucked','walking'], cores:[['piano'],['choir','organ']], extra:['organ','choir','brass','strings','vox','vibraphone'], extras:[1,2] } },
  { name:'NEW WAVE', scaleIdx:0, tempo:128, density:0.72, brightness:0.60, spaciousness:0.55, harmony:0.85, chord:4, room:'hall',
    bpm:[112,150], scales:[0,7,1,6],
    kit:{ drums:['newwave','newwave','synthwave'], bass:['plucked','synth','synth'], cores:[['juno','solina','synthbrass','organ'],['pluck','pluck','guitar','arpeggio']], extra:['monolead','sawpluck','glass','vox','strings','epiano','bell'], extras:[1,2] } },
  // Game music as pop: the sound chip's lead, chords and triangle bass over its noise
  // drums, with a modern record's low end, width and room; bright keys, quick tempos.
  { name:'CHIPTUNE', electronic:true, scaleIdx:7, tempo:140, density:0.80, brightness:0.75, spaciousness:0.45, harmony:0.88, chord:4, room:'room', pump:0.25,
    bpm:[120,170], scales:[7,0,6,5],
    kit:{ drums:['chip','chip','chip','newwave'], bass:['chip','chip','fm','synth'], cores:[['chip','chip','fmlead'],['chiparp','chiparp','arpeggio']], extra:['supersaw','sawpluck','glass','bell','juno','vox','chiparp','rockgtr','leadgtr'], extras:[0,2] } },
  // Guitars through amps: power chords double-tracked, a lead that bends and sings.
  { name:'ROCK', scaleIdx:7, tempo:124, density:0.75, brightness:0.60, spaciousness:0.45, harmony:0.85, chord:4, room:'room',
    bpm:[96,150], scales:[7,6,0,1],
    kit:{ drums:['four_four','four_four','motown'], bass:['plucked'], cores:[['rockgtr'],['leadgtr','leadgtr','organ','melody']], extra:['organ','piano','leadgtr','strings','synthbrass','brass'], extras:[0,2] } },
  // The skate beat flat out, eighth-note power chords, a tune for a crowd.
  { name:'POP-PUNK', scaleIdx:7, tempo:172, density:0.85, brightness:0.70, spaciousness:0.35, harmony:0.88, chord:4, room:'room',
    bpm:[150,200], scales:[7,0,6],
    kit:{ drums:['punk','punk','four_four'], bass:['plucked'], cores:[['rockgtr'],['leadgtr','leadgtr','melody']], extra:['piano','strings','chip','synthbrass','glass'], extras:[0,1] } },
  // Everything bright and too much: supersaws, chip sounds, a pitched-up vocal, a
  // clipped 808, the trap kit at double speed.
  { name:'HYPERPOP', electronic:true, scaleIdx:7, tempo:150, density:0.85, brightness:0.90, spaciousness:0.50, harmony:0.85, chord:4, room:'hall', pump:0.85,
    bpm:[130,170], scales:[7,5,0],
    kit:{ drums:['trap','drill','big_room','chip'], bass:['808','808','fm'], cores:[['supersaw','chip'],['vox','vox','sawpluck']], extra:['chiparp','glass','bell','rockgtr','piano','fmlead'], extras:[1,2] } },
  // City pop slowed down off a worn tape (see tapeFor): the FM piano and pads, a
  // slap or FM bass, the drum machines of the eighties at half the pace.
  { name:'VAPORWAVE', electronic:true, scaleIdx:7, tempo:78, density:0.55, brightness:0.48, spaciousness:0.75, harmony:0.60, chord:8, room:'hall',
    bpm:[62,92], scales:[7,5,1],
    kit:{ drums:['synthwave','newwave','boombap','disco'], bass:['slap','fm','synth','deep'], cores:[['epiano','epiano','rhodes'],['juno','solina','pad']], extra:['vox','fmlead','synthbrass','glass','vibraphone','strings'], extras:[1,2] } },
  // Nine home notes, the solfeggio tones (see audio/tones.js), with a binaural beat under
  // them, from a bowl ringing in an empty hall to a deep house record that begins and ends
  // as one. No one feel or kit covers that, so it's four moods, each with its own: still,
  // flowing (hand drums, a kalimba), downtempo (a slow, soft groove: lo-fi and trip-hop's
  // drums under the bowl) and rising. Flowing is what it's written down as. Most songs are
  // still or flowing; one in five rises into deep house, and one in five is in between.
  // Guests (see crossKit in main.js) come from the quiet genres, and in the two with a
  // beat mostly from their neighbours: lo-fi and trip-hop, or the deep and afro house side.
  { name:'AURA', scaleIdx:4, tempo:84, density:0.33, brightness:0.42, spaciousness:0.85, harmony:0.82, chord:8, room:'cathedral',
    bpm:[72,94], scales:[4,5,1,0], guests:['AMBIENT','ZEN','DREAM','RAGA','FOLK','ORCH'],
    kit:{ drums:['minimal'], bass:['sub'], cores:[['kalimba','harp','kalimba'],['pad','drone','choir','juno']], extra:['bowl','bowl','flute','glass','bell','strings','sitar','mallet'], extras:[1,3] },
    moods:[
      { weight:3, tempo:58, density:0.2, brightness:0.34, spaciousness:0.92, scaleIdx:5, bpm:[50,66], scales:[4,5,4,1],
        kit:{ drums:[null], bass:[null,null,'sub'], cores:[['bowl'],['drone','pad','choir','solina']], extra:['flute','harp','glass','bell','strings','texture'], extras:[1,3] } },
      { weight:3 },
      { weight:2, tempo:94, density:0.44, brightness:0.38, spaciousness:0.76, scaleIdx:1, pump:0.12, room:'hall', bpm:[88,100], scales:[1,4,0,5],
        guests:['LO-FI','TRIP-HOP','LO-FI','TRIP-HOP','ZEN','DREAM'],
        kit:{ drums:['boombap','halftime','brushes'], bass:['deep','sub'], cores:[['rhodes','kalimba','harp'],['pad','juno','drone','choir'],['bowl']], extra:['flute','vibraphone','glass','mallet','texture','strings','sitar'], extras:[1,2] } },
      { weight:2, tempo:118, density:0.58, brightness:0.55, spaciousness:0.68, scaleIdx:1, pump:0.7, room:'hall', bpm:[114,122], scales:[1,0,1,5],
        guests:['DEEP HOUSE','AFRO HOUSE','MELODIC TECHNO','AMAPIANO','AMBIENT','DREAM'],
        kit:{ drums:['deep_house'], bass:['deep'], cores:[['rhodes','rhodes','stab'],['pad','juno','solina','choir'],['bowl']], extra:['kalimba','flute','vox','glass','mallet','texture'], extras:[1,2] } },
    ] },
];

// A genre that comes in moods, as one of them: the genre with that mood's feel and kit in
// place of its own. Drawn, or, to go with a feel already set (a tempo), the one nearest
// it, or with a kit (its drum style, or null), the one that has those drums.
export function moodOf(g, { tempo, drums } = {}) {
  if (!g?.moods) return g;
  const all = g.moods.map(m => ({ ...g, ...m, moods: null }));
  const by = drums === undefined ? all : all.filter(m => m.kit.drums.includes(drums));
  const pool = by.length ? by : all;
  if (tempo !== undefined) {
    const off = ({ bpm: [lo, hi] }) => Math.max(0, lo - tempo, tempo - hi);
    return pool.reduce((a, m) => (off(m) < off(a) ? m : a));
  }
  let r = Math.random() * pool.reduce((s, m) => s + m.weight, 0);
  return pool.find(m => (r -= m.weight) <= 0) ?? pool[0];
}

// The genre a kit is from, for a song that doesn't say (a link from before languages, or
// a kit set by hand): the one that uses these drums, and this bass if more than one does.
export function genreOfKit({ bassStyle, drumStyle }) {
  const by = GENRES.filter(g => drumStyle && g.kit.drums.includes(drumStyle));
  return by.find(g => g.kit.bass.includes(bassStyle)) ?? by[0] ?? null;
}
