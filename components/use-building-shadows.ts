'use client';

import {useEffect, useRef} from 'react';
import type {GeoJSONSource, Map, MapSourceDataEvent} from 'maplibre-gl';
import type {SunPosition} from '@/lib/sun';
import {buildingShadows, EMPTY_SHADOWS, SHADOW_MIN_ZOOM} from '@/lib/building-shadows';

export function useBuildingShadows(map: Map | null, enabled: boolean, azimuth: number, elevation: number) {
 const sun = useRef<SunPosition>({azimuth, elevation});
 const refresh = useRef<(() => void) | null>(null);

 useEffect(() => {
  if (!map || !enabled) return;
  const source = map.getSource<GeoJSONSource>('building-shadows');
  if (!source) return;
  let footprints: ReturnType<Map['querySourceFeatures']> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const render = () => {
   timer = undefined;
   if (sun.current.elevation <= 0 || map.getZoom() < SHADOW_MIN_ZOOM) {
    source.setData(EMPTY_SHADOWS);
    return;
   }
   footprints ??= map.querySourceFeatures('city', {sourceLayer: 'building'});
   source.setData(buildingShadows(footprints, sun.current));
  };
  // Coalesce tile loads and slider changes before sending geometry to the map worker.
  const schedule = () => { timer ??= setTimeout(render, 65); };
  const refreshFootprints = () => { footprints = undefined; schedule(); };
  const sourceChanged = (event: MapSourceDataEvent) => {
   if (event.sourceId === 'city' && event.sourceDataType === 'content') refreshFootprints();
  };

  refresh.current = schedule;
  map.on('sourcedata', sourceChanged);
  map.on('moveend', refreshFootprints);
  schedule();
  return () => {
   refresh.current = null;
   clearTimeout(timer);
   map.off('sourcedata', sourceChanged);
   map.off('moveend', refreshFootprints);
   if (map.getSource('building-shadows') === source) source.setData(EMPTY_SHADOWS);
  };
 }, [map, enabled]);

 useEffect(() => {
  sun.current = {azimuth, elevation};
  refresh.current?.();
 }, [azimuth, elevation]);
}
