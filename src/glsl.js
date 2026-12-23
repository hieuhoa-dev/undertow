// Shared GLSL: noise, the ocean height field, and the G-buffer output contract.
// Every material in the film writes the same three targets; the composite pass
// (composite.js) then decides what that geometry *looks like* - woodblock, comic, ink...

// Pixel classes, stored in gMat.b as cls/10
export const CLS = { SKY: 0, WATER: 1, FOAM: 2, CEL: 3, BEAST: 4, ENV: 5, FLAT: 6, LAMP: 7 };

export const NOISE = /* glsl */`
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2  h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s/.9375; }
// distance to nearest cell border
float voro(vec2 p,float t){ vec2 n=floor(p),f=fract(p); float a=8.,b=8.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 o=h22(n+g); o=.5+.42*sin(t+6.283*o);
    float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
`;

// Ocean. The JS twin of waveH/pathX lives in engine.js and must stay identical,
// because the boat rides on the numbers and the water is drawn from the shader.
export const OCEAN = /* glsl */`
uniform float uT, uAmp; uniform vec4 uPath; uniform vec4 uBulge; uniform float uEdge;
float wv(vec2 p,vec2 d,float k,float w,float f){ return exp(sin(dot(d,p)*k-w*uT+f)-1.); }
float waveH(vec2 p){
  float h=1.9*wv(p,vec2(.28,.96),.085,1.9,0.);
  h+=1.2*wv(p,vec2(-.6,.8),.14,2.4,1.3);
  h+=.7*wv(p,vec2(.86,.5),.23,3.,2.1);
  h+=.35*wv(p,vec2(-.95,-.3),.41,4.,4.);
  return (h-1.93)*uAmp; }
float pathX(float z){ return uPath.x*sin(z*uPath.y)+uPath.z*sin(z*uPath.w+1.); }
float surfH(vec2 p){ vec2 q=(p-uBulge.xy)/uBulge.w; return waveH(p)+uBulge.z*exp(-dot(q,q)); }
`;

export const VERT_HEAD = /* glsl */`
precision highp float;
out vec3 vW; out vec3 vO; out vec3 vN; out vec3 vC; out float vE; out float vId; out vec4 vX; out float vDep;
void finish(vec3 world, vec3 nrmW){ vW=world; vN=nrmW; vec4 mv=viewMatrix*vec4(world,1.); vDep=-mv.z; gl_Position=projectionMatrix*mv; }
`;

export const FRAG_HEAD = /* glsl */`
precision highp float;
in vec3 vW; in vec3 vO; in vec3 vN; in vec3 vC; in float vE; in float vId; in vec4 vX; in float vDep;
layout(location=0) out vec4 gAlb;  // rgb albedo, a emissive
layout(location=1) out vec4 gNrm;  // xyz world normal, w view depth
layout(location=2) out vec4 gMat;  // r light, g id, b class/10, a extra
uniform vec3 uSun; uniform vec3 uLamp; uniform float uLampI; uniform float uClock;
void emit(vec3 alb,float em,vec3 N,float id,float cls,float ex){
  N=normalize(N);
  vec3 l=uLamp-vW; float d2=dot(l,l);
  float li=clamp(dot(N,uSun)*.5+.5,0.,1.);
  li+=uLampI*(.35+.65*max(dot(N,normalize(l)),0.))/(1.+d2*.035);
  gAlb=vec4(alb,em); gNrm=vec4(N,vDep); gMat=vec4(clamp(li,0.,1.),fract(id),cls/10.+.01,ex);
}
`;
