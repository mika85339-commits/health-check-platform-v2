const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const {normalizeSanityArticles, summarizeArticle} = require("./sanity-article-mapper");
const {articleHtml, articlePrerender} = require("./sanity-site-assets");
const source = fs.readFileSync("sanity-health-library.js", "utf8");
const raw = {_id:"phase-b-test", _type:"post", title:"検証用の記事", slug:"phase-b-test", excerpt:"検証用の説明",
  publishedAt:"2026-10-01T00:00:00Z", author:{name:"AI記事生成（自動検証）"},
  body:[{_type:"block", children:[{_type:"span",text:"既存の医学本文は変更しません。"}]}],
  authorship:{method:"ai-automated",verification:"independent-evidence-v1",humanReview:false}};
const article = normalizeSanityArticles([raw]).articles[0];
assert.equal(article.authorship.humanReview,false);
assert.deepEqual(summarizeArticle(article).authorship,article.authorship);
const staticHtml = articlePrerender(article, [article]);
assert.match(staticHtml,/個別の医療専門職による監修は受けていません/);
assert.match(staticHtml,/既存の医学本文は変更しません/);
const base = '<html><head><title>Test</title><meta name="description" content=""><link rel="canonical" href="/"></head><body><main id="app" tabindex="-1"></main></body></html>';
const html=articleHtml(article,base,[article]);
const schemas=Array.from(html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),m=>JSON.parse(m[1]));
const schema=schemas.find(s=>s["@type"]==="Article");
assert.equal(schema.author["@type"],"Organization");
assert.equal(schema.reviewedBy,undefined);
function snippet(name) {
 const start=source.indexOf("  function "+name+"(");
 const end=source.indexOf("\n  function ",start+10);
 assert.ok(start>=0 && end>start);
 return source.slice(start,end);
}
const context={image:()=>"",imageSize:()=>({}),effectiveUpdatedAt:()=>"",formatDate:()=>"",tags:()=>[],
 TAG_DISPLAY_LIMIT:5,cleanText:s=>s||"",attr:s=>s||"",esc:s=>s||"",categoryArtClass:()=>"",
 category:()=>"健康",categoryUrl:()=>"",breadcrumb:()=>"",displayTitle:a=>a.title,
 displayDescription:a=>a.excerpt,readingMinutes:()=>"",normalizedReferences:()=>[]};
vm.createContext(context);
vm.runInContext(snippet("isAutomatedArticle")+"\n"+snippet("articleHeader")+"\nthis.header=articleHeader",context);
assert.match(context.header(article),/個別の医療専門職による監修は受けていません/);
assert.doesNotMatch(context.header(article),/監修：/);
const old = normalizeSanityArticles([{...raw, authorship:undefined, author:{name:"既存の著者"}}]).articles[0];
assert.equal("authorship" in old,false);
assert.doesNotMatch(articlePrerender(old,[old]),/article-ai-disclosure/);
assert.match(context.header(old),/監修：既存の著者/);
const futureReviewed=normalizeSanityArticles([{...raw,authorship:{...raw.authorship,humanReview:true}}]).articles[0];
assert.equal("authorship" in futureReviewed,false);
console.log("AI authorship static/runtime/schema and legacy-preservation checks passed.");

const composed=normalizeSanityArticles([{...raw,authorship:{...raw.authorship,composition:'verified-claims-and-templates'}}]).articles[0];
assert.equal(composed.authorship.composition,'verified-claims-and-templates');
assert.deepEqual(summarizeArticle(composed).authorship,composed.authorship);
for(const text of [articlePrerender(composed,[composed]),context.header(composed)]) {
 assert.match(text,/AIが構成を選び/);assert.match(text,/固定テンプレート/);
 assert.match(text,/個別の記事について医療専門職による監修は受けていません/);
}
const unknown=normalizeSanityArticles([{...raw,authorship:{...raw.authorship,composition:'unverified'}}]).articles[0];
assert.equal(unknown.authorship.composition,undefined);
assert.doesNotMatch(context.header(unknown),/AIが構成を選び/);
console.log('Verified-claim composition disclosure and unknown-marker refusal passed.');

