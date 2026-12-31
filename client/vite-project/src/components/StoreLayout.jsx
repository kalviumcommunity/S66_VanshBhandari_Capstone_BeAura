import BrandLink from './BrandLink';
import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { askArrival, askSearch, dashboardPath } from '../preferenceRoutes';

const shopLinks = [
  ['/products', 'All products'],
  ['/products?category=skincare', 'Skin care'],
  ['/products?category=haircare', 'Hair care'],
  ['/products?category=beardcare', 'Beard care']
];

function ShopMenu() {
  const menu = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    function closeOutside(event) {
      if (menu.current && !menu.current.contains(event.target)) menu.current.open = false;
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  return (
    <details className="be-shop-menu" ref={menu}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !event.currentTarget.open) return;
        event.preventDefault();
        event.currentTarget.open = false;
        event.currentTarget.firstElementChild.focus();
      }}>
      <summary data-current={pathname.startsWith('/products')}>Shop <span aria-hidden="true">▾</span></summary>
      <ul>
        {shopLinks.map(([path, label]) => (
          <li key={path}><Link to={path} onClick={() => { menu.current.open = false; }}>{label}</Link></li>
        ))}
      </ul>
    </details>
  );
}

export default function StoreLayout({ user, count, openCart, openProfile, onLogout, openWishlist, wishlistCount, search, activeTool, children }) {
  const firstName = user?.name?.trim().split(/\s+/)[0];
  return (
    <div className="be-store">
      <a className="be-skip" href="#store-content">Skip to content</a>
      <header className="be-header">
        <div className="be-width be-header-inner">
          <nav className="be-nav" aria-label="Main navigation">
            <div className="be-nav-tabs">
              <NavLink to="/" end>Home</NavLink>
              <ShopMenu />
              <Link to={user ? dashboardPath(user) : '/login' + askSearch}
                state={user ? askArrival : undefined}>Ask BeAura AI</Link>
            </div>
          </nav>
          <BrandLink />
          <div className="be-actions">
            {(search || openWishlist || openCart || (user && openProfile)) && (
            <div className="be-icon-toolbar" role="group" aria-label="Store tools">
            {search}
            {openWishlist && <button className="be-header-icon" type="button" onClick={openWishlist}
              data-active={activeTool === 'wishlist'} aria-haspopup="dialog"
              aria-label={wishlistCount ? `Open wishlist, ${wishlistCount} items` : 'Open wishlist'}>
              <span className="material-symbols-outlined" aria-hidden="true">favorite</span>
              {wishlistCount > 0 && <span className="be-bag-count" aria-hidden="true">{wishlistCount}</span>}
            </button>}
            {openCart && <button className="be-header-icon" type="button" onClick={openCart}
              data-active={activeTool === 'cart'} aria-haspopup="dialog"
              aria-label={count > 0 ? `Open shopping bag, ${count} items` : 'Open shopping bag'}>
              <span className="material-symbols-outlined" aria-hidden="true">shopping_bag</span>
              {count > 0 && <span className="be-bag-count" aria-hidden="true">{count}</span>}
            </button>}
            {user && openProfile && <details className="be-profile-menu"
              onPointerEnter={event => { if (event.pointerType === 'mouse') event.currentTarget.open = true; }}
              onPointerLeave={event => {
                if (event.pointerType === 'mouse' && !event.currentTarget.contains(document.activeElement)) event.currentTarget.open = false;
              }}
              onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
              onClick={event => {
                if (event.target.closest('a, button')) event.currentTarget.open = false;
              }}
              onKeyDown={event => {
                if (event.key === 'Escape' && event.currentTarget.open) {
                  event.currentTarget.open = false;
                  event.currentTarget.firstElementChild.focus();
                }
              }}>
              <summary className="be-header-icon be-profile-trigger">
                <span className="material-symbols-outlined" aria-hidden="true">person</span>
                <span className="be-profile-greeting">{firstName ? `Hello, ${firstName}` : 'Account'}</span>
              </summary>
              <div className="be-profile-menu-panel">
                <strong>{user.name || 'Your account'}</strong>
                {user.email && <p>{user.email}</p>}
                <Link to={dashboardPath(user)}>Dashboard</Link>
                <Link to="/orders">My orders</Link>
                <Link to="/addresses">Saved addresses</Link>
                {openWishlist && <button type="button" onClick={openWishlist}>Wishlist</button>}
                <button type="button" onClick={() => openProfile('preferences')}>Edit preferences</button>
                {onLogout && <button type="button" onClick={onLogout}>Log out</button>}
              </div>
            </details>}
            </div>
            )}
            {!user && <>
              <Link to="/login">Log in</Link>
              <Link className="be-button" to="/signup">Sign up</Link>
            </>}
          </div>
        </div>
      </header>
      <div id="store-content" tabIndex={-1}>{children}</div>
    </div>
  );
}
