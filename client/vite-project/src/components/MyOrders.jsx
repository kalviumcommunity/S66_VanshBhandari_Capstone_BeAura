import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancellationWindowMs, isWithinOrderWindow, returnWindowMs } from '../orderPolicies';
import { AddressText } from './DeliveryAddresses';
import { inr } from '../catalogue';
import { listOrders } from '../payments';

export default function MyOrders() {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    listOrders(localStorage.getItem('token'), controller.signal)
      .then(response => {
        if (!response.ok || !Array.isArray(response.data?.orders)) throw new Error();
        if (!controller.signal.aborted) setResult({ orders: response.data.orders });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ failed: true });
      });
    return () => controller.abort();
  }, [attempt]);

  if (!result) return <p role="status">Loading orders…</p>;
  if (result.failed) return (
    <div role="alert">
      <p>Order history is temporarily unavailable.</p>
      <button className="be-text-action" type="button" onClick={() => { setResult(null); setAttempt(value => value + 1); }}>Retry</button>
    </div>
  );
  if (!result.orders.length) return <p>No saved orders yet.</p>;

  return (
    <ul className="grid gap-3">
      {result.orders.map(order => {
        const canCancel = !order.deliveredAt && isWithinOrderWindow(order.createdAt, cancellationWindowMs);
        const canReturnOrExchange = isWithinOrderWindow(order.deliveredAt, returnWindowMs);
        return (
          <li key={order.id} className="border border-outline-variant/30 rounded-lg px-4 py-3 space-y-2">
            <p>{order.items.map(item => `${item.count} × ${item.name}`).join(', ')}</p>
            {order.shippingAddress && <details><summary>Delivery address</summary><AddressText address={order.shippingAddress} /></details>}
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <span>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              <span className="capitalize">{order.status}</span>
              {order.provider === 'cod' && <span>Cash on delivery · Simulated</span>}
              <strong>{inr(order.totalPaise)}</strong>
            </div>
            {['confirmed', 'paid'].includes(order.status) && (canCancel || canReturnOrExchange) && (
              <div className="be-actions">
                {canCancel &&
                  <Link className="be-button be-secondary" to="/help#support-executive"
                    state={{ orderId: order.id, request: 'cancel' }}>Request cancellation</Link>}
                {canReturnOrExchange && <>
                <Link className="be-button be-secondary" to="/help#support-executive"
                  state={{ orderId: order.id, request: 'return' }}>Request return</Link>
                <Link className="be-button be-secondary" to="/help#support-executive"
                  state={{ orderId: order.id, request: 'exchange' }}>Request exchange</Link>
                </>}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
