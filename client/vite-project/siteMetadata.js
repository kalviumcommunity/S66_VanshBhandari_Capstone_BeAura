import { publicPages, pageMetadata } from './src/pageMetadata.js';

export default function siteMetadata(siteUrl) {
  const origin = siteUrl ? new URL(siteUrl).origin : '';
  return {
    name: 'beaura-site-metadata',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const home = bundle['index.html'];
      const template = String(home.source);
      for (const path of Object.keys(publicPages)) {
        const { title, description } = pageMetadata(path);
        const tags = [
          `<meta data-default-seo name="description" content="${description}">`,
          `<meta data-default-seo property="og:title" content="${title}">`,
          `<meta data-default-seo property="og:description" content="${description}">`,
        ];
        if (origin) tags.push(
          `<link data-default-seo rel="canonical" href="${origin}${path}">`,
          `<meta data-default-seo property="og:url" content="${origin}${path}">`,
          `<meta data-default-seo property="og:image" content="${origin}/beaura-skin-banner.webp">`,
        );
        const html = template.replace(/<title>.*?<\/title>/, `<title>${title}</title>\n    ${tags.join('\n    ')}`);
        if (path === '/') home.source = html;
        else this.emitFile({ type: 'asset', fileName: `${path.slice(1)}/index.html`, source: html });
      }
      const robots = 'User-agent: *\nAllow: /\n' + (origin ? `Sitemap: ${origin}/sitemap.xml\n` : '');
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
      const urls = origin ? Object.keys(publicPages).map(path => `  <url><loc>${origin}${path}</loc></url>`).join('\n') : '';
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
    },
  };
}

