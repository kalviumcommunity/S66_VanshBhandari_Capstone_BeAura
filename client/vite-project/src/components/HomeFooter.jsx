import BrandLink from './BrandLink';
import OrderPolicyDetails from './OrderPolicyDetails';
import { Link } from 'react-router-dom';
import { displayTag } from '../catalogue';

const categories = ['skincare', 'haircare', 'beardcare'];
const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL?.trim() ?? '';
const hasSupportEmail = /^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(supportEmail);

export default function HomeFooter({ showCheckoutInfo = false }) {
  return (
    <footer>
      {showCheckoutInfo && (
        <div className="be-width be-checkout-info" aria-label="Payment options and support">
          <ul aria-label="Checkout options">
            <li><span className="material-symbols-outlined" aria-hidden="true">credit_card</span> Online payment <small>Test mode</small></li>
            <li><span className="material-symbols-outlined" aria-hidden="true">local_shipping</span> Cash on delivery <small>Simulated</small></li>
          </ul>
          <Link className="be-text-action" to="/help">Need help?</Link>
        </div>
      )}
      <div className="be-footer">
        <div className="be-width">
        <div className="be-footer-grid">
          <div>
            <BrandLink />
            <p>Skincare, haircare, and beard care for your everyday routine.</p>
          </div>
          <nav aria-label="Explore BeAura">
            <h2>Explore</h2>
            <Link to="/about">About us</Link>
            <Link to="/products">Browse products</Link>
          </nav>
          <section className="be-footer-accordion" aria-labelledby="footer-help">
            <h2 id="footer-help">Customer care</h2>
            <details name="beaura-footer-help">
              <summary>Help Centre</summary>
              <p><Link to="/help">Open BeAura Help</Link></p>
              <p>Need to get back into your account? <Link to="/forgot-password">Reset your password</Link>.</p>
              <p>For product questions, check the product page for catalogue details.</p>
            </details>
            <details name="beaura-footer-help">
              <summary>FAQs</summary>
              <div className="be-faq">
                <OrderPolicyDetails />
                <details name="beaura-faq"><summary>Can I place a real order?</summary><p>Online checkout uses test mode and cash on delivery is simulated.</p></details>
                <details name="beaura-faq"><summary>How do suggestions work?</summary><p>Ask BeAura uses your preferences and budget to suggest products from the catalogue.</p></details>
                <details name="beaura-faq"><summary>Where can I find my orders?</summary><p>When signed in, open your profile and select My orders.</p></details>
              </div>
            </details>
            <details name="beaura-footer-help">
              <summary>Contact us</summary>
              <p><Link to="/help#support-executive">Contact a support executive</Link></p>
              {hasSupportEmail
                ? <p><a href={`mailto:${supportEmail}?subject=BeAura%20support`}>{supportEmail}</a></p>
                : <p>Support email is currently unavailable.</p>}
            </details>
          </section>
          <nav aria-label="Shop categories">
            <h2>Categories</h2>
            {categories.map(category => (
              <Link key={category} to={`/products?category=${category}`}>{displayTag(category)}</Link>
            ))}
          </nav>
        </div>
        <section className="be-footer-policies be-footer-accordion" aria-labelledby="footer-policies">
          <h2 id="footer-policies">Policies</h2>
          <details name="beaura-footer-policies">
            <summary>Terms of use</summary>
            <p>BeAura is a personal-care demo. Catalogue information is for browsing, and Ask BeAura provides general guidance. For product use, follow the packaging directions.</p>
          </details>
          <details name="beaura-footer-policies">
            <summary>Privacy overview</summary>
            <Link to="/privacy">Read the privacy policy</Link>
            <p>BeAura uses your account details to sign you in. When you consent to Ask BeAura, your messages go to Gemini or OpenAI, depending on the configuration. BeAura does not save chat history. Avoid sharing sensitive information.</p>
          </details>
          <details name="beaura-footer-policies">
            <summary>Payments, delivery and returns</summary>
            <p>Demo checkout does not charge you or ship products. It does not create a purchase to return or refund.</p>
          </details>
        </section>
        </div>
      </div>
    </footer>
  );
}
