import { useEffect, useRef, useState } from 'react';
import { inr, previewCart } from '../catalogue';
import { createCodOrder, createPaymentOrder, loadRazorpayScript, verifyRazorpayPayment } from '../payments';
import readCachedUser from '../readCachedUser';
import ProductPhoto from './ProductPhoto';
import { magneticButton } from '../magneticButton';
import DeliveryAddresses, { AddressText } from './DeliveryAddresses';
import OrderPolicyDetails from './OrderPolicyDetails';
import { Link } from 'react-router-dom';

export default function CartPage({ cart, notice, updateQuantity, clear, refresh, children, onBulkUpdate }) {
  const summary = useRef(null);
  const request = useRef(null);
  const codRequestId = useRef(null);
  const [delivery, setDelivery] = useState(null);
  const [selectingAddress, setSelectingAddress] = useState(false);
  const [unselected, setUnselected] = useState(new Set());
  const [quote, setQuote] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [paidOrder, setPaidOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => request.current?.abort(), []);

  const selectedItems = cart.filter(product => !unselected.has(product.productId));
  const selectedIds = selectedItems.map(product => product.productId);
  function toggleItem(id) {
    setUnselected(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const items = quote?.items ?? cart;
  const checkoutItems = quote?.items ?? selectedItems;
  const total = paidOrder?.totalPaise ?? quote?.totalPaise ?? selectedItems.reduce((sum, p) => sum + p.pricePaise * p.count, 0);
  const title = paidOrder
    ? 'Payment confirmed'
    : confirmed
      ? 'Order confirmed'
      : quote
        ? 'Choose payment method'
        : 'Your cart';

  useEffect(() => {
    summary.current?.scrollIntoView({ block: 'nearest' });
  }, [quote, confirmed, paidOrder, notice]);

  async function checkPrices() {
    if (request.current || notice || !checkoutItems.length || confirmed) return;
    const controller = new AbortController();
    request.current = controller;
    const timer = setTimeout(() => controller.abort(), 15000);
    setBusy(true);
    setError('');
    try {
      const next = await previewCart(checkoutItems, controller.signal);
      if (controller.signal.aborted) return;
      const saved = JSON.parse(localStorage.getItem('beaura_cart') ?? '[]');
      if (!Array.isArray(saved) || saved.length !== cart.length ||
          cart.some((p, i) => saved[i]?.productId !== p.productId || saved[i]?.count !== p.count)) {
        setError('Your cart changed in another tab. Reload this page to review it.');
        return;
      }
      if (next.unavailable) {
        refresh([], next.unavailable);
        setQuote(null);
        return;
      }
      const changed = next.items.some((p, i) => p.pricePaise !== checkoutItems[i].pricePaise ||
        p.name !== checkoutItems[i].name || p.brand !== checkoutItems[i].brand ||
        p.quantity !== checkoutItems[i].quantity || p.unit !== checkoutItems[i].unit);
      if (quote && delivery && !changed) {
        const token = localStorage.getItem('token');
        if (!token) {
          setError('Please log in to place an order and see it in My orders.');
          return;
        }
        codRequestId.current ??= crypto.randomUUID();
        const response = await createCodOrder(checkoutItems, next.totalPaise, codRequestId.current, token, controller.signal, delivery.addressId ? { addressId: delivery.addressId } : { address: delivery.address });
        if (controller.signal.aborted) return;
        if (!response.ok) {
          if (response.status === 409) setQuote(null);
          const data = await response.json().catch(() => ({}));
          setError(data.message || 'Could not save your order. Please try again.');
          return;
        }
        clear(next.items);
        setConfirmed(true);
      } else {
        if (!quote || !delivery) setSelectingAddress(true);
        refresh(next.items, []);
        setQuote({
          ...next,
          items: next.items.map((item, index) => ({ ...item, imageUrl: checkoutItems[index].imageUrl })),
          previous: changed ? checkoutItems : null
        });
      }
    } catch {
      setError('Could not verify the cart. Your items are saved. Please try again.');
    } finally {
      clearTimeout(timer);
      request.current = null;
      setBusy(false);
    }
  }

  function edit() {
    codRequestId.current = null;
    setSelectingAddress(false);
    setDelivery(null);
    setError('');
    setQuote(null);
  }

  async function payWithRazorpay() {
    if (!delivery || request.current || notice || !checkoutItems.length || confirmed || paidOrder) return;
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Please log in to pay online.');
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError('Could not load Razorpay Checkout. Check your connection and try again.');
        return;
      }

      const orderRes = await createPaymentOrder(checkoutItems, token, controller.signal, delivery.addressId ? { addressId: delivery.addressId } : { address: delivery.address });
      if (controller.signal.aborted) return;

      if (orderRes.status === 401) {
        setError('Your session expired. Please log in again.');
        return;
      }
      if (orderRes.status === 409 && Array.isArray(orderRes.data?.unavailable)) {
        refresh([], orderRes.data.unavailable);
        setQuote(null);
        return;
      }
      if (!orderRes.ok || !orderRes.data?.razorpayOrderId || !orderRes.data?.keyId) {
        setError(orderRes.data?.message || 'Could not start Razorpay payment. Try again or use demo checkout.');
        return;
      }

      const cachedUser = readCachedUser();
      const { razorpayOrderId, amountPaise, currency, keyId } = orderRes.data;


      const rzp = new window.Razorpay({
        key: keyId,
        amount: amountPaise,
        currency,
        name: 'BeAura',
        description: 'Skincare & Haircare Order',
        order_id: razorpayOrderId,
        prefill: cachedUser ? { name: cachedUser.name || '', email: cachedUser.email || '' } : undefined,
        theme: { color: '#3e5219' },
        modal: {
          ondismiss: () => {
            setBusy(false);
          }
        },
        handler: async (response) => {
          setBusy(true);
          try {
            const verifyRes = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            }, token);
            if (!verifyRes.ok || !verifyRes.data?.order) {
              setError(verifyRes.data?.message || 'Payment verification failed. Contact support if charged.');
              return;
            }
            clear(verifyRes.data.order.items);
            setQuote(null);
            setPaidOrder(verifyRes.data.order);
          } catch {
            setError('Could not verify payment. Please check your order history.');
          } finally {
            setBusy(false);
          }
        }
      });

      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setBusy(false);
      });

      rzp.open();
    } catch {
      setError('Could not connect to payment service. Your cart is saved.');
      setBusy(false);
    } finally {
      request.current = null;
    }
  }

  return (
    <main className="be-width be-page be-cart-page">
      <div className="be-cart-layout">
        <header className="flex justify-between gap-2 items-center px-5 py-4 border-b border-outline-variant/30">
          <h2 id="cart-title" aria-live="polite" className="font-headline text-2xl font-bold text-primary">{title}</h2>
          <ol className="be-checkout-steps" aria-label="Checkout progress">
            <li aria-current={!quote ? 'step' : undefined}><span aria-hidden="true">1</span> Cart</li>
            <li aria-current={quote && selectingAddress ? 'step' : undefined}><span aria-hidden="true">2</span> Delivery address</li>
            <li aria-current={quote && !selectingAddress ? 'step' : undefined}><span aria-hidden="true">3</span> Payment</li>
          </ol>
        </header>
        <div ref={summary} className="be-cart-items space-y-4">
          {paidOrder && <div role="status" className="rounded-xl bg-primary/10 p-4 space-y-1 text-sm">
            <p className="font-semibold text-primary">Online test payment confirmed</p>
            <p>Order ID: <span className="font-mono">{paidOrder.id}</span></p>
            {paidOrder.razorpayPaymentId && (
              <p>Payment ID: <span className="font-mono">{paidOrder.razorpayPaymentId}</span></p>
            )}
            <p>Total paid: <strong>{inr(paidOrder.totalPaise)}</strong></p>
          </div>}
          {!confirmed && quote?.previous && <p role="alert" className="bg-amber-50 p-3 rounded-xl text-amber-950">
            Product details or prices changed. Review the updated total before confirming.
          </p>}
          {!quote && !confirmed && !paidOrder && cart.length > 0 && (
            <div className="be-cart-selection" role="group" aria-label="Cart item actions">
              <label>
                <input type="checkbox" checked={selectedIds.length === cart.length}
                  ref={input => { if (input) input.indeterminate = selectedIds.length > 0 && selectedIds.length < cart.length; }}
                  onChange={() => setUnselected(new Set(selectedIds.length === cart.length ? cart.map(item => item.productId) : []))}
                  disabled={busy} aria-label="Select all cart items" />
                <span>{selectedIds.length} of {cart.length} items selected</span>
              </label>
              <div className="be-actions">
                <button type="button" className="be-button be-secondary" disabled={busy || !selectedIds.length}
                  onClick={() => onBulkUpdate(selectedIds, false)}>Remove</button>
                <button type="button" className="be-button be-secondary" disabled={busy || !selectedIds.length}
                  onClick={() => onBulkUpdate(selectedIds, true)}>Move to wishlist</button>
              </div>
            </div>
          )}
          {notice}
          {!items.length && <p>Your cart is empty.</p>}
          {quote && selectingAddress && !confirmed && !paidOrder && <section className="be-address-step">
            <h2>Select delivery address</h2>
            <DeliveryAddresses initialDelivery={delivery} onContinue={next => {
              codRequestId.current = null;
              setError('');
              setDelivery(next);
              setSelectingAddress(false);
            }} />
          </section>}
          {quote && !selectingAddress && delivery && !confirmed && !paidOrder && <section className="be-address-entry">
            <h2>Deliver to</h2>
            <AddressText address={delivery.preview ?? delivery.address} />
            <button type="button" disabled={busy} className="be-text-action" onClick={() => setSelectingAddress(true)}>Change address</button>
          </section>}
          {(!quote || !selectingAddress) && items.map((p, i) => (
            <section key={p.productId} className="be-cart-item rounded-2xl bg-white p-4 shadow-sm space-y-3">
              <div className="flex gap-3">
                {!quote && <input className="be-cart-item-check" type="checkbox" checked={!unselected.has(p.productId)}
                  disabled={busy} onChange={() => toggleItem(p.productId)} aria-label={`Select ${p.name}`} />}

                <div className="be-cart-photo h-14 w-14 rounded-xl overflow-hidden shrink-0">
                  <ProductPhoto product={p} compact />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-secondary">{p.brand} · {p.quantity} {p.unit}</p>
                  <h3 className="font-headline font-semibold text-primary">{p.name}</h3>
                </div>
                {!quote && <button type="button" className="be-close-icon shrink-0" aria-label={`Remove ${p.name} from cart`}
                  disabled={busy} onClick={() => updateQuantity(p.productId, -p.count)}>
                  <span className="material-symbols-outlined" aria-hidden="true">close</span>
                </button>}
              </div>
              <div className="flex justify-between gap-2 flex-wrap text-sm">
                <span>{p.count} × {' '}
                  {!confirmed && quote?.previous && quote.previous[i].pricePaise !== p.pricePaise &&
                    <s>{inr(quote.previous[i].pricePaise)} </s>}
                  {inr(p.pricePaise)}
                </span>
                <strong>{inr(p.count * p.pricePaise)}</strong>
              </div>
              {!quote && (
                <div className="flex items-center justify-between">
                  <div className="be-cart-quantity flex items-center gap-3 rounded-full">
                    <button className="h-10 w-10 disabled:opacity-30" aria-label={'Decrease ' + p.name}
                      disabled={busy || p.count === 1} onClick={() => updateQuantity(p.productId, -1)}>−</button>
                    <span>{p.count}</span>
                    <button className="h-10 w-10 disabled:opacity-30" aria-label={'Increase ' + p.name}
                      disabled={busy || p.count === 99} onClick={() => updateQuantity(p.productId, 1)}>+</button>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
        <footer className="be-cart-summary bg-surface-container-low p-5 space-y-3">
          {error && <p role="alert" className="text-error">{error}</p>}
          {items.length > 0 && (
            <div className="flex justify-between font-semibold text-lg">
              <span>{quote || paidOrder ? 'Order total' : 'Selected subtotal'}</span><span>{inr(total)}</span>
            </div>
          )}
          {!quote && cart.length > 0 && !selectedIds.length && !paidOrder && <p>Select items to continue to checkout.</p>}
          {items.length > 0 && !confirmed && !paidOrder ? (
            <>
              {quote && selectingAddress && <button type="button" className="be-text-action" onClick={edit}>Back to cart</button>}
              {quote && delivery && !selectingAddress && <>
              <p className="text-sm">Online payments use test mode. Cash on delivery is simulated and does not arrange delivery.</p>
              <button className="underline text-sm" disabled={busy} onClick={edit}>Edit cart</button>
              <button type="button" className="be-button be-magnetic w-full" {...magneticButton}
                disabled={busy || Boolean(notice)} onClick={payWithRazorpay}>
                <span className="be-magnetic-content"><span key={busy ? 'processing' : 'pay'} className="be-morph-label">
                  {busy ? 'Processing…' : 'Pay online'}
                </span></span>
              </button>
              </>}
              {(!quote || (delivery && !selectingAddress)) && <button type="button" className="be-button be-secondary be-magnetic w-full" {...magneticButton}
                disabled={busy || Boolean(notice) || !checkoutItems.length} onClick={checkPrices}>
                <span className="be-magnetic-content"><span key={busy ? 'checking' : quote ? 'confirm' : 'review'} className="be-morph-label">
                  {busy ? 'Checking prices…' : quote ? 'Cash on delivery' : 'Continue to checkout'}
                </span></span>
              </button>}
            </>
          ) : <>
            {(confirmed || paidOrder) && cart.length > 0 && <button type="button" className="be-button" onClick={() => {
              setConfirmed(false);
              setPaidOrder(null);
              edit();
            }}>Back to remaining items</button>}
            <Link className="be-button be-secondary" to="/products">Continue shopping</Link>
          </>}
          <details className="be-footer-accordion">
            <summary>Cancellation, returns and exchanges</summary>
            <OrderPolicyDetails />
          </details>
        </footer>
      </div>
      {!quote && !busy && !confirmed && !paidOrder && children}
    </main>
  );
}
