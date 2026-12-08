// Independent, orbit-style camera for the admin material sample.
export function bindPreviewCamera(canvas,camera,{top=false,onChange=()=>{}}={}){
 const target={x:0,y:top?.64:.44,z:.02};
 const initial={theta:.65,phi:top?.68:1.04,radius:top?1.95:2.05};
 let theta,phi,radius;const points=new Map();
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function update(){
  phi=clamp(phi,.025,Math.PI-.12);radius=clamp(radius,.85,5);
  const s=Math.sin(phi);camera.position.set(target.x+radius*s*Math.sin(theta),target.y+radius*Math.cos(phi),target.z+radius*s*Math.cos(theta));camera.lookAt(target.x,target.y,target.z);onChange();
 }
 function zoom(factor){if(Number.isFinite(factor)&&factor>0){radius*=factor;update();}}
 function reset(){({theta,phi,radius}=initial);update();}
 function view(name){if(name==='reset'){reset();return;}if(name==='top'){theta=0;phi=.025;}else if(name==='front'){theta=0;phi=Math.PI/2;}update();}
 function down(e){if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();canvas.focus({preventScroll:true});points.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture?.(e.pointerId);canvas.classList.add('is-orbiting');}
 function distance(){const [a,b]=points.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;}
 function move(e){const old=points.get(e.pointerId);if(!old)return;e.preventDefault();const before=distance();points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size===1){const scale=2*Math.PI/Math.max(180,canvas.clientHeight);theta-=(e.clientX-old.x)*scale;phi-=(e.clientY-old.y)*scale;update();}else if(points.size===2){const after=distance();if(before>1&&after>1)zoom(before/after);}}
 function up(e){points.delete(e.pointerId);if(!points.size)canvas.classList.remove('is-orbiting');if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);}
 function wheel(e){e.preventDefault();e.stopPropagation();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);zoom(Math.exp(clamp(delta*.0015,-1,1)));}
 function key(e){switch(e.key){case 'ArrowLeft':theta+=.12;break;case 'ArrowRight':theta-=.12;break;case 'ArrowUp':phi+=.12;break;case 'ArrowDown':phi-=.12;break;case '+':case '=':zoom(.85);break;case '-':zoom(1/.85);break;case 'Home':reset();break;default:return;}e.preventDefault();e.stopPropagation();update();}
 const handlers={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,wheel,keydown:key};
 for(const [event,fn] of Object.entries(handlers))canvas.addEventListener(event,fn,{passive:false});
 reset();
 return {zoom,view,dispose(){for(const [event,fn] of Object.entries(handlers))canvas.removeEventListener(event,fn);for(const id of [...points.keys()])if(canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);points.clear();canvas.classList.remove('is-orbiting');}};
}
