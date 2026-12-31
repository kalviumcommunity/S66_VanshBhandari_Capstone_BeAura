import AddToCartButton from '../components/AddToCartButton';
import { Link, useParams, useLocation } from 'react-router-dom';
import Shop from '../components/Shop';
import ProductPhoto from '../components/ProductPhoto';
import WishlistButton from '../components/WishlistButton';
import { inr } from '../catalogue';

export default function ProductDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  return (
    <Shop key={id} detailId={id}>{({ product, products }, add) => {
      const available = product && products.some(p => p.productId === product.productId);
      return (
        <main className="pt-28 pb-20 px-6 max-w-6xl mx-auto">
          <Link className="underline text-primary" to={state?.back || '/products'}>Back to collection</Link>
          {!available ? <h1 className="text-3xl mt-8">Product unavailable</h1> : (
            <article className="grid md:grid-cols-2 gap-10 mt-8">
              <ProductPhoto product={product} loading="eager" />
              <div className="space-y-5">
                <p className="text-secondary">{product.brand} · {product.quantity} {product.unit}</p>
                <h1 className="text-primary font-headline text-4xl">{product.name}</h1>
                {product.benefits?.length > 0 && <p className="be-concerns">{product.benefits.join(' · ')}</p>}
                <p className="text-2xl">{inr(product.pricePaise)}</p>
                {product.minAge && <p>Brand age guidance · {product.minAge}+</p>}
                <AddToCartButton product={product} add={add} className="be-button" />
                <WishlistButton product={product} />
                <details className="be-product-ingredients border-t pt-4">
                  <summary className="cursor-pointer">Ingredients</summary>
                  <p className="mt-3 break-words">{product.ingredients.join(', ')}</p>
                </details>
                <a className="block underline" href={product.sourceUrl} target="_blank" rel="noreferrer">View brand information</a>
              </div>
            </article>
          )}
        </main>
      );
    }}</Shop>
  );
}
