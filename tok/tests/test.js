// node --test tok/tests/test.js
const test=require('node:test'),a=require('node:assert');
const {APPS,EXAMPLE,calc,savings,heatCompare}=require('../rules.js');
const clone=o=>JSON.parse(JSON.stringify(o));
test('example household costs a plausible amount',()=>{const r=calc(EXAMPLE);a.ok(r.eur>60&&r.eur<95,r.eur);a.ok(r.kwh>400&&r.kwh<600,r.kwh)});
test('a 2 kW heater 8 hours a day costs about 53 euro a month',()=>{const r=calc({co:'eh',on:{rad:{v:8}}});a.ok(Math.abs(r.eur-52.5)<1,r.eur)});
test('night always costs less than day',()=>{const s=clone(EXAMPLE);s.on.wm.night=true;a.ok(calc(s).eur<calc(EXAMPLE).eur)});
test('heater to air conditioner saves 60%',()=>{const s={co:'eh',on:{rad:{v:8}}},R=calc(s);a.ok(Math.abs(savings(s,R)[0].eur-R.eur*.6)<.01)});
test('saved money never exceeds the bill and is never negative',()=>{for(const co of['eh','evn','ep']){const s={co,on:Object.fromEntries(APPS.map(x=>[x.id,{v:6,o:x.opts.length-1}]))},R=calc(s);for(const x of savings(s,R))a.ok(x.eur>0&&x.eur<R.eur,x.id)}});
test('air conditioner is the cheapest way to heat',()=>{const l=heatCompare(EXAMPLE,calc(EXAMPLE)).list;a.equal(Math.min(...l.map(x=>x[1])),l[2][1])});
test('ids are unique',()=>a.equal(new Set(APPS.map(x=>x.id)).size,APPS.length));
