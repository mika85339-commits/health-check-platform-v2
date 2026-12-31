const { DEFAULT_SITE_URL, SITE_URL } = require("./site-url");

function compactString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function asArray(value) {
  if (Array.isArray(value)) return value.filter((item) => item !== null && item !== undefined);
  if (value === null || value === undefined) return [];
  return [value];
}

function isoDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function latestIsoDate(...values) {
  const dates = values
    .map((value) => {
      const date = new Date(value || "");
      return Number.isNaN(date.getTime()) ? null : date;
    })
    .filter(Boolean);
  if (!dates.length) return "";
  return new Date(Math.max(...dates.map((date) => date.getTime()))).toISOString();
}

function assetRefToUrl(ref, projectId, dataset, options = {}) {
  if (!ref || !projectId || !dataset) return "";
  const match = String(ref).match(/^image-([a-f0-9]+)-(\d+x\d+)-([a-z0-9]+)$/i);
  if (!match) return "";
  const [, assetId, dimensions, format] = match;
  const params = new URLSearchParams();
  if (options.width) params.set("w", String(options.width));
  if (options.quality) params.set("q", String(options.quality));
  params.set("auto", "format");
  const query = params.toString();
  return `https://cdn.sanity.io/images/${projectId}/${dataset}/${assetId}-${dimensions}.${format}${query ? `?${query}` : ""}`;
}

function resizeSanityImageUrl(url, options = {}) {
  if (!url) return "";
  try {
    const imageUrl = new URL(url);
    if (options.width) imageUrl.searchParams.set("w", String(options.width));
    if (options.quality) imageUrl.searchParams.set("q", String(options.quality));
    imageUrl.searchParams.set("auto", "format");
    return imageUrl.toString();
  } catch (_) {
    return url;
  }
}

function mapImage(image, fallbackAlt, context = {}) {
  if (!image) return null;
  const rawUrl = image.asset?.url || image.url || assetRefToUrl(image.asset?._ref || image.asset?._id, context.projectId, context.dataset, context.image || {});
  const url = resizeSanityImageUrl(rawUrl, context.image || { width: 1200, quality: 82 });
  if (!url) return null;
  return {
    url,
    alt: compactString(image.alt) || compactString(fallbackAlt),
    caption: compactString(image.caption),
    dimensions: image.asset?.metadata?.dimensions || null
  };
}

function mapTaxonomyItem(item) {
  if (!item) return null;
  const title = compactString(item.title || item.name);
  const slug = compactString(item.slug?.current || item.slug);
  if (!title && !slug) return null;
  return { id: compactString(item._id), title, slug };
}

// MHLW consolidated its portals in April 2025. Never replace a specific citation with a generic home page.
function referenceDestination(value) {
  const url = compactString(value);
  return url === "https://www.e-healthnet.mhlw.go.jp/" ? "https://kennet.mhlw.go.jp/home" : url;
}

// Only reviewed public slugs and unchanged source/title pairs qualify.
const reviewed = new Map();
for (const rule of require("./reviewed-references.json")) {
  for (const slug of rule.slugs) reviewed.set(slug, rule);
}

function mapReference(item, slug) {
  if (!item) return null;
  const ref = item.reference && typeof item.reference === "object" ? { ...item, ...item.reference } : item;
  const rule = reviewed.get(slug);
  if (rule && ref.title === rule.title && ref.journalUrl === rule.from &&
      !ref.url && !ref.pmid && !ref.doi && !ref.pubMedUrl) {
    if (rule.replacement) {
      return mapReference({ ...rule.replacement, journalUrl: rule.to });
    }
    return mapReference({ ...ref, reference: undefined, journalUrl: rule.to,
      ...(rule.edition ? { title: rule.edition, year: "2019" } : {}) });
  }
  const title = compactString(ref.title);
  if (!title) return null;
  return {
    id: compactString(ref._id),
    title,
    authors: compactString(ref.authors),
    year: compactString(ref.year),
    source: compactString(ref.source || ref.journal),
    journal: compactString(ref.journal),
    studyDesign: compactString(ref.studyDesign),
    doi: compactString(ref.doi),
    pmid: compactString(ref.pmid),
    pubMedUrl: compactString(ref.pubMedUrl),
    url: referenceDestination(ref.url),
    journalUrl: referenceDestination(ref.journalUrl),
    supports: compactString(ref.supports),
    evidenceLevel: compactString(ref.evidenceLevel),
    verified: Boolean(ref.verified),
    note: compactString(ref.note)
  };
}

function mapFaq(item) {
  const question = compactString(item?.question);
  const answer = compactString(item?.answer);
  return question && answer ? { question, answer } : null;
}

