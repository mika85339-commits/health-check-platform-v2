const STORAGE_KEY = "health_check_lab_records";
const SITE_URL = window.__HEALTH_CHECK_SITE_URL__ || location.origin;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function isLocalPreview() {
  return Boolean(window.__HCL_LOCAL_PREVIEW__) || ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
}

function captureLocalRequest(method, path, detail = {}) {
  window.__HCL_LOCAL_REQUESTS__ = window.__HCL_LOCAL_REQUESTS__ || [];
  window.__HCL_LOCAL_REQUESTS__.push({ method, path, mocked: true, ...detail });
}

function toast(message) {
  const current = $(".toast");
  if (current) current.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), 2400);
}

async function copyText(text) {
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch (_) {}
  if (!copied) {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    try {
      copied = document.execCommand("copy");
    } catch (_) {}
    field.remove();
  }
  toast(copied ? "コピーしました" : "コピーできませんでした");
  return copied;
}

function encodeShare(text) {
  return encodeURIComponent(text);
}

const AI_CACHE_KEY = "health_check_lab_ai_cache";

function loadAiCache() {
  try {
    return JSON.parse(localStorage.getItem(AI_CACHE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveAiCache(cache) {
  localStorage.setItem(AI_CACHE_KEY, JSON.stringify(cache));
}

function aiCacheKey(endpoint, payload) {
  return `${endpoint}:${JSON.stringify(payload).slice(0, 3000)}`;
}

function inputLength(payload) {
  return JSON.stringify(payload || {}).replace(/[{}\[\]":,]/g, "").trim().length;
}

async function analyzeWithOpenAI(endpoint, payload) {
  const trimmedPayload = { ...(payload || {}) };
  if (typeof trimmedPayload.text === "string") trimmedPayload.text = trimmedPayload.text.slice(0, 3000);
  if (typeof trimmedPayload.summary === "string") trimmedPayload.summary = trimmedPayload.summary.slice(0, 3000);
  if (endpoint === "analyze-health-content") {
    const source = [
      trimmedPayload.video_content && `動画内容:\n${trimmedPayload.video_content}`,
      trimmedPayload.subtitles && `字幕:\n${trimmedPayload.subtitles}`,
      trimmedPayload.post_text && `投稿文:\n${trimmedPayload.post_text}`,
      trimmedPayload.caption && `キャプション:\n${trimmedPayload.caption}`
    ]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 3000);
    trimmedPayload.video_content = source;
    trimmedPayload.subtitles = "";
    trimmedPayload.post_text = "";
    trimmedPayload.caption = "";
    trimmedPayload.text = source;
  }
  if (inputLength(trimmedPayload) < 20) {
    throw new Error("入力内容が短いためAI判定は行いません。");
  }

  const cache = loadAiCache();
  const key = aiCacheKey(endpoint, trimmedPayload);
  if (cache[key]) return { cached: true, analysis: cache[key] };

  if (isLocalPreview()) {
    captureLocalRequest("POST", `/.netlify/functions/${endpoint}`, { blocked: true });
    throw new Error("ローカル確認中は本番AIへ送信しません。");
  }

  const response = await fetch(`/.netlify/functions/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(trimmedPayload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if ([404, 405, 501].includes(response.status)) {
      throw new Error("OpenAI API機能が起動していません。ローカル確認ではNetlify Functions対応のサーバーで開いてください。公開サイトではNetlifyの環境変数設定も確認してください。");
    }
    throw new Error(data.error || "AI判定中にエラーが発生しました。");
  }
  cache[key] = data.analysis;
  saveAiCache(cache);
  return data;
}

function setButtonLoading(button, isLoading, label) {
  if (!button) return;
  if (isLoading) {
    button.dataset.originalText = button.textContent;
    button.textContent = label;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
  }
}

function runWhenIdle(callback) {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(callback, { timeout: 1200 });
    return;
  }
  window.setTimeout(callback, 250);
}

const CAUTION_TEXT =
  "このサイトは医療診断を行うものではありません。表示結果はセルフチェックの目安です。強い痛み、しびれ、麻痺、発熱などがある場合は医療機関へ相談してください。";

const libraryCategories = [
  "ストレッチ",
  "姿勢・骨盤矯正",
  "筋膜・トリガーポイント",
  "筋トレ・運動",
  "痛み・神経",
  "鍼灸・治療",
  "SNS健康情報"
];

let healthLibraryArticles = [];
let healthLibraryTopics = [];
let healthLibraryRelated = {};
let healthLibraryPromise = null;

function articleSummary(article) {
  return article.summary || article.conclusion || "記事の要点を確認できます。";
}

function articleVerdict(article) {
  return article.verdict || "⚠️ 一部正しい";
}

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Failed to load ${path}`);
  return response.json();
}

async function loadHealthLibraryData() {
  if (healthLibraryPromise) return healthLibraryPromise;
  healthLibraryPromise = Promise.all([
    fetchJson("/content/truth-check/topics.json").catch(() => []),
    fetchJson("/content/truth-check/articles/index.json").catch(() => []),
    fetchJson("/content/truth-check/related.json").catch(() => ({}))
  ]).then(async ([topics, slugs, related]) => {
    const articles = await Promise.all(
      slugs.map((slug) => fetchJson(`/content/truth-check/articles/${slug}.json`).catch(() => null))
    );
    healthLibraryTopics = topics;
    healthLibraryRelated = related;
    healthLibraryArticles = articles.filter(Boolean);
    return { topics: healthLibraryTopics, articles: healthLibraryArticles };
  });
  return healthLibraryPromise;
}

const BodyCheck = window.createBodyCheck({
  $,
  $$,
  STORAGE_KEY,
  copyText
});

const SocialTrustCheck = (() => {
  const dangerWords = ["絶対治る", "病院に行くな", "薬はいらない", "副作用ゼロ", "誰でも改善", "これだけで完治", "がんが消える", "サプリだけで治る"];
  const wordSets = {
    evidence: ["論文", "研究", "PubMed", "RCT", "メタ分析", "ガイドライン", "査読"],
    publicOrg: ["厚生労働省", "国立", "WHO", "CDC", "医師会", "公的機関", "大学病院"],
    risk: ["注意", "リスク", "副作用", "禁忌", "悪化", "個人差", "無理をしない"],
    hospital: ["病院", "医療機関", "医師", "受診", "相談", "専門家"],
    product: ["購入", "限定", "今だけ", "サプリ", "教材", "オンライン講座", "リンクから"],
    anecdote: ["私は", "体験談", "個人の感想", "治りました", "ビフォーアフター"],
    assertive: ["必ず", "絶対", "完全", "完治", "誰でも", "だけで", "即効", "ゼロ"]
  };

  function hits(text, words) {
    return words.filter((word) => text.includes(word));
  }

  function platform(url) {
    if (!url) return "本文貼り付け";
    if (/x\.com|twitter\.com/i.test(url)) return "X";
    if (/instagram\.com/i.test(url)) return "Instagram";
    if (/tiktok\.com/i.test(url)) return "TikTok";
    if (/youtube\.com\/shorts|youtu\.be/i.test(url)) return "YouTube Shorts";
    return "その他URL";
  }

  function judge(score) {
    if (score >= 80) return "信頼度高め";
    if (score >= 60) return "一部注意";
    if (score >= 40) return "根拠が弱い可能性";
    if (score >= 20) return "注意が必要";
    return "かなり注意";
  }

  function collectInput() {
    const get = (selector) => $(selector)?.value.trim() || "";
    return {
      url: get("#socialUrl"),
      video_content: get("#videoContent"),
      subtitles: get("#subtitleText"),
      post_text: get("#socialText"),
      caption: get("#captionText")
    };
  }

  function combinedInputText(input = collectInput()) {
    return [
      input.url,
      input.video_content,
      input.subtitles,
      input.post_text,
      input.caption
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 3000);
  }

  function evaluate() {
    const input = collectInput();
    const url = input.url;
    const body = combinedInputText(input);
    const text = `${url}\n${body}`.trim();
    if (url && body.replace(url, "").trim().length < 20) {
      return {
        score: 0,
        title: "本文を貼り付けてください",
        lead: "URLだけでは内容を十分に読み取れません。動画内容、字幕、投稿文、キャプションのどれかを貼り付けてください。",
        good: [],
        cautions: ["URLだけでは主張・根拠・危険表現を十分に確認できません。"],
        danger: [],
        checkpoints: ["動画内容", "字幕", "投稿文", "キャプション"],
        shareText: "Health Check Labで健康動画・SNS投稿チェック：内容の貼り付けが必要でした。"
      };
    }
    const resultHits = Object.fromEntries(Object.entries(wordSets).map(([key, words]) => [key, hits(text, words)]));
    const danger = hits(text, dangerWords);
    let score = 50;
    if (resultHits.evidence.length) score += 15;
    if (resultHits.publicOrg.length) score += 15;
    if (resultHits.risk.length) score += 10;
    if (resultHits.hospital.length) score += 10;
    if (!text) score -= 30;
    score -= Math.min(20, resultHits.assertive.length * 6);
    score -= Math.min(18, resultHits.anecdote.length * 6);
    score -= Math.min(18, resultHits.product.length * 7);
    score -= danger.length * 18;
    score = Math.max(0, Math.min(100, Math.round(score)));
    const title = judge(score);
    const good = [];
    if (resultHits.evidence.length) good.push("論文や研究への言及があります。");
    if (resultHits.publicOrg.length) good.push("公的機関や信頼しやすい組織への言及があります。");
    if (resultHits.risk.length) good.push("リスクや注意点が書かれています。");
    if (resultHits.hospital.length) good.push("病院受診や専門家への相談を促しています。");
    if (!good.length) good.push("良い点は本文からは明確に確認できませんでした。");
    const cautions = [];
    if (!resultHits.evidence.length) cautions.push("医学的根拠や論文引用が見当たりません。");
    if (!resultHits.publicOrg.length) cautions.push("公的機関の引用が見当たりません。");
    if (resultHits.assertive.length) cautions.push("断定表現が含まれています。");
    if (resultHits.anecdote.length) cautions.push("体験談中心の可能性があります。");
    if (resultHits.product.length) cautions.push("商品誘導が含まれる可能性があります。");
    if (!resultHits.risk.length) cautions.push("リスク説明が不足している可能性があります。");
    const shareText = [
      "Health Check Lab / SocialTrustCheck",
      `信頼度：${score}/100 ${title}`,
      `対象：${platform(url)}`,
      danger.length ? `危険表現：${danger.join(" / ")}` : "危険表現：目立つものは検出されませんでした",
      "※健康動画・SNS投稿は根拠・安全性・受診目安を確認してから参考にしましょう"
    ].join("\n");
    return {
      score,
      title,
      lead: `対象：${platform(url)} / 信頼度 ${score}点。${title}として確認してください。`,
      good,
      cautions,
      danger,
      checkpoints: ["誰が発信しているか", "論文・公的機関の引用があるか", "リスクも書かれているか", "商品購入へ強く誘導していないか", "強い症状のとき受診を勧めているか"],
      shareText
    };
  }

  function card(title, items, tone = "") {
    return `<article class="trust-card ${tone}"><h3>${title}</h3><ul class="trust-list">${items.map((item) => `<li>${item}</li>`).join("")}</ul></article>`;
  }

  function render(result) {
    $("#trustResult").innerHTML = `
      <section class="result-panel">
        <div class="result-hero">
          <div class="score-circle" style="--score:${result.score}%"><strong>${result.score}</strong><span>/100</span></div>
          <div>
            <p class="eyebrow">健康動画・SNS投稿 信頼度チェック</p>
            <h2>${result.title}</h2>
            <p>${result.lead}</p>
          </div>
        </div>
        <div class="meter"><span style="width:${result.score}%"></span></div>
        <div class="trust-card-grid">
          ${card("良い点", result.good, result.score >= 80 ? "good" : "")}
          ${card("注意点", result.cautions, "warning")}
          ${card("危険表現", result.danger.length ? result.danger : ["目立つ危険表現は検出されませんでした"], result.danger.length ? "danger" : "good")}
          ${card("確認ポイント", result.checkpoints)}
        </div>
        <article class="info-card ai-card">
          <h3>AIによる追加判定</h3>
          <div id="trustAiResult"><p class="empty-insight">入力内容が20文字以上の場合、AI判定を実行します。</p></div>
        </article>
        <article class="info-card">
          <h3>共有用メモ</h3>
          <pre id="trustShareText" class="share-note">${result.shareText}</pre>
          <div class="button-row">
            <a class="primary-button" href="https://twitter.com/intent/tweet?text=${encodeShare(result.shareText)}" target="_blank" rel="noreferrer">Xで共有</a>
            <a class="secondary-button" href="https://social-plugins.line.me/lineit/share?text=${encodeShare(result.shareText)}" target="_blank" rel="noreferrer">LINEで共有</a>
            <button class="secondary-button" id="copyTrustShareBtn" type="button">メモをコピー</button>
          </div>
        </article>
      </section>
    `;
    $("#copyTrustShareBtn").addEventListener("click", () => copyText($("#trustShareText").textContent));
  }

  function renderHealthAiAnalysis(analysis, cached = false) {
    $("#trustAiResult").innerHTML = `
      <div class="ai-result">
        <p class="ai-badge">${cached ? "AI判定済み（キャッシュ）" : "AI判定"}</p>
        <div class="result-hero compact">
          <div class="score-circle" style="--score:${analysis.trust_score}%"><strong>${analysis.trust_score}</strong><span>/100</span></div>
          <div>
            <h4>${analysis.label}</h4>
            <p>${analysis.claim_summary}</p>
          </div>
        </div>
        <div class="metric-grid">
          <article class="metric-card"><small>主張カテゴリ</small><strong>${analysis.claim_category}</strong><span>${analysis.claim_summary}</span></article>
          <article class="metric-card"><small>根拠レベル</small><strong>${analysis.evidence_level}</strong><span>参考にする前に根拠の確認が必要です</span></article>
        </div>
        <div class="trust-card-grid">
          ${card("良い点", analysis.good_points, analysis.trust_score >= 80 ? "good" : "")}
          ${card("注意点", analysis.cautions, "warning")}
          ${card("危険表現", analysis.dangerous_expressions.length ? analysis.dangerous_expressions : ["目立つ危険表現はありません。"], analysis.dangerous_expressions.length ? "danger" : "good")}
          ${card("不足している情報", analysis.missing_information, "warning")}
          ${card("次に確認すること", analysis.what_to_check_next)}
          ${card("受診を考える目安", analysis.when_to_see_doctor, "danger")}
        </div>
      </div>
    `;
  }

  async function runHealthContentAi(button) {
    const input = collectInput();
    const text = combinedInputText(input);
    setButtonLoading(button, true, "AI判定中...");
    $("#trustAiResult").innerHTML = `<p class="empty-insight">AIが健康動画・SNS投稿を確認しています。</p>`;
    try {
      const data = await analyzeWithOpenAI("analyze-health-content", { ...input, text });
      renderHealthAiAnalysis(data.analysis, data.cached);
    } catch (error) {
      $("#trustAiResult").innerHTML = `<p class="ai-error">${error.message}</p>`;
    } finally {
      setButtonLoading(button, false);
    }
  }

  function init() {
    $("#socialForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      render(evaluate());
      $("#trustResult").scrollIntoView({ behavior: "auto", block: "start" });
      await runHealthContentAi(event.submitter || $("#socialForm button[type='submit']"));
    });
  }

  return { init };
})();

const CommunityInsights = (() => {
  let rows = [];
  let aggregate = null;
  let fetchedAt = 0;
  let pendingFetch = null;
  const CACHE_MS = 5 * 60 * 1000;

  function normalize(record) {
    if (record.area && record.result_type) return record;
    return {
      area: record.regionLabel || "未分類",
      result_type: record.bodyType || "未分類",
      burden_score: record.totalScore || 0,
      main_tendency: record.topMuscles?.[0]?.name || "未分類",
      pain_score: record.painMotionScore || 0,
      mobility_score: record.limitedScore || 0,
      stiffness_score: record.stiffnessScore || 0,
      duration: record.duration || "unknown",
      lifestyle_tags: record.lifestyleTags || [],
      created_at: record.savedAt || new Date().toISOString()
    };
  }

  function localRows() {
    return BodyCheck.localRecords().map(normalize);
  }

  async function remoteInsights() {
    if (aggregate && Date.now() - fetchedAt < CACHE_MS) return aggregate;
    if (pendingFetch) return pendingFetch;
    if (isLocalPreview()) {
      captureLocalRequest("GET", "/.netlify/functions/diagnosis-insights", { mocked: true });
      throw new Error("Local preview uses records stored in this browser.");
    }
    pendingFetch = fetch("/.netlify/functions/diagnosis-insights")
      .then((response) => {
        if (!response.ok) throw new Error("Anonymous insights fetch failed");
        return response.json();
      })
      .then((data) => {
        if (!data.available) throw new Error("Anonymous insights are not available yet");
        aggregate = data;
        fetchedAt = Date.now();
        return aggregate;
      })
      .finally(() => {
        pendingFetch = null;
      });
    return pendingFetch;
  }

  function countBy(items, getter) {
    const map = new Map();
    items.forEach((item) => {
      const value = getter(item) || "未分類";
      map.set(value, (map.get(value) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }

  function thisWeek(items) {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return items.filter((item) => new Date(item.created_at).getTime() >= weekAgo);
  }

  function insightLabel(value) {
    const labels = {
      neck: "首",
      shoulder: "肩",
      scapula: "肩",
      elbow: "肘",
      wrist: "手首",
      back: "背中",
      lowback: "腰",
      buttock: "お尻",
      hip: "股関節",
      thigh: "太もも",
      knee: "膝",
      lowerleg: "すね・ふくらはぎ",
      calf: "ふくらはぎ",
      ankle: "足首",
      sole: "足裏",
      foot: "足裏",
      cervical: "頸部",
      scapulothoracic: "肩",
      thoracic: "胸椎",
      lumbar: "腰部",
      other: "その他",
      under20: "19歳以下",
      "20s": "20代",
      "30s": "30代",
      "40s": "40代",
      "50s": "50代",
      "60s": "60代",
      "70plus": "70歳以上",
      hokkaido: "北海道",
      tohoku: "東北",
      kanto: "関東",
      chubu: "中部",
      kinki: "近畿",
      chugoku: "中国",
      shikoku: "四国",
      kyushu_okinawa: "九州・沖縄",
      no_answer: "回答なし",
      female: "女性",
      male: "男性",
      sharp: "鋭く痛む",
      heavy: "重だるい",
      tight: "張る、突っ張る",
      limited: "動かしにくい",
      catching: "引っかかる",
      weakness: "力が入りにくい",
      numbness: "しびれる",
      better_move: "動くと楽になる",
      better_rest: "休むと楽になる",
      no_change: "特に変化しない",
      walking: "歩く時",
      running: "走る時",
      stairs_up: "階段を上る時",
      stairs_down: "階段を下りる時",
      long_standing: "立ち続ける時",
      long_sitting: "長時間座る時",
      desk_work: "デスクワーク中",
      phone_long: "長時間スマートフォンを見る時",
      standing: "立っている時",
      training: "運動・トレーニング",
      unknown: "未分類"
    };
    return labels[value] || value;
  }

  function barRows(rank, total) {
    return rank
      .slice(0, 5)
      .map(([label, count]) => {
        const percent = total ? Math.round((count / total) * 100) : 0;
        return `<div class="bar-row"><div><strong>${insightLabel(label)}</strong><span>${count}人</span></div><b style="width:${Math.max(8, percent)}%"></b></div>`;
      })
      .join("");
  }

  function aggregateRank(data, key) {
    return (data?.[key] || []).map((item) => [item.label, Number(item.diagnosis_count || 0)]);
  }

  function renderAggregate(target, data, result = null) {
    const root = $(target);
    if (!root) return;
    const total = Number(data.total_count || 0);
    const bodyParts = aggregateRank(data, "body_part");
    const joints = aggregateRank(data, "joint");
    const movements = aggregateRank(data, "movement");
    const ageBands = aggregateRank(data, "age_band");
    const regions = aggregateRank(data, "region");
    const selectedBody = result?.regionId || "";
    const selectedCount = bodyParts.find(([label]) => label === selectedBody)?.[1] || 0;
    const samePercent = selectedBody && total ? Math.round((selectedCount / total) * 100) : null;
    root.innerHTML = `
      <div class="stat-strip">
        <article><small>匿名記録</small><strong>${total.toLocaleString("ja-JP")}</strong><span>件</span></article>
        <article><small>多い部位</small><strong>${insightLabel(bodyParts[0]?.[0] || "-")}</strong><span>${bodyParts[0]?.[1] || 0}件</span></article>
        <article><small>同じ部位</small><strong>${samePercent === null ? "-" : `${samePercent}%`}</strong><span>公開基準を満たす集計のみ</span></article>
      </div>
      <div class="ranking-grid">
        <article class="ranking-card"><h3>部位別</h3>${barRows(bodyParts, total)}</article>
        <article class="ranking-card"><h3>関節別</h3>${barRows(joints, total)}</article>
        <article class="ranking-card"><h3>動作別</h3>${barRows(movements, total)}</article>
        <article class="ranking-card"><h3>年代別</h3>${barRows(ageBands, total)}</article>
        <article class="ranking-card"><h3>地域別</h3>${barRows(regions, total)}</article>
      </div>
      <p class="micro-note">Health Check Lab利用者の匿名集計です。日本人全体の統計ではありません。${data.stale ? " 現在は直近の集計キャッシュを表示しています。" : ""}</p>
    `;
  }

  function lifestyleRank(items) {
    const flat = items.flatMap((item) => item.lifestyle_tags || []);
    const labels = { inactive: "座り時間が長い", overuse: "同じ動作が多い", sleepPoor: "睡眠・疲労", numbness: "しびれ" };
    return countBy(flat.map((id) => ({ id })), (item) => labels[item.id] || insightLabel(item.id));
  }

  function render(target = "#communityRoot", sameType = null) {
    const root = $(target);
    if (!root) return;
    if (rows.length < 5) {
      root.innerHTML = `<section class="empty-state"><h2>まだ集計データが少ないです</h2><p>5件以上の匿名データが集まると、ランキングが表示されます。</p></section>`;
      return;
    }
    const weekly = thisWeek(rows);
    const base = weekly.length ? weekly : rows;
    const area = countBy(base, (item) => item.area);
    const type = countBy(rows, (item) => item.result_type);
    const tendency = countBy(rows, (item) => item.main_tendency);
    const lifestyle = lifestyleRank(rows);
    const samePercent = sameType ? Math.round((rows.filter((item) => item.result_type === sameType).length / rows.length) * 100) : null;
    root.innerHTML = `
      <div class="stat-strip">
        <article><small>匿名記録</small><strong>${rows.length}</strong><span>件</span></article>
        <article><small>今週多い悩み</small><strong>${area[0]?.[0] || "-"}</strong><span>${area[0]?.[1] || 0}人</span></article>
        <article><small>同じ悩み</small><strong>${samePercent === null ? "-" : `${samePercent}%`}</strong><span>${sameType || "BodyCheck後に表示"}</span></article>
      </div>
      <div class="ranking-grid">
        <article class="ranking-card"><h3>今週多い悩み</h3>${barRows(area, base.length)}</article>
        <article class="ranking-card"><h3>エリア別割合</h3>${barRows(area, base.length)}</article>
        <article class="ranking-card"><h3>タイプ別ランキング</h3>${barRows(type, rows.length)}</article>
        <article class="ranking-card"><h3>生活習慣ランキング</h3>${barRows(lifestyle, rows.length)}</article>
        <article class="ranking-card"><h3>負担が集まりやすい場所</h3>${barRows(tendency, rows.length)}</article>
      </div>
    `;
  }

  async function refresh(result = null, target = "#communityRoot") {
    try {
      const data = await remoteInsights();
      renderAggregate(target, data, result);
    } catch {
      rows = localRows();
      render(target, result?.bodyType || null);
    }
    if (target === "#resultCommunityInsights") window.hclTrackEvent?.("population_insight_view", { diagnosis_version: result?.diagnosisVersion || "" });
  }

  return { refresh };
})();

function pageShell(title, lead, body, back = "/", eyebrow = "BODY NETWORK") {
  return `
    <section class="page">
      <div class="page-hero body-network-hero">
        <div class="bio-field" aria-hidden="true"><span class="cell c1"></span><span class="fiber f1"></span><span class="nerve n2"></span></div>
        <a class="back-link" href="${back}" data-link>戻る</a>
        <p class="eyebrow">${eyebrow}</p>
        <h1>${title}</h1>
        <p>${lead}</p>
      </div>
      ${body}
    </section>
  `;
}

function renderHome() {
  if (typeof window.renderEcHome === "function") {
    window.renderEcHome();
    return;
  }
  document.body.classList.add("home-light");
  $("#app").innerHTML = `<main class="home-light-shell"><section class="home-selector-section"><div class="home-selector-inner"><div class="home-selector-intro"><div class="home-selector-intro-copy"><p class="home-selector-kicker">Health Check Labの身体セルフチェック</p><h1>動きから、気になる筋肉をセルフチェック</h1><p class="home-selector-lead">気になる場所を選び、いくつかの動きに答えると、関係する可能性のある筋肉を人体図で確認できます。</p><p>人体図を読み込めない場合は、ページを再読み込みしてください。</p></div></div></div></section></main>`;
  document.documentElement.classList.remove("home-render-pending");
}

function renderBodyCheck() {
  document.documentElement.classList.add("body-check-route-pending");
  delete document.documentElement.dataset.bodyCheckReady;
  const params = new URLSearchParams(location.search);
  const legacyPartAliases = { scapula: "shoulder", calf: "lowerleg", foot: "sole" };
  const requestedParts = [params.get("part"), ...String(params.get("parts") || "").split(",")]
    .map((partId) => legacyPartAliases[partId] || partId)
    .filter(Boolean);
  if (!requestedParts.length) {
    location.replace("/#body-selector");
    return;
  }
  const validPartIds = new Set(BodyCheck.getPartMeta().map((part) => part.id));
  if (!requestedParts.some((partId) => validPartIds.has(partId))) {
    history.replaceState({}, "", "/");
    route();
    return;
  }
  const classicLowbackComparison = ["localhost", "127.0.0.1", "::1"].includes(location.hostname)
    && requestedParts.length === 1
    && requestedParts[0] === "lowback"
    && (params.get("lowback_logic") === "legacy" || params.get("lowback_ui") === "classic");
  $("#app").innerHTML = `<section class="body-check-page${classicLowbackComparison ? "" : " body-check-modern"}" aria-label="症状のセルフチェック">
    <div class="body-experience-shell">
      <div id="bodyCheckRoot"></div>
    </div>
  </section>`;
  try {
    BodyCheck.init();
    const rendered = document.querySelector("#bodyCheckRoot .diagnosis-step-head h2, #bodyCheckRoot .result-panel");
    if (!rendered) throw new Error("The first body-check screen did not render");
    document.documentElement.dataset.bodyCheckReady = "true";
    document.documentElement.classList.remove("body-check-route-pending");
  } catch (error) {
    console.error("Body check could not render", error);
    $("#app").innerHTML = `<section class="body-check-load-failure" role="alert"><div class="body-check-load-failure-inner"><h1>セルフチェックを読み込めませんでした</h1><p>ページを再読み込みしてお試しください。</p><div class="body-check-load-failure-actions"><a href="">再読み込み</a><a href="/#body-selector">部位を選び直す</a></div></div></section>`;
    document.documentElement.classList.remove("body-check-route-pending");
  }
}

function renderSnsTrust() {
  $("#app").innerHTML = pageShell(
    "健康情報を調べる",
    "投稿や動画の内容を整理し、参考にしやすいか確認します。",
    `
      <section class="panel">
        <form id="socialForm" class="stack-form">
          <label class="field"><span>URL（任意）</span><input id="socialUrl" type="url" placeholder="https://..." /></label>
          <label class="field"><span>動画内容</span><textarea id="videoContent" rows="4" maxlength="3000" placeholder="動画で話している内容や要点を入力"></textarea></label>
          <label class="field"><span>字幕</span><textarea id="subtitleText" rows="3" maxlength="3000" placeholder="字幕があれば貼り付け"></textarea></label>
          <label class="field"><span>投稿文</span><textarea id="socialText" rows="5" maxlength="3000" placeholder="SNS投稿の本文を貼り付け"></textarea></label>
          <label class="field"><span>キャプション</span><textarea id="captionText" rows="3" maxlength="3000" placeholder="キャプションや補足文があれば貼り付け"></textarea></label>
          <p class="form-hint">医学的真偽や治療効果を断定せず、参考にできる度合いとして整理します。入力は合計3000文字までをAI判定に使います。</p>
          <button class="primary-button" type="submit">AIで参考度をチェックする</button>
        </form>
      </section>
      <div id="trustResult"></div>
    `
  );
  SocialTrustCheck.init();
}

function renderHealthLibrary() {
  $("#app").innerHTML = pageShell(
    "健康情報ライブラリ",
    "健康情報をカテゴリ別に確認できます。",
    `
      <section class="panel library-controls">
        <label class="field">
          <span>検索</span>
          <input id="librarySearch" type="search" placeholder="キーワードを入力" />
        </label>
        <div class="category-pills" id="libraryCategories">
          <button class="category-pill active" type="button" data-category="all">すべて</button>
          ${libraryCategories.map((category) => `<button class="category-pill" type="button" data-category="${category}">${category}</button>`).join("")}
        </div>
      </section>
      <section class="library-layout">
        <aside class="panel library-category-list">
          <h2>カテゴリ</h2>
          <ul>
            ${libraryCategories.map((category) => `<li>${category}</li>`).join("")}
          </ul>
        </aside>
        <div class="library-list" id="libraryList"></div>
      </section>
      <section class="caution-card">
        <h2>読む前に</h2>
        <p>${CAUTION_TEXT}</p>
      </section>
    `
  );
  bindHealthLibrary();
}

function articleCard(article) {
  return `
    <a class="library-card" href="/health-library/${article.slug}">
      <div>
        <span class="library-category">${article.category}</span>
        <span class="judgement-label">${articleVerdict(article)}</span>
      </div>
      <h3>${article.title}</h3>
      <p>${articleSummary(article)}</p>
    </a>
  `;
}

async function bindHealthLibrary() {
  const list = $("#libraryList");
  const search = $("#librarySearch");
  let activeCategory = "all";
  list.innerHTML = `<p class="empty-insight">記事データを読み込みます。</p>`;
  try {
    await loadHealthLibraryData();
  } catch {
    list.innerHTML = `<p class="empty-state">記事データを読み込めませんでした。</p>`;
    return;
  }

  function renderList() {
    const keyword = (search?.value || "").trim().toLowerCase();
    const filtered = healthLibraryArticles.filter((article) => {
      const categoryMatch = activeCategory === "all" || article.category === activeCategory;
      const keywordText = `${article.title} ${article.category} ${articleVerdict(article)} ${articleSummary(article)}`.toLowerCase();
      return categoryMatch && (!keyword || keywordText.includes(keyword));
    });
    list.innerHTML = filtered.length
      ? filtered.map(articleCard).join("")
      : `<p class="empty-state">該当する記事はまだありません。</p>`;
  }

  search?.addEventListener("input", renderList);
  $$("#libraryCategories .category-pill").forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      $$("#libraryCategories .category-pill").forEach((item) => item.classList.toggle("active", item === button));
      renderList();
    });
  });
  renderList();
}

async function renderHealthLibraryArticle(slug) {
  try {
    await loadHealthLibraryData();
  } catch {
    $("#app").innerHTML = pageShell(
      "記事を読み込めません",
      "記事データの取得に失敗しました。",
      `<section class="panel"><a class="primary-button" href="/health-library/" data-link>ライブラリへ戻る</a></section>`,
      "/health-library"
    );
    return;
  }
  const article = healthLibraryArticles.find((item) => item.slug === slug);
  if (!article) {
    $("#app").innerHTML = pageShell(
      "記事が見つかりません",
      "指定された記事はまだ作成されていません。",
      `<section class="panel"><a class="primary-button" href="/health-library/" data-link>ライブラリへ戻る</a></section>`,
      "/health-library"
    );
    return;
  }

  const sections = [
    ["1. 判定", `<p><span class="judgement-label large">${articleVerdict(article)}</span></p>`],
    ["2. 結論", `<p>${article.conclusion}</p>`],
    ["3. SNSでよく言われること", `<p>${article.snsClaim}</p>`],
    ["4. なぜそう言われるのか", `<p>${article.whyItSpread}</p>`],
    ["5. 現在の研究では", `<p>${article.currentEvidence}</p>`],
    ["6. 誤解されやすいポイント", `<p>${article.commonMisunderstandings}</p>`],
    ["7. 実際はどう考えればいいのか", `<p>${article.practicalView}</p>`],
    ["8. 鍼灸師としての見解", `<p>${article.acupuncturistView}</p>`],
    ["9. よくある質問", `<div class="faq-list">${(article.faq || []).map((item) => `<details><summary>${item.question}</summary><p>${item.answer}</p></details>`).join("")}</div>`],
    ["10. まとめ", `<p>${article.summary}</p>`],
    ["11. 参考文献・参考情報", `<ul class="trust-list">${(article.references || []).map((item) => `<li>${item.url ? `<a href="${item.url}" target="_blank" rel="noopener">${item.title}</a>` : item.title}</li>`).join("")}</ul>`]
  ];
  const relatedArticles = (healthLibraryRelated[article.slug] || [])
    .map((relatedSlug) => healthLibraryArticles.find((item) => item.slug === relatedSlug))
    .filter(Boolean);

  $("#app").innerHTML = pageShell(
    article.title,
    articleSummary(article),
    `
      <article class="panel article-template">
        <div class="article-meta">
          <span class="library-category">${article.category}</span>
          <span class="judgement-label">${articleVerdict(article)}</span>
        </div>
        ${sections.map(([title, body]) => `<section><h2>${title}</h2>${body}</section>`).join("")}
        <section class="supervision-box">
          <h2>執筆・監修</h2>
          <p><strong>ハリプラス鍼灸院</strong><br>鍼灸師</p>
        </section>
        <section>
          <h2>関連記事</h2>
          ${relatedArticles.length ? `<div class="library-list">${relatedArticles.map(articleCard).join("")}</div>` : `<p class="empty-insight">関連記事はまだありません。</p>`}
        </section>
      </article>
    `,
    "/health-library"
  );
}

function renderCommunity() {
  $("#app").innerHTML = pageShell(
    "身体のサイン",
    "匿名集計データを参考に、不調が集まりやすい傾向を整理します。個人データは表示しません。",
    `<div id="communityRoot"><p class="empty-insight">集計データを読み込みます。</p></div>`
  );
  CommunityInsights.refresh();
}

function renderAbout() {
  $("#app").innerHTML = pageShell(
    "このサイトについて",
    "Health Check Labは、原因筋診断と健康記事探索をつなぐヘルスライブラリです。",
    `
      <section class="panel prose">
        <h2>目的</h2>
        <p>原因筋診断と健康記事を通じて、体の状態や情報の見方を整理しやすくします。</p>
        <h2>医療診断ではありません</h2>
        <p>${CAUTION_TEXT}</p>
        <h2>匿名データのみ保存</h2>
        <p>集計に使うのは、部位・左右・回答の分類・生活習慣タグなどの匿名データのみです。氏名、住所、電話番号、メールアドレス、SNSアカウント、自由入力テキストは保存しません。</p>
      </section>
    `
  );
}

function renderFaq() {
  const sections = [
    {
      id: "faq-self-check",
      title: "セルフチェックについて",
      lead: "結果の意味と、利用するときに知っておきたい範囲をまとめています。",
      items: [
        ["これは医療診断ですか？", "いいえ。回答した部位や動きを整理するためのセルフチェックです。病名の診断や治療方針の決定には使用できません。"],
        ["表示された筋肉が原因という意味ですか？", "いいえ。選んだ部位と動作への回答から、関わる可能性がある筋肉を候補として表示しています。痛みの原因を特定するものではありません。"],
        ["どの場所からチェックできますか？", "首、肩、肘、手首、背中、腰、股関節、お尻、太もも、膝、すね・ふくらはぎ、足首、足裏から、気になる場所を1つ選んで始められます。左右や気になる場面は、その後の質問で確認します。"],
        ["痛みやしびれが強い場合も使えますか？", "強い痛み、しびれ、力が入りにくい状態、発熱や外傷後の症状などがある場合は、セルフチェックより医療機関への相談を優先してください。"]
      ]
    },
    {
      id: "faq-records",
      title: "記録と匿名データについて",
      lead: "記録が残る場所と、匿名集計に使われる情報を分けて説明します。",
      items: [
        ["ログインや会員登録は必要ですか？", "必要ありません。セルフチェック、結果の確認、同じ端末での記録・履歴確認・再チェックを、ログインなしで利用できます。"],
        ["「記録する」を押すとどこに保存されますか？", "詳しい診断履歴は、利用中の端末のブラウザに保存されます。別の端末やブラウザには自動で引き継がれず、ブラウザの保存データを消すと履歴も消える場合があります。"],
        ["匿名データとして何が扱われますか？", "サービス改善と匿名傾向の表示のため、部位、左右、回答の分類など、個人を直接特定しない項目を扱います。氏名、メールアドレス、電話番号は入力・収集しません。年代・性別・地域は任意です。"],
        ["記録した結果はどう使えますか？", "同じ端末で、記録日、部位、左右、候補筋を見返し、もう一度セルフチェックできます。数値による改善・悪化の判定は行いません。"]
      ]
    },
    {
      id: "faq-content",
      title: "健康記事と運営について",
      lead: "記事の読み方と、Health Check Labの運営・監修体制について説明します。",
      items: [
        ["健康記事はどのように作られていますか？", "断定的な表現や過度に不安をあおる表現を避け、確認できる研究や公的情報をもとに整理します。記事には、公開日・更新日・参考文献など確認できる情報を掲載する方針です。"],
        ["記事を読めば自分の原因が分かりますか？", "記事は一般的な情報を整理するもので、個人の原因や病名を決めるものではありません。必要に応じて医療機関や専門家へ相談してください。"],
        ["ハリプラス鍼灸院との関係は？", "Health Check Labは、ハリプラス鍼灸院の鍼灸師が監修する、筋肉評価と健康情報の整理を目的とした情報サービスです。運営・監修の詳細は専用ページで確認できます。"]
      ]
    }
  ];
  $("#app").innerHTML = `
    <section class="info-page-shell info-faq-page" aria-labelledby="faqPageTitle">
      <div class="info-page-hero">
        <div class="info-page-inner">
          <nav class="info-breadcrumb" aria-label="パンくず"><a href="/" data-link>ホーム</a><span aria-current="page">よくある質問</span></nav>
          <h1 id="faqPageTitle">よくある質問</h1>
          <p class="info-page-lead">セルフチェックの意味、記録と匿名データ、健康記事の読み方を項目ごとに確認できます。</p>
          <nav class="info-page-quick-nav" aria-label="質問カテゴリ">
            ${sections.map((section) => `<a href="#${section.id}">${section.title}</a>`).join("")}
          </nav>
        </div>
      </div>
      <div class="info-page-inner info-page-content">
        ${sections.map((section) => `<section class="info-section" id="${section.id}" aria-labelledby="${section.id}-title"><div class="info-section-heading"><h2 id="${section.id}-title">${section.title}</h2><p>${section.lead}</p></div><div class="info-faq-list">${section.items.map(([question, answer]) => `<details><summary>${question}</summary><p>${answer}</p></details>`).join("")}</div></section>`).join("")}
        <section class="info-section">
          <div class="info-action-band">
            <div><h2>次に確認したいことへ</h2><p>身体の状態を整理したい方は人体図から、一般的な情報を読みたい方は健康記事から進めます。</p></div>
            <div class="info-action-links"><a href="/#body-selector">身体の場所からチェック</a><a href="/health-library/">健康記事を読む</a></div>
          </div>
        </section>
      </div>
    </section>`;
}

const ROUTE_METADATA = {
  "/": {
    title: "Health Check Lab | 原因筋診断と健康記事探索",
    description: "Health Check Labは、原因筋診断と健康記事を通じて、体の不調の手がかりを探す健康情報メディアです。"
  },
  "/about": {
    title: "このサイトについて | Health Check Lab",
    description: "Health Check Labの目的、医療診断ではないこと、匿名データの取り扱いについて説明します。"
  },
  "/body-check": {
    title: "原因筋診断・体のセルフチェック | Health Check Lab",
    description: "気になる部位・場面・症状を順番に選び、関係する可能性のある筋肉を整理するセルフチェックです。"
  },
  "/community": {
    title: "身体のサイン・匿名集計 | Health Check Lab",
    description: "匿名で集計した部位や不調の傾向を確認し、体のサインを整理するための参考情報を掲載しています。"
  },
  "/faq": {
    title: "よくある質問 | Health Check Lab",
    description: "Health Check Labの使い方、セルフチェックの位置づけ、匿名データの扱いなど、よくある質問に回答します。"
  },
  "/health-check": {
    title: "健康情報の参考度チェック | Health Check Lab",
    description: "SNS投稿や動画の内容を入力し、健康情報を参考にしやすいか整理するためのチェック機能です。"
  }
};

function setHeadContent(selector, attribute, value) {
  const element = document.head.querySelector(selector);
  if (element) element.setAttribute(attribute, value);
}

function applyRouteMetadata(path) {
  const bodyCheck = path === "/body-check";
  let robots = document.head.querySelector('meta[data-route-noindex="body-check"]');
  if (bodyCheck) {
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      robots.setAttribute("data-route-noindex", "body-check");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex,follow");
    document.head.querySelector('link[rel="canonical"]')?.remove();
  } else if (robots) {
    robots.remove();
  }
  const metadata = ROUTE_METADATA[path];
  if (!metadata) return;
  const canonical = `${SITE_URL}${path === "/" ? "/" : path}`;
  document.title = metadata.title;
  setHeadContent('meta[name="description"]', "content", metadata.description);
  if (!bodyCheck) {
    let canonicalLink = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute("href", canonical);
  }
  setHeadContent('meta[property="og:title"]', "content", metadata.title);
  setHeadContent('meta[property="og:description"]', "content", metadata.description);
  setHeadContent('meta[property="og:url"]', "content", canonical);
}

const routes = {
  "/": renderHome,
  "/body-check": renderBodyCheck,
  "/health-check": renderSnsTrust,
  "/health-library": renderHealthLibrary,
  "/community": renderCommunity,
  "/about": renderAbout,
  "/faq": renderFaq
};

function route() {
  const path = location.pathname.replace(/\/$/, "") || "/";
  const healthLibrary = path === "/health-library" || path.startsWith("/health-library/");
  const bodyCheck = path === "/body-check";
  const infoPage = path === "/faq";
  document.body.classList.toggle("home-light", path === "/" || bodyCheck || infoPage);
  document.body.classList.toggle("info-page-body", infoPage);
  document.body.classList.toggle("body-check-light", bodyCheck);
  document.body.classList.toggle("health-library-light", healthLibrary);
  document.documentElement.classList.toggle("home-light", path === "/");
  document.documentElement.classList.toggle("body-check-light", bodyCheck);
  document.documentElement.classList.toggle("health-library-light", healthLibrary);
  if (!bodyCheck) {
    document.documentElement.classList.remove("body-check-route-pending");
    delete document.documentElement.dataset.bodyCheckReady;
  }
  if (path !== "/") document.documentElement.classList.remove("home-render-pending");
  applyRouteMetadata(path);
  if (path.startsWith("/health-library/")) {
    renderHealthLibraryArticle(path.split("/").pop());
  } else {
    (routes[path] || renderHome)();
  }
  window.HealthCheckSiteMenu?.sync();
  window.HealthCheckSiteMenu?.close();
  $("#app").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "auto" });
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (event.button !== undefined && event.button !== 0)) return;
  const link = event.target.closest("a[data-link]");
  if (!link) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin) return;
  // Articles have complete HTML. Do not leave the previous SPA screen visible while fetching article JSON.
  if (url.pathname.startsWith("/health-library/") || link.target || link.hasAttribute("download")) return;
  event.preventDefault();
  history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  route();
});

window.addEventListener("popstate", route);

document.addEventListener("DOMContentLoaded", () => {
  route();
});

