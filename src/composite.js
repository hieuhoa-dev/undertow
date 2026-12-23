// The "print shop": takes the G-buffer and inks it in one of several styles.
import { NOISE } from './glsl.js';

export const STYLE = { WOOD: 0, COMIC: 1, PAPER: 2, SONAR: 3, SUMI: 4, BIT: 5 };

export const COMPOSITE = /* glsl */`
precision highp float;
uniform sampler2D tAlb,tNrm,tMat,tTitle;
uniform vec2 uRes; uniform mat4 uInvPV; uniform vec3 uEye; uniform float uFoc;
uniform int uStyle; uniform float uClock,uFilm;
uniform vec3 uSkyA,uSkyB,uSkyC,uSunCol,uInk,uPaper,uShade; uniform vec3 uSun; uniform vec4 uSunP; // x size, y clouds, z stars, w ring
uniform vec4 uFog; uniform float uFogD; uniform float uFogY;
uniform vec4 uPing; uniform float uSpeed; uniform vec2 uSpeedC; uniform float uImpact; uniform float uBolt;
uniform vec4 uTitle; uniform vec3 uTitleCol; uniform float uTitleMin;
uniform vec3 uEdgeA,uEdgeB,uEdgeC,uEdgeD; uniform float uRag; uniform float uGutter;
uniform float uAz;
layout(location=0) out vec4 oCol;
${NOISE}
float P; // one "design pixel" at 1080p
struct Gb{ vec3 alb; float em; vec3 n; float d; float li; float id; float c; float ex; };
Gb fetch(vec2 uv){ vec4 a=texture(tAlb,uv),b=texture(tNrm,uv),m=texture(tMat,uv); Gb g;
  g.alb=a.rgb; g.em=a.a; g.n=b.xyz; g.d=b.w; g.li=m.r; g.id=m.g; g.c=floor(m.b*10.); g.ex=m.a;
  if(b.w<=0.){ g.d=1e4; g.c=0.; g.n=vec3(0,0,0); } return g; }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
vec3 ray(vec2 uv){ vec4 p=uInvPV*vec4(uv*2.-1.,1.,1.); return normalize(p.xyz/p.w-uEye); }

// --- outlines -------------------------------------------------------------
// returns x: silhouette, y: crease
vec2 edges(vec2 uv,Gb c,float w){
  float si=0.,cr=0.; vec2 px=w/uRes;
  for(int i=0;i<8;i++){
    float a=float(i)*.7854; vec2 o=vec2(cos(a),sin(a))*px;
    vec4 b=texture(tNrm,uv+o), m=texture(tMat,uv+o);
    float d=b.w<=0.?1e4:b.w; float cl=b.w<=0.?0.:floor(m.b*10.);
    float near=min(d,c.d);
    float dd=abs(d-c.d)/near;
    bool wat=(cl==1.&&c.c==1.);
    float s=0.;
    if(cl!=c.c) s=1.;
    else if(!wat&&abs(m.g-c.id)>.006) s=1.;
    if(wat) s=smoothstep(.10,.2,dd)*.8; else s=max(s,smoothstep(.05,.1,dd-.06/max(.08,abs(dot(c.n,normalize(vec3(0,1,0)))))*0.));
    if(cl==0.&&c.c==0.) s=0.;
    if((cl==1.&&c.c==2.)||(cl==2.&&c.c==1.)||(cl==2.&&c.c==2.)) s*=.4;
    if(cl==6.||c.c==6.) s*=.0;
    float far=smoothstep(1.,0.,smoothstep(60.,700.,near));
    si=max(si,s*mix(.25,1.,far));
    if(cl==c.c&&!wat&&cl!=0.&&cl!=2.) cr=max(cr,smoothstep(.25,.6,1.-dot(b.xyz,c.n))*far);
  }
  return vec2(si,cr);
}
// foam where any solid cuts the water plane
float waterline(vec2 uv,Gb c){
  if(c.c!=1.) return 0.; float r=clamp(1.1*uFoc/c.d,2.*P,26.*P); float f=0.;
  for(int i=0;i<8;i++){ float a=float(i)*.7854+.3; vec2 q=uv+vec2(cos(a),sin(a))*r/uRes;
    vec4 b=texture(tNrm,q); float cl=floor(texture(tMat,q).b*10.);
    if((cl==4.||cl==5.||cl==3.)&&b.w>0.&&abs(b.w-c.d)<2.+c.d*.05) f+=1.; }
  return smoothstep(.5,2.,f); }

// --- skies ----------------------------------------------------------------
float azi(vec3 d){ float a=atan(d.x,d.z)-uAz; return a-6.28318*floor(a/6.28318+.5)+uAz; }
float bands(vec3 rd,float t){ // stylised horizontal mist bands with round ends
  float az=azi(rd)*2.6, e=rd.y*9.; float s=0.;
  for(int i=0;i<4;i++){ float y=float(i)*1.15+.9; float x=az*(1.+.2*float(i))+float(i)*7.3+t*.02;
    float l=vn(vec2(x,float(i)*9.1)); float th=.42*sqrt(clamp((l-.52)*6.,0.,1.));
    s=max(s,smoothstep(.02,-.02,abs(e-y-.3*vn(vec2(x*.5,3.)))-th+.05)); }
  return s; }
vec3 sky(vec2 uv,vec3 rd,out float em){
  em=0.; float e=max(rd.y,0.);
  vec3 c=mix(uSkyA,uSkyB,smoothstep(0.,.32,e+.02*(vn(rd.xz*20.)-.5)));
  c=mix(c,uSkyC,smoothstep(.28,.8,e));
  float cs=dot(rd,uSun), ang=acos(clamp(cs,-1.,1.));
  float disc=smoothstep(uSunP.x+.0015,uSunP.x-.0015,ang);
  if(uSunP.z>0.){ // stars + drifting current lines in the night sky
    vec2 g=vec2(azi(rd)*26.,rd.y*30.); vec2 id=floor(g); vec2 o=h22(id);
    float st=smoothstep(.13*o.x+.02,.0,length(fract(g)-.2-.6*o))*step(.45,h21(id+3.));
    c+=st*uSunP.z*vec3(1.,.93,.7); em=st*uSunP.z*.8;
    float az=azi(rd);
    float fl=fbm(vec2(az*3.,rd.y*5.)+.6*vec2(fbm(vec2(az*4.,rd.y*7.+uClock*.03)),fbm(vec2(az*5.+4.,rd.y*6.))));
    float ln=abs(fract(fl*13.)-.5); c=mix(c,uSkyC*1.5+vec3(.02,.05,.09),smoothstep(.13,.06,ln)*.55*smoothstep(.0,.2,e));
  }
  if(uSunP.x>0.){
    float halo=smoothstep(uSunP.x*3.2,uSunP.x,ang);
    c=mix(c,mix(c,uSunCol,.35),halo*halo);
    float cr=vn3(rd*60.)*.6+vn3(rd*140.)*.4;
    vec3 sc=uSunCol*(uSunP.w>0.?mix(.86,1.,step(.5,cr)):1.);
    c=mix(c,sc,disc); em=max(em,disc*(uSunP.w>0.?.07:.12));
    if(uSunP.w>0.){ vec3 r=normalize(cross(uSun,vec3(.25,1,0))),u=cross(r,uSun); vec2 q=vec2(dot(rd,r),dot(rd,u))/uSunP.x;
      q=mat2(.94,-.34,.34,.94)*q; float rr=length(q*vec2(1.,4.6)); float ring=smoothstep(1.5,1.54,rr)*smoothstep(2.35,2.3,rr)*(1.-.8*smoothstep(1.86,1.88,rr)*smoothstep(1.98,1.96,rr));
      ring*=(q.y<0.||disc<.5)?1.:0.; if(cs>0.) c=mix(c,uSunCol*.95,ring*.85); }
  }
  return c; }

// --- styles ---------------------------------------------------------------
vec3 fogged(vec3 c,Gb g,float k){ float f=1.-exp(-max(0.,g.d-uFogD)*uFog.w); return mix(c,uFog.rgb,clamp(f,0.,1.)*k); }
float dots(vec2 px,float cell,float ang,float v){ // v=0 none, 1 full
  float s=sin(ang),c=cos(ang); vec2 q=mat2(c,-s,s,c)*px/cell; vec2 f=fract(q)-.5; float r=sqrt(v)*.74;
  float aa=.9/cell; return smoothstep(r+aa,r-aa,length(f)); }

vec3 celShade(Gb g,vec3 shade){ float b=smoothstep(.42,.45,g.li); vec3 c=mix(g.alb*shade,g.alb,b);
  return mix(c,g.alb,g.em); }

vec3 wood(vec2 uv,vec2 px,Gb g,vec3 rd,vec3 wp,vec2 e,out float em){
  vec3 c; em=g.em;
  float grain=vn(vec2(px.x*.006,px.y*.22)/P+3.*vn(px*.004/P)); grain=mix(grain,vn(vec2(px.x*.03,px.y*.9)/P),.4);
  if(g.c==0.){ c=sky(uv,rd,em); if(uSunP.y>0.){ float b=bands(rd,uClock); float b2=bands(rd+vec3(0,.006,0),uClock);
      c=mix(c,mix(uPaper,uSkyA,.25),b*uSunP.y); c=mix(c,uInk,clamp(b2-b,0.,1.)*.55*uSunP.y); } }
  else {
    Gb h=fetch(uv+vec2(2.2,-1.6)*P/uRes); vec3 alb=(h.c==g.c&&abs(h.id-g.id)<.01)?h.alb:g.alb; g.alb=alb;
    float n=(vn(px*.05/P)-.5)*.10+(grain-.5)*.12; float l=g.li+n;
    float a=smoothstep(.36,.40,l), b=smoothstep(.62,.68,l);
    float aa=a*.72+b*.28; if(g.c==1.) aa=mix(aa,.86+.14*aa,g.ex); if(g.c==2.) aa=1.; c=g.alb*mix(uShade,vec3(1),aa); c=mix(c,g.alb,g.em);
    if(g.c==1.) c=mix(c,uPaper,waterline(uv,g));
    c=fogged(c,g,g.c==4.?.55:1.);
  }
  float ln=max(e.x,e.y*.6);
  vec3 ic=mix(uInk,mix(uInk,uFog.rgb,.55),g.c==4.||g.c==3.?0.:smoothstep(80.,600.,g.d));
  c=mix(c,ic,ln*(.86+.14*grain));
  c*=.93+.12*grain; // baren pressure
  float sp=smoothstep(.83,.9,vn(px*.45/P)*.6+vn(px*.09/P)*.4); c=mix(c,uPaper,sp*.35*(1.-g.em));
  return c; }

vec3 comic(vec2 uv,vec2 px,Gb g,vec3 rd,vec3 wp,vec2 e,out float em){
  vec3 c; em=g.em; float cell=9.*P;
  if(g.c==0.){
    float y=max(rd.y,0.); c=mix(uSkyA,uSkyB,dots(px,cell*1.25,.5,smoothstep(.02,.34,y)));
    c=mix(c,uSkyC,dots(px,cell*1.25,1.1,smoothstep(.25,.75,y)));
    float ang=acos(clamp(dot(rd,uSun),-1.,1.)); float az=azi(rd);
    c=mix(c,uSunCol,smoothstep(uSunP.x+.002,uSunP.x-.002,ang));
    float rg=abs(ang-uSunP.x*1.35); c=mix(c,uSunCol,smoothstep(.007,.004,rg));
    vec2 q=vec2(az*3.2,rd.y*6.); float top=fbm(q*1.3+4.)*1.25+.25*abs(sin(q.x*5.+2.*vn(q*2.)));
    float cl=top-rd.y*4.2-.12; float cs=top*.95-rd.y*5.6-.16;
    if(uSunP.y>0.){ c=mix(c,vec3(1.,.98,.92),smoothstep(0.,.012,cl)); c=mix(c,mix(vec3(1),uSkyB,.65),dots(px,cell,.5,smoothstep(.0,.5,cs)*.8)*step(0.,cl));
      c=mix(c,uInk,smoothstep(.035,.02,abs(cl))*.95); }
  } else {
    // offset plate: fills printed slightly out of register with the line work
    Gb h=fetch(uv+vec2(4.,-3.)*P/uRes); vec3 alb=(h.c==g.c)?h.alb:g.alb;
    float r=texture(tAlb,uv+vec2(-3.,1.)*P/uRes).r; if(g.c==5.) alb.r=mix(alb.r,r,.7);
    vec3 sh=alb*uShade; float l=g.li;
    float v=smoothstep(.62,.30,l);
    c=mix(alb,sh,l<.36?1.:dots(px,cell,.5236,v));
    c=mix(c,min(alb*1.25+.12,1.),smoothstep(.86,.9,l)*.8);
    c=mix(c,alb,g.em);
    if(g.c==1.){ float w=waterline(uv,g); c=mix(c,vec3(1.,.99,.95),w); }
    float f=1.-exp(-max(0.,g.d-uFogD)*uFog.w); if(g.c==4.) f*=.35; c=mix(c,uFog.rgb,dots(px,cell*1.25,.5,clamp(f*1.05,0.,1.)));
  }
  c=mix(c,uInk,max(e.x,e.y*.85));
  return c; }

vec3 paper(vec2 uv,vec2 px,Gb g,vec3 rd,vec3 wp,out float em){
  em=g.em; vec3 c; float layer=1e4;
  if(g.c==0.){ float y=uv.y+.03*sin(uv.x*7.)+.02*sin(uv.x*17.+2.); float k=floor(clamp(y,0.,.999)*7.)/7.;
    c=mix(uSkyA,uSkyB,k); float fy=fract(clamp(y,0.,.999)*7.); c*=mix(.86,1.,smoothstep(0.,.18,1.-fy)); }
  else { float b=smoothstep(.40,.42,g.li)*.5+smoothstep(.62,.64,g.li)*.5; c=g.alb*mix(uShade,vec3(1.),b); c=mix(c,g.alb,g.em);
    float f=1.-exp(-max(0.,g.d-uFogD)*uFog.w); f=floor(f*7.+.5)/7.; c=mix(c,uFog.rgb,clamp(f,0.,1.)*(1.-g.em)); }
  // drop shadows cast by nearer sheets, light from upper left
  float s=0.; for(int i=1;i<=7;i++){ float k=float(i); vec2 q=uv+vec2(-1.1,1.9)*k*2.4*P/uRes; vec4 b=texture(tNrm,q);
    float cl=floor(texture(tMat,q).b*10.); float d=b.w<=0.?1e4:b.w; if(d<g.d-.35&&cl!=7.) s+=(1.15-k/8.); }
  c*=1.-.5*smoothstep(0.,3.6,s)*(1.-g.em);
  // lit cut edge
  vec4 b=texture(tNrm,uv+vec2(-1.,1.3)*2.*P/uRes); float d=b.w<=0.?1e4:b.w; if(d>g.d*1.02+.3&&g.c!=7.) c=mix(c,vec3(1.,.96,.88),.38);
  float fb=vn(px*.7/P)*.5+vn(px*vec2(.12,.5)/P)*.5; c*=.92+.15*fb;
  return c; }

vec3 sonar(vec2 uv,vec2 px,Gb g,vec3 rd,vec3 wp,vec2 e,out float em){
  vec3 base=uSkyA; vec3 c=base; em=0.;
  if(g.c!=0.){
    float rr=length(wp-uPing.xyz); float front=uPing.w; float trail=smoothstep(front-95.,front,rr)*step(rr,front); 
    float ringw=smoothstep(2.4,.2,abs(rr-front));
    float vis=.38+.75*trail; float fog=exp(-g.d*.0042);
    vec3 lc=uSkyB; float ln=0.;
    if(g.c==4.){ lc=uSunCol; ln=max(max(e.x,e.y*.35),g.ex*.85); vis=.6+.4*trail; }
    else if(g.c==3.||g.c==7.){ lc=vec3(1.,.93,.75); ln=max(e.x,e.y); vis=1.; fog=1.; c=mix(c,lc*.16,.8); }
    else if(g.c==2.||g.c==6.){ lc=uSkyC; ln=g.c==6.?.75:.12+e.x*1.6; }
    else { float y=wp.y*.5; float w=fwidth(y); float s=abs(fract(y)-.5); if(w<.6) ln=smoothstep(w*1.25,w*.45,s)*.8;
      float y5=wp.y*.1; w=fwidth(y5); s=abs(fract(y5)-.5); if(w<.6) ln=max(ln,smoothstep(w*2.6,w*1.2,s)); ln=max(ln,e.x*.9); lc=mix(uSkyB,uSkyC,smoothstep(-34.,6.,wp.y)); }
    c=mix(c,lc,ln*vis*fog); c+=lc*ringw*.35*fog; em=clamp(ln*vis*fog*.75+ringw*.3,0.,1.);
    if(g.em>.5){ c=g.alb; em=1.; }
  }
  // instrument grid
  vec2 q=abs(fract(px/(120.*P))-.5); c+=uSkyB*.10*step(.4935,max(q.x,q.y));
  c*=.94+.06*step(.5,fract(px.y/(4.*P)));
  return c; }

vec3 sumi(vec2 uv,vec2 px,Gb g,vec3 rd,vec3 wp,vec2 e,out float em){
  em=0.; float ink=0.; float bl=fbm(px*.012/P); float dry=vn(vec2(px.x*.014,px.y*.35)/P);
  vec3 keep=vec3(0); float k=0.;
  if(g.c==0.){ float az=azi(rd); vec2 q=vec2(az*2.,rd.y*3.2); vec2 w=vec2(fbm(q*1.5+uClock*.05),fbm(q*1.5+9.));
    float f=fbm(q*2.+w*2.6+vec2(uClock*.12,0.)); ink=smoothstep(.25,.75,f)*.72+smoothstep(.1,.75,rd.y)*.3; ink=floor(ink*5.+bl*.9)/5.;
    if(uBolt>0.){ float s=floor(uBolt*7.); float x=az-atan(uSun.x,uSun.z); float bx=0.; float y=rd.y*14.;
      for(int i=0;i<4;i++){ float m=pow(2.,float(i)); float i0=floor(y*m*.6); bx+=(mix(h11(i0+s*7.3+float(i)*31.),h11(i0+1.+s*7.3+float(i)*31.),fract(y*m*.6))-.5)*.16/m; }
      float bd=abs(x-bx); ink=mix(ink,0.,smoothstep(.35,.0,bd)*.65); em=smoothstep(.010,.003,bd); ink=mix(ink,0.,em); em*=.7; } }
  else if(g.c==1.){ ink=mix(.98,.12,smoothstep(.42,.84,g.li*.75+lum(g.alb)*.42+(bl-.5)*.3)); ink=floor(ink*4.+dry*.9)/4.; ink=mix(ink,0.,smoothstep(.4,.6,g.ex)); ink*=mix(.6,1.,smoothstep(.3,.5,dry+.25)); ink=mix(ink,0.,waterline(uv,g)); }
  else if(g.c==2.) ink=0.;
  else if(g.c==4.) ink=clamp(1.02-lum(g.alb)*1.15,0.,1.);
  else if(g.c==6.) { ink=1.-lum(g.alb); }
  else { float L=lum(g.alb)*mix(.45,1.,smoothstep(.4,.46,g.li)); ink=1.-smoothstep(.05,.85,L); ink=floor(ink*4.+.5)/4.;
    float sat=max(g.alb.r,max(g.alb.g,g.alb.b))-min(g.alb.r,min(g.alb.g,g.alb.b)); k=smoothstep(.45,.6,sat)*step(g.alb.b,g.alb.r)*step(2.5,g.c); keep=celShade(g,vec3(.62,.3,.36)); em=g.em; }
  if(g.c!=0.&&g.c!=4.&&g.c!=3.&&g.c!=7.){ float f=1.-exp(-max(0.,g.d-uFogD)*uFog.w); ink=mix(ink,.34,clamp(f,0.,1.)); }
  float ln=max(e.x,e.y*.8)*mix(.75,1.,step(.28,dry)); ink=max(ink,ln);
  vec3 c=mix(uPaper,uInk,clamp(ink,0.,1.)); c=mix(c,keep,k*(1.-ln)); if(g.em>.3) c=mix(c,g.alb,g.em);
  c*=.95+.09*vn(px*.5/P);
  return c; }

vec3 bit(vec2 uv,vec2 px,Gb g,vec3 rd,vec3 wp,vec2 e,out float em){
  float dum; em=0.; vec2 q=floor(px/(4.*P)); float L;
  if(g.c==0.){ vec3 s=sky(uv,rd,dum); L=.25+.5*(1.-smoothstep(0.,.5,rd.y)); if(acos(clamp(dot(rd,uSun),-1.,1.))<uSunP.x) L=1.; }
  else { L=lum(g.alb)*mix(.35,1.1,g.li); if(g.c==1.) L=mix(L*.6,1.,g.ex); if(g.c==4.) L=lum(g.alb)*.8; L=max(L,g.em); }
  vec2 b=mod(q,4.); float x=b.x,y=b.y; float a=mod(x,2.),d=mod(y,2.); float m=mod(a*2.+d*3.-a*d*4.,4.)*4.+mod(floor(x/2.)*2.+floor(y/2.)*3.-floor(x/2.)*floor(y/2.)*4.,4.);
  float o=step((m+.5)/16.,L); o=mix(o,0.,step(.5,e.x)); return mix(uInk,uPaper,o); }

void main(){
  P=uRes.y/1080.; vec2 px=gl_FragCoord.xy; vec2 uv=px/uRes; vec2 an=vec2(uRes.x/uRes.y,1.); vec2 sp=(uv-.5)*an; // y in -.5..+.5
  // panel mask: four half planes (nx,ny,offset); ragged edges make brush wipes
  float rag=uRag*((fbm(sp*9.+uFilm*0.)-.5)*.35+(vn(sp*vec2(60.,60.))-.5)*.03);
  float m=min(min(dot(sp,uEdgeA.xy)-uEdgeA.z,dot(sp,uEdgeB.xy)-uEdgeB.z),min(dot(sp,uEdgeC.xy)-uEdgeC.z,dot(sp,uEdgeD.xy)-uEdgeD.z))+rag;
  if(m<0.) discard;
  float boil=floor(uClock*10.);
  vec2 wob=(vec2(vn(px*.022/P+boil*7.),vn(px*.022/P+boil*7.+31.))-.5)*(uStyle==3||uStyle==5?0.:3.2)*P;
  vec2 u2=uv+wob/uRes; Gb g=fetch(u2);
  vec3 rd=ray(uv); vec3 wp=uEye+rd*0.; { vec4 f=uInvPV*vec4(0.,0.,1.,1.); vec3 fw=normalize(f.xyz/f.w-uEye); wp=uEye+rd*g.d/max(dot(rd,fw),1e-3); }
  float lw=uStyle==1?2.6:uStyle==4?3.:uStyle==3?1.5:2.; if(g.c==3.) lw*=1.15;
  lw*=.75+.6*vn(px*.012/P);
  vec2 e=uStyle==2?vec2(0.):edges(u2,g,lw*P);
  float em=0.; vec3 c;
  if(uStyle==0) c=wood(u2,px,g,rd,wp,e,em);
  else if(uStyle==1) c=comic(u2,px,g,rd,wp,e,em);
  else if(uStyle==2) c=paper(u2,px,g,rd,wp,em);
  else if(uStyle==3) c=sonar(u2,px,g,rd,wp,e,em);
  else if(uStyle==4) c=sumi(u2,px,g,rd,wp,e,em);
  else c=bit(u2,px,g,rd,wp,e,em);
  // title lives inside the world: behind the boat, in front of the sky
  if(uTitle.w>0.&&g.d>uTitleMin){ vec2 q=(sp-uTitle.xy)/uTitle.z; q=vec2(q.x,q.y*4.)+.5; if(all(greaterThan(q,vec2(0)))&&all(lessThan(q,vec2(1)))){
      float a=texture(tTitle,q).r; float br=smoothstep(uTitle.w*1.3-.3,uTitle.w*1.3,q.x+.25*(fbm(sp*vec2(4.,30.))-.5)); a*=1.-br;
      float wg=vn(vec2(px.x*.006,px.y*.22)/P); c=mix(c,uTitleCol*(.94+.1*wg),a); em*=1.-a; } }
  // speed lines
  if(uSpeed>0.){ vec2 q=sp-uSpeedC; float r=length(q)*(1.+.0*q.x), a=atan(q.y,q.x); float f=floor(uClock*15.);
    float s=vn(vec2(a*34.,f*17.3))*.65+vn(vec2(a*90.,f*5.1))*.35; float w=smoothstep(.62,.68,s+(r-.75)*.35*uSpeed); w*=smoothstep(.36,.62,r+.2*(s-.5));
    c=mix(c,uStyle==1||uStyle==4&&g.c!=0.?vec3(1.,.99,.95):(uStyle==0?uPaper:uInk),w*min(uSpeed,1.)); }
  if(uImpact>0.){ float L=step(.42,lum(c)); vec3 ic=mix(uSunCol,uInk,L); c=mix(c,ic,uImpact); }
  float gt=smoothstep(uGutter*P/1080.+.0012,uGutter*P/1080.,m); 
  if(uGutter>0.) { float g2=smoothstep(uGutter/1080.+.001,uGutter/1080.-.001,m-rag); c=mix(c,vec3(.06,.05,.09),g2); em*=1.-g2; }
  else if(uRag>0.) { c=mix(c,uInk,smoothstep(.012,.006,m)); }
  oCol=vec4(c,em);
}`;

