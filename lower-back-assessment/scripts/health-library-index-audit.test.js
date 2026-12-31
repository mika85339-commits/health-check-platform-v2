const assert = require("assert");
const path = require("path");
const { inspectInitialHtml, localPathForUrl, normalizeAuditUrl } = require("./health-library-index-audit");

const first = "https://health-check-platform-v2.netlify.app/health-library/first/";
const second = "https://health-check-platform-v2.netlify.app/health-library/second/";
const third = "https://health-check-platform-v2.netlify.app/health-library/third/";
const body = `<article><h1>記事タイトル</h1><div class="sanity-body"><p>${"本文".repeat(180)}</p></div><section class="related-section"><h2>関連記事</h2><a href="/health-library/second/">関連記事2</a><a href="/health-library/third/">関連記事3</a></section></article>`;

assert.equal(normalizeAuditUrl(`${first}?preview=1#top`), first.replace(/\/$/, ""));
assert.equal(path.basename(path.dirname(localPathForUrl("https://health-check-platform-v2.netlify.app/health-library/%E8%82%A9%E3%81%93%E3%82%8A/"))), "肩こり");
const inspected = inspectInitialHtml(body, first, [first, second, third]);
assert.equal(inspected.contentPresent, true);
assert.equal(inspected.hasH1, true);
assert.equal(inspected.normalArticleLinkCount, 2);
assert.equal(inspected.relatedArticleLinkCount, 2);

const loading = inspectInitialHtml("<main><p>記事データを読み込みます。</p></main>", first, [first]);
assert.equal(loading.contentPresent, false);
assert.match(loading.reason, /article要素/);

console.log("Health library indexability unit checks passed.");

// Exercise both asset generators with the production shell and a synthetic
// article, keeping existing route identity, lastmod and noindex exclusions.
const fs = require("fs");
const os = require("os");
const { SITE_URL } = require("./site-url");
const { generateSanitySiteAssets } = require("./sanity-site-assets");
const { generateSanityMediaAssets } = require("./sanity-media-assets");

for (const rootSuffix of ["", "/"]) {
  const fixtureDist = fs.mkdtempSync(path.join(os.tmpdir(), "hcl-canonical-"));
  try {
    fs.copyFileSync(path.join(__dirname, "..", "index.html"), path.join(fixtureDist, "index.html"));
    fs.writeFileSync(path.join(fixtureDist, "sitemap.xml"), `<urlset><url><loc>${SITE_URL}/health-library${rootSuffix}</loc><lastmod>2026-12-26</lastmod></url><url><loc>${SITE_URL}/faq</loc></url></urlset>`);
    const articles = [
      { slug: "fixture", title: "テスト記事", publishedAt: "2026-12-29", categories: [{title: "腰"}] },
      { slug: "no-index", title: "非インデックス試験", publishedAt: "2026-12-29", categories: [{title: "腰"}], seo: {noIndex: true} }
    ];
    generateSanitySiteAssets({ dist: fixtureDist, articles });
    generateSanityMediaAssets({ dist: fixtureDist, articles });
    const libraryUrl = `${SITE_URL}/health-library/`;
    const list = fs.readFileSync(path.join(fixtureDist, "health-library", "index.html"), "utf8");
    const article = fs.readFileSync(path.join(fixtureDist, "health-library", "fixture", "index.html"), "utf8");
    const category = fs.readFileSync(path.join(fixtureDist, "health-library", "category", "low-back", "index.html"), "utf8");
    const sitemap = fs.readFileSync(path.join(fixtureDist, "sitemap.xml"), "utf8");
    assert(list.includes(`rel="canonical" href="${libraryUrl}"`));
    assert(list.includes(`property="og:url" content="${libraryUrl}"`));
    assert(list.includes(`"url":"${libraryUrl}"`));
    assert(list.includes(`"item":"${libraryUrl}"`));
    for (const html of [article, category]) {
      assert(html.includes(`"item":"${libraryUrl}"`));
      assert(html.includes('href="/health-library/"'));
    }
    assert(article.includes(`rel="canonical" href="${libraryUrl}fixture/"`));
    assert.equal([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].filter(m => m[1] === libraryUrl).length, 1);
    assert(sitemap.includes(`<loc>${libraryUrl}</loc><lastmod>2026-12-26</lastmod>`));
    assert(!sitemap.includes(`<loc>${SITE_URL}/health-library</loc>`));
    assert(sitemap.includes(`<loc>${libraryUrl}fixture/</loc>`));
    assert(!sitemap.includes(`<loc>${libraryUrl}no-index/</loc>`));
    assert(sitemap.includes(`<loc>${SITE_URL}/faq</loc>`));
  } finally {
    fs.rmSync(fixtureDist, { recursive: true, force: true });
  }
}
console.log("Health library canonical and sitemap generation checks passed (2 input variants).");
