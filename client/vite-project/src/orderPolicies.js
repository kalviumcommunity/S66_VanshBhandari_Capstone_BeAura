export const cancellationWindowMs = 24 * 60 * 60 * 1000;
export const returnWindowMs = 7 * cancellationWindowMs;

export function isWithinOrderWindow(timestamp, windowMs, now = Date.now()) {
  if (!timestamp) return false;
  const elapsed = now - Date.parse(timestamp);
  return elapsed >= 0 && elapsed < windowMs;
}

export const orderPolicies = [
  {
    title: 'Can I cancel my order?',
    detail: 'You can request cancellation within 24 hours of placing your order. The standard cancellation window closes after 24 hours.'
  },
  {
    title: 'How do returns work?',
    detail: 'Request a return within 7 days of delivery. Our support team will confirm eligibility and share the next steps.'
  },
  {
    title: 'How do I exchange a product?',
    detail: 'Open My orders and choose Request exchange within 7 days of delivery. Exchanges depend on eligibility and replacement availability.'
  }
];
