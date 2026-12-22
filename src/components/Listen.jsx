// Listening: the browser reads the script aloud with its own built-in voice
// (the Web Speech API). No audio files, no paid service, nothing sent
// anywhere. Students hear the script; they do not see it.
import { useEffect, useRef, useState } from 'react';
import { spoken } from '../lib/speech.js';

const SPEEDS = [
  { rate: 0.8, label: 'Slower' },
  { rate: 1, label: 'Normal' },
  { rate: 1.2, label: 'Faster' },
];

export { spoken };

// Some browsers list their voices a moment after the page loads.
export function useVoices() {
  const [state, setState] = useState('checking');
  useEffect(() => {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (!synth || typeof window.SpeechSynthesisUtterance === 'undefined') { setState('none'); return undefined; }
    const check = () => { if (synth.getVoices().length) setState('ready'); };
    check();
    synth.addEventListener?.('voiceschanged', check);
    const t = setTimeout(() => setState((s) => (s === 'checking' ? (synth.getVoices().length ? 'ready' : 'none') : s)), 1500);
    return () => { clearTimeout(t); synth.removeEventListener?.('voiceschanged', check); };
  }, []);
  return state;
}

// Prefer a voice that runs on the device: some browsers also offer online
// voices, which send the text being read to the browser maker's service.
export function pickVoice(synth) {
  const en = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  const local = en.filter((v) => v.localService !== false);
  const pool = local.length ? local : en;
  return pool.find((v) => v.default) || pool.find((v) => /en[-_]us/i.test(v.lang)) || pool[0] || null;
}

