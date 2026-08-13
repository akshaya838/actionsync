import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import AppShell from '../components/AppShell';
import * as meetingService from '../services/meetingService';
import * as actionItemService from '../services/actionItemService';

export default function MeetingSummary() {
  const { id } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [actionItems, setActionItems] = useState([]);
  const [showTranscript, setShowTranscript] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([meetingService.getMeeting(id), actionItemService.getActionItems({ meeting: id })])
      .then(([m, items]) => { setMeeting(m); setActionItems(items); })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <AppShell title="Meeting Minutes"><p>Loading…</p></AppShell>;
  if (!meeting) return <AppShell title="Meeting Minutes"><p>Meeting not found.</p></AppShell>;

  return (
    <AppShell title={meeting.title} subtitle={`${new Date(meeting.date).toLocaleDateString()} · ${meeting.duration || '—'} · ${meeting.code}`}>
      <div className="card" style={{ marginBottom: 14, borderLeft: '3px solid var(--signal)' }}>
        <h3 style={{ fontSize: 13, textTransform: 'uppercase', color: 'var(--signal-ink)' }}>Executive summary</h3>
        <p>{meeting.aiSummary || 'No summary generated yet.'}</p>
      </div>

      {meeting.topics?.length > 0 && (
        <div className="card" style={{ marginBottom: 14 }}>
          <h3 style={{ fontSize: 13, textTransform: 'uppercase', color: 'var(--signal-ink)' }}>Topics</h3>
          {meeting.topics.map((t) => <span key={t} className="tag tag-medium" style={{ marginRight: 6 }}>{t}</span>)}
        </div>
      )}

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ fontSize: 13, textTransform: 'uppercase', color: 'var(--signal-ink)' }}>Discussion points</h3>
          <ul>{(meeting.discussionPoints || []).map((p, i) => <li key={i}>{p}</li>)}</ul>
          {!meeting.discussionPoints?.length && <p style={{ color: 'var(--ink-faint)' }}>None recorded.</p>}
        </div>
        <div className="card">
          <h3 style={{ fontSize: 13, textTransform: 'uppercase', color: 'var(--signal-ink)' }}>Decisions</h3>
          <ul>{(meeting.decisions || []).map((d, i) => <li key={i}>{d}</li>)}</ul>
          {!meeting.decisions?.length && <p style={{ color: 'var(--ink-faint)' }}>None recorded.</p>}
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3 style={{ fontSize: 13, textTransform: 'uppercase', color: 'var(--signal-ink)' }}>Action items</h3>
        <table>
          <thead><tr><th>Task</th><th>Assignee</th><th>Priority</th><th>Due</th><th>Status</th></tr></thead>
          <tbody>
            {actionItems.length ? actionItems.map((a) => (
              <tr key={a._id}>
                <td>{a.title}</td><td>{a.assignedTo}</td>
                <td><span className={`tag tag-${a.priority}`}>{a.priority}</span></td>
                <td>{a.dueDate}</td>
                <td><span className={`tag tag-${a.status.replace(' ', '')}`}>{a.status}</span></td>
              </tr>
            )) : <tr><td colSpan={5} style={{ color: 'var(--ink-faint)' }}>No action items for this meeting yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <span style={{ color: 'var(--signal)', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}
          onClick={() => setShowTranscript((v) => !v)}>
          {showTranscript ? '▾ Hide' : '▸ Show'} full transcript ({meeting.transcript?.length || 0} lines)
        </span>
        {showTranscript && (
          <div style={{ marginTop: 10 }}>
            {(meeting.transcript || []).map((t, i) => (
              <div className="transcript-line" key={i}><b>{t.participantName}</b> — {t.text}</div>
            ))}
          </div>
        )}
      </div>

      <Link className="btn btn-ghost" to="/meetings" style={{ marginTop: 16, display: 'inline-block' }}>← Back to meetings</Link>
    </AppShell>
  );
}