function mapEvidence(item) {
  if (!item || typeof item !== "object") return null;
  const title = compactString(item.title);
  const sourceUrl = compactString(item.sourceUrl);
  if (!title || !sourceUrl) return null;
  return {
    id: compactString(item._id),
    title,
    condition: asArray(item.condition).map(compactString).filter(Boolean),
    intervention: compactString(item.intervention),
    comparator: compactString(item.comparator),
    population: compactString(item.population),
    studyType: compactString(item.studyType),
    sampleSize: Number.isFinite(item.sampleSize) ? item.sampleSize : null,
    outcomes: asArray(item.outcomes).map((outcome) => ({
      key: compactString(outcome?._key),
      name: compactString(outcome?.name),
      result: compactString(outcome?.result),
      timepoint: compactString(outcome?.timepoint)
    })).filter((outcome) => outcome.name),
    effectSummary: compactString(item.effectSummary),
    certainty: compactString(item.certainty),
    limitations: compactString(item.limitations),
    pubmedId: compactString(item.pubmedId),
    doi: compactString(item.doi),
    sourceUrl,
    publicationYear: Number.isFinite(item.publicationYear) ? item.publicationYear : null,
    reviewedAt: isoDate(item.reviewedAt),
    reviewer: item.reviewer ? {
      id: compactString(item.reviewer._id),
      name: compactString(item.reviewer.name),
      role: compactString(item.reviewer.role)
    } : null,
    tags: asArray(item.tags).map(mapTaxonomyItem).filter(Boolean)
  };
}

function mapEvidenceClaim(item) {
  if (!item || typeof item !== "object") return null;
  const claim = compactString(item.claim);
  const evidence = asArray(item.evidence).map(mapEvidence).filter(Boolean);
  if (!claim || !evidence.length) return null;
  return {
    key: compactString(item._key),
    claim,
    interpretation: compactString(item.interpretation),
    limitations: compactString(item.limitations),
    evidence
  };
}

function createKey(prefix = "k") {
  return `${prefix}${Math.random().toString(36).slice(2, 10)}`;
}

