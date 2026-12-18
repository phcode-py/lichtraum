'use client';

import {useMemo, useState} from 'react';
import {Crosshair, MapPin, Search, X} from 'lucide-react';
import type {FeatureCollection, LineString, Point} from 'geojson';
import AtlasLoadFailure from './atlas-load-failure';
import {ImageViewButton} from './image-viewer';
import PhotoMap from './photo-map';
import MapPaperTapes from './map-paper-tapes';
import SunTool from './sun-tool';
import {emptyFilters, filterGallery, type GalleryPhoto} from '@/lib/gallery';
import {bearingDifference, directionToCamera, matchingFacadeFacing, reflectedSun, type ReflectingSurface, type StudyPoint} from '@/lib/reflection-study';
import {solarPosition, sunDirection, sunGuidePoint, SUN_ZONE, ZURICH} from '@/lib/sun';

const clock = new Intl.DateTimeFormat('en-GB', {timeZone: SUN_ZONE, dateStyle: 'medium', timeStyle: 'short'});
const coordinates = ({lng, lat}: StudyPoint) => [lng, lat];
const bearingLabel = (bearing: number) => `${Math.round(bearing) % 360}° ${sunDirection(bearing)}`;

type StudyProps = {photos: GalleryPhoto[]; loading: boolean; failed: boolean; onRetry: () => void};

