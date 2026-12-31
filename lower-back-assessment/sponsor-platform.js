(function (root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.HealthCheckSponsor = api;
})(typeof window !== "undefined" ? window : null, function (root) {
  const CANONICAL_BODY_PARTS = Object.freeze([
    "neck", "shoulder", "elbow", "wrist", "back", "lowback", "hip",
    "buttock", "thigh", "knee", "lowerleg", "ankle", "sole"
  ]);
  const BODY_PART_ALIASES = Object.freeze({
    scapula: "shoulder",
    "lower-back": "lowback",
    lower_back: "lowback",
    lumbar: "lowback",
    glute: "buttock",
    glutes: "buttock",
    calf: "lowerleg",
    shin: "lowerleg",
    foot: "sole"
  });
  const EVENT_TYPES = Object.freeze({
    impression: "sponsor_banner_impression",
    click: "sponsor_banner_click"
  });
  const SPONSOR = Object.freeze({
    sponsorId: "hariplus",
    name: "ハリプラス鍼灸院",
    descriptor: "はり・きゅう｜予約制",
    href: "https://hariplus-nagoya.com/"
  });
  const CREATIVE = Object.freeze({
    creativeId: "hariplus_result_top_v1",
    placementId: "result_top",
    disclosureLabel: "広告",
    activeFrom: null,
    activeTo: null,
    supportedBodyParts: CANONICAL_BODY_PARTS
  });
  const REGION_FIXTURES = Object.freeze({
    "JP-23": Object.freeze({ countryCode: "JP", regionCode: "JP-23", regionName: "Aichi" }),
    "JP-13": Object.freeze({ countryCode: "JP", regionCode: "JP-13", regionName: "Tokyo" }),
    "JP-27": Object.freeze({ countryCode: "JP", regionCode: "JP-27", regionName: "Osaka" })
  });
  const DEFAULT_LOCAL_REGION = REGION_FIXTURES["JP-23"];
  const FORBIDDEN_PAYLOAD_FIELDS = Object.freeze([
    "pain", "pain_level", "symptom", "symptoms", "answers", "candidate_muscles",
    "muscles", "score", "result", "result_text", "age", "sex", "gender",
    "name", "email", "phone", "address", "postal_code", "city", "latitude",
    "longitude", "ip", "diagnosis_id"
  ]);
  const viewIds = new WeakMap();

  function normalizeBodyPart(value) {
    const raw = String(value || "").trim().toLowerCase();
    const normalized = BODY_PART_ALIASES[raw] || raw;
    return CANONICAL_BODY_PARTS.includes(normalized) ? normalized : "unknown";
  }

  function safeText(value, max = 120) {
    return String(value == null ? "" : value).trim().slice(0, max);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function createId(prefix = "sponsor_view") {
    const cryptoApi = root?.crypto || (typeof crypto !== "undefined" ? crypto : null);
    if (cryptoApi && typeof cryptoApi.randomUUID === "function") return `${prefix}_${cryptoApi.randomUUID()}`;
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function resultViewId(result) {
    if (result && typeof result === "object") {
      if (!viewIds.has(result)) viewIds.set(result, createId());
      return viewIds.get(result);
    }
    return createId();
  }

  function isLocalPreview(runtime = root) {
    const hostname = runtime?.location?.hostname || "";
    return Boolean(runtime?.__HCL_LOCAL_PREVIEW__) || ["localhost", "127.0.0.1", "::1"].includes(hostname);
  }

  function normalizeGeo(value = {}) {
    return Object.freeze({
      countryCode: safeText(value.countryCode || value.country_code, 8),
      regionCode: safeText(value.regionCode || value.region_code, 16),
      regionName: safeText(value.regionName || value.region_name, 80)
    });
  }

  function localRegionFixture(runtime = root) {
    const explicit = runtime?.__HCL_SPONSOR_GEO_FIXTURE__;
    if (explicit) return normalizeGeo(explicit);
    try {
      const code = new URLSearchParams(runtime?.location?.search || "").get("sponsor_region");
      if (code && REGION_FIXTURES[code]) return REGION_FIXTURES[code];
    } catch {
      // A malformed local URL should not prevent the result from rendering.
    }
    return DEFAULT_LOCAL_REGION;
  }

  function eventKey(eventType, context) {
    return [
      safeText(context.resultViewId, 100),
      eventType,
      safeText(context.placementId || CREATIVE.placementId, 80),
      safeText(context.creativeId || CREATIVE.creativeId, 100)
    ].join(":");
  }

  function buildEvent(eventType, context = {}, options = {}) {
    if (!Object.values(EVENT_TYPES).includes(eventType)) throw new Error(`Unsupported sponsor event: ${eventType}`);
    const local = options.local ?? isLocalPreview(options.runtime || root);
    const geo = normalizeGeo(options.geo || (local ? localRegionFixture(options.runtime || root) : {}));
    const key = eventKey(eventType, context);
    return Object.freeze({
      event_type: eventType,
      event_id: safeText(key, 240),
      sponsor_id: safeText(context.sponsorId || SPONSOR.sponsorId, 80),
      creative_id: safeText(context.creativeId || CREATIVE.creativeId, 100),
      placement_id: safeText(context.placementId || CREATIVE.placementId, 80),
      body_part: normalizeBodyPart(context.bodyPart),
      region_code: geo.regionCode,
      region_name: geo.regionName,
      country_code: geo.countryCode,
      occurred_at: safeText(options.occurredAt || new Date().toISOString(), 40)
    });
  }

  function bannerContext(element) {
    return {
      resultViewId: element?.dataset?.resultViewId || "",
      sponsorId: element?.dataset?.sponsorId || SPONSOR.sponsorId,
      creativeId: element?.dataset?.creativeId || CREATIVE.creativeId,
      placementId: element?.dataset?.placementId || CREATIVE.placementId,
      bodyPart: element?.dataset?.bodyPart || "unknown"
    };
  }

  function renderBanner(result = {}) {
    const bodyPart = normalizeBodyPart(result.regionId || result.bodyPart || result.answers?.primaryPart);
    const viewId = resultViewId(result);
    return `<aside class="sponsor-banner" id="sponsor" aria-label="広告" data-sponsor-banner data-result-view-id="${escapeHtml(viewId)}" data-sponsor-id="${SPONSOR.sponsorId}" data-creative-id="${CREATIVE.creativeId}" data-placement-id="${CREATIVE.placementId}" data-body-part="${bodyPart}">
      <svg class="sponsor-landscape" aria-hidden="true" focusable="false" viewBox="0 0 570 160" preserveAspectRatio="none">
        <path fill="#dbe7d9" d="M0 160C144 153 199 129 291 90S473 91 570 0V160Z"/>
        <path fill="#bcd6c7" fill-opacity=".66" d="M96 160C228 150 260 58 427 80Q510 92 570 54V160Z"/>
        <path fill="#639d8e" fill-opacity=".2" d="M230 160C353 119 407 161 570 86V160Z"/>
        <g fill="none" stroke="#bb9351" stroke-width="1" stroke-opacity=".65" vector-effect="non-scaling-stroke">
          <path d="M41 160C236 132 222 39 389 54S517 51 588 15"/>
          <path d="M80 160C257 121 231 46 388 61S521 52 589 24" opacity=".55"/>
        </g>
      </svg>
      <svg class="sponsor-sprig" aria-hidden="true" focusable="false" viewBox="0 0 182 158">
        <g fill="none" stroke="#557a64" stroke-width="1.45" stroke-linecap="round">
          <path d="M187 -4Q131 15 104 57T32 115M136 23Q116 40 88 36M109 49Q95 71 104 97M81 86Q58 97 40 87M68 96Q53 106 49 126M158 10Q137 27 141 57"/>
        </g>
        <g fill="#447864">
          <path d="M108 51C100 30 85 9 72 7Q64 26 108 51Z" opacity=".57"/>
          <path d="M106 38Q92 10 47 25C57 39 78 44 106 38Z" opacity=".85"/>
          <path d="M85 80C80 54 57 51 43 54Q56 76 85 80Z" opacity=".66"/>
          <path d="M103 90Q111 101 98 132C85 109 97 88 102 79Z" opacity=".86"/>
          <path d="M99 72Q103 105 129 107Q125 84 99 72Z" opacity=".54"/>
          <path d="M57 91C40 73 28 70 13 76Q20 96 57 91Z" opacity=".85"/>
          <path d="M53 115Q32 121 30 147Q52 142 53 115Z" opacity=".58"/>
          <path d="M39 112Q13 106 2 124Q24 127 39 112Z" opacity=".7"/>
          <path d="M140 36Q124 54 130 76Q148 64 140 36Z" opacity=".8"/>
          <path d="M141 46Q141 79 174 83Q163 57 141 46Z" opacity=".53"/>
          <path d="M153 16Q165 47 180 46Q179 25 153 16Z" opacity=".85"/>
          <path d="M132 26C127 9 113 4 93 -4Q95 22 132 26Z" opacity=".7"/>
        </g>
        <g stroke="#f7f1dc" fill="none" stroke-width=".9" opacity=".8">
          <path d="M104 38Q83 30 58 28M101 80L99 120M83 79L52 57M54 90L23 79M140 40L132 68M129 25L100 3M154 17L175 42M51 118L34 141"/>
        </g>
        <g fill="#bb873d"><circle cx="75" cy="103" r="3.5"/><circle cx="81" cy="111" r="2.5"/><circle cx="116" cy="63" r="3.3"/></g>
      </svg>
      <div class="sponsor-banner-copy">
        <div class="sponsor-byline"><span class="sponsor-disclosure">${CREATIVE.disclosureLabel}</span><span class="sponsor-wordmark" lang="en" aria-hidden="true">HARIPLUS</span></div>
        <div class="sponsor-practice"><strong>${SPONSOR.name}</strong><span>${SPONSOR.descriptor}</span></div>
      </div>
      <a class="sponsor-banner-cta" href="${SPONSOR.href}" target="_blank" rel="noopener noreferrer sponsored" aria-label="${SPONSOR.name}の公式サイトを見る（新しいタブ）" data-sponsor-cta>公式サイトを見る<span aria-hidden="true">→</span></a>
    </aside>`;
  }

  function createEventTracker({ send, runtime = root, geo } = {}) {
    const sent = new Set();
    const deliver = typeof send === "function" ? send : (payload) => sendEvent(payload, runtime);
    function record(eventType, context) {
      const key = eventKey(eventType, context);
      if (sent.has(key)) return false;
      sent.add(key);
      const payload = buildEvent(eventType, context, { runtime, geo });
      try {
        const delivery = deliver(payload);
        if (delivery && typeof delivery.catch === "function") delivery.catch(() => {});
      } catch {
        // Advertising analytics must never block result viewing or navigation.
      }
      return true;
    }
    return Object.freeze({
      impression: (context) => record(EVENT_TYPES.impression, context),
      click: (context) => record(EVENT_TYPES.click, context),
      count: () => sent.size,
      has: (eventType, context) => sent.has(eventKey(eventType, context))
    });
  }

  function sendEvent(payload, runtime = root) {
    if (!runtime) return Promise.resolve(false);
    if (isLocalPreview(runtime)) {
      runtime.__HCL_LOCAL_SPONSOR_EVENTS__ = runtime.__HCL_LOCAL_SPONSOR_EVENTS__ || [];
      runtime.__HCL_LOCAL_SPONSOR_EVENTS__.push(payload);
      try {
        runtime.document?.dispatchEvent(new runtime.CustomEvent("hcl:sponsor-event", { detail: payload }));
      } catch {
        // The in-memory event remains available even if CustomEvent is unavailable.
      }
      return Promise.resolve(true);
    }
    if (typeof runtime.fetch !== "function") return Promise.resolve(false);
    return runtime.fetch("/.netlify/functions/track-sponsor-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
      credentials: "same-origin"
    }).then((response) => response.ok).catch(() => false);
  }

  function visibleRatio(element, runtime = root) {
    if (!element || typeof element.getBoundingClientRect !== "function") return 0;
    const rect = element.getBoundingClientRect();
    const width = Math.max(0, Math.min(rect.right, runtime?.innerWidth || 0) - Math.max(rect.left, 0));
    const height = Math.max(0, Math.min(rect.bottom, runtime?.innerHeight || 0) - Math.max(rect.top, 0));
    const area = Math.max(1, rect.width * rect.height);
    return (width * height) / area;
  }

  function createBrowserController({ runtime = root, document: documentRef = root?.document, tracker, delayMs = 1000 } = {}) {
    if (!runtime || !documentRef) return null;
    const eventTracker = tracker || createEventTracker({ runtime });
    const timers = new Map();
    const visibleElements = new Map();
    const observed = new WeakSet();

    function clearVisibility(key, element) {
      if (visibleElements.get(key) === element) visibleElements.delete(key);
      const timer = timers.get(element);
      if (timer) runtime.clearTimeout(timer);
      timers.delete(element);
    }

    function beginVisibility(element) {
      const context = bannerContext(element);
      const key = eventKey(EVENT_TYPES.impression, context);
      if (eventTracker.has(EVENT_TYPES.impression, context) || visibleElements.get(key) === element) return;
      visibleElements.set(key, element);
      const timer = runtime.setTimeout(() => {
        timers.delete(element);
        if (visibleElements.get(key) !== element || !element.isConnected) return;
        eventTracker.impression(context);
      }, delayMs);
      timers.set(element, timer);
    }

    const observer = typeof runtime.IntersectionObserver === "function"
      ? new runtime.IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) beginVisibility(entry.target);
          else clearVisibility(eventKey(EVENT_TYPES.impression, bannerContext(entry.target)), entry.target);
        });
      }, { threshold: [0, 0.5, 1] })
      : null;

    function observe(element) {
      if (!element || observed.has(element)) return;
      observed.add(element);
      if (observer) observer.observe(element);
      else if (visibleRatio(element, runtime) >= 0.5) beginVisibility(element);
    }

    function scan(container = documentRef) {
      if (container?.matches?.("[data-sponsor-banner]")) observe(container);
      container?.querySelectorAll?.("[data-sponsor-banner]").forEach(observe);
    }

    function onClick(event) {
      const cta = event.target?.closest?.("[data-sponsor-cta]");
      if (!cta) return;
      const banner = cta.closest("[data-sponsor-banner]");
      if (banner) eventTracker.click(bannerContext(banner));
    }

    const mutationObserver = typeof runtime.MutationObserver === "function"
      ? new runtime.MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node?.nodeType === 1) scan(node);
      })))
      : null;
    documentRef.addEventListener("click", onClick, true);
    mutationObserver?.observe(documentRef.documentElement || documentRef.body, { childList: true, subtree: true });
    scan();

    return Object.freeze({
      tracker: eventTracker,
      scan,
      beginVisibility,
      stop() {
        observer?.disconnect();
        mutationObserver?.disconnect();
        documentRef.removeEventListener("click", onClick, true);
        timers.forEach((timer) => runtime.clearTimeout(timer));
        timers.clear();
        visibleElements.clear();
      }
    });
  }

  function init() {
    if (!root?.document || root.__HCL_SPONSOR_CONTROLLER__) return root?.__HCL_SPONSOR_CONTROLLER__ || null;
    root.__HCL_SPONSOR_CONTROLLER__ = createBrowserController();
    return root.__HCL_SPONSOR_CONTROLLER__;
  }

  if (root?.document) {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", init, { once: true });
    else init();
  }

  return Object.freeze({
    BODY_PART_ALIASES,
    CANONICAL_BODY_PARTS,
    CREATIVE,
    DEFAULT_LOCAL_REGION,
    EVENT_TYPES,
    FORBIDDEN_PAYLOAD_FIELDS,
    REGION_FIXTURES,
    SPONSOR,
    bannerContext,
    buildEvent,
    createBrowserController,
    createEventTracker,
    eventKey,
    init,
    isLocalPreview,
    localRegionFixture,
    normalizeBodyPart,
    normalizeGeo,
    renderBanner,
    resultViewId,
    sendEvent,
    visibleRatio
  });
});
