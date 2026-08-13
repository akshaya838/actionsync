import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Self-registration only ever creates Member or Organizer accounts (spec section 20)
// — Admin is deliberately not selectable here; it's a single account seeded directly
// into MongoDB. The server enforces this too (authController.js rejects role:'Admin').
export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Member' });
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
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-split">
        <div className="auth-hero">
          <div className="brand">
            <span className="wave-icon"><i /><i /><i /><i /></span>ActionSync
          </div>
          <div>
            <h1>Join your team's workspace.</h1>
            <p>Create an account to join meetings, get assigned action items, and see AI-generated minutes.</p>
          </div>
          <div className="tag">Speak · Sync · Act</div>
        </div>
        <div className="auth-panel">
          <form onSubmit={handleSubmit}>
            <h2 style={{ fontSize: 22, marginBottom: 4 }}>Create your account</h2>
            <p style={{ color: 'var(--ink-faint)', fontSize: 12.5, marginBottom: 16 }}>
              Admin access is restricted to a single administrator account and isn't available here.
            </p>
            <div className="field">
              <label>Name</label>
              <input value={form.name} onChange={update('name')} required />
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" value={form.email} onChange={update('email')} required />
            </div>
            <div className="field">
              <label>Password</label>
              <input type="password" value={form.password} onChange={update('password')} minLength={6} required />
            </div>
            <div className="field">
              <label>Role</label>
              <select value={form.role} onChange={update('role')}>
                <option value="Member">Member — join meetings, track assigned tasks</option>
                <option value="Organizer">Organizer — create and run meetings</option>
              </select>
            </div>
            <div className="error-text">{error}</div>
            <button className="btn btn-primary" style={{ width: '100%', marginTop: 6 }} disabled={loading}>
              {loading ? 'Creating account…' : 'Create account →'}
            </button>
            <p style={{ fontSize: 13, marginTop: 14, textAlign: 'center' }}>
              Already have an account? <Link to="/login">Log in</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
