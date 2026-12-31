import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import Shop from '../components/Shop';
import ProductCard from '../components/ProductCard';
import ProductArt from '../components/ProductArt';
import LoadingStatus from '../components/LoadingStatus';
import HomeHeroCarousel from '../components/HomeHeroCarousel';
import ScrollRevealSection from '../components/ScrollRevealSection';
import { displayTag } from '../catalogue';

const categoryCopy = {
  skincare: 'Cleansers, moisturizers, and everyday skin care.',
  haircare: 'Find care for your hair type and concerns.',
  beardcare: 'Explore oils and essentials for beard care.'
};

function ShopLinks({ title, filter, values }) {
  if (!values.length) return null;
  return (
    <ScrollRevealSection className="be-section">
      <h2>{title}</h2>
      <ul className="be-filter-links">
        {values.map(value => (
          <li key={value}><Link to={`/products?${new URLSearchParams({ [filter]: value })}`}>{displayTag(value)}</Link></li>
        ))}
      </ul>
    </ScrollRevealSection>
  );
}

export default function Home() {
  const { state } = useLocation();
  const [focusedCategory, setFocusedCategory] = useState(null);
  return (
    <Shop storefront>{(result, add, retry, user) => {
      const products = result?.products ?? [];
      return (
      <main className={state?.animateHomeArrival ? 'be-home be-home-arrival' : 'be-home'}>
        <section className="be-hero">
          <h1 className="sr-only">BeAura personal care</h1>
          <HomeHeroCarousel />
        </section>
        <div className="be-width">
        {products.length > 0 && (
          <ScrollRevealSection className="be-section" aria-labelledby="home-categories">
            <h2 id="home-categories">Shop by category</h2>
            <div className="be-grid be-category-grid" data-has-selection={Boolean(focusedCategory)}>
              {[...new Map(products.map(product => [product.category, product])).values()].map(product => (
                <article className="be-category" key={product.category} data-selected={focusedCategory === product.category}>
                  <div>
                    <h3><button className="be-category-select" type="button"
                      aria-pressed={focusedCategory === product.category}
                      onClick={() => setFocusedCategory(current => current === product.category ? null : product.category)}>
                      {displayTag(product.category)}
                    </button></h3>
                    <p>{categoryCopy[product.category]}</p>
                    <Link className="be-category-action" to={`/products?category=${encodeURIComponent(product.category)}`}
                      aria-label={`Explore ${displayTag(product.category)}`}>Explore <span aria-hidden="true">→</span></Link>
                  </div>
                  <ProductArt product={product} compact />
                </article>
              ))}
            </div>
          </ScrollRevealSection>
        )}
        <ScrollRevealSection className="be-home-assistant" aria-labelledby="home-assistant">
          <div>
            <h2 id="home-assistant">Ask BeAura</h2>
            <p>Tell us what you’re looking for and what you’d like to spend.</p>
          </div>
          <Link className="be-button" to={user ? '/user-dashboard' : '/login'}>Get suggestions</Link>
        </ScrollRevealSection>
        <ScrollRevealSection className="be-section" aria-labelledby="catalogue-preview">
          <div className="be-section-heading">
            <h2 id="catalogue-preview">Explore the catalogue</h2>
            <Link to="/products">View all products</Link>
          </div>
          {!result && <LoadingStatus>Loading products…</LoadingStatus>}
          {result?.failed && <div role="alert"><p>We couldn’t load products.</p><button className="be-button be-secondary" onClick={retry}>Retry</button></div>}
          {result?.products?.length === 0 && <p>No products are available right now.</p>}
          <div className="be-grid be-home-products">
            {products.slice(0, 4).map(product => <ProductCard key={product.productId} product={product} add={add} back="/" />)}
          </div>
        </ScrollRevealSection>
        <ShopLinks title="Shop by concern" filter="concern" values={[...new Set(products.flatMap(product => product.concerns))].sort()} />
        <ScrollRevealSection className="be-section" aria-labelledby="how-it-works">
          <h2 id="how-it-works">How it works</h2>
          <ol className="be-grid be-steps">
            <li><strong>Explore the shop</strong><p>Filter by category, skin type, or concern.</p></li>
            <li><strong>Ask for suggestions</strong><p>Sign in and tell Ask BeAura what you’re looking for and how much you want to spend.</p></li>
            <li><strong>Review your cart</strong><p>Try demo checkout without a payment.</p></li>
          </ol>
        </ScrollRevealSection>
        </div>
      </main>
      );
    }}</Shop>
  );
}
