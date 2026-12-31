import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const url = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/addresses';
const fields = [
  ['recipient', 'Recipient name', 'name', 100],
  ['phone', 'Mobile number', 'tel-national', 10, '[6-9][0-9]{9}'],
  ['street', 'Street address', 'street-address', 240],
  ['city', 'City', 'address-level2', 100],
  ['pin', 'PIN code', 'postal-code', 6, '[1-9][0-9]{5}']
];

export function AddressText({ address }) {
  return <div><strong>{address.recipient}</strong><p>{address.street}</p>
    <p>{address.city}, {address.state} {address.pin}</p><p>+91 {address.phone}</p></div>;
}

export default function DeliveryAddresses({ onContinue, initialDelivery }) {
  const token = localStorage.getItem('token');
  const [book, setBook] = useState(null);
  const [selectedId, setSelectedId] = useState(initialDelivery?.addressId ?? null);
  const [editing, setEditing] = useState(initialDelivery?.address ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const isCheckout = Boolean(onContinue);
  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(url + path, {
      ...options, cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(response.status === 401 ? 'Sign in again to use saved addresses.' : data.message);
    return data;
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    request('', { signal: controller.signal }).then(next => {
      if (controller.signal.aborted) return;
      setBook(next);
      setSelectedId(current => next.addresses.some(address => address._id === current) ? current : next.defaultId);
      if (isCheckout && !next.addresses.length) setEditing(current => current ?? {});
    }).catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [token, attempt, request, isCheckout]);

  async function update(path, options) {
    setBusy(true);
    setError('');
    try {
      const next = await request(path, options);
      setBook(next);
      setSelectedId(current => next.addresses.some(address => address._id === current) ? current : next.defaultId);
      setEditing(null);
      return next;
    } catch (err) {
      setError(err.message || 'Could not update addresses. Try again.');
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const { state, saveAddress, makeDefault, ...rest } = Object.fromEntries(new FormData(event.currentTarget));
    const address = { ...rest, state };
    if (onContinue && !editing._id && !saveAddress) return onContinue({ address });
    const next = await update(editing._id ? '/' + editing._id : '', {
      method: editing._id ? 'PUT' : 'POST',
      body: JSON.stringify({ address, makeDefault: Boolean(makeDefault) })
    });
    if (next && onContinue) onContinue({ addressId: next.savedId, preview: address });
  }

  if (!token) return <Link className="be-button" to={onContinue ? '/login?intent=checkout' : '/login'}>Sign in to continue</Link>;
  if (!book) return error ? <div role="alert"><p>{error}</p>
    <button type="button" onClick={() => { setError(''); setAttempt(value => value + 1); }}>Retry</button>
    {' · '}<Link to="/login?intent=checkout">Sign in</Link></div> : <p role="status">Loading addresses…</p>;

  const selected = book.addresses.find(address => address._id === selectedId);
  return (
    <div className="be-address-book">
      {error && <p role="alert">{error}</p>}
      {editing ? (
        <form className="be-address-form" onSubmit={submit}>
          <h3>{editing._id ? 'Edit address' : 'New delivery address'}</h3>
          {fields.map(([name, label, autoComplete, maxLength, pattern]) => (
            <label key={name}>{label}
              <input className="be-control" name={name} defaultValue={editing[name] ?? ''} required
                autoComplete={autoComplete} maxLength={maxLength} pattern={pattern} inputMode={pattern ? 'numeric' : undefined} />
            </label>
          ))}
          <label>State or union territory
            <select className="be-control" name="state" autoComplete="address-level1" defaultValue={editing.state ?? ''} required>
              <option value="">Select state or union territory</option>
              {book.states.map(state => <option key={state}>{state}</option>)}
            </select>
          </label>
          <p>Country · India</p>
          {onContinue && !editing._id && <label className="be-address-check"><input type="checkbox" name="saveAddress" /> Save for future orders</label>}
          {!onContinue && <label className="be-address-check"><input type="checkbox" name="makeDefault" defaultChecked={editing._id === book.defaultId} /> Set as default</label>}
          <div className="be-actions">
            <button className="be-button" disabled={busy}>{onContinue ? 'Continue to payment' : 'Save address'}</button>
            <button className="be-button be-secondary" type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      ) : <>
        {!book.addresses.length && <p>No saved addresses yet.</p>}
        {book.addresses.map(address => (
          <div className="be-address-entry" key={address._id}>
            {onContinue && <label className="be-address-check">
              <input type="radio" name="deliveryAddress" checked={selectedId === address._id}
                onChange={() => setSelectedId(address._id)} />
              Deliver to {address.recipient} at {address.street}
            </label>}
            <AddressText address={address} />
            {book.defaultId === address._id && <small>Default address</small>}
            {!onContinue && <div className="be-actions">
              <button className="be-text-action" disabled={busy} type="button" onClick={() => setEditing(address)}>Edit</button>
              <button className="be-text-action" disabled={busy} type="button" onClick={() => update('/' + address._id, { method: 'DELETE' })}>Remove</button>
              {book.defaultId !== address._id && <button className="be-text-action" disabled={busy} type="button"
                onClick={() => update('/' + address._id, { method: 'PUT', body: JSON.stringify({ address, makeDefault: true }) })}>Set as default</button>}
            </div>}
          </div>
        ))}
        <div className="be-actions">
          <button className="be-button be-secondary" type="button" onClick={() => setEditing({})}>Add new address</button>
          {onContinue && <button className="be-button" type="button" disabled={!selected}
            onClick={() => onContinue({ addressId: selected._id, preview: selected })}>Continue to payment</button>}
        </div>
      </>}
    </div>
  );
}
