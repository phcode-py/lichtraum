import type {SunPosition} from './sun';

export type StudyPoint = {lat: number; lng: number};
export type ReflectingSurface = 'vertical' | 'horizontal';

const RAD = Math.PI / 180;
const DEGREES = 1 / RAD;
export const normaliseBearing = (angle: number) => ((angle % 360) + 360) % 360;
export const bearingDifference = (a: number, b: number) => Math.abs(normaliseBearing(a - b + 180) - 180);

export function directionToCamera(surface: StudyPoint, camera: StudyPoint) {
 const north = camera.lat - surface.lat;
 const east = (camera.lng - surface.lng) * Math.cos(surface.lat * RAD);
 const distance = Math.hypot(north, east) * 111320;
 return distance < 1 ? null : {bearing: normaliseBearing(Math.atan2(east, north) * DEGREES), distance};
}

export function reflectedSun(sun: SunPosition, surface: ReflectingSurface, facing: number): SunPosition | null {
 if (sun.elevation <= 0) return null;
 if (surface === 'horizontal') return {azimuth: normaliseBearing(sun.azimuth + 180), elevation: sun.elevation};
 if (bearingDifference(sun.azimuth, facing) >= 90) return null;
 return {azimuth: normaliseBearing(2 * facing - sun.azimuth), elevation: -sun.elevation};
}

export function matchingFacadeFacing(sunBearing: number, cameraBearing: number) {
 return normaliseBearing(sunBearing + normaliseBearing(cameraBearing - sunBearing + 180) / 2 - 90);
}