const markdownLinkPattern = /\[([^\]\n]{1,160})\]\(\s*(https?:\/\/[^)\s]+)\s*\)/g;
const bareUrlPattern = /https?:\/\/[^\s<>"')]+/g;
const internalSiteOrigins = new Set([new URL(DEFAULT_SITE_URL).origin, new URL(SITE_URL).origin]);

function normalizeInternalSiteHref(value) {
  const href = compactString(value);
  if (!href) return href;
  if (!/^https?:\/\//i.test(href)) return href;
  try {
    const parsed = new URL(href);
    if (!internalSiteOrigins.has(parsed.origin)) return href;
    return `${SITE_URL}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch (_) {
    return href;
  }
}

function labelForUrl(url) {
  try {
    const parsed = new URL(url, SITE_URL);
    const match = parsed.pathname.match(/^\/health-library\/([^/]+)\/?$/i);
    if (!match) return "関連リンク";
    return decodeURIComponent(match[1]).replace(/[-_]+/g, " ");
  } catch (_) {
    return "関連リンク";
  }
}

function appendSpan(children, text, marks = []) {
  if (!text) return;
  children.push({ _key: createKey("s"), _type: "span", text, marks });
}

function appendPlainTextWithRawUrlLinks(children, text, marks, markDefs) {
  let cursor = 0;
  let changed = false;
  let match;
  bareUrlPattern.lastIndex = 0;
  while ((match = bareUrlPattern.exec(text))) {
    appendSpan(children, text.slice(cursor, match.index), marks);
    const rawUrl = match[0];
    const cleanUrl = rawUrl.replace(/[),.;。]+$/, "");
    const url = normalizeInternalSiteHref(cleanUrl);
    const trailing = rawUrl.slice(cleanUrl.length);
    const markKey = createKey("m");
    markDefs.push({ _key: markKey, _type: "link", href: url });
    appendSpan(children, labelForUrl(url), [...marks, markKey]);
    appendSpan(children, trailing, marks);
    cursor = match.index + rawUrl.length;
    changed = true;
  }
  if (!changed) {
    appendSpan(children, text, marks);
    return;
  }
  appendSpan(children, text.slice(cursor), marks);
}

function sanitizeSpanText(span, markDefs) {
  const text = typeof span?.text === "string" ? span.text : "";
  if (!text) return [span];
  const marks = Array.isArray(span.marks) ? span.marks : [];
  if (marks.some((mark) => mark !== "strong" && mark !== "em")) return [span];

  let cursor = 0;
  let changed = false;
  let match;
  const children = [];
  markdownLinkPattern.lastIndex = 0;
  while ((match = markdownLinkPattern.exec(text))) {
    appendPlainTextWithRawUrlLinks(children, text.slice(cursor, match.index), marks, markDefs);
    const markKey = createKey("m");
    markDefs.push({ _key: markKey, _type: "link", href: normalizeInternalSiteHref(match[2]) });
    appendSpan(children, String(match[1] || "").trim(), [...marks, markKey]);
    cursor = match.index + match[0].length;
    changed = true;
  }
  if (changed) {
    appendPlainTextWithRawUrlLinks(children, text.slice(cursor), marks, markDefs);
    return children;
  }

  appendPlainTextWithRawUrlLinks(children, text, marks, markDefs);
  return children.length === 1 && children[0].text === text ? [span] : children;
}

function sanitizePortableTextBody(body) {
  return asArray(body).map((block) => {
    if (!block || block._type !== "block" || !Array.isArray(block.children)) return block;
    const markDefs = asArray(block.markDefs).map((mark) => ({
      ...mark,
      ...(mark?._type === "link" && mark.href ? { href: normalizeInternalSiteHref(mark.href) } : {})
    }));
    const children = block.children.flatMap((span) => sanitizeSpanText(span, markDefs));
    return { ...block, markDefs, children };
  });
}

function mapAuthor(author, title, context) {
  if (!author) return {};
  return {
    id: compactString(author._id),
    name: compactString(author.name),
    role: compactString(author.role),
    description: compactString(author.description),
    image: mapImage(author.image, author.name || title, context)
  };
}

function mapRelatedPost(post, context) {
  if (!post) return null;
  const title = compactString(post.title);
  const slug = compactString(post.slug?.current || post.slug);
  if (!title || !slug) return null;
  return {
    id: compactString(post._id),
    title,
    slug,
    excerpt: compactString(post.excerpt || post.summary),
    summary: compactString(post.summary || post.excerpt),
    publishedAt: isoDate(post.publishedAt),
    updatedAt: isoDate(post.updatedAt),
    mainImage: mapImage(post.mainImage, title, context)
  };
}

function hasPortableText(body) {
  return Array.isArray(body) && body.some((block) => block && typeof block === "object");
}

function normalizeSanityArticle(post, context = {}) {
  const warnings = [];
  const title = compactString(post?.title);
  const slug = compactString(post?.slug?.current || post?.slug);
  const body = sanitizePortableTextBody(Array.isArray(post?.body) ? post.body : []);

  if (!title) warnings.push("missing title");
  if (!slug) warnings.push("missing slug");
  if (!hasPortableText(body)) warnings.push("missing body");

  if (warnings.length) return { article: null, warnings };

  const seo = post.seo || {};
  const article = {
    id: compactString(post._id),
    type: compactString(post._type || "post"),
    title,
    slug,
    excerpt: compactString(post.excerpt || post.summary),
    summary: compactString(post.summary || post.excerpt),
    publishedAt: isoDate(post.publishedAt),
    updatedAt: latestIsoDate(post.updatedAt, post._updatedAt, post.publishedAt),
    body,
    mainImage: mapImage(post.mainImage, title, context),
    categories: asArray(post.categories).map(mapTaxonomyItem).filter(Boolean),
    tags: asArray(post.tags).map(mapTaxonomyItem).filter(Boolean),
    faqs: asArray(post.faqs).map(mapFaq).filter(Boolean),
    references: asArray(post.references).map(item => mapReference(item, slug)).filter(Boolean),
    clinicalSummary: {
      conclusion: compactString(post.clinicalSummary?.conclusion),
      known: compactString(post.clinicalSummary?.known),
      researchFindings: compactString(post.clinicalSummary?.researchFindings),
      limitations: compactString(post.clinicalSummary?.limitations)
    },
    evidenceClaims: asArray(post.evidenceClaims).map(mapEvidenceClaim).filter(Boolean),
    reviewedAt: isoDate(post.reviewedAt),
    reviewer: post.reviewer ? {
      id: compactString(post.reviewer._id),
      name: compactString(post.reviewer.name),
      role: compactString(post.reviewer.role)
    } : null,
    diagnosisGuide: post.diagnosisGuide ? {
      heading: compactString(post.diagnosisGuide.heading),
      description: compactString(post.diagnosisGuide.description),
      label: compactString(post.diagnosisGuide.label),
      bodyPart: compactString(post.diagnosisGuide.bodyPart),
      href: compactString(post.diagnosisGuide.href)
    } : null,
    articleGuide: post.articleGuide ? {
      readerQuestion: compactString(post.articleGuide.readerQuestion),
      answer: compactString(post.articleGuide.answer),
      details: asArray(post.articleGuide.details).map(compactString).filter(Boolean),
      keyPoints: asArray(post.articleGuide.keyPoints).map(compactString).filter(Boolean),
      visualGuide: post.articleGuide.visualGuide ? {
        heading: compactString(post.articleGuide.visualGuide.heading),
        lead: compactString(post.articleGuide.visualGuide.lead),
        items: asArray(post.articleGuide.visualGuide.items).map((item) => ({
          key: compactString(item?._key),
          label: compactString(item?.label),
          text: compactString(item?.text)
        })).filter((item) => item.label && item.text),
        note: compactString(post.articleGuide.visualGuide.note)
      } : null
    } : null,
    relatedPosts: asArray(post.relatedPosts).map((item) => mapRelatedPost(item, context)).filter(Boolean),
    author: mapAuthor(post.author, title, context),
    ...(post.authorship?.method === "ai-automated" && post.authorship.verification === "independent-evidence-v1" && post.authorship.humanReview === false
      ? {authorship: {method: "ai-automated", verification: "independent-evidence-v1", humanReview: false, ...(post.authorship.composition === "verified-claims-and-templates" ? {composition: "verified-claims-and-templates"} : {})}} : {}),
    seo: {
      title: compactString(seo.title || post.seoTitle || title),
      description: compactString(seo.description || post.seoDescription || post.excerpt || post.summary),
      ogTitle: compactString(seo.ogTitle || post.ogTitle || seo.title || post.seoTitle || title),
      ogDescription: compactString(seo.ogDescription || post.ogDescription || seo.description || post.seoDescription || post.excerpt || post.summary),
      noIndex: Boolean(seo.noIndex),
      canonical: compactString(seo.canonical),
      image: mapImage(seo.image, title, context)
    },
    keywords: asArray(post.keywords).map(compactString).filter(Boolean),
    targetSymptoms: asArray(post.targetSymptoms).map(compactString).filter(Boolean),
    source: "sanity"
  };

  return { article, warnings };
}

function timestamp(article) {
  return new Date(article.updatedAt || article.publishedAt || 0).getTime() || 0;
}

function publishedTimestamp(article) {
  return new Date(article.publishedAt || article.updatedAt || 0).getTime() || 0;
}

function normalizeSanityArticles(posts, options = {}) {
  const existingSlugs = new Set(options.existingSlugs || []);
  const seenIds = new Set();
  const bySlug = new Map();
  const excluded = [];
  const duplicateSlugs = [];

  asArray(posts).forEach((post) => {
    const { article, warnings } = normalizeSanityArticle(post, options);
    const rawSlug = compactString(post?.slug?.current || post?.slug || post?._id);
    const rawId = compactString(post?._id);

    if (!article) {
      excluded.push({ id: rawId, slug: rawSlug, reasons: warnings });
      return;
    }

    if (article.id && seenIds.has(article.id)) {
      excluded.push({ id: article.id, slug: article.slug, reasons: ["duplicate Sanity _id"] });
      return;
    }
    if (article.id) seenIds.add(article.id);

    const current = bySlug.get(article.slug);
    if (current) {
      const keep = timestamp(article) >= timestamp(current) ? article : current;
      const drop = keep === article ? current : article;
      duplicateSlugs.push({ slug: article.slug, source: "sanity", keptId: keep.id, excludedId: drop.id });
      excluded.push({ id: drop.id, slug: drop.slug, reasons: ["duplicate Sanity slug; newer document kept"] });
      bySlug.set(article.slug, keep);
      return;
    }

    if (existingSlugs.has(article.slug)) {
      duplicateSlugs.push({ slug: article.slug, source: "existing-json", keptId: article.id, excludedId: "" });
    }

    bySlug.set(article.slug, article);
  });

  const articles = Array.from(bySlug.values()).sort((a, b) => publishedTimestamp(b) - publishedTimestamp(a));
  // Only apply reviewed display labels to the matching original title and slug.
  // A later CMS edit or an automated article always takes precedence.
  const labels = new Map(require("./library-headlines.json").map(([slug, original, label]) => [slug, {original, label}]));
  const changed = new Map();
  for (const article of articles) {
    const entry = labels.get(article.slug);
    if (!entry || article.title !== entry.original || article.authorship?.method === "ai-automated") continue;
    article.title = entry.label;
    article.seo = {...article.seo, title: entry.label, ogTitle: entry.label};
    changed.set(article.slug, article.title);
  }
  for (const article of articles) {
    for (const link of article.relatedPosts || []) {
      if (changed.has(link.slug)) link.title = changed.get(link.slug);
    }
  }
  return { articles, excluded, duplicateSlugs };
}

function summarizeArticle(article) {
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    summary: article.summary,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    mainImage: article.mainImage,
    categories: article.categories,
    tags: article.tags,
    author: article.author,
    ...(article.authorship ? {authorship: article.authorship} : {}),
    seo: article.seo,
    source: article.source
  };
}

module.exports = {
  assetRefToUrl,
  mapImage,
  mapEvidence,
  mapEvidenceClaim,
  normalizeSanityArticle,
  normalizeSanityArticles,
  summarizeArticle
};
