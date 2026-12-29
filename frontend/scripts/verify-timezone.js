import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const script=`import assert from 'node:assert/strict'; import {calculateKin} from './src/utils/tzolkin.js';
for(const [date,expected] of [['1987-10-07',107],['2026-12-29',125],['2024-02-28',131],['2024-02-29',0],['2024-03-01',132],['2027-07-26',74]]) {
 const [y,m,d]=date.split('-').map(Number);
 assert.equal(calculateKin(date),expected);assert.equal(calculateKin(new Date(y,m-1,d)),expected);assert.equal(calculateKin(new Date(y,m-1,d,23)),expected);
}
for(const date of ['2026-02-31','2025-02-29','2026-13-01','invalid'])assert.equal(calculateKin(date),null);`;
for(const tz of ['UTC','Europe/Madrid','America/Argentina/Buenos_Aires','Asia/Tokyo','America/Los_Angeles','Pacific/Auckland']){
 const r=spawnSync(process.execPath,['--input-type=module','-e',script],{env:{...process.env,TZ:tz},encoding:'utf8'});assert.equal(r.status,0,r.stderr);console.log(tz+' OK');
}
