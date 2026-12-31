(function () {
  const localCaution = "このサイトは医療診断を行うものではありません。表示結果はセルフチェックの目安です。強い痛み、しびれ、麻痺、発熱などがある場合は医療機関へ相談してください。";
  const popularTerms = ["腰痛", "肩こり", "坐骨神経痛", "ストレートネック", "骨盤矯正", "筋膜リリース", "EMS", "姿勢改善", "猫背", "インナーマッスル"];
  const exampleTerms = ["腰痛", "肩こり", "梨状筋", "ストレッチ", "骨盤矯正", "猫背", "筋膜リリース", "鍼灸", "自律神経"];
  const searchCategories = [
    { name: "症状", icon: "痛み" },
    { name: "筋肉", icon: "筋肉" },
    { name: "ストレッチ", icon: "ケア" },
    { name: "姿勢", icon: "姿勢" },
    { name: "神経", icon: "神経" },
    { name: "鍼灸", icon: "鍼灸" },
    { name: "運動", icon: "運動" },
    { name: "真偽判定", icon: "判定" },
    { name: "セルフケア", icon: "習慣" }
  ];
  const bodyAreas = [
    { name: "首", description: "首の動きやこわばりを確認" },
    { name: "肩", description: "肩の重さや上げにくさを確認" },
    { name: "肘", description: "曲げ伸ばしや握る動作を確認" },
    { name: "手首", description: "手首や指を使う動作を確認" },
    { name: "背中", description: "背中の張りや姿勢の負担を確認" },
    { name: "腰", description: "前屈や立ち上がりの負担を確認" },
    { name: "股関節", description: "脚を開く動きや歩行を確認" },
    { name: "お尻", description: "座る時や歩く時の違和感を確認" },
    { name: "太もも", description: "階段やしゃがむ動きを確認" },
    { name: "膝", description: "階段や立ち上がりの負担を確認" },
    { name: "すね・ふくらはぎ", description: "歩行や立ち仕事での違いを確認" },
    { name: "足首", description: "歩く、しゃがむ動きの負担を確認" },
    { name: "足裏", description: "かかとや土踏まずの違いを確認" }
  ];
  const snsExamples = ["筋膜の癒着", "骨盤の歪み", "姿勢改善", "デトックス", "白湯", "EMS", "老廃物", "猫背", "ストレートネック"];
  const synonymGroups = [["肩こり", "肩のこり", "肩凝り"], ["腰痛", "腰が痛い", "腰の痛み"], ["鍼", "鍼灸", "はり", "針"], ["筋膜リリース", "フォームローラー"], ["坐骨神経痛", "坐骨", "お尻のしびれ"], ["ストレートネック", "スマホ首"], ["骨盤矯正", "骨盤の歪み", "骨盤のゆがみ"], ["猫背", "巻き肩"], ["自律神経", "交感神経", "副交感神経"]];
  const ambientTerms = [
    ["首の緊張", "首の緊張", "t1"],
    ["腰の重さ", "腰痛", "t2"],
    ["神経の圧迫", "神経", "t3"],
    ["動かすと痛む", "動作 痛み", "t4"],
    ["筋肉のこわばり", "筋肉 こわばり", "t5"],
    ["血流", "血流", "t6"],
    ["ストレス", "ストレス", "t7"],
    ["股関節", "股関節", "t9"],
    ["膝", "膝痛", "t10"],
    ["ふくらはぎ", "ふくらはぎ", "t11"],
    ["慢性痛", "慢性痛", "t12"],
    ["肩こり", "肩こり", "t13"],
    ["自律神経", "自律神経", "t14"],
    ["鍼灸", "鍼灸", "t15"],
    ["セルフチェック", "セルフチェック", "t16"]
  ];
  // Percentages on the two matching 884 x 1326 ink illustration frames.
  // Derive a leader and both tap targets from a single landmark per area.
  function placement(side, labelY, x, y) {
    const mirror = Number((100 - x).toFixed(1));
    const markers = x === 50 ? [[x, y]] : [[x, y], [mirror, y]];
    const line = side === "left" ? [14, labelY, x, y] : [86, labelY, mirror, y];
    return { side, labelY, markers, line };
  }
  const homeSelectorParts = [
    { partId: "neck", label: "首", views: { front: placement("right", 13, 50, 15.5), back: placement("right", 13, 50, 14.5) } },
    { partId: "shoulder", label: "肩", views: { front: placement("left", 17, 33.5, 21), back: placement("left", 17, 33.5, 21) } },
    { partId: "elbow", label: "肘", views: { front: placement("right", 29.2, 29.5, 33.3) } },
    { partId: "wrist", label: "手首", views: { front: placement("left", 40, 23.7, 45.8) } },
    { partId: "back", label: "背中", views: { back: placement("right", 28.8, 50, 27.3) } },
    { partId: "lowback", label: "腰", views: { back: placement("left", 38, 50, 37) } },
    { partId: "hip", label: "股関節", views: { front: placement("right", 41.8, 40.8, 44.4) } },
    { partId: "buttock", label: "お尻", views: { back: placement("right", 42, 42.4, 47.1) } },
    { partId: "thigh", label: "太もも", views: { front: placement("left", 61, 40.6, 58.5) } },
    { partId: "knee", label: "膝", views: { front: placement("right", 66.4, 39.4, 66.2) } },
    { partId: "lowerleg", label: "すね・ふくらはぎ", views: { front: placement("left", 76, 37.9, 74.7), back: placement("left", 76, 38.7, 74.6) } },
    { partId: "ankle", label: "足首", views: { front: placement("right", 87, 36.6, 87) } },
    { partId: "sole", label: "足裏", views: { back: placement("right", 92, 37.4, 92.2) } }
  ];
  const homeDetailedParts = [
    ["neck", "首"],
    ["shoulder", "肩"],
    ["elbow", "肘"],
    ["wrist", "手首"],
    ["back", "背中"],
    ["lowback", "腰"],
    ["hip", "股関節"],
    ["buttock", "お尻"],
    ["thigh", "太もも"],
    ["knee", "膝"],
    ["lowerleg", "すね・ふくらはぎ"],
    ["ankle", "足首"],
    ["sole", "足裏"]
  ];
  const homeArticleGroups = [
    { id: "lower-back", title: "腰の悩み", terms: ["腰痛", "腸腰筋", "腰"] },
    { id: "neck-shoulder", title: "首・肩の悩み", terms: ["肩こり", "首こり", "首肩", "肩", "首"] }
  ];

  function escapeHtml(value) {
    return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function homeDiagnosisHref(partId) {
    return `/body-check/?part=${encodeURIComponent(partId)}&from=home-body-selector`;
  }

  function homeSelectorImage(view, initialView) {
    const alt = view === "front" ? "体の正面図。緑の点や部位名から選べます" : "体の背面図。背中や腰はこちらから選べます";
    const source = "/lab/map-" + view + ".webp";
    return `<img class="home-body-selector-image" data-home-body-image="${view}" alt="${alt}" width="884" height="1326" src="${source}" decoding="async" loading="eager" fetchpriority="${view === initialView ? "high" : "auto"}" />`;
  }

  function homeSelectorHotspots(view) {
    return homeSelectorParts.filter(part => part.views[view]).map(part => {
      const position = part.views[view], left = position.side === "left";
      const [inner, labelY, end, y] = position.line;
      const points = left ? position.markers : position.markers.slice().reverse();
      const href = homeDiagnosisHref(part.partId);
      const markers = points.map(([x]) => `<a class="home-body-selector-marker-hit" href="${href}" style="--home-marker-x:${x}%;--home-marker-y:${y}%;" tabindex="-1" aria-hidden="true"><span class="home-body-selector-marker"></span></a>`).join("");
      const labelText = part.partId === "lowerleg"
        ? '<span class="home-body-selector-label-text"><span>すね・</span><span>ふくらはぎ</span></span>'
        : `<span class="home-body-selector-label-text">${escapeHtml(part.label)}</span>`;
      return `<div class="home-body-selector-part home-body-selector-part-${position.side}" data-home-selector-part="${part.partId}">
        <a class="home-body-selector-label" href="${href}" data-home-part-choice="${part.partId}" style="--home-label-y:${labelY}%;" aria-label="${escapeHtml(part.label)}のセルフチェックを始める">${labelText}</a>
        <svg class="home-body-selector-guide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M ${left?-1:101} ${labelY} H ${inner} L ${end} ${y}" vector-effect="non-scaling-stroke"/></svg>${markers}</div>`;
    }).join("");
  }

  function renderHomeBodySelector() {
    const initialView = "front";
    const viewPanel = view => `<div class="home-body-selector-view" data-home-body-view-panel="${view}"${view === initialView ? "" : " hidden"}><div class="home-body-selector-figure">${homeSelectorImage(view, initialView)}${homeSelectorHotspots(view)}</div></div>`;
    function areaIcon(id) {
      // Local orientation marks for the part picker. Text is the control name.
      const zone = {
        neck:[0,21,22],shoulder:[0,34,30],
        elbow:[1,15,22],wrist:[1,32,31],
        back:[2,20,14],lowback:[2,20,28],
        hip:[3,31,18],buttock:[3,27,22],thigh:[3,12,31],
        knee:[4,25,13],lowerleg:[4,19,23],ankle:[5,15,25],sole:[5,26,32]
      }[id];
      if(!zone)return "";
      const [type,x,y]=zone;
      const path=[
        "M3 36v-3q1-4 10-7 4-1 4-8M24 18q0 7 4 8 9 2 10 7v3M16 18q-3-3-3-9a7 7 0 0 1 14 0q0 8-5 11-3 2-6-2M10 30l8 2m12-2-8 2",
        "M12 3 9 17q-3 9 3 11l16 6 6 4M23 4l-3 13q-1 2 2 3l12 8 5 1M13 25q3 0 5-4M28 33l4-5",
        "M15 3q0 3-7 5-5 1-5 12M25 3q0 3 7 5 5 1 5 12M8 14q0 6 3 12 1 3-2 11M32 14q0 6-3 12-1 3 2 11M20 9v21M13 30l7 4 7-4M12 12l4 6m12-6-4 6",
        "M10 3q1 4-2 10-4 9 1 23M30 3q-1 4 2 10 4 9-1 23M18 37l2-14 2 14M8 9q6 0 12 4 6-4 12-4"+(id==="buttock"?"M20 17v6Q15 28 8 24M20 23q5 5 12 1":"M9 15q6 4 11 8 5-4 11-8"),
        "M10 3l5 10q1 3-1 7-1 4 1 9l2 8M23 3l5 7q3 5 0 9l-4 17M23 10q-1 5 2 8M16 15l3 1",
        "M12 3q1 13-3 23-3 8 4 8l19 1q7 0 4-5l-11-6q-6-4-4-20M14 21q-2 5 3 6M10 31q4-2 6-1"
      ][type];
      return `<svg class="area-drawing" viewBox="0 0 40 40" width="40" height="40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true"><path d="${path}"/><circle fill="#42caa0" stroke="none" opacity=".30" cx="${x}" cy="${y}" r="7"/><circle fill="#008271" stroke="#fff" stroke-width="1" cx="${x}" cy="${y}" r="4"/></svg>`;
    }


    const regions = [["首・上肢",0,4],["体幹・股関節",4,8],["脚・足",8,13]].map(([group,start,end]) =>
      `<div><strong>${group}</strong><div>${homeDetailedParts.slice(start,end).map(([key,title])=>`<a href="${homeDiagnosisHref(key)}" data-region="${key}">${areaIcon(key)}<span>${title}</span></a>`).join("")}</div></div>`).join("");
    return `<section class="home-body-selector" id="body-selector" data-home-body-selector data-initial-view="${initialView}" aria-labelledby="home-body-selector-title">
      <div class="home-body-selector-toolbar">
        <strong id="home-body-selector-title">人体図から選ぶ</strong>
        <div class="home-body-selector-switch" role="group" aria-label="人体図の向きと表示方法">
          <button type="button" data-home-body-view-button="front" aria-pressed="true">正面</button><button type="button" data-home-body-view-button="back" aria-pressed="false">背面</button>
          <button type="button" data-home-body-view-button="list" aria-pressed="false"><svg width="17" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 4h1m4 0h11M2 10h1m4 0h11M2 16h1m4 0h11"/></svg>部位一覧</button>
        </div>
      </div>
      <div class="home-body-selector-canvas">
        <div class="lab-orbit" aria-hidden="true"><i></i></div>
        <div data-home-body-view-panel="list" class="lab-region-list" hidden>${regions}</div>
        ${viewPanel("front")}${viewPanel("back")}
      </div>
      <div class="lab-map-tools">
        <p class="lab-map-help"><span aria-hidden="true"></span>部位をタップしてチェック開始</p>
        <button type="button" data-enlarge-map aria-haspopup="dialog" hidden><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><path d="M10 7v6M7 10h6m2.5 5.5 6 6"/></svg>人体図を拡大</button>
      </div>
      <span role="status" class="lab-map-status"></span>
    </section>`;
  }

  function showHomeBodyView(selector, view) {
    const target = selector.querySelector('[data-home-body-view-panel="' + view + '"]');
    if (!target) return;
    const image = target.querySelector("[data-home-body-image]");
    const status = selector.querySelector(".lab-map-status");
    selector.dataset.requestedView = view;
    selector.querySelectorAll("[data-home-body-view-button]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.homeBodyViewButton === view));
    });
    // On a cold connection keep the previous view intact until the requested one is ready.
    if (image && !image.complete) {
      status.textContent = (view === "back" ? "背面" : "正面") + "を読み込み中…";
      return;
    }
    if (image && !image.naturalWidth) {
      showHomeBodyView(selector, "list");
      status.textContent = "画像を表示できません。部位一覧から選べます。";
      return;
    }
    status.textContent = "";
    selector.dataset.view = view;
    selector.querySelectorAll("[data-home-body-view-panel]").forEach(panel => {
      panel.hidden = panel !== target;
    });
  }

  function enableMapDetail(selector) {
    const open = selector.querySelector("[data-enlarge-map]");
    const dialog = document.createElement("dialog");
    if (typeof dialog.showModal !== "function") return;
    open.hidden = false;
    dialog.className = "lab-map-detail";
    dialog.setAttribute("aria-label", "人体図を拡大");
    dialog.innerHTML = `<header>
      <button type="button" data-side="front">正面</button>
      <button type="button" data-side="back">背面</button>
      <button type="button" data-zoom aria-pressed="false">2倍</button>
      <button type="button" data-close autofocus>閉じる</button>
    </header><div class="lab-map-viewport" role="region" aria-label="人体図の表示範囲"><img width="884" height="1326" alt=""></div>`;
    const viewport = dialog.querySelector(".lab-map-viewport");
    const large = viewport.querySelector("img");
    const zoom = dialog.querySelector("[data-zoom]");
    function select(side) {
      const source = selector.querySelector('[data-home-body-image="' + side + '"]');
      if (selector.dataset.view !== side) showHomeBodyView(selector, side);
      large.src = source.src;
      large.alt = side === "back" ? "体のイラスト（背面）" : "体のイラスト（正面）";
      dialog.querySelectorAll("[data-side]").forEach(b => {
        b.setAttribute("aria-pressed", String(b.dataset.side === side));
      });
    }
    function size(twice, x = 0.5, y = 0.5) {
      zoom.setAttribute("aria-pressed", String(twice));
      viewport.classList.toggle("is-large", twice);
      viewport.tabIndex = twice ? 0 : -1;
      viewport.scrollLeft = twice ? viewport.scrollWidth * x - viewport.clientWidth / 2 : 0;
      viewport.scrollTop = twice ? viewport.scrollHeight * y - viewport.clientHeight / 2 : 0;
    }
    open.onclick = () => {
      const side = selector.dataset.view;
      if (side !== "front" && side !== "back") return;
      selector.append(dialog);
      dialog.querySelectorAll("[data-side]").forEach(b => {
        const img = selector.querySelector('[data-home-body-image="' + b.dataset.side + '"]');
        b.disabled = img.complete && !img.naturalWidth;
      });
      select(side);
      dialog.showModal();
      size(false);
    };
    dialog.querySelectorAll("[data-side]").forEach(b => {
      b.onclick = () => select(b.dataset.side);
    });
    zoom.onclick = () => size(!viewport.classList.contains("is-large"));
    large.onclick = event => {
      const box = large.getBoundingClientRect();
      size(!viewport.classList.contains("is-large"), (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
    };
    large.onerror = () => dialog.close();
    dialog.onclick = event => {
      if (event.target === dialog || event.target.hasAttribute("data-close")) dialog.close();
    };
    dialog.onclose = () => dialog.remove();
  }

  function setupHomeBodySelector() {
    const selector = document.querySelector("[data-home-body-selector]");
    if (!selector) return;
    enableMapDetail(selector);
    document.querySelector("[data-lab-list]")?.addEventListener("click", () => {
      showHomeBodyView(selector,"list");
      selector.querySelector('[data-home-body-view-button="list"]').focus({preventScroll:true});
      selector.scrollIntoView({block:"nearest"});
    });
    selector.querySelectorAll(".home-body-selector-image").forEach(image => {
      const refresh = () => {
        if (selector.dataset.requestedView === image.dataset.homeBodyImage) {
          showHomeBodyView(selector, image.dataset.homeBodyImage);
        }
      };
      image.addEventListener("load", refresh);
      image.addEventListener("error", refresh);
      // Pre-decode even the hidden back panel. The load/error handlers also cover Safari.
      if (typeof image.decode === "function") image.decode().catch(() => {});
    });
    showHomeBodyView(selector, selector.dataset.initialView || "front");
    selector.querySelectorAll("[data-home-body-view-button]").forEach((button) => {
      button.addEventListener("click", () => showHomeBodyView(selector, button.dataset.homeBodyViewButton));
    });
  }

  function homeArticleText(article) {
    return [
      article?.title,
      article?.excerpt,
      article?.summary,
      ...(article?.categories || []).map((item) => item?.title),
      ...(article?.tags || []).map((item) => item?.title)
    ].filter(Boolean).join(" ");
  }

  function selectHomeArticles(articles, terms, limit = 3) {
    const ranked = (articles || []).map((article) => {
      const title = String(article?.title || "");
      const categories = (article?.categories || []).map((item) => item?.title || "").join(" ");
      const text = homeArticleText(article);
      const hasDirectMatch = terms.some((term) => title.includes(term) || categories.includes(term));
      const score = terms.reduce((total, term) => total + (title.includes(term) ? 6 : 0) + (categories.includes(term) ? 3 : 0) + (text.includes(term) ? 1 : 0), 0);
      return { article, hasDirectMatch, score };
    }).filter((item) => item.hasDirectMatch && item.score > 0 && item.article?.slug && item.article?.seo?.noIndex !== true)
      .sort((left, right) => right.score - left.score || String(right.article.publishedAt || "").localeCompare(String(left.article.publishedAt || "")));
    const seen = new Set();
    return ranked.filter(({ article }) => {
      const key = String(article.title || article.slug).trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, limit).map((item) => item.article);
  }

  function homeArticleDateValue(article) {
    return article?.publishedAt || article?.datePublished || article?.updatedAt || "";
  }

  function homeArticleTimestamp(article) {
    const timestamp = new Date(homeArticleDateValue(article)).getTime();
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  function formatHomeArticleDate(article) {
    const value = homeArticleDateValue(article);
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "numeric", day: "numeric" }).format(date);
  }

  function publishedHomeArticles(articles) {
    const seen = new Set();
    return (articles || []).filter((article) => {
      if (!article?.slug || article?.seo?.noIndex === true) return false;
      const key = String(article.slug).trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function selectLatestHomeArticle(articles, terms) {
    return publishedHomeArticles(articles).map((article) => {
      const title = String(article?.title || "");
      const categories = (article?.categories || []).map((item) => item?.title || "").join(" ");
      const text = homeArticleText(article);
      const hasDirectMatch = terms.some((term) => title.includes(term) || categories.includes(term));
      const score = terms.reduce((total, term) => total + (title.includes(term) ? 6 : 0) + (categories.includes(term) ? 3 : 0) + (text.includes(term) ? 1 : 0), 0);
      return { article, hasDirectMatch, score };
    }).filter((item) => item.hasDirectMatch && item.score > 0)
      .sort((left, right) => homeArticleTimestamp(right.article) - homeArticleTimestamp(left.article) || right.score - left.score)[0]?.article || null;
  }

  function homeArticleCategories(articles) {
    const counts = new Map();
    publishedHomeArticles(articles).forEach((article) => {
      (article.categories || []).forEach((category) => {
        const title = String(category?.title || "").trim();
        if (title) counts.set(title, (counts.get(title) || 0) + 1);
      });
    });
    return Array.from(counts, ([title, count]) => ({ title, count }))
      .sort((left, right) => right.count - left.count || left.title.localeCompare(right.title, "ja"));
  }

  function selectHomeCategoryArticles(articles, category = "all", limit = 4) {
    const selected = publishedHomeArticles(articles).filter((article) => category === "all"
      || (article.categories || []).some((item) => String(item?.title || "").trim() === category));
    const seenTitles = new Set();
    return selected.sort((left, right) => homeArticleTimestamp(right) - homeArticleTimestamp(left))
      .filter((article) => {
        const key = String(article.title || article.slug).trim();
        if (seenTitles.has(key)) return false;
        seenTitles.add(key);
        return true;
      }).slice(0, limit);
  }

  function homeArticleMeta(article) {
    const category = article.categories?.[0]?.title || "健康情報";
    const date = formatHomeArticleDate(article);
    const dateValue = homeArticleDateValue(article);
    return `<span>${escapeHtml(category)}</span>${date ? `<time datetime="${escapeHtml(dateValue)}">${escapeHtml(date)}</time>` : ""}`;
  }

  function homeArticleCard(article) {
    const summary = article.summary || article.excerpt || "記事の要点を確認できます。";
    return `<a class="home-article-card" href="/health-library/${encodeURIComponent(article.slug)}/"><span class="home-article-card-meta">${homeArticleMeta(article)}</span><strong>${escapeHtml(article.title)}</strong><p>${escapeHtml(summary)}</p><b>記事を読む <span aria-hidden="true">→</span></b></a>`;
  }

  function homeCategoryArticle(article) {
    const summary = article.summary || article.excerpt || "記事の要点を確認できます。";
    return `<a class="home-category-article" href="/health-library/${encodeURIComponent(article.slug)}/"><span class="home-category-article-copy"><span class="home-article-card-meta">${homeArticleMeta(article)}</span><strong>${escapeHtml(article.title)}</strong><p>${escapeHtml(summary)}</p></span><span class="home-category-article-arrow" aria-hidden="true">→</span></a>`;
  }

  function mergeHomeArticlePreviews(articles, previews = {}) {
    return (articles || []).map((article) => {
      const preview = previews[article?.slug];
      if (!preview) return article;
      return {
        ...article,
        title: preview.title || article.title,
        summary: preview.description || article.summary,
        localPreview: preview
      };
    });
  }

  function renderHomeFeaturedArticles(articles) {
    return homeArticleGroups.map((group) => {
      const article = selectLatestHomeArticle(articles, group.terms);
      return `<section class="home-featured-group" aria-labelledby="home-article-${group.id}"><div class="home-featured-group-heading"><h3 id="home-article-${group.id}">${escapeHtml(group.title)}</h3><span>最新</span></div>${article ? homeArticleCard(article) : `<p class="home-article-empty">該当する公開記事は健康情報ライブラリで確認できます。</p>`}</section>`;
    }).join("");
  }

  function renderHomeCategoryButtons(categories, activeCategory) {
    const buttons = [{ title: "すべて", value: "all" }, ...categories.map((category) => ({ title: category.title, value: category.title }))];
    return buttons.map((category) => `<button type="button" class="home-category-button" data-home-article-category="${escapeHtml(category.value)}" aria-pressed="${category.value === activeCategory}">${escapeHtml(category.title)}</button>`).join("");
  }

  function renderHomeCategoryResults(articles, activeCategory = "all") {
    const selectedArticles = selectHomeCategoryArticles(articles, activeCategory);
    const categoryLabel = activeCategory === "all" ? "すべて" : activeCategory;
    const total = activeCategory === "all"
      ? publishedHomeArticles(articles).length
      : publishedHomeArticles(articles).filter((article) => (article.categories || []).some((item) => item?.title === activeCategory)).length;
    return `<div class="home-category-result-heading"><h4>${escapeHtml(categoryLabel)}の記事</h4><span>${total}件中${selectedArticles.length}件を表示</span></div><div class="home-category-results">${selectedArticles.length ? selectedArticles.map(homeCategoryArticle).join("") : `<p class="home-article-empty">このカテゴリーの記事はまだありません。</p>`}</div>`;
  }

  function renderHomeArticleExperience(articles, activeCategory = "all") {
    const categories = homeArticleCategories(articles);
    const validCategory = activeCategory === "all" || categories.some((category) => category.title === activeCategory)
      ? activeCategory
      : "all";
    return `<div class="home-featured-articles">${renderHomeFeaturedArticles(articles)}</div><section class="home-category-browser" aria-labelledby="home-category-title"><div class="home-category-heading"><div><h3 id="home-category-title">カテゴリーから選ぶ</h3><p>気になるテーマを選ぶと、新しい記事を確認できます。</p></div></div><div class="home-category-controls" aria-label="記事カテゴリー">${renderHomeCategoryButtons(categories, validCategory)}</div><div class="home-category-result" data-home-category-result aria-live="polite">${renderHomeCategoryResults(articles, validCategory)}</div></section>`;
  }

  function setupHomeArticleCategories(root, articles) {
    root.addEventListener("click", (event) => {
      const button = event.target.closest("[data-home-article-category]");
      if (!button || !root.contains(button)) return;
      const category = button.dataset.homeArticleCategory || "all";
      root.querySelectorAll("[data-home-article-category]").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      const result = root.querySelector("[data-home-category-result]");
      if (result) result.innerHTML = renderHomeCategoryResults(articles, category);
    });
  }

  async function loadHomeArticles() {
    const root = document.querySelector("#homeArticleGroups");
    if (!root) return;
    try {
      const response = await fetch("/data/sanity-articles/index.json", { credentials: "same-origin" });
      if (!response.ok) throw new Error("health library index unavailable");
      const payload = await response.json();
      let articles = Array.isArray(payload) ? payload : (payload.articles || []);
      if (["localhost", "127.0.0.1", "::1"].includes(location.hostname)) {
        try {
          const previewResponse = await fetch("/data/health-library-preview.json", { credentials: "same-origin" });
          if (previewResponse.ok) {
            const previewPayload = await previewResponse.json();
            articles = mergeHomeArticlePreviews(articles, previewPayload?.articles || {});
          }
        } catch (_) {}
      }
      root.innerHTML = renderHomeArticleExperience(articles);
      setupHomeArticleCategories(root, articles);
    } catch (_) {
      root.innerHTML = `<p class="home-article-empty">記事を読み込めませんでした。<a href="/health-library/" data-link>健康情報ライブラリを見る</a></p>`;
    }
  }

  function homeMarkup() {
    return `<div class="home-light-shell">
      <section class="home-selector-section"><div class="home-selector-inner">
        <div class="home-selector-intro">
          <div class="home-selector-intro-copy">
            <p class="home-selector-kicker"><svg aria-hidden="true" viewBox="0 0 42 20" width="38" height="20"><path d="M1 11h10l4-8 7 15 5-10 3 3h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg> <span>BODY CHECK</span><span class="lab-sr">Health Check Labの身体セルフチェック</span></p>
            <h1>動きから、<br class="lab-desk"><span class="home-selector-emphasis">気になる筋肉</span>を<br class="home-selector-title-break" />セルフチェック</h1>
            <p class="home-selector-lead">人体図で部位を選び、動きに答えると、<br>関係する筋肉の候補がわかります。</p>
          </div>
          <ol class="home-selector-journey" aria-label="セルフチェックの流れ">
            <li><span aria-hidden="true">1</span><div><strong>場所を選ぶ</strong><small>人体図をタップ</small></div></li>
            <li><span aria-hidden="true">2</span><div><strong>動きに答える</strong><small>気になる場面を整理</small></div></li>
            <li><span aria-hidden="true">3</span><div><strong>筋肉を確認</strong><small>人体で分かりやすく表示</small></div></li>
          </ol>
          <div class="lab-quick"><h2>部位名から選ぶ</h2><div>${["neck","shoulder","lowback","knee"].map(key=>`<a href="${homeDiagnosisHref(key)}"><span class="lab-part-icon icon-${key}" aria-hidden="true"></span>${homeDetailedParts.find(p=>p[0]===key)[1]}<i></i></a>`).join("")}</div>
            <button type="button" data-lab-list>全13部位を見る <span aria-hidden="true">→</span></button>
          </div>
        </div>
        ${renderHomeBodySelector()}
      </div></section>
      <section class="lab-shelf" id="muscle-atlas" aria-labelledby="lab-shelf-title"><div class="lab-head">
        <div><p class="lab-kicker">MUSCLE ATLAS</p><h2 id="lab-shelf-title">筋肉図鑑</h2></div>
        <button type="button" data-open-atlas="">全45項目を見る <span aria-hidden="true">→</span></button>
      </div><div class="lab-samples">
        ${[["01","首","胸鎖乳突筋"],["09","肩","三角筋"],["19","背中","広背筋"],["25","股関節","腸腰筋"],["32","太もも","大腿四頭筋"],["34","ふくらはぎ","腓腹筋・ヒラメ筋"]].map(([id,part,name])=>`
        <button type="button" data-open-atlas="${id}"><img src="/anatomy-45/im${id}.webp" alt="" loading="lazy" width="750" height="840"><span>${part}</span><strong>${name}</strong></button>`).join("")}
      </div></section>
      <section class="home-articles-section" aria-labelledby="home-articles-title"><div class="home-articles-inner">
        <div class="home-articles-heading lab-head"><div><p class="lab-kicker">JOURNAL</p><h2 id="home-articles-title">身体の悩みについて読む</h2><p class="lab-sr">腰と首・肩の最新記事を1本ずつ紹介しています。</p></div><a href="/health-library/">記事を探す <span aria-hidden="true">→</span></a></div>
        <div id="homeArticleGroups"><p class="home-article-empty" role="status">公開記事を読み込んでいます。</p></div>
      </div></section>
    </div>`;
  }

  function normalizeKana(value) {
    return String(value || "").replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));
  }

  function normalizeHealthSearch(value) {
    let text = normalizeKana(value).toLowerCase().replace(/\s+/g, "");
    synonymGroups.forEach((group) => {
      const normalized = group.map((item) => normalizeKana(item).toLowerCase().replace(/\s+/g, ""));
      const canonical = normalized[0];
      normalized.forEach((item) => {
        text = text.replaceAll(item, canonical);
      });
    });
    return text;
  }

  function healthSearchText(item) {
    return [item.title, item.slug, item.category, item.verdict, item.conclusion, item.summary, item.snsClaim, item.whyItSpread, item.currentEvidence, item.commonMisunderstandings, item.practicalView, item.acupuncturistView, item.status, ...(item.tags || []), ...(item.specialtyTags || []), ...(item.relatedMuscles || []), ...(item.relatedSymptoms || [])].filter(Boolean).join(" ");
  }

  function verdictText(article) {
    return article.verdict || "一部正しい";
  }

  function articleSummary(article) {
    return article.summary || article.conclusion || "記事の要点を確認できます。";
  }

  function updatedDate(article) {
    const value = article.dateModified || article.updatedAt || article.publishedAt || article.datePublished;
    if (!value) return "更新日未設定";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "long", day: "numeric" });
  }

  function articleCard(article, compact = false) {
    const label = (article.category || "H").slice(0, 2);
    return `<a class="market-article-card ${compact ? "compact" : ""}" href="/health-library/${encodeURIComponent(article.slug)}"><div class="article-thumb" aria-hidden="true"><span>${escapeHtml(label)}</span></div><div class="market-article-body"><div class="article-card-meta"><span class="library-category">${escapeHtml(article.category || "健康情報")}</span><span class="judgement-label">${escapeHtml(verdictText(article))}</span></div><h3>${escapeHtml(article.title)}</h3><p>${escapeHtml(articleSummary(article))}</p><div class="article-card-foot"><span>${escapeHtml(updatedDate(article))}</span><strong>詳細を見る</strong></div></div></a>`;
  }

  function topicCard(topic) {
    return `<article class="market-article-card compact"><div class="article-thumb theme" aria-hidden="true"><span>判定</span></div><div class="market-article-body"><div class="article-card-meta"><span class="library-category">${escapeHtml(topic.category || "真偽判定")}</span><span class="judgement-label muted-label">テーマ</span></div><h3>${escapeHtml(topic.title)}</h3><p>このテーマは記事化候補です。関連する公開記事を優先して表示します。</p><div class="article-card-foot"><span>${escapeHtml(topic.status || "unused")}</span><a href="/health-library/?search=${encodeURIComponent(topic.title)}">関連を探す</a></div></div></article>`;
  }

  function emptyArticleState() {
    return `<article class="market-empty-card"><h3>記事を準備しています</h3><p>健康情報ライブラリの記事は順次追加されます。</p><div><a href="/health-library/" data-link>記事を探索する</a><a href="/#body-selector" data-link>人体図から選ぶ</a></div></article>`;
  }

  function searchItems(query, articles, topics, limit = 12) {
    const normalized = normalizeHealthSearch(query);
    if (!normalized) return [];
    const scoredArticles = articles.map((article) => {
      const text = normalizeHealthSearch(healthSearchText(article));
      let score = 0;
      if (normalizeHealthSearch(article.title).includes(normalized)) score += 8;
      if (normalizeHealthSearch(article.category).includes(normalized)) score += 4;
      if (text.includes(normalized)) score += 2;
      return { type: "article", item: article, score };
    }).filter((entry) => entry.score > 0);
    const scoredTopics = topics.map((topic) => {
      const text = normalizeHealthSearch(`${topic.title} ${topic.category} ${topic.slug}`);
      let score = 0;
      if (normalizeHealthSearch(topic.title).includes(normalized)) score += 5;
      if (text.includes(normalized)) score += 1;
      return { type: "topic", item: topic, score };
    }).filter((entry) => entry.score > 0);
    return scoredArticles.concat(scoredTopics).sort((a, b) => b.score - a.score).slice(0, limit);
  }

  function termChip(term, className = "search-chip") {
    return `<a class="${className}" href="/health-library/?search=${encodeURIComponent(term)}">${escapeHtml(term)}</a>`;
  }

  function submitSearch(form) {
    const input = form.querySelector("input[type='search'], input[name='search']");
    const query = input?.value.trim();
    if (!query) return;
    history.pushState({}, "", `/health-library/?search=${encodeURIComponent(query)}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }

  function bindSearchForms(root = document) {
    root.querySelectorAll("[data-market-search]").forEach((form) => {
      if (form.dataset.bound === "true") return;
      form.dataset.bound = "true";
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        submitSearch(form);
      });
    });
  }

  async function renderArticleRails() {
    const popularRoot = document.querySelector("#popularArticles");
    const recentRoot = document.querySelector("#recentArticles");
    if (!popularRoot || !recentRoot || !window.loadHealthLibraryData) return;
    try {
      const { articles } = await window.loadHealthLibraryData();
      const published = articles.filter((article) => article.status !== "draft");
      const popular = published.slice(0, 6);
      const recent = [...published].sort((a, b) => String(updatedDate(b)).localeCompare(String(updatedDate(a)))).slice(0, 6);
      popularRoot.innerHTML = popular.length ? popular.map((article) => articleCard(article)).join("") : emptyArticleState();
      recentRoot.innerHTML = recent.length ? recent.map((article) => articleCard(article, true)).join("") : emptyArticleState();
    } catch {
      popularRoot.innerHTML = `<p class="empty-state">記事データを読み込めませんでした。</p>`;
      recentRoot.innerHTML = `<p class="empty-state">記事データを読み込めませんでした。</p>`;
    }
  }

  function bodyAreaCard(area) {
    return `<article class="body-area-card"><h3>${escapeHtml(area.name)}</h3><p>${escapeHtml(area.description)}</p><div><a href="/#body-selector" data-link>人体図から選ぶ</a><a href="/health-library/?search=${encodeURIComponent(area.name)}">関連記事</a></div></article>`;
  }

  function renderAmbientTerms() {
    return ambientTerms.map(([label, query, className]) => `<a class="floating-term ${className}" href="/health-library/?search=${encodeURIComponent(query)}">${escapeHtml(label)}</a>`).join("");
  }

  function bindExperienceStart() {
    document.querySelectorAll("[data-start-diagnosis]").forEach((link) => {
      if (link.dataset.bound === "true") return;
      link.dataset.bound = "true";
      link.addEventListener("click", (event) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        event.preventDefault();
        const targetUrl = new URL(link.href, location.href);
        document.body.classList.add("experience-entering");
        window.setTimeout(() => {
          document.body.classList.remove("experience-entering");
          history.pushState({}, "", `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`);
          window.dispatchEvent(new PopStateEvent("popstate"));
        }, 950);
      });
    });
  }

  function renderEcHome(options = {}) {
    document.body.classList.add("home-light");
    document.querySelector("#app").innerHTML = homeMarkup();
    setupHomeBodySelector();
    bindSearchForms();
    document.documentElement.classList.remove("home-render-pending");
    loadHomeArticles();
  }

  function snsSearchPanel() {
    return `<section class="panel sns-search-first"><h2>SNSで見た健康情報を調べる</h2><p>URL貼り付けの前に、動画で聞いた言葉や投稿内のキーワードから記事データベースを検索します。</p><form class="market-search slim" id="snsKeywordSearch"><input name="search" type="search" placeholder="例：筋膜の癒着、骨盤の歪み、白湯、EMS" /><button type="submit">検索</button></form><div class="example-row">${snsExamples.map((term) => `<button class="example-chip" type="button" data-sns-term="${escapeHtml(term)}">${escapeHtml(term)}</button>`).join("")}</div></section><section class="library-list" id="snsSearchResults"></section>`;
  }

  function renderSearchResults(container, query, articles, topics) {
    const results = searchItems(query, articles, topics, 14);
    if (!query) {
      container.innerHTML = `<p class="empty-state">キーワードを入力すると、記事・真偽判定テーマ・関連情報を表示します。</p>`;
      return;
    }
    if (!results.length) {
      container.innerHTML = `<p class="empty-state">該当する情報はまだありません。別の言葉でも検索してみてください。</p>`;
      return;
    }
    container.innerHTML = `<div class="section-header"><h2>「${escapeHtml(query)}」の検索結果</h2><p>記事一覧、真偽判定テーマ、関連情報を表示しています。</p></div><div class="market-article-grid">${results.map((result) => (result.type === "article" ? articleCard(result.item, true) : topicCard(result.item))).join("")}</div>`;
  }

  async function bindSnsSearchPage() {
    const form = document.querySelector("#snsKeywordSearch");
    const input = form?.querySelector("input");
    const results = document.querySelector("#snsSearchResults");
    if (!form || !input || !results || !window.loadHealthLibraryData) return;
    const initial = new URLSearchParams(location.search).get("search") || "";
    input.value = initial;
    let data = { articles: [], topics: [] };
    try {
      data = await window.loadHealthLibraryData();
    } catch {
      results.innerHTML = `<p class="empty-state">記事データを読み込めませんでした。</p>`;
      return;
    }
    const runSearch = () => renderSearchResults(results, input.value.trim(), data.articles, data.topics);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      runSearch();
    });
    document.querySelectorAll("[data-sns-term]").forEach((button) => {
      button.addEventListener("click", () => {
        input.value = button.dataset.snsTerm;
        runSearch();
      });
    });
    runSearch();
  }

  function applyLibraryQuery() {
    const query = new URLSearchParams(location.search).get("search");
    const input = document.querySelector("#librarySearch");
    if (!query || !input) return;
    input.value = query;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function enhanceCurrentPage() {
    window.setTimeout(() => {
      const path = location.pathname.replace(/\/$/, "") || "/";
      document.body.classList.toggle("home-light", path === "/");
      if (path === "/") {
        if (!document.querySelector(".home-light-shell")) renderEcHome();
        return;
      }
      if (path === "/health-check" && !document.querySelector(".sns-search-first")) {
        const hero = document.querySelector(".page-hero");
        if (hero) {
          hero.insertAdjacentHTML("afterend", snsSearchPanel());
          bindSnsSearchPage();
        }
      }
      if (path === "/health-library") applyLibraryQuery();
    }, 0);
  }

  document.addEventListener("DOMContentLoaded", enhanceCurrentPage);
  window.addEventListener("popstate", enhanceCurrentPage);
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-start-diagnosis]")) return;
    window.setTimeout(enhanceCurrentPage, 0);
  });

  window.normalizeHealthSearch = normalizeHealthSearch;
  window.healthSearchText = healthSearchText;
  window.renderEcHome = renderEcHome;
  window.HealthCheckHomeExperience = {
    homeSelectorParts,
    homeDetailedParts,
    homeArticleGroups,
    homeDiagnosisHref,
    renderHomeBodySelector,
    selectHomeArticles,
    selectLatestHomeArticle,
    homeArticleCategories,
    selectHomeCategoryArticles,
    renderHomeArticleExperience,
    mergeHomeArticlePreviews,
    homeMarkup
  };
  window.renderSnsSearchPage = () => `${snsSearchPanel()}<div id="trustResult"></div>`;
  window.bindSnsSearchPage = bindSnsSearchPage;
})();
