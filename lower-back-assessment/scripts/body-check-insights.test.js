"use strict";
// Run with node scripts/body-check-insights.test.js. Synthetic selections only.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { combinations } = require("./body-check-audit-utils");
const root = path.resolve(__dirname,"..");
const source = fs.readFileSync(path.join(root,"body-check-ui.js"),"utf8").replace(
  "return { init, localRecords, getPartMeta };",
  "return { getPartMeta, set(values){ Object.assign(state, values); }, calculate, renderBodyDiscovery, renderComparison, initialCandidateIndex, motionLink, motionClues, context: result => aiHandoffContexts.get(result), pendingAdaptiveQuestion };"
);
const location = {hostname:"health-check-platform-v2.netlify.app",search:"",origin:"https://health-check-platform-v2.netlify.app"};
const host = { location, HealthCheckPrecisionPersistence:require("../precision-persistence"),HealthCheckBodyPlatform:require("../body-platform") };
for(const id of ["neck","shoulder","back","lowback","hip","buttock","thigh","knee","lowerleg","ankle","sole","elbow","wrist"]){
  const version = id === "neck" ? "2-2" : id === "shoulder" ? "1-2" : "1";
  const engine = require("../" + id + "-candidate-precision-v" + version);
  host["HealthCheck" + id[0].toUpperCase()+id.slice(1) + "PrecisionV" + version.replace("-","")] = engine;
}
vm.runInNewContext(fs.readFileSync(path.join(root,"anatomy-45/atlas.js"),"utf8"), {window:host});
vm.runInNewContext(source, { window:host, location, URL, URLSearchParams, Date, Math, Intl, document:{dispatchEvent(){}}, CustomEvent:function(){} });
const app = host.createBodyCheck({ $:()=>null,$$:()=>[],STORAGE_KEY:"test",copyText(){} });
function choose(id, painLocation, situations){
  app.set({primaryPart:id, selectedParts:[id], painLocation, side:id==="back"?"":"right",
    situations, symptoms:[], timing:"", spread:"", adaptiveAnswer:"", adaptiveQuestion:null});
  return app.calculate();
}
function parts(){
  return app.getPartMeta().map(({id})=>{
    app.set({primaryPart:id, selectedParts:[id]});
    return app.getPartMeta().find(p=>p.id===id);
  });
}
let tested = 0, ranked = 0, changed = 0, ties = 0, pairs = 0;
assert.equal(parts().length,13);
for (const { id, questions, painLocations } of parts()) {
  const motions = combinations(questions.filter(q=>q !== "movement_unclear"),1,3);
  motions.push(["movement_unclear"]);
  for(const place of painLocations) for(const actions of motions) {
    const result = choose(id, place, actions);
    const rows = result.topMuscles;
    const context = app.context(result)?.[id+"Precision"];
    const top = context?.top || context?.frontier || context?.unionFrontier || rows.filter(r=>r.rank===1).map(r=>r.muscleId);
    const initial = app.initialCandidateIndex(result);
    const html = app.renderBodyDiscovery(result);
    const comparison = app.renderComparison(result);
    const key = [id, place, ...actions].join("/");
    tested++;
    if(result.candidateStatus === "ranked"){
      assert.equal(top.length,1,key);
      assert.equal(rows[initial].muscleId,top[0],key);
      assert(html.includes('<div class="focus-answer"><strong>'+rows[initial].name+'</strong>'),key);
      assert.equal(html.match(/data-muscle-candidate="(\d+)"/)?.[1], String(initial),key);
      ranked++;
      if(rows[0].muscleId!==top[0])changed++;
    }
    if(result.candidateStatus!=="ranked") assert(!html.includes('class="focus-answer"'),key);
    if(result.candidateStatus === "tied" && rows.some(r=>r.displayGroup==="Main"&&top.includes(r.muscleId))){
      assert(top.includes(rows[initial].muscleId), key);
      if(!top.includes(rows[0].muscleId))ties++;
    }
    if (rows.length) {
      assert.equal((html.match(/aria-selected="true"/g)||[]).length,1,key);
      assert(html.includes('data-muscle-candidate="'+initial+'" aria-selected="true"'), key);
      assert(html.includes('id="resultHeroTitle">'+rows[initial].name+'</h1>'),key);
    }
    assert.equal(html.includes("data-show-pair"),Boolean(comparison), key);
    if(comparison) {
      pairs++;
      assert.equal((comparison.match(/data-open-atlas=/g)||[]).length,2,key);
      assert(!comparison.includes("undefined"),key);
    }
    for(const item of rows) {
      const links = app.motionClues(result, item);
      if(["Related","Reference"].includes(item.displayGroup))assert.equal(links.length,0,key);
      else assert.equal(links.length,item.matchedMotions.length,key);
    }
    if(place==="location_unclear"||actions.includes("movement_unclear"))assert(!comparison,key);
  }
}
const knee = choose("knee","knee_back",["extend","flex"]);
assert.equal(knee.topMuscles[app.initialCandidateIndex(knee)].muscleId,"knee_hamstrings");
const pair = app.renderComparison(knee);
assert(pair.includes("主な働き") && pair.includes("補助的な関係"));
assert(pair.includes("ハムストリングスが主に働き、腓腹筋がその動きを助けます"));
assert(pair.includes("「膝を伸ばす時」は、この2つの比較には使っていません。"));
assert.equal(app.motionLink(knee,knee.topMuscles.find(m=>m.muscleId==="knee_popliteus"),"flex"),"参考の動き");
assert.equal(app.renderComparison(choose("knee","knee_back",["flex","extend"])),pair);
const neck = choose("neck","neck_front",["look_down","look_up"]);
assert.equal(app.motionLink(neck, neck.topMuscles[0], "look_up"),"伸ばされる方向");
const shoulder = choose("shoulder","shoulder_front",["front_raise","side_raise"]);
assert.equal(app.motionClues(shoulder,shoulder.topMuscles[0]).length,2);
assert(!app.renderComparison({...shoulder,hasDanger:true}));
console.log({tested,ranked,changed,ties,pairs});

