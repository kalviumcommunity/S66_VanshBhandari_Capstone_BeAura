import { useState } from 'react';
import StoreLayout from '../components/StoreLayout';
import { useLocation, Link, useNavigate } from 'react-router-dom';

export default function ResetPassword() {
  const token = useLocation().hash.slice(1);
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, token })
      });

      let data = {};
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        throw new Error(`Server returned unexpected response (status ${res.status}). Please make sure your backend server is updated and running.`);
      }
      
      if (!res.ok) throw new Error(data.message || 'Reset failed');

      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setMessage('Password updated successfully. Redirecting to login...');
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <StoreLayout>
      <main className="be-width be-page be-account-page">
        <section className="be-account-form" aria-labelledby="reset-heading">
          <h1 id="reset-heading" className="be-page-title">Reset password</h1>
          {token ? (
            <form onSubmit={handleSubmit}>
              <p>Use at least 8 characters, up to 72 UTF-8 bytes.</p>
              <label htmlFor="password">New password</label>
              <input className="be-control" id="password" name="password" type={showPassword ? 'text' : 'password'}
                value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" minLength={8} required />
              <button className="be-text-action" type="button" aria-pressed={showPassword}
                onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide password' : 'Show password'}</button>
              <label htmlFor="confirm-password">Confirm password</label>
              <input className="be-control" id="confirm-password" name="confirm-password" type={showPassword ? 'text' : 'password'}
                value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} autoComplete="new-password" required />
              {error && <p role="alert">{error}</p>}
              {message && <p role="status">{message}</p>}
              <button className="be-button" type="submit" disabled={loading || Boolean(message)}>
                {loading ? 'Saving…' : 'Save password'}
              </button>
            </form>
          ) : (
            <p>Use the link from your reset email, or <Link to="/forgot-password">request a new link</Link>.</p>
          )}
          <Link className="be-text-action" to="/login">Back to log in</Link>
        </section>
      </main>
    </StoreLayout>
  );
}
