import { Link, useLocation } from 'react-router-dom';
import AskBeAura from '../components/AskBeAura';
import OrderPolicyDetails from '../components/OrderPolicyDetails';
import Shop from '../components/Shop';

const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL?.trim() ?? '';
const supportAvailable = /^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(supportEmail);
const requestTitles = { cancel: 'Cancellation request', return: 'Return request', exchange: 'Exchange request' };

export default function Help() {
  const { state } = useLocation();
  const orderId = typeof state?.orderId === 'string' && /^[a-f0-9]{24}$/i.test(state.orderId) ? state.orderId : '';
  const title = Object.hasOwn(requestTitles, state?.request) && orderId ? requestTitles[state.request] : 'BeAura support';
  const subject = encodeURIComponent(title);
  const body = encodeURIComponent(orderId ? 'Order reference: ' + orderId + '\n\nPlease describe what you need help with:\n' : '');
  return (
    <Shop storefront>{(_result, _add, _retry, user) => (
      <main className="be-width be-page be-help-page">
        <h1 className="be-page-title">Need help?</h1>
        <div className="be-help-grid">
          <section>
            <h2>Ask BeAura AI</h2>
            <p>Get quick answers about products and shopping. For an order-specific request, contact support.</p>
            {user ? <AskBeAura audience={user.preferredCollection === 'women' ? 'women' : 'men'} />
              : <Link className="be-button" to="/login?intent=help">Sign in to chat</Link>}
          </section>
          <section id="support-executive">
            <h2>Contact a support executive</h2>
            {orderId && <p>{title} · Order ending in {orderId.slice(-8)}</p>}
            {supportAvailable ? (
              <a className="be-button be-secondary" href={'mailto:' + supportEmail + '?subject=' + subject + '&body=' + body}>
                Email support
              </a>
            ) : <p>Human support is currently unavailable.</p>}
          </section>
          <section>
            <h2>Order policies</h2>
            <OrderPolicyDetails />
          </section>
        </div>
      </main>
    )}</Shop>
  );
}
