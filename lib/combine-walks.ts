import type {Walk,WalkPoint} from './walks';
/** Keeps separate recordings as separate segments, without inventing a line between them. */
export function combinedWalkSummary(a:Walk,b:Walk){
 if(a.id===b.id||a.status!=='ended'||b.status!=='ended'||!a.mine||!b.mine||!a.endedAt||!b.endedAt)return null;
 const ordered=[a,b].sort((x,y)=>x.startedAt-y.startedAt||x.id.localeCompare(y.id));
 const path:WalkPoint[]=[];let segment=-1;
 for(const walk of ordered){let previous:number|undefined;for(const point of walk.path){if(previous!==point[3]){segment++;previous=point[3]}path.push([point[0],point[1],point[2],segment])}}
 const startedAt=Math.min(a.startedAt,b.startedAt),endedAt=Math.max(a.endedAt,b.endedAt);
 return {startedAt,endedAt,distance:a.distance+b.distance,duration:Math.min(a.duration+b.duration,Math.floor((endedAt-startedAt)/1000)),path,participants:[...new Map([...(a.participants??[]),...(b.participants??[])].map(p=>[p.id,p])).values()]};
}
