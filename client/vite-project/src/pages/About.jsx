import { Link } from 'react-router-dom';
import Shop from '../components/Shop';

export default function About() {
  return (
    <Shop storefront>{(_result, _add, _retry, user) => (
      <main className="be-width be-page">
        <h1 className="be-page-title">About BeAura</h1>
        <p className="mb-6 max-w-2xl">Explore skincare, haircare and beard care from BeAura’s reviewed catalogue. Ask BeAura uses the preferences and budget you share to suggest products and simple routines.</p>
        <p className="mb-6 max-w-2xl">Ask BeAura offers general shopping guidance. The checkout is a demo with no payment or delivery.</p>
        <div className="be-actions">
          <Link className="be-button" to={user ? '/user-dashboard' : '/login'}>Open Ask BeAura</Link>
          <Link className="be-button be-secondary" to="/products">Browse products</Link>
        </div>
      </main>
    )}</Shop>
  );
}
