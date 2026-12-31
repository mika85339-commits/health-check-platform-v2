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
  "return { getPartMeta, set(values){ Object.assign(state, values); }, calculate, renderBodyDiscovery, renderComparison, initialCandidateIndex, motionLink, motionClues, context: result => aiHandoffContexts.get(result), pendingAdaptiveQuestion, calculateByPart, renderResult, reviewText, assessMotionConsistency, currentSteps, comparableRows };"
);
const location = {hostname:"health-check-platform-v2.netlify.app",search:"",origin:"https://health-check-platform-v2.netlify.app"};
const host = { location, HealthCheckPrecisionPersistence:require("../precision-persistence"),HealthCheckBodyPlatform:require("../body-platform") };
for(const id of ["neck","shoulder","back","lowback","hip","buttock","thigh","knee","lowerleg","ankle","sole","elbow","wrist"]){
  const version = id === "neck" ? "2-2" : id === "shoulder" ? "1-2" : "1";
  const engine = require("../" + id + "-candidate-precision-v" + version);
  host["HealthCheck" + id[0].toUpperCase()+id.slice(1) + "PrecisionV" + version.replace("-","")] = engine;
}
vm.runInNewContext(fs.readFileSync(path.join(root,"anatomy-45/atlas.js"),"utf8"), {window:host});
vm.runInNewContext(source, { window:host, location, URL, URLSearchParams, Date, Math, Intl, localStorage:{getItem:()=>null},sessionStorage:{},document:{dispatchEvent(){}}, CustomEvent:function(){} });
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

