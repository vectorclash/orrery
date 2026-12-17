# Orrery

A self-contained, browser-based generative music system. Built entirely with the Web Audio API and Three.js — no server, no runtime dependencies beyond a CDN script tag.

The name: an orrery is a clockwork model of the heavens. This one is driven by the music — the harmony it composes sets the halo, sphere and chord constellation in motion.

Live at [orrery.vectorclash.com](https://orrery.vectorclash.com/). The old address, vectorclash.com/orrery/, sends visitors on with their library (`src/move.js`).

Run `npm install && npm run dev` and open `http://localhost:8000/` (ES modules need to be served over HTTP, not opened via `file://`).

---

## Modes

### Infinite Mode

Orrery has one player, and three places to be. The dock along the bottom of the screen is **LISTEN**, **LIBRARY**, **EDIT** and the kaleidoscope. Going to one never changes the music: **LISTEN** is the player whole, over the scene; **LIBRARY** and **EDIT** each show it small, as a bar on the dock (what plays, where it comes from and how far through, with PREV, PLAY and NEXT; pressing what plays goes back to LISTEN). They crossfade, each rising as it comes in and sinking as it goes. What changes the music is where it comes from, shown under the title: **SONGS** or **LOOPS** (new ones, endlessly, like a radio's stations), the library's list (FROM LIBRARY · LOOPS · 2 OF 5), **EDIT** (FROM EDIT · YOUR OWN), or a link someone sent (FROM A LINK). Click **PLAY** (or press Space, anywhere) to start. The button toggles to **PAUSE**, which holds the music where it is — the same song, the same bar — until PLAY carries on (it suspends the audio context, so every note already scheduled simply waits). If the browser stops the sound itself (a phone call, another app taking the output), playback pauses the same way. In LISTEN, over the title, **SONGS** and **LOOPS** are the two streams: pressing one plays it, from wherever the music came from, and it's lit while it plays (before anything plays, the lit one is what PLAY plays; it's remembered between visits). Over PLAY is what's playing, and between it and PLAY the tools: **GENRES**, **REPEAT**, **KEEP** and **MORE**, which act on whatever plays, a stream's, the library's or Edit's. **REPEAT** is off, **REPEAT 1** (this one again: a loop goes round for good, a song starts again at its end; it lasts the visit, and pressing SONGS or LOOPS lets it go) or, with a library list, **REPEAT ALL** (the list from the top when it ends); the library has REPEAT too. GENRES chooses for SONGS and LOOPS only, and says so while a list or your own plays. While an export renders, the line under the title says how far it has got, wherever you are. MORE holds **MORE LIKE THIS** (for a song), **SHARE**, **EXPORT** and **OPEN IN EDIT**, which goes to EDIT.

- **LOOPS** — one loop after another. Each takes a genre (as SONGS does, from the genres GENRES has on), varies its feel, rolls its kit and draws a length (8 to 20 seconds), and is a loop exactly as EDIT makes them (see [EDIT](#edit)): whole bars, the same notes every time round, at the tempo that fits them into its length. Each goes round for half a minute or so (at least twice), then the next takes over at the end of a pass, whole: its key, feel and instruments from its first beat. Over the controls: the genre, the key, the tempo it's fitted to and the room, which time round it is and how far through; MORE has who is playing. **NEXT** moves on to the next loop at the next bar line, and counts down to the automatic one; **PREV** goes back to the loop before, at the next bar line (a loop goes round anyway, so there's no top to go back to). The tools act on the loop being heard, which lags what's scheduled by the output's latency. A loop plays as its own link opens it, so what KEEP keeps, SHARE copies and EXPORT saves (one pass, which plays straight into its own start) is note for note what you heard. In EDIT the controls show it as its link would set them; change any and it carries on unchanged, now Edit's, going round for good.
- **SONGS** — one composed song after another, like a playlist. Each takes a genre (weighted as RANDOMIZE ALL weights them, not one of the last four, and if it can help it not the last song's mode, a chord loop from the last eight songs or a hook that would pass for one from the last twenty-four), varies its feel and rolls its kit, then composes a song from it: an intro, sections that build and fall back — verses and choruses, or builds, drops and breakdowns — and an outro ending on the tonic (see [Songs](#songs-srcaudiosongjs)). When the last chord has rung out, the next song starts. **GENRES** opens a list of every genre, each to turn on or off, so the playlist draws only from the ones you want (kept in this browser; from the next song); about a third of songs have a guest instrument or two from another genre. Over the controls: the genre (a variation says so), the key, tempo and room, and the section and the time through the song; MORE has who is playing in it, the drums with their level when it isn't the full kit (PULSE, LIGHT). **NEXT** skips to the next song straight away, with a quick fade (paused, it plays the next song). **PREV** works as on any player: back to the top of this song, or if it has only just started (three seconds), to the one before. They walk a history that outlasts a reload, and past its end NEXT draws a new song. There's no STOP: it would only be a pause that throws the song away, which NEXT already does. **KEEP** (its heart fills) puts the song in your **LIBRARY** (see below). Songs and loops are share links, so they play note for note whatever gets written later. MORE also holds **MORE LIKE THIS**, which plays the same hook over the same chords in the same key and tempo, with new instruments and an arrangement of its own, and goes in the history straight after the song it came from. It works on any song, an old ORIGINAL one from the library included: see [Variations](#composers-srcaudiolanguagejs-srcaudiohookjs). **EXPORT** saves the whole song as a WAV — all of it, from its first bar, wherever playback has got to. In EDIT the controls show the song: its genre, its own feel, its instruments and its seed, with FORM set to SONG. Looking changes nothing (the stream goes on, and EDIT follows it to the next). Change anything and the song carries on from where it has got to, now Edit's, so it can be changed as it plays, and it stops at its end as Edit's songs do; paused, it stays paused. Pressing SONGS or LOOPS stops whatever Edit is playing.

### Library

**LIBRARY** in the dock is a page over the scene; whatever is playing goes on under it, in the player bar at its foot. **SONGS** and **LOOPS** are what you've kept, each with how many; **HEARD** is what LOOPS and SONGS have played lately and what you've made in EDIT (YOURS), songs and loops together, newest first; open, it shows a new one as it starts playing, and one played again stays where it is until you come back. Each list is grouped TODAY, THIS WEEK and EARLIER, and the search above them matches every word typed against a name, genre, key, tempo or kind. A row's button plays it (Edit's music stops first, going into HEARD), and the library stays open; the row of what plays is lit and says PLAYING or PAUSED beside its length, whichever list it's in, and keeps the link it was kept with while it plays, so an older one is still known as itself; on the row playing from the list it pauses, as in any player, and on one playing from a station it takes the list on without a break. It brings its list with it, as a player's playlist does: the tab as shown, search and all, of its kind. NEXT and PREV step through that list, when one ends the next in it follows (a loop after its rounds), and the line under the title says where you are (FROM LIBRARY · LOOPS · 2 OF 5). At the end of the list the music stops, as an album does, saying END OF THE LIST, and PLAY starts it again from the top; with REPEAT ALL it goes round by itself. Pressing SONGS or LOOPS, MORE LIKE THIS or changing anything in EDIT lets the list go. The rest of the row opens a sheet: a kept one can be given a **NAME**, which it then shows everywhere, over the transport too; **PLAY**; **OPEN IN EDIT**, as LISTEN's: it plays in its list (unless it already is) and EDIT shows it, held, yours once you change something; **COPY LINK**; and **REMOVE**, which asks once more, or **KEEP** for one only heard.

**Signing in** (the button by LIBRARY) keeps the library on every device: an email, then the code it's sent (a code, not a link, so it works in whichever browser Orrery is open in; no password). Anyone can sign in, but nothing of theirs is stored until the owner lets them in: until then they're WAITING, can say who they are, and what they keep stays in their browser, coming with them once they're in. The first person ever to sign in is the owner, who sees who's asking, and LET IN, NO and TAKE OUT. Kept songs and loops sync, with their names and removals (a removal is remembered, so another device can't bring it back; the later change wins); what each device heard stays its own. It syncs on signing in, whenever the tab comes back into view, and a moment after anything's kept, renamed or removed. The database is a Supabase project (`supabase/`, `src/sync.js`, `src/cloud-config.js`); supabase-js loads from jsDelivr only for someone signing in.

### EDIT

EDIT shows the settings of whatever plays, and while it's open what plays stays put, as with REPEAT 1: a loop goes round, a song starts again from its top when it ends (a stream's, the list's or your own), and NEXT and PREV are off, so nothing moves on under the settings you're looking at. A next loop the stream had already queued is called off. Looking changes nothing else: the source stays, and back in LISTEN or LIBRARY the stream or list carries on from it. Changing anything (a slider, a genre, an instrument, FORM, NEW, RANDOMIZE ALL; not opening or closing a section) makes the music your own, before the change is made, so the change is heard on it: it goes on playing, FROM EDIT · YOUR OWN, and the list or stream it came from is let go of. Edit's music is played from the one transport. In LISTEN, **NEXT** makes another from your settings (a new seed, as NEW does), and **PREV** goes back to the top of a song, or just after it starts, to the one NEXT moved on from (a loop goes round anyway, so PREV is the one before, or this one from the top). **KEEP**, **SHARE** and **EXPORT** are on EDIT's page, under NEW and RANDOMIZE ALL, as well as in LISTEN's tools and MORE: the same, for whatever plays. With nothing playing, EDIT's settings are yours and PLAY plays them: a link waiting or the list's last one, as yours; otherwise what you last made; the first time, a roll of RANDOMIZE ALL.

What you make is never lost to another source: each of your own goes in HEARD (marked YOURS) as it plays, and again as you leave it for SONGS, LOOPS or the library if you changed it since. While EDIT shows something else playing, **BACK TO YOUR OWN** brings the last one back, playing if the music was.

A share link opens in LISTEN, ready to play (FROM A LINK), its title and length over PLAY: a list of one: a loop goes round until you pause it, a song stops at its end, with KEEP, SHARE and OPEN IN EDIT there from the start. A link to a loop from before loops repeated, which the player can't play, opens in EDIT instead.

Full control over every parameter. EDIT is a page like the library: its heading, then **NEW SONG** (or **NEW LOOP**) and **RANDOMIZE ALL**, which stay put, then four collapsible sections — **GENRE**, **FEEL**, **INSTRUMENTS** and **SONG** — which open one at a time and scroll. Each closed section shows a one-line summary, and its RANDOM works without opening it. The player bar is at the page's foot. **HIDE**, beside the heading, folds the settings away and lifts the page's shade, for watching the visuals with the music still in reach in the bar; **SHOW** brings them back. Space plays and pauses, unless a control reached with Tab has the focus (Space presses it, as usual).

**Genres** are styles: each sets a feel (scale, tempo, density, brightness, spaciousness, room, the two harmony controls, the pump and the sweep) *and* rolls a kit of instruments that belong to it — a drum style, a bass style, a voice from each of the genre's core pools and a few extras. There are 46, in one list from A to Z: the electronic ones (DEEP HOUSE, NU-DISCO, AFRO HOUSE, AMAPIANO, TECHNO, MELODIC TECHNO, TRANCE, EDM, UK GARAGE, LIQUID DNB, SYNTHWAVE, FUTURE BASS, TRAP, REGGAETON, AFROBEATS, LO-FI, ELEC, HOUSE, TRIP-HOP, JUNGLE, DUBSTEP, PHONK, HARDSTYLE, CHIPTUNE, HYPERPOP, VAPORWAVE) and the rest (AMBIENT, DARK, JAZZ, ORCH, ZEN, BLUES, FOLK, DREAM, FUNK, EPIC, BOSSA NOVA, REGGAE, RAGA, SOUL, CITY POP, GOSPEL, NEW WAVE, ROCK, POP-PUNK, AURA). Clicking a genre again rolls a new kit from it. While a genre is selected, the FEEL and INSTRUMENTS randoms stay inside it; moving a control by hand deselects it.

**Instruments** are chips, like the genres, grouped for finding things: BASS; the drums as ELECTRONIC DRUMS and CLASSIC DRUMS (one drum style plays at a time, across both); and the instruments by the part they play in an arrangement — PADS & CHORDS, LEADS, RHYTHM and AIR, the roles a song's sections bring them in by. The grouping is display only: share links and what plays are unaffected.

**RANDOMIZE ALL** picks a genre — electronic ones twice as likely as the rest, about three rolls in four — then varies its feel (any root, a tempo and scale from the genre's range, the sliders nudged) and rolls its kit. Nearly half the rolls give the kit guests: one or two of its extras swapped for voices from other genres, now and then its bass too, the drums and the genre's main voice staying (`crossKit` in `main.js`). About one roll in five is a wildcard: any feel and any 2–5 instruments, for the combinations no genre makes. In SONG form it also gives the song a new length, drawn as Infinite mode's songs draw theirs; NEW SONG keeps the length. Entering Manual mode with no instruments selected automatically randomises.

The **SONG** section holds **FORM**, **COMPOSER** and **LENGTH**. **FORM** is **LOOP** or **SONG**. A **LOOP** is whole bars of 4/4 that play the same every time round, note for note, and last exactly **LENGTH** seconds (5 s to 5 minutes, by the second), for a clip under an animation or an ad. Whole bars rarely fill whole seconds at the tempo asked for, so a loop plays at the tempo nearest it that does, shown under LENGTH (`3 BARS AT 144 BPM`: 10 s at 140 gives 6 bars at 144), preferring bars that play its chords through whole. Like a song, a loop is a seed and a length: it stays the same until **NEW LOOP**, RANDOMIZE ALL or another LENGTH, so PLAY plays what EXPORT saves and what SHARE and **KEEP** carry; a live change takes effect from the next bar, from the loop's top. Links to loops made before they repeated (they had no seed) open as a new loop. Or **SONG**: a song composed from it, the same way Infinite mode's songs are, with the instruments coming in and out section by section and the feel following each section's energy around the FEEL settings. For a song, **LENGTH** is exactly how long it is (30 s to 6 minutes, by the second, so a length a song drew for itself in Infinite mode or RANDOMIZE ALL can be set exactly), as is its export: a 60 s song is a 60.000 s WAV. Only a very short song at a very slow tempo can't fit (say 30 s at 60 BPM); then the length beside the slider is the shortest it can be. A song is its seed and its length: it stays the same until **NEW SONG**, RANDOMIZE ALL or a new LENGTH, so PLAY plays what EXPORT saves, and SHARE carries it. Each form keeps its own LENGTH. PLAY pauses and carries on as for any music; changing FORM or LENGTH or pressing NEW SONG or RANDOMIZE ALL while paused goes back to the top, so the next PLAY starts a loop afresh and a song from its intro. A song stops itself when it ends (with REPEAT 1, it starts again). Moving a control while it plays changes the song (the FEEL sliders set its own feel, which the sections then vary; new instruments are given the same song's parts), except RANDOMIZE ALL, which makes another song and plays it from the top.

**COMPOSER** chooses who writes the notes: **LATEST** writes chords in the genre's language and gives every song a hook; **ORIGINAL** is the first composer, which every link made before LATEST plays. With the same settings and seed, switching replays the song from the top in the other, to compare them. See [Composers](#composers-srcaudiolanguagejs-srcaudiohookjs).

**MORE LIKE THIS** and **KEEP** are here too, in SONG form, for the song the controls describe (a link you've opened, say). After MORE LIKE THIS the song is a variation, and the genre buttons change what they do: a genre keeps the hook and its chords, and with them the mode and chord length they were written for, and changes everything else, its tempo, kit, feel and arrangement, from the top. The GENRE section says so while that holds. NEW SONG and RANDOMIZE ALL let the hook go. A variation is an ordinary song, which SHARE, KEEP and EXPORT all treat like any other.

**SHARE** encodes the full current configuration — key, scale, tempo, all five feel sliders, room, pump, sweep, every enabled instrument, the composer and language, and the song's seed and length when FORM is SONG — as a binary payload in the URL hash (`#c=…`, base64url). Clicking the button copies the URL to the clipboard. Loading that URL restores the exact configuration. The link stays in the address bar only while it describes what's set: change anything and it's cleared (until the next SHARE), so a reload or a copied address never brings back settings you've moved away from. A link that was opened goes the same way once something else plays from SONGS, LOOPS or the library. It encodes the controls, not the moment: SHARE while a song plays gives the same link as when it's stopped, not the current section's density or lifted key. Each instrument is one bit. The first 72 sit in a fixed 20-byte layout (27 characters); any after them go in a tail of a length byte plus their bits, which grows with the instrument list on its own. A song's link adds a form byte, its 32-bit seed and its 16-bit length in seconds after the tail (writing the tail's length byte even when there is no tail), where a page from before songs ignores them; a song's link from before lengths has no length, and the song draws its own as Infinite mode's do. After those come the composer and the language: composer 1 doesn't write them, so its links stay byte for byte what they were, and a link without them is composer 1's, so every link made before composer 2 keeps its song note for note. A link keeps whichever composer wrote it, so a better one never changes a song somebody saved. (Its genre isn't in a composer 1 link, so pressing NEW on it takes the language from the kit's drums and bass.) A song that takes its hook from another (MORE LIKE THIS) adds that song's 32-bit seed, and one given its hook as notes adds them last: its length, its chords as text, and three bytes a note, which makes a link about 160 characters long with a four-bar riff in it. Fields have only ever been appended, so older 11-, 13-, 14-, 15-, 16- and 18-byte links still load (missing fields fall back to their defaults; a missing pump or sweep is none), and a page from before the tail reads a newer link's first 72 instruments. The link format lives in `src/share.js`, which the export renderer also exposes to pages embedding it. The instrument bitmask order is spelled out in `ALL_INST_KEYS` and must only ever be appended to; a new instrument must be added there too, or it plays but is left out of links (the console warns at startup).

**Controls:**
| Control | Range | Effect |
|---|---|---|
| BPM | 40–180 | Tempo (changes take effect on the beat grid without drift) |
| Octave | −1…+1 | Moves every voice by whole octaves from its home register, within the range each instrument can sound in (see `register` in `src/state.js`) |
| Density | 0–100% | Note volume and presence |
| Tone | 0–100% | Filter cutoffs (pad, drone, strings, brass, arpeggio, clavinet) and cymbal level |
| Space | 0–100% | Reverb send on the sustained voices |
| Harmony | 0–100% | How strongly melodic voices lock to chord tones — 0 lets them roam the whole scale (looser, more random), 100% keeps them strictly on the chord (tighter, more consonant). Triads and bass always follow the progression. |
| Chord | 2–8 beats | How often the chord progression advances — low = fast harmonic motion, high = long, slow-changing chords |
| Pump | 0–100% | Sidechain: everything but the drums dips on every beat and swells back — the breathing of house and EDM. Up to about −14 dB at 100% |
| Sweep | 0–100% | The French house filter: everything but the drums (and their echo and reverb) runs through a resonant lowpass that stays open for six bars, closes over two and opens back up over eight, landing fully open on the next sixteen-bar downbeat. The depth sets how far it closes — about 220 Hz at 100% (the bass line and little else), 2 kHz at 50%. At 0 the filter is routed around entirely |

**Export** renders a WAV file offline, faster than real time, in a hidden iframe (`src/render.js`) with its own copy of the engine, so whatever is playing carries on undisturbed. The same scheduler drives an `OfflineAudioContext`, stepped every 60 ms of audio time as the live ticks are (Firefox, which can't pause an offline render, takes a two-pass route that works out the leveller's moves afterwards). A song runs for exactly LENGTH, ending with its last chord rung out. Over the last moments (up to 0.4 s) a fade lets decaying voices die away instead of being chopped, and no new notes start inside it. A loop is one pass of it, with no fade: the render plays it through first (at least two passes, and at least 10 s), so what rings into the pass it keeps is its own end, and the file repeats without a seam. Two passes match to below the 16-bit floor. That took four things. Each pass starts the clock at beat 0 and every random stream from the same place; no chord runs past the loop's end; whatever runs on by itself (the free LFOs of the chorus, ensemble, phaser and vibraphone motor, the wander and noise offsets, the acid knob) reads its phase from the top of the pass, and the tape's wow and flutter turn a whole number of times a pass; and a loop renders at 48 kHz, half a sample after the grid. The browser renders in 128-sample blocks, and an oscillator whose pitch another drives (FM, vibrato) comes out differently depending on where in its block it starts: a second at 48 kHz is 375 blocks, at 44.1 kHz 344.53. The half sample keeps a hit on a grid that falls on whole samples (a sixteenth at 144 BPM is 5000) from starting a sample early in one pass and not the next. Because every musical choice is seeded (see [Seeded randomness](#seeded-randomness-srcrandomjs)), an exported song is note for note the one that played.

Pages that embed the renderer (Chromaforge's ad builder, which scores its ads with Orrery) get `renderExport`, `planFromShare` (a share link as a plan), `levelOfSong` and `exportBeatZero` (where beat 0 falls in a rendered file) from its window, and `songPlanFor(plan, seconds, hookAt)`: a take of a song cut to the page's own timeline, starting in the bars before its first drop, chorus or swell so that lands `hookAt` seconds in, and made longer if its last chord would come before the take ends. A song renders from any beat (`plan.song.from`): from the top of the section that beat falls in, which plays as it does in the whole song, with the bars before it cut off.

---

## Audio Engine

All sound is synthesised in real time — no samples. Notes are Web Audio nodes created, scheduled and discarded; plucked strings are rendered per note by a physical model into a buffer. A scheduler fires every 60 ms and fills a 120 ms lookahead window (`LOOKAHEAD = 0.12`), the standard technique for glitch-free timing from JavaScript.

### Timing: one beat grid (`src/audio/transport.js`)

Every voice schedules in **beats**, not seconds. The transport converts beats to audio time and, when the tempo changes, re-anchors at the current position so the grid stays continuous. Consequences:

- Bar lines, chord changes, drum steps and melodic phrases all line up.
- A voice that joins mid-playback (toggled on in Edit) enters on the next grid line instead of replaying every note it "missed" in one burst.
- Each playback run is a **session** with its own dry/reverb/echo buses. Stopping and restarting disconnects the old session, so nothing queued before the stop (a 16-beat drone, an echo tail) leaks into the new music.
- A change made while it plays lets go of what no longer belongs. Voices schedule ahead: a pad, strings or a supersaw a whole chord at once (sixteen beats of a slow AMBIENT loop, over 12 s), a texture a note of up to 4 s. So every voice's notes reach the mix through gain stages of its own, at unity, one in front of each place they go (its bus, the hall, the echo, the pump). Letting go of a voice fades those stages (a 0.2 s time constant, the drone's 0.8) and gives it fresh ones, so what it had scheduled ends together with a release, and what it plays next is untouched. Each tick compares what it plays with what the last tick left playing (`letGoOfChanges` in `scheduler.js`). An instrument that has gone or changed style is let go of. If the octave or chord length moved, every voice is, and one that was holding a chord comes back on its next grid line, as a voice joining would. If the key, mode, genre or composer moved, it's another loop, so the room starts again empty as well: the old spaces fade what they hold (−20 dB in 0.7 s) and new sound goes into a fresh copy (see `clearSpace`). LOOPS' next loop lets go of everything on its first beat. A song's sections don't need to, since they end on their chords. Before this, turning a pad off mid-chord left it playing at full level until the chord would have ended, and after RANDOMIZE ALL the old loop's pad and the tail of its hall hung on under the new one. Now the pad is 20 dB down in half a second, and after a key change the texture's tail is too.

### Seeded randomness (`src/random.js`)

Every musical choice — a note, a pattern, a fill — is drawn from a seeded random stream, one per voice (plus one for the leads' shared motifs), derived from the session's seed and the voice's name. One stream per voice rather than one for everything, because the scheduler runs each voice up to the horizon in turn, and where the horizons fall depends on when the ticks come: every 60 ms exactly in an export, a little early or late live. With one shared stream the order of draws, and so every note after the first difference, would follow the tick timing; with a stream each, a voice draws the same numbers however its notes fall across ticks. A song's session takes the song's seed, so it plays the same live and in the export; other sessions take a fresh one. The reverb impulses and noise buffers have fixed seeds, so every render has the same rooms.

### Harmony engine (`src/audio/harmony.js`)

All pitched voices read the current chord from one place, so the pad, bass, melody and choir always agree.

The chords below are composer 1's, the original; composer 2 writes its own, and every voice reads either through the same calls (see [Composers](#composers-srcaudiolanguagejs-srcaudiohookjs)).

**Chords** are built by stacking diatonic thirds on a scale degree, which yields the right quality for the active mode automatically.

**Progressions are per mode.** Each mode has its own library that features its characteristic chord — Dorian IV (`i–IV`), Phrygian ♭II (`i–♭II`, the Andalusian descent), Lydian II (`I–II`), Mixolydian ♭VII (`I–♭VII–IV`), Aeolian `i–VI–III–VII` and friends — and avoids the mode's diminished triad (a single shared list gave Lydian `I–♯iv°–V–I`). Pentatonic scales stack into open quartal voicings and use gentle motion.

**Form.** A progression (A) is played twice, a contrasting one (B) once, then A returns: AABA, 16 chords. In a song, each section plays its own progression from its first beat instead (see [Songs](#songs-srcaudiosongjs)), with the sevenths drawn once per progression, so a chorus is harmonised the same every time.

**Harmonic rhythm.** A chord lasts `chordBeats` beats on the transport grid. Voices ask for the chord *at the beat they are scheduling*, so a note on a chord change gets the new chord, and sustained voices end exactly at the change instead of holding the old chord over the new one.

**Colour.** Chords sometimes carry their 7th — more often when the **Harmony** control is looser (jazz, blues) — and every chordal voice uses the same decision, so melodies treat the 7th as a chord tone only when it is actually voiced.

**Voice leading.** Chordal voices choose the inversion and octave of each chord that moves least from the previous voicing, with a pull back toward the instrument's register. Measured over 50 random progressions: 3.4 semitones of total movement per chord change, against 8.8 for root-position blocks.

**Voicing round the tune** (from composer 2; `voiceAround` in `src/audio/harmony.js`). A chord voice that holds (pad, choir, strings, organ and the synth beds) also looks at the notes the lines will play over its chord (`lines.over`) and at the chords the other held voices are holding, and chooses among its close voicings, their drop-2s, and the chord without its seventh or ninth by cost:
- **No minor second or ninth inside a held chord:** G major seventh is G B D F♯, never F♯ G B D. The Rhodes and the stab keep theirs, which are their idiom (the Bill Evans voicing, the deep-house minor ninth).
- **None against the tune or another held chord:** a note a minor second or ninth from a tune note it sounds under moves an octave, or, if nothing else works, goes: under a tune on the root, the major seventh is left out, as an arranger would. The Rhodes voices round the tune too.
- **The tune stays the top line:** a held chord keeps its top note under the tune where it can.
- **No mud:** no interval below its low interval limit (a minor second down to E3, a third to C3, a fifth to B♭1).

Over 900 songs this halved the time two voices spend a minor second or ninth apart (2.45% → 1.44%) and the tune notes that start on one (8.0% → 5.3%), cut the time a held chord sits above the tune from 17% to 11%, and kept the seventh in 49.5% of held chords (52% before).

### Melody: motifs and phrases (`src/audio/phrase.js`)

Melodic voices are built from **motifs** — a one-bar rhythm cell plus a contour — developed over a 4-bar phrase:

| Bar | Role | Treatment |
|---|---|---|
| 1 | Statement | The motif |
| 2 | Sequence | Same motif, carrying on from where bar 1 ended (only an ostinato restarts from the chord) |
| 3 | Variation | Same rhythm, contour inverted |
| 4 | Cadence | A closing rhythm landing on a stable tone (root, then fifth/third) |

The motif carries into the next phrase more often than not (repetition is what makes a line memorable). Note choice follows voice-leading practice: chord tones on strong beats (~90%), passing tones allowed on weak ones (~35% chord tones), and a leap of a fourth or more is followed by a step back the other way. Velocity follows the metre (downbeat accents) and the phrase (a swell into bar 3).

**Call and response.** With two or more lead instruments active, they trade two-bar phrases and share the motif, so the answer imitates the call; whoever isn't soloing drops to occasional soft chord tones.

**Ostinato mode** (kalimba, marimba, clavinet) repeats one cell every bar and re-anchors it to each chord — a riff that follows the changes.

### Composers (`src/audio/language.js`, `src/audio/hook.js`)

Which composer writes the notes is `state.composer`, and a plan or link that doesn't say gets composer 1, so saved links keep their songs. Everything composer 2 does is gated on it, and draws from its own streams. Composer 3 is composer 2 with melodic intervals of its own for each genre. Composer 4 stays in key. Composer 5 varies the rhythms of its hooks and writes its own log drum riffs, and is what's new written with (`LATEST_COMPOSER`). The same rule holds between them: a link goes on playing the song the composer it names wrote.

Composer 1's progressions are kept by mode, so genres sharing a mode shared its list: over 20,000 songs SYNTHWAVE and REGGAETON spent 96% of their time on the same loops. All 49 loops had one shape (four equal chords, one or two bars each, diatonic, mostly triads, the bass on the root), 73% of songs never played a lead, and 93.5% of all notes sat on the current chord. A new track changed the instruments and drums, and the music underneath stayed the same kind of thing. There was no shortage of progressions; more of the same wouldn't have helped.

The track that showed what was missing, an amapiano song people hummed for days, has no lead at all and rides one chord loop for four and a half minutes. It has a mallet riff in a 3-3-2 rhythm that restarts each bar from the chord tone nearest one fixed pitch, so it barely moves while the chords change under it, with a third of its notes off the chord; a log drum repeating its own figure note for note; and a Rhodes playing rootless ninths and pushing each change an eighth early. Composer 1 only made a riff like that by luck, in about one song in six. Composer 2 is built to do it on purpose.

**Chords (`src/audio/chords.js`)** are a root and intervals rather than a scale degree, written as tokens: `degree[^colour][/bass][*length]`, so `5^D7/7*.5` is a dominant seventh on the fifth degree, over its third, for half a chord length. That allows ninths, sus chords, quartal stacks, inversions, pedals, loops of unequal chords, and for the genres that want them, chords from outside the mode (a major V in minor, ♭VI in major). A melody over a chord from outside the mode bends the note it contradicts (`chordScale`), and tokens read in whichever mode is active, so a live change of mode carries the song across. Every voice asks through `harmony.pcs`, `stack`, `voiced` and `degreeNear`, which take a degree or a chord.

**Languages** are how a genre writes: which idioms its loops come from (`drone`, `vamp`, `axis`, `descent`, `circle`, `cadence`, `turn`, `blues`, a list per mode), how it colours a bare chord, how long its chords last (its harmonic rhythm), how often the verse leaves the chorus's chords or sits on a pedal, how often the bass walks by inversion, and what kind of hook it has and who can carry it. So BLUES has twelve bars of dominant sevenths under a pentatonic melody, JAZZ has ii–V–I turnarounds in rootless ninths, TECHNO has one or two chords and a hypnotic riff, DEEP HOUSE has minor-ninth vamps, FUTURE BASS has add9s. Genres now share 4% of their loops on average, against 37%.

**Hooks.** A song writes one down, once, as notes: a **motif** (a rhythm and a contour) **realised** over a chord loop as a **line** that plays back literally. A *riff* re-anchors each bar on the chord tone nearest a centre, as that mallet did; a *topline* is a four- or eight-bar sung line, statement, statement, lift, cadence. Forty candidates are drawn and scored for how singable they are: mostly steps with a leap or two taken back, a range to sing, a top the tune reaches, chord tones where the ear checks and colour elsewhere, a riff keeping its shape as it's recoloured. The score was tuned on that one riff, so it's a filter for the dull and the unsingable rather than a measure of quality, and a little of the draw picks among what clears it, so hooks don't converge: 900 songs had about 750 different opening bars. Every fourth time round, and on the way out of a section, a line's last bar turns. Lines are positions in the scale rather than pitches, so a change of key or mode carries them.

**Melodic intervals (composer 3).** Composer 2's hooks all aimed at one idea of a good tune, so genres differed in their rhythms and barely in their intervals: a techno riff moved like a folk melody. Each language now says how much of a line is the same note, a step, a third, a fourth or fifth, or further (`INTERVALS` in `language.js`). The contour is drawn from those moves and the score counts how close a line comes to them, above anything else. So techno and funk hammer one note and jump the octave, trance and synthwave climb in fifths and octaves, folk and liquid walk by step, blues circles on repeated notes and minor thirds, ambient and Zen open out in fourths and fifths. In jazz, blues, lo-fi, funk and nu-disco a weak note a whole step from a strong chord tone sometimes slides in from a semitone away, outside the scale if that's where the semitone is: the chromatic approach, or the blues' flat five. Measured between genres, interval content went from 1.5× to about 3× the difference between two halves of one genre.

**Staying in key (composer 4).** Played against the song that started all this, with the same instruments and key, composers 2 and 3 sounded wrong in places, and they were: composer 1 can only play its mode's notes, and over 720 songs not one note left it, where composer 3 spent 2.8% of its time outside, and 13.6% on that song. A borrowed chord, a colour whose ninth or suspension wasn't in the mode, a chromatic slide. What makes a chord lush is sevenths and ninths, and those are in the key. So outside jazz, blues and funk (`free`), nothing leaves the mode, except in orchestral, epic, folk and dark music, the classic's dominant on the fifth that pulls back home (`dominant`). Only the free genres slide in from outside the scale. A colour that wouldn't stay in the mode gives way to the plain triad, and quartal chords are stacked from the mode's own notes. Half-diminished chords, in key but a jazz standard's sound, stay out of the dance genres. A pedal note moves out of the way of a chord that would grind a semitone against it. A Rhodes's ninth has to be in the tune's scale. A tune's strong and held notes can't be a semitone above a chord tone, the score counts a rub against anything a chord voice might be playing, and a note stops when its chord does. A tune rests over the out-of-key dominant that prepares a key lift. And a tune is never left alone with no drums, bass or chords under it, if the kit has chords to give it. Composer 4 measures 0.67% outside the key, nearly all of it in the free genres, with fewer rubs on the beat than composer 1 (4.7% against 5.2%), and hooks as varied as composer 3's.

**Rhythms of its own (composer 5).** A genre's hooks drew their rhythms from a list of seven or eight, and amapiano's listed the 3-3-2 of the song it was written from twice, so one amapiano song in six opened on exactly that rhythm, and any twenty of them most likely had two whose first two bars would pass for one tune (87%). The log drum had nine one-bar patterns for every song there was. Composer 5 keeps the lists, since they're what says which genre it is, and changes what it takes from them, up to twice (`varied` in `hook.js`): turned to start from another beat, two notes tied, one split, one left out. A riff is more often two bars, a figure and its answer, and starts on any note the chord lets it. The log drum has a two-bar riff of the song's own, from its seed (`writeLog` in `voices/bass.js`), played where the hook is and sometimes thinned elsewhere. Over 400 songs a genre, pairs that would pass for one tune fell from 1.07% to 0.19% in amapiano (31% for any twenty songs), and in every other genre. Time in key, chord tones on the beat, steps against leaps and range didn't move. The cost is that genres' rhythms are nearer each other than they were, 4.1× the difference between two halves of one genre against 6.3×; turning a rhythm by whole beats only, so an off-beat one stays off the beat, keeps them that far apart. LISTEN also draws again when a new hook is close to one it has just played (`src/audio/alike.js`).

**Variations.** A song's chords and lines are drawn from its seed, or from another song's if the plan says (`plan.song.writing`). That's MORE LIKE THIS: the same hook and chords, with the new song's own form, arrangement and players. Across 1,300 sections compared, both came out identical every time. Its kit is rolled to change the hook's carrier if it can, and to keep the song's form, which decides what the hook is written over.

A seed can't do that for a composer 1 song, which never wrote a hook down, or across genres, where another language would write another hook from the same seed. So a song can be given one as notes (`plan.song.hook`, carried in its link): `{ chords, beats, notes }`, tokens and scale positions, which survive a new key, tempo and genre. Its chords then play all through, its hook in the hook sections and its bones in the others, with no counter-melody, which is how a hook sounded when one was first tried this way. A plan without one is written as ever, so this needed no new composer number.

A genre takes a written hook down as notes when it's pressed (`hookOfWritten`). A composer 1 song's is read by playing its first hook section against a stand-in clock in a hidden renderer, and writing down what comes out (`src/audio/transcribe.js`, `transcribeHook` in `render.js`), which takes a fraction of a second. The tune is the first of the leads, then the riff instruments, to repeat itself, or if none does, the first with at least four notes and three pitches in a time round. From the song that started all this, that reads F♯ D C♯ B F♯ E exactly, over its exact chords. About two composer 1 songs in three have a tune to take, and about one in three a figure that repeats literally, which is where this works best. The rest keep their chords and get a new hook written over them. The variation is the latest composer's, in the language of the kit's genre, so it stays in key and writes the way new songs do around that hook.

**Who plays what (`src/audio/lines.js`).** The kit's best carrier, in the language's order, has the song's line, and plays in every section that has one; a genre's kit is rolled to include a voice that suits it. A hook section plays the hook, with the next carrier underneath: a counter-melody on the chords' thirds and sevenths, or the hook a third below on the last chorus or drop. A verse has a line of its own, written lower, unless the hook is a riff, whose bones it plays instead (as an outro does, and sometimes an intro). A carrier is trimmed up while it has a line: rendered and measured against the rest of its section, a sawpluck hook sat 16 dB under, where that mallet sits 8 under. Voices that ring (bell, glass, texture) take the bones of a busy line.

**Holding still.** Other figures hold for a section too, since a figure only registers if it comes round: bass patterns, stabs, guitar, arpeggio patterns and saw plucks no longer redraw every few bars, and a lead without the line plays its phrase note for note each time the chords come round. Stabs and guitar push a chord change an eighth early, as the Rhodes always has.

**Key lifts** now have a dominant of the new key in the bar before, so they arrive instead of just happening, and a club song's last drop can lift too. From composer 4 the tune rests over that bar.

### Bass (always available)

Every style lands the chord root on each chord arrival and never holds a note across a change. Root motion takes the nearest octave with a pull toward home, and the register is kept between E1 and G3 whatever the octave setting.

| Style | Line | Sound |
|---|---|---|
| SUB | One root per chord | Sine + triangle, sub-octave only where it is still audible (≥ 35 Hz) |
| PLUCK | In the genre's bass language: two-bar figures, the second bar turning toward the next, one held for a section (a loop draws one when it starts, and a genre chosen while it plays brings its own). Funk: syncopated sixteenths, octave pops and dead notes; afrobeats and the other Afro genres: the tresillo and lines that leave the downbeat to the kick; folk: root and fifth on the beats with walk-ups; lo-fi: sparse and behind the beat; orchestral and the slow genres: held roots and quarters; blues: the boogie; anything else, a general set. Notes are chord tones (root, third, fifth, seventh, octave), the sixth where the scale has one, and an approach into the next chord. Before, five one-bar cells said root–fifth–approach in every genre: 4 rhythms across 48 loops and songs in six genres, all of them shared between genres; now 18, none shared. ORIGINAL keeps the cells | Electric bass played with the fingers: a soft-plucked string whose overtones die within a few hundred milliseconds (see [Plucked strings](#plucked-strings-karplusstrong)), both polarisations, heard through a pickup a fifth of the way from the bridge and its coil's resonance (2.4–3.8 kHz with TONE), a few cents sharp as it's plucked; gentle tube-style saturation, and a finger thump |
| WALK | Quarter notes: root on arrival, chord tones on strong beats, scale steps heading toward the next root, and a chromatic, diatonic or dominant approach on the last beat | Double bass, pizzicato: the string plucked over the end of the fingerboard, its pluck the body's response (air mode near 60 Hz, wood around 100–140 Hz, bridge hill near 1 kHz), losing its highs fast into a woody note, pulled sharper than the bass guitar and settling more slowly; gentle saturation and a finger thump |
| SYNTH | In the genre's bass language, two-bar figures held for a section: synthwave's driving eighths, sixteenths and gallop; techno's one hypnotic note off the kick; melodic techno's rolling chord tones; house and EDM's off-beat bass; UK garage's long 2-step notes; nu-disco's octave pushes; a Moog funk line; the afro and lo-fi figures PLUCK uses; and for anything else the four old patterns (octave bounce, off-beat, 3-3-2, driving eighths) with a turn. ORIGINAL keeps the old patterns | Detuned saws through a resonant filter sweep |
| RUMBLE | One root per chord | Square + sine sub with slow tremolo |
| DEEP | Syncopated sixteenths that leave the beat to the kick (deep house) | Organ bass — a sine with its 2nd and 3rd harmonics, plucked into a held body |
| ACID | A two-bar sixteenth sequence of chord tones with accents and slides, mutating a little each phrase | TB-303 — one saw (sometimes square) through a resonant lowpass whose envelope is the squelch, a little drive; accents open it further, slides glide without retriggering, the cutoff wanders over bars |
| ROLLING | Sixteenths that skip the beat (trance / EDM) | The SYNTH bass, gated short |
| DISCO | Octaves in eighths — root, octave, root, octave — some syncopated, some with the fifth | Moog-style: a saw and a square through a resonant lowpass that snaps open on every note |
| 808 | Long notes under a sparse kick, held until the next; a note following one still sounding usually slides into its pitch | A sine with a fast pitch drop and saturation (so it is heard on a phone) — the trap 808 |
| REESE | Long notes, at most a few per bar (drum & bass) | Two saws a few cents apart beating slowly against each other, through a drifting lowpass, over a sine sub |
| LOG DRUM | A syncopated, melodic sixteenth riff (amapiano) | A hollow pitched knock: a sine dropping into its pitch, a woody click, saturation and a lowpass closing behind the hit |

The dance styles (DEEP onwards) are chosen in Manual mode or by a genre; Infinite mode keeps to the first five.

### Instruments

Twenty-nine instruments in four roles (the four dance voices are Manual mode's). A song's sections bring them in and out by role (see [Songs](#songs-srcaudiosongjs)).

#### Bed — chordal, change on the harmonic rhythm, voice-led

| Instrument | Synthesis |
|---|---|
| **Pad** | Detuned saw pair per note into one lowpass that breathes on a slow LFO; attack scales with chord length; releases overlap the next chord |
| **Strings** | Three players per note, each a sawtooth with a vibrato of their own (rate, depth and onset) and a pitch that wanders a few cents; a lowpass that opens as bow pressure builds; through a violin's body (resonance near 280 Hz, a dip near 1.5 kHz, the bridge hill near 2.5 kHz) |
| **Choir** | Formant synthesis: the chord's detuned saws (plus a breath of aspiration noise), lifted above 1 kHz to the levels a voice is sung at, feed one bank of three band-pass filters tuned to the formants F1–F3 of a vowel (alto tables), which glides from one vowel to another ("ooh" → "aah") over the chord. Every singer has their own vibrato and wandering pitch |
| **Organ** | Tonewheel drawbars at true organ footages (16′ 5⅓′ 8′ 4′ … = 0.5, 1.5, 1, 2 … × pitch), 3 dB per drawbar step, one of five classic registrations per session; a Leslie with its two rotors: tonewheels above 800 Hz go to the horn (deep swell, ±10 cents of Doppler at full speed, panned side to side), the rest to the drum (lighter swell, little Doppler), turning at their own speeds (0.83/6.8 and 0.67/5.9 rev/s), continuously from chord to chord, with the horn reaching a new speed in about a second and the drum in several when the player flips between chorale and tremolo; percussion (decaying 2⅔′) and key click |
| **Drone** | Tonic + perfect fifth pedal, detuned pairs, very slow filter sweep; successive drones cross-fade, and a key change releases the old one |
| **Supersaw** | Roland JP-8000 style: seven saws per note on its uneven detune curve (inner pairs close, outer pair ±28 cents), side saws split left and right with one of every width on each side, each saw started at its own phase so they don't flange as they drift apart. A much brighter filter than the pad (1.5–7.5 kHz with Brightness) that swells open with the attack |
| **Juno** | Roland Juno-60 pad: one oscillator per note (saw plus a square sub-oscillator an octave down, no detuning), a 24 dB/oct lowpass (two cascaded stages) that opens with the attack, and the Juno chorus — mode I or II per session — which is where all its width comes from |
| **Solina** | String machine (ARP Solina String Ensemble): one plain saw per note at 8′ plus a quieter 4′, slow swell and long fade, through the string ensemble (three delay lines swept by a slow and a fast LFO, a third of a cycle apart). Some sessions add a two-stage phaser after it, Jarre-style |
| **Synth brass** | Two detuned saws per note into a lowpass that carries the brass shape, in one of two settings per session: *stab* (Oberheim OB-Xa: a fast bright "blat" settling to a darker sustain) or *swell* (Yamaha CS-80, Vangelis: the filter climbs slowly with the level, then vibrato arrives) |

#### Lead — phrase generator, call and response

| Instrument | Synthesis |
|---|---|
| **Melody** | Soft synth lead: triangle + quiet octave, delayed vibrato |
| **Flute** | Harmonics by register: in the low register the 2nd is nearly as strong as the fundamental, thinning to almost a sine above 1.2 kHz; breath noise through the whole note, swelling with the vibrato, plus an attack "chiff"; pitch settling from slightly flat and wandering a few cents; delayed pitch + amplitude vibrato |
| **Brass** | Brightness follows loudness (lowpass "bloom"), through a bell formant near 1.2 kHz; a tongued attack; pitch scoops up as the lips lock on and wanders a few cents; delayed vibrato; strong notes are sometimes harmonised a third below |
| **Sitar** | Bright Karplus–Strong string plucked near the bridge, in a gourd body (commuted synthesis), with both polarisations; the buzzing *jawari* bridge as an asymmetric waveshaper driven harder as the note decays, into a resonant band that falls from 4.5 to 1.3 kHz over the note; *meend* glides from the previous note when it is close; sympathetic (tarab) strings, modelled strings of their own, ring when the played pitch class matches |
| **Vibraphone** | Tuned bar partials at 1 : 4 : ~10, motor tremolo (speed chosen per session, sometimes off; one motor, so the pulse runs on from note to note and every bar pulses together), soft mallet contact, pedal-length ring |
| **Mono lead** | The synthwave lead: saw and square a few cents apart through a resonant lowpass with its own envelope. Monophonic — a new note cuts the old one, and connected notes glide (portamento, up to 70 ms and never more than a quarter of the note). Delayed vibrato, Juno chorus, plenty of echo |

#### Motion — rhythmic figures

| Instrument | Synthesis / playing |
|---|---|
| **Arpeggio** | Arpeggiator locked to the global grid (up, down, up-down, Alberti, broken thirds, pinky pedal), re-mapped onto each chord; saw through a snappy resonant lowpass into the tempo-synced echo |
| **Harp** | Karplus–Strong strings with a soft finger-like excitation plucked mid-string, on a soundboard (commuted synthesis), with both polarisations; a rolled chord marks each chord change, with occasional single chord tones between |
| **Pluck** | Fingerpicked steel-string guitar (Travis picking): thumb alternates root and fifth on the beat, fingers pick upper chord tones on the off-beats, occasional pinch on beat one. Karplus–Strong strings in a flat-top body (commuted synthesis), with both polarisations and the pitch settling after the pluck. With the newer composers, the genres that borrow it pick their own way: trap an arpeggio loop in eighths with sixteenth turns, reggaeton the dembow 3+3+2, liquid drum & bass half-time notes with room between them, the Afro genres highlife-style picking (a thumb note, pinches, and upper notes walking up and down the chord); folk keeps the Travis picking |
| **Kalimba** | Near-sine tine with a brief ~6× inharmonic overtone and a woody box thump; ostinato figures, sometimes a second thumb a third below |
| **Mallet** | Marimba bars at 1 : 4 : ~9.4 with pitch-dependent decay and a yarn-mallet thump; ostinato figures |
| **Clavinet** | Very bright Karplus–Strong string struck near the bridge, heard through a pickup near the strings' end with both polarisations, damped on key-up (the yarn damper's soft thud), through a lowpass that snaps shut (the funk "quack"); repeating riffs with occasional double-stops |
| **Rhodes** | Two-operator FM tine piano (1:1 modulator whose depth follows velocity for the "bark", 14:1 for the tine ping) comping rootless voicings (3-5-7-9, ♭9 avoided) in syncopated rhythms, anticipating chord changes by an eighth, through a stereo auto-pan. With the newer composers each genre comps in its own rhythm: house on the off-beats or held like an organ, amapiano jazzy chords with room and sixteenth pushes, lo-fi lazy and held, liquid drum & bass long chords, funk sixteenth stabs, UK garage 2-step, nu-disco pushes, afrobeats the tresillo; jazz and blues keep the jazz comps (Charleston and the rest), and so does ORIGINAL |
| **Chord stab** | House stab: the chord's four tones (minor 7ths in minor keys), voice-led, on off-beats and syncopations; detuned saw pairs plus a square an octave down through a lowpass that snaps shut, into the tempo echo. With the newer composers each genre stabs its own way: dub techno few and far apart for the echo to fill, UK garage skippy 2-step, nu-disco up-beats and pushes, the Afro genres the tresillo; deep house keeps its five patterns |
| **Saw pluck** | Trance / EDM pluck: three detuned saws through a fast-closing lowpass, chord tones in a gated sixteenth rhythm that holds for a phrase like a hook, heavy tempo echo |
| **Vocal chop** | A synthesised sung syllable — a saw and a breath of noise through the three formant resonances of a soprano vowel (ah, oh, ee, oo, eh) — chopped into a two-bar hook on chord tones, some chops falling a step at the end like a pitched-down sample |
| **Funk guitar** | Disco rhythm guitar, the "chicken scratch": Karplus–Strong strings heard through a single-coil pickup (its place on the string, and its resonance near 4–5 kHz), strummed in sixteenths (down on the beat and the "and", up between, a few ms per string), the chord's four tones high on the neck, voice-led. Most strokes are muted scratches; a few ring out as short chops cut by the fretting hand. Patterns hold for a phrase. With the newer composers, afrobeats picks highlife lines and reggaeton the dembow: single picked notes walking the voicing (top, second, third, second) and double-stops, left to ring, level-matched to the strummed guitar; disco and funk keep the scratch |

The dance voices come in with their genre's kit, or are chosen in Manual mode.

#### Air — sparse chord tones

| Instrument | Synthesis |
|---|---|
| **Bell** | Handbell: strong harmonic partials (1, 2, 3) and faint, fast-decaying inharmonic ones, a second fundamental a fraction of a hertz off for the slow warble, a strike click |
| **Glass** | Glass harmonica: near-pure tone with a slow swell and a partial 1–2 Hz away for audible beating |
| **Texture** | Two slightly detuned sines + octave, mostly reverb and echo |

### Drums

A step sequencer: one bar per pattern, written as strings (`X` accent, `x` hit, `o` medium, `g` ghost, `f` feathered, `?` sometimes-ghost, `.` rest). Patterns run on 16 steps (sixteenths) or 12 (eighth-note triplets — true shuffle and 12/8 feel), with optional MPC-style swing and small timing/velocity humanising for the "played" styles. Styles with fills play one at the end of 4-bar phrases (always a longer one every 8 bars) and hit a crash on the next downbeat; trap adds hi-hat rolls. In Infinite mode the style is picked from those suited to the current tempo.

| Pattern | Grid | Character |
|---|---|---|
| MINIMAL | 16 | Kick 1 & 3, snare 2 & 4 |
| 4/4 | 16 | Rock: kick 1, 3, 3&; accented 8th hats; snare fills |
| HOUSE | 16 | Four on the floor, clap 2 & 4, off-beat open hats, shaker |
| FUNK | 16 | Syncopated kick, accented backbeat with ghost notes, 16th hats, open hat on the 4&, light swing |
| BOOM BAP | 16 | Hip-hop, 58% swing |
| BREAK | 16 | Staggered kick, asymmetric hats, slight swing |
| JUNGLE | 16 | Syncopated kick, ghost snares, busy hats |
| 2-STEP | 16 | UK garage: kick skips beat 3, swung hats and shaker |
| TRAP | 16 | Half-time snare + clap, 808 kick tuned to the key, 16th hats with rolls |
| HALF TIME | 16 | Snare + clap on 3 |
| SHUFFLE | 12 | Triplet blues shuffle (long-short hats) |
| SWING | 12 | Jazz ride ("ding, ding-a-ding"), hi-hat foot on 2 & 4, feathered kick, random comping ghost notes |
| BRUSHES | 12 | Jazz brushes: the sweep stirring through every beat, the ride pattern tapped on the snare (1, 2 and its skip note, 3, 4 and its skip) and slapped on 2 & 4, the hi-hat closed by the foot on 2 & 4, feathered kick. In a song's intro the sweep keeps time, and a build rolls on the brush. ORIGINAL keeps its old part: a sweep each beat and taps on 2 & 4, in sixteenths |
| BOSSA | 16 | Bossa kick (1, 2&, 3, 4&) and cross-stick clave |
| ONE DROP | 12 | Reggae: kick + cross-stick on 3 only, shuffled hats |
| DEMBOW | 16 | Reggaeton: four-on-the-floor kick, 3-3-2 snare |
| AFRO 12/8 | 12 | West African standard bell pattern, shaker, congas tuned to the key |
| CINEMATIC | 16 | Taiko hits, tom ostinato tuned to the key, tom fills |
| GHOST | 16 | Very sparse, atmospheric |
| SYNTHWAVE | 16 | 80s drum machine: kick 1, 3, 3&, gated snare on 2 & 4, eighth hats, Simmons tom fills |
| OUTRUN | 16 | Four on the floor, gated snare, driving sixteenth hats, Simmons tom fills |
| DEEP HOUSE | 16 | Swung 909 groove: kick on every beat, clap 2 & 4, off-beat open hats, closed hats on the beat, rim and shaker |
| TECHNO | 16 | Driving 909 kick with accents, sixteenth hats around off-beat open hats, rim ghosts |
| TRANCE | 16 | Four on the floor, clap 2 & 4, off-beat open hats, snare-roll fills |
| BIG ROOM | 16 | Heavy kick, clap and snare stacked on 2 & 4, off-beat open hats, shaker |
| DISCO | 16 | Four on the floor, snare and clap on 2 & 4, the open hat on every "and" cut by the closed one a sixteenth later, tambourine, tom fills |
| AFRO HOUSE | 16 | Swung 909 four on the floor under sixteenth shakers, congas, off-beat open hats and a bell |
| AMAPIANO | 16 | Sparse kick (the log drum carries the low end), loud sixteenth shakers, claps on 2 & 4, rim and conga syncopations |
| AFROBEATS | 16 | Swung 4/4: kick on 1 and 3, the tresillo on the rim, claps, shakers, congas |
| D&B | 16 | The two-step at 160–178 BPM: kick on 1 and the "and" of 3, snare on 2 & 4 with ghosts, driving hats |
| DRILL | 16 | A short kick that leaves room for an 808, snare on 3 with a late one after it, bouncing hats with rolls |

Where a dance style plays an open hat, its closed hat leaves that step empty — a closed hat chokes an open one, so the two on one step leave only a tick.

The dance styles (DEEP HOUSE onwards) are chosen in Manual mode or by a genre; Infinite mode's pick by tempo leaves them out.

**Kit** (all synthesised): kick (sine sweep, soft saturation for small speakers, beater click) · 808 kick (long boom tuned to the key root) · snare (two shell modes + band-passed wires) · clap (three hands + room tail) · cross-stick · hi-hats (TR-808 "metal": six square waves at inharmonic frequencies, band-passed; closing the hat chokes a ringing open hat) · ride (noise wash + metal shimmer + stick ping) · crash · toms and congas (tuned to root and fifth) · taiko · shaker · cowbell · tambourine (the 808 metal and bright noise, struck and shaken once more as the jingles settle) · brushes (the sweep: one stroke a beat, each crossfading into the next at equal power so it never stops, swelling and brightening a little with the brush's speed through its arc, the bristles' scratch from about 1 kHz up with the wires buzzing under it; the tap: the bristles landing over a few milliseconds, a little of the head's low note, the wires answering; and the hi-hat closed by the foot, a duller, shorter "chick" than a stick's hat) · a 909-style kick for the dance styles (a harder, faster pitch drop than the acoustic kick, more drive, a click, and a body that holds) · for the 80s styles, a gated snare (a deeper body and longer wires, mostly heard through a gated reverb: an impulse of dense noise that holds its level for 0.32 s and then stops dead, the AMS RMX16 "nonlinear" trick) and Simmons SDS-V toms (pitch falling steeply through the note — the "pew" — tuned to root, fifth and octave, partly through the gated reverb). Kick, snare and clap sit centre; the other pieces are spread across the stereo field.
**The acoustic kit.** The pieces above are a drum machine's: an oscillator and a burst of noise each, the same at every level, which is right for house or trap and is what made a jazz, funk, blues or folk song sound programmed. Styles a drummer plays (four on the floor, jungle, shuffle, breakbeat, bossa nova, swing, funk, boom bap, reggae, cinematic, brushes, disco) use struck drums instead. The bass drum is a felt beater on a damped head, its note falling a few tones, not two octaves, with the shell's knock and a click that grows with the stroke. The snare is the head's first four modes, the shell's crack near 900 Hz, the stick, and wires that are bright on a hard stroke and darken as they settle. The hi-hats are mostly noise with two resonances that sit a little differently on every stroke. The crash blooms upward after the stroke, loses its highs first and wobbles. The toms have three membrane modes (1 : 1.59 : 2.14). How hard a drum is hit changes its sound, not just its level: measured, the old snare's spectral centre stayed at 1.1–1.2 kHz from ghost note to accent, and the new one's runs from 0.7 to 1.8 kHz; a ghost note is duller, shorter and mostly head. Every stroke differs a little in tuning, tone and length. Each piece takes exactly the draws the one it replaces took, so every kit plays the same hits as before (hit logs identical in all 31 styles), and each is level-matched to it (K-weighted, within 0.4 dB per kit). The machine kits keep their own kick, snare and hats, and take the struck crash, toms and congas: a drum machine's crash was a recording of a real one. The jazz ride is a struck cymbal too: its ping is a handful of modes that sit a little differently on every stroke, over a wash that grows and brightens with the stroke.

**The chip kit and instruments (CHIPTUNE).** Game music made into pop songs, built from what an eighties console's sound chip had (`src/audio/chiptune.js`): pulse waves at 12.5%, 25% and 50% duty, a triangle drawn as a 32-step staircase, and a 15-bit shift-register noise generator (long mode a hiss, short mode a 93-step metallic ring), with volume in sixteen steps written once a frame, 60 times a second, so every envelope is a staircase. The waves are band-limited, so it keeps the character without the aliasing. **CHIP LEAD** is the pulse channel as a topline (one duty cycle a song, a slide up into long notes, slurred runs, vibrato only once a note has held). **CHIP ARP** plays each chord on one channel, its notes taken in turn a frame or two each, in a rhythm a bar; given the hook it alternates each note with its octave. The **CHIP** bass is the staircase triangle, on or off with no volume, each note starting with a frame an octave up. The **CHIP** drums are the noise channel's snare, hats and crash and the triangle's kick and toms (the kick with a sine under it: chip music with a modern low end), played as a rock drummer would, with noise-snare or triangle-tom fills. Each piece and voice is level-matched (K-weighted) to the machine piece or voice it plays beside.

**Guitars through an amp (ROCK, POP-PUNK).** `src/audio/amp.js` is a guitar rig: a high-pass going in (low notes clipped whole turn to flub), a lift around 800 Hz so the mids clip first, two soft-clipping gain stages with a little asymmetry and a low-pass between them, then a 4×12 cabinet (a resonant roll-off from about 5 kHz at 24 dB an octave, a presence peak near 2 kHz, a dip in the harsh upper mids, a low thump). Notes are mixed into one rig per take, as strings are into one amp. **ROCK GUITAR** plays power chords (root, fifth, octave: a third turns to mud through distortion) low on the neck, let ring or palm-muted, double-tracked: two takes a few milliseconds and cents apart, panned hard left and right. **LEAD GUITAR** plays the tune through a rig driven far harder, so notes sustain; long notes are often bent up into from a step below, with wide vibrato once settled. The **PUNK** drums are the skate beat (kick on every beat, snare on every off-beat) at 140–210 BPM.

**The 16-bit sounds.** The consoles after the 8-bit ones made music with FM chips. **FM LEAD** is FM brass: a modulator at the note's pitch whose depth swells with the attack and settles, a second an octave up for edge, doubled a few cents apart. The **FM** bass is a carrier whose modulator starts deep and falls in a tenth of a second: a twang over a round note. Both turn up in CHIPTUNE, VAPORWAVE and HYPERPOP.

**HYPERPOP and the tape (VAPORWAVE).** In HYPERPOP the 808 is clipped flat and the vocal chops are pitched up (formants a third higher) with no vibrato. VAPORWAVE plays through a worn tape on the whole mix: its pitch drifting about 17 cents either way at half a cycle a second (a modulated delay), a faint flutter, a softened top and tape saturation. LO-FI gets a little of it too. At any other genre the tape is bypassed and the mix is exactly as it was.

**AURA and the solfeggio tones.** AURA's songs are tuned to one of the nine solfeggio tones: 174, 285, 396, 417, 528, 639, 741, 852 or 963 Hz (`src/audio/tones.js`). The key is the note nearest the tone, and the whole band is moved by the few cents between them (never as much as half a semitone), so the home note is exactly that tone or an octave of it, and everything is in tune with everything else. The tone follows from the key, so a link carries it and Edit's KEY changes it; D, E, A and A♯ have none and play at ordinary pitch, and G♯ is 417 in a minor mode and 852 in a major one. It's shown after the genre: `AURA · 528 HZ`.

The genre comes in three moods (`moods` in `src/genres.js`), each with a feel and kit of its own: *still* (no drums, 50–66 BPM), *flowing* (hand drums, a kalimba or harp, 72–94) and *rising* (114–122), which has its own form: an ambient opening, up into deep house, and back to nothing. About a sixth of the rising songs climb to the next tone for their last drop, as other songs lift their key (`396 → 417 HZ`).

Under all of it is a **binaural beat** (`src/audio/voices/binaural.js`): a soft low home note, a few hertz lower in the left ear than the right, about four apart where the music is stillest and up to ten at the top of a rising song. On headphones each ear hears a steady tone and the beating is in between; on speakers it's a faint shimmer. It joins the mix after the stage that folds the low end to mono, so each ear keeps its own. In a loop both tones turn a whole number of times a pass, so it repeats with everything else.

**SINGING BOWL** is four partials, each a pair a fraction of a hertz apart: the bowl's slow wobble. A real one's second partial falls between notes, so these are tuned (the twelfth, two octaves and a third, three octaves). Mostly struck, now and then sung round the rim, about every ten seconds, and only ever the tonic or the fifth, since a stroke rings through several chords.

Kick and snare levels scale with `density`; cymbals and shaker with `brightness`.

### Musical scales

Eight scales defined as semitone intervals from the root:

| Scale | Intervals | Character |
|---|---|---|
| Aeolian | 0 2 3 5 7 8 10 | Natural minor — dark, classical |
| Dorian | 0 2 3 5 7 9 10 | Minor with raised 6th — jazzy, open |
| Phrygian | 0 1 3 5 7 8 10 | Flat 2nd — tense, Iberian flavour |
| Minor pentatonic | 0 3 5 7 10 | 5 notes — sparse, bluesy |
| Major pentatonic | 0 2 4 7 9 | 5 notes — open, optimistic |
| Lydian | 0 2 4 6 7 9 11 | Raised 4th — floating, ethereal |
| Mixolydian | 0 2 4 5 7 9 10 | Flat 7th — bright but unresolved |
| Major | 0 2 4 5 7 9 11 | Ionian — bright, resolved; EDM and future bass (I–V–vi–IV and friends) |

Pitches are standard MIDI note numbers (69 = A4 = 440 Hz): `hz = 440 × 2^((midi − 69) / 12)`. The tonic is kept within C3–B3; each instrument has a home register, and the octave setting moves it by whole octaves within that instrument's audible range.

### Plucked strings (Karplus–Strong)

Pluck, harp, sitar, clavinet and the plucked/walking bass use a physical string model: a noise burst — low-passed for a soft finger or left bright for a pick, and comb-filtered at the pluck position — circulates in a delay line one period long with an averaging filter in the loop, so upper partials die away faster than the fundamental, exactly as on a real string. A first-order allpass supplies the fractional part of the delay, keeping every note within ±1 cent of pitch from E1 to E6 (rounding to whole samples would be up to 26 cents off in the top octave). Decay time is set as T60 per note.

Low strings need one more thing. The averaging filter takes the same sliver of high end on each pass, and a bass string makes few passes a second, so a bass note stayed as bright as its pluck for as long as it rang: a buzzy, unchanging tone (about 70% of its energy above 700 Hz, all the way through the note). For the basses, the loop filter is instead a one-pole lowpass designed per note (`damp: { hz, t60 }` in `pluckBuffer`), so the partial at `hz` rings for its own, shorter T60 and the note blooms into a round tone, as a real bass string's does: 15–25 dB less above 700 Hz by 200 ms. Its phase delay at the fundamental comes off the delay line, so the string stays in tune. A fingertip's pluck is also softer than any noise burst, so `soft` rolls the excitation off at 12 dB an octave above a chosen harmonic.

### Mix and effects

- **Spaces (ROOM control):** each is a room and a hall that belong together. Every dry signal shares the room's early reflections and short tail; the per-voice reverb sends feed the hall, a stereo impulse of decaying noise whose spectrum darkens over the tail (real rooms absorb highs faster than lows), behind a pre-delay and a 180 Hz high-pass so the low end stays dry and clear. STUDIO, ROOM, HALL and CATHEDRAL grow in size; changing space crossfades the inputs and lets the old tail ring out, except when a live change makes another loop (see [Timing](#timing-one-beat-grid-srcaudiotransportjs)), when the old tail fades within a second or two.
- **Shimmer:** the SHIMMER space is not a real place. Its 7 s tail stays bright, and an octave-up pitch shifter sits in the hall's feedback loop, so each pass through the tail comes back an octave higher: a chord blooms upward into its own upper octaves. The shifter is the delay-line kind (two Hann-windowed taps whose delay shrinks at one second per second, restarting every 100 ms, half a grain apart). Nothing goes round the loop twice at the same pitch, and a 250 Hz–3 kHz band limit lets the top octaves fade out instead of climbing into fizz. On a 440 Hz note the octave sits 6–10 dB under it for the first few seconds.
- **Built-in modulation effects:** the 80s instruments carry their own, as the hardware did — the Juno chorus (a delay swept 1.66–5.35 ms by a triangle LFO, the right side swept opposite the left), the string ensemble and a phaser. Each chord or note gets its own, but its LFO is free-running: it starts at the phase it would have reached had it been running all along, so the sweep carries on smoothly across chord changes instead of restarting.
- **Echo:** a tempo-synced ping-pong delay (dotted eighth) with band-limited repeats, used by the arpeggio, kalimba, bell, texture and melody. Its time follows tempo changes.
- **Master:** 30 Hz high-pass and a gentle compressor, as before, after a mono maker: below 120 Hz the side channel is high-passed (fourth-order Butterworth), so the bass sits in the middle on a phone speaker or a summed system, however wide the voices above it are. Measured over 60 rendered songs, the side below 100 Hz went from 25 dB under the mid to 37 dB under, with loudness and the spectrum unchanged. Then a gentle low-mid cut (−1.5 dB at 350 Hz, Q 0.9), as the 250 and 500 Hz octaves came out as loud as 125 Hz, a couple of dB fuller than finished mixes, and the makeup gain into the limiter is set so songs come out at about −14 LUFS, what streaming services and ad platforms normalise to: over 60 songs, −13.9 LUFS on average (each within about a decibel), the loudest true peak −1.2 dBTP. Then the finishing: the stereo image and the top end. Width is ridden per mix, as the leveller rides loudness: above the bass, the side channel ran from 2 dB under the mid (chorused synths, an orchestra in a hall) to 11 dB under (a funk trio in a small room), so a fixed boost that opened the narrow mixes would hollow out the wide ones. A meter reads side against mid from 250 Hz up over a few seconds, and the side is raised by three quarters of what a mix is short of −5 dB, up to +4.5 dB; a mix already that wide is left alone and none is narrowed. Only the side moves, so the mono fold-down is untouched. The side also gets a +3 dB shelf above 5 kHz, as the top two octaves were the narrowest part of every mix (the kit's cymbals, panned a little), and the whole mix a +2 dB air shelf above 6 kHz, as each octave above 1 kHz came out 5 to 7 dB under the one below. Over the same 60 songs: the narrowest gained 4 to 5 dB of side, the side at 8 and 16 kHz went from 9 and 13 dB under the mid to 6 and 9, loudness stayed at −13.8 LUFS, the mono fold-down lost 0.14 LU more than before on average, and the loudest true peak is −1.1 dBTP (a quarter-dB trim after the limiter).
- **Plucked attacks:** the picked guitar, harp and sitar each go through a little saturation of their own (`desk` in `src/audio/synth.js`), unity gain for anything quiet. A plucked string's first milliseconds are several times louder than the note that follows: measured solo, their attacks reached the master 8 to 12 dB above any other instrument's peaks at a third of the loudness, so every pluck made the master compressor and limiter duck the whole mix. Peaks are now 2 to 7 dB lower (the sitar's from −0.7 to −7.9 dBFS before the master) at the same loudness.
- **Played, not triggered (2026-11):** the last instruments that sounded the same at every strength and came from one point. The soft lead (`melody`) was a bare triangle wave; it now has a saw under it through a lowpass that opens with the note, more the harder it's played, a pitch that wanders a few cents, and a slide into a note that follows straight on. The electric piano's tines are each a cent or two off, always the same way, and the chord goes through the piano's own preamp and cabinet (a gentle, lopsided saturation and a roll-off above 5 kHz), with the dampers landing when the keys lift. Marimba, vibraphone and kalimba ring brighter the harder they're struck, and their notes are laid out as the instruments are: bars low to high from left to right, the kalimba's tines alternating either side of the middle. The organ's chords push the Leslie's valve amplifier into a little saturation. All of it takes no draws, so every note is where it was (note logs identical in 72 solo renders), and each instrument is level-matched to what it replaced.
- **Levels:** every voice was measured offline (ITU-R BS.1770 loudness) and balanced by role — beds ≈ −24 LUFS, bass ≈ −22 to −26, leads ≈ −27, motion ≈ −30, air ≈ −32, drum kits ≈ −25 (jazz kits ≈ −29) when soloed. Previously the spread was over 40 dB (the pluck was effectively silent).

---

## LOOPS (`queueLoop` in `src/audio/scheduler.js`)

LOOPS plays Edit's loops (see `src/audio/loop.js`) one after another. The page composes each from a genre and plays it from its link, so the plan heard is the plan kept. The scheduler plays the loop's passes as Edit's, and the page queues the next with `queueLoop(beat, supply)`: at the end of the pass once the loop has gone round enough (half a minute, twice at least), or at the next bar line for NEXT and PREV. `supply(t)` is asked for the next plan only when its first beat is scheduled, so the history moves when the music does. There every voice is run up to the beat and let go of, the plan's feel, kit, room and tape take over, the clock starts again from beat 0 at the new loop's fitted tempo, and its first pass starts as any pass does. The page keeps each loop with the audio time it starts, and treats the oldest that has started by the heard time as the one playing: the display, KEEP, SHARE and EXPORT follow what reaches the speakers, not the scheduler.

## Songs (`src/audio/song.js`)

A song keeps what makes it itself — key, tempo, instruments, chord progressions, the hook — and changes its arrangement from section to section: who plays, how hard the drums hit, how bright and full it is. That is what an intro, a verse, a chorus or a drop *is*; rerolling everything at once sounds like a different record.

**Composing.** A song is composed from a plan (the arrangement, as data) and a seed, so the export renderer composes the same song from the same plan. Its form depends on the drums:

| Form | When | Sections |
|---|---|---|
| club | house, techno, trance, garage, D&B and the other dance drum styles | intro (kick and time) · groove · build · drop · breakdown · outro |
| song | any other drums | intro · verse · pre-chorus · chorus · bridge · outro |
| ambient | no drums, or soft drums at low density | intro · theme · swell · drift · outro |
| rise | AURA with a dance drum style | ambient intro · drift · groove · build · drop · breakdown · drift · ambient outro |

Each form has a few weighted sequences, varied now and then (a double chorus to finish, a second drop, no bridge), and every song ends on its tonic chord, held while everything else stops. The song has a progression for its verses, one for its choruses (or its drops), and contrasting ones for the bridge, pre-chorus or breakdown. A song is as long as Edit mode's LENGTH asks, or, in Infinite mode, a length it draws (about 2½–4 minutes, a little longer for club and ambient songs). Intros and outros don't grow with it: they're a share of the song, from about 5 s up to 12–20 s, in whole bars, and now and then (one in seven) one takes twice as long. The other sections are phrase lengths — 4, 8, 16, 24 or 32 bars and more, whole progressions — fitted to the rest without going over, with choruses and drops taking up the slack first. A song comes out exactly its length: what whole phrases leave over goes a phrase at a time onto the sections a song stretches (its last chorus or drop first, up to twice their length), then in whole bars onto the outro, and what's less than a bar onto the last chord, held a few beats longer and rung out for 4 s or more. A song too short for its form drops sections — the bridge, the pre-chorus, the extra verses and choruses, or the grooves, the breakdown and the first build and drop — and keeps the last chorus or drop, the one it builds to, so even a 30 s song has an intro, a verse, a chorus and an outro. Shorter still, its sections may be half an eight-bar progression and its intro and outro a bar each, and at the last it's only intro, hook and outro. Now and then a song's last chorus goes up a whole step (or a half step) and stays there.

With composer 2 the song's chords and lines come from its language (see [Composers](#composers-srcaudiolanguagejs-srcaudiohookjs)), stored in its sections as plain data. Section lengths are whole numbers of its loops where they can be, in twelves for a twelve-bar blues.

**Arranging.** Each kind of section has a recipe — how many of the song's pads, rhythm parts, leads and air voices play, whether the bass does, and how much of the drum kit: *pulse* (kick and time), *light* (the beat without open hats, crashes and percussion) or *full*. The instruments are put in an order fixed for the song, so "the first rhythm part" is the same instrument all song. Changing instruments mid-song (in EDIT) rearranges the same song.

**Playing.** The scheduler's conductor runs every voice up to each beat, then applies it — as a loop's end does, so nothing is scheduled with the last section's chords or players:

- At a section's first beat: its progression, its instruments, every voice restarting there, and every random stream reseeded from the *kind* of section it is — so each chorus, drop or build replays the first one's parts (the club form's repeats match note for note; elsewhere a returning chorus, a little more energetic each time, varies slightly where voices thin out by density). The leads' motif is held for a whole hook section (chorus, drop, swell, breakdown) and drawn from one stream for all of them, so the breakdown teases the drop's hook.
- Every beat: **density**, **brightness**, **space** and **pump** from the section's energy (rising through a build, falling through an outro) around the song's own settings.
- The master leveller, which evens out loops, would fight a song's dynamics — lifting a breakdown, then pulling the build after it down as it grows — so in a song it only listens to the hook sections (choruses, drops, the top of a swell), which set the song's level, and holds still through the rest. An intro stays quieter than a drop, a build grows into it, and one song's choruses come out about as loud as the next one's.

**Builds.** A build is where a dance track's genre would most easily go missing — the bass and the lead step out — so a song builds the way its kit's music does, picking one of five builds weighted by drum style (trance mostly rolls, house and disco mostly filter, big room rolls its kick, afro house its congas, D&B and jungle strip down):
- **roll** — the kit's own backbeat (its snare, clap or rim, whichever is loudest on two and four) rolls in quarters, eighths, then sixteenths, louder all the way, over the last four or eight bars.
- **filter** — no roll: the groove, bass and all, plays on through a lowpass shut to about 350–430 Hz and opening, slowly and then in a rush, into the drop; the kick and bass drop out for the last bar or two.
- **kick** — the kick itself rolls into the drop.
- **perc** — the congas (or, in a kit without them, the toms) roll, low and high in turn, in place of the snare.
- **strip** — the beat drops out and the bass holds a pedal; only the roll comes back, for the last four bars.

Then, drawn per song: how far the filter shuts (if at all), which riser plays over the build — white noise sweeping up, two detuned saws gliding up two octaves onto the key's tonic, or a reversed cymbal over the last two bars — whether the bass holds a pedal on the chord's root (in from halfway, on the beat and then in eighths), whether the lead plays the drop's hook under the filter as a tease, and whether the last two bars or so hold one chord of tension (the scale's V, ♭VII, ♭II…, never the drop's own first chord) for the drop to resolve. Every build in a song is the same build, and a change of kit mid-song (Edit mode) builds the way the new kit does.

**Transitions.** A drum fill on a section's last bar and a crash after it; a build's roll and riser (above, `src/audio/voices/fx.js`); often a beat or two of silence before the drop (everything but the reverb and echo tails, cut on a gate after the pump), then an impact on the drop's downbeat — a falling sub boom and a burst into the hall. A breakdown opens with noise sweeping down, and a reversed-cymbal swell leads into a chorus.

---

## Visual Engine

Rendered with [Three.js r183](https://threejs.org/) via WebGL at native pixel ratio. Animation loop runs via `requestAnimationFrame`.

### Scene objects

The ring and the central sphere are driven by the **music itself** rather than the spectrum. Every voice logs each note (pitch, voice, velocity, length) and every drum hit as the scheduler commits it (`src/audio/notes.js`); `src/visuals/music.js` plays that log back in step with what is reaching the speakers — audio clock minus the output latency, so it stays in sync even over Bluetooth. The two analysers (spectrum and waveform) hear the mix through delays of that same latency, so the visuals driven by them show the same moment. (The old 64-bar spectrum ring put every note the engine plays into 5 bars and left 37 bars above 5 kHz dark most of the time.)

Pitch is laid out on the **circle of fifths** (C, G, D, A, E, B, F♯ …) around the scene. That puts a key's scale in one unbroken arc and a chord's tones next to each other, so harmony reads as a shape. Each pitch class has a colour: the tonic takes the palette hue and every fifth turns 30°.

**Harmonic halo** (`src/visuals/halo.js`) — a planetary ring of 16,000 dust particles around the sphere, animated entirely in a vertex shader:

| Dimension | Meaning |
|---|---|
| Angle | Pitch class, on the circle of fifths |
| Ringlet | Octave — seven concentric bands (C1 innermost … C7 outermost) with gaps between them |
| Glow | The key's scale glows as a coloured arc that swings round when the key changes; chord tones brighter |
| Plume | A sounding note lights its patch of dust, which lifts off the plane into a sparkling plume following the note's envelope; the onset throws a brief burst outward |

The dust orbits with Keplerian shear (inner ringlets faster), so it streams through the lit regions, which stay fixed in space.

**Chord constellation** — a ring-shaped star on each tone of the current chord, joined by dotted lines of light with pulses travelling along them. On the circle of fifths a major and a minor triad are mirror-image triangles and a seventh chord is a quadrilateral, so the harmony is a visible shape; the corners glide to the next chord's tones on each change, and a corner flares when its note is actually sounding.

**Harmonic sphere** — five nested wireframe icosahedra (vertices merged, so each of 362 points per layer is computed once), each listening to part of the band: bass (inner), motion, lead and air (outer). The whole shape bulges toward the current chord's pitch classes — the same directions as the lit halo sectors and the constellation — and morphs when the chord changes. Each note onset sends a ripple across its layer from the note's direction on the halo (high notes start near the top); the kick punches the inner layers and the snare the outer ones; a faint shimmer from a log-spaced spectrum keeps the surface alive. Each layer is coloured by one chord tone. Self-rotates, faster with audio energy.

**Inner glow sphere** — `AdditiveBlending`, coloured by the chord root, swells with the bass line and the kick.

**Attractor core** (`src/visuals/core/`) — inside the cages, thousands of particles ride the Aizawa strange attractor: a chaotic flow that spirals up round a sphere and plunges back down a vortex through its axis, no particle ever retracing its path. It runs faster as the music gets louder; the bass swells it, the kick twists it and the lead tightens its spiral, all within the narrow range of the equations' parameters that stays chaotic (outside it every path collapses onto the axis; a particle that falls there anyway is dropped back onto the flow). It takes the chord's colours by height, root at the bottom, and onsets send bright waves through it. At about 60% size and a third of its brightness — additive light stacked on the cages at full strength burns out to white — it's a core to the cages, and it takes their shape: each particle is pushed in or out by as much as the cage beside it (the innermost layer near the middle, blending into the next at the flow's edge), so it bulges into the chord's lobes, ripples with the notes and punches with the kick along with them. The cages share their surface for this (`surfaceBetween()` in `src/visuals/cages.js`: the chord modes, ripples and punch their vertices take). The particles move on the CPU, so phones (coarse pointers) get 60% of them.

**Star field** (`src/visuals/stars.js`) — 7,500 small point stars and 80 large stars, placed using 3D value noise rejection sampling for organic clustering. Each star stores cylindrical coordinates and drifts in a three-component aperiodic flow field using irrational-ratio frequencies (φ, √2, √3), so the motion never visibly repeats. The drift, the colours and the response to the music are all computed per star in the vertex shader; each frame the CPU only sets uniforms. The small stars are one `Points` object and the large ones one instanced mesh of camera-facing quads, drawn exactly as `PointsMaterial` and `SpriteMaterial` would draw them.

The stars hear the music three ways, on top of the loudness swell (drift amplitude and size, from the spectrum):

- **Pitch:** the sky is laid out like the ring. The circle of fifths runs round the horizon in the same directions as the chord moons and the sphere's lobes, and register is height: low notes below the horizon, high ones above. Each sounding note (the 16 strongest) lights a round patch of sky in its direction, tinted the pitch class's colour. Directions are taken from the camera, as on a real sky, so a patch is round and keeps its place as the camera orbits. A held chord glows as a few steady patches; a melody flares from patch to patch. The large stars only change colour, since they already swell with loudness.
- **Kick:** each kick sends a ring of light out from the planet across the sky, as seen from the camera, reaching past the corners of the view in 0.8 of a beat.
- **Hats:** each hi-hat, shaker or ride hit makes its own random 3% of the small stars flicker for about 60 ms, the way stars scintillate.

Every star has a colour personality fixed at placement time:

| Type | Proportion | Hue behaviour |
|---|---|---|
| Musical | ~38% | Follows the palette hue with a small personal offset |
| Blue-white (O/B type) | ~24% | Fixed cool hue (~198–234°) regardless of key |
| Warm orange/red (K/M type) | ~18% | Fixed warm hue (~14–40°) |
| Near-white neutral | ~20% | Low saturation, any hue |

Large stars share the same personalities, drawn with the large star sprite, 1.5–7 units across.

**Volumetric nebulae** — 22 large cloud sprites with elliptical aspect ratios and static rotations for organic variety. Each is a soft radial gradient (white-on-transparent, generated via canvas) rendered with `AdditiveBlending` at low opacity (0.14–0.32). Colour types are weighted toward fixed deep blues, purples, and magentas, with ~20% following the palette hue. Each nebula slowly orbits with an independent speed and direction, and floats vertically on an aperiodic sine cycle (period ~63–105 seconds). Overlapping clouds accumulate intensity, producing the volumetric impression without ray-marching.

**Animation fade-in** — when playback starts, `energy` and `bass` ramp from 0 to their real values over 2.5 seconds. The camera orbit radius and Y oscillation also lerp smoothly from their idle positions. This prevents an abrupt visual jump when the audio begins. Stars are animated and visible even before playback starts (at energy=0).

### Colour

A single hue drives the base palette: `hue = (pitchClass × 15 + 180 + era × 40) % 360`, `era` counting the loops LOOPS has played. Each root note has a characteristic colour; each new loop shifts it by 40°. Fixed-temperature star types (blue-white, warm) are anchored to their astrophysical colours and do not shift with the key.

### Camera

Orbits the origin at radius 7.5, angle incrementing by `0.0035 + energy×0.0018`. Y position oscillates as `sin(cameraAngle × 0.37) × 2.2 + 1.0`. The frequencies 1.0 and 0.37 are incommensurate so the path never exactly repeats.

---

## Signal flow summary

```
setInterval (60ms)
  └─ tick()
       ├─ transport.tick()       → re-anchor the beat grid on tempo change (+ echo time)
       ├─ harmony.tick()         → advance the chord pointer to the current beat
       ├─ song loaded?           → conductor: every voice up to each beat, then the beat:
       │                           a section's chords, players and seeds, the feel from its energy
       ├─ loop loaded?           → every voice up to the pass's end (or the next loop's
       │                           first beat), then the clock from 0 again, and the
       │                           pass (or the next loop, whole) from its top
       └─ voice.tick() × N       → schedule events in the lookahead window, in beats,
                                   each in its own seeded random stream

voice ─► [per-voice panner] ─► pump ─► gate ─► sweep ─► session dry ─► masterGain ─► mix ─► stereo image (mono below 120 Hz, side air, width rider) ─► 30 Hz HP ─► −1.5 dB at 350 Hz ─► air shelf ─► leveller ─► compressor ─► … ─► limiter ─► trim ─► out
      └─► session reverb send ─► pre-delay ─► 180 Hz HP ─► convolver ─► reverbGain ─┘
                                                            ▲   └─► (SHIMMER) band-limit ─► octave-up shifter ─┐
                                                            └───────────────────────────────────────────────────┘
      └─► session echo send ─► band-limit ─► ping-pong delay ─► masterGain (+ a little into the reverb)

visual taps (not heard), each delayed by the output latency:
  mix     ─► delay ─► analyser   (spectrum: energy, bass, sphere shimmer)
  out     ─► delay ─► scope      (waveform: ring, chord strings)

requestAnimationFrame
  └─ animate()
       ├─ analyser.getByteFrequencyData() → freqData[]
       ├─ fade-in ramp (0→1 over 2.5 s)  → energy, bass scaled on play start
       ├─ read the note log               → note envelopes, hits, chord, key (at heard time)
       ├─ halo dust (shader uniforms)     ← note envelopes, onsets, key, chord
       ├─ chord constellation             ← chord tones, their note levels
       ├─ sphere: chord lobes + ripples   ← chord, note onsets, kick/snare, log spectrum
       ├─ inner glow                      ← chord root, bass line, kick
       ├─ attractor core (CPU particles)  ← loudness, bass, kick, lead, chord, onsets, the cages' shape
       ├─ star field (shader uniforms)    ← t, energy, bass, hue, sounding notes, kicks, hats
       ├─ update 22 nebula sprites        ← hue, energy, bass, t
       ├─ lerp camera orbit               ← energy, fade
       └─ renderer.render(scene, camera)

Export path (EXPORT in MORE, for whatever plays)
  └─ hidden iframe: src/render.js, its own copy of the engine
       ├─ applyPlan(plan) → startSession → OfflineAudioContext
       ├─ suspend every 60 ms of audio time → tick()   (Firefox: tick ahead, two passes)
       ├─ a fade over the last moments
       └─ AudioBuffer → 16-bit WAV download
```

---

## Music video studio (`video.html`, `src/video/`)

A local tool, not part of the site: `npm run video` serves the repo and opens `video.html`, and the build ships `index.html` alone, so it is never deployed. Pick a song from your library or paste a SHARE link, watch the preview with the song playing, choose the look, style and effects, and MAKE VIDEO saves an MP4 (H.264 and 320 kbps AAC). It needs WebCodecs and an `OfflineAudioContext` that can suspend: Chrome or Safari on a desktop.

**LIBRARY** (`src/video/library.js`), beside LOAD, lists the songs and loops you've kept, with a search; a row loads it, and the name it has there goes in the YouTube title until you type another. It signs in with an emailed code, as the site does, and is read-only: it never writes to the database. It has a client and a sign-in of its own rather than the site's `sync.js`, which would send whatever was kept while testing on localhost to the real library. The last list fetched is kept in the browser, for offline. HEARD isn't there, as it doesn't sync.

**Rendered, not recorded.** A video is drawn frame by frame from the song, in two passes, each in an iframe of its own (a *stage*, `stage.js`) with its own copy of every module:

1. The audio, exactly as EXPORT renders it (`renderTake` in `src/render.js`), with what the visuals hear written down as it plays: the note log as each tick wrote it, the chord, key and beat 240 times a second, and the mix in front of the master chain (which the spectrum analyser hears). A song's level is measured first, as EXPORT does.
2. The visuals, stepped on the video's clock rather than the audio context's: the log written again as the ticks wrote it, the chord and key set from the capture, and the spectrum and waveform analysers stood in for by ones reading the rendered audio (`analyser.js`, the Web Audio spec's algorithm). Everything that moved by the frame moves by the frame's length (`animate.js`), so 30 and 60 fps move as the live view does.

So the picture is exactly in step with the sound (a screen recording would be one output latency behind it — two seconds over AirPlay), any size, never short of a frame, and faster than real time on a Mac (90 s of 1080p30 in about 30 s; motion blur takes about 3× as long, DREAMY about 5×). The preview is a stage drawing the moment being heard as the page plays the rendered audio, from the same capture and plan, so it is the video; MAKE VIDEO opens a fresh stage, its `Math.random` seeded from the song, so the same link and settings make the same video. The file is written as it's encoded, interleaving a second of audio ahead of the frames, into a list of chunks (a 4K file never needs one buffer the size of it), with the index reserved at the start for fast start, and the share link in its comment tag.

**The director** (`director.js`) plans the whole video before the first frame from the song's sections: each section's role (intro, low, mid, rise, peak, break, outro) decides its camera shots, look and how hard the effects work. The styles that cut split sections into shots on bar lines (CLUB every 4 bars in a drop); the ones that glide make each section one long move and blend between them. Shots are camera moves — the live orbit, wide, close, through the ring plane, top-down (the circle of fifths laid flat), from below, a Dutch angle, a drift, and an arrival, a push in (a build) and a leaving. Things land on the beat: the build's own filter (`buildClosed` in `sweep.js`) softens the picture while it's shut (eased in over the build's first beat, and never so far the orrery can't be seen), the world slows almost to a stop through the silence before a drop while the camera glides on (the scene runs on its own clock, `sceneTime`, worked out from the gaps so the preview can still jump anywhere), a drop lands at full speed with a flash of the chord's colour and a punch in, the video fades in and out with its title cards. Flashes are kept to big moments, never closer than half a second (full-frame flashing three or more times a second can trigger seizures, WCAG 2.3.1).

| Style | For (AUTO picks by the drums) | What it does |
|---|---|---|
| DRIFT | no drums, or very sparse | no cuts, slow glides, light trails, water ripples, no flashes |
| CLUB | house, techno, trance, garage, D&B… | cuts on the bar, zoom blur and shockwaves on the kick, builds blur and push in |
| DISCO | disco, funk, afro, amapiano, dembow… | mirrorball glints on the hats, echoes of the last beat, tiles in the chorus, warm |
| RETRO | synthwave, outrun | neon CRT, neon edges, anamorphic streaks, mirrors and tunnels |
| FILM | boom bap, swing, brushes, shuffle | grain, light leaks, warmth and worn tape, long takes |
| CINEMA | cinematic, ghost, or strings and choir | widescreen, slow dolly moves, lens flares |
| GLITCH | trap, drill, halftime | glitches and pixels on the snare, the lens on the 808, fast cuts, shards |
| PRISM | (chosen, never AUTO) | kaleidoscopes and tiles, rainbow trails, every colour turned with the chords |

**Looks** (`fx.js`, the fold): the orrery, a kaleidoscope (the live one's), triangle, square or hexagonal tiles (mirror-symmetric cells that meet without seams, each a slice of the cages sized to the planet on screen; the triangles a kaleidoscope tube's three mirrors), a mirror, shards (a broken mirror, its pieces jumping on the kick), a tunnel (log-polar, falling faster through a build; with the warp on, its streaks are drawn over the folded tunnel, flying out of its middle, and the tunnel turns round to flow outward with them, both the one way, forward), warp (the camera flying in at the planet at warp speed, whatever camera is chosen, see below), or the 3D mirrors; FOLLOW THE SONG lets the director choose, or one holds all video. Into or out of the 3D mirrors is always a cut, as they're geometry, not a fold of the frame, so every style can use them. Turned freely, the mirrors' chamber (a 24th of the sky at most) held the chord's moons only now and then, and the chord didn't show for long stretches; so for most of every 20 s it comes round onto the root's moon (`HOLD_PERIOD` in `mirrors.js`), the moon and the ring through it among the copies, the mirrors turning round it. Held all the time, the moonlit ring in every copy was too much light; folding the moons into every copy instead made a sky of little galaxies.

**Effects** (`fx.js`), each a pass skipped at zero: trails (the brighter of the frame and its fading, outward-flowing memory, so it never burns out), echo (the frame each beat landed on, held and ghosted under the picture, growing), a gravitational lens (the stars and nebulae drawn on their own and bent round the planet, with a shadow inside the Einstein ring), a shockwave on the kicks at most every two beats, the filter blur, glints and anamorphic streaks (from the points of light only, not the core), warp (`warp.js`: 1,600 streaks of light flying at the camera out of the distance, real geometry in the scene placed from the camera, worked out on the GPU from the distance travelled; only while the camera flies in (an arrival, a build's push, the WARP look's own flight in from far off) or down the tunnel, so the streaks are its speed: on all the time, with the camera circling or still, they read as coming out of the planet, and sent sideways past it, as dust drifting by; slow in a breakdown, faster and faster through a build, fastest in a drop, surging on the kick, on the scene's clock so slow motion slows it — Chromaforge's 3D flight's idea, where the tunnel is a fold of the frame), zoom blur (on the kick and a drop), ripple (water, with the bass), neon edges (a Sobel filter, in the chord's colour), chromatic aberration, pixelate (on the snare), glitch, CRT, VHS, film, light leaks, halftone, a grade, a letterbox, the flash and slow motion. How much of each a style uses is in `catalog.js` (`STYLE_FX`). The panel lists them in groups (light, on the beat, camera, screen), each with a switch (the style switches its own on; switching on one it doesn't use adds it at its `GUEST` level), LOW, MID or HIGH (half, all or one and a half of the style's amount), and ALONE, to see it with every other effect off. Pointing at one shows what it does.

**SHUFFLE** (S) draws another video of the same song: a style, look, grade, intensity, camera and effects, and a new draw of the director's shots (the plan's `variant`). The effects are drawn as a person would pick them: most of the style's own, LOW, MID or HIGH, a guest or two (never two screens of CRT, VHS, film and halftone), and trails, spectrum and the shockwave rarely and LOW. EFFECTS (E) draws the effects alone; BACK (B) undoes a shuffle, as far as thirty back; RESET returns the style's own effects and shots.

| Size | For |
|---|---|
| 1080p, 1440p, 4K (16:9) | YouTube |
| SQUARE 1080×1080, PORTRAIT 1080×1350 | the Instagram feed |
| VERTICAL 1080×1920 | Reels, Stories, Shorts, TikTok |

At 24, 30 or 60 frames a second (24 is film's rate: with MOTION BLUR, or fast motion judders). Title cards are off unless TITLES is ticked.

**Motion blur** draws the whole frame — the scene and every effect, the folds and the tunnel turned to the moment — at evenly spaced moments across the shutter and averages them (8 a frame at 30 fps for CAMERA, up to 24 for DREAMY). CAMERA is a film camera's 180° shutter: true to life, and so subtle, as little in these videos moves far in a sixtieth of a second; it shows on drops, spins and the shake. DREAMY exposes each frame for two frames' time, a long exposure that smears whatever moves. (It used to average four moments of the scene alone, which blurred the camera's slow moves and none of the effects: it couldn't be seen.) The effects' own random draws — the glitch's tears, the folds' wedge counts — come from streams of their own, so turning blur on, which draws many more moments, changes nothing but the blur.

---

## Logo (`scripts/logo.js`)

The mark is the planet in its orbit, ringed by the spectrum of a C major chord: 48 bars laid out on the circle of fifths like the halo (C at the top, each fifth 30° clockwise), the chord's notes C, G and E the tallest, the rest of the scale lower, the other notes lowest. The bars stand on a fine ring whose inner edge is a true circle; only their outer tips are round, and each gap between two bars ends in a round bottom on the ring, as large as the gap allows. The wordmark is ORRERY in Courier Prime, spaced 0.32 em like the song titles, turned into outlines (`src/logo/glyphs.js`, taken from the hosted font), so no file needs the font. The geometry itself is in `src/logo/geometry.js`, shared by the script and the live logo.

`npm run logo` draws everything from that geometry, each mark as a single even-odd path:

- `brand/`: the mark, the mark beside the wordmark (lockup) and above it (stacked), each for dark grounds (`-light`, in the UI's brightest ink, `#e4edf6`) and light ones (`-dark`, the page's `#0a0a0f`); a small-size mark without the orbit, which only blurs into the planet below about 48 px; and an 800 px square avatar.
- `images/`: the page's own logo (`logo-lockup.svg`, `logo-mark.svg`); the tab icons, the small mark alone with no ground: an SVG and 32 and 16 px PNGs, all in the logo's ink with a faint dark edge, one colour on any tab bar (Safari draws an SVG favicon without its dark-mode colour, and puts a light plate behind a mark too dark for the tab; without the PNGs it takes the Apple touch icon, on a tile); then the Apple touch icon, the mark on the site's ground, for home screens; and `og.png`, the 1200×630 preview link sites show. `index.html` points at them, so the build ships them with the rest of `images/`, and `npm run logo` stamps those links with a hash of each file (`?v=…`): browsers keep a favicon as long as its address stays the same, so a new icon needs a new one.

On the page the logo is the heading, alone in the top-left corner: the lockup on wide screens, the mark below 760 px. The views are in the dock along the bottom, so the top of the screen is the scene's; the YouTube link has the top-right corner, its icon alone on narrow screens. The logo isn't a link: on a page that plays, "home" would only stop the music.

The logo plays along (`src/logo/live.js`). Once the page runs, the `<picture>` becomes an inline SVG of the same drawing, and while music sounds its spectrum shows the music instead of the C major chord: each note's place on the circle of fifths rises as it sounds (every octave counted together, from the same note log the scene reads, timed to the speakers), the key's scale is the low hill under the peaks, and the planet swells a little on the kick. The places stay where they are in the logo, C at the top, the same directions as the ring's chord moons. A slow level rider lets quiet and loud songs both reach the top. When nothing has sounded for a second and a half (the end of a song, or a pause), it glides back to the logo, exactly. With reduced motion it stays still.

The PNGs are drawn by headless Chrome (found where macOS and Linux install it, or set `CHROME`); without it the SVGs are still written. The design was chosen from a set of options on 2026-12-03; change the numbers in `mark()` and run the script again rather than editing the files.

## Dependencies

| Dependency | Version | Purpose |
|---|---|---|
| [Three.js](https://threejs.org/) | r183 | 3D rendering (loaded from CDN) |
| [Mediabunny](https://mediabunny.dev/) | 1.65.2 | MP4 writing over WebCodecs, for the music video studio only (loaded from CDN; `@mediabunny/aac-encoder` where a browser has no AAC encoder) |
| Web Audio API | — | Sound synthesis (built into browser) |
| [Courier Prime](https://github.com/quoteunquoteapps/CourierPrime) | 400, Latin (Fontsource 5.3.0) | The UI's typeface: Courier redrawn for screens, sturdier than Courier New at small sizes. Hosted in `fonts/` under the SIL Open Font License (`fonts/OFL.txt`) |

The app is bundled with [esbuild](https://esbuild.github.io/) (`npm run build`) into a single content-hashed JS file for production deploys, with `images/` and `fonts/` copied alongside; `three` is still loaded unbundled via the CDN import map. See `scripts/build.js`.
