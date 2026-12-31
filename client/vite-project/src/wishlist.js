import { createContext } from 'react';

export const WishlistContext = createContext(null);

export function readWishlist() {
  try {
    const ids = JSON.parse(localStorage.getItem('beaura_wishlist') ?? '[]');
    return Array.isArray(ids) ? [...new Set(ids.filter(Number.isSafeInteger))] : [];
  } catch {
    return [];
  }
}
