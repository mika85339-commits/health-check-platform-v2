"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class Element {
  constructor(){ this.children=[]; this.style={}; this.handlers={}; }
  setAttribute(k,v){ this[k]=v; }
  addEventListener(k,fn){ this.handlers[k]=fn; }
  append(...nodes){ this.children.push(...nodes); }
  prepend(node){ this.children.unshift(node); }
  replaceChildren(...nodes){ this.children=nodes; }
  querySelector(selector){
    for(const node of this.children){
      if("."+node.className===selector) return node;
      const nested=node.querySelector(selector);
      if(nested) return nested;
    }
    return null;
  }
}
const pending=[];
class Image extends Element {
  set src(url){ this.url=url; if(this.onload)pending.push(this); }
  load(width=1500){ this.naturalWidth=width; this.naturalHeight=840; this.onload(); }
}
const host={};
const atlas=fs.readFileSync(path.join(__dirname,"../anatomy-45/atlas.js"),"utf8");
vm.runInNewContext(atlas,{window:host,document:{createElement:()=>new Element()},Image});
const {mount}=host.HealthCheckAtlas;
const root=new Element();
mount(root,"shoulder","shoulder_deltoid");
const panel=root.querySelector(".hc-plate"), frame=root.querySelector(".hc-frame");
const controls=root.querySelector(".hc-views").children;
assert.equal(controls.length,2);
assert.equal(pending[0].url,"/anatomy-45/im09.webp");
assert(panel.hidden);
pending[0].onerror();
assert(root.querySelector(".hc-retry"));
root.querySelector(".hc-retry").handlers.click();
pending[1].load(0);
assert(panel.hidden);
root.querySelector(".hc-retry").handlers.click();
pending[2].load();
assert.equal(panel.hidden,false);
assert.equal(frame.children[0],pending[2]);
assert.equal(controls[0]["aria-pressed"],"true");
controls[0].handlers.click();
controls[1].handlers.click();
pending[4].load();
pending[3].load();
pending[3].onerror();
assert.equal(frame.children[0],pending[4]);
assert.equal(controls[1]["aria-pressed"],"true");
assert(!root.querySelector(".hc-retry"));
const wrong=new Element();
mount(wrong,"knee","shoulder_deltoid");
assert(wrong.hidden);
assert.equal(pending.length,5);
console.log("Regional plates, retry, dimensions, stale events and part boundaries passed.");
