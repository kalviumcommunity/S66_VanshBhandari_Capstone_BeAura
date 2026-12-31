import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { pageMetadata } from '../pageMetadata';

export default function PageMetadata() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/';

  useEffect(() => {
    const { title, description, indexable } = pageMetadata(path);
    document.title = title;
    const origin = import.meta.env.VITE_SITE_URL || (import.meta.env.PROD ? window.location.origin : '');
    const canonical = origin && indexable ? new URL(path, origin).href : '';
    const nodes = [];
    function add(tag, attributes) {
      const node = document.createElement(tag);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
      document.head.append(node);
      nodes.push(node);
    }
    const defaults = [...document.querySelectorAll('[data-default-seo]')];
    defaults.forEach(node => node.remove());
    add('meta', { name: 'robots', content: indexable ? 'index, follow' : 'noindex, follow' });
    if (description) add('meta', { name: 'description', content: description });
    add('meta', { property: 'og:title', content: title });
    if (description) add('meta', { property: 'og:description', content: description });
    if (canonical) {
      add('link', { rel: 'canonical', href: canonical });
      add('meta', { property: 'og:url', content: canonical });
      add('meta', { property: 'og:image', content: new URL('/beaura-skin-banner.webp', origin).href });
    }
    return () => nodes.forEach(node => node.remove());
  }, [path]);

  return null;
}
