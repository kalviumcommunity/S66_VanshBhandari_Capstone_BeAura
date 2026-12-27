import { useEffect, useRef, useState } from 'react';
import { inr, previewCart } from '../catalogue';
import { createPaymentOrder, loadRazorpayScript, verifyRazorpayPayment } from '../payments';
import readCachedUser from '../readCachedUser';
import ProductArt from './ProductArt';

export default function CartDrawer({ cart, notice, updateQuantity, close, clear, refresh }) {
  const dialog = useRef(null);
  const summary = useRef(null);
  const request = useRef(null);
  const [quote, setQuote] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [paidOrder, setPaidOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const el = dialog.current;
    if (!el.open) el.showModal();
    return () => {
      request.current?.abort();
      if (el.open) el.close();
    };
  }, []);

  const items = quote?.items ?? cart;
  const total = quote?.totalPaise ?? cart.reduce((sum, p) => sum + p.pricePaise * p.count, 0);
  const title = paidOrder
    ? 'Payment confirmed'
    : confirmed
      ? 'Demo order confirmed'
      : quote
        ? 'Review your order'
        : 'Your cart';

  useEffect(() => {
    summary.current.scrollTop = 0;
  }, [quote, confirmed, paidOrder, notice]);

  async function checkPrices() {
    if (request.current || notice || !cart.length || confirmed) return;
    const controller = new AbortController();
    request.current = controller;
    const timer = setTimeout(() => controller.abort(), 15000);
    setBusy(true);
    setError('');
    try {
      const next = await previewCart(cart, controller.signal);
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
      const changed = next.items.some((p, i) => p.pricePaise !== items[i].pricePaise ||
        p.name !== items[i].name || p.brand !== items[i].brand ||
        p.quantity !== items[i].quantity || p.unit !== items[i].unit);
      if (quote && !changed) {
        clear();
        setConfirmed(true);
      } else {
        refresh(next.items, []);
        setQuote({ ...next, previous: changed ? items : null });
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
    setError('');
    setQuote(null);
  }

  async function payWithRazorpay() {
    if (request.current || notice || !cart.length || confirmed || paidOrder) return;
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Please log in first to pay with Razorpay.');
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

      const orderRes = await createPaymentOrder(cart, token, controller.signal);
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

      // Close <dialog> top-layer so Razorpay's modal sits cleanly on top
      if (dialog.current?.open) dialog.current.close();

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
            if (dialog.current && !dialog.current.open) dialog.current.showModal();
            setBusy(false);
          }
        },
        handler: async (response) => {
          if (dialog.current && !dialog.current.open) dialog.current.showModal();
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
            clear();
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
        if (dialog.current && !dialog.current.open) dialog.current.showModal();
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setBusy(false);
      });

      rzp.open();
    } catch {
      if (dialog.current && !dialog.current.open) dialog.current.showModal();
      setError('Could not connect to payment service. Your cart is saved.');
      setBusy(false);
    } finally {
      request.current = null;
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="cart-title" onCancel={close}
      onClick={e => { if (e.target === e.currentTarget) close(); }}
      className="fixed ml-auto mr-0 my-0 w-full max-w-md h-[100dvh] max-h-none bg-surface text-on-surface backdrop:bg-black/40">
      <div className="flex flex-col h-full">
        <header className="flex justify-between gap-2 items-center px-5 py-4 border-b border-outline-variant/30">
          <h2 id="cart-title" aria-live="polite" className="font-headline text-2xl font-bold text-primary">{title}</h2>
          <button aria-label="Close cart" onClick={close} className="p-2 material-symbols-outlined">close</button>
        </header>
        <div ref={summary} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {paidOrder && <div role="status" className="rounded-xl bg-primary/10 p-4 space-y-1 text-sm">
            <p className="font-semibold text-primary">Razorpay Test Payment Successful!</p>
            <p>Order ID: <span className="font-mono">{paidOrder.id}</span></p>
            {paidOrder.razorpayPaymentId && (
              <p>Payment ID: <span className="font-mono">{paidOrder.razorpayPaymentId}</span></p>
            )}
            <p>Total paid: <strong>{inr(paidOrder.totalPaise)}</strong></p>
          </div>}
          {confirmed && <p role="status" className="rounded-xl bg-primary/10 p-4">
            Simulation complete. No payment was taken and nothing will be shipped.
          </p>}
          {!confirmed && quote?.previous && <p role="alert" className="bg-amber-50 p-3 rounded-xl text-amber-950">
            Product details or prices changed. Review the updated total before confirming.
          </p>}
          {notice}
          {!items.length && <p>Your cart is empty.</p>}
          {items.map((p, i) => (
            <section key={p.productId} className="rounded-2xl bg-white p-4 shadow-sm space-y-3">
              <div className="flex gap-3">
                <div className="h-14 w-14 rounded-xl overflow-hidden shrink-0"><ProductArt product={p} compact /></div>
                <div>
                  <p className="text-xs text-secondary">{p.brand} · {p.quantity} {p.unit}</p>
                  <h3 className="font-headline font-semibold text-primary">{p.name}</h3>
                </div>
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
                  <div className="flex items-center gap-3 rounded-full border border-outline-variant">
                    <button className="h-10 w-10 disabled:opacity-30" aria-label={'Decrease ' + p.name}
                      disabled={busy || p.count === 1} onClick={() => updateQuantity(p.productId, -1)}>−</button>
                    <span>{p.count}</span>
                    <button className="h-10 w-10 disabled:opacity-30" aria-label={'Increase ' + p.name}
                      disabled={busy || p.count === 99} onClick={() => updateQuantity(p.productId, 1)}>+</button>
                  </div>
                  <button className="text-error text-sm underline" disabled={busy}
                    onClick={() => updateQuantity(p.productId, -p.count)}>Remove</button>
                </div>
              )}
            </section>
          ))}
        </div>
        <footer className="bg-surface-container-low p-5 space-y-3">
          {error && <p role="alert" className="text-error">{error}</p>}
          {items.length > 0 && (
            <div className="flex justify-between font-semibold text-lg">
              <span>{quote ? 'Demo total' : 'Subtotal'}</span><span>{inr(total)}</span>
            </div>
          )}
          {items.length > 0 && !confirmed && !paidOrder ? (
            <>
              <p className="text-sm">Demo checkout or Razorpay Test Mode</p>
              {quote && <button className="underline text-sm" disabled={busy} onClick={edit}>Edit cart</button>}
              <button className="w-full rounded-full bg-primary text-white py-3 disabled:opacity-50"
                disabled={busy || Boolean(notice)} onClick={payWithRazorpay}>
                {busy ? 'Processing…' : 'Pay with Razorpay (Test Mode)'}
              </button>
              <button className="w-full rounded-full border border-primary text-primary py-2.5 text-sm disabled:opacity-50"
                disabled={busy || Boolean(notice)} onClick={checkPrices}>
                {busy ? 'Checking prices…' : quote ? 'Confirm demo order' : 'Review demo order'}
              </button>
            </>
          ) : <button className="underline text-primary" onClick={close}>Continue shopping</button>}
        </footer>
      </div>
    </dialog>
  );
}
