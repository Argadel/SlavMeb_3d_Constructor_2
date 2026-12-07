// Coordinates in metres, as used by the existing wall placement system.
export const isCorner=m=>!!m?.cornerSide;
export const localWallSign=wall=>wall==='south'||wall==='west'?-1:1;
export const wallHalf=(wall,room)=>(wall==='north'||wall==='south'?room.width:room.depth)/2000;
export const cornerWorldSign=(m,wall)=>(m.cornerSide==='right'?1:-1)*localWallSign(wall);
export function cornerAnchor(m,wall,room){
  return cornerWorldSign(m,wall)*(wallHalf(wall,room)-(m.width/2+(m.cornerEndGap||0))/1000);
}
export function cornerTopSpan(m){
  const ext=(m.cornerEndGap||0)/1000;
  return {width:(m.worktopLength||m.width+(m.cornerEndGap||0))/1000,offsetX:(m.cornerSide==='right'?1:-1)*ext/2};
}
export function cornerReturn(m,wall,room){
  const sign=cornerWorldSign(m,wall);
  const returnWall=wall==='north'||wall==='south'?(sign<0?'west':'east'):(sign<0?'north':'south');
  const endSign=wall==='north'||wall==='west'?-1:1;
  const end=endSign*wallHalf(returnWall,room);
  return {wallId:returnWall,end,endSign};
}
// Axis-aligned horizontal footprint of a top, including any fixed corner extension.
export function topRect(item,span,room,depth=.6){
  const c=item.coord+localWallSign(item.wallId)*span.offsetX,l=c-span.width/2,r=c+span.width/2,W=room.width/2000,D=room.depth/2000;
  switch(item.wallId){
    case 'north':return {x0:l,x1:r,z0:-D,z1:-D+depth};
    case 'south':return {x0:l,x1:r,z0:D-depth,z1:D};
    case 'west':return {x0:-W,x1:-W+depth,z0:l,z1:r};
    case 'east':return {x0:W-depth,x1:W,z0:l,z1:r};
  }
}
export function cornerReturnPanel(item,m,room,depth=.6){
  if(!m.cornerSide||!m.worktop||Math.abs(item.coord-cornerAnchor(m,item.wallId,room))>1e-6)return null;
  const {wallId,end,endSign}=cornerReturn(m,item.wallId,room), other=end-endSign*depth;
  return {wallId,left:Math.min(end,other),right:Math.max(end,other)};
}
// Limit the free decorative end overhang at a perpendicular worktop. Do not
// shorten the cabinet or the nominal corner worktop. Collision validation
// rejects overlap of the actual base rectangles.
export function limitPerpendicularOverhang(item,m,items,room,getModule,leftSpace,rightSpace,depth=.6){
  const half=m.width/2000,left=item.coord-half,right=item.coord+half;
  const own=topRect(item,{width:m.width/1000,offsetX:0},room,depth);
  const horizontal=item.wallId==='north'||item.wallId==='south';
  for(const other of items){
    if(other.uid===item.uid||other.wallId===item.wallId)continue;
    if(horizontal===(other.wallId==='north'||other.wallId==='south'))continue;
    const om=getModule(other.moduleId,other);
    if(!om?.worktop||om.height+(other.elevation||0)!==m.height+(item.elevation||0))continue;
    const r=topRect(other,isCorner(om)?cornerTopSpan(om):{width:om.width/1000,offsetX:0},room,depth);
    const cross=horizontal?Math.min(own.z1,r.z1)-Math.max(own.z0,r.z0):Math.min(own.x1,r.x1)-Math.max(own.x0,r.x0);
    if(cross<=1e-8)continue;
    const lo=horizontal?r.x0:r.z0,hi=horizontal?r.x1:r.z1;
    if(hi<=left+1e-7)leftSpace=Math.min(leftSpace,Math.max(0,left-hi));
    if(lo>=right-1e-7)rightSpace=Math.min(rightSpace,Math.max(0,lo-right));
  }
  return {leftSpace,rightSpace};
}
