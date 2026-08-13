import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ email, password });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed — check your email and password.');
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
            <h1>Never lose the outcome of a meeting again.</h1>
            <p>Live transcription, AI meeting notes, and action tracking — all in one place.</p>
          </div>
          <div className="tag">Speak · Sync · Act</div>
        </div>
        <div className="auth-panel">
          <form onSubmit={handleSubmit}>
            <h2 style={{ fontSize: 22, marginBottom: 4 }}>Log in</h2>
            <p style={{ color: 'var(--ink-faint)', fontSize: 12.5, marginBottom: 18 }}>
              Only the seeded Admin account can log in with role Admin — this form logs in with
              whatever role your account was created with.
            </p>
            <div className="field">
              <label>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="error-text">{error}</div>
            <button className="btn btn-primary" style={{ width: '100%', marginTop: 6 }} disabled={loading}>
              {loading ? 'Logging in…' : 'Log in →'}
            </button>
            <p style={{ fontSize: 13, marginTop: 14, textAlign: 'center' }}>
              New here? <Link to="/register">Create an account</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
