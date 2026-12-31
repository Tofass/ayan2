// Цветы, упаковки и сами букеты: только форма и краски. Рисует всё это ring.js.
const {sin,cos,PI,min,max,abs,pow,sqrt,hypot,floor,exp,round}=Math;
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),clamp=(v,a=0,b=1)=>max(a,min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const norm=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

/* ---------- склад вершин ---------- */
// Цветок строится один раз и ставится в букеты сколько угодно раз. Вместо цвета вершина помнит
// доли четырёх красок, поэтому одна и та же роза бывает и красной, и белой.
// 24 байта: место (3 числа), нормаль (4 байта), доли красок (4), блеск, просвет, зелень, опоздание (4)
const SIZE_V=24,store={v:new ArrayBuffer(SIZE_V<<17),i:new Uint32Array(1<<19),n:0,m:0};
let F32=new Float32Array(store.v),I8=new Int8Array(store.v),U8=new Uint8Array(store.v);
function room(n,m){
  while((store.n+n)*SIZE_V>store.v.byteLength){const b=new ArrayBuffer(store.v.byteLength*2);new Uint8Array(b).set(U8);store.v=b;F32=new Float32Array(b);I8=new Int8Array(b);U8=new Uint8Array(b)}
  while(store.m+m>store.i.length){const b=new Uint32Array(store.i.length*2);b.set(store.i);store.i=b}
}
let Q=1,mat={}; // Q — подробность сетки
const look=(gloss,glow,more)=>{mat={gloss,glow,...more}};
// Лоскут поверхности: f(u,v) → точка, col(u,v) → доли красок; u∈[−1,1], v∈[0,1]
function patch(nu,nv,f,col){
  nu=max(1,round(nu*Q));nv=max(2,round(nv*Q));
  const w=nu+1,h=nv+1,pts=[],base=store.n,{gloss,glow,green,soft,late=0,ao}=mat;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)pts.push(f(i/nu*2-1,j/nv));
  const side=(i,j)=>{
    const a=pts[j*w+min(nu,i+1)],b=pts[j*w+max(0,i-1)],c=pts[min(nv,j+1)*w+i],d=pts[max(0,j-1)*w+i];
    return cross([a[0]-b[0],a[1]-b[1],a[2]-b[2]],[c[0]-d[0],c[1]-d[1],c[2]-d[2]]);
  };
  room(w*h,nu*nv*6);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/nu*2-1,v=j/nv,p=pts[j*w+i];
    let n=side(i,j);if(hypot(...n)<1e-9)n=side(i,j?j-1:1); // в острой точке берём соседнюю нормаль
    n=norm(n);
    // нормали слегка подтянуты к оси цветка, чтобы бутон освещался как целое
    if(soft){const o=norm([p[0]*1.6,.6+p[1]*1.6,p[2]*1.6]),g=dot(n,o)<0?-1:1;n=norm([n[0]*g*.74+o[0]*.5,n[1]*g*.74+o[1]*.5,n[2]*g*.74+o[2]*.5])}
    const c=col(u,v),s=ao?ao(p):1,k=store.n++,b=k*SIZE_V;
    F32.set(p,k*6);
    for(let q=0;q<3;q++)I8[b+12+q]=round(n[q]*127);
    for(let q=0;q<4;q++)U8[b+16+q]=round(clamp((c[q]||0)*s/1.5)*255); // запас по яркости ×1.5
    U8[b+20]=round(gloss*255);U8[b+21]=round(clamp(glow.call?glow(v):glow)*255);U8[b+22]=green?255:0;U8[b+23]=round(late*255);
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*w+i;for(const q of [a,a+1,a+w,a+1,a+w+1,a+w])store.i[store.m++]=q}
}
const ball=(c,r,color,nu=6,nv=4,tall=1)=>patch(nu,nv,(u,v)=>{const a=u*PI,b=PI*(v-.5);return [c[0]+r*cos(a)*cos(b),c[1]+r*tall*sin(b),c[2]+r*sin(a)*cos(b)]},()=>color);
const tube=(a,b,r,color,nu=5,nv=8,bow=0)=>patch(nu,nv,(u,v)=>{const q=u*PI;return [a[0]+(b[0]-a[0])*v+cos(q)*r+bow*sin(PI*v),a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v+sin(q)*r]},(u,v)=>color(v));
// всё, что построит fn, становится одной деталью
function piece(fn){const first=store.m;fn();return {first,count:store.m-first}}

