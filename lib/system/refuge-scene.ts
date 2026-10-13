/** Measured landmarks in the two illustrated compositions. Source coordinates. */
export function refugeSceneLayout(width:number,height:number,portrait=width<=600){
 const point=(x:number,y:number)=>({x:width*x,y:height*y});
 return {
  portrait,home:point(portrait?.45:.48,portrait?.64:.7),
  // Tongue lands past the rocky lip, while the front paws stay behind it.
  drink:point(portrait?.815:.795,portrait?.4755:.5605),
  lake:point(.88,portrait?.456:.51),lakeWidth:width*(portrait?.23:.3),lakeHeight:height*(portrait?.105:.145),
  waterfall:{...point(portrait?.824:.849,portrait?.224:.17),width:width*(portrait?.08:.067),height:height*(portrait?.177:.272)},
  leftRune:point(.23,portrait?.39:.43),rightRune:point(.69,portrait?.36:.39),
 };
}

/** Upper edge of walkable earth, traced along the painted left/near bank. */
export function refugeGroundEdge(width:number,height:number,x:number,portrait=width<=600){
 const points=portrait?[[0,.39],[.67,.40],[.7,.414],[.73,.435],[.77,.454],[.79,.477],[.82,.481],[.9,.508],[1,.516]]:
  [[0,.46],[.67,.46],[.7,.497],[.73,.514],[.75,.527],[.77,.545],[.79,.566],[.85,.577],[1,.584]];
 const position=Math.max(0,Math.min(1,x/Math.max(1,width)));
 for(let i=1;i<points.length;i++)if(position<=points[i][0]){
  const [ax,ay]=points[i-1],[bx,by]=points[i];return height*(ay+(by-ay)*(position-ax)/(bx-ax));
 }
 return height*points.at(-1)![1];
}

/** One undistorted world for scenery, effects and actors; UI stays in the viewport. */
export function refugeProjection(width:number,height:number){
 const portrait=width<=600||width/height<1.2,worldWidth=portrait?1024:1536,worldHeight=portrait?1536:1024;
 const scale=Math.max(width/worldWidth,height/worldHeight),left=(width-worldWidth*scale)*(portrait?.8:.5),top=(height-worldHeight*scale)*.5;
 return {portrait,width:worldWidth,height:worldHeight,scale,left,top,clip:{left:-left/scale,top:-top/scale,right:(width-left)/scale,bottom:(height-top)/scale}};
}
/** Control bounds are viewport pixels; physics and painting use the same result. */
export function refugeControlInsets(element:Pick<HTMLElement,'getBoundingClientRect'|'querySelector'>){
 const bounds=element.getBoundingClientRect(),top=bounds.top??0;
 const box=(selector:string)=>{const child=element.querySelector(selector);return child&&typeof child.getBoundingClientRect==='function'?child.getBoundingClientRect():null;};
 const toolbar=box('.refuge-immersive-toolbar'),dock=box('.refuge-immersive-dock'),keepsakes=box('.companion-stage-keepsakes');
 return {top:toolbar&&toolbar.height>0?Math.max(0,toolbar.bottom-top)+8:0,
  bottom:dock&&dock.height>0?Math.max(0,top+bounds.height-dock.top)+(keepsakes?.height??0)+20:0};
}
export function refugeWorldLayout(width:number,height:number,insets:{top:number;bottom:number}={top:0,bottom:0}){
 const frame=refugeProjection(width,height),layout=refugeSceneLayout(frame.width,frame.height,frame.portrait);
 const usableTop=Math.min(frame.clip.bottom-48,frame.clip.top+Math.max(0,insets.top)/frame.scale);
 const usableBottom=Math.max(usableTop+48,frame.clip.bottom-Math.max(0,insets.bottom)/frame.scale);
 const actorSize=Math.min(frame.portrait?280:288,(frame.clip.right-frame.clip.left)*.44,(frame.clip.bottom-frame.clip.top)*.46,(usableBottom-usableTop-24)*.85);
 const clampX=(x:number,half:number)=>Math.max(frame.clip.left+half,Math.min(frame.clip.right-half,x));
 const homeY=Math.max(usableTop+actorSize*.875+12,Math.min(usableBottom-actorSize*.125-12,layout.home.y));
 return {...frame,...layout,actorSize,home:{x:clampX(frame.portrait?(frame.clip.left+frame.clip.right)/2:layout.home.x,actorSize/2+12),y:homeY},
  keepsakesTop:frame.top+(homeY+actorSize*.125)*frame.scale+10,
  plantEntrance:clampX(frame.width*(frame.portrait?.16:.2),80),plantNook:clampX(frame.width*(frame.portrait?.8:.74),80),plantLake:clampX(frame.width*(frame.portrait?.8:.73),80),
  discoveryLeft:clampX(frame.width*(frame.portrait?.16:.2),80),discoveryRight:clampX(frame.width*.8,80),
  discoveryStoneY:Math.max(frame.clip.top+110,Math.min(frame.clip.bottom-60,frame.height*(frame.portrait?.78:.84))),
  discoveryCrystalY:Math.max(frame.clip.top+80,Math.min(frame.clip.bottom-60,frame.height*(frame.portrait?.56:.6)))};
}
