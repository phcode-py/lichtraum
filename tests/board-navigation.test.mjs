import test from 'node:test';
import assert from 'node:assert/strict';
import {boardZoom,wheelBoardZoom} from '../lib/board-navigation.ts';
test('board zoom reaches 10–800 percent and clamps extreme wheel input',()=>{
 assert.equal(boardZoom(.01),.1);assert.equal(boardZoom(20),8);assert.equal(boardZoom(NaN),1);
 assert.equal(wheelBoardZoom(8,-300),8);assert.equal(wheelBoardZoom(.1,300),.1);
 assert.ok(wheelBoardZoom(1,-1)>1&&wheelBoardZoom(1,-1)<1.01);
});
test('wheel zoom is reversible and proportional at different scales',()=>{
 for(const zoom of [.5,1,3])assert.ok(Math.abs(wheelBoardZoom(wheelBoardZoom(zoom,-100),100)-zoom)<1e-10);
 assert.ok(Math.abs(wheelBoardZoom(2,-50)/wheelBoardZoom(1,-50)-2)<1e-10);
});
