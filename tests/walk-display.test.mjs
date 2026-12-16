import test from 'node:test';
import assert from 'node:assert/strict';
import {formatDuration,formatWalkDates,walkMinutes} from '../lib/walks.ts';
test('walk durations always show whole minutes, including hour boundaries',()=>{
 for(const [seconds,expected] of [[0,'0 min'],[59,'0 min'],[60,'1 min'],[1859,'30 min'],[3599,'59 min'],[3600,'60 min'],[7261,'121 min']])assert.equal(formatDuration(seconds),expected);
 assert.equal(walkMinutes(-1),0);assert.equal(walkMinutes(NaN),0);
});
test('walk summaries use Swiss start and end clocks without seconds',()=>{
 assert.equal(formatWalkDates({startedAt:Date.parse('2026-12-16T08:05:47Z'),endedAt:Date.parse('2026-12-16T08:35:59Z'),status:'ended'}),'16 Dec 2026 · 09:05–09:35');
 assert.equal(formatWalkDates({startedAt:Date.parse('2026-12-16T22:45:12Z'),endedAt:Date.parse('2026-12-17T00:05:34Z'),status:'ended'}),'16 Dec 2026 · 23:45–17 Dec 2026 · 01:05');
 assert.equal(formatWalkDates({startedAt:Date.parse('2026-06-15T08:00:15Z'),endedAt:null,status:'recording'}),'15 Jun 2026 · 10:00–now');
 assert.match(formatWalkDates({startedAt:Date.parse('2026-06-15T08:00:15Z'),endedAt:null,status:'paused'}),/10:00–paused$/);
});
