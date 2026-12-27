/** La banda de Celtigor: compone el acompañamiento con Tone.js y coloca cada sílaba en su compás. */
(function (global) {
  'use strict';
  const SRC = 'https://cdn.jsdelivr.net/npm/tone@15.1.22/build/Tone.js';
  let loading;
  const load = () => global.Tone ? Promise.resolve() : loading ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = SRC; s.onload = ok; s.onerror = () => { loading = null; no(Error('No se ha podido cargar Tone.js')); };
    document.head.append(s);
  });

  const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
  // Acordes por grado de la escala (uno por compás). Ritmos en semicorcheas (0 a 15).
  const STYLES = {
    'gótico': { bpm: 80, key: 45, scale: MINOR, chords: [0, 5, 2, 6], kick: [0, 7, 8], snare: [4, 12], hat: 2, bass: [0, 6, 8, 14], arp: 2, lead: 'pluck', reverb: 4.5, lyrics: 'poéticas y maduras, con imágenes góticas, del mar, la noche y el metal. Nada infantil' },
    rock: { bpm: 108, key: 40, voice: 12, scale: MINOR, chords: [0, 5, 2, 6], kick: [0, 8, 10], snare: [4, 12], hat: 2, bass: [0, 2, 4, 6, 8, 10, 12, 14], power: true, reverb: 1.8, lyrics: 'enérgicas y rebeldes, con estribillo directo' },
    balada: { bpm: 68, boost: 5, key: 48, scale: MAJOR, chords: [0, 4, 5, 3], kick: [0, 10], snare: [8], hat: 4, bass: [0, 8], arp: 2, lead: 'piano', reverb: 5, lyrics: 'íntimas y emotivas' },
    synthwave: { bpm: 94, key: 45, scale: MINOR, chords: [0, 5, 2, 6], kick: [0, 8], snare: [4, 12], hat: 2, bass: [0, 2, 4, 6, 8, 10, 12, 14], arp: 1, lead: 'saw', reverb: 3, lyrics: 'futuristas y nostálgicas, de neón y ciudad de noche' },
  };
  const MOTIFS = [[0, 2, 4, 4, 5, 4, 2, 1], [2, 2, 1, 0, 2, 4, 3, 2], [4, 5, 7, 7, 8, 7, 5, 4], [5, 4, 2, 1, 2, 1, 0, 0]];
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const pitch = (st, degree) => st.key + st.scale[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7);

  async function perform({ lines, style, syllables, voice, cancelled }) {
    await load();
    const T = global.Tone, st = STYLES[style] || STYLES['gótico'];
    const step = 60 / st.bpm / 4, bar = step * 16, chordOf = b => st.chords[b % st.chords.length];

    // 1. Melodía: dos compases de introducción y cada verso ocupa compases enteros
    let b = 3;
    const sung = [];
    for (const [n, line] of lines.entries()) {
      const sy = syllables(line);
      if (!sy.length) continue;
      const bars = Math.max(2, Math.ceil((sy.length * 2 + 4) / 16));
      for (const [i, text] of sy.entries()) {
        const at = i * 2, chord = chordOf(b + Math.floor(at / 16)), last = i === sy.length - 1;
        let degree = MOTIFS[n % 4][i % 8];
        // En los tiempos fuertes y al final, la voz cae en una nota del acorde
        if (at % 8 === 0 || last) {
          const tones = [0, 2, 4, 7, 9].map(t => chord % 7 + t - (chord > 3 ? 7 : 0));
          degree = tones.reduce((best, t) => Math.abs(t - degree) < Math.abs(best - degree) ? t : best);
        }
        const length = last ? Math.min(12, bars * 16 - at - 2) : 2;
        const sound = await voice(text, hz(pitch(st, degree) + (st.voice || 0)), length * step * .96);
        if (cancelled()) return null;
        sung.push({ ...sound, at: b * bar + at * step, n, v: text.match(/[aáeéoó]/)?.[0] || text.match(/[iíuúü]/)?.[0] || 'a' });
      }
      b += bars;
    }
    const total = b, end = total * bar + bar;
    await T.start();
    if (cancelled()) return null;

    // 2. Instrumentos y efectos
    const nodes = [], keep = x => (nodes.push(x), x);
    const master = keep(new T.Compressor(-18, 3));
    const limiter = keep(new T.Limiter(-1).toDestination());
    master.connect(keep(new T.Volume(st.boost || 0).connect(limiter)));
    const reverb = keep(new T.Reverb({ decay: st.reverb, wet: 1 }));
    await reverb.ready;
    reverb.connect(master);
    const out = (node, volume, send = 0) => {
      const gain = keep(new T.Volume(volume));
      node.connect(gain); gain.connect(master);
      if (send) gain.connect(keep(new T.Gain(send).connect(reverb)));
      return node;
    };
    const kick = out(keep(new T.MembraneSynth({ pitchDecay: .04, octaves: 6, envelope: { attack: .001, decay: .35, sustain: 0 } })), -8);
    const snareFilter = out(keep(new T.Filter(1800, 'bandpass')), -10, .3);
    const snare = keep(new T.NoiseSynth({ envelope: { attack: .001, decay: .18, sustain: 0 } })).connect(snareFilter);
    const hatFilter = out(keep(new T.Filter(8000, 'highpass')), -22);
    const hat = keep(new T.NoiseSynth({ envelope: { attack: .001, decay: .04, sustain: 0 } })).connect(hatFilter);
    const bass = out(keep(new T.MonoSynth({ oscillator: { type: 'sawtooth' }, filter: { Q: 2 }, filterEnvelope: { attack: .01, decay: .2, sustain: .4, baseFrequency: 80, octaves: 2.5 }, envelope: { attack: .01, decay: .2, sustain: .6, release: .2 } })), -14);
    const chorus = out(keep(new T.Chorus(.6, 3.5, .6).start()), -20, .7);
    const pad = keep(new T.PolySynth(T.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 28 }, envelope: { attack: st.power ? .02 : .6, decay: .3, sustain: .7, release: 1.2 } }));
    if (st.power) { const drive = keep(new T.Distortion(.7)); pad.connect(drive); drive.connect(chorus); } else pad.connect(chorus);
    const lead = st.arp && out(keep(new T.Synth(st.lead === 'pluck' ? { oscillator: { type: 'fmtriangle', harmonicity: 2 }, envelope: { attack: .003, decay: .45, sustain: 0, release: .4 } }
      : st.lead === 'piano' ? { oscillator: { type: 'triangle' }, envelope: { attack: .005, decay: 1, sustain: 0, release: 1 } }
        : { oscillator: { type: 'sawtooth' }, envelope: { attack: .005, decay: .12, sustain: .1, release: .1 } })), st.lead === 'pluck' ? -15 : -20, .45);
    // Voz: filtro, eco y reverberación
    const echo = keep(new T.FeedbackDelay({ delayTime: step * 3, feedback: .22, wet: .16 }));
    const voiceBus = keep(new T.Filter(140, 'highpass'));
    voiceBus.connect(echo); out(echo, 3, .28);

    // 3. Partitura
    const transport = T.getTransport();
    transport.stop(); transport.cancel(0);
    const at = (time, play) => transport.schedule(play, time);
    for (let n = 0; n <= total; n++) {
      const t = n * bar, chord = n === total ? 0 : chordOf(n), outro = n === total;
      const triad = [0, 2, 4].map(i => pitch(st, chord + i) + 12);
      const notes = st.power ? [triad[0], triad[0] + 7, triad[0] + 12] : triad;
      at(t, time => pad.triggerAttackRelease(notes.map(hz), outro ? bar : bar * .95, time, st.power ? .5 : .7));
      if (outro) { at(t, time => { kick.triggerAttackRelease('C1', '2n', time); bass.triggerAttackRelease(hz(pitch(st, 0) - 12), bar * .8, time); }); break; }
      for (let s = 0; s < 16; s++) {
        const when = t + s * step, drums = n > 0;
        if (drums && st.kick.includes(s)) at(when, time => kick.triggerAttackRelease('C1', '8n', time));
        if (drums && st.snare.includes(s)) at(when, time => snare.triggerAttackRelease('16n', time));
        if (drums && s % st.hat === 0) at(when, time => hat.triggerAttackRelease('32n', time, s % 4 === 2 ? .9 : .45));
        if (drums && st.bass.includes(s)) at(when, time => bass.triggerAttackRelease(hz(pitch(st, chord) - 12), step * 1.8, time));
        if (lead && s % st.arp === 0) {
          const note = hz(triad[[0, 1, 2, 1][(s / st.arp) % 4]] + (s >= 8 ? 12 : 0));
          at(when, time => lead.triggerAttackRelease(note, step * st.arp * .9, time, .6));
        }
      }
    }
    const context = T.getContext();
    for (const s of sung) {
      const buffer = context.createBuffer(1, s.out.length, s.sr);
      buffer.copyToChannel(s.out, 0);
      at(s.at, time => keep(new T.ToneBufferSource(buffer).connect(voiceBus)).start(time));
    }
    transport.start('+0.1');

    let gone = false;
    return {
      notes: sung.map(s => ({ s: s.at + s.va / s.sr, e: s.at + s.out.length / s.sr, v: s.v, n: s.n })),
      end,
      clock: {
        get currentTime() { return transport.seconds; },
        close() { if (gone) return; gone = true; transport.stop(); transport.cancel(0); for (const x of nodes) x.dispose(); },
      },
    };
  }

  global.CeltigorBanda = { perform, styles: Object.keys(STYLES), lyrics: name => (STYLES[name] || STYLES['gótico']).lyrics };
})(window);
