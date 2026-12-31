const fs = require("fs");
const path = require("path");
const { SITE_URL, SITE_URL_TOKEN } = require("./site-url");
const { GA_MEASUREMENT_ID_TOKEN, resolveGaMeasurementId } = require("./analytics-config");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const retiredLegacyRoutes = [
  "/health-library/acupuncture-care",
  "/health-library/fascia-trigger-point",
  "/health-library/pain-nerve-signs",
  "/health-library/posture-pelvis-basics",
  "/health-library/sns-health-claims",
  "/health-library/stretch-basics",
  "/health-library/training-pain-care"
];
const required = [
  "index.html",
  "404.html",
  "app.js",
  "body-platform.js",
  "sponsor-platform.js",
  "muscle-image-loader.js",
  "body-check-ui.js",
  "body-guide.js",
  "body-guide.css",
  "ec-home-ui.js",
  "site-menu.js",
  "styles.css",
  "ec-home.css",
  "supabase-sponsor-phase1.sql",
  "home-screen/index.html",
  "sitemap.xml",
  "robots.txt",
  "site-config.json",
  "content/truth-check/articles/index.json",
  "content/truth-check/categories.json",
  "content/truth-check/related.json"
];

const missing = required.filter((file) => !fs.existsSync(path.join(dist, file)));
if (missing.length) {
  console.error("Missing dist files:");
  missing.forEach((file) => console.error(`- ${file}`));
  process.exit(1);
}

const app = fs.readFileSync(path.join(dist, "app.js"), "utf8");
["renderHome", "renderBodyCheck", "renderSnsTrust", "renderHealthLibrary"].forEach((token) => {
  if (!app.includes(token)) {
    console.error(`Missing app route token: ${token}`);
    process.exit(1);
  }
});