/* ---------- цветы ---------- */
// Ось цветка — вверх, середина в нуле, радиус около .3. Краски по порядку: край, лепесток, глубина, теплота.
const A=[1,0,0,0],B=[0,1,0,0],C=[0,0,1,0],E=[0,0,0,1],dim=(c,k)=>c.map(x=>x*k);
const bump=(x,w)=>exp(-x*x/(w*w));
function sepals(y=-.15,r=.2){
  const m=mat;mat={...m,gloss:.05,green:true,soft:false};
  for(let k=0;k<5;k++){const f=k/5*2*PI;
    patch(4,5,(u,v)=>{const q=.03+r*v,a=f+u*.4*(1-v);return [cos(a)*q,y+.1*v*v+.015*(1-abs(u)),sin(a)*q]},(u,v)=>mix(A,B,v*(1-.3*bump(u,.2))))}
  mat=m;
}
// капли росы на поверхности at(u,v)
function dew(at,n,color){
  const m=mat;mat={...m,gloss:1,soft:false,ao:null};
  for(let i=0;i<n;i++)ball(at((rnd()-.5)*1.1,.35+.5*rnd()),.008+.007*rnd(),color,5,4);
  mat=m;
}
function rose(fine){
  // кольца лепестков: от закрученной сердцевины к отогнутому краю
  [[2,0],[3,.13],[3,.28],[4,.44],[5,.62],[5,.81],[6,1]].forEach(([n,t],ring)=>{
    for(let k=0;k<n;k++){
      const a0=2*PI*(k+.5*(ring%2))/n+(rnd()-.5)*.3+ring*.8,half=1.9-1.1*pow(t,.7),w=rnd()*6,L=.35+.13*t,op=.02+.5*t*(.8+.4*rnd()),tone=.9+.14*rnd(),nick=(rnd()-.5)*.8;
      const R=[.03*t],Y=[0],N=18;
      for(let i=0;i<N;i++){
        const v=(i+.5)/N,q=1.25*(1-smooth(0,.38,v))+op*smooth(.1,.55,v)+(-.12+1.62*t)*smooth(.64,1,v);
        R.push(R[i]+sin(q)*L/N);Y.push(Y[i]+cos(q)*L/N);
      }
      const on=(M,v)=>{const x=clamp(v)*N,i=min(N-1,floor(x));return M[i]+(M[i+1]-M[i])*(x-i)},tight=.3+.7*smooth(0,.4,t);
      const at=(u,v,out=0)=>{
        const vv=v*(1-(.06+.2*t)*pow(abs(u),2.4)-.05*t*bump(u-nick,.14)),a=a0+u*half*(.5+.5*smooth(0,.6,v));
        const q=on(R,vv)*tight*(1+(.4-.22*t)*u)+.015*t*sin(5*u+w)*pow(v,4)+.006*t*sin(13*u+w*2)*pow(v,6)+out,y=on(Y,vv)+.05*(1-t)+.013*t*sin(4*u+w)*pow(v,4);
        return [cos(a)*q,y-.15+out,sin(a)*q];
      };
      patch(11+floor(5*t),13,at,(u,v)=>{
        const lo=.62-.3*t,c=mix(mix(C,E,.25+.5*(1-t)),B,smooth(lo,lo+.4,v-.1*max(0,u)));
        const rim=max(smooth(.87,.98,v),smooth(.84,.98,-u)*smooth(.5,.8,v)),vein=pow(.5+.5*cos(u*19+sin(v*4)),5)*.13*smooth(.3,.7,v);
        return dim(mix(c,A,rim*.95),(1-vein)*tone*(1-.26*smooth(.35,1,u)));
      });
      if(fine&&t>.7&&k%2)dew((u,v)=>at(u,v,.006),2,dim(A,1.3));
    }
  });
  sepals();
}
function peony(fine){
  // чаша в чаше: внутренние лепестки смяты и сомкнуты, внешние раскрыты
  [[5,.02],[6,.16],[7,.32],[8,.48],[8,.64],[8,.82],[7,1]].forEach(([n,t],ring)=>{
    for(let k=0;k<n;k++){
      const a0=2*PI*(k+.5*(ring%2))/n+(rnd()-.5)*.45+ring*.7,R=.1+.2*t,half=1.15-.5*t,end=.3+.98*t*t+.2*(rnd()-.5),w=rnd()*6,tone=.88+.2*rnd(),nick=(rnd()-.5);
      const at=(u,v,out=0)=>{
        const vv=v*(1-.17*pow(abs(u),3)-.09*bump(u-nick,.12)*v),ph=2.75+(end-2.75)*pow(vv,.8);
        const ruff=pow(v,3)*(.017*sin(u*7+w)+.012*sin(u*16+w*2)),r=R*(1+.12*u*t)+ruff+.07*t*t*pow(v,5)+out,a=a0+u*half*(.35+.65*sin(PI*min(1,.15+.62*v)));
        return [cos(a)*sin(ph)*r,cos(ph)*r*.92+ruff*.8,sin(a)*sin(ph)*r];
      };
      patch(10,11,at,(u,v)=>{
        const vein=pow(.5+.5*cos(u*22+sin(v*5+w)),4)*.12*v;
        const c=mix(mix(C,E,.4*(1-t)),B,smooth(.25,.75,v));
        return dim(mix(c,A,.92*smooth(.72+.1*sin(u*9+w),1,v)+.18*t*v),(1-vein)*tone*(1-.2*smooth(.5,1,abs(u))));
      });
      if(fine&&t>.6&&k%3===0)dew((u,v)=>at(u,v*.9,.006),2,dim(A,1.3));
    }
  });
  sepals(-.24,.22);
}
function tulip(fine){
  for(let k=0;k<6;k++){
    const inner=k%2===0,f=k/6*2*PI+.14*(rnd()-.5),R=inner?.198:.225,open=.018*rnd(),h=(inner?.6:.56)*(.96+.08*rnd()),w=rnd()*6;
    const at=(u,v,out=0)=>{
      const half=.98*(.45+.55*smooth(0,.35,v))*pow(max(0,1-pow(v,3.4)),.55);
      const a=f+u*half,r=R*pow(sin(PI*(.06+.8*v)),.75)*(1-.1*u*u)+open*v*v+.01*bump(u,.12)*sin(PI*v)+.006*sin(5*u+w)*pow(v,5)+out;
      return [cos(a)*r,h*v-.2,sin(a)*r];
    };
    patch(17,20,at,(u,v)=>{
      const border=.74-.32*smooth(.5,1,v)+.06*sin(15*v+w)+.04*sin(29*v+w*2),flame=1-smooth(border-.24,border+.2,abs(u));
      let c=mix(A,B,flame*(.5+.5*(1-smooth(.62,1,v))));
      c=mix(c,C,clamp(.62*bump(u,.5-.22*v)*(1-smooth(.4,.98,v))+.34*flame*pow(.5+.5*cos(u*19+.6*sin(5*v+w)),3)));
      c=mix(c,A,.3*bump(u,.07)*smooth(.12,.3,v)*(1-smooth(.5,.95,v)));
      c=mix(c,E,.85*(1-smooth(.03,.24,v)));
      return inner?dim(c,.95-.25*smooth(.4,.95,abs(u))):c;
    });
    if(!inner)dew((u,v)=>at(u,v,.006),fine?4:2,dim(A,1.35));
  }
}
function mum(){
  const N=88;
  for(let i=0;i<N;i++){
    const t=sqrt((i+.5)/N),f=i*2.39996,L=.15+.2*t+.025*rnd(),W=.034+.021*t,bend=.95-.35*t;
    const pts=[[.03*t,0]];let a=.47+t*1.55;
    for(let s=1;s<=6;s++){const p=pts[s-1];pts.push([p[0]+sin(a)*L/6,p[1]+cos(a)*L/6]);a-=bend/6}
    const on=v=>{const q=min(5.999,v*6),k=floor(q),m=q-k;return [0,1].map(j=>pts[k][j]+(pts[k+1][j]-pts[k][j])*m)};
    const c=cos(f),s=sin(f),tone=.84+.24*rnd();
    patch(4,6,(u,v)=>{
      const [r,y]=on(v),w=u*W*pow(sin(PI*(.12+.8*v)),.7);
      return [c*r-s*w,y-.06+.026*u*u,s*r+c*w];
    },(u,v)=>{
      const k=mix(C,B,smooth(.05,.5,t));
      return dim(mix(dim(k,.42),mix(k,A,smooth(.45,1,v)),smooth(.1,.8,v)),tone*(.8+.26*u*u));
    });
  }
  sepals();
}
function lily(fine){
  for(let k=0;k<6;k++){
    const inner=k%2,f=k/6*2*PI+.08*(rnd()-.5),L=.54,W=inner?.16:.108,w=rnd()*6,R=[.012],Y=[-.2],N=20;
    for(let i=0;i<N;i++){const v=(i+.5)/N,a=.42+1.2*pow(v,1.1)+.8*smooth(.72,1,v);R.push(R[i]+sin(a)*L/N);Y.push(Y[i]+cos(a)*L/N)}
    const on=(M,v)=>{const x=clamp(v)*N,i=min(N-1,floor(x));return M[i]+(M[i+1]-M[i])*(x-i)},c=cos(f),s=sin(f);
    patch(12,22,(u,v)=>{
      const q=on(R,v),e=u*W*pow(sin(PI*(.05+.92*pow(v,.85))),.8),y=on(Y,v)+.03*u*u+.016*bump(u,.16)+.016*sin(v*17+w)*u*u*v+inner*.012;
      return [c*q-s*e,y,s*q+c*e];
    },(u,v)=>{
      const cell=abs(sin(floor(u*7+20)*12.9898+floor(v*22)*78.233+w)*43758.5453)%1;
      let m=mix(A,B,(.85*bump(u,.34)+.12*cos(u*24))*smooth(.02,.2,v)*(1-smooth(.62,.98,v)));
      m=mix(m,E,.6*(1-smooth(0,.24,v))); // зеленоватое горлышко
      return fine&&v>.14&&v<.6&&abs(u)<.75&&cell>.8?mix(m,C,.85):m;
    });
  }
  const m=mat;mat={...m,soft:false,gloss:.2};
  for(let k=0;k<7;k++){
    const f=(k+.5)/6*2*PI,o=k<6?.1:.02,h=k<6?.19:.25,e=[cos(f)*o,h,sin(f)*o];
    mat.green=true;tube([0,-.18,0],e,.0055,()=>[.2,1.35,0,0],4,5);mat.green=false;
    k<6?ball(e,.0135,dim(C,1.25),6,5,2):ball(e,.02,dim(E,1.1),6,4,.8);
  }
  mat=m;
}
function sunflower(){
  for(const ring of [0,1])for(let k=0;k<19;k++){
    const f=2*PI*(k+.5*ring+.3*(rnd()-.5))/19,L=.215-.03*ring+.02*rnd(),W=.043,lift=.32-.24*ring+.14*rnd(),c=cos(f),s=sin(f),tone=.86+.2*rnd(),tw=.4*(rnd()-.5);
    patch(5,8,(u,v)=>{
      const e=u*W*pow(sin(PI*(.12+.87*pow(v,.75))),.75),r=.115+L*v;
      return [c*r-s*e,-.01+lift*L*sin(v*2.4)-.018*(1-abs(u))+tw*e-.012*ring,s*r+c*e];
    },(u,v)=>dim(mix(mix(C,B,smooth(0,.3,v)),A,smooth(.45,1,v)*.85),tone*(1-.3*bump(u,.16)*(1-v)-.1*cos(u*12))));
  }
  // середина: семечки по спиралям
  patch(56,18,(u,v)=>{const a=u*PI,r=.142*v,q=pow(.5+.5*cos(a*21+v*17),2)*pow(.5+.5*cos(a*13-v*23),2);return [cos(a)*r,.05*cos(v*1.5)-.012+.012*q*v,sin(a)*r]},(u,v)=>{
    const a=u*PI,q=pow(.5+.5*cos(a*21+v*17),1.5)*pow(.5+.5*cos(a*13-v*23),1.5);
    return mix(mix(dim(E,.55),dim(E,1.25),q),mix(C,B,.35),.75*q*smooth(.62,.95,v)+.35*bump(v,.22));
  });
  sepals(-.07,.26);
}
function daisy(){
  for(const ring of [0,1])for(let k=0;k<17;k++){
    const f=2*PI*(k+.5*ring+.24*(rnd()-.5))/17,L=.21-.02*ring+.02*rnd(),W=.032,c=cos(f),s=sin(f),tone=.88+.16*rnd(),dip=.03+.05*rnd();
    patch(5,7,(u,v)=>{
      const e=u*W*pow(sin(PI*(.14+.72*v)),.6),r=.045+L*v*(1-.07*pow(abs(u),2)-.05*bump(u,.2)*v);
      return [c*r-s*e,.02+.035*sin(v*2.2)-dip*v*v-.014*ring+.01*u*u,s*r+c*e];
    },(u,v)=>dim(mix(B,A,smooth(.05,.6,v)),tone*(1-.13*pow(.5+.5*cos(u*11),2))));
  }
  patch(28,10,(u,v)=>{const a=u*PI,r=.072*v,q=.5+.5*cos(a*13+v*11)*cos(a*8-v*13);return [cos(a)*r,.062*cos(v*1.45)+.006*q,sin(a)*r]},(u,v)=>mix(C,E,clamp(.4+.6*cos(u*PI*13+v*11)*cos(u*PI*8-v*13)+.3*v)));
  sepals(-.05,.12);
}
function gerbera(){
  [[21,.235,.032,.1,0],[21,.2,.03,.32,.5],[17,.12,.02,.75,.2]].forEach(([n,L0,W,lift,turn],ring)=>{for(let k=0;k<n;k++){
    const f=2*PI*(k+turn+.2*(rnd()-.5))/n,L=L0*(.95+.1*rnd()),c=cos(f),s=sin(f),tone=.86+.2*rnd();
    patch(5,8,(u,v)=>{
      const e=u*W*pow(sin(PI*(.14+.74*v)),.6),r=.05+L*v*(1-.06*bump(u,.18)*v);
      return [c*r-s*e,.012*ring+lift*L*sin(v*1.9)-.03*(1-ring*.4)*v*v+.012*u*u,s*r+c*e];
    },(u,v)=>dim(mix(mix(C,B,smooth(0,.4,v)),A,.75*smooth(.55,1,v)),tone*(1-.2*pow(.5+.5*cos(u*12),2)*(1-.5*v))));
  }});
  patch(26,9,(u,v)=>{const a=u*PI,r=.068*v;return [cos(a)*r,.05*cos(v*1.4)+.008*cos(a*17)*v,sin(a)*r]},(u,v)=>mix(E,mix(A,E,.3),smooth(.72,.95,v)*(.5+.5*cos(u*PI*17))+.5*bump(v,.2)));
  sepals(-.07,.14);
}
function hydrangea(fine){
  // шар из маленьких цветков о четырёх лепестках
  const N=54;
  for(let i=0;i<N;i++){
    const y=1-1.5*(i+.5)/N,q=sqrt(1-y*y),f=i*2.39996,d=[cos(f)*q,y,sin(f)*q],k=.285+.02*rnd(),o=d.map(x=>x*k),spin=rnd()*2*PI,tone=.84+.3*rnd(),tint=rnd();
    const x=norm(cross(abs(d[1])>.9?[1,0,0]:[0,1,0],d)),z=cross(x,d);
    for(let p=0;p<4;p++){
      const a=spin+p*PI/2,ca=cos(a),sa=sin(a);
      patch(4,4,(u,v)=>{
        const r=.082*v*(1-.16*u*u),e=u*.043*sin(PI*(.1+.76*v)),l=.014*sin(v*2.6)-.01*u*u,m=ca*r-sa*e,n=sa*r+ca*e;
        return [0,1,2].map(j=>o[j]+x[j]*m+z[j]*n+d[j]*l);
      },(u,v)=>dim(mix(mix(C,B,smooth(0,.5,v)),A,(.25+.6*tint)*smooth(.35,1,v)),tone*(1-.22*bump(u,.16))));
    }
    const m=mat;mat={...m,soft:false};ball(o.map((v,j)=>v+d[j]*.008),.011,E,fine?6:4,3);mat=m;
  }
  ball([0,0,0],.25,dim(C,.6),14,10);
}
function calla(){
  // свёрнутый белый лист, край его отгибается назад и сходится в носик
  patch(30,24,(u,v)=>{
    const a=u*PI*1.12,back=.5+.5*cos(a),h=.3+.28*pow(back,2.2),r=.026+.05*v+.155*pow(v,3)*(.72+.42*back)+(1-abs(u)<.12?.006:0);
    const curl=pow(v,6)*(.055-.02*back);
    return [sin(a)*r,-.24+h*v-curl,-cos(a)*(r+.09*pow(back,5)*pow(v,5))+.02*v];
  },(u,v)=>{
    const c=mix(mix(E,B,smooth(0,.34,v)),A,smooth(.5,1,v));
    return dim(mix(c,C,.42*bump(v-.5,.26)*(.5+.5*cos(u*26))+.3*smooth(.4,0,v)),1-.1*pow(.5+.5*cos(u*40),2));
  });
  const m=mat;mat={...m,gloss:.05,green:true};
  patch(9,16,(u,v)=>{const a=u*PI,r=.019*sqrt(max(0,1-pow(v,7)))*(1+.12*cos(a*6+v*46));return [cos(a)*r,-.14+.3*v,sin(a)*r+.012]},(u,v)=>[0,0,1.05-.25*pow(.5+.5*cos(u*PI*6+v*46),2),0]);
  mat=m;
}
function poppy(fine){
  for(let k=0;k<6;k++){
    const inner=k%2,f=k/6*2*PI+.2*(rnd()-.5),R=inner?.25:.285,half=inner?.72:.86,w=rnd()*6,tone=.9+.16*rnd();
    const at=(u,v,out=0)=>{
      const a=f+u*half*(.6+.4*v),l=v*(1-.13*u*u),r=R*sin(l*1.45)+.012*sin(u*19+w)*v*v,y=-.1+.17*pow(l,1.7)+.016*sin(u*11+w)*pow(v,2)+.009*sin(u*27+v*9+w)*v+inner*.02+out;
      return [cos(a)*r,y,sin(a)*r];
    };
    patch(16,12,at,(u,v)=>{
      const c=mix(C,B,smooth(.16,.44,v+.05*sin(u*9+w)));
      return dim(mix(c,A,.75*smooth(.78,1,v)),tone*(1-.16*pow(.5+.5*cos(u*30+sin(v*6)),2)));
    });
    if(fine&&k<3)dew((u,v)=>at(u,v,.006),2,dim(A,1.3));
  }
  const m=mat;mat={...m,soft:false};
  ball([0,-.02,0],.045,dim(E,1),14,8,.9);
  for(let i=0;i<34;i++){const a=i*2.39996,r=.055+.05*sqrt(rnd()),y=.005+.03*rnd();tube([cos(a)*.03,-.07,sin(a)*.03],[cos(a)*r,y,sin(a)*r],.003,()=>dim(E,.8),3,2);ball([cos(a)*r,y,sin(a)*r],.0095,dim(E,1.35),4,3)}
  mat=m;
  sepals(-.12,.12);
}
// как цветок стоит в букете: up — вверх, tilt — вполоборота, face — лицом к зрителю
const deepen=p=>.74+.26*smooth(-.16,.06,p[1]);
const KINDS={
  rose:{make:rose,aim:'tilt',k:.98,q:.78,gloss:.1,glow:.22,soft:true,ao:deepen},
  peony:{make:peony,aim:'tilt',k:1.14,q:.8,gloss:.07,glow:.26,soft:true,ao:deepen},
  tulip:{make:tulip,aim:'up',k:.97,gloss:.22,glow:.42},
  mum:{make:mum,aim:'face',k:.93,gloss:.1,glow:.22,soft:true},
  lily:{make:lily,aim:'face',k:1.02,gloss:.18,glow:.34},
  sunflower:{make:sunflower,aim:'face',k:1.12,gloss:.08,glow:.3},
  daisy:{make:daisy,aim:'face',k:1,gloss:.08,glow:.24},
  gerbera:{make:gerbera,aim:'face',k:1.02,gloss:.1,glow:.24},
  hydrangea:{make:hydrangea,aim:'tilt',k:1.12,gloss:.06,glow:.24,soft:true},
  calla:{make:calla,aim:'up',k:1.12,gloss:.2,glow:.4},
  poppy:{make:poppy,aim:'face',k:.95,gloss:.12,glow:.44},
};
const flowers={};
function flower(kind,fine){
  const key=kind+(fine?'+':'');
  return flowers[key]||(flowers[key]=piece(()=>{
    const o=KINDS[kind];seed=101+kind.length*977+kind.charCodeAt(0);Q=(fine?1.15:.55)*(o.q||1);look(o.gloss,o.glow,{soft:o.soft,ao:o.ao});o.make(fine);
  }));
}

