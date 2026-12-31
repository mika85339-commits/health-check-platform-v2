const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { DEFAULT_RESULT_WAIT_MS, createLoader } = require("../muscle-image-loader.js");

let constructed = 0;
let decoded = 0;
const requested = [];

class FakeImage {
  constructor() {
    constructed += 1;
    this.complete = false;
    this.naturalWidth = 0;
    this.fetchPriority = "auto";
  }

  set src(value) {
    this._src = value;
    requested.push(value);
    setImmediate(() => {
      this.complete = true;
      if (value.includes("failure")) {
        this.naturalWidth = 0;
        this.onerror?.();
      } else {
        this.naturalWidth = 1024;
        this.onload?.();
      }
    });
  }

  get src() {
    return this._src;
  }

  async decode() {
    decoded += 1;
  }
}

(async () => {
  const metrics = [];
  const loader = createLoader({ ImageCtor: FakeImage, onMetric: (metric) => metrics.push(metric) });
  const front = "/assets/body-guide/body-muscles-front-face-1536.png";
  const back = "/assets/body-guide/body-muscles-back-1536.png";

  const firstPromise = loader.load(front, { priority: "high" });
  const cachedPromise = loader.load(front);
  assert.strictEqual(firstPromise, cachedPromise, "A cached muscle image must reuse the same preload promise.");
  const first = await firstPromise;
  assert(first.ok, "The first muscle image must complete loading and decode.");
  assert.strictEqual(constructed, 1, "A cached repeat must not construct another Image.");
  assert.strictEqual(decoded, 1, "The first image must decode before it is marked ready.");
  assert.strictEqual(loader.size(), 1);

  const plan = loader.loadInOrder([front, back, front]);
  assert.deepStrictEqual(plan.sources, [front, back], "Only result-related unique images should be preloaded.");
  await plan.background;
  assert.deepStrictEqual(requested, [front, back], "The first candidate must load before the remaining unique view.");
  assert.strictEqual(loader.size(), 2);

  const failed = await loader.load("/assets/body-guide/failure.png", { priority: "low" });
  assert.strictEqual(failed.ok, false, "An image error must resolve safely instead of blocking the result.");
  assert.strictEqual(failed.reason, "load_failed");

  const timeout = await loader.waitFor(new Promise(() => {}), 2);
  assert.strictEqual(timeout.reason, "timeout", "Result rendering must continue after the short preload budget.");
  assert.strictEqual(DEFAULT_RESULT_WAIT_MS, 180);
  assert(metrics.some((metric) => metric.source === front && metric.ok), "Local metrics must include a successful initial decode.");
  assert(metrics.some((metric) => metric.reason === "load_failed"), "Local metrics must expose a failed image without external reporting.");

  const root = path.resolve(__dirname, "..");
  const bodyCheck = fs.readFileSync(path.join(root, "body-check-ui.js"), "utf8");
  const styles = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const atlas = fs.readFileSync(path.join(root,"anatomy-45","atlas.js"),"utf8");
  assert(!bodyCheck.includes("preloadResultMuscleImages") && !bodyCheck.includes("body-muscles-"));
  assert(bodyCheck.includes("window.HealthCheckAtlas.mount(figure,result.regionId,item.muscleId)"));
  assert(atlas.includes("筋肉図を読み込んでいます") && atlas.includes("hc-retry"));
  assert(atlas.includes("image.onload") && atlas.includes("image.onerror"));
  assert(atlas.includes("if (ticket !== request) return;"));
  assert(!styles.includes("transition: opacity 140ms ease-out"));
  const sponsorPosition = index.indexOf("/sponsor-platform.js");
  const loaderPosition = index.indexOf("/muscle-image-loader.js");
  const bodyCheckPosition = index.indexOf("/body-check-ui.js");
  assert(sponsorPosition >= 0 && loaderPosition > sponsorPosition && bodyCheckPosition > loaderPosition, "Sponsor and image modules must both initialize before the result UI.");
  const assetVersions = {
    "styles.css": "20261009-body-check-no-visible-loading-v1",
    "body-platform.js": "20261002-lowback-precision-v1",
    "precision-persistence.js": "20261007-sole-precision-v1",
    "lowback-candidate-precision-v1.js": "20261002-lowback-precision-v1",
    "body-check-ui.js": "20261009-body-check-ready-image-v1"
  };
  for (const [asset, version] of Object.entries(assetVersions)) {
    assert(index.includes(`/${asset}?v=${version}`), `${asset} must use its current release cache key.`);
  }
  assert(index.includes('/sponsor-platform.js?v=sponsor-phase1-ui-2'), "The sponsor card markup needs a new cache key when its presentation changes.");
  assert(!index.includes("/styles.css?v=shoulder-precision-v1-2-ui-1"), "The old shoulder CSS cache key must be removed.");

  console.log("Muscle image loader tests passed.");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
