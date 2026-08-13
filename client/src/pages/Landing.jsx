import { Link } from 'react-router-dom';
import Icon from '../components/Icon';

const FEATURES = [
  { icon: 'mic', color: 'blue', title: 'Live transcription', desc: 'Speak naturally and watch your words appear in real time — supports English and regional languages including Tamil, Hindi, and Telugu.' },
  { icon: 'sparkle', color: 'gold', title: 'AI meeting notes', desc: 'Every meeting is automatically summarized, with decisions and discussion points pulled straight from what was actually said — nothing invented.' },
  { icon: 'check', color: 'green', title: 'Action item tracking', desc: 'Tasks are detected from the conversation, assigned to whoever said them, and tracked on a real Pending → In Progress → Completed board.' },
  { icon: 'users', color: 'blue', title: 'Role-based workspace', desc: 'Organizers run meetings, Members track what\'s assigned to them, Admins see the whole workspace — each with their own view.' },
  { icon: 'lock', color: 'green', title: 'Explainable, not a black box', desc: 'Meeting analysis runs on transparent rule-based pattern matching — every summary and action item traces back to an exact sentence.' },
  { icon: 'bar-chart', color: 'gold', title: 'Real analytics', desc: 'Track meetings over time and action-item completion rate from your own workspace data — no vanity metrics.' },
];

const STEPS = [
  { title: 'Start a meeting', desc: 'Create one in seconds — pick individual or shared device mode.' },
  { title: 'Speak naturally', desc: 'Your words are transcribed live, right in the browser.' },
  { title: 'AI analyzes', desc: 'Decisions and action items are extracted as you talk.' },
  { title: 'Get your minutes', desc: 'End the meeting and get a complete, shareable summary.' },
];

export default function Landing() {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <div className="brand"><span className="wave-icon" style={{ color: '#3454D1' }}><i /><i /><i /><i /></span>ActionSync</div>
        <div className="landing-nav-actions">
          <Link className="btn btn-ghost" to="/login">Log in</Link>
          <Link className="btn btn-primary" to="/register">Get started</Link>
        </div>
      </nav>

      <header className="landing-hero">
        <div className="landing-hero-inner">
          <span className="landing-eyebrow">Speak · Sync · Act</span>
          <h1>Never lose the outcome of a meeting again.</h1>
          <p>ActionSync listens while you talk, transcribes it live, and turns the conversation into a summary, decisions, and action items — automatically.</p>
          <div className="landing-hero-actions">
            <Link className="btn btn-gradient" to="/register" style={{ padding: '12px 22px' }}>Create your workspace →</Link>
            <Link className="btn btn-ghost" to="/login" style={{ padding: '12px 22px', background: 'transparent', color: '#fff', borderColor: '#3A3F55' }}>Log in</Link>
          </div>
          <div className="landing-hero-note">No credit card. No AI API key required to run it yourself.</div>
        </div>
      </header>

      <section className="landing-section">
        <h2>Everything a meeting assistant should do</h2>
        <p className="lead">Built as a real, working MERN application — not a mockup.</p>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.title}>
              <div className={`feature-icon icon-circle ${f.color}`} style={{ margin: '0 0 16px' }}><Icon name={f.icon} size={20} /></div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section" style={{ paddingTop: 0 }}>
        <h2>How it works</h2>
        <p className="lead">From first click to finished minutes, in one flow.</p>
        <div className="steps-row">
          {STEPS.map((s, i) => (
            <div className="step-card" key={s.title}>
              <div className="step-num">{i + 1}</div>
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <div className="landing-cta-inner">
          <h2>Ready to run your next meeting differently?</h2>
          <p>Create a free workspace as an Organizer or Member in seconds.</p>
          <Link className="btn btn-gradient" to="/register" style={{ padding: '12px 24px' }}>Create your workspace →</Link>
        </div>
      </section>

      <footer className="landing-footer">
        ActionSync — a college project built as a working MERN application.
      </footer>
    </div>
  );
}