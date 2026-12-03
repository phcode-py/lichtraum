import test from 'node:test';
import assert from 'node:assert/strict';
import {combinedWalkSummary} from '../lib/combine-walks.ts';
const walk=(id,start,end)=>({id,title:id,mine:true,status:'ended',shared:false,startedAt:start,endedAt:end,distance:100,duration:(end-start)/1000,path:[],participants:[]});
test('combining preserves pauses, chronological recordings and does not mutate sources',()=>{
 const early={...walk('early',1000,10000),path:[[8,47,1,0],[8.1,47,2,0],[8.2,47,3,7]]},late={...walk('late',20000,30000),path:[[9,47,20,0],[9.1,47,21,0]]};
 const before=JSON.stringify([early,late]);const result=combinedWalkSummary(late,early);
 assert.deepEqual(result.path.map(p=>[p[0],p[3]]),[[8,0],[8.1,0],[8.2,1],[9,2],[9.1,2]]);
 assert.equal(result.startedAt,1000);assert.equal(result.endedAt,30000);assert.equal(result.duration,19);assert.equal(result.distance,200);assert.equal(JSON.stringify([early,late]),before);
});
test('overlap caps walking duration and participants are deduplicated',()=>{
 const a={...walk('a',1000,11000),participants:[{id:'one',name:'One'}]},b={...walk('b',1000,11000),participants:[{id:'one',name:'One'},{id:'two',name:'Two'}]};
 const result=combinedWalkSummary(a,b);assert.equal(result.duration,10);assert.equal(result.participants.length,2);
});
test('same, unfinished and other people’s walks cannot be combined',()=>{
 const a=walk('a',1000,2000),b=walk('b',3000,4000);
 for(const other of [a,{...b,mine:false},{...b,status:'paused'},{...b,endedAt:null}])assert.equal(combinedWalkSummary(a,other),null);
});
