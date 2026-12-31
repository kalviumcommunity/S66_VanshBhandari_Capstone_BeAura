import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CartItemsContext } from '../cartItems';
import StoreLayout from './StoreLayout';
import ProfileModal from './ProfileModal';
import ProductSuggestions from './ProductSuggestions';
import CartPage from './CartPage';
import HomeFooter from './HomeFooter';
import LoadingStatus from './LoadingStatus';
import WishlistPage from './WishlistPage'
import DeliveryAddresses from './DeliveryAddresses';
import MyOrders from './MyOrders';
import useProfile from '../useProfile';
import CatalogueSearch from './CatalogueSearch';
import { readWishlist, WishlistContext } from '../wishlist';
import readCachedUser from '../readCachedUser';
import { loadProduct } from '../catalogue';

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem('beaura_cart') ?? '[]');
    return Array.isArray(saved) ? saved : [null];
  } catch {
    return [null];
  }
}

export default function Shop({ children, detailId, storefront = false, profile, onProfileSaved, accountPage }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [user, setUser] = useState(readCachedUser);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [lines, setLines] = useState(readCart);
  const [wishlist, setWishlist] = useState(readWishlist);
  const [cartNotice, setCartNotice] = useState(null);
  useEffect(() => {
    if (!cartNotice) return;
    const timer = setTimeout(() => setCartNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [cartNotice]);
  const navigate = useNavigate();
  const openProfile = section => setShowProfileModal(typeof section === 'string' ? section : true);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([loadProduct('', signal), detailId ? loadProduct(detailId, signal) : null])
      .then(([list, product]) => {
        if (!signal.aborted) setResult({ products: list.products, product });
      })
      .catch(() => {
        if (!signal.aborted) setResult({ failed: true });
      });
    return () => controller.abort();
  }, [attempt, detailId]);

  const cartMessage = cartNotice && (
    <div className="be-cart-notice" role="status">
      {cartNotice.text}
      {cartNotice.added && accountPage !== 'cart' && <Link to="/cart">Go to cart</Link>}
      <button type="button" aria-label="Dismiss cart message" onClick={() => setCartNotice(null)}>×</button>
    </div>
  );

  if (!result && !storefront) return (
    <StoreLayout user={user}>
      {cartMessage}
      <main className="be-width be-page"><LoadingStatus>Loading collection…</LoadingStatus></main>
    </StoreLayout>
  );
  if (result?.failed && !storefront) return (
    <main className="p-12 space-y-4">
      <p role="alert">We couldn't load the collection.</p>
      <button className="underline" onClick={() => { setResult(null); setAttempt(attempt + 1); }}>Retry</button>
      <Link className="block underline" to="/">Back home</Link>
    </main>
  );

  const cart = [];
  for (const line of lines) {
    const product = result?.products?.find(p => p.productId === line?.productId);
    if (!product || !Number.isSafeInteger(line.count) || line.count < 1 || line.count > 99 ||
        cart.some(p => p.productId === line.productId)) continue;
    cart.push({ ...product, count: line.count });
  }
  const needsReview = Boolean(result?.products) && lines.length !== cart.length;
  function save(next) {
    localStorage.setItem('beaura_cart', JSON.stringify(next));
    setLines(next);
  }
  function removePurchased(items) {
    const purchasedCounts = new Map(items.map(item => [item.productId, item.count]));
    save(readCart().flatMap(line => {
      const purchased = purchasedCounts.get(line?.productId);
      if (!purchased) return [line];
      const remaining = line.count - purchased;
      return remaining > 0 ? [{ ...line, count: remaining }] : [];
    }));
  }
  function updateQuantity(productId, change) {
    const count = (cart.find(p => p.productId === productId)?.count ?? 0) + change;
    if (count > 99) return false;
    if (count <= 0) return save(lines.filter(line => line?.productId !== productId));
    const existing = lines.some(line => line?.productId === productId);
    save(existing
      ? lines.map(line => line?.productId === productId ? { productId, count } : line)
      : [...lines, { productId, count }]);
    return true;
  }
  function saveWishlist(ids) {
    localStorage.setItem('beaura_wishlist', JSON.stringify(ids));
    setWishlist(ids);
  }
  function bulkUpdateCart(ids, moveToWishlist) {
    const selected = new Set(ids);
    if (moveToWishlist) saveWishlist([...new Set([...wishlist, ...ids])]);
    save(lines.filter(line => !selected.has(line?.productId)));
    const count = selected.size;
    setCartNotice({
      text: `${count} ${count === 1 ? 'item' : 'items'} ${moveToWishlist ? 'moved to your wishlist' : 'removed from your cart'}.`
    });
  }

  const notice = needsReview && (
    <div role="alert" className="bg-amber-50 p-4 text-amber-950 rounded-xl">
      Unavailable or outdated cart items are excluded from your subtotal.{' '}
      <button className="underline" onClick={() => save(cart.map(({ productId, count }) => ({ productId, count })))}>
        Remove outdated items
      </button>
    </div>
  );

  const handleLogout = () => {
    setShowProfileModal(false);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/');
  };

  const handleAddToCart = product => {
    const added = updateQuantity(product.productId, 1);
    if (added && wishlist.includes(product.productId)) {
      saveWishlist(wishlist.filter(id => id !== product.productId));
    }
    const message = {
      added,
      text: added ? `${product.name} added to cart.` : 'This item is already at the cart quantity limit.'
    };
    setCartNotice(message);
  };

  const suggestions = (result?.products ?? []).filter(product => accountPage === 'cart'
    ? !cart.some(item => item.productId === product.productId)
    : !wishlist.includes(product.productId));

  return (
    <CartItemsContext.Provider value={new Set(cart.map(item => item.productId))}>
    <WishlistContext.Provider value={{ ids: wishlist, toggle: id => saveWishlist(wishlist.includes(id) ? wishlist.filter(item => item !== id) : [...wishlist, id]) }}>
    <StoreLayout user={profile ?? user} count={cart.reduce((total, item) => total + item.count, 0)}
      activeTool={accountPage === 'wishlist' || accountPage === 'cart' ? accountPage : showProfileModal ? 'profile' : undefined}
      openCart={() => navigate('/cart')} openProfile={openProfile} onLogout={handleLogout}
      openWishlist={() => navigate('/wishlist')} wishlistCount={wishlist.length}
      search={<CatalogueSearch products={result?.products} />}>
      {cartMessage}
      {needsReview && accountPage !== 'cart' && <div className="pt-24 px-6">{notice}</div>}
      {!accountPage && children(result, handleAddToCart, () => { setResult(null); setAttempt(value => value + 1); }, user, openProfile)}
      {(accountPage === 'orders' || accountPage === 'addresses') && <AccountPage addresses={accountPage === 'addresses'} />}
      {accountPage === 'wishlist' && <WishlistPage products={result.products.filter(product => wishlist.includes(product.productId))}
        add={handleAddToCart} />}
      {accountPage === 'cart' && result?.products && (
        <CartPage onBulkUpdate={bulkUpdateCart} cart={cart} notice={notice} updateQuantity={updateQuantity}
          clear={removePurchased}
          refresh={(items, unavailable) => {
            const byId = new Map(items.map(p => [p.productId, p]));
            const revise = p => p && !unavailable.includes(p.productId)
              ? { ...p, ...byId.get(p.productId) }
              : null;
            setResult(prev => ({
              products: prev.products.map(revise).filter(Boolean),
              product: revise(prev.product)
            }));
          }}>
          <ProductSuggestions products={suggestions} add={handleAddToCart} />
        </CartPage>
      )}
      <ProfileModal isOpen={Boolean(showProfileModal)} initialSection={showProfileModal} onClose={() => setShowProfileModal(false)} user={profile ?? user}
        onLogout={handleLogout} onSaved={updated => { setUser(updated); onProfileSaved?.(updated); }} />
      {accountPage === 'wishlist' && suggestions.length > 0 && (
        <div className="be-width"><ProductSuggestions products={suggestions} add={handleAddToCart} /></div>
      )}
      <HomeFooter showCheckoutInfo={accountPage === 'cart'} />
    </StoreLayout>
    </WishlistContext.Provider>
    </CartItemsContext.Provider>
  );
}

function AccountPage({ addresses }) {
  const { user, failed } = useProfile();
  return (
    <main className="be-width be-page space-y-6">
      <h1 className="be-page-title">{addresses ? 'Saved addresses' : 'My orders'}</h1>
      {failed ? <p role="alert">Couldn’t load your account. Refresh to try again.</p>
        : user ? (addresses ? <DeliveryAddresses /> : <MyOrders />) : <LoadingStatus>Loading account…</LoadingStatus>}
    </main>
  );
}
