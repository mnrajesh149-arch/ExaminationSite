import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { errMsg } from '../api.js';
import { Bubbles, Field } from '../ui.jsx';

const SHEET = [
  ['1', 'ABCD', 1], ['2', 'ABCD', 3], ['3', 'ABCD', 0], ['4', 'ABCD', 2],
];

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', password: '', fullName: '', email: '', rollNo: '', department: '', role: 'STUDENT', adminCode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(form.username, form.password);
      else await register(form);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const fill = (username, password) => { setMode('login'); setForm({ ...form, username, password }); };

  return (
    <div className="auth">
      <section className="auth-art">
        <div className="brand"><Bubbles pattern="0110" size={20} /> ExaminationSite</div>
        <div>
          <h1>Fill in the bubble. See where you stand.</h1>
          <p>Take timed exams, get your score the moment you submit, and watch your progress build up subject by subject.</p>
          <div className="omr" aria-hidden="true">
            {SHEET.map(([n, letters, pick]) => (
              <div className="omr-row" key={n}>
                <b>{n}</b>
                {[...letters].map((l, i) => <i key={l} className={i === pick ? 'on' : ''}>{l}</i>)}
              </div>
            ))}
          </div>
        </div>
        <p className="fine">Online examination and student performance analysis</p>
      </section>

      <section className="auth-form">
        <form className="auth-card" onSubmit={submit}>
          <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="muted">{mode === 'login' ? 'Sign in to continue to your exams.' : 'It takes less than a minute.'}</p>

          <div className="tabs" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</button>
            <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>Register</button>
          </div>

          {mode === 'register' && (
            <>
              <Field label="Full name"><input required value={form.fullName} onChange={set('fullName')} autoComplete="name" /></Field>
              <Field label="Email"><input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
            </>
          )}
          <Field label="Username"><input required minLength={3} value={form.username} onChange={set('username')} autoComplete="username" /></Field>
          <Field label="Password"><input required minLength={mode === 'register' ? 6 : 1} type="password" value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>

          {mode === 'register' && (
            <>
              <Field label="I am registering as">
                <select value={form.role} onChange={set('role')}>
                  <option value="STUDENT">A student</option>
                  <option value="ADMIN">An administrator</option>
                </select>
              </Field>
              {form.role === 'STUDENT' ? (
                <div className="row">
                  <Field label="Roll number"><input value={form.rollNo} onChange={set('rollNo')} /></Field>
                  <Field label="Department"><input value={form.department} onChange={set('department')} /></Field>
                </div>
              ) : (
                <Field label="Administrator code" hint="Ask the person who set up this site. Default for the demo: ADMIN2026">
                  <input required value={form.adminCode} onChange={set('adminCode')} />
                </Field>
              )}
            </>
          )}

          {error && <p className="error-text" role="alert">{error}</p>}
          <button className="btn block" disabled={busy}>{busy ? 'Please wait' : mode === 'login' ? 'Sign in' : 'Create account'}</button>

          {mode === 'login' && (
            <div className="demo-box">
              Try the demo accounts:<br />
              <button type="button" onClick={() => fill('admin', 'Admin@123')}>Administrator</button>
              <button type="button" onClick={() => fill('student', 'Student@123')}>Student</button>
              <br /><code>admin / Admin@123</code> · <code>student / Student@123</code>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