export const BLUR = /* glsl */`
precision highp float; uniform sampler2D tSrc; uniform vec2 uStep; uniform float uPre; out vec4 o; in vec2 vUv;
void main(){ vec4 s=vec4(0); float w=0.; for(int i=-5;i<=5;i++){ float k=exp(-float(i*i)*.09); vec4 c=texture(tSrc,vUv+uStep*float(i)); s+=(uPre>.5?vec4(c.rgb*c.a,1.):c)*k; w+=k; } o=s/w; }`;

export const FINAL = /* glsl */`
precision highp float; uniform sampler2D tCol,tB1,tB2,tB3; uniform vec2 uRes; uniform float uClock,uBloom,uFade,uVig,uAber; uniform vec3 uFadeCol; out vec4 o; in vec2 vUv;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
vec3 T(vec2 u){ return texture(tCol,u).rgb; }
vec3 fxaa(vec2 u){ vec2 p=1./uRes; vec3 m=T(u); float lm=L(m),a=L(T(u+vec2(-1,-1)*p)),b=L(T(u+vec2(1,-1)*p)),c=L(T(u+vec2(-1,1)*p)),d=L(T(u+vec2(1,1)*p));
  float mn=min(lm,min(min(a,b),min(c,d))),mx=max(lm,max(max(a,b),max(c,d))); if(mx-mn<.04) return m;
  vec2 dir=vec2(-((a+b)-(c+d)),((a+c)-(b+d))); float r=max((a+b+c+d)*.03,.008); dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+r),-6.,6.)*p;
  vec3 A=.5*(T(u+dir*(-1./6.))+T(u+dir/6.)); vec3 B=A*.5+.25*(T(u-dir*.5)+T(u+dir*.5)); float lb=L(B); return (lb<mn||lb>mx)?A:B; }
void main(){ vec3 c=fxaa(vUv); vec2 q=vUv-.5;
  if(uAber>0.){ vec2 d=q*uAber*.012; c.r=T(vUv+d).r; c.b=T(vUv-d).b; }
  vec3 b=texture(tB1,vUv).rgb*.5+texture(tB2,vUv).rgb*.75+texture(tB3,vUv).rgb*1.; c+=b*uBloom*(1.-c*.55);
  c*=1.-uVig*smoothstep(.35,.95,length(q*vec2(1.15,1.)));
  c+=(h(gl_FragCoord.xy+floor(uClock*12.)*17.)-.5)*.035;
  c=mix(c,uFadeCol,uFade); o=vec4(c,1.); }`;
