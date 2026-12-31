import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';

export default function WishlistPage({ products, add }) {
  return (
    <main className="be-width be-page space-y-6">
      <h1 className="be-page-title">Wishlist</h1>
      {products.length ? (
        <div className="be-grid">
          {products.map(product => <ProductCard key={product.productId} product={product} add={add} />)}
        </div>
      ) : <div className="space-y-4"><p>No products in your wishlist.</p><Link className="be-button be-secondary" to="/products">Browse products</Link></div>}
    </main>
  );
}