for (const item of [article, old, composed]) {
  for (const markup of [articlePrerender(item, [item]), context.header(item)]) {
    assert.equal((markup.match(/<h1\b/g) || []).length, 1);
    assert.ok(markup.includes("<h1>" + item.title + "</h1>"));
  }
}
assert.ok(!source.includes("pageShell(displayTitle(article),"), "Article title must not be duplicated in a hidden hero");
const {SANITY_POSTS_QUERY: projection} = require("./sanity-client");
assert.match(projection, /authorship\s*\{[^}]*\bcomposition\b/);
const {resolveDiagnosisGuide} = require("../health-library-content");
const fallback = {href: "/body-check/?part=elbow"};
const resolve = (item, href) => resolveDiagnosisGuide({...item, diagnosisGuide: {href}}, fallback, "").href;
assert.equal(resolve(composed, "/body-guide/"), "/body-guide/");
assert.match(resolve(composed, "/body-check/?part=shoulder"), /^\/body-check\/\?part=shoulder&/);
assert.match(resolve(old, "/body-guide/"), /^\/body-check\/\?part=elbow&/);
assert.match(resolve(composed, "https://example.invalid/body-guide/"), /^\/body-check\/\?part=elbow&/);
for (const item of [article, unknown]) {
  assert.match(resolve(item, "/body-guide/"), /^\/body-check\/\?part=elbow&/);
}
assert.match(resolve(composed, "/body-guide/?unexpected=1"), /^\/body-check\/\?part=elbow&/);
assert.match(resolveDiagnosisGuide({
  ...composed, diagnosisGuide: {href: "/body-guide/", bodyPart: "shoulder"}
}, fallback, "").href, /^\/body-check\/\?part=shoulder&/);
const sample = normalizeSanityArticles([{
  ...raw, title: "テニス肘の表示テスト", authorship: composed.authorship,
  diagnosisGuide: {label: "部位別ガイドの一覧を見る", href: "/body-guide/"}
}]).articles[0];
assert.ok(articlePrerender(sample, [sample]).includes('href="/body-guide/" data-link>部位別ガイドの一覧を見る'));

// Match the live, client-rendered article with the prerendered page.
const refsContext={URL,arr:x=>Array.isArray(x)?x:[],esc:s=>String(s).replace(/</g,"&lt;"),attr:s=>s,
  portableTextWithHeadings:()=>({headings:[],html:"本文"})};
for(const name of ["articleHeader","clinicalSummary","readerQuestion","articleFocusMap","articleDiagnosisCta",
  "keyTakeaway","toc","evidenceClaims","articleTopicLinks","related","libraryBackLink","reservationCta"])
  refsContext[name]=()=>"";
vm.createContext(refsContext);
vm.runInContext(["normalizedReferences","referenceUrl","references","sanityArticle"].map(snippet).join("\n"),refsContext);
const cited={...sample,references:[{title:"試験",pmid:"40165544"},
  {title:"資料",journalUrl:"https://example.org/guide"},{title:"資料2",doi:"10.1234/test"},
  {title:"無効",url:"javascript:noop()"}]};
for(const page of [articlePrerender(cited,[cited]),refsContext.sanityArticle(cited)]) {
  assert.match(page,/<h2>参考文献<\/h2>/);
  for(const href of ["https://pubmed.ncbi.nlm.nih.gov/40165544/","https://example.org/guide","https://doi.org/10.1234/test"])
    assert.ok(page.includes('href="'+href+'"'));
  assert(!page.includes('href="javascript:'));
}
assert.equal(refsContext.references({references:[]}),"");
assert.equal(refsContext.references({references:[{reference:{title:"組織",url:"https://example.org/"}}]}).includes("https://example.org/"),true);

const ministry = normalizeSanityArticles([{...raw,references:[
  {reference:{title:"厚生労働省 e-ヘルスネット",journalUrl:"https://www.e-healthnet.mhlw.go.jp/"}},
  {title:"個別ページ",url:"https://www.e-healthnet.mhlw.go.jp/information/example"}
]}]).articles[0];
assert.equal(ministry.references[0].journalUrl,"https://kennet.mhlw.go.jp/home");
assert.equal(ministry.references[1].url,"https://www.e-healthnet.mhlw.go.jp/information/example");
for(const html of [articlePrerender(ministry,[ministry]),refsContext.sanityArticle(ministry)])
  assert.ok(html.includes('href="https://kennet.mhlw.go.jp/home"'));
