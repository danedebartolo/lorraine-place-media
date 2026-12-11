// Netlify build step: decides whether search engines may index this deploy.
//
// Indexing is OFF by default. It is turned on only when BOTH are true:
//   1. Netlify's CONTEXT is "production" (not a deploy preview or branch deploy)
//   2. The environment variable ALLOW_INDEXING is set to "true" in Netlify
//
// Every other deploy gets a robots.txt that blocks crawlers plus an
// X-Robots-Tag: noindex header, so previews never show up in search.
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const context = process.env.CONTEXT || 'local';
const allow = context === 'production' && String(process.env.ALLOW_INDEXING).toLowerCase() === 'true';

const robotsAllow = `User-agent: *\nAllow: /\n\nSitemap: https://www.lorraineplacemedia.com/sitemap.xml\n`;
const robotsBlock = `# Indexing disabled for this deploy (context: ${context}).\nUser-agent: *\nDisallow: /\n`;

writeFileSync(join(root, 'robots.txt'), allow ? robotsAllow : robotsBlock);
writeFileSync(join(root, '_headers'), allow ? '' : `/*\n  X-Robots-Tag: noindex, nofollow\n`);

console.log(`[netlify-build] context=${context} indexing=${allow ? 'ENABLED' : 'disabled'}`);
