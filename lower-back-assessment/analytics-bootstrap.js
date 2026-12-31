(function () {
  const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
  // Explicit, tab-scoped QA mode. The fragment is never sent to the server.
  let qa = location.hash === "#hcl-qa";
  try {
    if (qa) sessionStorage.setItem("hcl-qa", "1");
    if (location.hash === "#hcl-qa-off") sessionStorage.removeItem("hcl-qa");
    qa = qa || sessionStorage.getItem("hcl-qa") === "1";
  } catch { /* Storage may be blocked. Keep the explicit flag for this page. */ }
  const localPreview = localHosts.has(location.hostname) || qa || /^\/admin(?:\/|$)/.test(location.pathname);

  window.__HCL_LOCAL_PREVIEW__ = localPreview;
  window.__HCL_LOCAL_EVENTS__ = window.__HCL_LOCAL_EVENTS__ || [];
  window.__HCL_LOCAL_REQUESTS__ = window.__HCL_LOCAL_REQUESTS__ || [];

  if (localPreview) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=__GA_MEASUREMENT_ID__";
  document.head.appendChild(script);

  window.gtag("js", new Date());
  window.gtag("config", "__GA_MEASUREMENT_ID__");
})();
