import AppShell from '../components/AppShell';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user } = useAuth();
  return (
    <AppShell title="Profile" subtitle="Your ActionSync account">
      <div className="card" style={{ maxWidth: 420 }}>
        <div className="list-row"><span>Name</span><b>{user?.name}</b></div>
        <div className="list-row"><span>Email</span><b>{user?.email}</b></div>
        <div className="list-row"><span>Role</span><span className="tag tag-medium">{user?.role}</span></div>
      </div>
    </AppShell>
  );
}
