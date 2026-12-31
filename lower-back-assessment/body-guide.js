(function () {
  function track(eventName, params = {}) {
    if (typeof window.hclTrackEvent === "function") {
      window.hclTrackEvent(eventName, { landing_type: "body-check-entry", ...params });
      return;
    }
    if (window.__HCL_LOCAL_PREVIEW__ || ["localhost", "127.0.0.1", "::1"].includes(location.hostname)) {
      window.__HCL_LOCAL_EVENTS__ = window.__HCL_LOCAL_EVENTS__ || [];
      window.__HCL_LOCAL_EVENTS__.push({ event: eventName, landing_type: "body-check-entry", ...params });
      return;
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: eventName, landing_type: "body-check-entry", ...params });
  }

  function showBodyView(selector, view) {
    const panels = selector.querySelectorAll("[data-body-view-panel]");
    const buttons = selector.querySelectorAll("[data-body-view-button]");
    const target = selector.querySelector(`[data-body-view-panel="${view}"]`);
    if (!target) return;

    const image = target.querySelector("[data-body-image]");
    selector.dataset.requestedView = view;
    const status = selector.querySelector(".body-selector-status");
    if (image && !image.complete && selector.dataset.currentView) {
      if (status) status.textContent = (view === "back" ? "背面" : "正面") + "を読み込み中…";
      return;
    }
    if (image && image.complete && !image.naturalWidth) {
      if (status) status.textContent = "図を表示できません。下の部位名から選べます。";
      return;
    }
    if (status) status.textContent = "";
    panels.forEach((panel) => {
      panel.hidden = panel !== target;
    });
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.bodyViewButton === view));
    });
    selector.dataset.currentView = view;
  }

  function setupBodySelector(selector) {
    selector.querySelectorAll("[data-body-image]").forEach(image => {
      const refresh = () => {
        if (selector.dataset.requestedView === image.dataset.bodyImage) {
          showBodyView(selector, image.dataset.bodyImage);
        }
      };
      image.addEventListener("load", refresh);
      image.addEventListener("error", refresh);
      if (typeof image.decode === "function") image.decode().catch(() => {});
    });
    showBodyView(selector, selector.dataset.initialView || "front");
    selector.querySelectorAll("[data-body-view-button]").forEach((button) => {
      button.addEventListener("click", () => showBodyView(selector, button.dataset.bodyViewButton));
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const landing = document.body.dataset.diagnosisLanding;
    const hub = document.body.hasAttribute("data-body-guide");
    if (landing) track("diagnosis_landing_view");
    if (hub) track("body_guide_view");
    document.querySelectorAll("[data-body-selector]").forEach(setupBodySelector);

    document.addEventListener("click", (event) => {
      const diagnosisStart = event.target.closest("[data-diagnosis-start]");
      if (diagnosisStart) {
        try {
          sessionStorage.setItem("health_check_lab_diagnosis_landing", location.pathname);
        } catch (_) {
          // Attribution must never prevent navigation.
        }
        track("diagnosis_landing_start", { destination_type: "body-check" });
      }

      const guide = event.target.closest("[data-guide-link]");
      if (guide) track("body_guide_select", { destination_type: "body-part-entry" });
    });
  });
})();