const notFound = fs.readFileSync(path.join(dist, "404.html"), "utf8");
if (!/data-page=["']not-found["']/.test(notFound) || !/name=["']robots["'][^>]+noindex,follow/i.test(notFound)) {
  console.error("404.html must contain the dedicated not-found marker and noindex,follow.");
  process.exit(1);
}
if (/<link\s+[^>]*rel=["']canonical["']/i.test(notFound)) {
  console.error("404.html must not contain a canonical link.");
  process.exit(1);
}

const redirects = fs.readFileSync(path.join(dist, "_redirects"), "utf8");
if (/^\s*\/\*\s+\/index\.html\s+200\s*$/m.test(redirects)) {
  console.error("Catch-all SPA rewrite must not return index.html with HTTP 200.");
  process.exit(1);
}
const netlifyConfig = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
if (/\[\[redirects\]\][\s\S]*?from\s*=\s*["']\/\*["'][\s\S]*?status\s*=\s*200/i.test(netlifyConfig)) {
  console.error("netlify.toml must not contain a catch-all HTTP 200 rewrite.");
  process.exit(1);
}

const bodyGuideRoutes = ["/body-guide/", "/body-check/lower-back/", "/body-check/neck/", "/body-check/shoulder/", "/body-check/hip/", "/body-check/knee/"];
const knownRoutes = ["/", "/health-library", "/body-check", "/clinic-profile", "/home-screen/", ...bodyGuideRoutes];
const sanityArticles = JSON.parse(fs.readFileSync(path.join(dist, "data/sanity-articles/index.json"), "utf8"));
if (sanityArticles.length < 3) {
  console.error(`Expected at least 3 Sanity articles, received ${sanityArticles.length}.`);
  process.exit(1);
}
knownRoutes.push(`/health-library/${sanityArticles[0].slug}`);
knownRoutes.forEach((route) => {
  const relative = route === "/" ? "index.html" : path.join(route.replace(/^\//, ""), "index.html");
  if (!fs.existsSync(path.join(dist, relative))) {
    console.error(`Known public route is missing its static entry: ${route}`);
    process.exit(1);
  }
});

bodyGuideRoutes.forEach((route) => {
  const relative = path.join(route.replace(/^\//, ""), "index.html");
  const html = fs.readFileSync(path.join(dist, relative), "utf8");
  if (!html.includes(`rel="canonical" href="${SITE_URL}${route}"`) || !html.includes('"@type":"BreadcrumbList"')) {
    console.error(`${route} is missing its canonical or BreadcrumbList.`);
    process.exit(1);
  }
});

const lowerBackGuide = fs.readFileSync(path.join(dist, "body-check", "lower-back", "index.html"), "utf8");
if (
  !lowerBackGuide.includes('/body-check/?part=lowback') ||
  !lowerBackGuide.includes('<h1>腰のセルフチェック｜中央・横・骨盤の上と動きから整理</h1>') ||
  !lowerBackGuide.includes('気になる場所を選ぶ') ||
  !lowerBackGuide.includes('気になる動きを選ぶ') ||
  lowerBackGuide.includes('data-body-selector')
) {
  console.error("Lower-back SEO hub is missing its precision entry or current guide content.");
  process.exit(1);
}

const bodyPlatform = fs.readFileSync(path.join(dist, "body-platform.js"), "utf8");
if (!bodyPlatform.includes("normalizeRecord") || !bodyPlatform.includes("sponsorContext")) {
  console.error("Body platform history or sponsor-ready context is missing.");
  process.exit(1);
}
const homeScripts = fs.readFileSync(path.join(dist, "index.html"), "utf8");
if (!homeScripts.includes("/body-platform.js") || homeScripts.indexOf("/body-platform.js") > homeScripts.indexOf("/body-check-ui.js")) {
  console.error("body-platform.js must load before body-check-ui.js.");
  process.exit(1);
}
if (!homeScripts.includes("/sponsor-platform.js") || homeScripts.indexOf("/sponsor-platform.js") > homeScripts.indexOf("/body-check-ui.js")) {
  console.error("sponsor-platform.js must load before body-check-ui.js.");
  process.exit(1);
}
if (!homeScripts.includes("/muscle-image-loader.js") || homeScripts.indexOf("/muscle-image-loader.js") > homeScripts.indexOf("/body-check-ui.js")) {
  console.error("muscle-image-loader.js must load before body-check-ui.js.");
  process.exit(1);
}
if (!homeScripts.includes('class="home-screen-help-link"') || !homeScripts.includes('href="/home-screen/"')) {
  console.error("Homepage is missing the home-screen setup link beside the menu.");
  process.exit(1);
}
if (
  !homeScripts.includes('data-nav-section="check">セルフチェック</a>') ||
  !homeScripts.includes('data-nav-section="records">記録・比較について</a>') ||
  !homeScripts.includes('<span class="home-screen-help-label"><span>ホーム画面に</span><span>追加</span></span>')
) {
  console.error("Homepage header is missing the current menu or explicit home-screen label.");
  process.exit(1);
}
const siteMenu = fs.readFileSync(path.join(dist, "site-menu.js"), "utf8");
if (!siteMenu.includes('event.key === "Escape"') || !siteMenu.includes('window.addEventListener("popstate"')) {
  console.error("Shared menu behavior is missing keyboard or history handling.");
  process.exit(1);
}
bodyGuideRoutes.forEach((route) => {
  if (!homeScripts.includes(`href="${route}"`)) {
    console.error(`Homepage initial HTML is missing a direct body-guide link to ${route}.`);
    process.exit(1);
  }
});
if (app.includes(SITE_URL_TOKEN)) {
  console.error("app.js still contains an unresolved SITE_URL token.");
  process.exit(1);
}

const siteConfig = JSON.parse(fs.readFileSync(path.join(dist, "site-config.json"), "utf8"));
if (siteConfig.siteUrl !== SITE_URL) {
  console.error(`site-config.json has an incorrect siteUrl: ${siteConfig.siteUrl}`);
  process.exit(1);
}
const gaMeasurementId = resolveGaMeasurementId();
if (siteConfig.gaMeasurementId !== gaMeasurementId) {
  console.error(`site-config.json has an incorrect GA4 measurement ID: ${siteConfig.gaMeasurementId}`);
  process.exit(1);
}
const homeWithAnalytics = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const analyticsBootstrap = fs.readFileSync(path.join(dist, "analytics-bootstrap.js"), "utf8");
if (!homeWithAnalytics.includes('/analytics-bootstrap.js?v=local-safe-1') || analyticsBootstrap.includes(GA_MEASUREMENT_ID_TOKEN) || !analyticsBootstrap.includes(`googletagmanager.com/gtag/js?id=${gaMeasurementId}`) || !analyticsBootstrap.includes(`window.gtag("config", "${gaMeasurementId}")`)) {
  console.error("Homepage GA4 bootstrap is missing or unresolved.");
  process.exit(1);
}
const libraryScript = fs.readFileSync(path.join(dist, "sanity-health-library.js"), "utf8");
if (libraryScript.includes("line.me/R/ti/p/") || !libraryScript.includes("https://lin.ee/zjL9tPK")) {
  console.error("Health library LINE reservation URL is incorrect.");
  process.exit(1);
}
if (
  !libraryScript.includes('id="libraryCheckTitle">人体図から体をチェック</h2>') ||
  !libraryScript.includes('id="featuredArticleTitle">最新記事</h2>') ||
  !libraryScript.includes('class="library-category-card-icon"') ||
  !libraryScript.includes('class="library-category-card-description"') ||
  libraryScript.includes('id="librarySearch"') ||
  libraryScript.includes("library-new-articles-section") ||
  libraryScript.includes('id="recommendedArticlesTitle"') ||
  libraryScript.includes('id="recommendedCategoryTitle"')
) {
  console.error("Health library must show the body check, one latest article, categories, and all articles without legacy search or recommendation sections.");
  process.exit(1);
}

const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8");
if ([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].some((match) => !match[1].startsWith(`${SITE_URL}/`) && match[1] !== SITE_URL)) {
  console.error(`sitemap.xml contains a URL outside SITE_URL (${SITE_URL}).`);
  process.exit(1);
}
bodyGuideRoutes.forEach((route) => {
  if (!sitemap.includes(`<loc>${SITE_URL}${route}</loc>`)) {
    console.error(`${route} is missing from sitemap.xml.`);
    process.exit(1);
  }
});
if (!sitemap.includes(`<loc>${SITE_URL}/home-screen/</loc>`)) {
  console.error("/home-screen/ is missing from sitemap.xml.");
  process.exit(1);
}
const libraryIndex = fs.readFileSync(path.join(dist, "health-library", "index.html"), "utf8");
const libraryUrl = `${SITE_URL}/health-library/`;
if (!libraryIndex.includes(`rel="canonical" href="${libraryUrl}"`) ||
    !libraryIndex.includes(`property="og:url" content="${libraryUrl}"`) ||
    !libraryIndex.includes(`"url":"${libraryUrl}"`) ||
    !libraryIndex.includes(`"item":"${libraryUrl}"`) ||
    Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)).filter((match) => match[1] === libraryUrl).length !== 1 ||
    sitemap.includes(`<loc>${SITE_URL}/health-library</loc>`)) {
  console.error("Health library canonical, Open Graph, structured data and unique sitemap URL must use the same trailing-slash URL.");
  process.exit(1);
}
if (!libraryIndex.includes('data-prerendered="health-library-list"')) {
  console.error("Health library initial HTML is missing its crawlable article list.");
  process.exit(1);
}
const bodyCheckPosition = libraryIndex.indexOf('class="library-check-banner library-check-banner-top"');
const latestArticlePosition = libraryIndex.indexOf('class="library-section library-featured-section"');
const categoryListPosition = libraryIndex.indexOf('class="library-section library-category-filter-section"');
const allArticlesPosition = libraryIndex.indexOf('id="allArticlesTitle"');
if (
  bodyCheckPosition < 0 ||
  latestArticlePosition < 0 ||
  categoryListPosition < 0 ||
  allArticlesPosition < 0 ||
  !(bodyCheckPosition < latestArticlePosition && latestArticlePosition < categoryListPosition && categoryListPosition < allArticlesPosition)
) {
  console.error("Health library initial HTML must order the body check, latest article, categories, and all articles.");
  process.exit(1);
}
if (
  !libraryIndex.includes("<h1>健康コラム</h1>") ||
  !libraryIndex.includes('class="library-list" id="libraryList"') ||
  libraryIndex.includes("prerendered-latest-article") ||
  libraryIndex.includes("prerendered-category-list") ||
  libraryIndex.includes("prerendered-article-list")
) {
  console.error("Health library initial HTML must match the current client-rendered layout without legacy list styles.");
  process.exit(1);
}
const categoryPaths = Array.from(sitemap.matchAll(new RegExp(`<loc>${SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(/health-library/category/[^<]+)</loc>`, "g")), (match) => match[1]);
const categoryIndexes = categoryPaths.map((categoryPath) => fs.readFileSync(path.join(dist, categoryPath.replace(/^\//, ""), "index.html"), "utf8"));
sanityArticles.forEach((article) => {
  const encodedSlug = String(article.slug).split("/").map(encodeURIComponent).join("/");
  const href = `href="/health-library/${encodedSlug}/"`;
  if (!libraryIndex.includes(href) && !categoryIndexes.some((categoryIndex) => categoryIndex.includes(href))) {
    console.error(`Health library and category initial HTML do not link to ${article.slug}.`);
    process.exit(1);
  }
});
categoryPaths.forEach((categoryPath) => {
  if (!libraryIndex.includes(`href="${categoryPath}"`)) {
    console.error(`Health library initial HTML does not link to category page ${categoryPath}.`);
    process.exit(1);
  }
});
const robots = fs.readFileSync(path.join(dist, "robots.txt"), "utf8");
if (!robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`)) {
  console.error("robots.txt has an incorrect sitemap URL.");
  process.exit(1);
}
retiredLegacyRoutes.forEach((route) => {
  const relative = path.join(route.replace(/^\//, ""), "index.html");
  if (fs.existsSync(path.join(dist, relative))) {
    console.error(`Retired placeholder route still has a static entry: ${route}`);
    process.exit(1);
  }
  if (sitemap.includes(`${route}</loc>`) || sitemap.includes(`${route}/</loc>`)) {
    console.error(`Retired placeholder route is still listed in sitemap.xml: ${route}`);
    process.exit(1);
  }
});

const routeMetadata = {
  "/faq": {
    title: "よくある質問 | Health Check Lab",
    description: "Health Check Labの使い方、セルフチェックの位置づけ、匿名データの扱いなど、よくある質問に回答します。"
  },
  "/home-screen/": {
    title: "ホーム画面に追加する方法 | Health Check Lab",
    description: "Health Check LabをiPhoneやAndroidのホーム画面に追加し、次回から1タップで開く方法を説明します。アプリのダウンロードは不要です。"
  }
};
const descriptions = new Set();
Object.entries(routeMetadata).forEach(([route, metadata]) => {
  const relative = path.join(route.replace(/^\//, ""), "index.html");
  const html = fs.readFileSync(path.join(dist, relative), "utf8");
  const canonical = `${SITE_URL}${route}`;
  if (!html.includes(`<title>${metadata.title}</title>`)) {
    console.error(`${route} has an incorrect title.`);
    process.exit(1);
  }
  if (!html.includes(`content="${metadata.description}"`)) {
    console.error(`${route} has an incorrect meta description.`);
    process.exit(1);
  }
  if (!html.includes(`rel="canonical" href="${canonical}"`)) {
    console.error(`${route} has an incorrect canonical.`);
    process.exit(1);
  }
  if (descriptions.has(metadata.description)) {
    console.error(`${route} reuses another page's meta description.`);
    process.exit(1);
  }
descriptions.add(metadata.description);
});

const bodyCheckEntry = fs.readFileSync(path.join(dist, "body-check", "index.html"), "utf8");
if (!/name="robots" content="noindex,follow"/.test(bodyCheckEntry) || /rel="canonical"/.test(bodyCheckEntry)) {
  console.error("/body-check/ must be noindex,follow without a canonical.");
  process.exit(1);
}
for (const retiredRoute of ["about", "health-check", "community"]) {
  if (fs.existsSync(path.join(dist, retiredRoute, "index.html"))) {
    console.error(`Retired route is still published: /${retiredRoute}/`);
    process.exit(1);
  }
}
for (const removedRoute of ["body-check", "about", "health-check", "community"]) {
  if (sitemap.includes(`<loc>${SITE_URL}/${removedRoute}</loc>`) || sitemap.includes(`<loc>${SITE_URL}/${removedRoute}/</loc>`)) {
    console.error(`Non-index route is still in sitemap: /${removedRoute}/`);
    process.exit(1);
  }
}
if (!redirects.includes("/about/ /clinic-profile/ 301") || !redirects.includes("/about /clinic-profile/ 301")) {
  console.error("/about/ must redirect permanently to /clinic-profile/.");
  process.exit(1);
}

const home = fs.readFileSync(path.join(dist, "index.html"), "utf8");
if (!home.includes(`rel="canonical" href="${SITE_URL}/"`) || !home.includes(`property="og:url" content="${SITE_URL}/"`)) {
  console.error("Homepage canonical or Open Graph URL does not match SITE_URL.");
  process.exit(1);
}
if (!home.includes(`"url": "${SITE_URL}/"`) || home.includes(SITE_URL_TOKEN)) {
  console.error("Homepage JSON-LD or SITE_URL token replacement is incorrect.");
  process.exit(1);
}

const homeScreenGuide = fs.readFileSync(path.join(dist, "home-screen", "index.html"), "utf8");
if (
  !homeScreenGuide.includes(`rel="canonical" href="${SITE_URL}/home-screen/"`) ||
  !homeScreenGuide.includes("iPhone") ||
  !homeScreenGuide.includes("Android") ||
  !homeScreenGuide.includes("ホーム画面に追加") ||
  !homeScreenGuide.includes("ショートカットを作成") ||
  homeScreenGuide.includes(SITE_URL_TOKEN)
) {
  console.error("Home-screen setup guide is incomplete or contains unresolved metadata.");
  process.exit(1);
}

console.log("Dist page check passed.");
