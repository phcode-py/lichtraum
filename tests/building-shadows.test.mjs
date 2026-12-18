import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingShadows, MAX_SHADOW_METRES} from '../lib/building-shadows.ts';

const footprint = [[0, 0], [.001, 0], [.001, .001], [0, .001], [0, 0]];
const building = {
 type: 'Feature',
 geometry: {type: 'Polygon', coordinates: [footprint]},
 properties: {render_height: 12},
};

function roofAt(azimuth, elevation, feature = building) {
 return buildingShadows([feature], {azimuth, elevation}).features[0].geometry.coordinates;
}

test('building height sets the shadow length and the shadow points away from the sun', () => {
 assert.ok(Math.abs(roofAt(90, 45)[0][0][0] * 111320 + 12) < .001);
 assert.ok(Math.abs(roofAt(270, 45)[0][0][0] * 111320 - 12) < .001);
 assert.ok(roofAt(90, 20)[0][0][0] < roofAt(90, 45)[0][0][0]);
});

test('roof projection preserves courtyards and handles separately mapped building parts', () => {
 const courtyard = [[.0003, .0003], [.0003, .0007], [.0007, .0007], [.0007, .0003], [.0003, .0003]];
 const multipart = {...building, geometry: {type: 'MultiPolygon', coordinates: [[footprint, courtyard], [footprint.map(([x, y]) => [x + .002, y])]]}};
 const {features} = buildingShadows([multipart], {azimuth: 180, elevation: 45});
 assert.equal(features[0].geometry.coordinates.length, 2);
 assert.ok(features.some(({geometry}) => geometry.coordinates[0][0][0] === .002));
});

test('night produces no direct building shadows and the near-horizon projection is bounded', () => {
 assert.equal(buildingShadows([building], {azimuth: 90, elevation: 0}).features.length, 0);
 assert.equal(buildingShadows([building], {azimuth: 90, elevation: -1}).features.length, 0);
 assert.ok(Math.abs(roofAt(90, .01)[0][0][0] * 111320 + MAX_SHADOW_METRES) < .001);
});
