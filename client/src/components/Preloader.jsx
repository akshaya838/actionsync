import { useEffect, useState } from 'react';

// Ported from the standalone actionsync.html demo: same waveform animation,
// same timing (1.9s hold + 0.65s fade), same cycling status text — so the app
// opens with the same feel whether you're looking at the static demo or the
// real React client talking to the real backend.
const STATUSES = ['Calibrating microphone input…', 'Warming up the analysis engine…', 'Loading your workspace…'];

export default function Preloader({ onDone }) {
  const [statusIndex, setStatusIndex] = useState(0);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const statusTimer = setInterval(() => setStatusIndex((i) => (i + 1) % STATUSES.length), 700);
    const holdTimer = setTimeout(() => {
      clearInterval(statusTimer);
      setGone(true);
      setTimeout(onDone, 650);
    }, 1900);
    return () => { clearInterval(statusTimer); clearTimeout(holdTimer); };
  }, [onDone]);

  return (
    <div id="preloader" className={gone ? 'gone' : ''}>
      <div className="pre-wave"><i /><i /><i /><i /><i /><i /><i /><i /></div>
      <div className="pre-word">ActionSync</div>
      <div className="pre-tag">Speak · Sync · Act</div>
      <div className="pre-status">{STATUSES[statusIndex]}</div>
    </div>
  );
}
