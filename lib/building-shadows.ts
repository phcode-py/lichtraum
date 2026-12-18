import type {Feature, FeatureCollection, Geometry, Polygon, Position} from 'geojson';
import type {SunPosition} from './sun';

export const SHADOW_MIN_ZOOM = 14;
export const MAX_SHADOW_METRES = 400;
export const EMPTY_SHADOWS: FeatureCollection<Polygon> = {type: 'FeatureCollection', features: []};

const RAD = Math.PI / 180;
const METRES_PER_DEGREE = 111320;

function mapHeight(value: unknown): number | undefined {
 const height = typeof value === 'string' && value.trim() ? Number(value) : value;
 return typeof height === 'number' && Number.isFinite(height) && height >= 0 ? height : undefined;
}

/** Project flat-roof building volumes onto a flat ground plane. */
export function buildingShadows(buildings: readonly Feature<Geometry>[], sun: SunPosition): FeatureCollection<Polygon> {
 if (!Number.isFinite(sun.elevation) || !Number.isFinite(sun.azimuth) || sun.elevation <= 0 || sun.elevation >= 90) return EMPTY_SHADOWS;
 const metresPerMetre = 1 / Math.tan(sun.elevation * RAD);
 const bearing = (sun.azimuth + 180) * RAD;
 const east = Math.sin(bearing);
 const north = Math.cos(bearing);
 const features: Feature<Polygon>[] = [];
 const add = (coordinates: Position[][]) => features.push({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates}});

 for (const {geometry, properties} of buildings) {
  if ((geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') || properties?.hide_3d === true || properties?.hide_3d === 1) continue;
  const height = mapHeight(properties?.render_height) ?? 5;
  const base = mapHeight(properties?.render_min_height) ?? 0;
  if (height <= base) continue;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const near = Math.min(MAX_SHADOW_METRES, base * metresPerMetre);
  const far = Math.min(MAX_SHADOW_METRES, height * metresPerMetre);
  if (far <= near) continue;

  for (const rings of polygons) {
   const origin = rings[0]?.[0];
   if (!origin) continue;
   const longitudeScale = METRES_PER_DEGREE * Math.cos(origin[1] * RAD);
   const shift = (ring: Position[], metres: number) => ring.map(([lng, lat]) => [lng + east * metres / longitudeScale, lat + north * metres / METRES_PER_DEGREE]);
   const roof = rings.map(ring => shift(ring, far));
   const bottom = near ? rings.map(ring => shift(ring, near)) : rings;
   add(roof);
   if (near) add(bottom);
   // The projected walls join the roof to the base, including walls around courtyards.
   bottom.forEach((ring, ringIndex) => {
    const projected = roof[ringIndex];
    for (let i = 1; i < ring.length; i++) {
     const a = ring[i - 1], b = ring[i];
     const cross = (b[0] - a[0]) * (projected[i][1] - b[1]) - (b[1] - a[1]) * (projected[i][0] - b[0]);
     if (Math.abs(cross) > 1e-14) add([[a, b, projected[i], projected[i - 1], a]]);
    }
   });
  }
 }
 return {type: 'FeatureCollection', features};
}
