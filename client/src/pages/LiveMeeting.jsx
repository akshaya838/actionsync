import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import * as meetingService from '../services/meetingService';
import * as aiService from '../services/aiService';
import { useAuth } from '../context/AuthContext';
import AppShell from '../components/AppShell';
import RecordingIndicator from '../components/RecordingIndicator';
import { avatarColor } from '../utils/avatarColor';

// Common Indian regional languages the Web Speech API (Google's recognition
// service, under Chrome) genuinely supports. This is a real, selectable feature —
// NOT automatic detection. The browser has no ability to figure out mid-conversation
// which language is being spoken; you tell it in advance which one to listen for.
const LANGUAGES = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'ta-IN', label: 'தமிழ் — Tamil' },
  { code: 'hi-IN', label: 'हिन्दी — Hindi' },
  { code: 'te-IN', label: 'తెలుగు — Telugu' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ — Kannada' },
  { code: 'ml-IN', label: 'മലയാളം — Malayalam' },
  { code: 'bn-IN', label: 'বাংলা — Bengali' },
  { code: 'mr-IN', label: 'मराठी — Marathi' },
  { code: 'gu-IN', label: 'ગુજરાતી — Gujarati' },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ — Punjabi' },
  { code: 'ur-IN', label: 'اردو — Urdu' },
];

const DEMO_SCRIPT = [
  'Today we discussed the ActionSync project.',
  'Akshaya will complete the dashboard by Friday.',
  'Priya will prepare the database schema by Wednesday.',
  'We decided to use MongoDB for the database.',
  "I'll handle the deployment configuration.",
];

