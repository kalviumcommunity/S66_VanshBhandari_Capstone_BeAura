import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import ScrollRevealSection from '../components/ScrollRevealSection';
import { displayTag, matchesProduct } from '../catalogue';
import Shop from '../components/Shop';

export default function Products({ discovery = false }) {
  const [params, setParams] = useSearchParams();
  const query = params.get('q')?.slice(0, 100) ?? '';
  function filter(key, label, choices) {
    const value = params.get(key) || '';
    return (
      <div className="be-filter">
        <span id={`filter-${key}`}>{label}</span>
        <details className="be-filter-menu"
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}
          onKeyDown={event => {
            if (event.key === 'Escape' && event.currentTarget.open) {
              event.preventDefault();
              event.currentTarget.open = false;
              event.currentTarget.firstElementChild.focus();
            }
          }}>
          <summary aria-labelledby={`filter-${key} filter-value-${key}`}>
            <span id={`filter-value-${key}`}>{value ? displayTag(value) : 'All'}</span>
            <span className="material-symbols-outlined" aria-hidden="true">expand_more</span>
          </summary>
          <ul aria-labelledby={`filter-${key}`}>
            {['', ...choices].map(choice => (
              <li key={choice}>
                <button type="button" aria-pressed={choice === value} onClick={event => {
                  const menu = event.currentTarget.closest('details');
                  menu.open = false;
                  menu.firstElementChild.focus();
                  const next = new URLSearchParams(params);
                  if (choice) next.set(key, choice);
                  else next.delete(key);
                  setParams(next);
                }}>
                  {choice ? displayTag(choice) : 'All'}
                  {choice === value && <span className="material-symbols-outlined" aria-hidden="true">check</span>}
                </button>
              </li>
            ))}
          </ul>
        </details>
      </div>
    );
  }
  return (
    <Shop>{({ products }, add) => {
      const visible = products.filter(p =>
        matchesProduct(p, query) &&
        (!params.get('category') || p.category === params.get('category')) &&
        (!params.get('audience') || p.audience.includes(params.get('audience'))) &&
        (!params.get('skinType') || p.skinTypes.includes(params.get('skinType'))) &&
        (!params.get('concern') || p.concerns.includes(params.get('concern'))));
      const concerns = [...new Set(products.flatMap(p => p.concerns))].sort();
      return (
        <main className="be-width be-page">
          <h1 className="be-page-title">
            {discovery ? 'Explore by concern' : 'Personal care'}
          </h1>
          {query && <p className="mb-4">Search results for “{query}”</p>}
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            {filter('category', 'Category', ['skincare','haircare','beardcare'])}
            {filter('audience', 'Section', ['men','women'])}
            {filter('skinType', 'Skin type', ['normal','dry','oily','combination','sensitive'])}
            {filter('concern', 'Concern', concerns)}
          </div>
          <div className="my-6 flex gap-6 text-sm">
            <p role="status">{visible.length ? visible.length + ' products' : 'No matching products'}</p>
            <button className="underline" onClick={() => setParams({})}>Clear filters</button>
          </div>
          <ScrollRevealSection className="be-grid be-home-products" aria-label="Matching products">
            {visible.map(p => (
              <ProductCard key={p.productId} product={p} add={add} Heading="h2"
                back={(discovery ? '/services?' : '/products?') + params} />
            ))}
          </ScrollRevealSection>
        </main>
      );
    }}</Shop>
  );
}
