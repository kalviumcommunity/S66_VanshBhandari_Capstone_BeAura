import { Link, useSearchParams } from 'react-router-dom';
import ProductArt from '../components/ProductArt';
import Shop from '../components/Shop';
import { inr } from '../catalogue';

export default function Products({ discovery = false }) {
  const [params, setParams] = useSearchParams();
  function filter(key, label, choices) {
    return (
      <label className="text-sm grid gap-2">
        {label}
        <select className="capitalize rounded-xl border-outline-variant bg-white text-sm"
          value={params.get(key) || ''} onChange={event => {
            const next = new URLSearchParams(params);
            if (event.target.value) next.set(key, event.target.value);
            else next.delete(key);
            setParams(next);
          }}>
          <option value="">All</option>
          {choices.map(choice => <option key={choice} value={choice}>{choice}</option>)}
        </select>
      </label>
    );
  }
  return (
    <Shop>{({ products }, add) => {
      const visible = products.filter(p =>
        (!params.get('category') || p.category === params.get('category')) &&
        (!params.get('audience') || p.audience.includes(params.get('audience'))) &&
        (!params.get('skinType') || p.skinTypes.includes(params.get('skinType'))) &&
        (!params.get('concern') || p.concerns.includes(params.get('concern'))));
      const concerns = [...new Set(products.flatMap(p => p.concerns))].sort();
      return (
        <main className="pt-28 pb-24 px-6 md:px-12 max-w-7xl mx-auto">
          <p className="text-xs uppercase tracking-widest text-secondary mb-3">BeAura collection</p>
          <h1 className="font-headline text-4xl md:text-6xl text-primary mb-8">
            {discovery ? 'Explore by concern' : 'Personal care'}
          </h1>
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
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {visible.map(p => (
              <article key={p.productId} className="flex flex-col gap-3">
                <Link to={'/products/' + p.productId} state={{ back: (discovery ? '/services?' : '/products?') + params }}>
                  <ProductArt product={p} />
                  <p className="mt-5 text-sm text-secondary">{p.brand} · {p.quantity} {p.unit}</p>
                  <h2 className="text-2xl font-headline text-primary hover:underline">{p.name}</h2>
                </Link>
                <div className="flex mt-auto justify-between items-center">
                  <strong>{inr(p.pricePaise)}</strong>
                  <button className="bg-primary text-white rounded-full px-5 py-3 text-sm" onClick={() => add(p)}>Add to cart</button>
                </div>
              </article>
            ))}
          </div>
        </main>
      );
    }}</Shop>
  );
}