export default function LiveMeeting() {
  const { id: meetingId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [lang, setLang] = useState('en-IN');
  const speech = useSpeechRecognition(lang);
  const [insights, setInsights] = useState(null);
  const [status, setStatus] = useState('recording');
  const [ending, setEnding] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [localSegments, setLocalSegments] = useState([]);
  const [demoRunning, setDemoRunning] = useState(false);
  const lastSyncedCount = useRef(0);

  useEffect(() => {
    const newOnes = speech.segments.slice(lastSyncedCount.current);
    if (!newOnes.length) return;
    lastSyncedCount.current = speech.segments.length;
    newOnes.forEach(async (seg) => {
      setLocalSegments((prev) => [...prev, { id: seg.id, text: seg.text }]);
      try {
        await meetingService.appendTranscript(meetingId, { text: seg.text, type: 'final', participantName: user?.name });
        setSyncError('');
      } catch (err) {
        setSyncError('Could not save this line to the server — check the backend is running and reachable.');
      }
    });
  }, [speech.segments, meetingId, user]);

  useEffect(() => {
    const interval = setInterval(runAnalysis, 20000);
    return () => clearInterval(interval);
  }, [meetingId]);

  async function runAnalysis() {
    const result = await aiService.analyzeTranscript(meetingId);
    if (result.updated) setInsights(result.insights);
  }

  async function runDemoTranscript() {
    setDemoRunning(true);
    setSyncError('');
    for (const line of DEMO_SCRIPT) {
      setLocalSegments((prev) => [...prev, { id: crypto.randomUUID(), text: line }]);
      try {
        await meetingService.appendTranscript(meetingId, { text: line, type: 'final', participantName: user?.name });
      } catch (err) {
        setSyncError('Could not reach the backend — check it is running on the expected port.');
        setDemoRunning(false);
        return;
      }
      await new Promise((r) => setTimeout(r, 700));
    }
    await runAnalysis();
    setDemoRunning(false);
  }

  async function handleEndMeeting() {
    speech.stop();
    setStatus('stopped');
    setEnding(true);
    await meetingService.finalizeMeeting(meetingId);
    navigate(`/meetings/${meetingId}/summary`);
  }

  const ERROR_MESSAGES = {
    'not-allowed': 'Microphone access was denied. Please allow microphone access in your browser settings and try again.',
    'service-not-allowed': 'Microphone access was denied. Please allow microphone access in your browser settings and try again.',
    'audio-capture': 'No microphone was found. Please connect a microphone and try again.',
    'no-speech': "Didn't catch any speech — try again, or check your microphone is picking up sound.",
    'network': 'A network error interrupted speech recognition. Try again.',
    'language-not-supported': 'This browser build does not support the selected language.',
  };

  return (
    <AppShell title="Live Meeting" subtitle={`Logged in as ${user?.name}`}>
      {!speech.isSupported && (
        <div className="card" style={{ borderLeft: '3px solid var(--gold)', marginBottom: 14 }}>
          Live transcription is not supported in this browser. Use "Run demo transcript" below to see
          the real AI pipeline run, or switch to Chrome for live microphone capture.
        </div>
      )}
      {speech.error && (
        <div className="card error-text" style={{ borderLeft: '3px solid var(--live)', marginBottom: 14 }}>
          {ERROR_MESSAGES[speech.error] || `Speech recognition error: ${speech.error}`}
        </div>
      )}
      {syncError && (
        <div className="card error-text" style={{ borderLeft: '3px solid var(--live)', marginBottom: 14 }}>
          {syncError}
        </div>
      )}

      <div className="card" style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <RecordingIndicator status={status} />
          {speech.isListening && <span className="live-waveform" style={{ color: 'var(--live)' }}><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></span>}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            disabled={speech.isListening}
            title="Select the language being spoken before starting — this isn't auto-detected"
            style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid var(--line)', fontSize: 13 }}
          >
            {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          {speech.isSupported && (
            speech.isListening ? (
              <button className="btn btn-ghost" onClick={speech.stop}>⏸ Stop microphone</button>
            ) : (
              <button className="btn btn-live" onClick={speech.start}>🎙 Start microphone</button>
            )
          )}
          <button className="btn btn-ghost" onClick={runDemoTranscript} disabled={demoRunning}>
            {demoRunning ? '⏳ Running demo…' : '▶ Run demo transcript'}
          </button>
        </div>
      </div>
      <p style={{ fontSize: 12, color: 'var(--ink-faint)', marginTop: -8, marginBottom: 14 }}>
        Pick the language before starting — the browser listens for one language at a time, it doesn't auto-detect mid-conversation.
      </p>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h4 style={{ fontSize: 12, textTransform: 'uppercase', color: 'var(--ink-faint)' }}>
            Live transcript — speaker identification unavailable
          </h4>
          {localSegments.map((s) => (
            <div key={s.id} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' }}>
              <span className="avatar-bubble" style={{ background: avatarColor(user?.name) }}>{(user?.name || '?').slice(0, 1).toUpperCase()}</span>
              <div className="transcript-line" style={{ margin: 0, flex: 1 }}><b>{user?.name}</b> — {s.text}</div>
            </div>
          ))}
          {speech.interimTranscript && <p className="interim">{speech.interimTranscript}</p>}
          {!localSegments.length && !speech.isListening && (
            <p style={{ color: 'var(--ink-faint)' }}>Pick a language, click "Start microphone," and allow access when your browser asks — or try "Run demo transcript" to see the pipeline without a mic.</p>
          )}
          {!localSegments.length && speech.isListening && (
            <p style={{ color: 'var(--ink-faint)' }}>Listening…</p>
          )}
        </div>
        <div className="card">
          <h4 style={{ fontSize: 12, textTransform: 'uppercase', color: 'var(--ink-faint)' }}>AI meeting notes</h4>
          {insights ? (
            <>
              <p>{insights.summary}</p>
              {insights.decisions?.length > 0 && (
                <><b style={{ fontSize: 12 }}>Decisions</b><ul>{insights.decisions.map((d, i) => <li key={i}>{d}</li>)}</ul></>
              )}
              <b style={{ fontSize: 12 }}>Action items</b>
              <ul>{insights.actionItems.map((a, i) => (
                <li key={i}>{a.task} → {a.assignee} → {a.dueDate}</li>
              ))}</ul>
              {!insights.actionItems.length && <p style={{ color: 'var(--ink-faint)' }}>None detected yet.</p>}
            </>
          ) : <p style={{ color: 'var(--ink-faint)' }}>Waiting for enough conversation to analyze…</p>}
        </div>
      </div>
      <button className="btn btn-live" style={{ marginTop: 16 }} onClick={handleEndMeeting} disabled={ending}>
        {ending ? 'Ending — analyzing conversation…' : 'End Meeting'}
      </button>
    </AppShell>
  );
}
