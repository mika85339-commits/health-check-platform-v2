const DEFAULT_API_VERSION = "2026-07-15";

const SANITY_POSTS_QUERY = /* groq */ `
  *[
    _type == "post" &&
    !(_id in path("drafts.**")) &&
    defined(slug.current) &&
    defined(publishedAt) &&
    dateTime(publishedAt) <= dateTime(now())
  ] | order(publishedAt desc) {
    _id,
    _type,
    title,
    "slug": slug.current,
    excerpt,
    summary,
    publishedAt,
    updatedAt,
    _updatedAt,
    body[] {
      ...,
      asset->{_id, url, metadata {dimensions}},
      markDefs[] {...}
    },
    mainImage {
      asset->{_id, url, metadata {dimensions}},
      alt,
      caption
    },
    categories[]->{_id, title, "slug": slug.current},
    tags[]->{_id, title, "slug": slug.current},
    faqs[] {question, answer},
    references[] {
      _key,
      _type,
      title,
      authors,
      year,
      source,
      journal,
      studyDesign,
      doi,
      pmid,
      pubMedUrl,
      url,
      journalUrl,
      supports,
      evidenceLevel,
      verified,
      note,
      "reference": @->{
        _id,
        title,
        authors,
        year,
        source,
        journal,
        studyDesign,
        doi,
        pmid,
        pubMedUrl,
        url,
        journalUrl,
        supports,
        evidenceLevel,
        verified,
        note
      }
    },
    clinicalSummary {
      conclusion,
      known,
      researchFindings,
      limitations
    },
    evidenceClaims[] {
      _key,
      claim,
      interpretation,
      limitations,
      evidence[]->{
        _id,
        title,
        condition,
        intervention,
        comparator,
        population,
        studyType,
        sampleSize,
        outcomes[] {_key, name, result, timepoint},
        effectSummary,
        certainty,
        limitations,
        pubmedId,
        doi,
        sourceUrl,
        publicationYear,
        reviewedAt,
        reviewer->{_id, name, role},
        tags[]->{_id, title, "slug": slug.current}
      }
    },
    authorship {method, verification, humanReview, composition},
    reviewedAt,
    reviewer->{_id, name, role},
    diagnosisGuide {
      heading,
      description,
      label,
      bodyPart,
      href
    },
    articleGuide {
      readerQuestion,
      answer,
      details,
      keyPoints,
      visualGuide {
        heading,
        lead,
        items[] {_key, label, text},
        note
      }
    },
    relatedPosts[]->{
      _id,
      title,
      "slug": slug.current,
      excerpt,
      summary,
      publishedAt,
      updatedAt,
      mainImage {
        asset->{_id, url, metadata {dimensions}},
        alt,
        caption
      }
    },
    author->{
      _id,
      name,
      role,
      description,
      image {asset->{_id, url, metadata {dimensions}}, alt}
    },
    seo {
      title,
      description,
      ogTitle,
      ogDescription,
      noIndex,
      image {asset->{_id, url, metadata {dimensions}}, alt}
    },
    seoTitle,
    seoDescription,
    ogTitle,
    ogDescription,
    keywords,
    targetSymptoms
  }
`;

function getSanityConfig(env = process.env) {
  return {
    projectId: env.SANITY_PROJECT_ID || "",
    dataset: env.SANITY_DATASET || "",
    apiVersion: env.SANITY_API_VERSION || DEFAULT_API_VERSION,
    token: env.SANITY_READ_TOKEN || ""
  };
}

function missingSanityConfig(config) {
  return [
    ["SANITY_PROJECT_ID", config.projectId],
    ["SANITY_DATASET", config.dataset],
    ["SANITY_API_VERSION", config.apiVersion]
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);
}

function isProductionSanityRequired(env = process.env) {
  return env.SANITY_EXPORT_REQUIRED === "true" || (env.NETLIFY === "true" && env.CONTEXT === "production");
}

function sanityQueryUrl(config, query = SANITY_POSTS_QUERY) {
  const apiVersion = String(config.apiVersion || DEFAULT_API_VERSION).replace(/^v/, "");
  const params = new URLSearchParams({ query });
  return `https://${config.projectId}.api.sanity.io/v${apiVersion}/data/query/${config.dataset}?${params.toString()}`;
}

function safeErrorMessage(error) {
  if (!error) return "Unknown Sanity error";
  const message = error.message || String(error);
  return message.replace(/Bearer\s+[A-Za-z0-9._\-]+/g, "Bearer [redacted]");
}

async function fetchSanityPosts(options = {}) {
  const env = options.env || process.env;
  const logger = options.logger || console;
  const config = options.config || getSanityConfig(env);
  const missing = missingSanityConfig(config);

  if (missing.length) {
    const message = `Missing required Sanity environment variables: ${missing.join(", ")}`;
    if (isProductionSanityRequired(env)) { const error=new Error(message); error.code="missing_configuration"; error.missing=missing; throw error; }
    logger.warn(`[sanity] ${message}. Skipping Sanity article export for this build.`);
    return { posts: [], config, skipped: true, missing };
  }

  const headers = { Accept: "application/json" };
  if (config.token) headers.Authorization = `Bearer ${config.token}`;

  logger.log(`[sanity] Fetching published posts from project ${config.projectId}, dataset ${config.dataset}, api ${config.apiVersion}`);

  let response;
  try {
    response = await (options.fetchImpl || fetch)(sanityQueryUrl(config), { headers, signal: AbortSignal.timeout(20000) });
  } catch (error) {
    throw new Error("Sanity request failed (network or timeout).");
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error(`Sanity returned a non-JSON response. HTTP ${response.status}.`);
  }

  if (!response.ok) {
    const message = payload?.error?.description || payload?.error || payload?.message || `HTTP ${response.status}`;
    throw new Error(`Sanity query failed. HTTP ${response.status}.`);
  }

  if (!Array.isArray(payload.result)) throw new Error("Sanity returned an invalid result shape.");
  const posts = payload.result;
  logger.log(`[sanity] Retrieved ${posts.length} published post(s).`);
  return { posts, config, skipped: false, missing: [] };
}

module.exports = {
  DEFAULT_API_VERSION,
  SANITY_POSTS_QUERY,
  fetchSanityPosts,
  getSanityConfig,
  isProductionSanityRequired,
  missingSanityConfig,
  sanityQueryUrl,
  safeErrorMessage
};
