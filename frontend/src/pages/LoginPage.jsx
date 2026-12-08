import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { API_URL } from '../utils/helpers.js';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already signed in -> go straight to the app
  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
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
      if (!res.ok) throw new Error(data.message || 'Request failed');

      if (mode === 'register') {
        setMode('login');
        setError('Registration successful. Please log in.');
        return;
      }
      login({ user: data.user, token: data.token });
      navigate(data.user.role === 'doctor' ? '/doctor' : '/my-appointments');
    } catch (err) {
      setError(err.message || 'Unable to reach the server');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card auth-card">
      <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
      <p className="muted">
        {mode === 'login' ? 'Log in to book and track your appointments.' : 'Register as a patient.'}
      </p>

      <form onSubmit={handleSubmit} className="form">
        {mode === 'register' && (
          <>
            <label>
              Full name
              <input name="name" value={form.name} onChange={handleChange} required />
            </label>
            <label>
              Phone (10 digits)
              <input name="phone" value={form.phone} onChange={handleChange} pattern="\d{10}" required />
            </label>
          </>
        )}
        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
        </label>
        <label>
          Password
          <input type="password" name="password" value={form.password} onChange={handleChange} minLength={6} required />
        </label>

        {error && <p className={error.startsWith('Registration') ? 'msg-ok' : 'msg-error'}>{error}</p>}

        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Register'}
        </button>
      </form>

      <p className="switch">
        {mode === 'login' ? 'New patient?' : 'Already registered?'}{' '}
        <button
          type="button"
          className="link-btn"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError('');
          }}
        >
          {mode === 'login' ? 'Create an account' : 'Log in'}
        </button>
      </p>
    </section>
  );
}
