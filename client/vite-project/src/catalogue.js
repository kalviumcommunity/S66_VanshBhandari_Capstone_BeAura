const api = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';
const base = api + '/products';

export async function previewCart(cart, signal) {
  const items = cart.map(({ productId, count }) => ({ productId, count }));
  const response = await fetch(api + '/checkout/preview', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }), signal, cache: 'no-store'
  });
  const data = await response.json();
  if (response.status === 409 && Array.isArray(data.unavailable) && data.unavailable.length) return data;
  if (!response.ok || data.currency !== 'INR' || data.items?.length !== items.length ||
      data.items.some((p, i) => p.productId !== items[i].productId || p.count !== items[i].count ||
        !['skincare', 'haircare', 'beardcare'].includes(p.category) ||
        !Number.isSafeInteger(p.pricePaise) || p.pricePaise <= 0 || p.linePaise !== p.count * p.pricePaise) ||
      data.totalPaise !== data.items.reduce((sum, p) => sum + p.linePaise, 0)) {
    throw new Error('Invalid quote');
  }
  return data;
}
const formatter = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2
});
export const inr = paise => formatter.format(paise / 100);

export function matchesProduct(product, query) {
  const normalize = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const searchable = [product.name, product.brand, product.category, ...(product.concerns ?? [])]
    .map(normalize);
  return query.trim().split(/\s+/).map(normalize).filter(Boolean)
    .every(term => searchable.some(field => field.includes(term)));
}
export const displayTag = tag => ({
  skincare: 'Skin care', haircare: 'Hair care', beardcare: 'Beard care'
}[tag] || tag.replace(/[-_]/g, ' '));

export async function loadProduct(id, signal) {
  if (id && !/^[1-9]\d*$/.test(id)) return null;
  const response = await fetch(id ? base + '/' + id : base, { signal, cache: 'no-store' });
  if (id && [400, 404].includes(response.status)) return null;
  if (!response.ok) throw new Error('Catalogue request failed');
  const data = await response.json();
  const items = id ? [data] : data.products;
  if (!Array.isArray(items) || items.some(p => !Number.isSafeInteger(p.productId) ||
      !Number.isSafeInteger(p.pricePaise) || p.currency !== 'INR' || !Array.isArray(p.ingredients)) ||
      (id && String(data.productId) !== id)) throw new Error('Invalid catalogue response');
  return data;
}
