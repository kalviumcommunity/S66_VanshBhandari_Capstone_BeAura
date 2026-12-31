export const homeArrival = { replace: true, state: { animateHomeArrival: true } };

export const askSearch = '?intent=ask-beaura';
export const askArrival = { openBeAuraChat: true };

export function dashboardPath(user) {
  return user?.preferredCollection === 'women' ? '/women-dashboard' : '/user-dashboard';
}

export function afterSignIn(user, search) {
  const askBeAura = new URLSearchParams(search).get('intent') === 'ask-beaura';
  const checkout = new URLSearchParams(search).get('intent') === 'checkout';
  const help = new URLSearchParams(search).get('intent') === 'help';
  if (help) return [user.setupCompleted ? '/help' : '/setup-preferences?intent=help', { replace: true }];
  if (checkout) return user.setupCompleted ? ['/cart', { replace: true }] : ['/setup-preferences?intent=checkout', { replace: true }];
  if (!user.setupCompleted) return ['/setup-preferences' + (askBeAura ? askSearch : ''), { replace: true }];
  return askBeAura
    ? [dashboardPath(user), { replace: true, state: askArrival }]
    : ['/', homeArrival];
}