export default function Listen({ passage }) {
  const found = useVoices();
  const [broken, setBroken] = useState(false);
  const voices = broken ? 'none' : found;
  const [status, setStatus] = useState('idle'); // idle | playing | paused | done
  const [part, setPart] = useState(0);
  const [rate, setRate] = useState(1);
  const run = useRef(0);
  const parts = passage.paragraphs.map(spoken);

  const stop = () => {
    run.current++;
    try { window.speechSynthesis?.cancel(); } catch { /* nothing to stop */ }
  };
  useEffect(() => () => stop(), []);

  // Read one paragraph at a time: long single utterances stop early in some
  // browsers, and paragraphs let the player resume where it was.
  const speakFrom = (i, r = rate) => {
    const synth = window.speechSynthesis;
    let voice = null;
    try { stop(); voice = pickVoice(synth); } catch { setBroken(true); return; }
    const me = run.current;
    const next = (k) => {
      if (me !== run.current) return;
      if (k >= parts.length) { setStatus('done'); setPart(0); return; }
      setPart(k);
      const u = new window.SpeechSynthesisUtterance(parts[k]);
      if (voice) u.voice = voice;
      u.rate = r;
      u.onend = () => next(k + 1);
      u.onerror = (e) => { if (me === run.current && e.error !== 'interrupted' && e.error !== 'canceled') setStatus('idle'); };
      synth.speak(u);
    };
    setStatus('playing');
    // If the browser refuses to speak, show the teacher fallback instead.
    try { next(i); } catch { setBroken(true); setStatus('idle'); }
  };

  const play = () => {
    if (status === 'paused') { try { window.speechSynthesis.resume(); } catch { setBroken(true); } setStatus('playing'); return; }
    speakFrom(status === 'done' ? 0 : part);
  };
  const pause = () => { try { window.speechSynthesis.pause(); } catch { setBroken(true); } setStatus('paused'); };
  const replay = () => speakFrom(0);
  const changeRate = (r) => {
    setRate(r);
    if (status === 'playing' || status === 'paused') speakFrom(part, r);
  };

  return (
    <section aria-label={`Listening: ${passage.title}`}>
      <div className="text-xs font-semibold uppercase tracking-wider text-ink/60">Listen</div>
      <h3 className="mt-1 font-display text-2xl font-bold">{passage.title}</h3>
      {passage.intro && <p className="mt-2 text-ink/80">{passage.intro}</p>}
      {voices === 'none' ? (
        <div role="alert" className="mt-4 rounded-xl border-2 border-amber-400 bg-amber-50 p-4">
          <p className="font-semibold">This browser cannot read aloud; ask your teacher to read the script.</p>
          <p className="mt-1 text-sm text-ink/70">Your teacher has the script in the answer key.</p>
        </div>
      ) : (
        <div className="mt-4 rounded-xl bg-paper p-4">
          <div className="flex flex-wrap items-center gap-2">
            {status === 'playing' ? (
              <button type="button" className="btn-primary btn-small min-w-[6.5rem]" onClick={pause}>❚❚ Pause</button>
            ) : (
              <button type="button" className="btn-primary btn-small min-w-[6.5rem]" disabled={voices !== 'ready'} onClick={play}>▶ {status === 'paused' ? 'Resume' : status === 'idle' && part === 0 ? 'Play' : status === 'done' ? 'Play again' : 'Play'}</button>
            )}
            <button type="button" className="btn-quiet btn-small" disabled={voices !== 'ready' || (status === 'idle' && part === 0)} onClick={replay}>↺ Start over</button>
            <label className="ml-auto flex items-center gap-2 text-sm">
              <span className="font-semibold">Speed</span>
              <select className="rounded-lg border-2 border-ink/15 bg-white px-2 py-1" value={rate} onChange={(e) => changeRate(Number(e.target.value))}>
                {SPEEDS.map((s) => <option key={s.rate} value={s.rate}>{s.label}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-3 h-2 rounded-full bg-ink/10" aria-hidden>
            <div className="h-2 rounded-full bg-ink transition-all" style={{ width: `${status === 'done' ? 100 : (part / parts.length) * 100}%` }} />
          </div>
          <p className="mt-2 text-sm text-ink/70" aria-live="polite">
            {voices === 'checking' ? 'Getting the voice ready…' : status === 'playing' ? `Playing part ${part + 1} of ${parts.length}` : status === 'paused' ? `Paused at part ${part + 1} of ${parts.length}` : status === 'done' ? 'Finished. You can listen again.' : 'Press Play to listen. You can listen as many times as you need.'}
          </p>
        </div>
      )}
      <p className="mt-4 text-sm text-ink/60">You will hear this; the words are not shown. You may take notes on paper.</p>
    </section>
  );
}

// The printed form: students listen to the teacher; the key has the script.
export function ListenPaper({ passage, mode }) {
  if (mode === 'key') {
    return (
      <article className="passage-key mb-4 rounded border-2 border-ink/60 p-4">
        <div className="text-xs font-semibold uppercase tracking-wider">Listening script: read this aloud to students</div>
        <h3 className="mt-1 font-display text-xl font-bold">{passage.title}</h3>
        <p className="mt-1 text-sm italic">Read it at a steady pace. Read it a second time if students ask; CAASPP lets students replay listening audio.</p>
        <div className="mt-3 space-y-2 leading-7">
          {passage.paragraphs.map((p, i) => <p key={i}>{spoken(p)}</p>)}
        </div>
      </article>
    );
  }
  return (
    <div className="listen-paper mb-4 rounded border-2 border-ink/70 p-4">
      <div className="text-xs font-semibold uppercase tracking-wider">Listen</div>
      <h3 className="mt-1 font-display text-xl font-bold">Listen to your teacher read: {passage.title}</h3>
      {passage.intro && <p className="mt-1">{passage.intro}</p>}
      <p className="mt-1 text-sm">You may take notes here while you listen.</p>
      <div className="mt-3 space-y-6">{Array.from({ length: 5 }, (_, i) => <div key={i} className="border-b border-ink/40" />)}</div>
    </div>
  );
}

// "Read to me" for kindergarten to grade 2: reads a question's text aloud
// with the same on-device voice as the listening player. Pictures are read
// as "picture of apples", never their count or value.
export function ReadAloud({ parts, what = 'question' }) {
  const voices = useVoices();
  const [on, setOn] = useState(false);
  const [broken, setBroken] = useState(false);
  const run = useRef(0);
  const text = (Array.isArray(parts) ? parts : [parts]).map(spoken).filter(Boolean);
  const stop = () => {
    run.current++;
    try { window.speechSynthesis?.cancel(); } catch { /* nothing to stop */ }
    setOn(false);
  };
  useEffect(() => () => { run.current++; try { window.speechSynthesis?.cancel(); } catch { /* nothing */ } }, []);
  const start = () => {
    const synth = window.speechSynthesis;
    try {
      synth.cancel();
      const voice = pickVoice(synth);
      const me = ++run.current;
      setOn(true);
      text.forEach((t, i) => {
        const u = new window.SpeechSynthesisUtterance(t);
        if (voice) u.voice = voice;
        u.rate = 0.9;
        if (i === text.length - 1) u.onend = () => { if (me === run.current) setOn(false); };
        u.onerror = () => { if (me === run.current) setOn(false); };
        synth.speak(u);
      });
    } catch { setBroken(true); setOn(false); }
  };
  if (voices === 'none' || broken) {
    return <p className="read-aloud mb-2 rounded-lg bg-amber-50 px-3 py-2 text-sm">This browser cannot read aloud; ask your teacher to read the {what}.</p>;
  }
  return (
    <button type="button" className="read-aloud btn-quiet btn-small mb-2 min-h-[2.75rem] text-base" disabled={voices !== 'ready'} onClick={on ? stop : start} aria-pressed={on}>
      <span aria-hidden>{on ? '■' : '🔊'}</span> {on ? 'Stop' : 'Read to me'}
    </button>
  );
}
