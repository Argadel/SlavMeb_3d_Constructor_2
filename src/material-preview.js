import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {makeAluminumGrain, ALUMINUM_TILE, applyBrushedAluminumUV} from './aluminum.js';
import {bindPreviewCamera} from './preview-camera.js';
// A material sample, not a quotation or production drawing. It uses the same
// image and physical scale as the planner, with a neutral studio light setup.
export async function showMaterialPreview(root,def){
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setSize(Math.max(1,root.clientWidth||480),340,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xefede9);const camera=new THREE.PerspectiveCamera(36,renderer.domElement.width/renderer.domElement.height,.01,20);
 scene.add(new THREE.HemisphereLight(0xffffff,0xaaa49c,2));const light=new THREE.DirectionalLight(0xffffff,2.1);light.position.set(-2,3,4);scene.add(light);
 const source=new THREE.Scene();source.background=new THREE.Color(0xbcbcbc);for(const [x,z,r] of [[-2,1,0],[2,-1,Math.PI]]){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.8,3),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));mesh.position.set(x,1,z);mesh.rotation.y=r;source.add(mesh);}
 const pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromScene(source,.15);pmrem.dispose();source.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 const top=def.kind==='countertop',w=.6,h=.713,d=.6;
 const proceduralTop=top&&def.id==='skif-42a'&&!def.texture;
 const surface=new THREE.MeshStandardMaterial({color:def.color||'#aaa',roughness:def.roughness??.68,metalness:def.finish==='metal'?.75:0});
 if(['metal','satin','gloss'].includes(def.finish)||def.id==='td-aluminum'){surface.envMap=env.texture;surface.envMapIntensity=def.reflection??.65;}
 let tex=null,rough=null;
 try{
 if(def.id==='td-aluminum'||proceduralTop){
 const pixels=makeAluminumGrain();tex=new THREE.DataTexture(pixels.color,ALUMINUM_TILE.width,ALUMINUM_TILE.height,THREE.RGBAFormat);rough=new THREE.DataTexture(pixels.roughness,ALUMINUM_TILE.width,ALUMINUM_TILE.height,THREE.RGBAFormat);for(const t of [tex,rough]){t.wrapS=t.wrapT=THREE.RepeatWrapping;if(!proceduralTop)t.repeat.set(w/ALUMINUM_TILE.widthM,h/ALUMINUM_TILE.heightM);t.magFilter=THREE.LinearFilter;t.needsUpdate=true;}surface.roughness=1;surface.roughnessMap=rough;surface.metalness=.82;surface.envMapIntensity=.95;
 }else if(def.texture){tex=await new THREE.TextureLoader().setCrossOrigin('anonymous').loadAsync(def.texture);if((top&&def.grain==='vertical')||(!top&&def.grain==='horizontal')){const img=tex.image,c=document.createElement('canvas');c.width=img.height;c.height=img.width;const ctx=c.getContext('2d');ctx.translate(c.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(img,0,0);tex.dispose();tex=new THREE.CanvasTexture(c);}const iw=tex.image.width,ih=tex.image.height;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;const pw=top?(def.texturePhysicalHeight||1)*iw/ih:(def.texturePhysicalWidth||.545);tex.repeat.set(w/pw,top?d/(def.texturePhysicalHeight||1):(def.id.startsWith('mat-')||def.texturePhysicalWidth||def.texturePhysicalHeight?h/(def.texturePhysicalHeight||pw*ih/iw):1));const off=top?def.textureOffset:def.facadeTextureOffset;if(off)tex.offset.set(...off);}
 }catch(e){/* Source unavailable; keep neutral colour, as in the planner. */}
 if(tex){tex.colorSpace=THREE.SRGBColorSpace;surface.map=tex;surface.color.set(0xffffff);}
 const group=new THREE.Group(),body=new THREE.MeshStandardMaterial({color:0xe5e1da,roughness:.78});scene.add(group);
 const box=(w,h,d,x,y,z,mat)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);if(proceduralTop&&mat===surface)applyBrushedAluminumUV(mesh.geometry,w,h,d,true);mesh.position.set(x,y,z);group.add(mesh);};
 box(.6,.72,.5,0,.46,0,body);box(.57,.1,.02,0,.05,.22,body);box(.6,.713,.016,0,.46,.262,top?body:surface);box(.618,.038,.6,0,.839,.02,top?surface:body);
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','3D-модель: перетаскивание и стрелки — вращение, колесо и плюс/минус — масштаб');
 const toolbar=document.createElement('div');toolbar.className='material-camera-tools';
 const hint=document.createElement('small');hint.className='material-camera-hint';hint.textContent='Перетащите модель для вращения. Колесо мыши или жест двумя пальцами — приближение.';
 root.replaceChildren(toolbar,canvas,hint);
 let alive=true;const render=()=>{if(alive)renderer.render(scene,camera);};
 const controls=bindPreviewCamera(canvas,camera,{top,onChange:render});
 for(const [label,action,aria] of [['−',()=>controls.zoom(1/.8),'Отдалить'],['+',()=>controls.zoom(.8),'Приблизить'],['Спереди',()=>controls.view('front'),'Вид спереди'],['Сверху',()=>controls.view('top'),'Вид сверху'],['Сбросить вид',()=>controls.view('reset'),'Сбросить вид']]){
  const button=document.createElement('button');button.type='button';button.className='ghost';button.textContent=label;button.setAttribute('aria-label',aria);button.onclick=action;toolbar.append(button);
 }
 function resize(){if(!alive)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render();}
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 return ()=>{if(!alive)return;alive=false;observer.disconnect();controls.dispose();group.traverse(o=>o.geometry?.dispose());surface.dispose();body.dispose();tex?.dispose();rough?.dispose();env.dispose();renderer.dispose();root.replaceChildren();};
}
