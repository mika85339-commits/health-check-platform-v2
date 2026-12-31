/* Orientation plates rendered from local anatomy models. No answers or candidate ranking are changed. */
(() => {
  "use strict";
  const plates = {
    "01": ["胸鎖乳突筋｜斜め前", 0, 1],
    "02": ["頸長筋・頭長筋｜前・頭蓋骨を省略", 0, 1],
    "03": ["斜角筋群｜斜め前", 0, 1],
    "04": ["後頭下筋群｜後ろ", 0, 1],
    "05a": ["頭板状筋｜後ろ", 0, 2],
    "05b": ["頸板状筋｜後ろ", 1, 2],
    "06a": ["僧帽筋上部｜後ろ", 0, 2],
    "06b": ["僧帽筋下部｜後ろ", 1, 2],
    "07a": ["僧帽筋中部｜後ろ", 0, 2],
    "07b": ["大・小菱形筋｜後ろ", 1, 2],
    "08": ["肩甲挙筋｜斜め後ろ", 0, 1],
    "09a": ["三角筋｜斜め前", 0, 2],
    "09b": ["三角筋｜斜め後ろ", 1, 2],
    "10a": ["棘上筋｜斜め後ろ", 0, 2],
    "10b": ["棘下筋・小円筋｜後ろ", 1, 2],
    "11": ["肩甲下筋｜前", 0, 1],
    "12a": ["大胸筋｜前", 0, 2],
    "12b": ["大胸筋｜斜め前", 1, 2],
    "13a": ["上腕二頭筋｜前", 0, 2],
    "13b": ["上腕筋｜前", 1, 2],
    "14a": ["上腕三頭筋｜後ろ", 0, 2],
    "14b": ["肘筋｜斜め後ろ", 1, 2],
    "15a": ["腕橈骨筋｜斜め前", 0, 4],
    "15b": ["橈側手根屈筋｜前", 1, 4],
    "15c": ["尺側手根屈筋｜前", 2, 4],
    "15d": ["円回内筋｜前", 3, 4],
    "16a": ["浅指屈筋｜手のひら側", 0, 4],
    "16b": ["深指屈筋｜手のひら側", 1, 4],
    "16c": ["長母指屈筋｜手のひら側", 2, 4],
    "16d": ["方形回内筋｜前", 3, 4],
    "17a": ["橈側の手根伸筋｜手の甲側", 0, 3],
    "17b": ["尺側手根伸筋｜手の甲側", 1, 3],
    "17c": ["指を伸ばす筋群｜手の甲側", 2, 3],
    "18a": ["母指の筋群｜手の甲側", 0, 2],
    "18b": ["回外筋｜斜め後ろ", 1, 2],
    "19": ["広背筋｜後ろ", 0, 1],
    "20a": ["外肋間筋｜斜め前", 0, 2],
    "20b": ["内肋間筋｜前寄り", 1, 2],
    "21": ["脊柱起立筋の胸部｜後ろ", 0, 1],
    "22a": ["脊柱起立筋｜後ろ", 0, 2],
    "22b": ["多裂筋｜後ろ", 1, 2],
    "23": ["腰方形筋｜後ろ", 0, 1],
    "24a": ["外腹斜筋｜斜め前", 0, 2],
    "24b": ["内腹斜筋｜斜め前", 1, 2],
    "25": ["腸腰筋｜斜め前", 0, 1],
    "26": ["縫工筋｜前", 0, 1],
    "27": ["大腿筋膜張筋｜外側", 0, 1],
    "28a": ["中殿筋｜外側", 0, 2],
    "28b": ["小殿筋｜外側", 1, 2],
    "29": ["大殿筋｜斜め後ろ", 0, 1],
    "30a": ["内転筋群｜斜め前", 0, 2],
    "30b": ["短内転筋・大内転筋｜深層", 1, 2],
    "31a": ["ハムストリングス｜後ろ", 0, 2],
    "31b": ["半膜様筋｜後ろ・深層", 1, 2],
    "32a": ["大腿四頭筋｜前", 0, 2],
    "32b": ["中間広筋｜前・深層", 1, 2],
    "33": ["膝窩筋｜後ろ・深層", 0, 1],
    "34a": ["腓腹筋｜後ろ", 0, 2],
    "34b": ["ヒラメ筋｜後ろ・深層", 1, 2],
    "35a": ["前脛骨筋｜前", 0, 2],
    "35b": ["前脛骨筋腱｜内側", 1, 2],
    "36a": ["長趾伸筋・長母趾伸筋｜前", 0, 2],
    "36b": ["伸筋腱｜足の甲", 1, 2],
    "37": ["後脛骨筋｜後ろ・深層", 0, 1],
    "38a": ["後脛骨筋腱｜内側", 0, 2],
    "38b": ["後脛骨筋腱｜足裏", 1, 2],
    "39a": ["長趾屈筋｜後ろ", 0, 2],
    "39b": ["長母趾屈筋｜後ろ", 1, 2],
    "40a": ["長趾屈筋腱｜足裏", 0, 2],
    "40b": ["長母趾屈筋腱｜足裏", 1, 2],
    "41a": ["長腓骨筋｜外側", 0, 2],
    "41b": ["短腓骨筋｜外側・深層", 1, 2],
    "42a": ["短腓骨筋腱｜外側", 0, 2],
    "42b": ["長腓骨筋腱｜足裏", 1, 2],
    "43a": ["短趾屈筋｜足裏", 0, 3],
    "43b": ["母趾外転筋｜足裏", 1, 3],
    "43c": ["小趾外転筋｜足裏", 2, 3],
    "44a": ["足底方形筋｜足裏", 0, 2],
    "44b": ["虫様筋｜足裏", 1, 2],
    "45a": ["短母趾屈筋｜足裏", 0, 3],
    "45b": ["母趾内転筋｜足裏", 1, 3],
    "45c": ["短小趾屈筋｜足裏", 2, 3]
  };
  const byMuscle = {
    "neck_sternocleidomastoid": ["01"],
    "neck_deep_flexors": ["02"],
    "neck_scalenes": ["03"],
    "neck_suboccipitals": ["04"],
    "neck_splenius_capitis_cervicis": ["05a", "05b"],
    "neck_upper_trapezius": ["06a"],
    "neck_levator_scapulae": ["08"],
    "shoulder_upper_trapezius": ["06a"],
    "shoulder_deltoid": ["09a", "09b"],
    "shoulder_supraspinatus": ["10a"],
    "shoulder_subscapularis": ["11"],
    "shoulder_infraspinatus_teres_minor_group": ["10b"],
    "shoulder_pectoralis_major": ["12a", "12b"],
    "elbow_biceps_brachii": ["13a"],
    "elbow_brachialis": ["13b"],
    "elbow_brachioradialis": ["15a"],
    "elbow_triceps_brachii": ["14a"],
    "elbow_anconeus": ["14b"],
    "elbow_forearm_flexor_pronator_group": ["15d", "15b", "15c", "16a", "16d"],
    "elbow_forearm_extensor_supinator_group": ["17a", "17b", "17c", "18b"],
    "wrist_flexors_except_fcu": ["15b"],
    "wrist_extensors_except_ecu": ["17a"],
    "wrist_finger_flexors": ["16a", "16b", "16c"],
    "wrist_finger_extensors": ["17c", "18a"],
    "wrist_thumb_abductor_extensors": ["18a"],
    "wrist_fcu": ["15c"],
    "wrist_ecu": ["17b"],
    "back_scapular_retractors": ["07a", "07b"],
    "back_thoracic_paraspinals": ["21"],
    "back_lower_trapezius": ["06b"],
    "back_latissimus_dorsi": ["19"],
    "back_upper_trapezius": ["06a"],
    "back_intercostal_group": ["20a", "20b"],
    "lowback_erector_spinae": ["22a"],
    "lowback_multifidus": ["22b"],
    "lowback_quadratus_lumborum": ["23"],
    "lowback_oblique_group": ["24a", "24b"],
    "hip_iliopsoas": ["25"],
    "hip_sartorius": ["26"],
    "hip_tfl": ["27"],
    "hip_gluteus_medius": ["28a"],
    "hip_gluteus_minimus": ["28b"],
    "hip_gluteus_maximus": ["29"],
    "hip_adductors": ["30a", "30b"],
    "buttock_gluteus_maximus": ["29"],
    "buttock_gluteus_medius": ["28a"],
    "buttock_gluteus_minimus": ["28b"],
    "buttock_hamstrings": ["31a", "31b"],
    "thigh_quadriceps": ["32a", "32b"],
    "thigh_hamstrings": ["31a", "31b"],
    "thigh_adductors": ["30a", "30b"],
    "thigh_tfl": ["27"],
    "thigh_sartorius": ["26"],
    "knee_quadriceps": ["32a", "32b"],
    "knee_hamstrings": ["31a", "31b"],
    "knee_popliteus": ["33"],
    "knee_gastrocnemius": ["34a"],
    "lowerleg_tibialis_anterior": ["35a", "35b"],
    "lowerleg_toe_extensors": ["36a", "36b"],
    "lowerleg_gastrocnemius": ["34a"],
    "lowerleg_soleus": ["34b"],
    "lowerleg_tibialis_posterior": ["37"],
    "lowerleg_toe_flexors": ["39a", "39b"],
    "lowerleg_fibularis_group": ["41a", "41b"],
    "ankle_tibialis_anterior": ["35b", "35a"],
    "ankle_toe_extensors": ["36b", "36a"],
    "ankle_gastrocnemius": ["34a"],
    "ankle_soleus": ["34b"],
    "ankle_tibialis_posterior": ["38a", "38b", "37"],
    "ankle_toe_flexors": ["39a", "39b", "40a", "40b"],
    "ankle_fibularis_group": ["42a", "42b", "41a", "41b"],
    "sole_flexor_digitorum_brevis": ["43a"],
    "sole_flexor_hallucis_brevis": ["45a"],
    "sole_extrinsic_toe_flexors": ["40a", "40b"],
    "sole_extrinsic_toe_extensors": ["36b", "36a"],
    "sole_gastrocnemius": ["34a"],
    "sole_soleus": ["34b"],
    "sole_abductor_hallucis": ["43b"],
    "sole_abductor_digiti_minimi": ["43c"],
    "sole_quadratus_plantae": ["44a"],
    "sole_flexor_digiti_minimi_brevis": ["45c"],
    "sole_adductor_hallucis": ["45b"],
    "sole_tibialis_posterior": ["38a", "38b"],
    "sole_fibularis_group": ["42a", "42b"],
    "sole_calf_display_group": ["34a", "34b"]
  };
  function create(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  // The result viewer uses regional plates exclusively.
  function mount(figure, region, muscle) {
    if (!figure || figure.querySelector(".hc-atlas")) return;
    const views = comparisonViews(region, muscle);
    if (!views.length) {
      figure.hidden = true;
      return;
    }
    const section = create("section", "hc-atlas");
    section.setAttribute("aria-label", "筋肉の位置を図で確認");
    const choices = create("div", "hc-views");
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-label", "図の切り替え");
    const panel = create("div", "hc-plate");
    const heading = create("div", "hc-view-name");
    heading.setAttribute("aria-live", "polite");
    const frame = create("div", "hc-frame");
    const note = create("p", "hc-note", "緑は対象の筋肉や腱です。左右は一例で、周囲の組織や付着部を簡略化しています。");
    const feedback = create("div", "hc-status");
    feedback.setAttribute("role", "status");
    panel.append(heading, frame, note);
    frame.addEventListener("click", () => panel.querySelector(".lab-zoom")?.click());
    panel.hidden = true;
    if (views.length > 1) section.append(choices);
    section.append(feedback, panel);
    figure.prepend(section);

    const labels = views.map(view => view.title.split("｜")[0]);
    const controls = [];
    const src = view => `/anatomy-45/im${view.id}.webp`;
    let request = 0;
    function select(index) {
      const ticket = ++request;
      const view = views[index];
      const image = new Image();
      image.alt = view.title.replace("｜", "、") + "の位置を緑で示す模式図";
      image.width = 750;
      image.height = 840;
      image.style.objectPosition = view.position + "% 50%";
      image.onload = () => {
        if (ticket !== request) return;
        if (image.naturalWidth !== plates[byMuscle[muscle][index]][2] * 750 || image.naturalHeight !== 840) {
          image.onerror();
          return;
        }
        frame.replaceChildren(image);
        const [name,angle] = view.title.split("｜");
        heading.textContent = angle && name === figure.querySelector("figcaption strong")?.textContent
          ? "見る方向　" + angle : view.title;
        controls.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
        panel.hidden = false;
        feedback.replaceChildren();
      };
      image.onerror = () => {
        if (ticket !== request) return;
        const retry = create("button", "hc-retry", "再読み込み");
        retry.type = "button";
        retry.addEventListener("click", () => select(index));
        feedback.replaceChildren(create("span", "", "筋肉図を読み込めませんでした。"), retry);
      };
      feedback.textContent = "筋肉図を読み込んでいます";
      image.src = src(view);
    }
    if (views.length > 1) views.forEach((view, i) => {
      const name = labels[i];
      const caption = labels.indexOf(name) !== labels.lastIndexOf(name) ? view.angle : name;
      const button = create("button", "hc-view-btn", caption);
      button.type = "button";
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => select(i));
      const preview = create("span", "angle-thumb");
      preview.setAttribute("aria-hidden", "true");
      const thumb = new Image();
      thumb.alt = "";
      thumb.loading = "lazy";
      thumb.decoding = "async";
      thumb.style.objectPosition = view.position + "% 50%";
      thumb.src = src(view);
      preview.append(thumb);
      button.prepend(preview);
      controls.push(button);
      choices.append(button);
    });
    select(0);
  }

  function comparisonViews(region, muscle) {
    if (typeof muscle !== "string" || !muscle.startsWith(region + "_") || !Object.hasOwn(byMuscle,muscle)) return [];
    return byMuscle[muscle].map(key => {
      const [title, cell, count] = plates[key];
      return {title, angle:title.split("｜")[1], id:key.slice(0,2), cell, position:count > 1 ? 100 * cell / (count-1) : 50};
    });
  }
  window.HealthCheckAtlas = { mount, comparisonViews };
})();
