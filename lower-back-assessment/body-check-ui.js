(function () {
  const VERSION = "bodycheck-v10-reviewed-movement-mapping";
  const MAX_SELECTION = 3;
  const UNCLEAR_SITUATION = "movement_unclear";
  const UNCLEAR_SITUATION_OPTION = [UNCLEAR_SITUATION, "特定の動き・場面は分からない"];
  const NECK_PRECISION_UNCLEAR_SITUATION_OPTION = [UNCLEAR_SITUATION, "特定の動きが分からない"];
  const NECK_PRECISION_UI_SITUATION_IDS = new Set([
    "look_down",
    "look_up",
    "turn_right",
    "turn_left",
    "side_bend_right",
    "side_bend_left",
    "shoulder_shrug",
    "chin_tuck"
  ]);
  const UNCLEAR_LOCATION = "location_unclear";
  const UNCLEAR_LOCATION_OPTION = [UNCLEAR_LOCATION, "場所ははっきり分からない", []];
  const RANKABLE_SYMPTOMS = new Set(["sharp", "heavy", "tight", "limited", "catching"]);
  const CHANGE_SYMPTOMS = new Set(["better_move", "better_rest", "no_change"]);

  function isLocalPreview() {
    return Boolean(window.__HCL_LOCAL_PREVIEW__) || ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
  }

  const partOrder = ["neck", "shoulder", "elbow", "wrist", "back", "lowback", "hip", "buttock", "thigh", "knee", "lowerleg", "ankle", "sole"];
  const legacyPartAliases = { scapula: "shoulder", calf: "lowerleg", foot: "sole" };
  const parts = {
    neck: { label: "首", adjacent: ["shoulder", "back"], icon: "Ne", care: ["首を大きく回さず、下を向く時間を短くする", "痛みやしびれが増える方向へ無理に動かさない"] },
    shoulder: { label: "肩", adjacent: ["neck", "elbow", "back"], icon: "Sh", care: ["肩をすくめず、小さく腕を回す", "痛みが強い角度で無理に上げない"] },
    elbow: { label: "肘", adjacent: ["shoulder", "wrist"], icon: "El", care: ["繰り返しの握り動作を少し減らす", "肘を強く曲げ伸ばしせず楽な範囲で動かす"] },
    wrist: { label: "手首", adjacent: ["elbow"], icon: "Wr", care: ["手首を反らしたまま使い続けない", "握る力を弱め、短い休憩を挟む"] },
    back: { label: "背中", adjacent: ["neck", "shoulder", "lowback"], icon: "Bk", care: ["深呼吸で背中を広げる", "反る動きは小さく確認する"] },
    lowback: { label: "腰", adjacent: ["back", "hip", "buttock"], icon: "Lb", care: ["同じ姿勢を続けず、短い歩行を挟む", "強く丸める・反らす動きは避ける"] },
    hip: { label: "股関節", adjacent: ["lowback", "buttock", "thigh"], icon: "Hp", care: ["股関節前側を無理なく動かす", "脚を開く動きは痛みの手前で止める"] },
    buttock: { label: "お尻", adjacent: ["lowback", "hip", "thigh"], icon: "Bt", care: ["座りっぱなしを避け、短い歩行を挟む", "お尻を軽く締める運動を10回"] },
    thigh: { label: "太もも", adjacent: ["hip", "buttock", "knee"], icon: "Th", care: ["太もも前後を反動なしで動かす", "急な痛みや腫れがある時は強く伸ばさない"] },
    knee: { label: "膝", adjacent: ["thigh", "lowerleg"], icon: "Kn", care: ["椅子からゆっくり立ち座りを5回", "深くしゃがむ動きは痛みの手前まで"] },
    lowerleg: { label: "すね・ふくらはぎ", adjacent: ["knee", "ankle"], icon: "Ll", care: ["足首をゆっくり上下に動かす", "片脚の腫れや熱感がある時は揉まない"] },
    ankle: { label: "足首", adjacent: ["lowerleg", "sole"], icon: "An", care: ["足首を上下にゆっくり10回", "片脚立ちは支えを使って確認する"] },
    sole: { label: "足裏", adjacent: ["ankle"], icon: "So", care: ["足指を小さく曲げ伸ばしする", "朝の一歩目は急がず荷重をかける"] }
  };

  const bodyPartGroups = {
    neck: { label: "首", entryPart: "neck", detailParts: ["neck"], views: ["front", "back"] },
    shoulder: { label: "肩", entryPart: "shoulder", detailParts: ["shoulder"], views: ["front", "back"] },
    elbow: { label: "肘", entryPart: "elbow", detailParts: ["elbow"], views: ["front", "back"] },
    wrist: { label: "手首", entryPart: "wrist", detailParts: ["wrist"], views: ["front", "back"] },
    back: { label: "背中", entryPart: "back", detailParts: ["back"], views: ["back"] },
    lowback: { label: "腰", entryPart: "lowback", detailParts: ["lowback"], views: ["back"] },
    hip: { label: "股関節", entryPart: "hip", detailParts: ["hip"], views: ["front"] },
    buttock: { label: "お尻", entryPart: "buttock", detailParts: ["buttock"], views: ["back"] },
    thigh: { label: "太もも", entryPart: "thigh", detailParts: ["thigh"], views: ["front", "back"] },
    knee: { label: "膝", entryPart: "knee", detailParts: ["knee"], views: ["front", "back"] },
    lowerleg: { label: "すね・ふくらはぎ", entryPart: "lowerleg", detailParts: ["lowerleg"], views: ["front", "back"] },
    ankle: { label: "足首", entryPart: "ankle", detailParts: ["ankle"], views: ["front", "back"] },
    sole: { label: "足裏", entryPart: "sole", detailParts: ["sole"], views: ["front", "back"] }
  };

  const situationByPart = {
    neck: [["look_down", "下を向く時"], ["look_up", "上を向く時"], ["turn_right", "右を向く時"], ["turn_left", "左を向く時"], ["look_back", "振り向く時"], ["phone_long", "長時間スマートフォンを見る時"], ["desk_work", "デスクワーク中"], ["morning", "朝起きた時"]],
    shoulder: [["front_raise", "腕を前から上げる時"], ["side_raise", "腕を横から上げる時"], ["hand_back", "後ろに手を回す時"], ["change_clothes", "服を着替える時"], ["tie_hair", "髪を結ぶ時"], ["carry_heavy", "重い物を持つ時"], ["side_sleep", "横向きで寝る時"], ["night_sleep", "夜寝ている時"]],
    elbow: [["elbow_bend", "肘を曲げる時"], ["elbow_extend", "肘を伸ばす時"], ["elbow_lift", "物を持ち上げる時"], ["elbow_grip", "物を強く握る時"], ["elbow_palm_up", "手のひらを上へ返す時"], ["elbow_palm_down", "手のひらを下へ返す時"], ["elbow_push", "手で押す時"], ["elbow_repeat", "同じ腕の動作を繰り返す時"]],
    wrist: [["wrist_bend_palm", "手首を手のひら側へ曲げる時"], ["wrist_bend_back", "手首を手の甲側へ反らす時"], ["wrist_thumb_side", "手首を親指側へ動かす時"], ["wrist_little_side", "手首を小指側へ動かす時"], ["wrist_grip", "物を握る時"], ["wrist_twist", "ふたやドアノブを回す時"], ["wrist_type", "スマートフォンやキーボードを使う時"], ["wrist_support", "手をついて身体を支える時"]],
    back: [["bend_forward", "前かがみになる時"], ["extend_back", "後ろへ反る時"], ["twist_body", "体をひねる時"], ["side_bend", "横に倒す時"], ["deep_breath", "深呼吸する時"], ["long_sitting", "長時間座る時"], ["turn_over", "寝返りする時"]],
    lowback: [["bend_forward", "前に曲げる時"], ["extend_back", "後ろに反る時"], ["twist_body", "体をひねる時"], ["side_bend", "横に倒す時"], ["stand_up", "立ち上がる時"], ["sit_down", "座る時"], ["walking", "歩く時"], ["long_sitting", "長時間座る時"], ["turn_over", "寝返りする時"], ["morning", "朝起きる時"]],
    buttock: [["walking", "歩く時"], ["single_leg", "片脚で立つ時"], ["stairs_up", "階段を上る時"], ["stairs_down", "階段を下りる時"], ["stand_up", "立ち上がる時"], ["long_sitting", "長時間座る時"], ["side_sleep", "横向きで寝る時"], ["cross_leg", "脚を組む時"]],
    hip: [["walking", "歩く時"], ["stairs_up", "階段を上る時"], ["stairs_down", "階段を下りる時"], ["squat", "しゃがむ時"], ["wear_socks", "靴下を履く時"], ["car_inout", "車へ乗り降りする時"], ["cross_leg_sit", "あぐらをかく時"], ["open_leg", "脚を開く時"]],
    thigh: [["walking", "歩く時"], ["running", "走る時"], ["stairs_up", "階段を上る時"], ["stairs_down", "階段を下りる時"], ["squat", "しゃがむ時"], ["extend_knee", "膝を伸ばす時"], ["bend_knee", "膝を曲げる時"], ["long_sitting", "長時間座る時"]],
    knee: [["walking", "歩く時"], ["stairs_up", "階段を上る時"], ["stairs_down", "階段を下りる時"], ["stand_up", "立ち上がる時"], ["squat", "しゃがむ時"], ["seiza", "正座する時"], ["extend_knee", "膝を伸ばす時"], ["bend_knee", "膝を曲げる時"]],
    lowerleg: [["walking", "歩く時"], ["running", "走る時"], ["stairs_up", "階段を上る時"], ["toe_stand", "つま先立ちする時"], ["raise_toes", "つま先を上げる時"], ["long_standing", "立ち続ける時"], ["after_exercise", "運動後"], ["sleeping", "寝ている時"]],
    ankle: [["start_walk", "歩き始め"], ["long_walk", "長く歩く時"], ["running", "走る時"], ["stairs", "階段を使う時"], ["toe_stand", "つま先立ちする時"], ["single_leg", "片脚で立つ時"], ["first_step", "朝の一歩目"], ["wear_shoes", "靴を履いている時"]],
    sole: [["start_walk", "歩き始め"], ["long_walk", "長く歩く時"], ["running", "走る時"], ["stairs", "階段を使う時"], ["toe_stand", "つま先立ちする時"], ["single_leg", "片脚で立つ時"], ["first_step", "朝の一歩目"], ["wear_shoes", "靴を履いている時"]]
  };

  const symptomOptions = [
    ["sharp", "鋭く痛む"], ["heavy", "重だるい"], ["tight", "張る、突っ張る"], ["limited", "動かしにくい"], ["catching", "引っかかる"],
    ["weakness", "力が入りにくい"], ["numbness", "しびれる"], ["better_move", "動くと楽になる"], ["better_rest", "休むと楽になる"], ["no_change", "特に変化しない"]
  ];
  const symptomDisplayGroups = [
    {
      title: "感じ方・動かしにくさ",
      lead: "痛み、重さ、張り、動かしにくさなどから近いものを選びます。",
      ids: ["sharp", "heavy", "tight", "limited", "catching", "weakness", "numbness"]
    },
    {
      title: "動いたり休んだりした後の変化",
      lead: "動くと楽になる、休むと楽になるなどの変化も選べます。",
      ids: ["better_move", "better_rest", "no_change"]
    }
  ];
  const timingOptions = [
    ["start", "動き始め"],
    ["middle", "動いている間"],
    ["end", "動き終わる頃"],
    ["after", "動いた後"],
    ["rest", "じっとしていても気になる"],
    ["continuous", "ほぼずっと気になる"],
    ["unclear", "日によって違う・よく分からない"]
  ];
  const sideOptions = [["right", "右側"], ["left", "左側"], ["both", "両側"], ["center", "中央"]];
  const spreadOptions = [["local", "選択した部位だけ"], ["near", "近くの部位まで広がる"], ["limb", "腕や脚まで広がる"]];
  const painLocationByPart = {
    neck: [
      ["neck_front", "首の前", ["胸鎖乳突筋", "頸部深層屈筋群"]],
      ["neck_side", "首の横", ["胸鎖乳突筋", "斜角筋", "肩甲挙筋"]],
      ["neck_back", "首の後ろ", ["後頭下筋群", "頭板状筋・頸板状筋", "僧帽筋上部", "肩甲挙筋"]]
    ],
    shoulder: [
      ["shoulder_front", "肩の前", ["三角筋", "肩甲下筋", "大胸筋"]],
      ["shoulder_outer", "肩の横", ["三角筋", "棘上筋", "棘下筋・小円筋"]],
      ["shoulder_top", "肩の上", ["僧帽筋上部", "棘上筋", "三角筋"]],
      ["shoulder_back", "肩の後ろ", ["三角筋", "棘上筋", "棘下筋・小円筋"]]
    ],
    elbow: [
      ["elbow_front", "肘の前", ["上腕二頭筋", "上腕筋", "腕橈骨筋"]],
      ["elbow_inner", "肘の内側", ["前腕屈筋・回内筋群"]],
      ["elbow_outer", "肘の外側", ["前腕伸筋・回外筋群", "腕橈骨筋"]],
      ["elbow_back", "肘の後ろ", ["上腕三頭筋", "肘筋"]]
    ],
    wrist: [
      ["wrist_palm", "手首の手のひら側", ["手首の屈筋群", "指の屈筋群"]],
      ["wrist_back", "手首の手の甲側", ["手首の伸筋群", "指の伸筋群"]],
      ["wrist_thumb", "手首の親指側", ["親指を開く・伸ばす筋群", "手首の伸筋群"]],
      ["wrist_little", "手首の小指側", ["尺側手根屈筋", "尺側手根伸筋"]]
    ],
    back: [
      ["back_upper", "背中の上", ["僧帽筋上部", "僧帽筋中部"]],
      ["back_center", "背中の中央", ["僧帽筋中部", "僧帽筋下部", "脊柱起立筋", "多裂筋"]],
      ["back_side", "背中の横", ["広背筋", "脊柱起立筋", "肋間筋群"]],
      ["back_lower", "背中の下", ["広背筋", "脊柱起立筋", "多裂筋"]]
    ],
    lowback: [
      ["lowback_center", "腰の中央", ["脊柱起立筋", "多裂筋"]],
      ["lowback_side", "腰の横", ["腰方形筋", "腹斜筋群"]],
      ["lowback_pelvis_top", "腰の下（骨盤の上）", ["腰方形筋", "脊柱起立筋", "多裂筋"]]
    ],
    buttock: [
      ["buttock_upper_outer", "お尻の上・外側", ["中臀筋", "小臀筋", "大臀筋"]],
      ["buttock_center", "お尻の中央", ["大臀筋", "梨状筋"]],
      ["buttock_lower", "お尻の下", ["大臀筋", "ハムストリングス"]]
    ],
    hip: [
      ["hip_front_groin", "股関節の前（脚の付け根）", ["腸腰筋", "縫工筋"]],
      ["hip_outer", "股関節の横", ["中臀筋", "小臀筋", "大腿筋膜張筋"]],
      ["hip_back", "股関節の後ろ", ["大臀筋", "中臀筋", "梨状筋"]],
      ["hip_inner", "股関節の内側（内ももの付け根）", ["内転筋"]]
    ],
    thigh: [
      ["thigh_front", "太ももの前", ["大腿四頭筋", "大腿筋膜張筋", "縫工筋"]],
      ["thigh_back", "太ももの後ろ", ["ハムストリングス"]],
      ["thigh_inner", "太ももの内側", ["内転筋", "縫工筋"]],
      ["thigh_outer", "太ももの外側", ["大腿筋膜張筋", "大腿四頭筋"]]
    ],
    knee: [
      ["knee_front", "膝の前", ["大腿四頭筋"]],
      ["knee_inner", "膝の内側", ["大腿四頭筋", "ハムストリングス"]],
      ["knee_outer", "膝の外側", ["大腿四頭筋", "ハムストリングス", "膝窩筋"]],
      ["knee_back", "膝の後ろ", ["膝窩筋", "ハムストリングス", "腓腹筋"]]
    ],
    lowerleg: [
      ["lowerleg_front", "すね側（前）", ["前脛骨筋", "長趾伸筋", "長母趾伸筋"]],
      ["lowerleg_back", "ふくらはぎ側（後ろ）", ["腓腹筋", "ヒラメ筋"]],
      ["lowerleg_inner", "すね・ふくらはぎの内側", ["後脛骨筋", "長趾屈筋・長母趾屈筋"]],
      ["lowerleg_outer", "すね・ふくらはぎの外側", ["腓骨筋群", "長趾伸筋"]]
    ],
    ankle: [
      ["ankle_front", "足首の前", ["前脛骨筋", "長趾伸筋", "長母趾伸筋"]],
      ["ankle_inner", "足首の内側", ["後脛骨筋", "長趾屈筋・長母趾屈筋"]],
      ["ankle_outer", "足首の外側", ["腓骨筋群"]],
      ["ankle_back", "足首の後ろ", ["腓腹筋", "ヒラメ筋"]]
    ],
    sole: [
      ["sole_heel", "かかと側", ["短趾屈筋", "母趾外転筋", "小趾外転筋"]],
      ["sole_inner", "土踏まずの内側", ["母趾外転筋", "短母趾屈筋", "短趾屈筋"]],
      ["sole_center", "足裏の中央", ["短趾屈筋", "足底方形筋"]],
      ["sole_outer", "足裏の外側", ["小趾外転筋", "短小趾屈筋"]],
      ["sole_forefoot", "足指の付け根", ["短母趾屈筋", "母趾内転筋", "虫様筋・骨間筋群"]]
    ]
  };

  const aiDeepDiveByPart = {
    neck: {
      followUp: "首を前・後ろ・横へ動かした時の違い、頭痛やめまい、腕のしびれ・力の入りにくさを区別する",
      comparison: "首だけの動きと、肩・腕を動かした時の変化を比べる",
      stretch: "反動をつけた首回しや強いひねりは避け、腕へ症状が広がる動きは中止する",
      safety: "強い頭痛、めまい、歩きにくさ、急な手足のしびれ・脱力、外傷後の症状があれば運動提案より医療相談を優先する"
    },
    shoulder: {
      followUp: "腕を前・横へ上げる、背中へ回す、横向きで寝る場面を分け、首を動かした時にも変化するか確認する",
      comparison: "肩の前・横・上・後ろのどこかと、腕を上げられる範囲や実際の力の入り方を比べる",
      stretch: "痛みが強い角度や頭上で無理に止めず、小さく楽に動かせる範囲から提案する",
      safety: "転倒などの外傷、変形や強い腫れ、発熱・熱感、腕を動かせない状態、消えないしびれがあれば運動提案より医療相談を優先する"
    },
    elbow: {
      followUp: "肘の曲げ伸ばし、握る動作、手のひらを返す動作を分け、外傷・腫れ・握力低下・指へのしびれを確認する",
      comparison: "肘の前・内側・外側・後ろの位置と、肘だけの動きまたは手首や握る動作での変化を比べる",
      stretch: "強い握りや反復動作をいったん減らし、痛みが増えない範囲の肘と前腕の軽い動きだけを提案する",
      safety: "大きな外傷、変形、強い腫れ・熱感、肘を曲げ伸ばしできない、手のしびれや力の入りにくさが続く場合は医療相談を優先する"
    },
    wrist: {
      followUp: "手首を曲げる・反らす・左右へ動かす場面と、握る・回す・手をつく場面を分け、指のしびれや握力低下を確認する",
      comparison: "手首の手のひら側・手の甲側・親指側・小指側の位置と、手首だけの動きまたは指を使う動作での変化を比べる",
      stretch: "痛みが強い方向へ手首を押し込まず、握る力を抜いた状態で小さく動かせる範囲だけを提案する",
      safety: "外傷後の変形や強い腫れ、指の感覚低下、急な握力低下、赤み・熱感が続く場合は運動提案より医療相談を優先する"
    },
    back: {
      followUp: "前屈・反る・ひねる動きと、深呼吸や寝返りでの変化を分け、胸部症状や外傷の有無も確認する",
      comparison: "背中の上・中央・横・下の位置と、呼吸または体幹の動きのどちらで強く変化するかを比べる",
      stretch: "呼吸を止めず、小さい範囲の体幹運動から提案し、鋭い痛みが増す方向へ押し込まない",
      safety: "胸痛や息苦しさ、発熱、強い外傷、急な手足のしびれ・脱力があれば運動提案より医療相談を優先する"
    },
    lowback: {
      followUp: "前屈・反る・立ち上がり・寝返り・朝の動き始めを分け、脚への広がりと排尿・排便の変化を確認する",
      comparison: "腰の中央・横・骨盤の上の位置と、座った後や歩行時の変化を比べる",
      stretch: "腰を強く丸める・反らす動きを決め打ちせず、楽になる方向を小さい範囲で確認してから提案する",
      safety: "排尿・排便の急な変化、股の周囲の感覚低下、両脚のしびれ・脱力、発熱や大きな外傷があれば運動提案より緊急の医療相談を優先する"
    },
    buttock: {
      followUp: "座位・歩行・片脚立ち・階段での違いを分け、腰や股関節を動かした時と脚への広がりも確認する",
      comparison: "お尻の上外側・中央・下の位置と、体重をかけた時または長く座った時の変化を比べる",
      stretch: "強いしびれや脚への放散がなければ、臀部と股関節を小さい範囲で動かす方法から提案する",
      safety: "急な脚の脱力、広がるしびれ、体重をかけられない状態、外傷や発熱があれば運動提案より医療相談を優先する"
    },
    hip: {
      followUp: "歩行・立ち上がり・階段・靴下を履く動作を分け、体重をかけられるかと引っかかりの有無を確認する",
      comparison: "股関節の前・横・後ろ・内側の位置と、動かした時または横向きで圧がかかった時の変化を比べる",
      stretch: "深く曲げる、強く開く、ひねる動きを決め打ちせず、引っかかりや鋭い痛みが出ない範囲だけ提案する",
      safety: "転倒後に体重をかけられない、変形、強い腫れ・熱感、発熱、急な脚のしびれ・脱力があれば運動提案より医療相談を優先する"
    },
    thigh: {
      followUp: "歩行・走行・階段・膝の曲げ伸ばしを分け、急な受傷、腫れや内出血、力の入りにくさを確認する",
      comparison: "太ももの前・後ろ・内側・外側の位置と、筋肉を使う時または伸ばす時のどちらで変化するかを比べる",
      stretch: "急な受傷や腫れがなければ反動なしの軽い動きから提案し、鋭い痛みが出る伸ばし方は避ける",
      safety: "大きな外傷、急な腫れ・内出血、歩けない状態、片脚だけの強い腫れ・熱感があれば運動提案より医療相談を優先する"
    },
    knee: {
      followUp: "階段の上り・下り、立ち上がり、歩き始め、曲げ伸ばしを分け、腫れ・引っかかり・膝崩れを確認する",
      comparison: "膝の前・内側・外側・後ろの位置と、体重をかけた時または曲げ伸ばしだけでの変化を比べる",
      stretch: "深く曲げる動きや強い荷重を避け、腫れや引っかかりがない範囲の軽い運動から提案する",
      safety: "膝が伸びないほどのロック、強い腫れ・熱感、繰り返す膝崩れ、大きな外傷、体重をかけられない状態があれば運動提案より医療相談を優先する"
    },
    lowerleg: {
      followUp: "歩行・走行・つま先立ち・つま先上げ・運動後・睡眠中を分け、片脚だけの腫れ・赤み・熱感の有無を最初に確認する",
      comparison: "すね側・ふくらはぎ側・内側・外側の位置と、動いた時または安静時のどちらで変化するかを比べる",
      stretch: "片脚の腫れ・赤み・熱感がなく、外傷直後でなければ、膝を曲げた場合と伸ばした場合を無理なく分けて提案する",
      safety: "片脚だけの腫れ・赤み・熱感、原因不明の強い痛み、胸痛や息苦しさがあればストレッチやマッサージを提案せず、速やかな医療相談を優先する"
    },
    ankle: {
      followUp: "受傷の有無、歩き始め・長歩き・階段・片脚立ちでの違いを分け、腫れと体重をかけられるかを確認する",
      comparison: "足首の前・内側・外側・後ろの位置と、上下運動または体重をかけた時の変化を比べる",
      stretch: "急な外傷や強い腫れがなければ、荷重をかけない小さい上下運動から提案する",
      safety: "変形、強い腫れ、受傷時の音、歩けない状態、発熱を伴う赤み・熱感があれば運動提案より医療相談を優先する"
    },
    sole: {
      followUp: "朝の一歩目・歩き始め・長歩き・靴を履いた時を分け、傷・腫れ・しびれと体重をかけられるかを確認する",
      comparison: "かかと側・土踏まず・足裏中央・外側・足指の付け根の位置と、最初の数歩または歩き続けた時の変化を比べる",
      stretch: "傷や強い腫れ、急な外傷がなければ、足指や足首を荷重なしで小さく動かす方法から提案する",
      safety: "変形、歩けない状態、発熱を伴う赤み・熱感、感覚低下、治りにくい傷があれば運動提案より医療相談を優先する"
    }
  };

  const aiSymptomGuidance = {
    sharp: "鋭い痛みが突然始まったか、特定の角度だけか、外傷があったかを確認する",
    heavy: "重だるさが姿勢や時間帯、休息でどう変わるかを確認する",
    tight: "張り・突っ張りが筋肉を使う時と伸ばす時のどちらで強いかを確認する",
    limited: "痛くて動かせないのか、硬さや怖さで動かしにくいのかを区別する",
    catching: "音だけか、実際に動きが止まる・抜ける・ロックする感じがあるかを確認する",
    weakness: "急に始まったか、物を持てない・立てないなど実際の機能低下があるかを最優先で確認し、それまでは運動を提案しない",
    numbness: "しびれる範囲、持続時間、悪化、感覚低下や力の入りにくさを最優先で確認し、それまでは運動を提案しない",
    better_move: "何分または何回ほど動くと楽になるか、その後に悪化しないかを確認する",
    better_rest: "どの姿勢で何分ほど休むと楽になるか、安静時や夜間にも続かないかを確認する",
    no_change: "動作や休息で変わらない場合は、発症時期、持続時間、生活への影響を優先して確認する"
  };

  const aiTimingGuidance = {
    start: "動き始めの数回だけか、動き続けても残るかを確認する",
    middle: "どのくらいの時間・回数で気になり始め、続けると増えるかを確認する",
    end: "可動域の最後だけか、力を入れ続けた終盤かを確認する",
    after: "動作直後か数時間後か、どのくらい続くかを確認する",
    rest: "安静時の姿勢、夜間や睡眠への影響、動くと変化するかを確認する",
    continuous: "いつから続き、強さの波、睡眠や日常生活への影響があるかを確認する",
    unclear: "一日の中で起きやすい場面を1つ探し、短い記録から傾向を整理する"
  };

  const aiSpreadGuidance = {
    local: "選択した場所の中で一点か広い範囲かを確認する",
    near: "どの隣接部位まで、同時にまたは順番に広がるかを確認する",
    limb: "腕や脚のどこまで広がるか、しびれ・感覚低下・力の入りにくさを伴うかを最優先で確認する"
  };

  const aiSideGuidance = {
    right: "右だけに出るか、反対側でも同じ動きをすると違いがあるかを確認する",
    left: "左だけに出るか、反対側でも同じ動きをすると違いがあるかを確認する",
    both: "左右が同時か交互か、強い側があるかを確認する",
    center: "中央の一点か左右へ広がるかを確認する"
  };

  const muscleRules = [
    { name: "胸鎖乳突筋", primary: ["neck"], related: ["head", "shoulder"], motions: ["look_up", "turn_right", "turn_left", "look_back"], stretch: ["look_up", "turn_right", "turn_left"], symptoms: ["heavy", "tight"], bonus: ["phone_long", "desk_work"] },
    { name: "頸部深層屈筋群", primary: ["neck"], related: [], motions: ["look_down"], contraction: ["look_down"], symptoms: ["heavy", "tight", "limited"], bonus: ["phone_long", "desk_work"] },
    { name: "斜角筋", primary: ["neck"], related: ["shoulder"], motions: ["look_down", "turn_right", "turn_left"], symptoms: ["tight", "numbness", "heavy"], bonus: ["phone_long", "desk_work"] },
    { name: "後頭下筋群", primary: ["neck"], related: ["head"], motions: ["look_up", "turn_right", "turn_left"], stretch: ["look_down"], symptoms: ["heavy", "tight"], bonus: ["morning", "phone_long", "desk_work"] },
    { name: "頭板状筋・頸板状筋", primary: ["neck"], related: ["back", "shoulder"], motions: ["look_up", "turn_right", "turn_left", "look_back"], contraction: ["look_up", "turn_right", "turn_left"], symptoms: ["heavy", "tight", "limited"], bonus: ["morning", "phone_long", "desk_work"], expanded: true },
    { name: "僧帽筋上部", primary: ["neck", "shoulder", "back"], related: [], motions: ["look_up", "carry_heavy"], contraction: ["side_raise"], symptoms: ["heavy", "tight"], bonus: ["desk_work", "phone_long", "long_sitting"] },
    { name: "肩甲挙筋", primary: ["neck"], related: ["shoulder", "back"], motions: ["look_up", "turn_right", "turn_left", "carry_heavy"], stretch: ["look_down"], symptoms: ["heavy", "tight"], bonus: ["desk_work", "phone_long", "long_sitting", "morning"] },
    { name: "三角筋", primary: ["shoulder"], related: ["upper_arm"], motions: ["front_raise", "side_raise", "change_clothes", "carry_heavy"], contraction: ["front_raise", "side_raise"], symptoms: ["sharp", "limited", "weakness"] },
    { name: "棘上筋", primary: ["shoulder"], related: [], motions: ["side_raise", "change_clothes", "tie_hair"], contraction: ["side_raise"], symptoms: ["sharp", "limited", "catching"], bonus: ["side_sleep", "night_sleep"] },
    { name: "肩甲下筋", primary: ["shoulder"], related: [], motions: ["hand_back", "change_clothes", "carry_heavy"], contraction: ["hand_back"], symptoms: ["limited", "catching", "sharp"] },
    { name: "棘下筋・小円筋", primary: ["shoulder"], related: ["back"], motions: ["hand_back", "change_clothes", "tie_hair"], symptoms: ["sharp", "limited", "catching"], bonus: ["side_sleep", "night_sleep"], expanded: true },
    { name: "大胸筋", primary: ["shoulder"], related: ["chest"], motions: ["front_raise", "change_clothes", "carry_heavy", "hand_back"], contraction: ["front_raise", "carry_heavy"], stretch: ["hand_back"], symptoms: ["tight", "heavy", "limited"], expanded: true },
    { name: "上腕二頭筋", primary: ["elbow"], related: ["shoulder"], motions: ["elbow_bend", "elbow_lift", "elbow_palm_up", "elbow_grip"], contraction: ["elbow_bend", "elbow_palm_up"], symptoms: ["sharp", "heavy", "weakness"] },
    { name: "上腕筋", primary: ["elbow"], related: [], motions: ["elbow_bend", "elbow_lift"], contraction: ["elbow_bend"], symptoms: ["sharp", "heavy", "limited"] },
    { name: "腕橈骨筋", primary: ["elbow"], related: ["wrist"], motions: ["elbow_bend", "elbow_lift", "elbow_grip", "elbow_repeat"], contraction: ["elbow_bend"], symptoms: ["sharp", "heavy", "tight"] },
    { name: "上腕三頭筋", primary: ["elbow"], related: ["shoulder"], motions: ["elbow_extend", "elbow_push"], contraction: ["elbow_extend", "elbow_push"], symptoms: ["sharp", "weakness", "limited"] },
    { name: "肘筋", primary: ["elbow"], related: [], motions: ["elbow_extend", "elbow_push", "elbow_repeat"], contraction: ["elbow_extend"], symptoms: ["sharp", "tight", "limited"] },
    { name: "前腕屈筋・回内筋群", primary: ["elbow"], related: ["wrist"], motions: ["elbow_grip", "elbow_palm_down", "elbow_repeat"], contraction: ["elbow_grip", "elbow_palm_down"], symptoms: ["sharp", "tight", "heavy"] },
    { name: "前腕伸筋・回外筋群", primary: ["elbow"], related: ["wrist"], motions: ["elbow_grip", "elbow_palm_up", "elbow_repeat"], contraction: ["elbow_grip", "elbow_palm_up"], symptoms: ["sharp", "tight", "heavy"] },
    { name: "手首の屈筋群", primary: ["wrist"], related: ["elbow"], motions: ["wrist_bend_palm", "wrist_grip", "wrist_twist", "wrist_type"], contraction: ["wrist_bend_palm", "wrist_grip"], symptoms: ["sharp", "tight", "limited"] },
    { name: "手首の伸筋群", primary: ["wrist"], related: ["elbow"], motions: ["wrist_bend_back", "wrist_thumb_side", "wrist_type", "wrist_support"], contraction: ["wrist_bend_back", "wrist_support"], symptoms: ["sharp", "tight", "limited"] },
    { name: "指の屈筋群", primary: ["wrist"], related: ["hand"], motions: ["wrist_grip", "wrist_twist", "wrist_type"], contraction: ["wrist_grip"], symptoms: ["sharp", "tight", "weakness"] },
    { name: "指の伸筋群", primary: ["wrist"], related: ["hand"], motions: ["wrist_bend_back", "wrist_type", "wrist_support"], contraction: ["wrist_bend_back"], symptoms: ["sharp", "tight", "limited"] },
    { name: "親指を開く・伸ばす筋群", primary: ["wrist"], related: ["hand"], motions: ["wrist_thumb_side", "wrist_grip", "wrist_twist", "wrist_type"], contraction: ["wrist_thumb_side"], symptoms: ["sharp", "tight", "limited"] },
    { name: "尺側手根屈筋", primary: ["wrist"], related: ["elbow"], motions: ["wrist_bend_palm", "wrist_little_side", "wrist_grip"], contraction: ["wrist_bend_palm", "wrist_little_side"], symptoms: ["sharp", "tight", "limited"] },
    { name: "尺側手根伸筋", primary: ["wrist"], related: ["elbow"], motions: ["wrist_bend_back", "wrist_little_side", "wrist_support"], contraction: ["wrist_bend_back", "wrist_little_side"], symptoms: ["sharp", "tight", "limited"] },
    { name: "僧帽筋中部", primary: ["back"], related: ["shoulder"], motions: [], symptoms: ["heavy", "tight"], bonus: ["desk_work", "long_sitting"] },
    { name: "僧帽筋下部", primary: ["back"], related: ["shoulder"], motions: [], symptoms: ["heavy", "tight", "limited"], bonus: ["long_sitting"] },
    { name: "広背筋", primary: ["back"], related: ["shoulder", "lowback"], motions: [], symptoms: ["tight", "limited", "heavy"], locationOnly: true },
    { name: "肋間筋群", primary: ["back"], related: ["chest"], motions: ["deep_breath", "twist_body", "side_bend"], symptoms: ["sharp", "tight"], expanded: true },
    { name: "脊柱起立筋", primary: ["back", "lowback"], related: ["buttock"], motions: ["bend_forward", "extend_back", "stand_up", "long_sitting", "long_standing", "turn_over"], stretch: ["bend_forward"], symptoms: ["heavy", "tight"], bonus: ["morning", "sit_down"] },
    { name: "多裂筋", primary: ["lowback", "back"], related: ["buttock"], motions: ["extend_back", "twist_body", "turn_over", "stand_up"], contraction: ["extend_back", "twist_body"], symptoms: ["sharp", "catching", "limited"] },
    { name: "腰方形筋", primary: ["lowback"], related: ["back", "hip"], motions: ["side_bend", "long_sitting", "walking", "turn_over"], contraction: ["side_bend"], symptoms: ["heavy", "tight", "sharp"] },
    { name: "腹斜筋群", primary: ["lowback"], related: ["back", "hip"], motions: ["bend_forward", "twist_body", "side_bend", "turn_over"], contraction: ["twist_body", "side_bend"], symptoms: ["tight", "sharp", "limited"], expanded: true },
    { name: "腸腰筋", primary: ["hip"], related: ["lowback", "thigh"], motions: ["walking", "stairs_up", "wear_socks", "car_inout", "cross_leg_sit"], contraction: ["walking", "stairs_up"], symptoms: ["tight", "limited", "catching"] },
    { name: "大臀筋", primary: ["buttock", "hip"], related: ["thigh", "lowback"], motions: ["stand_up", "stairs_up", "squat", "walking"], contraction: ["stand_up", "stairs_up"], stretch: ["wear_socks"], symptoms: ["heavy", "weakness"], bonus: ["sit_down", "long_sitting"] },
    { name: "中臀筋", primary: ["buttock", "hip"], related: ["lowback", "knee"], motions: ["single_leg", "walking", "stairs_up", "stairs_down", "open_leg"], contraction: ["single_leg", "walking", "open_leg"], symptoms: ["heavy", "sharp", "weakness"], bonus: ["side_sleep"] },
    { name: "小臀筋", primary: ["buttock", "hip"], related: ["lowback", "knee"], motions: ["single_leg", "walking", "stairs_up", "stairs_down", "open_leg"], contraction: ["single_leg", "walking", "open_leg"], symptoms: ["heavy", "sharp", "weakness"], bonus: ["side_sleep"], expanded: true },
    { name: "梨状筋", primary: ["buttock", "hip"], related: ["thigh", "lowback"], motions: ["long_sitting", "cross_leg", "cross_leg_sit", "walking"], stretch: ["cross_leg", "cross_leg_sit"], symptoms: ["heavy", "numbness", "tight"] },
    { name: "内転筋", primary: ["hip", "thigh"], related: ["knee"], motions: ["walking", "running", "stairs_up", "stairs_down", "open_leg", "squat", "cross_leg_sit"], stretch: ["open_leg"], symptoms: ["tight", "sharp", "limited"] },
    { name: "大腿筋膜張筋", primary: ["hip", "thigh"], related: ["buttock", "knee"], motions: ["walking", "single_leg", "stairs_up", "stairs_down", "open_leg", "long_sitting"], contraction: ["walking", "single_leg", "open_leg"], symptoms: ["tight", "heavy", "limited"], expanded: true },
    { name: "縫工筋", primary: ["hip", "thigh"], related: ["knee"], motions: ["walking", "stairs_up", "wear_socks", "car_inout", "cross_leg_sit", "open_leg", "bend_knee"], contraction: ["wear_socks", "car_inout", "cross_leg_sit", "open_leg"], symptoms: ["tight", "sharp", "limited"], expanded: true },
    { name: "大腿四頭筋", primary: ["thigh", "knee"], related: ["hip"], motions: ["stairs_up", "stairs_down", "squat", "stand_up", "extend_knee", "seiza"], contraction: ["stairs_up", "stand_up", "extend_knee"], stretch: ["bend_knee", "seiza"], symptoms: ["heavy", "weakness", "sharp"] },
    { name: "ハムストリングス", primary: ["buttock", "thigh", "knee"], related: ["lowback"], motions: ["bend_forward", "walking", "running", "stairs_down", "extend_knee", "bend_knee", "long_sitting"], contraction: ["bend_knee"], stretch: ["bend_forward", "extend_knee"], symptoms: ["tight", "sharp"] },
    { name: "膝窩筋", primary: ["knee"], related: ["lowerleg"], motions: ["walking", "stairs_down", "squat", "extend_knee", "bend_knee"], contraction: ["bend_knee"], symptoms: ["catching", "sharp", "limited"], expanded: true },
    { name: "腓腹筋", primary: ["knee", "lowerleg", "ankle"], related: ["sole"], motions: ["walking", "running", "start_walk", "long_walk", "stairs_up", "stairs", "toe_stand", "long_standing", "after_exercise"], contraction: ["toe_stand", "stairs_up", "stairs"], stretch: ["squat"], symptoms: ["tight", "heavy", "sharp"], bonus: ["first_step", "sleeping"] },
    { name: "ヒラメ筋", primary: ["lowerleg", "ankle"], related: ["sole"], motions: ["walking", "start_walk", "long_walk", "stairs_up", "stairs", "toe_stand", "long_standing", "after_exercise"], contraction: ["toe_stand", "long_standing"], symptoms: ["tight", "heavy", "sharp"], bonus: ["first_step", "sleeping"], expanded: true },
    { name: "腓骨筋群", primary: ["lowerleg", "ankle"], related: ["sole"], motions: ["walking", "running", "single_leg", "long_walk", "stairs_up", "stairs", "toe_stand", "long_standing", "after_exercise", "wear_shoes"], contraction: ["single_leg", "long_walk"], symptoms: ["tight", "heavy", "limited"], expanded: true },
    { name: "前脛骨筋", primary: ["lowerleg", "ankle"], related: ["sole"], motions: ["walking", "running", "raise_toes", "start_walk", "long_walk", "stairs", "wear_shoes"], contraction: ["raise_toes", "start_walk"], symptoms: ["tight", "heavy", "limited"] },
    { name: "長趾伸筋", primary: ["lowerleg", "ankle"], related: ["sole"], motions: ["walking", "running", "raise_toes", "start_walk", "long_walk", "stairs"], contraction: ["raise_toes"], symptoms: ["tight", "heavy", "limited"] },
    { name: "長母趾伸筋", primary: ["lowerleg", "ankle"], related: ["sole"], motions: ["walking", "running", "raise_toes", "start_walk", "long_walk"], contraction: ["raise_toes"], symptoms: ["tight", "sharp", "limited"], expanded: true },
    { name: "後脛骨筋", primary: ["lowerleg", "ankle"], related: ["sole"], motions: ["walking", "single_leg", "long_walk", "stairs", "toe_stand", "long_standing"], contraction: ["single_leg", "toe_stand"], symptoms: ["heavy", "sharp", "limited"] },
    { name: "長趾屈筋・長母趾屈筋", primary: ["lowerleg", "ankle"], related: ["sole"], motions: ["walking", "running", "single_leg", "long_walk", "stairs", "toe_stand"], contraction: ["toe_stand", "single_leg"], symptoms: ["tight", "heavy", "sharp"], expanded: true },
    { name: "短趾屈筋", primary: ["sole"], related: ["ankle"], motions: ["first_step", "start_walk", "long_walk", "running", "stairs", "toe_stand", "single_leg", "wear_shoes"], contraction: ["toe_stand"], symptoms: ["sharp", "tight", "heavy"] },
    { name: "母趾外転筋", primary: ["sole"], related: ["ankle"], motions: ["first_step", "start_walk", "long_walk", "running", "stairs", "toe_stand", "single_leg", "wear_shoes"], contraction: ["toe_stand", "single_leg"], symptoms: ["sharp", "tight", "heavy"] },
    { name: "小趾外転筋", primary: ["sole"], related: ["ankle"], motions: ["first_step", "start_walk", "long_walk", "running", "stairs", "toe_stand", "single_leg", "wear_shoes"], contraction: ["toe_stand", "single_leg"], symptoms: ["sharp", "tight", "heavy"] },
    { name: "短母趾屈筋", primary: ["sole"], related: ["ankle"], motions: ["start_walk", "long_walk", "running", "stairs", "toe_stand", "single_leg"], contraction: ["toe_stand"], symptoms: ["sharp", "tight", "heavy"] },
    { name: "足底方形筋", primary: ["sole"], related: ["ankle"], motions: ["start_walk", "long_walk", "running", "stairs", "toe_stand"], contraction: ["toe_stand"], symptoms: ["sharp", "tight", "heavy"], expanded: true },
    { name: "短小趾屈筋", primary: ["sole"], related: ["ankle"], motions: ["start_walk", "long_walk", "running", "stairs", "toe_stand", "single_leg", "wear_shoes"], contraction: ["toe_stand"], symptoms: ["sharp", "tight", "heavy"], expanded: true },
    { name: "母趾内転筋", primary: ["sole"], related: ["ankle"], motions: ["start_walk", "long_walk", "running", "stairs", "toe_stand", "single_leg", "wear_shoes"], contraction: ["toe_stand"], symptoms: ["sharp", "tight", "heavy"], expanded: true },
    { name: "虫様筋・骨間筋群", primary: ["sole"], related: ["ankle"], motions: ["start_walk", "long_walk", "running", "stairs", "toe_stand", "single_leg", "wear_shoes"], contraction: ["toe_stand", "single_leg"], symptoms: ["sharp", "tight", "limited"], expanded: true }
  ];

  // Representative display positions for the existing front/back body assets.
  // These are orientation cues, not a map of injury or a medical diagnosis.
  const regionVisuals = {
    neck: { view: "front", x: [50], y: 14.8, width: 12, height: 8 },
    shoulder: { view: "front", x: [36.8, 63.2], y: 19.3, width: 12, height: 9 },
    elbow: { view: "front", x: [31.5, 68.5], y: 34, width: 9, height: 9 },
    wrist: { view: "front", x: [28.5, 71.5], y: 42.5, width: 8, height: 8 },
    back: { view: "back", x: [50], y: 32, width: 27, height: 22 },
    lowback: { view: "back", x: [50], y: 36.5, width: 22, height: 13 },
    hip: { view: "front", x: [40.5, 59.5], y: 47.5, width: 12, height: 12 },
    buttock: { view: "back", x: [42, 58], y: 47, width: 17, height: 13 },
    thigh: { view: "front", x: [42.5, 57.5], y: 56, width: 12, height: 20 },
    knee: { view: "front", x: [42.4, 57.6], y: 64.8, width: 11, height: 9 },
    lowerleg: { view: "front", x: [42.5, 57.5], y: 78, width: 11, height: 20 },
    ankle: { view: "front", x: [42.5, 57.5], y: 89, width: 10, height: 9 },
    sole: { view: "front", x: [42, 58], y: 94, width: 12, height: 8 }
  };

  function createBodyCheck(deps) {
    const { $, $$, STORAGE_KEY, copyText } = deps;
    const Platform = window.HealthCheckBodyPlatform;
    const PrecisionPersistence = window.HealthCheckPrecisionPersistence;
    const Sponsor = window.HealthCheckSponsor;
    const NeckPrecisionV1 = window.HealthCheckNeckPrecision;
    const NeckPrecisionV2 = window.HealthCheckNeckPrecisionV2;
    const NeckPrecisionV21 = window.HealthCheckNeckPrecisionV21;
    const NeckPrecisionV22 = window.HealthCheckNeckPrecisionV22;
    const ShoulderPrecisionV1 = window.HealthCheckShoulderPrecision;
    const ShoulderPrecisionV11 = window.HealthCheckShoulderPrecisionV11;
    const ShoulderPrecisionV12 = window.HealthCheckShoulderPrecisionV12;
    const LowbackPrecisionV1 = window.HealthCheckLowbackPrecisionV1;
    const HipPrecisionV1 = window.HealthCheckHipPrecisionV1;
    const KneePrecisionV1 = window.HealthCheckKneePrecisionV1;
    const ButtockPrecisionV1 = window.HealthCheckButtockPrecisionV1;
    const ThighPrecisionV1 = window.HealthCheckThighPrecisionV1;
    const LowerlegPrecisionV1 = window.HealthCheckLowerlegPrecisionV1;
    const AnklePrecisionV1 = window.HealthCheckAnklePrecisionV1;
    const SolePrecisionV1 = window.HealthCheckSolePrecisionV1;
    const ElbowPrecisionV1 = window.HealthCheckElbowPrecisionV1;
    const WristPrecisionV1 = window.HealthCheckWristPrecisionV1;
    const BackPrecisionV1 = window.HealthCheckBackPrecisionV1;
    const aiHandoffContexts = new WeakMap();
    let state = {};
    let lastTrackedStep = "";
    let resultTransitionPending = false;

    function neckPrecisionMode() {
      const requested = new URLSearchParams(window.location.search).get("neck_logic");
      if (isLocalPreview()) {
        if (requested === "legacy") return "";
        if (requested === "precision-v2.2" && NeckPrecisionV22) return "precision-v2.2";
        if (requested === "precision-v2.1" && NeckPrecisionV21) return "precision-v2.1";
        if (requested === "precision-v2" && NeckPrecisionV2) return "precision-v2";
        if (requested === "precision-v1" && NeckPrecisionV1) return "precision-v1";
      }
      return NeckPrecisionV22 ? "precision-v2.2" : "";
    }

    function activeNeckPrecision() {
      if (neckPrecisionMode() === "precision-v2.2") return NeckPrecisionV22;
      if (neckPrecisionMode() === "precision-v2.1") return NeckPrecisionV21;
      return neckPrecisionMode() === "precision-v2" ? NeckPrecisionV2 : NeckPrecisionV1;
    }

    function usesNeckPrecisionPreview() {
      return Boolean(neckPrecisionMode());
    }

    function usesNeckPrecisionFlow() {
      return state.primaryPart === "neck" && usesNeckPrecisionPreview();
    }

    function shoulderPrecisionMode() {
      const requested = new URLSearchParams(window.location.search).get("shoulder_logic");
      if (isLocalPreview()) {
        if (requested === "legacy") return "";
        if (requested === "precision-v1.1" && ShoulderPrecisionV11) return "precision-v1.1";
        if (requested === "precision-v1" && ShoulderPrecisionV1) return "precision-v1";
      }
      return ShoulderPrecisionV12 ? "precision-v1.2" : "";
    }

    function activeShoulderPrecision() {
      if (shoulderPrecisionMode() === "precision-v1.2") return ShoulderPrecisionV12;
      return shoulderPrecisionMode() === "precision-v1.1" ? ShoulderPrecisionV11 : ShoulderPrecisionV1;
    }

    function usesShoulderPrecisionFlow() {
      return state.primaryPart === "shoulder" && Boolean(shoulderPrecisionMode());
    }

    function usesLowbackPrecisionFlow() {
      if (state.primaryPart !== "lowback" || !LowbackPrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("lowback_logic") !== "legacy";
    }

    function usesHipPrecisionFlow() {
      if (state.primaryPart !== "hip" || !HipPrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("hip_logic") !== "legacy";
    }

    function usesKneePrecisionFlow() {
      if (state.primaryPart !== "knee" || !KneePrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("knee_logic") !== "legacy";
    }

    function usesButtockPrecisionFlow() {
      if (state.primaryPart !== "buttock" || !ButtockPrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("buttock_logic") !== "legacy";
    }

    function usesThighPrecisionFlow() {
      if (state.primaryPart !== "thigh" || !ThighPrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("thigh_logic") !== "legacy";
    }

    function usesLowerlegPrecisionFlow() {
      if (state.primaryPart !== "lowerleg" || !LowerlegPrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("lowerleg_logic") !== "legacy";
    }

    function usesAnklePrecisionFlow() {
      if (state.primaryPart !== "ankle" || !AnklePrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("ankle_logic") !== "legacy";
    }

    function usesSolePrecisionFlow() {
      if (state.primaryPart !== "sole" || !SolePrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("sole_logic") !== "legacy";
    }

    function usesElbowPrecisionFlow() {
      if (state.primaryPart !== "elbow" || !ElbowPrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("elbow_logic") !== "legacy";
    }

    function usesWristPrecisionFlow() {
      if (state.primaryPart !== "wrist" || !WristPrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("wrist_logic") !== "legacy";
    }

    function usesBackPrecisionFlow() {
      if (state.primaryPart !== "back" || !BackPrecisionV1) return false;
      return !isLocalPreview()
        || new URLSearchParams(window.location.search).get("back_logic") !== "legacy";
    }

    function usesPrecisionFlow() {
      return usesNeckPrecisionFlow() || usesShoulderPrecisionFlow()
        || usesLowbackPrecisionFlow() || usesHipPrecisionFlow() || usesKneePrecisionFlow()
        || usesButtockPrecisionFlow() || usesThighPrecisionFlow() || usesLowerlegPrecisionFlow()
        || usesAnklePrecisionFlow() || usesSolePrecisionFlow() || usesElbowPrecisionFlow()
        || usesWristPrecisionFlow() || usesBackPrecisionFlow();
    }

    function landingSelection() {
      const params = new URLSearchParams(window.location.search);
      const normalizePartId = (id) => legacyPartAliases[id] || id;
      const requestedPart = normalizePartId(params.get("part") || "");
      const requestedParts = String(params.get("parts") || "").split(",").map(normalizePartId);
      const selectedParts = [...new Set([requestedPart, ...requestedParts].filter((id) => parts[id]))].slice(0, MAX_SELECTION);
      return {
        primaryPart: parts[requestedPart] ? requestedPart : selectedParts[0] || "",
        selectedParts
      };
    }

    function reset(options = {}) {
      const landing = options.useLandingPart ? landingSelection() : { primaryPart: "", selectedParts: [] };
      state = {
        stepIndex: 0,
        entryPart: landing.primaryPart,
        showAllParts: !landing.selectedParts.length,
        selectedParts: landing.selectedParts,
        primaryPart: landing.primaryPart,
        situations: [],
        symptoms: [],
        painLocation: "",
        timing: "",
        side: "",
        spread: "",
        adaptiveQuestion: null,
        adaptiveAnswer: "",
        latest: null,
        calculating: false,
        limitMessage: ""
      };
      lastTrackedStep = "";
      emit("diagnosis_started", { questionId: "part_select" });
    }

    function applyLocalResultPreview() {
      const params = new URLSearchParams(window.location.search);
      if (!isLocalPreview() || params.get("preview_result") !== "1" || !state.primaryPart) return false;
      const situation = situationOptionsForPart(state.primaryPart).find(([id]) => id !== UNCLEAR_SITUATION);
      const locationOption = painLocationOptionsForPart(state.primaryPart).find(([id]) => id !== UNCLEAR_LOCATION);
      if (!situation || !locationOption) return false;

      state.situations = [situation[0]];
      state.painLocation = locationOption[0];
      state.side = sideOptions[0][0];
      state.symptoms = usesPrecisionFlow() ? [] : ["heavy"];
      state.timing = usesPrecisionFlow() ? "" : timingOptions[0][0];
      state.spread = usesPrecisionFlow() ? "" : spreadOptions[0][0];
      calculate();
      state.stepIndex = currentSteps().length - 1;
      return true;
    }

    function emit(eventName, detail = {}) {
      document.dispatchEvent(new CustomEvent("hcl:diagnosis-event", { detail: { eventName, diagnosisVersion: VERSION, ...detail } }));
    }

    const label = (id) => parts[legacyPartAliases[id] || id]?.label || id;
    const optionLabel = (options, id) => options.find((item) => item[0] === id)?.[1] || id;
    const esc = (value) => String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#039;");
    const currentSteps = () => {
      const steps = state.showAllParts || !state.selectedParts.length ? ["parts"] : [];
      if (state.selectedParts.length > 1) steps.push("primary");
      if (usesBackPrecisionFlow()) {
        steps.push("precision_location", "situations", "result");
        return steps;
      }
      if (usesPrecisionFlow()) {
        steps.push("precision_location", "precision_side", "situations");
        if (state.adaptiveQuestion) steps.push("adaptive");
        steps.push("result");
        return steps;
      }
      steps.push("situations", "symptoms");
      if (needsSupplement()) steps.push("supplement");
      steps.push("result");
      return steps;
    };
    const progressSteps = () => {
      const steps = state.showAllParts || !state.selectedParts.length ? ["parts"] : [];
      if (state.selectedParts.length > 1) steps.push("primary");
      if (usesBackPrecisionFlow()) {
        steps.push("precision_location", "situations", "result");
        return steps;
      }
      if (usesPrecisionFlow()) {
        steps.push("precision_location", "precision_side", "situations");
        if (state.adaptiveQuestion) steps.push("adaptive");
        steps.push("result");
        return steps;
      }
      steps.push("situations", "symptoms", "supplement", "result");
      return steps;
    };
    const currentStepId = () => currentSteps()[state.stepIndex] || (state.selectedParts.length ? "situations" : "parts");
    const questionNumber = () => state.stepIndex + 1;
    const totalQuestions = () => progressSteps().length;
    const hasNerveFlag = () => state.symptoms.includes("numbness") || state.symptoms.includes("weakness");
    const needsSupplement = () => Boolean(state.primaryPart && state.situations.length && state.symptoms.length);
    const situationOptionsForPart = (partId) => [
      ...(partId === "back" && usesBackPrecisionFlow()
        ? BackPrecisionV1.MOVEMENTS
        : partId === "shoulder" && usesShoulderPrecisionFlow()
        ? activeShoulderPrecision().MOVEMENTS
        : partId === "elbow" && usesElbowPrecisionFlow()
        ? ElbowPrecisionV1.MOVEMENTS
        : partId === "wrist" && usesWristPrecisionFlow()
        ? WristPrecisionV1.MOVEMENTS
        : partId === "lowback" && usesLowbackPrecisionFlow()
        ? LowbackPrecisionV1.MOVEMENTS
        : partId === "hip" && usesHipPrecisionFlow()
        ? HipPrecisionV1.MOVEMENTS
        : partId === "knee" && usesKneePrecisionFlow()
        ? KneePrecisionV1.MOVEMENTS
        : partId === "buttock" && usesButtockPrecisionFlow()
        ? ButtockPrecisionV1.MOVEMENTS
        : partId === "thigh" && usesThighPrecisionFlow()
        ? ThighPrecisionV1.MOVEMENTS
        : partId === "lowerleg" && usesLowerlegPrecisionFlow()
        ? LowerlegPrecisionV1.MOVEMENTS
        : partId === "sole" && usesSolePrecisionFlow()
        ? SolePrecisionV1.MOVEMENTS
        : partId === "ankle" && usesAnklePrecisionFlow()
        ? AnklePrecisionV1.MOVEMENTS
        : partId === "neck" && usesNeckPrecisionPreview()
        ? [...NECK_PRECISION_UI_SITUATION_IDS]
          .map((id) => activeNeckPrecision().SITUATION_OPTIONS.find(([optionId]) => optionId === id))
          .filter(Boolean)
        : situationByPart[partId] || []),
      ((partId === "back" && usesBackPrecisionFlow()) || (partId === "neck" && usesNeckPrecisionFlow()) || (partId === "shoulder" && usesShoulderPrecisionFlow())
        || (partId === "lowback" && usesLowbackPrecisionFlow()) || (partId === "hip" && usesHipPrecisionFlow()))
        || (partId === "knee" && usesKneePrecisionFlow())
        || (partId === "buttock" && usesButtockPrecisionFlow())
        || (partId === "thigh" && usesThighPrecisionFlow())
        || (partId === "lowerleg" && usesLowerlegPrecisionFlow())
        || (partId === "ankle" && usesAnklePrecisionFlow())
        || (partId === "sole" && usesSolePrecisionFlow())
        || (partId === "elbow" && usesElbowPrecisionFlow())
        || (partId === "wrist" && usesWristPrecisionFlow())
        ? (partId === "back" && usesBackPrecisionFlow()
          ? [UNCLEAR_SITUATION, "分からない"] : NECK_PRECISION_UNCLEAR_SITUATION_OPTION)
        : UNCLEAR_SITUATION_OPTION
    ];
    const painLocationOptionsForPart = (partId) => [
      ...(partId === "back" && usesBackPrecisionFlow()
        ? BackPrecisionV1.LOCATIONS
        : partId === "shoulder" && usesShoulderPrecisionFlow()
        ? activeShoulderPrecision().LOCATIONS
        : partId === "elbow" && usesElbowPrecisionFlow()
        ? ElbowPrecisionV1.LOCATIONS
        : partId === "wrist" && usesWristPrecisionFlow()
        ? WristPrecisionV1.LOCATIONS
        : partId === "lowback" && usesLowbackPrecisionFlow()
        ? LowbackPrecisionV1.LOCATIONS
        : partId === "hip" && usesHipPrecisionFlow()
        ? HipPrecisionV1.LOCATIONS
        : partId === "knee" && usesKneePrecisionFlow()
        ? KneePrecisionV1.LOCATIONS
        : partId === "buttock" && usesButtockPrecisionFlow()
        ? ButtockPrecisionV1.LOCATIONS
        : partId === "thigh" && usesThighPrecisionFlow()
        ? ThighPrecisionV1.LOCATIONS
        : partId === "lowerleg" && usesLowerlegPrecisionFlow()
        ? LowerlegPrecisionV1.LOCATIONS
        : partId === "sole" && usesSolePrecisionFlow()
        ? SolePrecisionV1.LOCATIONS
        : partId === "ankle" && usesAnklePrecisionFlow()
        ? AnklePrecisionV1.LOCATIONS
        : partId === "neck" && usesNeckPrecisionPreview()
        ? activeNeckPrecision().LOCATION_OPTIONS
        : painLocationByPart[partId] || []),
      partId === "back" && usesBackPrecisionFlow()
        ? [UNCLEAR_LOCATION, "分からない"] : UNCLEAR_LOCATION_OPTION
    ];
    const selectedSituations = () => situationOptionsForPart(state.primaryPart);

    function precisionAnswers() {
      return {
        painLocation: state.painLocation,
        situations: state.situations,
        symptoms: state.symptoms,
        timing: state.timing,
        side: state.side,
        spread: state.spread
      };
    }

    function clearAdaptiveAnswer() {
      state.adaptiveQuestion = null;
      state.adaptiveAnswer = "";
    }

    function pendingAdaptiveQuestion() {
      if (neckPrecisionMode() !== "precision-v2.2" || !NeckPrecisionV22) return null;
      return NeckPrecisionV22.rank(precisionAnswers()).adaptive?.question || null;
    }

    function precisionCandidatesForState() {
      if (usesShoulderPrecisionFlow()) return activeShoulderPrecision().rank(precisionAnswers());
      if (!usesNeckPrecisionFlow()) return null;
      if (neckPrecisionMode() === "precision-v2.2" && state.adaptiveQuestion && state.adaptiveAnswer) {
        return NeckPrecisionV22.answerAdaptive(precisionAnswers(), state.adaptiveAnswer);
      }
      return activeNeckPrecision().rank(precisionAnswers());
    }

    function getPartMeta() {
      return partOrder.map((id) => {
        const parent = Object.entries(bodyPartGroups).find(([, group]) => group.detailParts.includes(id))?.[0] || "";
        return {
          id,
          label: label(id),
          parent,
          view: regionVisuals[id]?.view || "",
          questions: situationOptionsForPart(id).map(([questionId]) => questionId),
          painLocations: painLocationOptionsForPart(id).map(([locationId]) => locationId)
        };
      });
    }

    function selectableCard({ id, text, selected, disabled, name, multi = true, kindLabel = "選ぶ" }) {
      return `<button class="diagnosis-option ${selected ? "selected" : ""}" type="button" data-choice="${id}" data-name="${name}" data-multi="${multi}" aria-pressed="${selected}" ${disabled ? "disabled" : ""}>
        <span class="option-check" aria-hidden="true">${selected ? glyph("check") : ""}</span><span class="node-label">${selected ? "選択中" : esc(kindLabel)}</span><strong>${esc(text)}</strong>
      </button>`;
    }

    function hiddenAnalyticsInputs() {
      return `
        ${state.selectedParts.map((id) => `<input type="checkbox" name="selectedPart" value="${id}" checked hidden />`).join("")}
        ${state.primaryPart ? `<input type="radio" name="primaryPart" value="${state.primaryPart}" checked hidden />` : ""}
      `;
    }

    function renderProgress() {
      const steps=progressSteps().filter(key=>key!=="result");
      const current=steps.indexOf(currentStepId());
      const names={precision_location:"場所",precision_side:"左右",situations:usesBackPrecisionFlow()?"動き・場面":"動き",adaptive:"追加確認"};
      if(current<0)return "";
      return `<ol class="pathway" aria-label="質問 ${current+1} / ${steps.length}">
        ${steps.map((key,i)=>`<li ${i===current?'aria-current="step"':""} class="${i<current?"answered":""}">
          <b>${i<current?glyph("check"):i+1}</b><span>${esc(names[key]||stepLabel(key))}</span></li>`).join("")}
      </ol>`;
    }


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


    function stepLabel(id) {
      if (usesBackPrecisionFlow()) {
        return { parts: "部位", primary: "主な部位", precision_location: "詳しい場所", situations: "動き・場面", result: "結果" }[id] || id;
      }
      if (usesLowbackPrecisionFlow() || usesHipPrecisionFlow() || usesKneePrecisionFlow() || usesButtockPrecisionFlow() || usesThighPrecisionFlow() || usesLowerlegPrecisionFlow() || usesAnklePrecisionFlow() || usesSolePrecisionFlow() || usesElbowPrecisionFlow() || usesWristPrecisionFlow()) {
        return { parts: "部位", primary: "主な部位", precision_location: "詳しい場所", precision_side: "左右", situations: "動作", result: "結果" }[id] || id;
      }
      if (usesShoulderPrecisionFlow()) {
        return { parts: "部位", primary: "主な部位", precision_location: "詳しい場所", precision_side: "左右", situations: "動作", result: "結果" }[id] || id;
      }
      if (usesNeckPrecisionFlow()) {
        return { parts: "部位", primary: "主な部位", precision_location: "詳しい場所", precision_side: "左右", situations: "動作", adaptive: "追加確認", result: "結果" }[id] || id;
      }
      return { parts: "部位", primary: "主な部位", situations: "動き・場面", symptoms: "感じ方", supplement: "症状の特徴", result: "結果" }[id] || id;
    }

    function stepHeadline(id) {
      if (usesBackPrecisionFlow()) {
        return { parts: "気になる場所を選んでください", primary: "今、最も気になる場所はどこですか？",
          precision_location: "背中のどのあたりが気になりますか？",
          situations: "普段、どの動き・場面で気になりますか？" }[id] || "身体のサインをたどります";
      }
      if (usesWristPrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "手首の手のひら側・手の甲側・親指側・小指側のどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesElbowPrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "肘の前・内側・外側・後ろで、一番近い場所はどこですか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesSolePrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "足裏で気になる場所に一番近いのは？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesAnklePrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "足首の前・内側・外側・後ろのどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesLowerlegPrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "すね・ふくらはぎの前・後ろ・内側・外側のどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesThighPrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "太ももの前・後ろ・内側・外側のどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesButtockPrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "お尻の上・中央・下のどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesKneePrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "膝の前・内側・外側・後ろのどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesHipPrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "股関節の前・横・後ろ・内側のどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesLowbackPrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "腰の中央・横・骨盤の上のどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesShoulderPrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "肩の前・横・上・後ろのどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？"
        }[id] || "身体のサインをたどります";
      }
      if (usesNeckPrecisionFlow()) {
        return {
          parts: "気になる場所を選んでください",
          primary: "今、最も気になる場所はどこですか？",
          precision_location: "首の前・横・後ろのどこが気になりますか？",
          precision_side: "どちら側が気になりますか？",
          situations: "どの動きで気になりますか？",
          adaptive: state.adaptiveQuestion?.question || "もう1つだけ確認します"
        }[id] || "身体のサインをたどります";
      }
      return { parts: "気になる場所を選んでください", primary: "今、最も気になる場所はどこですか？", situations: "気になる動き・場面はどれですか？", symptoms: "感じ方や変化で、近いものはどれですか？", supplement: "症状について、あと4つ教えてください" }[id] || "身体のサインをたどります";
    }

    function stepLead(id) {
      if (usesBackPrecisionFlow()) {
        return { parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          situations: "普段の経験として当てはまるものを1〜3つ選んでください。気になる動きをその場で試す必要はありません。" }[id] || "";
      }
      if (usesWristPrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "手首や指について、当てはまる動きを1〜3つ選んでください。痛む動きを無理に試す必要はありません。"
        }[id] || "";
      }
      if (usesElbowPrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "肘について、当てはまる動きを1〜3つ選んでください。痛む動きを無理に試す必要はありません。"
        }[id] || "";
      }
      if (usesSolePrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "足裏について、当てはまる動きを1〜3つ選んでください。痛む動きを無理に試す必要はありません。"
        }[id] || "";
      }
      if (usesAnklePrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "足首について、当てはまる動きを1〜3つ選んでください。痛む動きを無理に試す必要はありません。"
        }[id] || "";
      }
      if (usesLowerlegPrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "すね・ふくらはぎについて、当てはまる動きを1〜3つ選んでください。痛む動きを無理に試す必要はありません。"
        }[id] || "";
      }
      if (usesThighPrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "太ももについて、当てはまる動きを1〜3つ選んでください。痛む動きを無理に試す必要はありません。"
        }[id] || "";
      }
      if (usesButtockPrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "お尻について、当てはまる動きを1〜3つ選んでください。痛む動きを無理に試す必要はありません。"
        }[id] || "";
      }
      if (usesKneePrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "膝について、当てはまる動きを1〜3つ選んでください。痛む動きを無理に試す必要はありません。"
        }[id] || "";
      }
      if (usesHipPrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "股関節について、当てはまる動きを1〜3つ選んでください。"
        }[id] || "";
      }
      if (usesLowbackPrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしなくても回答できます。",
          precision_side: "右・左・両側・中央から選んでください。左右だけで候補は決めません。",
          situations: "当てはまる動きを1〜3つ選んでください。ひねる方向は上半身を向ける側です。"
        }[id] || "";
      }
      if (usesShoulderPrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしない場合も回答できます。",
          precision_side: "右・左・両側・中央から、最も近いものを1つ選んでください。",
          situations: "肩について、当てはまる動きを1〜3つ選んでください。"
        }[id] || "";
      }
      if (usesNeckPrecisionFlow()) {
        return {
          parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
          primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
          precision_location: "最も近い場所を1つ選んでください。はっきりしない場合も、そのまま回答できます。",
          precision_side: "右・左・両側・中央から、最も近いものを1つ選んでください。",
          situations: "首について、当てはまる動きを1〜3つ選んでください。",
          adaptive: "当てはまるかを選ぶと、その回答を加えて候補を整理します。"
        }[id] || "";
      }
      return {
        parts: "最大3部位まで選べます。迷う時は、今いちばん気になる場所から選んでください。",
        primary: "ここで選んだ場所に合わせて、次の質問が変わります。",
        situations: `${label(state.primaryPart)}について、当てはまるものを1〜3つ選んでください。`,
        symptoms: "今の感じ方と、動いたり休んだりした後の変化から、当てはまるものを1〜3つ選んでください。",
        supplement: "気になる場所、タイミング、左右、広がりを順に確認します。場所やタイミングが曖昧な場合も、そのまま回答できます。"
      }[id] || "";
    }

    function stepHeader(id) {
      return `<div class="diagnosis-step-head" data-question="${id}">
        <p class="diagnosis-step-label">${stepLabel(id)}</p>
        <h2>${id==="precision_location" ? esc(label(state.primaryPart))+"のどこが気になりますか？" : id==="situations" && usesBackPrecisionFlow() ? "気になる動きや場面は？" : stepHeadline(id)}</h2>
        <p>${id==="precision_location"?"いちばん近い場所を1つ選んでください。":stepLead(id)}</p>
      </div>`;
    }

    function renderContext(step) {
      const selectedLabels = state.selectedParts.map(label);
      const title = step === "result" && state.primaryPart
        ? `${label(state.primaryPart)}のセルフチェック結果`
        : selectedLabels.length === 1
          ? `${selectedLabels[0]}のセルフチェック`
          : selectedLabels.length > 1
            ? `${selectedLabels.join("・")}のセルフチェック`
            : "症状のセルフチェック";
      const lead = selectedLabels.length
        ? `${selectedLabels.join("・")}を選択済みです。この内容に合わせて質問します。`
        : "気になる部位を選び、動きや感じ方について順番に確認します。";
      return `<header class="diagnosis-context">
        <p>Health Check Lab</p>
        <h1>${glyph("move")}${selectedLabels.length===1 && selectedLabels[0].length>=5 ? esc(selectedLabels[0])+"<span class=long-suffix>のセルフチェック</span>" : esc(title)}</h1>
        ${step !== "result" && step !== "parts" ? `<a class="lab-switch" href="/#body-selector">${glyph("swap")}部位を変更</a>` : ""}
        <span>${esc(step === "result" ? "回答をもとに結果を整理しました。" : lead)}</span>
      </header>`;
    }

    function selectionFeedback(items, emptyText, options = {}) {
      const labels = (items || []).filter(Boolean);
      const max = Number(options.max) || 0;
      const noun = options.noun || "選択";
      const count = max ? `${labels.length} / ${max} ${noun}` : labels.length ? `${labels.length}件${noun}` : `未${noun}`;
      return `<p class="selection-feedback" data-limit="${max}" aria-live="polite"><span>${count}</span><strong>${esc(labels.join("・") || emptyText)}</strong></p>`;
    }

    function renderParts() {
      const cards = partOrder.map((id) => {
        const selected = state.selectedParts.includes(id);
        const disabled = !selected && state.selectedParts.length >= MAX_SELECTION;
        return `<button class="body-part-card ${selected ? "selected" : ""}" type="button" data-part="${id}" aria-pressed="${selected}" ${disabled ? "disabled" : ""}>
          ${areaIcon(id)}<strong>${parts[id].label}</strong><span class="option-check" aria-hidden="true">${selected ? glyph("check") : ""}</span>
        </button>`;
      }).join("");
      return `<section class="panel diagnosis-panel">
        ${stepHeader("parts")}
        ${selectionFeedback(state.selectedParts.map(label), "気になる場所を選んでください", { max: MAX_SELECTION })}
        <div class="body-part-grid">${cards}</div>
        ${state.limitMessage ? `<p class="form-hint limit-message">${state.limitMessage}</p>` : ""}
      </section>`;
    }

    function renderPrimary() {
      return `<section class="panel diagnosis-panel">
        ${stepHeader("primary")}
        ${selectionFeedback(state.primaryPart ? [label(state.primaryPart)] : [], "主な部位を選んでください", { max: 1 })}
        <div class="diagnosis-option-grid">${state.selectedParts.map((id) => selectableCard({ id, text: label(id), selected: state.primaryPart === id, name: "primaryPart", multi: false, kindLabel: "主な部位" })).join("")}</div>
      </section>`;
    }

    function renderSituations() {
      const precision = usesPrecisionFlow();
      return `<section class="panel diagnosis-panel">
        ${stepHeader("situations")}
        ${selectionFeedback(state.situations.map((id) => optionLabel(selectedSituations(), id)), precision && !usesBackPrecisionFlow() ? "当てはまる動きを選んでください" : "当てはまる動き・場面を選んでください", { max: 3 })}
        <div class="diagnosis-option-grid answer-grid">${selectedSituations().map(([id, text]) => selectableCard({ id, text, selected: state.situations.includes(id), disabled: !state.situations.includes(id) && state.situations.length >= 3 && id !== UNCLEAR_SITUATION, name: "situations", kindLabel: precision ? "動作" : "動き・場面" })).join("")}</div>
        ${usesLowerlegPrecisionFlow() || usesAnklePrecisionFlow() ? '<p class="diagnosis-option-hint">足裏を内側・外側へ傾ける動きは、つま先の向きを変える動きではありません。</p>' : ""}
      </section>`;
    }

    function renderPrecisionLocation() {
      return `<section class="panel diagnosis-panel">
        ${stepHeader("precision_location")}
        ${selectionFeedback(state.painLocation ? [optionLabel(painLocationOptionsForPart(state.primaryPart), state.painLocation)] : [], "最も近い場所を選んでください", { max: 1, noun: "回答" })}
        <div class="diagnosis-option-grid answer-grid">${painLocationOptionsForPart(state.primaryPart).map(([id, text]) => selectableCard({ id, text, selected: state.painLocation === id, name: "painLocation", multi: false, kindLabel: "場所" })).join("")}</div>
        ${usesBackPrecisionFlow() ? '<p class="diagnosis-option-hint">背中の下側は、骨盤の上ではなく、肋骨がある範囲です。</p>' : ""}
      </section>`;
    }

    function renderPrecisionSide() {
      return `<section class="panel diagnosis-panel">
        ${stepHeader("precision_side")}
        ${selectionFeedback(state.side ? [optionLabel(sideOptions, state.side)] : [], "最も近い左右を選んでください", { max: 1, noun: "回答" })}
        <div class="diagnosis-option-grid answer-grid">${sideOptions.map(([id, text]) => selectableCard({ id, text, selected: state.side === id, name: "side", multi: false, kindLabel: "左右" })).join("")}</div>
      </section>`;
    }

    function renderAdaptiveQuestion() {
      const selected = state.adaptiveAnswer === "yes"
        ? "はい"
        : state.adaptiveAnswer === "no"
          ? "いいえ"
          : "";
      return `<section class="panel diagnosis-panel adaptive-question-panel">
        ${stepHeader("adaptive")}
        ${selectionFeedback(selected ? [selected] : [], "はい・いいえから選んでください", { max: 1, noun: "回答" })}
        <div class="diagnosis-option-grid answer-grid">
          ${selectableCard({ id: "yes", text: "はい、気になります", selected: state.adaptiveAnswer === "yes", name: "adaptiveAnswer", multi: false, kindLabel: "回答" })}
          ${selectableCard({ id: "no", text: "いいえ、気になりません", selected: state.adaptiveAnswer === "no", name: "adaptiveAnswer", multi: false, kindLabel: "回答" })}
        </div>
      </section>`;
    }

    function renderSymptoms() {
      const optionMap = new Map(symptomOptions);
      const replacesChangeChoice = (id) => id === "no_change"
        ? state.symptoms.some((selectedId) => selectedId === "better_move" || selectedId === "better_rest")
        : (id === "better_move" || id === "better_rest") && state.symptoms.includes("no_change");
      return `<section class="panel diagnosis-panel">
        ${stepHeader("symptoms")}
        ${selectionFeedback(state.symptoms.map((id) => optionLabel(symptomOptions, id)), "近い感じ方や変化を選んでください", { max: 3 })}
        <div class="diagnosis-choice-sections">${symptomDisplayGroups.map((group) => `<section class="diagnosis-choice-section"><div><h3>${group.title}</h3><p>${group.lead}</p></div><div class="diagnosis-option-grid answer-grid">${group.ids.map((id) => selectableCard({ id, text: optionMap.get(id), selected: state.symptoms.includes(id), disabled: !state.symptoms.includes(id) && state.symptoms.length >= 3 && !replacesChangeChoice(id), name: "symptoms", kindLabel: group.title === "動いたり休んだりした後の変化" ? "変化" : "感じ方" })).join("")}</div></section>`).join("")}</div>
        ${hasNerveFlag() ? `<div class="ai-caution">しびれや力の入りにくさは、筋肉だけでなく神経症状なども関係することがあります。強い症状や悪化がある場合は医療機関へ相談してください。</div>` : ""}
      </section>`;
    }

    function pillGroup(index, title, lead, name, options, selected) {
      return `<div class="supplement-group"><div class="supplement-group-heading"><span>${index} / 4</span><div><h3>${title}</h3><p>${lead}</p></div></div><div class="diagnosis-option-grid compact">${options.map(([id, text]) => selectableCard({ id, text, selected: selected === id, name, multi: false, kindLabel: "1つ選ぶ" })).join("")}</div></div>`;
    }

    function renderSupplement() {
      return `<section class="panel diagnosis-panel">
        ${stepHeader("supplement")}
        ${selectionFeedback([
          state.painLocation ? optionLabel(painLocationOptionsForPart(state.primaryPart), state.painLocation) : "",
          state.timing ? optionLabel(timingOptions, state.timing) : "",
          state.side ? optionLabel(sideOptions, state.side) : "",
          state.spread ? optionLabel(spreadOptions, state.spread) : ""
        ], "下の4問に1つずつ回答してください", { max: 4, noun: "回答" })}
        ${pillGroup(1, "気になる場所に一番近いのは？", "前・後ろ・横など、一番近い場所を選んでください。", "painLocation", painLocationOptionsForPart(state.primaryPart), state.painLocation)}
        ${pillGroup(2, "いつ気になりますか？", "動きとの関係がはっきりしなくても大丈夫です。最も近いものを選んでください。", "timing", timingOptions, state.timing)}
        ${pillGroup(3, "どちら側が気になりますか？", "右・左・両側・中央から選びます。", "side", sideOptions, state.side)}
        ${pillGroup(4, "気になる感じはどこまでありますか？", "選んだ部位だけか、周囲や腕・脚まで広がるかを選びます。", "spread", spreadOptions, state.spread)}
      </section>`;
    }

    function addScore(scoreMap, reasonMap, muscle, points, reason) {
      scoreMap.set(muscle, (scoreMap.get(muscle) || 0) + points);
      if (!reasonMap.has(muscle)) reasonMap.set(muscle, new Set());
      if (reason) reasonMap.get(muscle).add(reason);
    }

    function candidateLocationSupport(rule) {
      const option = painLocationOptionsForPart(state.primaryPart).find(([id]) => id === state.painLocation);
      const known = Boolean(option && state.painLocation !== UNCLEAR_LOCATION);
      const matched = Boolean(known && (option[2] || []).includes(rule.name));
      return { known, matched, label: option?.[1] || "" };
    }

    function candidateSupport(rule) {
      const primary = state.primaryPart;
      const primaryMatch = rule.primary.includes(primary);
      const relatedPrimary = rule.related.includes(primary);
      const secondaryParts = state.selectedParts.filter((partId) => partId !== primary && (rule.primary.includes(partId) || rule.related.includes(partId)));
      const movementEvidence = new Set([
        ...(rule.motions || []),
        ...(rule.contraction || []),
        ...(rule.stretch || [])
      ]);
      const matchedMotions = state.situations.filter((id) => movementEvidence.has(id));
      const matchedContexts = state.situations.filter((id) => (rule.bonus || []).includes(id));
      const matchedSymptoms = state.symptoms.filter((id) => RANKABLE_SYMPTOMS.has(id) && rule.symptoms.includes(id));
      const location = candidateLocationSupport(rule);
      const axes = [];
      if (primaryMatch || relatedPrimary || secondaryParts.length) axes.push("部位");
      if (location.matched) axes.push("場所");
      if (matchedMotions.length) axes.push("動き");
      if (matchedContexts.length) axes.push("場面");
      if (matchedSymptoms.length) axes.push("感じ方");
      return { primaryMatch, relatedPrimary, secondaryParts, matchedMotions, matchedContexts, matchedSymptoms, location, axes };
    }

    function candidateRelation(support) {
      if (support.axes.length >= 2) return `回答との一致：${support.axes.join("・")}`;
      if (support.axes[0] === "動き") return "動きから追加した候補";
      if (support.axes[0] === "部位") return "部位から追加した候補";
      return "回答から追加した候補";
    }

    function candidateReasons(rule, support) {
      const reasons = [];
      if (support.location.matched) reasons.push(`「${support.location.label}」という位置の回答から候補に含めています`);
      if (support.primaryMatch) reasons.push(`${label(state.primaryPart)}に関わる筋肉として候補範囲に含めています`);
      else if (support.relatedPrimary) reasons.push(`${label(state.primaryPart)}と連動する部位に関わる筋肉です`);
      else if (support.secondaryParts.length) reasons.push(`${support.secondaryParts.map(label).join("・")}とのつながりから候補に含めています`);
      support.matchedMotions.slice(0, 2).forEach((id) => reasons.push(`「${optionLabel(selectedSituations(), id)}」に関わる動きと回答が重なります`));
      support.matchedContexts.slice(0, 1).forEach((id) => reasons.push(`「${optionLabel(selectedSituations(), id)}」は場面情報として候補の順序を補助しています`));
      if (support.matchedSymptoms.length && reasons.length < 4) {
        reasons.push(`「${optionLabel(symptomOptions, support.matchedSymptoms[0])}」は候補の順序を補助する情報として使っています`);
      }
      return reasons.slice(0, 4);
    }

    function calculateLowbackPrecision() {
      const ranked = LowbackPrecisionV1.rank({
        location: state.painLocation,
        side: state.side,
        movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: VERSION,
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "lowback",
        regionLabel: label("lowback"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "腰の筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.statusReason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates,
        hasDanger: false,
        dangerSigns: [],
        care: parts.lowback.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "lowback",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.diagnosisVersion = "lowback_precision_v1";
        result.precisionData = PrecisionPersistence.serializePrecisionResult({
          bodyPart: "lowback",
          diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status,
            reason: ranked.statusReason,
            mainMuscleIds: ranked.main,
            additionalMuscleIds: ranked.trustedAdditional,
            frontierMuscleIds: ranked.unionFrontier,
            referenceMuscleIds: ranked.candidates.filter((item) => item.displayGroup === "Reference")
              .map((item) => item.muscleId)
          },
          safety: {
            numbness: null,
            weakness: null,
            limbSpread: null
          }
        });
      }
      aiHandoffContexts.set(result, { lowbackPrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateHipPrecision() {
      const ranked = HipPrecisionV1.rank({
        location: state.painLocation, side: state.side, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "hip_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "hip",
        regionLabel: label("hip"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "股関節の筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.statusReason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates,
        hasDanger: false,
        dangerSigns: [],
        care: parts.hip.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "hip",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResult({
          bodyPart: "hip", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.statusReason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            frontierMuscleIds: ranked.unionFrontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { hipPrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateKneePrecision() {
      const ranked = KneePrecisionV1.rank({
        location: state.painLocation, side: state.side, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "knee_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "knee", regionLabel: label("knee"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "膝の筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.statusReason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates,
        hasDanger: false, dangerSigns: [], care: parts.knee.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "knee",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResult({
          bodyPart: "knee", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.statusReason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            frontierMuscleIds: ranked.frontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { kneePrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateButtockPrecision() {
      const ranked = ButtockPrecisionV1.rank({
        location: state.painLocation, side: state.side, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "buttock_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "buttock", regionLabel: label("buttock"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "お尻の筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.statusReason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: [],
        hasDanger: false, dangerSigns: [], care: parts.buttock.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "buttock",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResult({
          bodyPart: "buttock", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.statusReason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            frontierMuscleIds: ranked.frontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { buttockPrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateThighPrecision() {
      const ranked = ThighPrecisionV1.rank({
        location: state.painLocation, side: state.side, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "thigh_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "thigh", regionLabel: label("thigh"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "太ももの筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.statusReason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates.map((item) => item.name),
        hasDanger: false, dangerSigns: [], care: parts.thigh.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "thigh",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResult({
          bodyPart: "thigh", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.statusReason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            frontierMuscleIds: ranked.unionFrontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { thighPrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateLowerlegPrecision() {
      const ranked = LowerlegPrecisionV1.rank({
        location: state.painLocation, side: state.side, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "lowerleg_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "lowerleg", regionLabel: label("lowerleg"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "すね・ふくらはぎの筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.reason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates.map((item) => item.name),
        hasDanger: false, dangerSigns: [], care: parts.lowerleg.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "lowerleg",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResult({
          bodyPart: "lowerleg", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.reason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            frontierMuscleIds: ranked.frontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { lowerlegPrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateAnklePrecision() {
      const ranked = AnklePrecisionV1.rank({
        location: state.painLocation, side: state.side, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "ankle_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "ankle", regionLabel: label("ankle"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "足首の筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.reason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates.map((item) => item.name),
        hasDanger: false, dangerSigns: [], care: parts.ankle.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "ankle",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResult({
          bodyPart: "ankle", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.reason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            frontierMuscleIds: ranked.frontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { anklePrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateSolePrecision() {
      const ranked = SolePrecisionV1.rank({
        location: state.painLocation, side: state.side, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "sole_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "sole", regionLabel: label("sole"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "足裏の筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.reason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates.map((item) => item.name),
        hasDanger: false, dangerSigns: [], care: parts.sole.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "sole",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResultV2({
          bodyPart: "sole", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.reason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            relatedMuscleIds: ranked.related,
            frontierMuscleIds: ranked.frontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { solePrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateElbowPrecision() {
      const ranked = ElbowPrecisionV1.rank({
        location: state.painLocation, side: state.side, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "elbow_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "elbow", regionLabel: label("elbow"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "肘の筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.reason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates.map((item) => item.name),
        hasDanger: false, dangerSigns: [], care: parts.elbow.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "elbow",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResultV2({
          bodyPart: "elbow", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.reason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            relatedMuscleIds: ranked.related,
            frontierMuscleIds: ranked.frontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { elbowPrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateWristPrecision() {
      const ranked = WristPrecisionV1.rank({
        location: state.painLocation, side: state.side, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "wrist_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "wrist", regionLabel: label("wrist"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "手首の筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.reason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates.map((item) => item.name),
        hasDanger: false, dangerSigns: [], care: parts.wrist.care,
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "wrist",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: state.side, spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResultV2({
          bodyPart: "wrist", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: state.side, movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.reason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            relatedMuscleIds: ranked.related,
            frontierMuscleIds: ranked.frontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { wristPrecision: ranked });
      state.latest = result;
      return result;
    }

    function calculateBackPrecision() {
      const ranked = BackPrecisionV1.rank({
        location: state.painLocation, movements: state.situations
      });
      const result = {
        module: "BodyCheck",
        diagnosisVersion: "back_precision_v1",
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}`,
        savedAt: new Date().toISOString(),
        regionId: "back", regionLabel: label("back"),
        selectedParts: state.selectedParts.map(label),
        bodyType: "背中の筋肉候補を整理",
        topMuscles: ranked.candidates,
        candidateLogicVersion: ranked.version,
        candidateStatus: ranked.status,
        candidateStatusReason: ranked.reason,
        candidateTopTie: ranked.topTie,
        candidateSourceOrderUsedForTop1: false,
        candidateReferenceMuscles: ranked.referenceCandidates.map((item) => item.name),
        hasDanger: false, dangerSigns: [], care: [],
        answers: {
          selectedParts: [...state.selectedParts], primaryPart: "back",
          situations: [...state.situations], symptoms: [],
          painLocation: state.painLocation, timing: "", side: "unknown", spread: ""
        }
      };
      if (PrecisionPersistence) {
        result.precisionData = PrecisionPersistence.serializePrecisionResultV2({
          bodyPart: "back", diagnosisVersion: result.diagnosisVersion,
          answers: { location: state.painLocation, side: "unknown", movements: state.situations },
          result: {
            status: ranked.status, reason: ranked.reason,
            mainMuscleIds: ranked.main, additionalMuscleIds: ranked.additional,
            relatedMuscleIds: ranked.related,
            frontierMuscleIds: ranked.frontier, referenceMuscleIds: ranked.reference
          },
          safety: { numbness: null, weakness: null, limbSpread: null }
        });
      }
      aiHandoffContexts.set(result, { backPrecision: ranked });
      state.latest = result;
      return result;
    }

    // Final decision after the part-specific model. This pass cannot add
    // questions or promote an inconclusive result.
    function assessMotionConsistency(result) {
      const context = aiHandoffContexts.get(result);
      const part = result.regionId;
      const fixed = context?.[part + "Precision"];
      const answers = motionRows(result).map(([id]) => id);
      const provisional = result.topMuscles[initialCandidateIndex(result)];
      const rows = result.topMuscles.map(raw => {
        const details = fixed?.evidence?.[raw.muscleId];
        const model = (part === "neck" ? context?.candidates : fixed?.candidates)?.find(c=>c.muscleId===raw.muscleId);
        const matched = new Set(raw.matchedMotions || []);
        const reference = [], weak = [], active = [];
        for (const key of answers) {
          const evidence = (model?.positiveEvidence || model?.evidence)?.find(e=>e.motion===key);
          if (raw.displayGroup==="Reference" || raw.displayGroup==="Related") continue;
          if (!matched.has(key)) continue;
          if (evidence?.confidence==="REVIEW" || details?.confidence==="REVIEW" ||
              details?.review?.includes(key) || details?.reviewMovements?.includes(key) || details?.weak?.includes(key) || details?.references?.includes(key) || details?.reference?.includes(key)) {
            weak.push(key);
          } else if (evidence?.relation==="stretch" || details?.stretch?.includes(key)) {
            reference.push(key);
          } else {
            active.push(key);
          }
        }
        // Use original neck model weights exactly once for each active direction.
        // Do not call the adaptive question selector a second time.
        const neckScore = part === "neck" ? NeckPrecisionV22.movementScore(
          (model?.positiveEvidence || []).filter(e=>active.includes(e.motion)).map(e=>({
            points: NeckPrecisionV22.DEFAULT_CONFIG.relationPoints[e.relation] || 0
          })), NeckPrecisionV22.DEFAULT_CONFIG) : null;
        const main = ["Main","primary_evidence","secondary_evidence"].includes(raw.displayGroup);
        return {raw, main, active, weak, reference, neckScore};
      });
      const supported = rows.filter(r=>r.active.length && !r.raw.folded);
      const main = supported.filter(r=>r.main);
      const original = rows.find(r=>r.raw===provisional);
      const initialIds = fixed?.top || fixed?.frontier || fixed?.unionFrontier;
      let leaders = result.candidateStatus==="ranked" ? main.filter(r=>r===original) :
        result.candidateStatus==="tied" ? supported.filter(r=>initialIds?.length ? initialIds.includes(r.raw.muscleId) : r.raw.rank===1 || (part==="shoulder" && result.candidateStatusReason==="cross_group_equal_evidence" && r.raw.score===original?.raw.score)) : [];
      let status = result.candidateStatus;
      let rule = "";
      function hold(reason) { status="insufficient"; rule=reason; leaders=[]; }
      const unclear = result.answers.painLocation===UNCLEAR_LOCATION || !answers.length;
      if (result.hasDanger) hold("safety");
      else if (unclear) hold("unclear");
      else if (part==="back" && answers.includes("deep_breath")) hold("breathing");
      else if (status==="ranked") {
        if (!original?.active.length || !original.main) hold("weak");
        else if (part==="neck") {
          const best = Math.max(...main.map(r=>r.neckScore));
          const same = main.filter(r=>r.neckScore===best);
          if (original.raw.displayGroup==="secondary_evidence") hold("nearby");
          else if (!same.includes(original)) hold("unstable");
          else if (same.length>1) { status="tied"; leaders=same; rule="active_tie"; }
          else if (original.active.every(key => {
            const kind = context.candidates.find(c=>c.muscleId===original.raw.muscleId)?.positiveEvidence.find(e=>e.motion===key)?.relation;
            return kind==="secondary" || kind==="shared";
          })) hold("weak");
        }
        if (status==="ranked") {
          const gaps = answers.filter(k=>!original.active.includes(k));
          if (gaps.some(k=>supported.some(row=>row.active.includes(k)))) hold("different_motions");
          else if (gaps.length) hold("partial");
        }
      }
      if (status==="tied" && leaders.length<2) hold("weak");
      if (status==="tied") {
        const missing=answers.filter(k=>leaders.every(r=>!r.active.includes(k)));
        if (missing.some(k=>supported.some(row=>row.active.includes(k)))) hold("different_motions");
        else if (missing.length) hold("partial");
      }
      // Keep references distinct in the calculation, including for copy and history.
      // Give the first comparison to the two entries which explain the
      // most distinct selected movements. This is not a diagnostic rank.
      const focus = original && main.includes(original) ? [original] : [];
      const bins = [leaders,focus,main,supported,rows];
      const ordered = [...new Set(bins.flat())];
      if (rule==="different_motions" && supported.length>1) {
        let best=-1, pick=[];
        for (let i=0;i<ordered.length;i++) for (let j=i+1;j<ordered.length;j++){
          const a=ordered[i],b=ordered[j];
          if(!supported.includes(a)||!supported.includes(b)) continue;
          const cover = new Set([...a.active,...b.active]).size;
          if(cover>best){ best=cover;pick=[a,b]; }
        }
        ordered.splice(0,ordered.length,...new Set([...pick,...ordered]));
      }
      const sorted = ordered.map(r=>{
        const item={...r.raw};
        item.matchedMotions=[];
        if (!["Reference","Related"].includes(item.displayGroup)) {
          item.matchedMotions=r.active;
          if (!r.active.length) {
            item.displayGroup="Related";
            item.isAdditionalCandidate=false;
            item.supportAxes=[];
          }
        }
        item.reviewMotions=r.weak;
        item.stretchMotions=r.reference;
        item.rank=leaders.includes(r) ? 1 : null;
        item.tiedAtRank=status==="tied" && leaders.includes(r);
        if (part==="neck") item.score=r.neckScore;
        item.reasons = item.matchedMotions.map(key=>optionLabel(situationOptionsForPart(part),key));
        return item;
      });
      result.topMuscles = sorted;
      result.candidateMuscles = ["safety","unclear","breathing"].includes(rule) ? [] : sorted.filter(m=>m.matchedMotions.length).map(m=>m.name);
      result.candidateStatus=status;
      result.candidateTopTie=status==="tied";
      result.candidateStatusReason=rule || result.candidateStatusReason;
      result.assessment={
        version:"motion-consistency-1", rule,
        leadId:status==="ranked" ? leaders[0]?.raw.muscleId || null : null,
        matched: answers.filter(k=>supported.some(r=>r.active.includes(k))),
        unmatched: answers.filter(k=>!supported.some(r=>r.active.includes(k)))
      };
      return result;
    }

    function calculate() {
      const result = calculateByPart();
      if (!aiHandoffContexts.has(result)) return result;
      return assessMotionConsistency(result);
    }


    function calculateByPart() {
      if (usesBackPrecisionFlow()) return calculateBackPrecision();
      if (usesWristPrecisionFlow()) return calculateWristPrecision();
      if (usesElbowPrecisionFlow()) return calculateElbowPrecision();
      if (usesLowbackPrecisionFlow()) return calculateLowbackPrecision();
      if (usesHipPrecisionFlow()) return calculateHipPrecision();
      if (usesKneePrecisionFlow()) return calculateKneePrecision();
      if (usesButtockPrecisionFlow()) return calculateButtockPrecision();
      if (usesThighPrecisionFlow()) return calculateThighPrecision();
      if (usesLowerlegPrecisionFlow()) return calculateLowerlegPrecision();
      if (usesAnklePrecisionFlow()) return calculateAnklePrecision();
      if (usesSolePrecisionFlow()) return calculateSolePrecision();
      const scores = new Map();
      const candidateScores = new Map();
      const reasons = new Map();
      const primary = state.primaryPart;
      const selectedSet = new Set(state.selectedParts);
      const addCandidateScore = (muscle, points) => candidateScores.set(muscle, (candidateScores.get(muscle) || 0) + points);

      muscleRules.forEach((rule) => {
        let matched = 0;
        let candidateMatched = 0;
        if (rule.primary.includes(primary)) {
          addScore(scores, reasons, rule.name, 26, `${label(primary)}が主な部位として選ばれています`);
          addCandidateScore(rule.name, 26);
          matched += 1;
          candidateMatched += 1;
        }
        state.selectedParts.forEach((partId) => {
          if (partId !== primary && (rule.primary.includes(partId) || rule.related.includes(partId))) {
            addScore(scores, reasons, rule.name, 7, `${label(partId)}にも気になる反応があります`);
            addCandidateScore(rule.name, 7);
            matched += 1;
            candidateMatched += 1;
          }
        });
        state.situations.forEach((id) => {
          if (rule.motions.includes(id)) {
            addScore(scores, reasons, rule.name, 12, `${optionLabel(selectedSituations(), id)}で負担が増えやすい傾向があります`);
            addCandidateScore(rule.name, 12);
            matched += 1;
            candidateMatched += 1;
          }
          if (rule.contraction?.includes(id)) {
            addScore(scores, reasons, rule.name, 5, "筋肉を使う動作で反応しやすい回答です");
            addCandidateScore(rule.name, 5);
            candidateMatched += 1;
          }
          if (rule.stretch?.includes(id)) {
            addScore(scores, reasons, rule.name, 5, "筋肉が伸ばされる動作で反応しやすい回答です");
            addCandidateScore(rule.name, 5);
            candidateMatched += 1;
          }
          if (rule.bonus?.includes(id)) {
            addScore(scores, reasons, rule.name, 4, "日常負荷の特徴と重なります");
            addCandidateScore(rule.name, 3);
            candidateMatched += 1;
          }
        });
        state.symptoms.forEach((id) => {
          if (rule.symptoms.includes(id)) {
            addScore(scores, reasons, rule.name, 8, `${optionLabel(symptomOptions, id)}という症状の性質と合います`);
            matched += 1;
            if (RANKABLE_SYMPTOMS.has(id)) {
              addCandidateScore(rule.name, 4);
              candidateMatched += 1;
            }
          }
        });
        const location = candidateLocationSupport(rule);
        if (location.known) addCandidateScore(rule.name, location.matched ? 8 : -4);
        if (state.timing === "start" && ["腸腰筋", "大臀筋", "中臀筋", "短趾屈筋", "母趾外転筋", "前脛骨筋"].includes(rule.name)) addScore(scores, reasons, rule.name, 4, "動き始めの反応が候補に影響します");
        if (state.timing === "end" && ["棘上筋", "多裂筋", "大腿四頭筋", "腓腹筋"].includes(rule.name)) addScore(scores, reasons, rule.name, 4, "最後まで動かした時の反応が候補に影響します");
        if (state.spread === "near" && rule.related.some((id) => selectedSet.has(id))) addScore(scores, reasons, rule.name, 5, "近くの部位まで広がる回答と関連します");
        if (state.spread === "limb" && ["斜角筋", "梨状筋", "腰方形筋"].includes(rule.name)) addScore(scores, reasons, rule.name, 5, "腕や脚まで広がる回答では注意して見ます");
        if (matched === 0) addScore(scores, reasons, rule.name, -8, "");
        if (candidateMatched === 0) addCandidateScore(rule.name, -8);
      });

      const selectedLocation = painLocationOptionsForPart(primary).find(([id]) => id === state.painLocation);
      const locationKnown = Boolean(selectedLocation && state.painLocation !== UNCLEAR_LOCATION);
      const allowedCandidateNames = new Set(locationKnown
        ? selectedLocation[2] || []
        : muscleRules.filter((rule) => rule.primary.includes(primary)).map((rule) => rule.name));
      const candidateEntries = muscleRules
        .map((rule, sourceIndex) => {
          const score = candidateScores.get(rule.name) || 0;
          const support = candidateSupport(rule);
          return { rule, sourceIndex, score, support };
        })
        .filter(({ rule, support }) => support.primaryMatch && allowedCandidateNames.has(rule.name));
      const hasConcreteSituation = state.situations.some((id) => id !== UNCLEAR_SITUATION);
      const answerMatchedEntries = candidateEntries.filter(({ support }) => support.matchedMotions.length || support.matchedContexts.length);
      const rankedCandidateEntries = hasConcreteSituation && answerMatchedEntries.length ? answerMatchedEntries : candidateEntries;
      const topMuscles = rankedCandidateEntries
        .sort((a, b) => Number(b.support.primaryMatch) - Number(a.support.primaryMatch)
          || Number(b.support.location.matched) - Number(a.support.location.matched)
          || b.support.matchedMotions.length - a.support.matchedMotions.length
          || b.score - a.score
          || b.support.matchedContexts.length - a.support.matchedContexts.length
          || b.support.matchedSymptoms.length - a.support.matchedSymptoms.length
          || a.sourceIndex - b.sourceIndex)
        .slice(0, 5)
        .map(({ rule, score, support }) => ({
          name: rule.name,
          score: Math.round(score),
          relation: candidateRelation(support),
          reasons: candidateReasons(rule, support),
          matchedMotions: support.matchedMotions,
          matchedContexts: support.matchedContexts,
          matchedSymptoms: support.matchedSymptoms,
          locationKnown: support.location.known,
          locationMatched: support.location.matched,
          painLocationLabel: support.location.label,
          supportAxes: support.axes
        }));

      if (!topMuscles.length) {
        muscleRules.filter((rule) => rule.primary.includes(primary) && allowedCandidateNames.has(rule.name)).slice(0, 5).forEach((rule, index) => {
          const support = candidateSupport(rule);
          topMuscles.push({ name: rule.name, score: 10 - index, relation: candidateRelation(support), reasons: candidateReasons(rule, support), matchedMotions: [], matchedContexts: [], matchedSymptoms: [], locationKnown: support.location.known, locationMatched: support.location.matched, painLocationLabel: support.location.label, supportAxes: support.axes });
        });
      }

      const precisionCandidates = usesShoulderPrecisionFlow()
        ? precisionCandidatesForState()
        : primary === "neck" && usesNeckPrecisionPreview()
        ? precisionCandidatesForState()
        : null;
      if (precisionCandidates) {
        topMuscles.splice(0, topMuscles.length, ...precisionCandidates.candidates.map((item) => ({
          name: item.name,
          muscleId: item.muscleId,
          ...(usesShoulderPrecisionFlow() ? { imageId: item.imageId || item.name } : {}),
          model3dId: item.model3dId,
          score: item.score,
          rank: item.rank,
          tiedAtRank: item.tiedAtRank,
          displayGroup: item.displayGroup || "",
          isAdditionalCandidate: Boolean(item.isAdditionalCandidate),
          relation: item.relation,
          reasons: item.reasons,
          matchedMotions: item.matchedMotions,
          matchedContexts: [],
          matchedSymptoms: [],
          locationKnown: item.locationKnown,
          locationMatched: item.locationMatched,
          painLocationLabel: item.painLocationLabel,
          supportAxes: item.supportAxes
        })));
      }

      const effectiveSituations = precisionCandidates?.adaptive?.effectiveSituations || state.situations;
      const legacyTopScore = muscleRules.filter((rule) => !rule.expanded).reduce((max, rule) => Math.max(max, scores.get(rule.name) || 0), 10);
      const scoredSituationCount = state.situations.filter((id) => id !== UNCLEAR_SITUATION).length;
      const burdenScore = Math.min(100, Math.max(10, Math.round(legacyTopScore + scoredSituationCount * 8 + state.symptoms.length * 7 + (hasNerveFlag() ? 12 : 0))));
      const painMotionScore = state.symptoms.includes("sharp") ? 10 : state.symptoms.includes("heavy") ? 6 : 0;
      const limitedScore = state.symptoms.includes("limited") || state.symptoms.includes("catching") || state.symptoms.includes("weakness") ? 10 : 0;
      const stiffnessScore = state.symptoms.includes("tight") || state.symptoms.includes("heavy") ? 10 : 0;
      const hasDanger = hasNerveFlag();
      const bodyType = hasDanger ? "神経症状も確認したいタイプ" : `${label(primary)}中心の筋肉負担タイプ`;
      const result = {
        module: "BodyCheck",
        diagnosisVersion: VERSION,
        diagnosisId: Platform?.createId("diagnosis") || `diagnosis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`,
        savedAt: new Date().toISOString(),
        regionId: primary,
        regionLabel: label(primary),
        selectedParts: state.selectedParts.map(label),
        conditionLevel: burdenScore >= 75 ? 2 : burdenScore >= 45 ? 3 : 4,
        levelLabel: burdenScore >= 75 ? "高負担" : burdenScore >= 45 ? "中負担" : "軽負担",
        postureDamage: burdenScore,
        muscleAge: Math.min(85, Math.max(20, 24 + Math.round(burdenScore / 3))),
        futureRisk: hasDanger ? "医療相談も検討" : burdenScore >= 75 ? "高め" : burdenScore >= 45 ? "中程度" : "低め",
        painScore: painMotionScore,
        painMotionScore,
        limitedScore,
        stiffnessScore,
        totalScore: burdenScore,
        hasDanger,
        dangerSigns: hasDanger ? state.symptoms.filter((id) => ["numbness", "weakness"].includes(id)).map((id) => optionLabel(symptomOptions, id)) : [],
        bodyType,
        topMuscles,
        candidateLogicVersion: precisionCandidates?.version || VERSION,
        candidateStatus: precisionCandidates?.status || "legacy",
        candidateStatusReason: precisionCandidates?.statusReason || "",
        candidateTopTie: Boolean(precisionCandidates?.topTie),
        candidateSourceOrderUsedForTop1: Boolean(precisionCandidates?.sourceOrderUsedForTop1),
        candidateInsufficientReason: precisionCandidates?.insufficientReason || "",
        candidateReferenceMuscles: (precisionCandidates?.referenceCandidates || []).map((item) => typeof item === "string" ? item : item.name),
        ...(usesShoulderPrecisionFlow() ? {
          candidateAdditionalMuscles: (precisionCandidates?.additionalCandidates || [])
            .map((id) => activeShoulderPrecision().MASTER.find((item) => item.muscleId === id)?.displayName).filter(Boolean)
        } : {}),
        care: parts[primary].care,
        duration: state.timing || "unknown",
        durationLabel: state.timing ? optionLabel(timingOptions, state.timing) : "未選択",
        lifestyleTags: [primary, ...effectiveSituations, ...state.symptoms],
        motionResults: effectiveSituations.map((id) => ({ part: label(primary), label: optionLabel(selectedSituations(), id), answer: state.symptoms.map((symptom) => optionLabel(symptomOptions, symptom)).join(" / "), score: 1 })),
        lead: "",
        shareText: "",
        autoSaved: false,
        answers: {
          selectedParts: state.selectedParts,
          primaryPart: primary,
          situations: effectiveSituations,
          symptoms: state.symptoms,
          painLocation: state.painLocation,
          timing: state.timing,
          side: state.side,
          spread: state.spread
        }
      };
      if (precisionCandidates?.version === "neck-precision-v2.2-local-hypothesis") {
        const compactCandidate = (item) => ({
          muscleId: item.muscleId,
          name: item.name,
          rank: item.rank,
          tiedAtRank: Boolean(item.tiedAtRank),
          displayGroup: item.displayGroup || "",
          isAdditionalCandidate: Boolean(item.isAdditionalCandidate),
          locationEligibility: item.locationEligibility || "",
          positiveEvidence: (item.positiveEvidence || []).map(({ motion, relation }) => ({ motion, relation }))
        });
        aiHandoffContexts.set(result, {
          selectedSituations: [...state.situations],
          candidates: (precisionCandidates.candidates || []).map(compactCandidate),
          referenceCandidates: (precisionCandidates.referenceCandidates || []).map(compactCandidate),
          insufficientReason: precisionCandidates.insufficientReason || "",
          adaptive: precisionCandidates.adaptive?.answered
            ? {
                question: precisionCandidates.adaptive.question?.question || "",
                movement: precisionCandidates.adaptive.question?.movement || "",
                answer: precisionCandidates.adaptive.answer || state.adaptiveAnswer || "",
                evidenceAdded: Boolean(precisionCandidates.adaptive.evidenceAdded)
              }
            : null
        });
      } else if (precisionCandidates?.version === "shoulder-precision-v1.2-local-hypothesis") {
        aiHandoffContexts.set(result, {
          shoulderPrecision: precisionCandidates,
          selectedSituations: [...state.situations]
        });
      }
      result.lead = hasDanger
        ? "しびれや力の入りにくさが選ばれています。筋肉の負担だけでなく、神経症状なども含めて確認してください。"
        : `${label(primary)}を中心に、気になる位置・動作・症状の組み合わせから筋肉候補を整理しました。`;
      result.shareText = ["Health Check Lab / 全身筋肉チェック", `主な部位：${result.regionLabel}`, `気になる場所：${result.selectedParts.join(" / ")}`, `詳しい位置：${optionLabel(painLocationOptionsForPart(primary), state.painLocation) || "未選択"}`, `候補：${topMuscles.map((item) => item.name).join(" / ")}`, "※医療診断ではなくセルフチェックの参考情報です"].join("\n");
      state.latest = result;
      return result;
    }

    function localRecords() {
      if (Platform) return Platform.readRecords(localStorage, STORAGE_KEY);
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
    }
    function saveLocal(result) {
      if (Platform) return Platform.upsertRecord(localStorage, STORAGE_KEY, result);
      const records = localRecords(); records.push(result); localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(-300))); return records;
    }
    // Results are saved locally without server submission or
    // device identifiers. Save only with the visible, explicit local action.
    function saveAgain() {
      const current=state.latest;
      if (!current) return;
      emit("diagnosis_save_click");
      try {
        saveLocal({
          diagnosisId:current.diagnosisId, savedAt:current.savedAt,
          regionId:current.regionId, regionLabel:current.regionLabel,
          answers:{side:current.answers.side,painLocation:current.answers.painLocation,
            situations:[...current.answers.situations]},
          candidateStatus:current.candidateStatus, reviewTitle:reviewHeadline(current)[0],
          assessment:current.assessment,
          candidateMuscles:current.candidateMuscles || []
        });
        emit("diagnosis_save_complete");
        refreshRecordExperience(current);
        const note=$("#saveStatus");
        if (note) {note.hidden=false;note.textContent="この端末に記録しました。";}
      } catch {
        const note=$("#saveStatus");
        if (note) {note.hidden=false;note.textContent="この端末には記録できませんでした。";}
      }
    }


    function formatRecordDate(value) {
      const date = new Date(value || Date.now());
      if (Number.isNaN(date.getTime())) return "日時不明";
      return new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "short", day: "numeric" }).format(date);
    }

    function movementLabels(result) {
      const options = situationOptionsForPart(result.regionId);
      return (result.answers?.situations || []).map((id) => optionLabel(options, id));
    }

    function muscleSummary(item, result) {
      const answerAxes = (item.supportAxes || []).filter((axis) => axis !== "部位");
      if (answerAxes.length) return `${answerAxes.join("・")}が手がかり`;
      return `${result.regionLabel}に関わる候補筋`;
    }

    // The engines keep their own stable order for persistence. It may be by ID.
    // Only select a visible Main member of the actual frontier, never a reference.
    function initialCandidateIndex(result) {
      if(result.assessment) return 0;
      if (!["ranked", "tied"].includes(result.candidateStatus)) return 0;
      const ranked = aiHandoffContexts.get(result)?.[result.regionId + "Precision"];
      const ids = ranked?.top || ranked?.frontier || ranked?.unionFrontier;
      if (!ids?.length) return 0; // Neck and shoulder already have explicit ranks.
      const index = result.topMuscles.findIndex(item =>
        item.displayGroup === "Main" && !item.folded && ids.includes(item.muscleId));
      return index < 0 ? 0 : index;
    }

    // Describe each selected motion separately. Never infer a match from the
    // number of answers, the user's side, or a nearby muscle's reference tag.
    function motionLink(result, item, id) {
      if (!item.matchedMotions?.includes(id) || ["Reference","Related"].includes(item.displayGroup)) return "";
      const context = aiHandoffContexts.get(result);
      const fixed = context?.[result.regionId + "Precision"];
      const pool = result.regionId === "neck" ? context?.candidates : fixed?.candidates;
      const row = pool?.find(entry => entry.muscleId === item.muscleId);
      const evidence = (row?.positiveEvidence || row?.evidence)?.find(entry => entry.motion === id);
      if (evidence?.relation === "stretch") return "伸ばされる方向";
      if (evidence?.confidence === "REVIEW") return "参考の動き";
      if (evidence?.relation === "secondary") return "補助的な関係";
      if (evidence?.relation === "primary") return "主な働き";
      if (result.regionId === "knee") {
        const axis = KneePrecisionV1?.MOVEMENT_AXIS?.[id];
        const detail = fixed?.evidence?.[item.muscleId];
        if (detail?.confidence === "REVIEW") return "参考の動き";
        const level = detail?.vector?.[axis];
        if (level === 2) return "主な働き";
        if (level === 1) return "補助的な関係";
      }
      return "動きに関係";
    }

    function motionRows(result) {
      const answers = result.answers?.situations || [];
      return situationOptionsForPart(result.regionId).filter(([id]) =>
        id !== UNCLEAR_SITUATION && answers.includes(id));
    }

    function motionClues(result, item) {
      return motionRows(result).flatMap(([id, text]) => {
        const link = motionLink(result, item, id);
        if (!link) return [];
        const label = link === "伸ばされる方向" ? "伸び" : link === "補助的な関係" ? "補助" : "動き";
        return [{label, text: text + (link === "動きに関係" ? "に関わる" : " · " + link)}];
      });
    }

    function comparableRows(result) {
      if (result.hasDanger || !window.HealthCheckAtlas?.comparisonViews ||
        result.answers?.painLocation === UNCLEAR_LOCATION || !motionRows(result).length) return [];
      const ranked = aiHandoffContexts.get(result)?.[result.regionId + "Precision"];
      const leaders = result.assessment ? result.topMuscles.filter(m=>m.rank===1).map(m=>m.muscleId) : ranked?.top || ranked?.frontier || ranked?.unionFrontier || [];
      const rows = result.topMuscles.filter(item => !item.folded && item.muscleId &&
        !["Related","Reference"].includes(item.displayGroup) && item.matchedMotions?.length)
        .map(item => ({item, views: window.HealthCheckAtlas.comparisonViews(result.regionId, item.muscleId)}))
        .filter(row => row.views.length);
      if (result.candidateStatus === "tied" && leaders.length) {
        rows.sort((a, b) => Number(leaders.includes(b.item.muscleId)) - Number(leaders.includes(a.item.muscleId)));
      }
      const focus = rows.findIndex(row => row.item === result.topMuscles[initialCandidateIndex(result)]);
      if (focus > 0) rows.unshift(rows.splice(focus, 1)[0]);
      return rows;
    }

    function comparisonContent(result, rows, left, right) {
      const pair = [rows[left], rows[right]];
      const movements = motionRows(result);
      // Prefer a common viewing angle when one exists. The figures may use different scales.
      const sharedView = pair[0].views.find(a => pair[1].views.some(b => b.angle === a.angle));
      const views = [sharedView || pair[0].views[0],
        pair[1].views.find(b => b.angle === sharedView?.angle) || pair[1].views[0]];
      const figures = pair.map(({item}, i) => {
        const view = views[i];
        const group = item.displayGroup === "Additional" || item.isAdditionalCandidate ? "追加候補" : "候補";
        return `<div class="pair-muscle"><span>${group}</span><strong>${esc(item.name)}</strong>
          <button type="button" data-open-atlas="${view.id}" data-view="${view.cell}" aria-label="${esc(view.title)}を拡大">
            <img loading="lazy" width="750" height="840" src="/anatomy-45/im${view.id}.webp" style="object-position:${view.position}% 50%" alt="${esc(view.title)}">
            <span aria-hidden="true">＋</span>
          </button>
          <small>${esc(view.title.startsWith(item.name+"｜")?view.title.slice(item.name.length+1):view.title)}</small></div>`;
      }).join("");
      const lines = movements.map(([id, label]) => ({label, links: pair.map(({item}) => motionLink(result,item,id))}));
      // Lead with the motions that distinguish the two choices. An unused motion
      // stays in the answer summary and is not presented as negative evidence.
      const active = lines.filter(line => line.links.some(Boolean));
      const unused = lines.filter(line => !line.links.some(Boolean)).map(line => "「" + line.label + "」");
      const different = active.find(line => line.links[0] !== line.links[1]);
      const same = active.find(line => line.links[0] === line.links[1]);
      const names = pair.map(row => row.item.name);
      let message = "図の緑色の部分を見比べてみましょう。";
      if (different) {
        const {label, links} = different;
        if (links.includes("参考の動き")) {
          message = `「${different.label}」について、${names[links.indexOf("参考の動き")]}との関係は参考情報です。`;
        } else if (links.includes("")) {
          const i = links[0] ? 0 : 1;
          message = `「${label}」を手がかりにしたのは、この2つのうち${names[i]}です。`;
        } else if (links.includes("主な働き") && links.includes("補助的な関係")) {
          const i = links.indexOf("主な働き");
          message = `「${label}」では、${names[i]}が主に働き、${names[1-i]}がその動きを助けます。`;
        } else if (links.includes("伸ばされる方向")) {
          const i = links.indexOf("伸ばされる方向");
          message = `「${label}」では、${names[i]}は伸ばされる側、${names[1-i]}は動きに関わる側として示しています。`;
        } else {
          message = `「${label}」は両方の手がかりです。表はそれぞれの動きとの関係を示しています。`;
        }
      } else if (same) {
        message = `「${same.label}」は両方に共通する手がかりです。緑色の部分が体のどこにあるか、見比べてみましょう。`;
      }
      return `<div class="pair-figures">${figures}</div>
        <div class="pair-lines">${active.map(({label,links})=>`<div class="pair-line">
          <strong>${esc(label)}</strong>
          ${links.map((link,i)=>`<span class="${link ? "has-link" : ""}"><span class="lab-sr">${esc(pair[i].item.name)}　</span>${link || "—"}</span>`).join("")}
        </div>`).join("")}</div>
        <p class="pair-note">${esc(message)}</p>
        <small>図は代表例です。向きや縮尺が異なる場合があります。${unused.length ? esc(unused.join("・") + "は、この2つの比較には使っていません。") : ""}${active.some(line => line.links.includes("")) ? "「—」は今回の判定で手がかりに使わなかった動きです。" : ""}</small>`;
    }

    function renderComparison(result) {
      const rows = comparableRows(result);
      if (rows.length < 2) return "";
      const select = i => `<label><span>${esc(rows[i].item.name)}</span>${glyph("down")}<select aria-label="${i ? "右の図" : "左の図"}" data-pair-side="${i}">${rows.map(({item},index)=>
        `<option value="${index}"${index === i ? " selected" : ""}>${esc(item.name)}</option>`).join("")}</select></label>`;
      return `<section id="motionPair" tabindex="-1" aria-labelledby="pairTitle">
        
        ${rows.length > 2 ? `<div class="pair-controls">${select(0)}${select(1)}</div>` : ""}
        <div class="pair-body" aria-live="polite">${comparisonContent(result,rows,0,1)}</div>
      </section>`;
    }

    function bindComparison() {
      const panel = $("#motionPair");
      if (!panel || !state.latest) return;
      const result = state.latest;
      const rows = comparableRows(result);
      const pair = [0,1];
      const selects = Array.from(panel.querySelectorAll("[data-pair-side]"));
      selects.forEach((select,i) => select.addEventListener("change", () => {
        const chosen = Number(select.value);
        if (!rows[chosen]) return;
        if (chosen === pair[1-i]) {
          pair[1-i] = pair[i];
          selects[1-i].value = String(pair[1-i]);
        }
        pair[i] = chosen;
        selects.forEach((el,j)=>{el.parentElement.querySelector("span").textContent=rows[pair[j]].item.name;});
        panel.querySelector(".pair-body").innerHTML = comparisonContent(result, rows, pair[0], pair[1]);
      }));
    }

    function revealRenderedMuscleImage() {
      const figure = $("#muscleVisualFigure");
      if (!figure) return;
      const result = state.latest;
      const item = result?.topMuscles?.[Number($("#selectMuscle")?.value || 0)];
      if (!item || !window.HealthCheckAtlas) {
        figure.hidden = true;
        return;
      }
      window.HealthCheckAtlas.mount(figure,result.regionId,item.muscleId);
    }

    function renderMuscleFigure(result, index) {
      const item = result.topMuscles[index];
      return `<figure class="muscle-result-figure" id="muscleVisualFigure">
        <figcaption><strong>${esc(item.name)}</strong></figcaption>
      </figure>`;
    }


    function glyph(name) {
      const paths={
        done:"M21 12a9 9 0 1 1-5-8M8 11.5l3.3 3.3L21 5",
        pin:"M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
        swap:"M4 8h15l-4-4M20 16H5l4 4",
        next:"M5 12h14m-6-6 6 6-6 6",
        back:"M19 12H5m6-6-6 6 6 6",
        check:"m5 12 4.6 4.6L19 7",
        down:"m6 9 6 6 6-6",
        pair:"M4 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM15 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z",
        info:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-9v.4",
        move:"M2 13h5l3-9 4 16 3-10 2 3h3",
        book:"M4 19V5a2 2 0 0 1 2-2h13v14H6a2 2 0 0 0 0 4h13M9 8h6m-6 4h4",
        copy:"M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM4 15H3V5a2 2 0 0 1 2-2h10v1",
        edit:"m14 5 5 5M4 20l1-5L16 4q2-2 4 0t0 4L9 19l-5 1Z"
      };
      return `<svg class="line-symbol" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
    }
    function reviewHeadline(result) {
      const status = result.candidateStatus;
      const why = result.assessment?.rule;
      const focus = status==="ranked" && !result.hasDanger && result.topMuscles[0];
      if (focus) return [focus.name, "場所と動きから挙がった候補です。"];
      if (why==="safety") return ["症状の確認を優先してください", "筋肉の候補だけでは判断できません。"];
      if (why==="breathing") return ["呼吸で気になる症状があります", "深呼吸での症状から、筋肉を特定することはできません。"];
      if (status==="stretch_only_reference") return ["伸ばされる方向の参考です", "この動きだけでは、ひとつの筋肉に絞れません。"];
      if (why==="unclear") {
        return ["今回は絞り込めません", "場所や動きが曖昧なときは、無理に選び直す必要はありません。"];
      }
      if (why==="different_motions") return ["動きごとに候補が分かれます", "選んだ動きと筋肉の関係を比べてみましょう。"];
      if (why==="partial") return ["一部の動きに一致しました", "どの動きが手がかりになったかを確認できます。"];
      if (status==="tied") return ["複数の筋肉が関わります", "今回の回答では、ひとつに絞れません。"];
      if(!result.topMuscles.length) return ["今回は絞り込めません", "この場所と動きの組み合わせでは、候補を示すだけの情報がありません。"];
      if (why==="nearby") return ["周辺の筋肉を参考に", "気になる場所と一致する候補を絞れませんでした。"];
      if (!result.assessment?.matched?.length && result.topMuscles.length) return ["今回は絞り込めません", "図は周辺の筋肉を知るための参考です。"];
      if (why==="weak") return ["動きだけでは絞り込めません", "補助的な働きや参考情報だけで、ひとつの筋肉を選ぶことはできません。"];
      return ["関連する筋肉を見てみましょう", "今回の回答では、ひとつに絞れません。"];
    }

    function placeText(result) {
      const loc=optionLabel(painLocationOptionsForPart(result.regionId), result.answers?.painLocation);
      const side=sideOptions.find(([id])=>id===result.answers?.side)?.[1];
      return [side,loc].filter(Boolean).join(" ・ ");
    }

    function resultHeader(result,hasFigure) {
      const [title,summary]=reviewHeadline(result);
      const ranked=result.candidateStatus==="ranked" && hasFigure;
      const motions=motionRows(result);
      return `<header class="report-title">
        <div class="report-line">
          <h1 id="resultMuscleStageTitle">${glyph("done")}セルフチェック結果</h1>
          <span>${glyph("pin")}${esc(placeText(result)||label(result.regionId))}</span>
        </div>
        ${ranked?"":`<div class="report-text"><h2>${esc(title)}</h2><p>${esc(summary)}</p></div>`}
        ${!hasFigure && motions.length?`<p class="report-moves">選んだ動き　${motions.map(([,name])=>esc(name)).join("・")}</p>`:""}
      </header>`;
    }

    function groupLabel(item) {
      if (["Reference","Related"].includes(item.displayGroup) || (item.reviewMotions?.length && !item.matchedMotions.length)) return "参考の筋肉";
      if (item.isAdditionalCandidate || item.displayGroup==="Additional" || item.displayGroup?.endsWith("_additional")) return "動きからの候補";
      return "場所と動きからの候補";
    }

    function explainMovement(result,item){
      const moves=item.matchedMotions;
      if (!moves.length) return "";
      const id=item.muscleId;
      if(id==="shoulder_deltoid"){
        if(moves.includes("front_raise")&&moves.includes("side_raise"))return "同じ三角筋でも、腕を前に上げるときは前側、横に上げるときは中央の部分が働きます。";
        if(moves.includes("side_raise"))return "肩の丸みをつくる三角筋のうち、主に中央の部分が腕を横に上げます。";
        if(moves.includes("front_raise"))return "肩を覆う三角筋のうち、前側の部分が腕を前に上げます。";
      }
      if(id==="neck_sternocleidomastoid" && moves.some(k=>k.startsWith("turn_")))return "片側の胸鎖乳突筋が働くと、顔は反対側を向きます。顔を向けた側と筋肉の側は同じとは限りません。";
      if((id==="knee_hamstrings" || id==="thigh_hamstrings") && (moves.includes("flex")||moves.includes("knee_bend")))return "膝を曲げる動きには、太ももの裏にあるハムストリングスが関わります。図では膝の裏へ続く部分に注目してください。";
      const other=result.topMuscles.find(m=>m!==item && !m.folded && m.matchedMotions.length);
      if(!other) return "";
      const shared=motionRows(result).find(([k])=>moves.includes(k)&&other.matchedMotions.includes(k));
      if(shared) return "「"+shared[1]+"」には"+other.name+"も関わるため、この動きだけでは区別できません。";
      return "";
    }

    function reviewCopy(result,index) {
      const item=result.topMuscles[index];
      if(!item) return "";
      const ref = ["Reference","Related"].includes(item.displayGroup);
      const group = item.isAdditionalCandidate || item.displayGroup==="Additional" || item.displayGroup?.endsWith("_additional");
      const reviewOnly=item.reviewMotions?.length && !item.matchedMotions.length;
      const motions=motionRows(result);
      const cues=motions.map(([id,label])=>{
        let link=motionLink(result,item,id);
        if(item.stretchMotions?.includes(id))link="伸びる方向（参考）";
        if(item.reviewMotions?.includes(id))link="判定には未使用";
        if(!link)link="この筋肉では未使用";
        return `<div${link.includes("未使用")?' class="unused"':""}><dt>${esc(label)}</dt><dd>${esc(link)}</dd></div>`;
      }).join("");
      const insight=explainMovement(result,item);
      const extra = item.displayGroup==="Reference" ? "伸ばされる方向などの参考として示しています。" :
        ref ? (reviewOnly ? "動きとの関係は確認が必要です。順位の根拠には使っていません。" : "周囲の位置関係を知るための参考です。") :
        group ? "動きが共通していても、気になる場所と一致するとは限りません。" : "";
      return `<div id="muscleVisualDetail" role="region" aria-label="回答との関係" aria-live="polite" class="motion-detail">
        <h3>${glyph("move")}選んだ動きとの関係</h3>
        ${insight?`<p class="why-motion">${esc(insight)}</p>`:""}${cues?`<dl>${cues}</dl>`:""}${extra?`<p>${esc(extra)}</p>`:""}
        ${item.constituents?.length>1?`<p>このグループには${esc(item.constituents.join("・"))}が含まれます。</p>`:""}
      </div>`;
    }

    function reviewTabs(result,index) {
      const item=result.topMuscles[index];
      const multiple=result.topMuscles.length>1;
      return `<div class="muscle-picker">
        <span id="candidateKind">${groupLabel(item)}</span>
        <div class="muscle-name" data-length="${item.name.length>=7?'long':'normal'}">
          <h2 id="resultHeroTitle" aria-live="polite">${esc(item.name)}</h2>
          ${multiple?`${glyph("down")}
          <select id="selectMuscle" aria-label="図で見る筋肉を変更" aria-controls="muscleVisualFigure muscleVisualDetail">
            ${result.topMuscles.map((m,i)=>`<option value="${i}" ${i===index?"selected":""}>${esc(m.name)}${["Reference","Related"].includes(m.displayGroup)?"（参考）":m.isAdditionalCandidate?"（動き）":""}</option>`).join("")}
          </select>`:""}
        </div>
      </div>`;
    }

    function renderBodyDiscovery(result) {
      const i = 0;
      const hasFigure = result.topMuscles.length && !result.hasDanger && !["unclear","breathing"].includes(result.assessment?.rule);
      const canCompare = hasFigure && comparableRows(result).length>=2;
      const pairFirst = canCompare && (result.candidateStatus==="tied" || result.assessment?.rule==="different_motions");
      const missed = motionRows(result).filter(([id])=>result.assessment?.unmatched.includes(id)).map(([,label])=>"「"+label+"」");
      return `<section class="review-report" aria-labelledby="resultMuscleStageTitle">
        ${resultHeader(result,hasFigure)}
        ${Sponsor?.renderBanner ? Sponsor.renderBanner(result) : ""}
        <div class="review-sheet">
        ${hasFigure?`<div class="figure-tools">
          <div id="singleTitle" ${pairFirst?"hidden":""}>${reviewTabs(result,i)}</div>
          ${canCompare?`<div id="compareTitle" ${pairFirst?"":"hidden"}>
            <span>${result.candidateStatus==="ranked"?"主な候補　"+esc(result.topMuscles[0].name):"動きと筋肉の関係"}</span>
            <h2 id="pairTitle">筋肉を見比べる</h2>
          </div>
          <div class="review-toggle">
            <button type="button" aria-controls="singleView" data-switch="singleView" aria-pressed="${!pairFirst}">${glyph("back")}1つずつ見る</button>
            <button type="button" aria-controls="motionPair" data-switch="motionPair" aria-pressed="${pairFirst}">${glyph("pair")}見比べる</button>
          </div>`:""}
        </div>`:""}
        ${hasFigure?`<div id="singleView" ${pairFirst?"hidden":""}>
          <div class="review-single">${renderMuscleFigure(result,i)}
            <div>${reviewCopy(result,i)}
            ${missed.length && result.assessment?.matched.length?`<p class="extra-answer">${esc(missed.join("・"))}については、今回の候補を絞る手がかりが足りません。</p>`:""}
            </div>
          </div>
        </div>`:""}
        ${canCompare?renderComparison(result).replace('id="motionPair"',pairFirst?'id="motionPair"':'id="motionPair" hidden'):""}
        ${!hasFigure && result.candidateReferenceMuscles?.length && !result.hasDanger && !["unclear","breathing"].includes(result.assessment?.rule)?`<p class="extra-answer" style="padding:16px">参考　${esc(result.candidateReferenceMuscles.join("・"))}</p>`:""}
        <div class="report-note">${glyph("info")}<span>痛みの原因を特定する診断ではありません。</span></div>
        </div>
      </section>`;
    }

    function bindMuscleExplorer() {
      const picker=$("#selectMuscle");
      function showMuscle(index) {
        if(!state.latest?.topMuscles[index])return;
        if(picker)picker.value=String(index);
        const active=state.latest.topMuscles[index];
        $("#resultHeroTitle").textContent=active.name;
        $("#resultHeroTitle").parentElement.dataset.length=active.name.length>=7?"long":"normal";
        $("#candidateKind").textContent=groupLabel(active);
        const figure=$("#muscleVisualFigure");
        const detail=$("#muscleVisualDetail");
        if(figure)figure.outerHTML=renderMuscleFigure(state.latest,index);
        if(detail)detail.outerHTML=reviewCopy(state.latest,index);
        revealRenderedMuscleImage();
      }
      picker?.addEventListener("change",()=>showMuscle(Number(picker.value)));
      const controls=$$("[data-switch]");
      controls.forEach(button=>button.addEventListener("click",()=>{
        for(const b of controls) {
          const selected=button===b;
          b.setAttribute("aria-pressed",String(selected));
          const panel=$("#"+b.dataset.switch);
          if(panel)panel.hidden=!selected;
          $(b.dataset.switch==="singleView"?"#singleTitle":"#compareTitle").hidden=!selected;
        }
        controls.find(b=>b!==button)?.focus({preventScroll:true});
      }));
    }




    function isNeckPrecisionV22Result(result) {
      return result?.regionId === "neck"
        && result.candidateLogicVersion === "neck-precision-v2.2-local-hypothesis";
    }

    function isShoulderPrecisionV12Result(result) {
      return result?.regionId === "shoulder"
        && result.candidateLogicVersion === "shoulder-precision-v1.2-local-hypothesis";
    }

    function isLowbackPrecisionV1Result(result) {
      return result?.regionId === "lowback"
        && result.candidateLogicVersion === "lowback-precision-v1-local-hypothesis";
    }

    function isHipPrecisionV1Result(result) {
      return result?.regionId === "hip"
        && result.candidateLogicVersion === "hip-precision-v1-local-hypothesis";
    }

    function isKneePrecisionV1Result(result) {
      return result?.regionId === "knee"
        && result.candidateLogicVersion === "knee-precision-v1-local-hypothesis";
    }

    function isButtockPrecisionV1Result(result) {
      return result?.regionId === "buttock"
        && result.candidateLogicVersion === "buttock-precision-v1-local-hypothesis";
    }

    function isThighPrecisionV1Result(result) {
      return result?.regionId === "thigh"
        && result.candidateLogicVersion === "thigh-precision-v1-local-hypothesis";
    }

    function isLowerlegPrecisionV1Result(result) {
      return result?.regionId === "lowerleg"
        && result.candidateLogicVersion === "lowerleg-precision-v1-local-hypothesis";
    }

    function isAnklePrecisionV1Result(result) {
      return result?.regionId === "ankle"
        && result.candidateLogicVersion === "ankle-precision-v1-local-hypothesis";
    }

    function isSolePrecisionV1Result(result) {
      return result?.regionId === "sole"
        && result.candidateLogicVersion === "sole-precision-v1-local-hypothesis";
    }

    function isElbowPrecisionV1Result(result) {
      return result?.regionId === "elbow"
        && result.candidateLogicVersion === "elbow-precision-v1-local-hypothesis";
    }

    function isWristPrecisionV1Result(result) {
      return result?.regionId === "wrist"
        && result.candidateLogicVersion === "wrist-precision-v1-local-hypothesis";
    }

    function isBackPrecisionV1Result(result) {
      return result?.regionId === "back"
        && result.candidateLogicVersion === "back-precision-v1-local-hypothesis";
    }

    function reviewText(result) {
      const answers=result.answers || {};
      const rule=result.assessment?.rule;
      const spreadAlert=!result.assessment && answers.spread === "limb";
      const caution=result.hasDanger || rule==="safety" || rule==="breathing" || spreadAlert;
      const moves=motionRows(result);
      const adaptive=aiHandoffContexts.get(result)?.adaptive;
      const lines=[
        "【私の回答】",
        "気になる場所　"+(placeText(result)||result.regionLabel),
        "気になる動き・場面　"+(moves.map(([,name])=>name).join("、")||"特定できません")
      ];
      // Affirmative follow-ups are already in the effective movements.
      if(adaptive?.answer==="no") lines.push("追加の質問　"+adaptive.question+" → いいえ");
      const symptoms=(result.assessment ? [] : answers.symptoms||[]).map(id=>optionLabel(symptomOptions,id));
      if(symptoms.length || result.dangerSigns?.length)
        lines.push("選んだ症状　"+[...new Set([...symptoms,...(result.dangerSigns||[])])].join("、"));
      if(!result.assessment && answers.timing) lines.push("気になる時　"+optionLabel(timingOptions,answers.timing));
      if(!result.assessment && answers.spread) lines.push("範囲　"+optionLabel(spreadOptions,answers.spread));

      lines.push("", "【サイトの結果】");
      const ranked=result.candidateStatus==="ranked" && !caution;
      const referenceOnly=["nearby","weak","unstable"].includes(rule) || result.candidateStatus==="stretch_only_reference";
      if(spreadAlert) lines.push("症状の確認を優先してください");
      else if(!ranked) lines.push(reviewHeadline(result)[0]);
      let count=0;
      if(!caution && rule!=="unclear"){
        for(const item of result.topMuscles){
          const links=moves.filter(([id])=>motionLink(result,item,id)).map(([,name])=>name);
          if(!links.length || item.folded) continue;
          const kind=referenceOnly ? "参考のみ" :
            ranked && item.muscleId===result.assessment?.leadId ? "主な候補（場所と動き）" : groupLabel(item);
          lines.push("・"+kind+"　"+item.name+"（"+links.join("、")+"）");
          count++;
        }
        const missing=moves.filter(([id])=>result.assessment?.unmatched.includes(id));
        if(count && missing.length) lines.push("判断材料が足りない動き　"+missing.map(([,name])=>name).join("、"));
        if(!result.topMuscles.length && result.candidateReferenceMuscles?.length)
          lines.push("参考のみ　"+result.candidateReferenceMuscles.join("、"));
      }

      const questions=[
        "ヘルスチェックラボで"+result.regionLabel+"のセルフチェックをしました。次の点をやさしい言葉で短く教えてください。",
        "", "【聞きたいこと】"
      ];
      if(caution){
        questions.push("受診を急ぐ目安を最初に教えてください。医療機関に伝えることと、まだ確認が必要なことを整理してください。筋肉の推定やセルフケアの提案は不要です。");
      } else {
        questions.push(count && !referenceOnly
          ? "1. 候補の筋肉は、私が選んだ動きとどう関係しますか？"+(count>1?" 候補ごとの違いも教えてください。":"")
          : "1. 今回の回答で筋肉を絞れなかったのはなぜですか？ 何を補足すると状況が伝わりますか？",
          "2. 日常生活で気をつけることと、医療機関に相談する目安は何ですか？");
      }
      lines.push("", "この結果は診断ではありません。病名や原因を断定せず、回答から分かることと、分からないことを分けてください。");
      return [...questions,"",...lines].join("\n");
    }
    function renderAiHandoff(result) {
      return `<details class="review-action"><summary>${glyph("copy")}自分のAIに聞く</summary>
      <p>回答と結果をまとめました。下の質問文をコピーして、普段使っているAIに貼り付けてください。</p>
      <pre id="aiHandoffText" tabindex="0" aria-label="コピーする質問文">${esc(reviewText(result))}</pre>
      <button class="secondary-button" id="copyAiHandoffBtn" type="button">${glyph("copy")}質問文をコピー</button>
      <p id="aiHandoffStatus" class="handoff-note" role="status">AIへの自動送信はありません。</p></details>`;
    }


    function historyRecordData(item) {
      const regionId = item.regionId || item.bodyPart || item.answers?.primaryPart || "back";
      const regionLabel = item.regionLabel || label(regionId) || "身体チェック";
      const muscleNames = [...new Set([
        ...(Array.isArray(item.topMuscles) ? item.topMuscles.map((muscle) => typeof muscle === "string" ? muscle : muscle?.name) : []),
        ...(Array.isArray(item.candidateMuscles) ? item.candidateMuscles : [])
      ].filter(Boolean))].slice(0, 3);
      const side = item.answers?.side || item.leftRight || "unknown";
      const sideLabel = regionId === "back" && side === "unknown"
        ? "左右は質問していません" : optionLabel(sideOptions, side) || "左右未選択";
      const movementIds = item.answers?.situations || item.movements || [];
      const movements = movementIds.map((id) => {
        const current = optionLabel(situationOptionsForPart(regionId), id);
        return current === id && regionId === "shoulder" && usesShoulderPrecisionFlow()
          ? optionLabel(situationByPart.shoulder, id)
          : current;
      }).filter(Boolean);
      return { regionLabel, muscleNames, sideLabel, movements };
    }

    function renderHistoryRows(records) {
      if (!records.length) return `<p class="empty-insight">今回が最初の記録です。</p>`;
      return `<ol class="body-history-list">${records.slice(0, 6).map((item) => {
        const record = historyRecordData(item);
        return `<li class="body-history-entry">
          <div class="history-entry-copy">
            <div class="history-entry-meta"><time>${formatRecordDate(item.diagnosisDate || item.savedAt)}</time><span>${esc(record.sideLabel)}</span></div>
            <h5>${esc(record.regionLabel)}</h5>
            ${item.reviewTitle ? `<p>${esc(item.reviewTitle)}</p>` : ""}
            ${record.movements.length ? `<p><span>気になった動き</span><strong>${esc(compactAnswerList(record.movements))}</strong></p>` : ""}
            <div class="history-muscle-tags" aria-label="候補筋">${(record.muscleNames.length ? record.muscleNames : [`${record.regionLabel}の記録`]).map((name) => `<span>${esc(name)}</span>`).join("")}</div>
          </div>
        </li>`;
      }).join("")}</ol>`;
    }

    function renderRecordExperience(result) {
      const allRecords=localRecords();
      const saved=allRecords.some(item=>item.diagnosisId===result.diagnosisId);
      return `<details class="review-action" id="recordExperience" ${saved?"open":""}>
        <summary>${glyph("book")}この端末に記録・履歴を見る</summary>
        <p>このブラウザにだけ残ります。共有端末では記録をお控えください。</p>
        <div class="record-actions">
        <button class="primary-button" id="saveBodyBtn" type="button" ${saved?"disabled":""}>${saved?"記録済み":"今回の結果を記録"}</button>
        <button class="secondary-button" id="historyBodyBtn" aria-controls="bodyHistory" aria-expanded="false" type="button">履歴（${allRecords.length}）</button>
        </div>
        <p id="saveStatus" aria-live="polite" hidden></p>
        <div id="bodyHistory" hidden>${renderHistoryRows(allRecords.slice().sort((a,b)=>new Date(b.savedAt)-new Date(a.savedAt)))}</div>
      </details>`;
    }


    function refreshRecordExperience(result) {
      const root = $("#recordExperience");
      if (!root) return;
      root.outerHTML = renderRecordExperience(result);
      bindRecordControls();
    }

    function bindRecordControls() {
      $("#saveBodyBtn")?.addEventListener("click", saveAgain);
      $("#historyBodyBtn")?.addEventListener("click", () => {
        const panel = $("#bodyHistory");
        if (!panel) return;
        panel.hidden = !panel.hidden;
        $("#historyBodyBtn")?.setAttribute("aria-expanded",String(!panel.hidden));
        if (!panel.hidden) emit("diagnosis_history_view");
      });
      $("#retryBodyBtn")?.addEventListener("click", () => {
        emit("diagnosis_retry_click");
        const retryPart = state.latest?.regionId || "";
        reset();
        if (parts[retryPart]) {
          state.entryPart = retryPart;
          state.showAllParts = false;
          state.selectedParts = [retryPart];
          state.primaryPart = retryPart;
        }
        render();
        window.scrollTo({ top: 0, behavior: "auto" });
      });
    }

    function compactAnswerList(items, limit = 2) {
      const values = (items || []).filter(Boolean);
      if (values.length <= limit) return values.join("・") || "未選択";
      return `${values.slice(0, limit).join("・")} ほか${values.length - limit}件`;
    }

    function renderResult() {
      const result = state.latest || calculate();
      return `<section class="result-panel review-result">
                ${result.hasDanger ? `<aside class="result-safety-note is-alert" aria-label="受診に関する注意">
          <strong>「${esc(result.dangerSigns.join("・"))}」を選んだため表示しています</strong>
          <p>この症状は筋肉以外が関係することもあります。強い、急に出た、または悪化している場合は、セルフケアより医療機関への相談を優先してください。</p>
        </aside>` : ""}

        ${renderBodyDiscovery(result)}
        <aside class="review-caution" aria-label="相談の目安">        ${isBackPrecisionV1Result(result) && result.answers?.situations?.includes("deep_breath") ? '<p class="lowback-precision-caution">深呼吸で気になる症状は筋肉以外でも起こるため、この回答だけでは筋肉を絞れません。</p>' : ""}
        ${isBackPrecisionV1Result(result) ? '<p class="lowback-precision-caution">急な息切れや呼吸困難、突然の激しい胸や背中の痛みがある場合は、すぐに119番へ。胸の痛みや症状の悪化があれば、医療機関にご相談ください。</p>' : ""}
        ${isLowbackPrecisionV1Result(result) ? '<p class="lowback-precision-caution">しびれ、力が入りにくい、脚まで症状が広がるなどがある場合は、筋肉だけの問題とは限らないため、医療機関への相談もご検討ください。</p>' : ""}
        ${isHipPrecisionV1Result(result) ? '<p class="lowback-precision-caution">しびれ、力が入りにくい、脚まで症状が広がるなどがある場合は、筋肉だけの問題とは限らないため、医療機関への相談もご検討ください。</p>' : ""}
        ${isKneePrecisionV1Result(result) ? '<p class="lowback-precision-caution">しびれ、力が入りにくい、脚まで症状が広がるなどがある場合は、筋肉だけの問題とは限らないため、医療機関への相談もご検討ください。</p>' : ""}
        ${isLowerlegPrecisionV1Result(result) ? '<p class="lowback-precision-caution">片脚の腫れや赤み、熱感、原因不明の強い痛みがある場合は、早めに医療機関へ。急な息切れや呼吸困難、突然の激しい胸の痛みがある場合は、すぐに119番へ。</p>' : ""}
        ${isAnklePrecisionV1Result(result) ? '<p class="lowback-precision-caution">強い腫れ、明らかな変形、急な外傷、体重をかけられない、強い赤みや熱感がある場合は、医療機関への相談もご検討ください。</p>' : ""}
        ${isSolePrecisionV1Result(result) ? '<p class="lowback-precision-caution">強い腫れ、急な外傷、体重をかけられない、強い赤みや熱感がある場合は、医療機関への相談もご検討ください。</p>' : ""}
        ${isElbowPrecisionV1Result(result) ? '<p class="lowback-precision-caution">強い腫れ、急な外傷、しびれ、力が入りにくいなどがある場合は、筋肉だけの問題とは限らないため、医療機関への相談もご検討ください。</p>' : ""}
        ${isWristPrecisionV1Result(result) ? '<p class="lowback-precision-caution">急な外傷や変形、強い腫れ、指の感覚低下や急な握力低下などがある場合は、筋肉だけの問題とは限らないため、医療機関への相談もご検討ください。</p>' : ""}
</aside>
        <div class="review-actions">
          ${renderRecordExperience(result)}
          ${renderAiHandoff(result)}
        </div>
        ${result.candidateStatus === "ranked" && !result.hasDanger && !result.dangerSigns?.length &&
          !["unclear", "safety", "breathing"].includes(result.assessment?.rule) &&
          result.answers?.spread !== "limb" && !result.answers?.situations?.includes("deep_breath") &&
          !["chest", "back"].includes(result.regionId) ?
          `<aside class="journal-booking" aria-label="施術の予約">
            <strong>ハリプラス鍼灸院（名古屋）</strong>
            <a href="https://lin.ee/zjL9tPK" referrerpolicy="no-referrer" rel="noreferrer">LINEで空き状況・予約を見る</a>
          </aside>` : ""}
      </section>`;
    }

    function renderLoading() {
      return `<section class="panel diagnosis-panel loading-panel"><h2>回答をもとに候補を絞っています</h2><p>${usesBackPrecisionFlow() ? "選んだ場所と普段の動き・場面を確認しています。" : "動作と症状の特徴を確認しています。あと少しで結果が表示されます。"}</p><div class="loading-dots"><span></span><span></span><span></span></div></section>`;
    }

    function canGoNext() {
      const step = currentStepId();
      if (step === "parts") return state.selectedParts.length > 0;
      if (step === "primary") return Boolean(state.primaryPart);
      if (step === "precision_location") return Boolean(state.painLocation);
      if (step === "precision_side") return Boolean(state.side);
      if (step === "situations") return state.situations.length > 0;
      if (step === "adaptive") return Boolean(state.adaptiveAnswer);
      if (step === "symptoms") return state.symptoms.length > 0;
      if (step === "supplement") return Boolean(state.painLocation && state.timing && state.side && state.spread);
      return true;
    }

    function render() {
      const step = currentStepId();
      const content = state.calculating ? renderLoading() : ({ parts: renderParts, primary: renderPrimary, precision_location: renderPrecisionLocation, precision_side: renderPrecisionSide, situations: renderSituations, adaptive: renderAdaptiveQuestion, symptoms: renderSymptoms, supplement: renderSupplement, result: renderResult }[step] || renderParts)();
      const questionHeader = step === "result" ? "" : `${renderContext(step)}${renderProgress()}`;
      const backAction = state.stepIndex > 0
        ? `<button class="secondary-button" id="bodyBackBtn" type="button">${glyph("back")}戻る</button>`
        : `<a class="secondary-button" href="/" data-link>ホームへ戻る</a>`;
      const leftAction = step === "result"
        ? `<button class="secondary-button" id="bodyBackBtn" type="button">回答を見直す</button>`
        : backAction;
      $("#bodyCheckRoot").innerHTML = `${hiddenAnalyticsInputs()}${questionHeader}${content}<div class="form-actions diagnosis-actions ${step === "result" ? "result-actions" : "question-actions"}">${leftAction}${step !== "result" ? `<button class="primary-button" id="bodyNextBtn" type="button" ${canGoNext() ? "" : "disabled"}>${nextLabel(step)}${glyph("next")}</button>` : `<a class="secondary-button" id="bodyResetLink" href="/" data-link>別の部位を選ぶ</a>`}</div>`;
      bindStep();
      const stepKey = `${state.stepIndex}:${step}`;
      if (lastTrackedStep !== stepKey) {
        lastTrackedStep = stepKey;
        emit("step_viewed", { currentStep: state.stepIndex, questionId: step });
      }
    }

    function nextLabel(step) {
      if (usesBackPrecisionFlow()) {
        if (step === "parts" || step === "primary") return "詳しい場所へ";
        if (step === "precision_location") return "動き・場面へ";
        if (step === "situations") return "結果を見る";
      }
      if (usesLowbackPrecisionFlow()) {
        if (step === "parts" || step === "primary") return "詳しい場所へ";
        if (step === "precision_location") return "左右へ";
        if (step === "precision_side") return "動作へ";
        if (step === "situations") return "結果を見る";
      }
      if (usesPrecisionFlow()) {
        if (step === "parts" || step === "primary") return "詳しい場所へ";
        if (step === "precision_location") return "左右へ";
        if (step === "precision_side") return "動作へ";
        if (step === "situations") return "結果を見る";
        if (step === "adaptive") return "結果を見る";
      }
      if (step === "parts") return state.selectedParts.length > 1 ? "主な部位を選ぶ" : "動き・場面へ";
      if (step === "primary") return "動き・場面へ";
      if (step === "situations") return "感じ方へ";
      if (step === "symptoms") return "症状の特徴へ";
      if (step === "supplement") return "結果を見る";
      return "次へ進む";
    }

    async function goNext() {
      if (!canGoNext() || resultTransitionPending) return;
      const steps = currentSteps();
      const step = currentStepId();
      if (step === "parts" && state.selectedParts.length === 1) state.primaryPart = state.selectedParts[0];
      if (neckPrecisionMode() === "precision-v2.2" && step === "situations") {
        const question = pendingAdaptiveQuestion();
        if (question) {
          state.adaptiveQuestion = question;
          state.adaptiveAnswer = "";
          state.stepIndex = currentSteps().indexOf("adaptive");
          render();
          window.scrollTo({ top: 0, behavior: "auto" });
          return;
        }
      }
      if (step === "supplement" || ((usesBackPrecisionFlow() || usesLowbackPrecisionFlow() || usesHipPrecisionFlow() || usesKneePrecisionFlow() || usesButtockPrecisionFlow() || usesThighPrecisionFlow() || usesLowerlegPrecisionFlow() || usesAnklePrecisionFlow() || usesElbowPrecisionFlow() || usesWristPrecisionFlow()) && step === "situations")
        || ((usesNeckPrecisionFlow() || usesShoulderPrecisionFlow()) && (step === "situations" || step === "adaptive"))) {
        resultTransitionPending = true;
        const resultButton = $("#bodyNextBtn");
        if (resultButton) {
          resultButton.disabled = true;
          resultButton.setAttribute("aria-busy", "true");
        }
        calculate();
        state.calculating = false;
        state.stepIndex = currentSteps().length - 1;
        render();
        resultTransitionPending = false;
        window.scrollTo({ top: 0, behavior: "auto" });
        // Saving requires an explicit action and is limited to this browser.
        emit("diagnosis_completed", { results: { bodyType: state.latest.bodyType }, topMuscle: state.latest.candidateStatus === "ranked" ? state.latest.topMuscles[initialCandidateIndex(state.latest)]?.name || "" : "" });
        return;
      }
      state.stepIndex = Math.min(state.stepIndex + 1, steps.length - 1);
      render();
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    function goBack() {
      emit("back_clicked", { currentStep: state.stepIndex, questionId: currentStepId() });
      state.stepIndex = Math.max(0, state.stepIndex - 1);
      render();
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    function toggleMulti(key, id, max = 3) {
      let list = [...state[key]];
      const exists = list.includes(id);
      if (exists) {
        list = list.filter((item) => item !== id);
      } else {
        if (key === "situations") {
          list = id === UNCLEAR_SITUATION ? [] : list.filter((item) => item !== UNCLEAR_SITUATION);
        }
        if (key === "symptoms" && CHANGE_SYMPTOMS.has(id)) {
          list = id === "no_change"
            ? list.filter((item) => item !== "better_move" && item !== "better_rest")
            : list.filter((item) => item !== "no_change");
        }
        if (list.length < max) list.push(id);
      }
      state[key] = list;
      emit("option_selected", { questionId: currentStepId(), selectedOption: id, selectedOptionType: key });
    }

    function bindStep() {
      $$(".body-part-card").forEach((button) => button.addEventListener("click", () => {
        const id = button.dataset.part;
        if (!state.selectedParts.includes(id) && state.selectedParts.length >= MAX_SELECTION) {
          state.limitMessage = "診断を迷いにくくするため、気になる場所は3つまでにしています。";
          render();
          return;
        }
        toggleMulti("selectedParts", id, MAX_SELECTION);
        state.limitMessage = "";
        if (!state.selectedParts.includes(state.primaryPart)) {
          state.primaryPart = state.selectedParts[0] || "";
          state.situations = [];
          state.symptoms = [];
          state.painLocation = "";
          state.timing = "";
          state.side = "";
          state.spread = "";
          clearAdaptiveAnswer();
        }
        state.latest = null;
        render();
      }));
      $$(".diagnosis-option").forEach((button) => button.addEventListener("click", () => {
        const name = button.dataset.name;
        const id = button.dataset.choice;
        if (name !== "adaptiveAnswer") clearAdaptiveAnswer();
        if (button.dataset.multi === "false") {
          const changedPrimary = name === "primaryPart" && state.primaryPart !== id;
          state[name] = id;
          if (changedPrimary) {
            state.situations = [];
            state.symptoms = [];
            state.painLocation = "";
            state.timing = "";
            state.side = "";
            state.spread = "";
            clearAdaptiveAnswer();
          }
          emit("option_selected", { questionId: currentStepId(), selectedOption: id, selectedOptionType: name });
        } else {
          toggleMulti(name, id, 3);
        }
        state.latest = null;
        render();
        $$(".diagnosis-option").find(item => item.dataset.choice === id && item.dataset.name === name)?.focus({preventScroll:true});
      }));
      $("#bodyBackBtn")?.addEventListener("click", goBack);
      $("#bodyNextBtn")?.addEventListener("click", goNext);
      $("#bodyResetLink")?.addEventListener("click", () => emit("restart_clicked", { currentStep: state.stepIndex }));
      $("#copyAiHandoffBtn")?.addEventListener("click", async () => {
        const summary = $("#aiHandoffText")?.textContent || "";
        const copied = await copyText(summary);
        const status = $("#aiHandoffStatus");
        if (status) {
          status.hidden = false;
          status.textContent = copied === false
            ? "コピーできませんでした。上の質問文を選択してコピーしてください。"
            : "コピーしました。普段使っているAIへ貼り付けてください。";
        }
      });
      bindRecordControls();
      bindMuscleExplorer();
      bindComparison();
      if (currentStepId() === "result") {
        revealRenderedMuscleImage();
      }
    }

    function init() {
      reset({ useLandingPart: true });
      applyLocalResultPreview();
      render();
    }

    return { init, localRecords, getPartMeta };
  }

  window.createBodyCheck = createBodyCheck;
})();
