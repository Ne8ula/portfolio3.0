// Amendment 13 public-route proof. Run against either local dev or local production.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { readFacts } = require('./facts.cjs');
const { root } = require('./lib.cjs');

async function main() {
  const base = new URL(process.argv[2] || 'http://localhost:3000');
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) && /^https?:$/.test(base.protocol), 'expected a local server');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const baseline = 'e8de923';
  const changed = git('diff', '--name-only', baseline, '--', 'lib/projects/catalog.ts',
    'lib/portfolio/profile.ts', 'content/portfolio-approvals.json', 'tests/unit/__snapshots__', 'public/v4/plate-*');
  assert.equal(changed, '', 'protected tracked files differ from the tea checkpoint: ' + changed);
  const { slugs } = readFacts();
  assert.equal(slugs.length, 6, 'expected the six public projects in the amendment baseline');

  const browser = await chromium.launch({ channel: 'chromium' });
  try {
    const page = await browser.newPage({ javaScriptEnabled: false });
    const get = async route => {
      const response = await page.request.get(new URL(route, base).href, { maxRedirects: 0 });
      assert.equal(response.status(), 200, route + ' HTTP status');
      return response;
    };
    const projects = await (await get('/portfolio.json')).json();
    const xml = await (await get('/sitemap.xml')).text();
    const html = await (await get('/projects')).text();
    // Parse server responses in a detached document. No hydration or font requests are needed.
    const routes = await page.evaluate(({ xml, html, origin }) => {
      const parser = new DOMParser();
      const sitemap = parser.parseFromString(xml, 'application/xml');
      if (sitemap.querySelector('parsererror')) throw Error('Invalid sitemap XML');
      const listing = parser.parseFromString(html, 'text/html');
      const projectPaths = urls => urls.map(url => new URL(url, origin).pathname)
        .filter(path => path.startsWith('/projects/') && path !== '/projects/')
        .map(path => path.slice('/projects/'.length).replace(/\/$/, ''));
      return {
        sitemap: projectPaths(Array.from(sitemap.querySelectorAll('loc'), loc => loc.textContent)),
        listing: projectPaths(Array.from(listing.querySelectorAll('main a[href]'), link => link.getAttribute('href'))),
      };
    }, { xml, html, origin: base.origin });
    const json = projects.projects.map(project => project.slug);
    assert.deepEqual(json, slugs, 'portfolio JSON catalogue order');
    assert.deepEqual(routes.listing, slugs, 'server-rendered project listing and order');
    assert.deepEqual([...routes.sitemap].sort(), [...slugs].sort(), 'sitemap project entries');
    console.log(JSON.stringify({ checkout: git('rev-parse', 'HEAD'), baseline, origin: base.origin,
      json, ...routes, protectedTrackedFilesMatch: true }, null, 2));
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
