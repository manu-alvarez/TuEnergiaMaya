import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildPublicReading,requestPublicReading} from '../src/services/symbolicReadings.js';
const fake={kinNumber:107,date:'1987-10-07',name:'NO ENVIAR',history:['NO ENVIAR'],zodiacSign:'Libra',archetypeNumber:7};
test('four public readings preserve the canonical calculated symbols and exclude unrelated fields',()=>{
 for(const kind of ['oracle','observatory','astrology','archetype']){
   const p=buildPublicReading(kind,fake);
   assert.match(p,/Kin 107: Mano Eléctrica Azul/);
   assert.doesNotMatch(p,/1987-10-07|NO ENVIAR/);
   assert.ok(Buffer.byteLength(p)<6000);
 }
 const oracle=buildPublicReading('oracle',fake);
 assert.match(oracle,/Guía: Mono/);assert.match(oracle,/Análogo: Humano/);assert.match(oracle,/Antípoda: Tierra/);assert.match(oracle,/Oculto: Mago/);assert.match(oracle,/tono complementario 11/);
 assert.match(buildPublicReading('astrology',fake),/Libra/);
 assert.match(buildPublicReading('archetype',fake),/El Avatar/);
 assert.match(buildPublicReading('observatory',fake),/no afirmes coincidencias de nacimiento/);
 assert.throws(()=>buildPublicReading('oracle',{kinNumber:0}));
 assert.throws(()=>buildPublicReading('astrology',{kinNumber:107,zodiacSign:'Libra; identidad secreta'}));
 assert.throws(()=>buildPublicReading('archetype',{archetypeNumber:22}));
});
test('all four send a single consent-gated anonymous request with existing assist contract',async()=>{
 const calls=[];const mock=async(u,p)=>{calls.push(JSON.parse(p.body));return {ok:true,json:async()=>({ok:true,text:'Lectura ficticia'})}};
 for(const kind of ['oracle','observatory','astrology','archetype']){
   await assert.rejects(requestPublicReading(kind,fake,'',true,mock));
   await assert.rejects(requestPublicReading(kind,fake,'token',false,mock));
   assert.equal(await requestPublicReading(kind,fake,'token',true,mock),'Lectura ficticia');
 }
 assert.equal(calls.length,4);
 for(const call of calls){
   assert.deepEqual(Object.keys(call).sort(),['app','consent','task','text','turnstileToken'].sort());
   assert.equal(call.app,'tu-energia-maya');assert.equal(call.task,'assist');assert.equal(call.consent,true);
   assert.doesNotMatch(call.text,/1987-10-07|NO ENVIAR/);
 }
});
test('429 fail closed without retry or private provider',async()=>{
 let calls=0;
 const mock=async()=>{calls++;return {ok:false,status:429}};
 await assert.rejects(requestPublicReading('oracle',fake,'token',true,mock),/Cuota gratuita agotada/);
 assert.equal(calls,1);
});
test('all four callsites render expansion on original UI, no automatic inference',()=>{
 for(const [path,kind] of [['App.jsx','oracle'],['components/ObservatorioModal.jsx','observatory'],['components/AstroFusionModal.jsx','astrology'],['components/ArchetypesView.jsx','archetype']]){
   const s=readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
   assert.match(s,new RegExp('kind="'+kind+'"'));
 }
 const widget=readFileSync(new URL('../src/components/ReadingExpansion.jsx',import.meta.url),'utf8');
 assert.match(widget,/disabled=\{busy\|\|!selected\|\|!token\}/);
 assert.match(widget,/setToken\(''\);setSelected\(false\)/);
 assert.match(widget,/key=\{revision\}/);
 assert.match(widget,/await localRead\(\)/);
});
