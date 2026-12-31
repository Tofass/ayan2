// Подарочная коробка с открыткой: форма, краски и то, как она раскрывается. Рисует её ring.js.
const Gift=(()=>{
  // надпись на открытке: 132×84 точки, каждая цифра — четыре точки в ряд
  const CARD='0 0 0 0 0 0 0 0000000000007e 000000000007ffc 00000000001ffff 00000000003ffff8 00000000007c00fc 000000000070007c 000000000000c03e 000000000001c01e 000000000003c01e 000000000003c01e 000000000007801e 000000000007801e0000004 000000000007801e007803fe 00000000000f001e007807fe 00000000000f001e00f8070e 00000000000f001e00f8071c 00000000000f001e01f8071c 00000000000f003e01f8071c 0000000001fe003c73f827fc 0000000003fe007c73b873fc2 0000000007ff80f8f7b8f0fc7 00000000071ffff8f73cf1dce 00000000073ffff0ff3fffdfc 0000000007f8ffe07e1fff9f8 0000000003f03f807c1f3e0f 0 0 0 0 0 0 0000000fff8 0000007fffc 000001ffffe 000003ffffc 000007f8038 00001fe 00003f803c 00003f007e 00007e007c 0000fc007c 0000fc007c 0001f8007c 0001f800fc 0001f000f8 0003f000f8007fe07878383c3e0e0f 0003f000f800fff0f078783cff1e0f 0003e001f801ffe0f0f8787dff9e1e 0003e001f801e1e1f0f07879e7be1e 0003e001f003c1e1f0f0f87bc7be1e 0003e003f003c1e1f1f0f87bc7bc3e 0003e003f003c3c1e1f0f0ff873c3e 0003e003f001e3c1e1f1f0ff823c3c 0003e007f019ffc1e3f1f0ff807c7c 0003e007f078ffc3e3e3f0ff807c7c18 0003f00ff0787fc3e7e3f0ff807cfc38 0003f01ff0781fc7e7f7e1ffc0fdfc78 0001fc3df8f83bcffffff3ffe1fffcf8 0001fffdfffffbffffffffffffffbff 0000fff8fffff3fffdfcfff9ffffbfe 00007ff0ffffe1fdf8fcfe78ffbf3fc 00001fc03f1f81f0f0f87c707e1e1f 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0'.split(' '),CW=132,CH=84;
  const inked=(x,y)=>CARD[y]&&parseInt(CARD[y][x>>2]||0,16)>>(3-x%4)&1;
  const WIDE=.74,TALL=1.26,LID=.8,RIM=.32,FLOOR=-.9; // половина ширины, высота стенки, половина крышки, её борт, дно
  const heartAt=(x,y)=>{y=y*1.1+.15;const k=x*x+y*y-.55;return k*k*k-x*x*y*y*y*1.1<0};
  // золотые сердечки в шахматном порядке
  const hearts=(x,y,step=.27)=>{const j=floor(y/step),q=x/step+(j%2?.5:0);return heartAt((q-floor(q)-.5)*3.3,(y/step-j-.5)*3.3)};
  const paperOf=(x,y,l)=>hearts(x,y)?C:mix(A,B,l);
  const satin=(u,v)=>mix(B,A,clamp(.45+.4*sin(v*9+u*1.3)+.25*smooth(.7,.95,abs(u))));
  const pieces={
    wall(){look(.35,.75);patch(100,84,(u,v)=>[-u*WIDE,v*TALL,0],(u,v)=>paperOf(u*WIDE+5,v*TALL+.05,.35+.6*v))},
    strap(){look(.35,.2);patch(8,30,(u,v)=>[-u*.115,v*TALL,.014],satin)},
    floor(){look(.1,.6);patch(10,10,(u,v)=>[u*WIDE,0,(v*2-1)*WIDE],()=>dim(A,.8))},
    lid(){
      look(.4,.6);patch(100,100,(u,v)=>[u*LID,0,(v*2-1)*LID],(u,v)=>paperOf(u*LID+5,(v*2-1)*LID+5,.95));
      for(let k=0;k<4;k++){const c=[1,0,-1,0][k],s=[0,1,0,-1][k];
        patch(100,20,(u,v)=>{const x=-u*LID,z=LID;return [x*c+z*s,(v-1)*RIM,z*c-x*s]},(u,v)=>v<.13?C:mix(A,B,.7+.3*v))}
    },
    ties(){ // лента крест-накрест на крышке
      look(.35,.2);
      patch(8,30,(u,v)=>[u*.115,.014,(v*2-1)*(LID+.014)],satin);patch(8,30,(u,v)=>[(v*2-1)*(LID+.014),.016,-u*.115],satin);
      for(let k=0;k<4;k++){const c=[1,0,-1,0][k],s=[0,1,0,-1][k];patch(8,12,(u,v)=>{const x=-u*.115,z=LID+.014;return [x*c+z*s,(v-1)*RIM,z*c-x*s]},satin)}
    },
    bow(){ // четыре петли, узел и два хвоста
      for(const [turn,size,lift] of [[-.1,1,0],[PI+.1,1,0],[-.75,.8,.03],[PI+.75,.8,.03],[-.35,.66,.16],[PI+.35,.66,.16]]){
        const c=cos(turn),s=sin(turn);look(.4,.25);
        patch(10,46,(u,v)=>{const q=sin(PI*v),r=.03+.6*size*pow(q,.85),h=.05+lift+size*(.1*q+.5*q*v),w=u*(.05+.11*q);return [c*r-s*w*.7,h-.62*c*w,s*r+c*w*.7]},
          (u,v)=>mix(B,A,clamp((v<.5?.35:.95)-.35*pow(1-sin(PI*v),2)+.16*sin(v*24)*u+.28*smooth(.78,.95,abs(u)))));
      }
      for(const s of [-1,1]){look(.35,.2);patch(8,30,(u,v)=>{const w=u*.1,x=s*(.05+.62*v),z=.12+.5*v+.05*sin(v*7);return [x-s*w*.7,.05+.07*sin(v*7+1)*(1-v)+(v>.88?0:0),z+w*.7+(v>.88?-.12*(1-abs(u))*(v-.88)/.12:0)]},satin)}
      look(.4,.1);ball([0,.12,0],.105,mix(B,A,.8),16,12,.85);
    },
    card(){
      look(.08,.2);
      patch(CW-1,CH-1,(u,v)=>[u*.6,(v-.5)*.764,0],(u,v)=>{
        const x=round((u+1)/2*(CW-1)),y=round((1-v)*(CH-1)),e=min(x,y,CW-1-x,CH-1-y);
        return inked(x,y)?B:e===4||e===5||heartAt((x-27)/11,-(y-22)/11)||heartAt((x-110)/6,-(y-25)/6)?C:A;
      });
    },
  };
  const paint=(...h)=>new Float32Array(h.flatMap(hex)),PAPER_='#4d0819 #b5183c #f3cb7c #f3cb7c'.split(' ');
  const INK={paper:paint(...PAPER_),tape:paint('#fff0cf','#c98f3f','#000000','#000000'),card:paint('#fff4e4','#7c1033','#d8325c','#000000')};
  // матрицы 3×3 по столбцам
  const mul=(a,b)=>{const o=[];for(let j=0;j<3;j++)for(let i=0;i<3;i++)o.push(a[i]*b[j*3]+a[3+i]*b[j*3+1]+a[6+i]*b[j*3+2]);return o};
  const put=(m,v)=>[0,1,2].map(i=>m[i]*v[0]+m[3+i]*v[1]+m[6+i]*v[2]);
  const rx=t=>[1,0,0,0,cos(t),sin(t),0,-sin(t),cos(t)],ry=t=>[cos(t),0,-sin(t),0,1,0,sin(t),0,cos(t)],rz=t=>[cos(t),sin(t),0,-sin(t),cos(t),0,0,0,1];
  const made={},get=n=>made[n]||(made[n]=piece(()=>{Q=1;pieces[n]()}));
  const drop=x=>x<.62?pow(x/.62,2):1-.1*sin(PI*(x-.62)/.38); // упала и чуть отскочила
  // Где сейчас каждая деталь. t — сколько секунд коробку открывают (0 — закрыта), time — общее время.
  function parts(t,time){
    const list=[],beat=time%3.6-2.3,hop=t||beat<0||beat>.84?0:beat/.42;
    const jump=.13*abs(sin(PI*hop)),press=t?.13*sin(PI*clamp(t/.3))*(t<.3):.07*max(0,-sin(2*PI*hop+.4))*(hop>0),S=[1+press*.5,0,0,0,1-press,0,0,0,1+press*.5];
    const add=(name,ink,id,at,m)=>{const q=put(S,at);list.push({m:get(name),ink:INK[ink],id,at:[q[0],FLOOR+jump+q[1],q[2]],basis:new Float32Array(mul(S,m))})};
    add('floor','paper','PAPER',[0,.004,0],rx(0));
    for(let k=0;k<4;k++){
      const f=PI/2*drop(clamp((t-.5-[0,.1,.16,.06][k])/.8)),turn=ry(k*PI/2),m=mul(turn,rx(f)),at=put(turn,[0,.004,WIDE]);
      add('wall','paper','PAPER',at,m);add('strap','tape','RIBBON',at,m);
    }
    const g=max(0,t-.2),up=TALL+.06+.05*abs(sin(PI*hop))+1.1*g+5.5*g*g,lean=mul(rz(-.05*sin(2*PI*hop)-1.5*g*g),rx(-1.1*g*g));
    for(const [n,ink,id] of [['lid','paper','PAPER'],['ties','tape','RIBBON'],['bow','tape','RIBBON']])add(n,ink,id,[.35*g,up,0],n==='bow'?mul(lean,ry(.42)):lean); // бант повёрнут к зрителю
    const c=max(0,t-.12);add('card','card','BLOOM',[-.02-.5*c,.6+2.1*c-6.5*c*c,WIDE+.05+1.5*c],mul(rz(.09+.9*c),rx(-.05-2.2*c)));
    return list;
  }
  return {parts,build:()=>Object.keys(pieces).map(n=>()=>get(n)),FLOOR};
})();
