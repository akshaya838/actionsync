import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell from '../components/AppShell';
import * as meetingService from '../services/meetingService';

export default function CreateMeeting() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', meetingType: 'General', mode: 'individual', agenda: '', participants: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const meeting = await meetingService.createMeeting({
        title: form.title,
        meetingType: form.meetingType,
        mode: form.mode,
        agenda: form.agenda,
        participants: form.participants.split(',').map((p) => p.trim()).filter(Boolean),
      });
      navigate(`/meetings/${meeting._id}/live`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create the meeting.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell title="New meeting" subtitle="Set it up, then go live">
      <form className="card" style={{ maxWidth: 480 }} onSubmit={handleSubmit}>
        <div className="field">
          <label>Meeting title</label>
          <input value={form.title} onChange={update('title')} required placeholder="e.g. Sprint Planning" />
        </div>
        <div className="field">
          <label>Meeting type</label>
          <select value={form.meetingType} onChange={update('meetingType')}>
            <option>Project Planning</option><option>Standup</option><option>Client Call</option>
            <option>Review</option><option>General</option>
          </select>
        </div>
        <div className="field">
          <label>Meeting mode</label>
          <select value={form.mode} onChange={update('mode')}>
            <option value="individual">Individual devices — everyone joins on their own device</option>
            <option value="shared">Shared device — one mic for the room, transcript unattributed</option>
          </select>
        </div>
        <div className="field">
          <label>Participants (comma separated)</label>
          <input value={form.participants} onChange={update('participants')} placeholder="e.g. Priya, Ravi" />
        </div>
        <div className="field">
          <label>Agenda (optional)</label>
          <textarea rows={2} value={form.agenda} onChange={update('agenda')} />
        </div>
        <div className="error-text">{error}</div>
        <button className="btn btn-live" disabled={loading}>{loading ? 'Creating…' : '🎙 Create & start meeting'}</button>
      </form>
    </AppShell>
  );
}
