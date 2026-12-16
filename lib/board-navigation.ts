export const MIN_BOARD_ZOOM=.1,MAX_BOARD_ZOOM=8;
export const boardZoom=(value:number)=>Math.max(MIN_BOARD_ZOOM,Math.min(MAX_BOARD_ZOOM,Number.isFinite(value)?value:1));
/** Exponential steps feel equally gentle close up and far away. */
export const wheelBoardZoom=(zoom:number,delta:number)=>boardZoom(zoom*Math.exp(-Math.max(-300,Math.min(300,delta))*.002));
