import { Link } from 'react-router-dom';
import BrandLink from '../components/BrandLink';

export default function InformationPage({ privacy = false }) {
  return (
    <>
      <header className="be-auth-header flex justify-center px-8 py-4"><BrandLink /></header>
      <main className="be-width be-page">
        <h1 className="be-page-title">{privacy ? 'Privacy policy' : 'Page not found'}</h1>
        {privacy ? (
          <div className="max-w-2xl space-y-5 mb-6">
            <p>BeAura uses your account details to sign you in and your saved preferences to customize the catalogue. Your browser stores sign-in information to keep your session active.</p>
            <p>Checkout uses your delivery details to create a demo order. You can manage saved addresses in your account. Demo checkout does not arrange delivery.</p>
            <p>If you consent to Ask BeAura, your message and relevant context from recent turns may be sent to Gemini or OpenAI, depending on the configuration. Avoid sharing passwords or other sensitive information in chat.</p>
            <p>For privacy questions, use the <Link className="underline" to="/help">Help Centre</Link>.</p>
          </div>
        ) : <p className="mb-6">The page you’re looking for may have moved or been removed.</p>}
        <Link className="be-button" to="/">Back to home</Link>
      </main>
    </>
  );
}
