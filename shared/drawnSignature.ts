export type SignaturePoint = [number, number];
export type DrawnSignature = SignaturePoint[][];

// Coordinates are normalized to a 1000 x 500 signing area. Limit the size
// server-side as well as in the drawing UI.
export const SIGNATURE_MAX_POINTS = 6000;
export function validDrawnSignature(value: DrawnSignature): boolean {
  const points = value.flat();
  if (!points.length || points.length > SIGNATURE_MAX_POINTS || value.length > 100) return false;
  if (!points.every(([x,y])=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<=1000&&y>=0&&y<=500)) return false;
  const spanX=Math.max(...points.map(p=>p[0]))-Math.min(...points.map(p=>p[0]));
  const spanY=Math.max(...points.map(p=>p[1]))-Math.min(...points.map(p=>p[1]));
  const length=value.reduce((n,stroke)=>n+stroke.slice(1).reduce((a,p,i)=>a+Math.hypot(p[0]-stroke[i][0],p[1]-stroke[i][1]),0),0);
  return length>=40 && Math.max(spanX,spanY)>=25;
}
