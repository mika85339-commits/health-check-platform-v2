(() => {
  "use strict";
  const catalog = [["01","胸鎖乳突筋",[["胸鎖乳突筋｜斜め前",0,1]]],["02","頸部深層屈筋群",[["頸長筋・頭長筋｜前・頭蓋骨を省略",0,1]]],["03","斜角筋群",[["斜角筋群｜斜め前",0,1]]],["04","後頭下筋群",[["後頭下筋群｜後ろ",0,1]]],["05","頭板状筋・頸板状筋",[["頭板状筋｜後ろ",0,2],["頸板状筋｜後ろ",1,2]]],["06","僧帽筋上部・下部",[["僧帽筋上部｜後ろ",0,2],["僧帽筋下部｜後ろ",1,2]]],["07","肩甲骨を内側へ寄せる筋群",[["僧帽筋中部｜後ろ",0,2],["大・小菱形筋｜後ろ",1,2]]],["08","肩甲挙筋",[["肩甲挙筋｜斜め後ろ",0,1]]],["09","三角筋",[["三角筋｜斜め前",0,2],["三角筋｜斜め後ろ",1,2]]],["10","後方のローテーターカフ",[["棘上筋｜斜め後ろ",0,2],["棘下筋・小円筋｜後ろ",1,2]]],["11","肩甲下筋",[["肩甲下筋｜前",0,1]]],["12","大胸筋",[["大胸筋｜前",0,2],["大胸筋｜斜め前",1,2]]],["13","上腕二頭筋・上腕筋",[["上腕二頭筋｜前",0,2],["上腕筋｜前",1,2]]],["14","上腕三頭筋・肘筋",[["上腕三頭筋｜後ろ",0,2],["肘筋｜斜め後ろ",1,2]]],["15","前腕前面の筋群",[["腕橈骨筋｜斜め前",0,4],["橈側手根屈筋｜前",1,4],["尺側手根屈筋｜前",2,4],["円回内筋｜前",3,4]]],["16","指の屈筋群と方形回内筋",[["浅指屈筋｜手のひら側",0,4],["深指屈筋｜手のひら側",1,4],["長母指屈筋｜手のひら側",2,4],["方形回内筋｜前",3,4]]],["17","前腕後面の伸筋群",[["橈側の手根伸筋｜手の甲側",0,3],["尺側手根伸筋｜手の甲側",1,3],["指を伸ばす筋群｜手の甲側",2,3]]],["18","母指の筋群と回外筋",[["母指の筋群｜手の甲側",0,2],["回外筋｜斜め後ろ",1,2]]],["19","広背筋",[["広背筋｜後ろ",0,1]]],["20","肋間筋群",[["外肋間筋｜斜め前",0,2],["内肋間筋｜前寄り",1,2]]],["21","胸部の脊柱起立筋",[["脊柱起立筋の胸部｜後ろ",0,1]]],["22","脊柱起立筋・多裂筋",[["脊柱起立筋｜後ろ",0,2],["多裂筋｜後ろ",1,2]]],["23","腰方形筋",[["腰方形筋｜後ろ",0,1]]],["24","外腹斜筋・内腹斜筋",[["外腹斜筋｜斜め前",0,2],["内腹斜筋｜斜め前",1,2]]],["25","腸腰筋",[["腸腰筋｜斜め前",0,1]]],["26","縫工筋",[["縫工筋｜前",0,1]]],["27","大腿筋膜張筋",[["大腿筋膜張筋｜外側",0,1]]],["28","中殿筋・小殿筋",[["中殿筋｜外側",0,2],["小殿筋｜外側",1,2]]],["29","大殿筋",[["大殿筋｜斜め後ろ",0,1]]],["30","内転筋群",[["内転筋群｜斜め前",0,2],["短内転筋・大内転筋｜深層",1,2]]],["31","ハムストリングス",[["ハムストリングス｜後ろ",0,2],["半膜様筋｜後ろ・深層",1,2]]],["32","大腿四頭筋",[["大腿四頭筋｜前",0,2],["中間広筋｜前・深層",1,2]]],["33","膝窩筋",[["膝窩筋｜後ろ・深層",0,1]]],["34","腓腹筋・ヒラメ筋",[["腓腹筋｜後ろ",0,2],["ヒラメ筋｜後ろ・深層",1,2]]],["35","前脛骨筋",[["前脛骨筋｜前",0,2],["前脛骨筋腱｜内側",1,2]]],["36","長趾伸筋・長母趾伸筋",[["長趾伸筋・長母趾伸筋｜前",0,2],["伸筋腱｜足の甲",1,2]]],["37","後脛骨筋",[["後脛骨筋｜後ろ・深層",0,1]]],["38","後脛骨筋腱",[["後脛骨筋腱｜内側",0,2],["後脛骨筋腱｜足裏",1,2]]],["39","長趾屈筋・長母趾屈筋",[["長趾屈筋｜後ろ",0,2],["長母趾屈筋｜後ろ",1,2]]],["40","足裏の屈筋腱",[["長趾屈筋腱｜足裏",0,2],["長母趾屈筋腱｜足裏",1,2]]],["41","長腓骨筋・短腓骨筋",[["長腓骨筋｜外側",0,2],["短腓骨筋｜外側・深層",1,2]]],["42","腓骨筋腱",[["短腓骨筋腱｜外側",0,2],["長腓骨筋腱｜足裏",1,2]]],["43","足底浅層の3筋",[["短趾屈筋｜足裏",0,3],["母趾外転筋｜足裏",1,3],["小趾外転筋｜足裏",2,3]]],["44","足底方形筋・虫様筋",[["足底方形筋｜足裏",0,2]]],["45","足底第3層の3筋",[["短母趾屈筋｜足裏",0,3],["母趾内転筋｜足裏",1,3],["短小趾屈筋｜足裏",2,3]]]];
  const groups = ["すべて","首","肩・胸","腕・手","背中・お腹","股関節・太もも","すね・足"];
  const synonyms = ["","くび 頚 うなじ 頭","かた むね 肩甲骨","うで 肘 ひじ 手首 指","背中 腰 おなか 体幹 腹","股関節 太もも もも お尻 おしり 膝","下腿 脚 足首 足先"];
  const aliases = {10:"腱板",13:"二の腕 力こぶ",14:"二の腕",16:"手のひら",17:"手の甲",18:"親指",26:"ひざ",28:"お尻 おしり 臀部",29:"お尻 おしり 臀部",31:"もも裏",32:"もも前 ひざ",33:"膝裏 ひざ",34:"ふくらはぎ アキレス腱",35:"すね",36:"すね",37:"ふくらはぎ",39:"ふくらはぎ",40:"足の裏",43:"足の裏",44:"足裏 足の裏",45:"足の裏"};
  const group = id => [0,5,12,18,24,33,45].findIndex(n=>Number(id)<=n);
  const normalize = text => text.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s・]/g,"");
  const index = catalog.map(([id,name,views]) => normalize([name,groups[group(id)],synonyms[group(id)],aliases[+id] || "",...views.map(v=>v[0])].join(" ")));
  let dialog,source,savedTop=0,lastId;
  function build() {
    dialog=document.createElement("dialog");
    dialog.className="lab-atlas";
    dialog.setAttribute("aria-label","筋肉図鑑");
    dialog.innerHTML='<header><button class="lab-return" hidden type="button">← 一覧</button><strong>筋肉図鑑</strong><button class="lab-close" aria-label="閉じる" type="button" autofocus>×</button></header>'+
      '<section class="lab-browse"><div class="lab-tools"><input type="search" aria-label="筋肉名や部位で検索" placeholder="筋肉名や部位で検索　例：ふくらはぎ">'+
      '<div class="lab-filters">'+groups.map((g,i)=>'<button type="button" data-fit="'+i+'" aria-pressed="'+(i===0)+'">'+g+'</button>').join("")+'</div></div>'+
      '<p role="status"></p><div class="lab-grid"></div></section><section class="lab-detail" hidden></section>';
    document.body.append(dialog);
    const search=dialog.querySelector("input");
    const grid=dialog.querySelector(".lab-grid");
    const area=dialog.querySelector(".lab-browse");
    const buttons=Array.from(dialog.querySelectorAll("[data-fit]"));
    let region=0;
    function filter() {
      const key=normalize(search.value);
      const rows=catalog.filter(([id],i)=>(!region || group(id)===region) && index[i].includes(key));
      area.querySelector("[role=status]").textContent=rows.length ? rows.length+" 件の筋肉図" : "該当する図がありません。部位や検索語を変えてみてください。";
      grid.innerHTML=rows.map(([id,name])=>'<button type="button" data-plate="'+id+'"><img src="/anatomy-45/im'+id+'.webp" alt="" loading="lazy" width="750" height="840"><span>'+name+'</span></button>').join("");
      area.scrollTop=0;
    }
    filter();
    search.addEventListener("input",filter);
    for (const b of buttons) b.onclick=()=>{
      region=Number(b.dataset.fit);
      for(const a of buttons) a.setAttribute("aria-pressed",String(a===b));
      filter();
    };
    dialog.onclick=e=>{
      const open=e.target.closest("[data-plate]");
      if(open){savedTop=area.scrollTop;detail(open.dataset.plate);return;}
      if(e.target===dialog || e.target.closest(".lab-close")) dialog.close();
      if(e.target.closest(".lab-return")) browse();
    };
    dialog.onclose=()=>{
      document.documentElement.classList.remove("lab-lock");
      if(source?.getClientRects().length)source.focus({preventScroll:true});
      else document.getElementById("menuButton")?.focus({preventScroll:true});
    };
  }
  function browse(){
    const area=dialog.querySelector(".lab-browse");
    dialog.querySelector(".lab-return").hidden=true;
    dialog.querySelector(".lab-detail").hidden=true;
    area.hidden=false;
    area.scrollTop=savedTop;
    const prev=area.querySelector('[data-plate="'+lastId+'"]');
    (prev||dialog.querySelector(".lab-close")).focus({preventScroll:true});
    if(prev)prev.scrollIntoView({block:"nearest"});
  }
  function detail(id,firstView=0){
    const row=catalog.find(item=>item[0]===id);
    if(!row)return;
    lastId=id;
    const [,name,views]=row;
    dialog.querySelector(".lab-return").hidden=false;
    dialog.querySelector(".lab-browse").hidden=true;
    const panel=dialog.querySelector(".lab-detail");
    panel.hidden=false;
    panel.innerHTML='<p>'+groups[group(id)]+'</p><h2 tabindex="-1">'+name+'</h2>'+
      '<div class="lab-filters">'+(views.length>1?views.map(([label],i)=>'<button type="button" data-angle="'+i+'">'+label.replace("｜"," ・ ")+'</button>').join(""):"")+'</div>'+
      '<figure><div class="lab-magnify"><img src="/anatomy-45/im'+id+'.webp" width="750" height="840" alt=""></div><figcaption><span aria-live="polite"></span><button class="lab-size" type="button" aria-pressed="false">＋ 2倍</button></figcaption></figure>'+
      '<small>緑色は対象の筋肉や腱です。位置を知るための模式図で、個人差や正確な付着範囲は表していません。</small>';
    const image=panel.querySelector("img");
    const angles=panel.querySelectorAll("[data-angle]");
    function select(i){
      const [label,cell,count]=views[i];
      image.alt=label.replace("｜","、")+"の位置を緑で示す模式図";
      image.style.objectPosition=(count>1?100*cell/(count-1):50)+"% 50%";
      panel.querySelector("figcaption span").textContent=label.replace("｜"," ・ ");
      angles.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)));
    }
    angles.forEach((b,i)=>b.onclick=()=>select(i));
    const magnify=panel.querySelector(".lab-magnify");
    const size=panel.querySelector(".lab-size");
    size.onclick=()=>{
      const zoomed=magnify.classList.toggle("is-big");
      size.setAttribute("aria-pressed",String(zoomed));
      size.textContent=zoomed?"− 元に戻す":"＋ 2倍";
      magnify.scrollTop=(magnify.scrollHeight-magnify.clientHeight)/2;
      magnify.scrollLeft=(magnify.scrollWidth-magnify.clientWidth)/2;
      magnify.tabIndex=zoomed?0:-1;
    };
    select(firstView);
    panel.scrollTop=0;
    panel.querySelector("h2").focus({preventScroll:true});
  }
  document.addEventListener("click",e=>{
    const open=e.target.closest("[data-open-atlas]");
    if(!open)return;
    source=open;
    window.HealthCheckSiteMenu?.close();
    if(!dialog)build();
    document.documentElement.classList.add("lab-lock");
    dialog.showModal();
    const id=open.dataset.openAtlas;
    if(id){savedTop=dialog.querySelector(".lab-browse").scrollTop; detail(id,Number(open.dataset.view)||0);}
    else browse();
  });
  // Keep reading size within the current tab. Do not store article names or answers.
  function readerTools(){
    const article=document.querySelector("main .article-template");
    const head=article?.querySelector(".article-head");
    if(!head || head.querySelector(".edition-size"))return;
    const toggle=document.createElement("button");
    toggle.className="edition-size";
    toggle.type="button";
    function sync(large){
      article.classList.toggle("edition-large",large);
      toggle.setAttribute("aria-pressed",String(large));
      toggle.textContent=large?"標準に戻す":"文字を大きく";
    }
    let large=false;
    try {large=sessionStorage.getItem("hcl-reading-size")==="large";}catch{}
    sync(large);
    toggle.onclick=()=>{
      large=!large;
      sync(large);
      try {sessionStorage.setItem("hcl-reading-size",large?"large":"standard");}catch{}
    };
    const crumb=head.querySelector(".article-breadcrumb");
    const row=document.createElement("div");
    row.className="edition-reading";
    head.prepend(row);
    if(crumb)row.append(crumb);
    row.append(toggle);
  }
  // Keep article results near the search field. Full lists still work without JS.
  function arrangeLibrary(){
    const categories=document.querySelector("#app > .library-major-categories");
    const heading=categories?.querySelector("h2");
    const links=categories?.querySelector(".library-category-grid");
    if(heading && links && !categories.querySelector("details")){
      const details=document.createElement("details");
      const summary=document.createElement("summary");
      summary.textContent="別のカテゴリーを選ぶ";
      details.append(summary,links);
      heading.classList.add("lab-sr");
      categories.append(details);
    }
    const banner=document.querySelector("#app > .library-check-banner-top");
    const results=document.querySelector("#app > .library-section:has(#libraryList)");
    if(banner && results && results.nextElementSibling!==banner) results.after(banner);
  }
  const guideTitle=document.querySelector(".body-guide-intro h1");
  if(guideTitle?.textContent.includes("｜")){
    const [title,sub]=guideTitle.textContent.split("｜");
    const subtitle=document.createElement("span");
    subtitle.className="edition-subtitle";
    subtitle.textContent=sub;
    guideTitle.replaceChildren(title,subtitle);
  }
  const root=document.getElementById("app")||document.getElementById("bodyCheckRoot");
  if(root){
    const update=()=>{
      readerTools();
      arrangeLibrary();
      const frame=root.querySelector(".hc-frame img");
      const plate=frame?.closest(".hc-plate");
      if(!plate || plate.hidden)return;
      const id=frame.src.match(/im(\d\d)\.webp/)?.[1];
      const row=catalog.find(item=>item[0]===id);
      if(!row)return;
      let zoom=plate.querySelector(".lab-zoom");
      if(!zoom){
        zoom=document.createElement("button");
        zoom.type="button";
        zoom.className="lab-zoom";
        zoom.textContent="図を拡大";
        zoom.setAttribute("aria-label","図を拡大");
        plate.append(zoom);
      }
      zoom.dataset.openAtlas=id;
      zoom.dataset.view=String(Math.max(0,row[2].findIndex(([label])=>frame.alt.startsWith(label.replace("｜","、")))));
    };
    new MutationObserver(update).observe(root,{childList:true,subtree:true});
    update();
  }
})();
