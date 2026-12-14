import * as T from 'three'
import {texture,rand} from './shapes.js'
const cache=new Map()
export function finishMap(name) {
  if(cache.has(name))return cache.get(name)
  const map=new T.TextureLoader().load('./materials/'+name+'.webp',()=>window.dispatchEvent(new Event('materials-loaded')))
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  map.colorSpace=T.SRGBColorSpace
  cache.set(name,map)
  return map
}

// Continuous grain over individual boards. Sample in local building units so
// the timber is the same size on a stair tread and on its thin exposed edge.
export function boards(name,scale,relief){
  const map=finishMap(name)
  const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:relief,roughness:.8})
  mat.customProgramCacheKey=()=>name+scale
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 coords=(instanceMatrix*vec4(position,1.)).xyz;
      vec3 face=abs(mat3(instanceMatrix)*normal);
      vec2 uvSurface=face.y>0.0001 && normal.y!=0.0?coords.xz:
        (face.x>face.z?coords.zy:coords.xy);
      vMapUv=vBumpMapUv=uvSurface*vec2(${scale});
    `)
    if(name==='cladding'){
      shader.vertexShader='varying float wallY;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        wallY=coords.y;
      `)
      shader.fragmentShader='varying float wallY;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.rgb*=1.-.26*smoothstep(3.43,4.32,wallY)-.15*(1.-smoothstep(1.05,1.58,wallY));
      `)
    }
  }
  return mat
}
export function glazing(environment){
  const panes=texture(512,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [s,k] of [[0,'#1b2122'],[.36,'#605450'],[.65,'#353131'],[1,'#282929']])g.addColorStop(s,k)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<100;i++){
      const x=rand(0,100)
      c.fillStyle='rgba(179,170,151,'+rand(.01,.13)+')'
      c.fillRect(x,0,rand(1,7),h)
    }
  })
  const mat=new T.MeshStandardMaterial({map:panes,roughness:.114,metalness:.25,envMapIntensity:1.55})
  // The bright horizon and dark treeline slide behind the mullions as the
  // camera moves. Compute a single reflected direction across adjoining panes.
  mat.onBeforeCompile=shader=>{
    shader.uniforms.sky={value:environment}
    shader.vertexShader='varying vec3 worldPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      worldPos = (modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    `)
    shader.fragmentShader='varying vec3 worldPos;uniform samplerCube sky;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 refl=reflect(normalize(worldPos-cameraPosition),inverseTransformDirection(normal,viewMatrix));
      vec3 mirror=textureCube(sky,refl).rgb;
      float veil=1.-smoothstep(.05,.21,vMapUv.x);
      float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight=outgoingLight*.69+mirror*(.32+.25*fresnel)+vec3(.039,.031,.023)*(1.+veil);
      #include <opaque_fragment>
    `)
  }
  return mat
}
