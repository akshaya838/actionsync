import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import * as notificationService from '../services/notificationService';

export default function AppShell({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [search, setSearch] = useState('');
  const panelRef = useRef(null);

  useEffect(() => {
    notificationService.getNotifications().then(setNotifications).catch(() => {});
  }, []);

  useEffect(() => {
    function onClickOutside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) setShowNotifs(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  async function toggleNotifs() {
    const opening = !showNotifs;
    setShowNotifs(opening);
    if (opening && notifications.some((n) => !n.isRead)) {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    }
  }

  function handleSearch(e) {
    e.preventDefault();
    if (search.trim()) navigate(`/meetings?q=${encodeURIComponent(search.trim())}`);
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: 'home' },
    { to: '/meetings', label: 'Meetings', icon: 'calendar' },
    { to: '/action-items', label: 'Action Items', icon: 'check' },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ];
  if (user?.role === 'Admin') links.push({ to: '/admin', label: 'Admin', icon: 'settings' });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="wave-icon" style={{ color: '#7C93F5' }}><i /><i /><i /><i /></span>ActionSync
        </div>
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name={l.icon} size={16} />{l.label}
          </NavLink>
        ))}
        <button className="logout" onClick={handleLogout}>Log out</button>
      </aside>
      <main className="main">
        <div className="topbar">
          <div>
            <h2 style={{ fontSize: 22 }}>{title}</h2>
            {subtitle && <div style={{ color: 'var(--ink-faint)', fontSize: 13 }}>{subtitle}</div>}
          </div>
          <form className="topbar-search" onSubmit={handleSearch}>
            <Icon name="search" size={15} style={{ color: 'var(--ink-faint)' }} />
            <input placeholder="Search meetings…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </form>
          <div className="topbar-actions" ref={panelRef} style={{ position: 'relative' }}>
            <button className="bell-btn" onClick={toggleNotifs}>
              <Icon name="bell" size={17} />{unreadCount > 0 && <span className="bell-dot" />}
            </button>
            {showNotifs && (
              <div className="notif-dropdown">
                {notifications.length ? notifications.slice(0, 12).map((n) => (
                  <div className="notif-item" key={n._id}><b>{n.title}</b><span>{n.message}</span></div>
                )) : <div className="notif-item">No notifications yet.</div>}
              </div>
            )}
            <NavLink to="/meetings/new" className="btn btn-gradient">+ New Meeting</NavLink>
            <span style={{ fontSize: 13, color: 'var(--ink-faint)' }}>
              {user?.name} · <span style={{ color: 'var(--signal)' }}>{user?.role}</span>
            </span>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}