'use client';
import {createContext} from 'react';
export type PicturePoint={lat:number;lng:number};
/** Temporarily lend the existing map to a mounted picture editor. */
export const MainMapPinContext=createContext<{
 editor:string|null;point:PicturePoint|null;picking:boolean;
 start:(editor:string,point:PicturePoint)=>void;
 stop:(editor:string)=>void;
}|null>(null);