/* ---------- упаковки ---------- */
const KNOT=[0,-.95,0];
// Бумажный лист: край top(c,s), ширина и глубина на высоте y, складки fold.
// Краски: тень, свет, кайма, узор. У бумаги просвет — это яркость изнанки.
function sheet(cols,rows,top,girth,fold,ph=0){
  look(.05,v=>.22+.78*smooth(.55,.95,v));
  patch(cols,rows,(u,v)=>{
    const a=u*PI,c=cos(a),s=sin(a),y=-.95+(top(c,s,a)+.95)*v,[w,d]=girth(y,s),f=fold(a,v);
    return [c*(w+f),y,s*(d+f)];
  },(u,v)=>{
    const a=u*PI,cuff=smooth(.93,.945,v),line=.32*smooth(.9,.93,v)*(1-cuff);
    return mix(mix(A,B,clamp(.5+.28*v+.2*sin(a*17+ph)*v+.1*sin(a*31+2*ph)*v+.05*sin(a*90+v*30)-line)),C,cuff*.95);
  });
}
function tail(){
  look(.05,.35);
  patch(80,10,(u,v)=>{const a=-u*PI,q=.13+.22*pow(v,.8)+(.03*sin(a*9)+.012*sin(a*19+1))*v;return [cos(a)*q,-.95-.62*v+.03*sin(a*5)*v,sin(a)*q]},
    (u,v)=>mix(mix(A,B,clamp(.36+.3*v+.35*sin(u*PI*9)*v+.12*sin(u*PI*19+1)*v-.35*(1-smooth(0,.18,v)))),C,.9*smooth(.9,.93,v)));
}
// Кулёк: спереди края сходятся углом, сзади почти ровный край
const rim=(lift,skew)=>(c,s)=>{const k=abs(c);return s>0?-.52+lift+.49*k/(1-.677*k)+skew*c*(1-k*k):1+lift-.24*(1-k*k)};
const coneFold=(ph,k)=>(a,v)=>(.017*sin(a*17+ph)+.009*sin(a*31+2*ph)+.006*sin(a*53+v*4))*v*k;
const coneGirth=grow=>(y,s)=>{const h=y+.95;return [.13+grow+.5*h,.13+grow+(s>0?.38:.4)*h]};
// Воротник: круглый со всех сторон, край волнистый
const collar=(lift,ph)=>(c,s,a)=>.06+lift+.05*sin(a*5+ph)+.03*sin(a*11+ph*2);
const collarFold=ph=>(a,v)=>v*v*(.035*sin(a*9+ph)+.02*sin(a*17+2*ph))+.008*sin(a*41)*v;
const collarGirth=grow=>y=>{const h=y+.95,w=.13+grow+.5*h+.09*h*h*h;return [w,w]};
const WRAPS={
  // hull: радиус у завязки и наклоны стенок, внутрь которых прижаты цветы; top — ровный край (−9 — край кулька)
  cone:{hull:[.078,.5,.38,.4],top:-9,mid:0,size:1,bow:[1,0,0,0],
    outer(){sheet(150,24,rim(0,.14),coneGirth(0),coneFold(0,1));tail()},inner(){sheet(150,24,rim(.075,-.1),coneGirth(-.052),coneFold(1.3,.5),1.3)}},
  posy:{hull:[.05,.5,.5,.5],top:.25,mid:-.2,size:1.1,bow:[1,0,0,0],
    outer(){sheet(150,20,collar(0,0),collarGirth(.035),collarFold(0));tail()},inner(){sheet(150,20,collar(.12,2),collarGirth(-.02),collarFold(2.1),1.3)}},
  box:{hull:[.6,0,0,0],top:-.12,mid:-.13,size:1.2,bow:[.8,0,.21,.37],
    outer(){ // шляпная коробка
      look(.12,.4);
      patch(110,16,(u,v)=>{const a=u*PI;return [cos(a)*.63,-1+.9*v,sin(a)*.63]},(u,v)=>dim(mix(A,B,.7+.3*smooth(0,.12,v)-.6*smooth(.72,.8,v)),1.12+.05*sin(u*PI*44)));
      patch(60,4,(u,v)=>{const a=u*PI,r=.63*v;return [cos(a)*r,-1,sin(a)*r]},()=>dim(A,.7));
    },inner(){ // крышка-ободок
      look(.2,.5);
      patch(110,4,(u,v)=>{const a=u*PI,r=.655+.008*sin(PI*v);return [cos(a)*r,-.26+.17*v,sin(a)*r]},(u,v)=>mix(mix(A,B,.95),C,smooth(.6,1,abs(2*v-1))));
      patch(110,2,(u,v)=>{const a=u*PI,r=.655-.05*v;return [cos(a)*r,-.09,sin(a)*r]},()=>C);
      patch(60,4,(u,v)=>{const a=-u*PI,r=.61;return [cos(a)*r,-.09-.3*v,sin(a)*r]},(u,v)=>dim(A,.5));
    }},
};
// бант: петли с просветом, узел и длинные хвосты. Краски: блик, тень
function bow(){
  for(const s of [-1,1]){
    look(.32,.1);
    patch(10,48,(u,v)=>{const q=sin(PI*v),w=.045+.035*q;
      return [s*(.02+.47*pow(q,.8)),-.9+.13*sin(2*PI*v)+.05*q+u*w,.3+.1*cos(PI*v)+.02*u]},
      (u,v)=>mix(B,A,clamp((v<.5?.95:.3)-.5*pow(1-sin(PI*v),2)-.12*abs(u)+.14*sin(v*26)*u+.3*smooth(.78,.95,abs(u)))));
    look(.14,.1);
    patch(10,36,(u,v)=>{const w=.05+.035*v,x=s*(.03+.4*v+.05*sin(v*6));
      return [x+u*w,-.97-.8*v-.03*u*s+(v>.9?.09*(1-abs(u))*(v-.9)/.1:0),.32+.1*v+.05*sin(v*7)]},
      (u,v)=>mix(B,A,clamp(.55+.35*sin(v*7+.6)+.28*smooth(.75,.95,abs(u))-.1*(1-abs(u)))));
  }
  look(.32,.1);ball([0,-.94,.36],.082,mix(B,A,.75),14,10);
}
const band=(r,y,h)=>{look(.32,.1);patch(60,5,(u,v)=>{const a=-u*PI,q=r+.012*sin(PI*v);return [cos(a)*q,y+h*v,sin(a)*q]},(u,v)=>mix(B,A,.25+.55*sin(PI*v)+.15*smooth(.7,1,abs(2*v-1))))};
const parts={};
const part=(name,fine,fn)=>{const key=name+(fine?'+':'');return parts[key]||(parts[key]=piece(()=>{Q=fine?1.2:name==='bow'?.6:.8;fn()}))};