export default function SunWeatherStudy({photos, loading, failed, onRetry}: StudyProps) {
 const [paperOpen, setPaperOpen] = useState(true);
 const [query, setQuery] = useState('');
 const [photoId, setPhotoId] = useState('');
 const [time, setTime] = useState(Date.now);
 const [shadows, setShadows] = useState(true);
 const [surface, setSurface] = useState<StudyPoint | null>(null);
 const [picking, setPicking] = useState(false);
 const [kind, setKind] = useState<ReflectingSurface>('vertical');
 const [facing, setFacing] = useState('');
 const choices = useMemo(() => filterGallery(photos.filter(photo => photo.mediaType !== 'video'), {...emptyFilters(), query}), [photos, query]);
 const photo = photos.find(item => item.id === photoId);
 const capture = photo?.conditions;
 const camera = capture ?? photo;
 const sunPoint = camera ?? ZURICH;
 const sunlight = solarPosition(time, sunPoint.lat, sunPoint.lng);
 const cameraDirection = surface && camera ? directionToCamera(surface, camera) : null;
 const requiredFacing = cameraDirection && sunlight.elevation > 0 ? matchingFacadeFacing(sunlight.azimuth, cameraDirection.bearing) : null;
 const validFacing = facing.trim() !== '' && Number(facing) >= 0 && Number(facing) <= 360;
 const reflection = kind === 'horizontal' || validFacing ? reflectedSun(sunlight, kind, Number(facing)) : null;
 const difference = reflection && cameraDirection ? bearingDifference(reflection.azimuth, cameraDirection.bearing) : null;
 const diagram = useMemo<FeatureCollection<LineString | Point>>(() => {
  const features: FeatureCollection<LineString | Point>['features'] = [];
  if (!camera) return {type: 'FeatureCollection', features};
  features.push({type: 'Feature', properties: {kind: 'camera'}, geometry: {type: 'Point', coordinates: coordinates(camera)}});
  if (surface) {
   const origin = coordinates(surface);
   const distance = Math.min(115, Math.max(50, cameraDirection?.distance ?? 0));
   features.push({type: 'Feature', properties: {kind: 'surface'}, geometry: {type: 'Point', coordinates: origin}});
   features.push({type: 'Feature', properties: {kind: 'camera'}, geometry: {type: 'LineString', coordinates: [origin, coordinates(camera)]}});
   if (sunlight.elevation > 0) features.push({type: 'Feature', properties: {kind: 'sun'}, geometry: {type: 'LineString', coordinates: [sunGuidePoint(sunlight.azimuth, distance, surface), origin]}});
   if (reflection) features.push({type: 'Feature', properties: {kind: 'reflection'}, geometry: {type: 'LineString', coordinates: [origin, sunGuidePoint(reflection.azimuth, distance, surface)]}});
  }
  return {type: 'FeatureCollection', features};
 }, [camera, cameraDirection?.distance, reflection?.azimuth, sunlight.azimuth, sunlight.elevation, surface]);

 function choosePhoto(id: string) {
  const next = photos.find(item => item.id === id);
  setPhotoId(id);
  setSurface(null);
  setPicking(false);
  setFacing('');
  setTime(next?.conditions?.capturedAt ?? Date.now());
 }

 return (
  <div className={`workspace atlas-paper-workspace sun-study-workspace${paperOpen ? ' section-open' : ''}${picking ? ' sun-study-picking' : ''}`}>
   {paperOpen && <MapPaperTapes/>}
   <aside className={`sidebar${paperOpen ? ' mobile-visible' : ''}`} aria-labelledby="sun-study-title">
    <button className="section-close" type="button" aria-label="Close Weather panel" onClick={() => {setPicking(false);setPaperOpen(false)}}><X size={17}/></button>
    <div className="intro sun-study-panel">
    <h1 className="section-display" id="sun-study-title">Weather</h1>
    <section className="sun-study-photo" aria-label="Photograph for the study">
     {failed ? <AtlasLoadFailure onRetry={onRetry}/> : loading ? <p role="status">Loading photographs…</p> : <>
      <label className="search"><Search size={16} aria-hidden="true"/><input type="search" aria-label="Find a photograph" placeholder="Search photos / places" value={query} onChange={event => setQuery(event.target.value)}/></label>
      <label className="sun-study-field">Atlas photograph<select value={photoId} onChange={event => choosePhoto(event.target.value)}>
       <option value="">{choices.length ? 'Choose a photograph' : 'No photographs found'}</option>
       {photo && !choices.some(item => item.id === photo.id) && <option value={photo.id}>{photo.title || photo.place}</option>}
       {choices.map(item => <option value={item.id} key={item.id}>{item.title || 'Untitled photograph'}{item.place ? ` · ${item.place}` : ''}</option>)}
      </select></label>
     </>}
     {photo && <figure className="sun-study-image">
      <ImageViewButton url={photo.url} title={photo.title}><img src={photo.url} alt={photo.title || 'Selected photograph'}/></ImageViewButton>
      <figcaption>{photo.place}{capture && ` · ${clock.format(capture.capturedAt)}`}</figcaption>
     </figure>}
     {photo && !capture && <p className="sun-study-note">No saved capture time. Set the date and time for this study below.</p>}
     {capture && time !== capture.capturedAt && <button className="sun-study-link" type="button" onClick={() => setTime(capture.capturedAt)}>Return to capture time</button>}
    </section>

    <section className="sun-study-reflection" aria-labelledby="reflection-study-title">
     <h2 id="reflection-study-title">Trace a reflection</h2>
     <p>Mark the window, wall or patch of water you think reflected the light.</p>
     <button className="sun-study-link" type="button" disabled={!photo} aria-pressed={picking} onClick={() => setPicking(!picking)}><MapPin size={15}/>{picking ? 'Cancel marking' : surface ? 'Move reflecting surface' : 'Mark reflecting surface'}</button>
     {surface && <>
      <label className="sun-study-field">Surface<select value={kind} onChange={event => setKind(event.target.value === 'horizontal' ? 'horizontal' : 'vertical')}><option value="vertical">Vertical glass or wall</option><option value="horizontal">Flat water or horizontal surface</option></select></label>
      {kind === 'vertical' && <label className="sun-study-field">Direction the surface faces (° from north)<input type="number" min="0" max="360" step="1" placeholder="Enter a compass bearing" value={facing} onChange={event => setFacing(event.target.value)}/></label>}
      <div className="sun-study-findings" aria-live="polite">
       {cameraDirection ? <dl>
        <div><dt>Toward camera</dt><dd>{bearingLabel(cameraDirection.bearing)}</dd></div>
        {requiredFacing !== null && kind === 'vertical' && <div><dt>Matching façade would face</dt><dd><button type="button" className="sun-study-bearing" title="Use this facing direction" onClick={() => setFacing(String(Math.round(requiredFacing) % 360))}>{bearingLabel(requiredFacing)}</button></dd></div>}
        {reflection && <div><dt>Modeled reflection</dt><dd>{bearingLabel(reflection.azimuth)} · {Math.round(Math.abs(reflection.elevation))}° {reflection.elevation < 0 ? 'down' : 'up'}</dd></div>}
        {difference !== null && <div><dt>Difference in map direction</dt><dd>{Math.round(difference)}°</dd></div>}
       </dl> : <p>Move the surface away from the camera pin to compare directions.</p>}
       {sunlight.elevation <= 0 ? <p>The sun is below the horizon at this time.</p> : kind === 'vertical' && validFacing && !reflection ? <p>The sun is behind this face at the selected time.</p> : null}
      </div>
      <p className="sun-study-note">The model assumes a smooth surface. Compare the ray’s up or down angle with the camera’s height relative to the surface. Other buildings, ripples and artificial light can change what you see.</p>
     </>}
    </section>
    <SunTool embedded initialLive={false} point={sunPoint} time={time} onTime={setTime} shadows={shadows} onShadowsChange={setShadows} savedWeather={time === capture?.capturedAt ? capture?.weather ?? undefined : undefined}/>
    </div>
   </aside>
   <section className="map-panel sun-study-map" aria-label="Reflection and shadow map">
    <PhotoMap photos={[]} selected={null} onSelect={() => {}} picking={picking} point={null} onPoint={point => {setSurface(point);setPicking(false)}} reset={0} sunTime={time} sunPoint={sunPoint} showBuildingShadows={shadows} studyDiagram={diagram} studyFocus={camera} onSunToggle={() => setShadows(value => !value)}/>
    <div className="map-heading">{paperOpen ? <span>Weather</span> : <button type="button" onClick={() => setPaperOpen(true)}>Weather</button>}</div>
    {picking && <div className="sun-study-map-instruction"><span role="status"><Crosshair size={16} aria-hidden="true"/> Mark the reflecting surface on the map</span><button type="button" onClick={() => setPicking(false)}>Cancel</button></div>}
    {camera && <div className="sun-study-legend" aria-label="Map legend"><span data-ray="camera">Camera</span>{surface && <><span data-ray="surface">Surface</span>{sunlight.elevation > 0 && <span data-ray="sun">Toward sun</span>}{reflection && <span data-ray="reflection">Reflected ray</span>}</>}</div>}
   </section>
  </div>
 );
}
