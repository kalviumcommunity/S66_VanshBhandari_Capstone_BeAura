import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProfileModal from './ProfileModal';
import CartDrawer from './CartDrawer';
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

export default function Shop({ children, detailId }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [user, setUser] = useState(readCachedUser);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [lines, setLines] = useState(readCart);
  const navigate = useNavigate();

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

  if (!result) return <p role="status" className="p-12">Loading collection…</p>;
  if (result.failed) return (
    <main className="p-12 space-y-4">
      <p role="alert">We couldn't load the collection.</p>
      <button className="underline" onClick={() => { setResult(null); setAttempt(attempt + 1); }}>Retry</button>
      <Link className="block underline" to="/">Back home</Link>
    </main>
  );

  const cart = [];
  for (const line of lines) {
    const product = result.products.find(p => p.productId === line?.productId);
    if (!product || !Number.isSafeInteger(line.count) || line.count < 1 || line.count > 99 ||
        cart.some(p => p.productId === line.productId)) continue;
    cart.push({ ...product, count: line.count });
  }
  const needsReview = lines.length !== cart.length;
  function save(next) {
    localStorage.setItem('beaura_cart', JSON.stringify(next));
    setLines(next);
  }
  function updateQuantity(productId, change) {
    const count = (cart.find(p => p.productId === productId)?.count ?? 0) + change;
    if (count > 99) return;
    if (count <= 0) return save(lines.filter(line => line?.productId !== productId));
    const existing = lines.some(line => line?.productId === productId);
    save(existing
      ? lines.map(line => line?.productId === productId ? { productId, count } : line)
      : [...lines, { productId, count }]);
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
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/');
  };

  const handleAddToCart = product => {
    updateQuantity(product.productId, 1);
    setIsCartOpen(true);
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen">
      <nav className="fixed top-0 w-full z-50 bg-[#faf9f6]/70 backdrop-blur-xl border-b border-surface-container">
        <div className="flex justify-between items-center px-4 md:px-8 py-4 max-w-7xl mx-auto">
          <Link to="/" className="font-headline text-2xl font-bold text-primary tracking-tighter">BeAura</Link>
          {user ? (

            <>
              <div className="hidden lg:flex gap-5 items-center">
                <Link to="/user-dashboard" className="font-headline text-lg tracking-tight text-on-surface-variant hover:text-primary transition-colors">Men's Dashboard</Link>
                <Link to="/women-dashboard" className="font-headline text-lg tracking-tight text-on-surface-variant hover:text-primary transition-colors">Women's Hub</Link>
                <Link to="/products" className="font-headline text-lg tracking-tight text-primary font-semibold border-b-2 border-primary pb-1">Shop</Link>
              </div>
              <div className="flex items-center gap-4">
                <button aria-label="Open cart" onClick={() => setIsCartOpen(true)} className="relative flex items-center justify-center p-2 text-on-surface-variant hover:text-primary transition-colors">
                  <span className="material-symbols-outlined">shopping_cart</span>
                  {cart.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-secondary text-white text-[10px] font-bold h-5 w-5 rounded-full flex items-center justify-center border border-white">
                      {cart.reduce((total, item) => total + item.count, 0)}
                    </span>
                  )}
                </button>
                <button onClick={handleLogout} className="text-secondary text-sm font-semibold hover:underline">Logout</button>
                <div onClick={() => setShowProfileModal(true)} className="h-10 w-10 rounded-full bg-surface-container-highest flex items-center justify-center border border-outline-variant/20 overflow-hidden cursor-pointer hover:scale-105 hover:border-primary transition-all">
                  <span className="material-symbols-outlined text-2xl text-on-surface">person</span>
                </div>
              </div>
            </>
          ) : (

            <>
              <div className="hidden lg:flex items-center gap-10">
                <Link to="/" className="font-headline text-lg tracking-tight text-on-surface-variant hover:text-primary transition-colors">Home</Link>
                <Link to="/about" className="font-headline text-lg tracking-tight text-on-surface-variant hover:text-primary transition-colors">About</Link>
              </div>
              <div className="flex items-center gap-4">
                <button aria-label="Open cart" onClick={() => setIsCartOpen(true)} className="relative flex items-center justify-center p-2 text-on-surface-variant hover:text-primary transition-colors">
                  <span className="material-symbols-outlined">shopping_cart</span>
                  {cart.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-secondary text-white text-[10px] font-bold h-5 w-5 rounded-full flex items-center justify-center border border-white">
                      {cart.reduce((total, item) => total + item.count, 0)}
                    </span>
                  )}
                </button>
                <button onClick={() => navigate('/login')} className="bg-primary text-on-primary px-6 py-2 rounded-full font-label text-xs tracking-widest uppercase hover:opacity-90 transition-all">Login</button>
              </div>
            </>
          )}
        </div>
      </nav>

      {needsReview && !isCartOpen && <div className="pt-24 px-6">{notice}</div>}
      {children(result, handleAddToCart)}
      {isCartOpen && (
        <CartDrawer cart={cart} notice={notice} updateQuantity={updateQuantity}
          close={() => setIsCartOpen(false)} clear={() => save([])}
          refresh={(items, unavailable) => {
            const byId = new Map(items.map(p => [p.productId, p]));
            const revise = p => p && !unavailable.includes(p.productId)
              ? { ...p, ...byId.get(p.productId) }
              : null;
            setResult(prev => ({
              products: prev.products.map(revise).filter(Boolean),
              product: revise(prev.product)
            }));
          }} />
      )}
      <ProfileModal isOpen={showProfileModal} onClose={() => setShowProfileModal(false)} user={user} />
    </div>
  );
}
