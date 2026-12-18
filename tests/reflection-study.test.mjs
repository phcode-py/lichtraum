import test from 'node:test';
import assert from 'node:assert/strict';
import {bearingDifference, directionToCamera, matchingFacadeFacing, reflectedSun} from '../lib/reflection-study.ts';

test('a facade facing halfway between sun and camera reflects toward the camera', () => {
 const sun = {azimuth: 350, elevation: 25};
 const facing = matchingFacadeFacing(sun.azimuth, 30);
 assert.equal(facing, 10);
 assert.deepEqual(reflectedSun(sun, 'vertical', facing), {azimuth: 30, elevation: -25});
 assert.equal(reflectedSun(sun, 'vertical', 180), null);
});

test('flat water sends sunlight away from the sun and upward', () => {
 assert.deepEqual(reflectedSun({azimuth: 190, elevation: 15}, 'horizontal', 0), {azimuth: 10, elevation: 15});
 assert.equal(reflectedSun({azimuth: 190, elevation: -1}, 'horizontal', 0), null);
 assert.equal(bearingDifference(350, 10), 20);
});

test('camera direction uses the surface as the origin and rejects a coincident pin', () => {
 const surface = {lat: 47.37, lng: 8.54};
 assert.equal(directionToCamera(surface, surface), null);
 assert.equal(directionToCamera(surface, {lat: surface.lat, lng: 8.541}).bearing, 90);
});