const stats={total:0,prior:0,single:0,pair:0,byRule:{},changedOrder:0,unset:0};
let issues=[];
const outcomes = {},noPlate=new Set();
for(const {id,questions,painLocations} of parts()){
  const acts=[...combinations(questions.filter(q=>q!=="movement_unclear"),1,3),["movement_unclear"]];
  for (const loc of painLocations) for (const actions of acts){
    const key=[id,loc,actions.join(",")].join("/"),r=choose(id,loc,actions);
    const html=app.renderResult(),before=app.calculateByPart();stats.total++;
    assert(r.assessment,key);
    assert(!/全身図|body-muscles-|history-body-visual|result-muscle-visual/.test(html),key);
    if(html.includes("muscleVisualFigure"))for(const m of r.topMuscles){
      const views=host.HealthCheckAtlas.comparisonViews(r.regionId,m.muscleId);
      if(!views.length)noPlate.add(m.muscleId);
    }
    if(before.candidateStatus==="ranked")stats.prior++;
    const st=r.candidateStatus, rule=r.assessment.rule||st;
    const prompt=app.reviewText(r);
    for(const section of ["【聞きたいこと】","【私の回答】","【サイトの結果】","病名や原因を断定せず"])
      assert(prompt.includes(section),key);
    assert(!/undefined|NaN|https?:|\[object |[a-z]+_[a-z]+/.test(prompt),key);
    assert(!prompt.includes(r.diagnosisId),key);
    assert.equal(prompt.includes("主な候補（場所と動き）"),st==="ranked",key);
    assert(html.includes("質問文をコピー") && html.includes("AIへの自動送信はありません"),key);
    if(["unclear","breathing"].includes(rule)) {
      for(const m of r.topMuscles) assert(!prompt.includes(m.name),key);
      assert(prompt.includes(rule==="breathing"?"受診を急ぐ目安":"筋肉を絞れなかった"),key);
    }
    if(["nearby","weak"].includes(rule))assert(!prompt.includes("場所と動きからの候補"),key);
    if(!outcomes[rule])outcomes[rule]=key;
    stats.byRule[rule]=(stats.byRule[rule]||0)+1;
    if(st==="ranked"){
      stats.single++;
      assert.equal(before.candidateStatus,"ranked",key);
      assert(r.assessment.leadId&&r.assessment.leadId===r.topMuscles[0].muscleId,key);
      assert.equal(r.topMuscles.filter(m=>m.rank===1).length,1,key);
      assert(actions.every(a=>r.topMuscles[0].matchedMotions.includes(a)),key);
      assert(!r.assessment.unmatched.length,key);
    } else if(st==="tied"&&r.topMuscles.filter(m=>m.rank===1).length<2){stats.unset++;if(issues.length<4)issues.push([key,"tied"])}
    assert(!/undefined|NaN|匿名傾向|運営・監修|clinic-profile|submitSupabase/.test(html), key);
    assert(html.includes('id="resultMuscleStageTitle"') && html.includes("診断ではありません"),key);
    if(html.includes('id="motionPair"')){
      stats.pair++;
      assert.equal((html.match(/data-open-atlas=/g)||[]).length,2,key);
      assert.equal((html.match(/data-switch=/g)||[]).length,2,key);
    }
    if(rule==="unclear")assert(!html.includes("muscleVisualFigure"),key);
    for(const m of r.topMuscles)assert(!m.reviewMotions.some(id=>m.matchedMotions.includes(id)),key);
    if(actions.length>1){
      const rev=choose(id,loc,[...actions].reverse());
      if(rev.candidateStatus!==st||rev.assessment.leadId!==r.assessment.leadId) {stats.changedOrder++;if(issues.length<4)issues.push([key,"order"])}
    }
  }
}
const danger=app.calculateByPart();danger.hasDanger=true;danger.dangerSigns=["テスト"];
app.assessMotionConsistency(danger);
assert.equal(danger.assessment.rule,"safety");assert(!app.renderBodyDiscovery(danger).includes("muscleVisualFigure"));
assert(app.reviewText(danger).includes("受診を急ぐ目安"));
assert(app.reviewText(danger).includes("テスト"));
assert(!app.reviewText(danger).includes("候補の筋肉"));
assert.equal(stats.unset,0);assert.equal(stats.changedOrder,0);
let adaptive=0;
const neck=parts().find(p=>p.id==="neck");
for(const side of ["right","left","both","center"])for(const where of neck.painLocations)for(const motions of combinations(neck.questions.filter(q=>q!=="movement_unclear"),1,3)){
  choose("neck",where,motions);
  app.set({side});
  const question=app.pendingAdaptiveQuestion();
  if(!question)continue;
  for(const answer of ["yes","no"]){
    app.set({adaptiveQuestion:question,adaptiveAnswer:answer});
    const y=app.calculate();
    assert.equal(y.answers.situations.includes(question.movement),answer==="yes");
    assert.equal(app.reviewText(y).includes("→ いいえ"),answer==="no");
    assert.equal(app.currentSteps().filter(x=>x==="adaptive").length,1);
    assert(!app.renderResult().includes("undefined"));
    adaptive++;
  }
}
const knee=choose("knee","knee_back",["extend","flex"]);
assert.equal(knee.assessment.rule,"partial");
assert(app.reviewText(knee).includes("判断材料が足りない動き　膝を伸ばす時"));
assert.equal(knee.topMuscles[0].muscleId,"knee_hamstrings");
assert(app.renderComparison(knee).includes("主な働き"));
const neckRef=choose("neck","neck_front",["look_up"]);
assert(!neckRef.assessment.leadId);
assert(app.reviewText(neckRef).includes("参考のみ"));
const shoulderPrompt=app.reviewText(choose("shoulder","shoulder_front",["front_raise","side_raise"]));
assert.equal(shoulderPrompt.split("三角筋").length,2);
assert(shoulderPrompt.includes("動きからの候補　棘上筋（腕を横から上げる時）"));
assert(!shoulderPrompt.includes("肩甲下筋"));
const ankle=choose("ankle","ankle_front",["ankle_up","ankle_down","toes_up"]);
assert.equal(new Set(app.comparableRows(ankle).slice(0,2).flatMap(r=>Array.from(r.item.matchedMotions))).size,3);
console.log({stats,adaptive,unmapped:[...noPlate]});
assert.equal(stats.total,2582);
assert.equal(adaptive,72);
assert.equal(noPlate.size,0);
const shoulder=choose("shoulder","shoulder_front",["front_raise","side_raise"]);
assert.equal(app.motionClues(shoulder,shoulder.topMuscles[0]).length,2);
assert(!app.renderComparison({...knee,hasDanger:true}));
assert.equal(app.renderComparison(choose("knee","knee_back",["flex","extend"])),app.renderComparison(knee));
assert(knee.topMuscles.find(m=>m.muscleId==="knee_popliteus").reviewMotions.includes("flex"));
