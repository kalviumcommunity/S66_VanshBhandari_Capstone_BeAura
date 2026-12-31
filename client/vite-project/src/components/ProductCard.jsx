import AddToCartButton from './AddToCartButton';
import { createElement } from 'react';
import { Link } from 'react-router-dom';
import ProductPhoto from './ProductPhoto';
import WishlistButton from './WishlistButton';
import { displayTag, inr } from '../catalogue';

export default function ProductCard({ product, add, back, Heading = 'h3' }) {
  const { productId, name, brand, quantity, unit, concerns, benefits, pricePaise } = product;
  return (
    <article className="be-product">
      <Link to={`/products/${productId}`} state={{ back }} className="be-product-link">
        <ProductPhoto product={product} />
        <p className="be-detail">{brand} · {quantity} {unit}</p>
        {createElement(Heading, null, name)}
      </Link>
      {benefits?.length ? <p className="be-concerns">{benefits.join(' · ')}</p> :
        concerns.length > 0 && <p className="be-concerns">{concerns.map(displayTag).join(' · ')}</p>}
      <div className="be-product-actions">
        <strong>{inr(pricePaise)}</strong>
        <div className="be-product-controls">
          <WishlistButton product={product} />
          <AddToCartButton product={product} add={add} className="be-button be-secondary" />
        </div>
      </div>
    </article>
  );
}