/* ---------- зелень и мелкие веточки ---------- */
// Каждая веточка растёт в точке e вдоль d. Краски: основная, вторая, третья, тёмная
const SPRIGS={
  gyp(e,d,n=9){ // гипсофила
    for(let i=0;i<n;i++){
      const a=rnd()*2*PI,r=.085*sqrt(rnd()),c=[e[0]+cos(a)*r,e[1]+sin(a)*r*.8+.03,e[2]+(rnd()-.5)*.1],t=[A,A,B,C][floor(rnd()*4)];
      ball(c,.017+.014*rnd(),dim(t,1+.15*rnd()),5,3);
    }
  },
  euc(e,d){ // эвкалипт: круглые листья парами
    const x=norm(cross(d,[.3,.1,1])),z=cross(x,d);mat.green=false;
    tube(e.map((v,i)=>v-d[i]*.34),e.map((v,i)=>v+d[i]*.2),.008,()=>C,4,5);
    for(let i=0;i<6;i++)for(const s of [-1,1]){
      const t=-.22+.085*i,R=.062-.005*i,o=e.map((v,j)=>v+d[j]*t),q=i%2?x:z,k=.8+.35*rnd();
      patch(5,5,(u,v)=>{const l=R*2*v,w=u*R*1.05*sin(PI*(.06+.9*v));const p=i%2?z:x;return [0,1,2].map(j=>o[j]+q[j]*s*(l+.01)+d[j]*(l*.45)+p[j]*w)},(u,v)=>dim(mix(B,A,.35+.65*v-.4*bump(u,.13)),k));
    }
  },
  lav(e,d){ // лаванда
    mat.green=false;tube(e.map((v,i)=>v-d[i]*.4),e,.007,()=>E,4,4);
    for(let i=0;i<20;i++){const t=i/20,a=i*2.4,r=.026*(1-.6*t);ball([e[0]+d[0]*.3*t+cos(a)*r,e[1]+d[1]*.3*t,e[2]+d[2]*.3*t+sin(a)*r],.021*(1-.35*t),dim(mix(B,A,rnd()),.85+.3*rnd()),5,3,1.3)}
  },
  berry(e,d){ // ягоды
    for(let i=0;i<5;i++){
      const a=i*2.4,r=i?.05:0,c=[e[0]+cos(a)*r,e[1]+.03*(i%3),e[2]+sin(a)*r];mat.gloss=.1;
      tube(e.map((v,j)=>v-d[j]*.2),c,.006,()=>E,4,3);mat.gloss=.9;ball(c,.031,mix(B,A,.3+.6*rnd()),8,6);
    }
    mat.gloss=.1;
  },
  wheat(e,d){ // колосья
    tube(e.map((v,i)=>v-d[i]*.45),e,.007,()=>C,4,4);const x=norm(cross(d,[0,.2,1]));
    for(let i=0;i<13;i++){const t=.02*i,s=i%2?1:-1,c=e.map((v,j)=>v+d[j]*t+x[j]*s*.02);ball(c,.016,dim(mix(B,A,rnd()),.9+.25*rnd()),5,4,2);tube(c,c.map((v,j)=>v+d[j]*.13+x[j]*s*.045),.0022,()=>A,3,2)}
  },
};
// лист: от точки from к кончику e
function blade(from,e,W,lit,late,start=.3){
  look(.14,.3,{late});
  const [x,y,z]=e,sd=norm(cross([x-from[0],y-from[1],(z-from[2])*.5],[-x*.6,0,z<-.2?-1:1])),fold=z<-.2?-1:1;
  patch(9,15,(u,v)=>{const q=start+(1-start)*v,w=u*W*pow(sin(PI*(.05+.93*v)),.8);
    return [0,1,2].map(k=>from[k]+(e[k]-from[k])*q+sd[k]*w+(k===2?.05*(1-abs(u))*fold:0))},
    (u,v)=>mix(A,C,clamp(lit+.55*v-.34*bump(u,.13)+.12*cos(u*16+v*11))));
}
// насколько можно отойти от оси на высоте y, чтобы остаться внутри кулька (1 — у самой бумаги)
const inside=(x,y,z,lim)=>{const h=y+.95,q=hypot(x/(.13+.5*h),z/(.13+.39*h));return min(1,lim/max(q,.01))};
const domeY=(x,z)=>1.5-.6*x*x-(z>-.35?(z+.35)*1.5:(-.35-z)*1.3);

