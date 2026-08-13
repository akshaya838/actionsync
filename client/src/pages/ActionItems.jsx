import { useEffect, useState } from 'react';
import AppShell from '../components/AppShell';
import * as actionItemService from '../services/actionItemService';
import * as meetingService from '../services/meetingService';

const COLUMNS = ['Pending', 'In Progress', 'Completed'];

export default function ActionItems() {
  const [items, setItems] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', assignedTo: '', dueDate: '', priority: 'Medium', meeting: '' });
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    Promise.all([actionItemService.getActionItems(), meetingService.getMeetings()])
      .then(([a, m]) => { setItems(a); setMeetings(m); if (m[0]) setForm((f) => ({ ...f, meeting: m[0]._id })); })
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function handleChangeStatus(id, status) {
    await actionItemService.updateActionItem(id, { status });
    load();
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    if (!form.meeting) { setError('Create a meeting first — every action item must belong to one.'); return; }
    try {
      await actionItemService.createActionItem({
        title: form.title, assignedTo: form.assignedTo || 'Unassigned',
        dueDate: form.dueDate || 'No deadline specified', priority: form.priority, meeting: form.meeting,
      });
      setForm((f) => ({ ...f, title: '', assignedTo: '', dueDate: '' }));
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create the task.');
    }
  }

  return (
    <AppShell title="Action Items" subtitle="Track every task ActionSync detected or you created">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>+ New action item</button>
      </div>

      {showForm && (
        <form className="card" style={{ marginBottom: 16, maxWidth: 480 }} onSubmit={handleCreate}>
          <div className="field"><label>Task</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div className="field"><label>Meeting</label>
            <select value={form.meeting} onChange={(e) => setForm({ ...form, meeting: e.target.value })}>
              {meetings.map((m) => <option key={m._id} value={m._id}>{m.title}</option>)}
            </select></div>
          <div className="field"><label>Assigned to</label>
            <input value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} placeholder="Unassigned" /></div>
          <div className="field"><label>Due date</label>
            <input value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} placeholder="e.g. Friday" /></div>
          <div className="field"><label>Priority</label>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
            </select></div>
          <div className="error-text">{error}</div>
          <button className="btn btn-primary">Create task</button>
        </form>
      )}

      {loading ? <p>Loading…</p> : (
        <div className="grid grid-3">
          {COLUMNS.map((col) => (
            <div key={col} className="card" style={{ background: 'var(--paper)' }}>
              <h3 style={{ fontSize: 12, textTransform: 'uppercase', color: 'var(--ink-soft)' }}>
                {col} <span style={{ color: 'var(--ink-faint)' }}>({items.filter((i) => i.status === col).length})</span>
              </h3>
              {items.filter((i) => i.status === col).map((item) => (
                <div className="card" key={item._id} style={{ marginTop: 8, borderLeft: `3px solid ${item.priority === 'High' || item.priority === 'Critical' ? 'var(--live)' : item.priority === 'Low' ? 'var(--success)' : 'var(--gold)'}` }}>
                  <b style={{ fontSize: 13.5 }}>{item.title}</b>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-faint)', margin: '4px 0' }}>{item.assignedTo} · {item.dueDate}</div>
                  <select value={item.status} onChange={(e) => handleChangeStatus(item._id, e.target.value)} style={{ fontSize: 11.5, padding: 3 }}>
                    {COLUMNS.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              ))}
              {!items.filter((i) => i.status === col).length && <p style={{ color: 'var(--ink-faint)', fontSize: 12.5 }}>Nothing here.</p>}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
