import {emptyTags,filterGallery,type GalleryPhoto,type PhotoTags} from './gallery';
import {paperCategory,type PaperCategory,type PaperMaterial} from './papers';
export type PaperFilters={group:PaperCategory|'all';material:PaperMaterial|'all';tags:PhotoTags;untagged:boolean;walk?:string};
export const emptyPaperFilters=():PaperFilters=>({group:'all',material:'all',tags:emptyTags(),untagged:false,walk:''});
export function paperHasTags(tags:PhotoTags){return !!(tags.imageTypes.length||tags.weather.length||tags.timeOfDay||tags.area)}
export function paperMatchesFilters(paper:{title:string;category?:PaperCategory;material?:PaperMaterial},tags:PhotoTags|undefined,filters:PaperFilters,walkId=''){
 const value=tags??emptyTags(),wanted=filters.tags;
 return (!filters.walk||(filters.walk==='any'?!!walkId:filters.walk==='none'?!walkId:filters.walk===walkId))
  &&(filters.group==='all'||paperCategory(paper)===filters.group)
  &&(filters.material==='all'||(paper.material??'opaque')===filters.material)
  &&(!filters.untagged||!paperHasTags(value))
  &&(!wanted.imageTypes.length||wanted.imageTypes.some(id=>value.imageTypes.includes(id)))
  &&(!wanted.weather.length||wanted.weather.some(id=>value.weather.includes(id)))
  &&(!wanted.timeOfDay||wanted.timeOfDay===value.timeOfDay)
  &&(!wanted.area||wanted.area===value.area);
}
export function paperFilterCount(filters:PaperFilters){return Number(!!filters.walk)+Number(filters.group!=='all')+Number(filters.material!=='all')+Number(filters.untagged)+filters.tags.imageTypes.length+filters.tags.weather.length+Number(!!filters.tags.timeOfDay)+Number(!!filters.tags.area)}

export function hasPhotoPaperFilters(filters:PaperFilters){return filters.untagged||paperHasTags(filters.tags)}
/** Use precisely the atlas matching rules, including saved time/weather conditions. */
export function filterPaperPhotos(photos:GalleryPhoto[],filters:PaperFilters){
 return filterGallery(photos.filter(p=>!p.source&&(!filters.untagged||!paperHasTags(p.tags??emptyTags()))),{query:'',walk:'',types:filters.tags.imageTypes,time:filters.tags.timeOfDay,weather:filters.tags.weather,area:filters.tags.area},'uploaded-newest');
}