/* ---------- расстановка ---------- */
// Кулёк: задние ряды выше, передние ниже
const SLOTS=[
  [-.42,1.06,-.66],[.02,1.1,-.7],[.44,1.04,-.66],[-.64,1.1,-.46],[.66,1.12,-.46],
  [0,1.43,-.36],[-.43,1.27,-.28],[.43,1.27,-.28],[-.83,1.0,-.06],[.82,1.05,-.06],
  [-.22,.93,.08],[.22,.86,.03],[-.6,.7,.26],[.62,.62,.26],[0,.55,.33],[-.37,.31,.46],[.36,.2,.46],[0,.08,.56]];
// то же для крупных цветов: одиннадцать больших и восемь мелких между ними
const BIG=[[-.42,1.08,-.62],[.42,1.06,-.62],[0,1.42,-.34],[-.55,1.2,-.26],[.55,1.2,-.26],[-.78,.86,.02],[.78,.88,.02],[0,.96,.04],[-.42,.56,.32],[.42,.52,.34],[0,.2,.52]];
const SMALL=[[-.26,1.3,-.12],[.27,1.31,-.12],[-.38,.93,.14],[.38,.9,.14],[0,.6,.34],[-.24,.1,.56],[.25,.08,.56],[-.7,.52,.28],[.7,.52,.28]];
// Круглая шапка: кольца цветов на полусфере
function dome(rows,R,Ry,y0){
  const out=[];rows.forEach(([n,a],j)=>{for(let k=0;k<n;k++){const f=2*PI*(k+.5*(j%2))/n+.3;out.push([sin(f)*sin(a)*R,y0+cos(a)*Ry,cos(f)*sin(a)*R])}});return out;
}
const paint=s=>s.split(' ').map(h=>hex('#'+h));
const C_={ // краски цветов: край, лепесток, глубина, теплота
  redRose:'e23c42 98081c 26010a 52040f',whiteRose:'ffffff f3e6dc a8705c e8b49a',pinkRose:'ffe9ee f79ab8 a83a62 f2b7a8',peachRose:'fff0e0 ffc39a c9693f f3a37c',
  pinkTulip:'ffdbe2 f4688f cb2459 f6e3b0',whiteTulip:'ffffff fdf5ea e2d0ac b7cb82',redTulip:'ffb08a e0262b 8f0a1c f0c860',yellowTulip:'fff6b8 ffcf2e e8931a d8dc70',violetTulip:'ecd2ff a35bd6 5b2391 e0dcb0',
  pinkMum:'ffe3ec f788ad cf3f74 cf3f74',whiteMum:'ffffff fbf0dc efc23c efc23c',
  pinkPeony:'ffeef3 f9a3bf c8456f ffc9c0',creamPeony:'ffffff fff3e6 eebf9f ffe6b4',hotPeony:'ffb3cb dd3a76 7d0f3a f0708c',
  sun:'ffe45a ffb114 c8620c 4a2511',daisy:'ffffff f3eee2 c98a10 ffd23c',
  whiteLily:'ffffff fbf3e2 a8482a c9de7e',pinkLily:'fff0f4 f2608f a31d45 dfe89a',
  blueHydra:'e2efff 7fa6ee 4460b4 fff6c8',lilacHydra:'f6e6ff b48ae4 6f45a8 fff3c0',whiteHydra:'ffffff eef0dc b9c693 f6eeb0',
  whiteCalla:'ffffff fbf6e6 d9d2b4 cfdd8c',wineCalla:'d98aa8 7a1440 34051c 6c7a3a',peachCalla:'fff0d8 ffb070 d9642e d8d080',
  redPoppy:'ff8a5c e8291c 26060a 1c1220',whitePoppy:'ffffff f4ecf2 8a6a9c 1d1730',
  orangeGerb:'ffd08a ff7a1e c23a0a 3a120a',pinkGerb:'ffd3e2 f4508c a3164e 3a0f1c',yellowGerb:'fff3a8 ffc81e d98208 4a230a',redGerb:'ff9a86 e01f2c 7d0818 2c0a10',creamGerb:'ffffff ffeccd e0b070 5a2c12',
};
const many=(kinds,spots,k)=>spots.map((p,i)=>[...kinds[i%kinds.length].split(' '),...p,k||1]);
const GREENS='1f3d1c 5d8a40 8dbd5c',SAGE='2c4438 6f9382 a9c7b2',DARK='14301d 3a6b3c 6aa052';
// Букеты. blooms: вид, краска, место, размер. paper — внешний и внутренний лист: тень, свет, кайма, узор
const BOUQUETS=[
  {name:'Тот самый букет',wrap:'cone',paper:['7a573a f0d2a8 fff0da c79a6a','a08468 fff0da ffffff ffffff'],ribbon:'ffafbb a63a57',green:GREENS,
    blooms:['rose whiteRose','tulip pinkTulip','rose redRose','mum pinkMum','mum whiteMum','tulip whiteTulip','rose redRose','mum pinkMum','tulip pinkTulip','rose redRose','mum whiteMum','tulip pinkTulip','rose whiteRose','tulip whiteTulip','rose redRose','mum pinkMum','tulip pinkTulip','rose whiteRose'].map((s,i)=>[...s.split(' '),...SLOTS[i],1]),
    sprigs:[['gyp','fff6e4 f7b9c8 cfd79c 5d8a40',1]]},
  {name:'Подсолнухи',wrap:'cone',paper:['35597c a9cdea ffffff ffffff','6f8fae eaf5ff ffffff ffffff'],pattern:3,ribbon:'fff3c4 c98a1c',green:DARK,
    blooms:[...many(['sunflower sun'],BIG,.9),...many(['daisy daisy'],SMALL.map(([x,y,z])=>[x,y,z+.12]),.82)],
    sprigs:[['wheat','ffe9a8 dba548 8a8a3c 8a8a3c',1]]},
  {name:'Облако пионов',wrap:'posy',paper:['c98a98 ffdfe4 ffffff ffffff','d8a0a8 fff4f2 ffffff ffffff'],ribbon:'ffffff cf8d9d',green:GREENS,
    blooms:many(['peony creamPeony','peony hotPeony','peony pinkPeony'],dome([[1,0],[5,.66],[10,1.2]],.78,.82,.12),1),
    sprigs:[['gyp','ffffff ffd9e2 e6efc4 5d8a40',.35]]},
  {name:'Голубые гортензии',wrap:'box',paper:['7f9ede cfdfff f7dfa4 9db9f5','a9bfee ffffff f7dfa4 ffffff'],pattern:1,ribbon:'ffffff 8ea6d6',green:SAGE,
    blooms:many(['hydrangea blueHydra','rose whiteRose','hydrangea lilacHydra','hydrangea blueHydra','rose whiteRose','hydrangea whiteHydra'],dome([[1,0],[6,.68],[10,1.22]],.7,.78,-.06),.98),
    sprigs:[['euc','b9d3c4 6f9382 4f6f5c 3b5446',.7]]},
  {name:'Алые розы',wrap:'posy',paper:['120d10 4a3a40 e8b964 e8b964','241a1e 6a545a e8b964 e8b964'],ribbon:'ff7a80 8c0a1e',green:DARK,
    blooms:many(['rose redRose'],dome([[1,0],[6,.52],[12,.98],[13,1.36]],.86,.82,.12),.96),
    sprigs:[['berry','ff8a7a c4101c 5a7a3a 5a7a3a',.6]]},
  {name:'Тюльпаны',wrap:'cone',paper:['b7a7cf f8f2ff c9a4ee d9c2f4','cbbfe0 ffffff ffffff ffffff'],pattern:2,ribbon:'fff0a8 d9961e',green:GREENS,
    blooms:many(['tulip yellowTulip','tulip violetTulip','tulip redTulip','tulip whiteTulip','tulip pinkTulip'],[...SLOTS,[-.2,.32,.5],[.18,1.2,-.14],[-.2,1.2,-.14]],1.04),
    sprigs:[]},
  {name:'Белые лилии',wrap:'cone',paper:['4c6b58 c4dccb ffffff ffffff','7d9a88 f0faf2 ffffff ffffff'],ribbon:'ffffff 9db8a8',green:SAGE,
    blooms:[...many(['lily whiteLily','lily pinkLily','lily whiteLily'],BIG,1.16),...many(['rose peachRose'],SMALL.slice(0,7).map(([x,y,z])=>[x,y-.05,z-.1]),.55)],
    sprigs:[['euc','c6dccf 7fa391 4f6f5c 3b5446',.6]]},
  {name:'Полевые цветы',wrap:'posy',paper:['8a6a48 e9cfa4 fff4dc b98d5c','a98a66 fff2d8 ffffff ffffff'],pattern:4,ribbon:'8fc0ff 2d5aa8',green:GREENS,
    blooms:many(['poppy redPoppy','daisy daisy','daisy daisy','poppy redPoppy','daisy daisy','hydrangea blueHydra','daisy daisy'],dome([[1,0],[6,.5],[11,.92],[12,1.3]],.84,.82,.12),.9).map(b=>b[0]==='hydrangea'?[...b.slice(0,5),.62]:b),
    sprigs:[['lav','c9a8ff 7a52c8 5a3a9c 5d8a40',.9],['wheat','ffe9a8 dba548 8a8a3c 8a8a3c',.5]]},
  {name:'Каллы',wrap:'cone',paper:['2a0f22 6d3355 e6c3d2 e6c3d2','4a2540 a86f8f f6dfe8 f6dfe8'],ribbon:'fff6ee b59aa6',green:DARK,
    blooms:many(['calla whiteCalla','calla wineCalla','calla whiteCalla','calla peachCalla'],[...SLOTS,[-.2,.34,.5],[.2,1.2,-.14],[-.2,1.2,-.14]],1.02),
    sprigs:[['berry','ffd9e4 d8407a 5a7a3a 5a7a3a',.6]]},
  {name:'Яркие герберы',wrap:'box',paper:['e07a4a ffcfa6 fff3e4 ff9a5c','f0a27a fff0e2 fff3e4 ffffff'],pattern:2,ribbon:'fff6c8 e0982a',green:DARK,
    blooms:many(['gerbera orangeGerb','gerbera pinkGerb','gerbera yellowGerb','gerbera creamGerb','gerbera redGerb','gerbera pinkGerb','gerbera yellowGerb'],dome([[1,0],[6,.6],[11,1.1],[9,1.5]],.76,.78,-.04),1.02),
    sprigs:[['gyp','ffffff ffe7c0 dfe8a8 5d8a40',.5]]},
];
// Положение бутона: три оси цветка и его середина
function stand(kind,x,y,z,size,wrap){
  const o=KINDS[kind],back=z<-.4?-1:1,k=o.k*size;
  let d;
  if(wrap==='cone')d=o.aim==='up'?[x*.38,1,z*.5+.08]:o.aim==='tilt'?[x*.45,.72,.7*back]:back<0?[x*.7,.75,-.55]:[x*.45,.42,.92];
  else{const r=hypot(x,z)||1,out=min(1,r/.7);d=[x/r*out,o.aim==='up'?2.4:1.12-.62*out,z/r*out]}
  d=norm(d);
  const f=norm([-d[2]*d[0],-d[2]*d[1],1-d[2]*d[2]]),s=cross(d,f),a=o.aim==='up'?(rnd()-.5)*.5:rnd()*2*PI,c=cos(a)*k,n=sin(a)*k; // f — вперёд, к зрителю
  return {kind,c:[x,y,z],d,basis:new Float32Array([...[0,1,2].map(i=>s[i]*c+f[i]*n),...d.map(v=>v*k),...[0,1,2].map(i=>f[i]*c-s[i]*n)])};
}
const flat=s=>new Float32Array([...paint(s),[0,0,0],[0,0,0]].slice(0,4).flat());
BOUQUETS.forEach((b,i)=>{
  seed=31+i*77;b.shape=WRAPS[b.wrap];b.leaf=flat(b.green);b.sheets=b.paper.map(flat);b.tape=flat(b.ribbon);
  b.heads=b.blooms.map(([kind,color,x,y,z,k],j)=>({...stand(kind,x,y,z,k,b.wrap),paint:flat(C_[color]),born:1+min(1.7,.09*j),word:(j*3+(j>>2))%4}));
  b.petals=[...new Set(b.blooms.map(v=>v[1]))].map(c=>paint(C_[c]));
});
// Зелень букета: стебли, листья и веточки. Возвращает куски с красками
function foliage(b,fine){
  const key=fine?'leafFine':'leafLow';if(b[key])return b[key];
  const cone=b.wrap==='cone',out=[],rim=b.wrap==='box'?-.05:.2;
  seed=500+BOUQUETS.indexOf(b);Q=fine?1.1:.5;
  const near=p=>{let s=1;for(const h of b.heads){const d=hypot(p[0]-h.c[0],p[1]-h.c[1],p[2]-h.c[2]);s*=1-.2*(1-smooth(.16,.4,d))}return max(.62,s)};
  out.push({...piece(()=>{
    look(.14,.3);
    for(const h of b.heads){mat.late=clamp(h.born/3);tube(cone?KNOT:[0,rim-.5,0],h.c.map((v,i)=>v-h.d[i]*.12),.026,v=>mix(A,B,.1+.95*v),5,6)}
    if(cone)for(let i=0;i<46;i++){
      const low=i<7,g=i*2.39996,q=.35+.6*sqrt(rnd()),X=low?(i/6-.5)*.7:cos(g)*q*.92,Z=low?.2:sin(g)*q*.72-.06;
      const y=low?.05+.4*abs(X)+.12*rnd():domeY(X,Z)-.1+.16*rnd(),fit=inside(X,y,Z,.6);
      blade(KNOT,[X*fit,y,Z*fit],low?.034:.06+.035*rnd(),low?i%2*.35+.15:.2,.2*(i%5)/5);
    }else for(let i=0;i<38;i++){
      const a=i*2.39996,q=i<22?1:.55+.4*rnd(),R=(b.wrap==='box'?.86:.95)*q,y=i<22?rim+.02+.2*rnd():rim+.62*sqrt(max(0,1-q*q))+.3;
      blade([cos(a)*.1,rim-.3,sin(a)*.1],[cos(a)*R,y,sin(a)*R],.075+.035*rnd(),.2,.2*(i%5)/5,.2);
    }
  }),paint:b.leaf,spray:false,born:.8});
  for(const [kind,color,share] of b.sprigs)out.push({...piece(()=>{
    look(.1,.25);const grow=(e,d)=>{if(rnd()<share){look(.1,.25,{late:.3*rnd()});SPRIGS[kind](e,norm(d))}};
    if(cone){
      const tall=kind==='gyp'?0:kind==='wheat'?-.2:-.06,front=kind==='gyp'; // крупные веточки только сзади
      for(let i=0;i<15;i++){const x=(i/14-.5)*1.9+(rnd()-.5)*.08;if(kind==='gyp'||i%2===0)grow([x,1.66-.68*x*x+.13*rnd()+tall,-.44],[x*.5,1,-.1])}
      for(let i=0;i<8;i++){const x=(i/7-.5)*1.5;if(kind==='gyp'||i%2)grow([x,1.24-.4*x*x+.1*rnd(),-.8+.12*x*x],[x*.5,1,-.4])}
      for(const [x,y,z] of [[-.2,1.2,.02],[.22,1.17,.02],[-.62,1,.1],[.6,.95,.15],[-.42,.62,.42],[.33,.56,.42],[-.2,.72,.3],[.2,.35,.56],[-.2,.02,.6],[-.78,.8,.14],[.8,.82,.12]])if(front)grow([x,y,z],[x*.7,1,.5]);
    }else for(let i=0;i<(kind==='gyp'?34:20);i++){
      const n=kind==='gyp'?34:20,t=(i+.5)/n,a=i*2.39996+.7,q=sqrt(t),R=(b.wrap==='box'?.84:.98)*q,y=(b.wrap==='box'?-.02:.2)+.95*sqrt(max(0,1-q*q*.93));
      grow([cos(a)*R,y,sin(a)*R],[cos(a)*q,1.1-.7*q,sin(a)*q]);
    }
  }),paint:flat(color),spray:kind!=='euc',born:2.2});
  out.forEach(o=>{ // листья в глубине букета темнее
    const seen=new Set();for(let i=o.first;i<o.first+o.count;i++)seen.add(store.i[i]);
    for(const k of seen){const s=near([F32[k*6],F32[k*6+1],F32[k*6+2]]);for(let q=0;q<4;q++)U8[k*SIZE_V+16+q]*=s}
  });
  return b[key]=out;
}
