import { useContext, useId } from 'react';
import { WishlistContext } from '../wishlist';

export default function WishlistButton({ product }) {
  const wishlist = useContext(WishlistContext);
  const clipId = useId();
  if (!wishlist) return null;
  const saved = wishlist.ids.includes(product.productId);
  return (
    <button type="button" className="be-wishlist-toggle" aria-label={`Wishlist: ${product.name}`}
      aria-pressed={saved} title={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      onClick={() => wishlist.toggle(product.productId)}>
      <svg className="be-liquid-heart" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <defs><clipPath id={clipId}><path d="M12 21 3.8 12.8A5.3 5.3 0 0 1 11.3 5.3l.7.7.7-.7a5.3 5.3 0 0 1 7.5 7.5Z" /></clipPath></defs>
        {saved && <g clipPath={`url(#${clipId})`}>
          <path className="be-heart-liquid" d="M-12 0Q-6-5 0 0T12 0T24 0T36 0T48 0V28H-12Z" fill="currentColor" />
        </g>}
        <path d="M12 21 3.8 12.8A5.3 5.3 0 0 1 11.3 5.3l.7.7.7-.7a5.3 5.3 0 0 1 7.5 7.5Z"
          fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
