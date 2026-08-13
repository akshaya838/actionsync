import { useEffect, useState } from 'react';
import AppShell from '../components/AppShell';
import * as adminService from '../services/adminService';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    Promise.all([adminService.getUsers(q), adminService.getAllMeetings()])
      .then(([u, m]) => { setUsers(u); setMeetings(m); })
      .finally(() => setLoading(false));
  }
  useEffect(load, [q]);

  async function toggleActive(user) {
    await adminService.setUserStatus(user._id, !user.isActive);
    load();
  }

  return (
    <AppShell title="Admin" subtitle="Workspace-wide view — every meeting, every person">
      <div className="grid grid-4" style={{ marginBottom: 18 }}>
        <div className="card stat"><div className="num">{users.length}</div><div className="label">Total Users</div></div>
        <div className="card stat"><div className="num">{users.filter((u) => u.isActive).length}</div><div className="label">Active Users</div></div>
        <div className="card stat"><div className="num">{meetings.length}</div><div className="label">Total Meetings</div></div>
        <div className="card stat"><div className="num">{meetings.filter((m) => m.status === 'Live').length}</div><div className="label">Live Now</div></div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 15, marginBottom: 10 }}>User management</h3>
        <input placeholder="Search users…" value={q} onChange={(e) => setQ(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--line)', marginBottom: 12, width: 260 }} />
        {loading ? <p>Loading…</p> : (
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
                  <td>
                    <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={() => toggleActive(u)}>
                      {u.isActive ? '● Active' : '○ Deactivated'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AppShell>
  );
}
