import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import StoreLayout from '../components/StoreLayout';
import useProfile from '../useProfile';
import { afterSignIn } from '../preferenceRoutes';

function Preference({ label, name, options, initial }) {
  const hasInitial = options.some(text => text.toLowerCase() === initial);
  return (
    <label className="be-preference-field">
      {label}
      <span className="be-preference-select">
      <select className="be-control" name={name} defaultValue={initial}>
        <option value="">Leave unset</option>
        {initial && !hasInitial && <option value={initial}>{initial}</option>}
        {options.map(text => <option value={text.toLowerCase()} key={text}>{text}</option>)}
      </select>
      <span className="material-symbols-outlined" aria-hidden="true">expand_more</span>
      </span>
    </label>
  );
}

export default function SetupPreferences() {
  const { user, failed } = useProfile();
  const navigate = useNavigate();
  const { search } = useLocation();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (user?.setupCompleted) {
    const [to, options] = afterSignIn(user, search);
    return <Navigate to={to} {...options} />;
  }

  async function complete(preferences = {}) {
    setSaving(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const api = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${api}/api/user/${encodeURIComponent(user._id)}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...preferences, setupCompleted: true })
      });
      if (!response.ok) throw new Error();
      const updated = await response.json();
      if (updated._id !== user._id || !updated.setupCompleted || localStorage.getItem('token') !== token) throw new Error();
      localStorage.setItem('user', JSON.stringify(updated));
      navigate(...afterSignIn(updated, search));
    } catch {
      setError('Couldn’t finish setup. Please try again.');
      setSaving(false);
    }
  }

  return (
    <StoreLayout user={user}>
      <main className="be-width be-page">
        <section className="be-account-form be-preferences" aria-labelledby="setup-heading">
          <h1 id="setup-heading" className="be-page-title">Set up your preferences</h1>
          {!user ? (failed ? <p role="alert">Couldn’t load your account. Refresh to try again.</p> : <p role="status">Loading your account…</p>) : (
            <form onSubmit={event => {
              event.preventDefault();
              complete(Object.fromEntries(new FormData(event.currentTarget)));
            }}>
              <p>All fields are optional.</p>
              <Preference label="Collection" name="preferredCollection" options={['Men', 'Women']} initial={user.preferredCollection} />
              <Preference label="Skin type" name="skinType" options={['Normal', 'Dry', 'Oily', 'Combination', 'Sensitive']} initial={user.skinType?.toLowerCase()} />
              <Preference label="Hair type" name="hairType" options={['Straight', 'Wavy', 'Curly', 'Coily']} initial={user.hairType?.toLowerCase()} />
              {error && <p role="alert">{error}</p>}
              <div className="be-actions be-preference-actions">
                <button className="be-button be-morph-button" type="submit" disabled={saving}>
                  <span key={saving ? 'saving' : 'ready'} className="be-morph-label">{saving ? 'Saving…' : 'Save and continue'}</span>
                </button>
                <button className="be-button be-secondary" type="button" disabled={saving} onClick={() => complete()}>Skip for now</button>
              </div>
            </form>
          )}
        </section>
      </main>
    </StoreLayout>
  );
}
