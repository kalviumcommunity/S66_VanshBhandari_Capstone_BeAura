export const publicPages = {
  '/': ['Personalized skincare, haircare and beard care', 'Discover skincare, haircare and beard care for your everyday routine.'],
  '/products': ['Shop personal care', 'Browse skincare, haircare and beard care products in the BeAura catalogue.'],
  '/about': ['About BeAura', 'Learn how BeAura helps you build a personal care routine.'],
  '/help': ['Help Centre', 'Find help with BeAura checkout, orders, returns and exchanges.'],
  '/privacy': ['Privacy policy', 'Learn how BeAura uses account, checkout and AI chat information.'],
  '/services': ['Services', 'Explore personal care services from BeAura.'],
};

const accountTitles = {
  '/login': 'Sign in', '/signup': 'Create an account', '/cart': 'Cart',
  '/wishlist': 'Wishlist', '/orders': 'My orders', '/addresses': 'Saved addresses',
  '/setup-preferences': 'Set up preferences', '/user-dashboard': 'Dashboard',
  '/women-dashboard': 'Dashboard', '/forgot-password': 'Forgot password',
  '/reset-password': 'Reset password',
};

export function pageMetadata(path) {
  const isProduct = /^\/products\/[^/]+$/.test(path);
  const page = Object.hasOwn(publicPages, path) ? publicPages[path] : null;
  const title = page?.[0] || (isProduct ? 'Product details' : Object.hasOwn(accountTitles, path) ? accountTitles[path] : 'Page unavailable');
  return {
    title: title + ' | BeAura',
    description: page?.[1] || (isProduct ? 'View product information in the BeAura catalogue.' : ''),
    indexable: Boolean(page || isProduct),
  };
}
