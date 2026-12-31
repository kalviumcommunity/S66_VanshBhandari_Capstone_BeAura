import { useState } from 'react';
import { displayTag } from '../catalogue';
import ProductCard from './ProductCard';

export default function ProductSuggestions({ products, add }) {
  const [category, setCategory] = useState('all');
  if (!products.length) return null;

  const categories = ['all', ...new Set(products.map(product => product.category))];
  const selected = categories.includes(category) ? category : 'all';
  const matches = selected === 'all' ? products : products.filter(product => product.category === selected);

  return (
    <section className="be-section be-product-suggestions" aria-labelledby="product-suggestions">
      <h2 id="product-suggestions">You may also like</h2>
      <div className="be-suggestion-filters" role="group" aria-label="Filter suggested products">
        {categories.map(value => (
          <button key={value} type="button" aria-pressed={selected === value} onClick={() => setCategory(value)}>
            {value === 'all' ? 'All' : displayTag(value)}
          </button>
        ))}
      </div>
      <div className="be-grid">
        {matches.slice(0, 6).map(product => <ProductCard key={product.productId} product={product} add={add} />)}
      </div>
    </section>
  );
}
