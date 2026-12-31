import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import useProfile from '../useProfile';
import Shop from './Shop';
import ProductCard from './ProductCard';
import AskBeAura from './AskBeAura';
import { magneticButton } from '../magneticButton';
import { displayTag } from '../catalogue';

const categoriesByAudience = {
  men: ['all', 'skincare', 'haircare', 'beardcare'],
  women: ['all', 'skincare', 'haircare']
};

export default function AudienceDashboard({ audience }) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const hasChatIntent = location.state?.openBeAuraChat === true;
  const askRequested = hasChatIntent && navigationType !== 'POP';
  const { user, failed, setUser } = useProfile(askRequested);
  const [category, setCategory] = useState('all');

  useEffect(() => {
    if (!user || !hasChatIntent) return;
    const state = { ...location.state };
    delete state.openBeAuraChat;
    navigate(location, { replace: true, state, preventScrollReset: true });
  }, [user, hasChatIntent, location, navigate]);

  const isWomen = audience === 'women';
  const title = isWomen ? "Women's collection" : "Men's collection";
  const otherPath = isWomen ? '/user-dashboard' : '/women-dashboard';
  const otherLabel = isWomen ? "Men's collection" : "Women's collection";
  const backPath = isWomen ? '/women-dashboard' : '/user-dashboard';

  if (failed) {
    return (
      <main className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
        <div role="alert" className="rounded-xl border border-outline-variant/25 bg-surface-container-lowest p-6 space-y-4 max-w-sm w-full">
          <p className="text-on-surface">Unable to load your profile.</p>
          <button onClick={() => window.location.reload()}
            className="rounded-lg bg-primary text-on-primary px-4 py-2 text-sm font-medium transition-colors hover:bg-primary-container">
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-surface text-on-surface-variant flex items-center justify-center p-6">
        <p role="status" className="text-sm">Loading dashboard…</p>
      </main>
    );
  }

  return (
    <Shop storefront profile={user} onProfileSaved={setUser}>
      {(result, add, retry, _cachedUser, openProfile) => {
        const audienceProducts = (result?.products ?? []).filter(
          (p) => Array.isArray(p.audience) && p.audience.includes(audience)
        );
        const visibleProducts = category === 'all'
          ? audienceProducts
          : audienceProducts.filter((p) => p.category === category);

        return (
          <main className="be-width be-page space-y-12">
            {/* Header & Ask BeAura */}
            <section className="grid lg:grid-cols-12 gap-8 items-start border-b border-outline-variant/20 pb-10">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                  <span>{title}</span>
                  <span aria-hidden="true">·</span>
                  <Link to={otherPath} className="underline underline-offset-4 hover:text-primary transition-colors">
                    Switch to {otherLabel}
                  </Link>
                </div>
                <h1 className="be-page-title">
                  Personal care for your routine
                </h1>
                <p className="text-on-surface-variant max-w-xl text-base leading-relaxed">
                  Browse reviewed {isWomen ? "women's" : "men's"} skincare and haircare in INR, or ask BeAura for suggestions within your budget.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <AskBeAura audience={audience} openRequest={askRequested ? location.key : null} />
                  <Link
                    to={`/products?audience=${audience}`}
                    className="be-button be-secondary be-magnetic"
                    {...magneticButton}
                  >
                    <span>Open full shop</span>
                  </Link>
                </div>
              </div>

              {/* Saved Profile Card */}
              <aside className="be-dashboard-profile lg:col-span-5 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-lg font-medium text-on-surface">{user.name}</h2>
                    <p className="text-xs text-on-surface-variant">{user.email || user.phone}</p>
                  </div>
                  <button
                    onClick={openProfile}
                    className="be-button be-secondary"
                  >
                    Edit profile
                  </button>
                </div>
                <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-outline-variant/15 text-sm">
                  <div>
                    <dt className="text-xs text-on-surface-variant">Skin type</dt>
                    <dd className="font-medium text-on-surface capitalize mt-0.5">{user.skinType || 'Not set'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-on-surface-variant">Hair type</dt>
                    <dd className="font-medium text-on-surface capitalize mt-0.5">{user.hairType || 'Not set'}</dd>
                  </div>
                </dl>
              </aside>
            </section>

            {/* Live MongoDB Catalogue */}
            <section aria-labelledby="dashboard-catalogue" className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 id="dashboard-catalogue" className="font-headline text-2xl font-normal text-on-surface">
                    Catalogue
                  </h2>
                  <p className="text-sm text-on-surface-variant">
                    {result?.products ? `${visibleProducts.length} reviewed items` : 'Loading reviewed items'}
                  </p>
                </div>
                <div className="be-category-pills" role="group" aria-label="Filter by category"
                  style={{
                    '--pill-count': categoriesByAudience[audience].length,
                    '--pill-index': Math.max(0, categoriesByAudience[audience].indexOf(category))
                  }}>
                  {categoriesByAudience[audience].map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(cat)}
                      >
                        {cat === 'all' ? 'All' : displayTag(cat)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {!result && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-72 rounded-xl border border-outline-variant/20 bg-surface-container-low" />
                  ))}
                </div>
              )}

              {result?.failed && (
                <div role="alert" className="rounded-xl border border-outline-variant/25 bg-surface-container-lowest p-6 flex items-center justify-between gap-4">
                  <p className="text-sm text-on-surface">Could not load the product catalogue.</p>
                  <button
                    onClick={retry}
                    className="rounded-lg bg-primary text-on-primary px-4 py-2 text-sm font-medium transition-colors hover:bg-primary-container"
                  >
                    Retry
                  </button>
                </div>
              )}

              {result?.products && visibleProducts.length === 0 && (
                <p className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-6 text-sm text-on-surface-variant">
                  No products match this category right now.
                </p>
              )}

              {visibleProducts.length > 0 && (
                <div className="be-grid">
                  {visibleProducts.map((product) => (
                    <ProductCard key={product.productId} product={product} add={add} back={backPath} />
                  ))}
                </div>
              )}
            </section>

          </main>
        );
      }}
    </Shop>
  );
}
