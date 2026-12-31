import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { CartItemsContext } from '../cartItems';

export default function AddToCartButton({ product, add, className }) {
  const cartItems = useContext(CartItemsContext);
  return cartItems?.has(product.productId)
    ? <Link className={className} to="/cart">Go to cart</Link>
    : <button className={className} type="button" onClick={() => add(product)}>Add to cart</button>;
}
