import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardPath } from '../preferenceRoutes';
import useDrawerDismiss from '../useDrawerDismiss';

export default function ProfileModal({ isOpen, user, ...actions }) {
  return isOpen && user ? <AccountPanel key={user._id} user={user} {...actions} /> : null;
}

function AccountPanel({ user, onClose, onLogout, onSaved, initialSection }) {
  const dialog = useRef(null);
  const { dismiss, backdropProps } = useDrawerDismiss(onClose);
  const heading = useId();
  const [editing, setEditing] = useState(initialSection === 'preferences');
  const [skinType, setSkinType] = useState(user.skinType || '');
  const [hairType, setHairType] = useState(user.hairType || '');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      const token = localStorage.getItem('token');
      const api = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${api}/api/user/${encodeURIComponent(user._id)}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ skinType, hairType })
      });
      if (!response.ok) throw new Error();
      const updated = await response.json();
      if (updated._id !== user._id || localStorage.getItem('token') !== token) throw new Error();
      localStorage.setItem('user', JSON.stringify(updated));
      onSaved(updated);
      setEditing(false);
      setNotice('Preferences saved.');
    } catch {
      setNotice('Couldn’t save preferences. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} className="be-account-dialog" aria-labelledby={heading} {...backdropProps}>
      <header>
        <h2 id={heading}>Account</h2>
        <button className="be-close-icon" type="button" aria-label="Close account panel" onClick={dismiss}>
          <span className="material-symbols-outlined" aria-hidden="true">close</span>
        </button>
      </header>
      <div className="be-account-identity"><strong>{user.name}</strong><p>{user.email}</p></div>
      {editing ? (
        <form onSubmit={save}>
          <label>Skin type<input className="be-control" value={skinType} onChange={event => setSkinType(event.target.value)} maxLength={100} placeholder="e.g. Combination" /></label>
          <label>Hair type<input className="be-control" value={hairType} onChange={event => setHairType(event.target.value)} maxLength={100} placeholder="e.g. Wavy" /></label>
          <button className="be-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save preferences'}</button>
        </form>
      ) : (
        <dl>
          <div><dt>Skin type</dt><dd>{user.skinType || 'Not set'}</dd></div>
          <div><dt>Hair type</dt><dd>{user.hairType || 'Not set'}</dd></div>
        </dl>
      )}
      {notice && <p role={editing ? 'alert' : 'status'}>{notice}</p>}
      <div className="be-actions">
        {!editing && <Link className="be-button be-secondary" to={dashboardPath(user)} onClick={onClose}>Dashboard</Link>}
        {!editing && <button className="be-button" type="button" onClick={() => { setNotice(''); setEditing(true); }}>Edit preferences</button>}
        {!editing && <Link className="be-button be-secondary" to="/orders" onClick={onClose}>My orders</Link>}
        {onLogout && <button className="be-button be-secondary" type="button" onClick={onLogout} disabled={saving}>Log out</button>}
      </div>
    </dialog>
  );
}
