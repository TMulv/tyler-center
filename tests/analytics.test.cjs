const {test} = require('node:test');
const assert = require('node:assert/strict');
const {shouldTrack, needsConsent, campaign, currentView} = require('../analytics.js');

const windowEl=({hidden=false,classes=[],zIndex='',edition}={})=>({
  hidden, style:{zIndex}, classList:{contains:name=>classes.includes(name)},
  querySelector:()=>edition?{textContent:edition}:null
});
const doc=(chat,email)=>({querySelector:selector=>selector==='#appWindow'?chat:email});
const closed=windowEl({classes:['hidden-window']}), noEmail=windowEl({hidden:true});

test('only the live site with a real ID is tracked, never the embedded preview',()=>{
  assert.equal(shouldTrack('G-ABC123','tyler.center',false),true);
  assert.equal(shouldTrack('','tyler.center',false),false);
  assert.equal(shouldTrack('G-ABC123','localhost',false),false);
  assert.equal(shouldTrack('G-ABC123','tyler.center',true),false);
});
test('European and unknown time zones are asked before tracking',()=>{
  for(const zone of ['Europe/Paris','Europe/London','Atlantic/Canary','Indian/Reunion','UTC',undefined])assert.equal(needsConsent(zone),true,String(zone));
  for(const zone of ['America/New_York','Asia/Tokyo','Australia/Sydney'])assert.equal(needsConsent(zone),false,zone);
});
test('campaign tags are kept and other parameters dropped',()=>{
  assert.equal(campaign('?utm_source=resume&email=a%40b.com&utm_medium=pdf'),'?utm_source=resume&utm_medium=pdf');
  assert.equal(campaign('?project-preview=1'),'');
});
test('each channel and the email app report as separate pages',()=>{
  assert.equal(currentView(doc(windowEl(),noEmail),'articles','read-later').path,'/view/read-later');
  assert.equal(currentView(doc(windowEl(),noEmail),'home').path,'/view/about');
  assert.equal(currentView(doc(closed,windowEl()),'home').path,'/view/email');
  const reading=windowEl({classes:['reading-email'],edition:'Monday, October 5'});
  assert.equal(currentView(doc(closed,reading),'home').path,'/view/email/monday-october-5');
  assert.equal(currentView(doc(closed,noEmail),'home'),null);
});
test('the front window wins when both are open',()=>{
  const view=currentView(doc(windowEl({zIndex:'12'}),windowEl({zIndex:'11'})),'watch','watch-or-listen-later');
  assert.equal(view.path,'/view/watch-or-listen-later');
});
test('a private saved channel reports no page or name',()=>{
  assert.deepEqual(currentView(doc(windowEl(),noEmail),'private'),{private:true});
});
