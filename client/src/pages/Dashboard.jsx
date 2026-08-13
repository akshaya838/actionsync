import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import AppShell from '../components/AppShell';
import * as dashboardService from '../services/dashboardService';
import * as meetingService from '../services/meetingService';
import * as actionItemService from '../services/actionItemService';
import { useAuth } from '../context/AuthContext';
import { avatarColor } from '../utils/avatarColor';
import Icon from '../components/Icon';

const STATUS_COLORS = { Pending: '#8B90A3', 'In Progress': '#3454D1', Completed: '#1E8A5F', Overdue: '#E14B2A' };

function computeTrend(monthChartData) {
  if (monthChartData.length < 2) return null;
  const thisMonth = monthChartData[monthChartData.length - 1].count;
  const lastMonth = monthChartData[monthChartData.length - 2].count;
  if (lastMonth === 0) return null;
  const pct = Math.round(((thisMonth - lastMonth) / lastMonth) * 100);
  return { pct, up: pct >= 0 };
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [actionItems, setActionItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      dashboardService.getStats(),
      dashboardService.getActivity(),
      meetingService.getMeetings(),
      actionItemService.getActionItems(),
    ])
      .then(([statsData, activityData, meetingsData, itemsData]) => {
        setStats(statsData); setActivity(activityData); setMeetings(meetingsData); setActionItems(itemsData);
      })
      .catch(() => setError('Could not load dashboard data — is the backend running?'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <AppShell title="Dashboard"><p>Loading…</p></AppShell>;
  if (error) return <AppShell title="Dashboard"><div className="error-text">{error}</div></AppShell>;

  const recent = [...meetings].filter((m) => m.status === 'Completed').sort((a, b) => new Date(b.date) - new Date(a.date));
  const liveMeetings = meetings.filter((m) => m.status === 'Live');
  const upcomingDeadlines = actionItems.filter((a) => a.status !== 'Completed' && a.dueDate !== 'No deadline specified').slice(0, 5);

  const statusChartData = ['Pending', 'In Progress', 'Completed', 'Overdue']
    .map((status) => ({ name: status, value: actionItems.filter((a) => a.status === status).length }))
    .filter((d) => d.value > 0);
  const monthChartData = (activity?.meetingsByMonth || []).map((m) => ({ month: m._id, count: m.count }));
  const trend = computeTrend(monthChartData);
  const completionPct = actionItems.length
    ? Math.round((actionItems.filter((a) => a.status === 'Completed').length / actionItems.length) * 100)
    : 0;

  return (
    <AppShell title={`Good morning, ${user?.name}`} subtitle="Your workspace is ready to capture every important detail.">
      {liveMeetings.length > 0 && (
        <div className="live-card" style={{ marginBottom: 18 }}>
          {liveMeetings.map((m) => (
            <div key={m._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
              <div>
                <span className="live-pill"><span className="dot" />Live now</span>
                <h3 style={{ margin: '10px 0 4px', color: '#fff' }}>{m.title}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#AEB3CC', fontSize: 12.5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="users" size={13} /> {(m.participants || []).length} participants</span>
                  <span className="live-waveform"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></span>
                </div>
              </div>
              <Link className="btn btn-gradient" to={`/meetings/${m._id}/live`}>Join meeting →</Link>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        <div className="card stat" style={{ borderTop: 'none' }}>
          <div className="icon-circle blue"><Icon name="calendar" size={18} /></div>
          <div className="num">{stats.totalMeetings}</div>
          <div className="label">Total Meetings</div>
          {trend && <div className={`trend ${trend.up ? 'up' : 'down'}`}>{trend.up ? '↑' : '↓'} {Math.abs(trend.pct)}% from last month</div>}
        </div>
        <div className="card stat" style={{ borderTop: 'none' }}>
          <div className="icon-circle green"><Icon name="calendar" size={18} /></div>
          <div className="num">{stats.meetingsThisMonth}</div>
          <div className="label">This Month</div>
        </div>
        <div className="card stat" style={{ borderTop: 'none' }}>
          <div className="icon-circle gold"><Icon name="clock" size={18} /></div>
          <div className="num">{stats.pendingActions}</div>
          <div className="label">Pending Actions</div>
        </div>
        <div className="card stat" style={{ borderTop: 'none' }}>
          <div className="icon-circle live"><Icon name="check-circle" size={18} /></div>
          <div className="num">{completionPct}%</div>
          <div className="label">Completion Rate</div>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 20, alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Meetings over time</h3>
          {monthChartData.length ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthChartData}>
                <XAxis dataKey="month" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#3454D1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="empty">No meetings yet.</p>}
        </div>
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Action items by status</h3>
          {statusChartData.length ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                  {statusChartData.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name]} />)}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="empty">No action items yet.</p>}
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div>
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Recent AI summaries</h3>
          <div className="grid grid-3">
            {recent.slice(0, 3).map((m) => (
              <Link to={`/meetings/${m._id}/summary`} className="summary-card" key={m._id} style={{ display: 'block' }}>
                <div className="summary-icon"><Icon name="file-text" size={16} /></div>
                <b style={{ fontSize: 13.5, display: 'block' }}>{m.title}</b>
                <div style={{ fontSize: 11, color: 'var(--ink-faint)', margin: '4px 0 8px' }}>
                  {new Date(m.date).toLocaleDateString()} · {m.duration || '—'}
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
                  {(m.aiSummary || 'No summary yet.').slice(0, 90)}{m.aiSummary?.length > 90 ? '…' : ''}
                </p>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  {(m.participants || []).slice(0, 3).map((p) => (
                    <span key={p} className="avatar-bubble" style={{ background: avatarColor(p) }}>{p.slice(0, 1).toUpperCase()}</span>
                  ))}
                </div>
              </Link>
            ))}
            {!recent.length && (
              <div className="empty" style={{ gridColumn: '1/-1' }}>
                No meetings yet.<br /><Link to="/meetings/new" className="btn btn-primary" style={{ marginTop: 10 }}>Start your first meeting →</Link>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Upcoming deadlines</h3>
          {upcomingDeadlines.length ? upcomingDeadlines.map((a) => (
            <div className="list-row" key={a._id}>
              <span>{a.title}</span>
              <span className={`tag tag-${a.priority}`}>{a.dueDate}</span>
            </div>
          )) : <div className="empty">You're all caught up <Icon name="check-circle" size={14} style={{ color: 'var(--success)' }} /></div>}
        </div>
      </div>
    </AppShell>
  );
}