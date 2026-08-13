import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AppShell from '../components/AppShell';
import * as meetingService from '../services/meetingService';
import { avatarColor } from '../utils/avatarColor';

export default function Meetings() {
  const [searchParams] = useSearchParams();
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');

  function load() {
    setLoading(true);
    meetingService.getMeetings().then(setMeetings).finally(() => setLoading(false));
  }
  useEffect(load, []);
  useEffect(() => { setSearch(searchParams.get('q') || ''); }, [searchParams]);

  const filtered = meetings.filter((m) =>
    m.title.toLowerCase().includes(search.toLowerCase()) ||
    (m.aiSummary || '').toLowerCase().includes(search.toLowerCase()) ||
    (m.participants || []).some((p) => p.toLowerCase().includes(search.toLowerCase()))
  );

  async function handleJoin(e) {
    e.preventDefault();
    setJoinError('');
    const code = joinCode.trim().toUpperCase();
    const match = meetings.find((m) => m.code === code && m.status === 'Live');
    if (!match) { setJoinError("No live meeting found with that ID."); return; }
    window.location.href = `/meetings/${match._id}/live`;
  }

  return (
    <AppShell title="Meetings" subtitle="Every meeting you can see, and every one you can join">
      <div className="grid grid-2" style={{ marginBottom: 16, alignItems: 'start' }}>
        <input placeholder="Search meetings…" value={search} onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: 20, border: '1px solid var(--line)' }} />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <form onSubmit={handleJoin} style={{ display: 'flex', gap: 8 }}>
            <input placeholder="Meeting ID (ASX-XXXXX)" value={joinCode} onChange={(e) => setJoinCode(e.target.value)}
              style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--line)' }} />
            <button className="btn btn-ghost">Join by ID</button>
          </form>
          <Link className="btn btn-primary" to="/meetings/new">+ New meeting</Link>
        </div>
      </div>
      {joinError && <div className="error-text" style={{ marginBottom: 10 }}>{joinError}</div>}

      {loading ? <p>Loading…</p> : (
        <div className="grid grid-3">
          {filtered.length ? filtered.map((m) => (
            <div className="card" key={m._id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <h3 style={{ fontSize: 16 }}>{m.title}</h3>
                {m.status === 'Live' && <span className="tag tag-high">🔴 Live</span>}
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-faint)', margin: '6px 0 12px' }}>
                {new Date(m.date).toLocaleDateString()} · {m.meetingType} · {m.code}
              </div>
              <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{m.aiSummary || 'No AI summary generated yet.'}</p>
              {(m.participants || []).length > 0 && (
                <div style={{ display: 'flex', gap: 6, margin: '10px 0 2px' }}>
                  {m.participants.slice(0, 4).map((p) => (
                    <span key={p} className="avatar-bubble" style={{ background: avatarColor(p) }} title={p}>{p.slice(0, 1).toUpperCase()}</span>
                  ))}
                </div>
              )}
              <Link className="btn btn-ghost" style={{ marginTop: 10 }}
                to={m.status === 'Live' ? `/meetings/${m._id}/live` : `/meetings/${m._id}/summary`}>
                {m.status === 'Live' ? 'Join meeting →' : 'View minutes →'}
              </Link>
            </div>
          )) : <div className="empty">No meetings match. <Link to="/meetings/new">Start one →</Link></div>}
        </div>
      )}
    </AppShell>
  );
}
