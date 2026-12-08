import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icon, { LogoMark } from '../components/Icon.jsx';
import { API_URL } from '../utils/helpers.js';

// Seeded demo accounts (see backend/seed/seed.js): one click fills the form
const DEMO_PASSWORD = 'Medislot@123';
const DEMO_ACCOUNTS = [
  { label: 'Patient', email: '24cs050@charusat.edu.in' },
  { label: 'Patient 2', email: 'vivekmaheshwari11@gmail.com' },
  { label: 'Doctor', email: '24cs069@charusat.edu.in' },
];

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  // Already signed in -> go straight to the app
  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const switchMode = (next) => {
    setMode(next);
    setMessage({ type: '', text: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    setSubmitting(true);
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const body = mode === 'login' ? { email: form.email, password: form.password } : form;
      const res = await fetch(`${API_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.errors?.[0] || data.message || 'Request failed');

      if (mode === 'register') {
        setMode('login');
        setMessage({ type: 'ok', text: 'Account created. Please log in.' });
        return;
      }
      login({ user: data.user, token: data.token });
      navigate(data.user.role === 'doctor' ? '/doctor' : '/my-appointments');
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Unable to reach the server' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-hero">
        <div className="hero-brand">
          <LogoMark size={40} />
          <span>
            Medi<b>Slot</b>
          </span>
        </div>
        <h1>Your clinic visit, booked in under a minute.</h1>
        <p>Pick a doctor, choose a slot, and track every appointment from one place. No more phone queues.</p>
        <ul className="hero-points">
          <li>
            <Icon name="shield" /> One doctor, one patient per slot. No double bookings.
          </li>
          <li>
            <Icon name="video" /> Video visits at 20% off the consultation fee.
          </li>
          <li>
            <Icon name="bolt" /> Doctor list loads instantly, even in the morning rush.
          </li>
        </ul>
      </aside>

      <section className="auth-panel">
        <div className="auth-box">
          <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="muted">
            {mode === 'login' ? 'Log in to book and manage your appointments.' : 'Register as a patient. It takes a minute.'}
          </p>

          <form onSubmit={handleSubmit} className="form">
            {mode === 'register' && (
              <div className="field-row">
                <label>
                  Full name
                  <input name="name" value={form.name} onChange={handleChange} placeholder="Your name" required />
                </label>
                <label>
                  Phone
                  <input name="phone" value={form.phone} onChange={handleChange} placeholder="10 digits" pattern="\d{10}" required />
                </label>
              </div>
            )}
            <label>
              Email
              <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" required />
            </label>
            <label>
              Password
              <input type="password" name="password" value={form.password} onChange={handleChange} placeholder="At least 6 characters" minLength={6} required />
            </label>

            {message.text && <p className={message.type === 'ok' ? 'msg msg-ok' : 'msg msg-error'}>{message.text}</p>}

            <button className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
              {!submitting && <Icon name="arrow" />}
            </button>
          </form>

          <p className="switch">
            {mode === 'login' ? 'New to MediSlot?' : 'Already have an account?'}{' '}
            <button type="button" className="link-btn" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Create an account' : 'Log in'}
            </button>
          </p>

          {mode === 'login' && (
            <div className="demo-box">
              <span>Demo accounts</span>
              <div className="demo-chips">
                {DEMO_ACCOUNTS.map((a) => (
                  <button
                    key={a.email}
                    type="button"
                    className="chip"
                    title={a.email}
                    onClick={() => setForm({ ...form, email: a.email, password: DEMO_PASSWORD })}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
