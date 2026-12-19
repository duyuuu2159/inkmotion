/* Two original drawings, directly rendered into editable indexed frames. */
(function(root) {
  "use strict";
  const I=root.Ink, TAU=2*Math.PI;
  function painter(ctx,palette) {
    ctx.lineJoin="round";ctx.lineCap="round";
    function style(fill,stroke,width=3) {
      if(fill!==null){ctx.fillStyle=palette[fill];ctx.fill();}
      if(stroke!==null){ctx.strokeStyle=palette[stroke];ctx.lineWidth=width;ctx.stroke();}
    }
    function path(data,fill=null,stroke=null,width=3){
      const shape=new Path2D(data);
      if(fill!==null){ctx.fillStyle=palette[fill];ctx.fill(shape);}
      if(stroke!==null){ctx.strokeStyle=palette[stroke];ctx.lineWidth=width;ctx.stroke(shape);}
      return shape;
    }
    function oval(x,y,rx,ry,fill,stroke=null,width=3,angle=0) {
      ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,TAU);
      style(fill,stroke,width);
    }
    function place(x,y,angle,scale,fn) {
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);fn();ctx.restore();
    }
    function spark(x,y,size,color,angle=0){
      place(x,y,angle,size/13,()=>path("M0 -16Q2 -3 12 0Q2 2 0 16Q-1 3 -12 0Q-1 -2 0 -16",color));
    }
    return {path,oval,place,spark};
  }
  function koi(ctx,palette,a) {
    const {path,oval,place,spark}=painter(ctx,palette), u=Math.sin(a),v=Math.cos(a);
    // Sun, clouds, tiny distant birds.
    oval(430,136,105,105,4);
    for(let i=0;i<4;i++){
      const y=155+i*15;
      path(`M314 ${y}h226`,null,0,2+i);
    }
    function cloud(x,y,s) {
      place(x,y,0,s,()=>{
        path("M-76 10H77C79 2 64 -7 49 -4C43 -32 6 -39 -13 -15C-28 -22 -41 -14 -44 -5Q-71 -4 -76 10Z",7);
        path("M-68 18H-12 M0 18h23 M-49 2h31 M13 2h24",null,7,4);
      });
    }
    cloud(96+11*u,80,.94);cloud(550-10*u,117,.82);cloud(274+8*v,29,.46);
    path("M198 68q11 -2 18 8q4 -13 19 -15 M160 37q8 -2 13 5q5 -9 14 -8 M548 47q8 -3 13 4q6 -11 16 -10",null,1,3);
    for(const [x,y,s] of [[291,75,8],[535,72,12],[493,203,12],[64,170,10],[590,178,7],[224,253,7]]){
      spark(x,y,s*(1+.24*Math.sin(a+x)),2,u*.15);
    }
    // Each layer has a different phase, but all are periodic.
    function swell(y,height,period,offset,color,line) {
      let d=`M${offset-period} ${y}`;
      for(let x=offset-period;x<640;x+=period){
        d+=`q${period/4} ${-height} ${period/2} 0t${period/2} 0`;
      }
      path(d+"V430H-180Z",color,line,4);
    }
    swell(280,18,140,44+20*v,7,0);
    for(const [x,y,s,dir] of [[138,290,1,-1],[175,290,.66,1],[498,287,.7,1],[572,295,.65,-1]]){
      place(x,y,.08*v,s,()=>{
        ctx.scale(dir,1);
        path("M-29 9Q-14 -44 -66 -64Q-39 -67 -18 -47Q-9 -31 -2 -32Q-17 -77 19 -97Q-1 -62 16 -34Q31 -62 52 -57Q26 -36 26 9Z",6);
        path("M-21 -1Q-19 -25 -31 -35M8 -18Q-2 -32 3 -54M23 -11Q22 -22 30 -32",null,0,5);
      });
    }
    const splashes=[[71,214,12,-.72],[94,255,6,-.9],[198,208,7,.58],[151,161,7,.65],
      [530,210,9,.9],[588,235,11,.7],[453,257,7,-.6],[38,261,7,-.2],[602,270,5,-.5]];
    splashes.forEach(([x,y,r,rot],i)=>{
      oval(x+4*Math.sin(a+i),y+14*Math.cos(a+i),r*.64,r*1.27,i%2?5:6,null,0,rot);
    });
    // The fish has a moving tail, waving fins, a blinking eye and two barbels.
    place(309+12*v,164+19*u,-.31+.1*v,1.09,()=>{
      place(-91,6,.25*u,1,()=>{
        path("M7 -6C-42 -65 -85 -55 -111 -79C-111 -28 -83 4 -44 9C-72 20 -100 33 -115 66C-67 47 -27 77 10 17Z",2,1,4.5);
        path("M-96 -54Q-77 -31 -45 -20M-80 -47Q-48 -35 -20 -10M-64 -20Q-45 -6 -30 -6M-91 48Q-71 43 -35 32M-58 46Q-37 43 -19 31",null,0,3.5);
        path("M-102 -44Q-88 -10 -51 1M-103 54Q-90 36 -71 30",null,1,2.8);
      });
      path("M-45 -24Q-27 -52 -39 -79Q11 -81 42 -45L49 -22Z",2,1,4.5);
      path("M-30 -70Q-17 -56 -16 -38M-11 -68Q6 -52 5 -41M6 -61Q17 -51 20 -43",null,0,3);
      path("M-41 29Q-44 54 -70 73Q-28 77 -8 45Z",3,1,4);
      const outline="M-111 0Q-84 1 -61 -19C-29 -46 37 -67 84 -39Q113 -25 128 -1C124 1 121 5 121 8Q126 11 125 16C84 64 3 68 -46 40Q-81 20 -111 16Z";
      const body=path(outline,0);
      ctx.save();ctx.clip(body);
      path("M-118 -10L-110 40L-85 41Q-55 17 -70 -20L-92 -46Z",2);
      path("M-53 -47Q-67 -21 -47 -7C-34 3 -51 14 -43 28Q-36 42 -19 41Q0 41 2 20C22 -9 50 30 49 -10Q41 -35 66 -49L-21 -77Z",2);
      path("M49 -65C48 -29 56 -11 84 -14C98 -16 105 1 132 0L132 -65Z",2);
      path("M101 24Q104 38 78 62L129 44L141 11Q114 15 101 24Z",2);
      path("M-95 13Q-32 44 37 45Q77 44 114 19Q90 62 53 71L-103 68Z",3);
      path("M-50 -16Q-34 -27 -23 -27M-39 -14L-31 -17M4 -37Q23 -42 37 -38",null,0,4.5);
      path("M-53 6Q-39 2 -43 -9M-31 2Q-16 -2 -21 -14M-26 18Q-12 16 -14 5M-9 -6Q5 -6 3 -20M9 -14Q22 -14 22 -26M-9 29Q2 28 3 18",null,1,2.4);
      ctx.restore();
      path(outline.slice(0,-1),null,1,4.7);
      path("M69 -25Q55 4 78 22M71 -6Q71 8 82 13",null,1,3.2);
      place(48,15,-.16*v,1,()=>{
        path("M4 -5Q-25 -5 -38 21Q-47 38 -59 42Q-20 62 7 5",2,1,4);
        path("M-7 7Q-20 24 -38 37M-4 15Q-15 33 -31 41",null,0,3.2);
      });
      if(v<-.98) path("M87 -6Q96 -15 105 -6",null,1,4);
      else{
        oval(95,-8,11,11,0,1,3.4);oval(98,-8,6.3,6.3,1);oval(100,-10,2,2,0);
      }
      path("M108 4Q116 10 122 7M121 8Q137 6 145 -7",null,1,3);
      path(`M115 14Q137 25 ${150+6*v} 8Q159 0 166 ${9+4*u}`,null,1,2.7);
      oval(91,14,7,3,3);
    });
    swell(306,21,136,15+14*u,6,0);
    const reg=18*u;
    place(reg,0,0,1,()=>{
      path("M-55 299Q9 339 51 309C102 270 134 269 161 303Q122 288 116 313Q116 327 143 329Q178 330 205 316Q267 276 320 321Q363 348 409 314C468 263 519 260 546 304Q520 290 498 306C480 325 507 338 545 326Q596 310 669 274L670 427H-55Z",5,0,5);
      path("M-42 320Q10 362 62 327Q88 304 110 302M59 341Q79 335 93 320 M174 343Q239 296 295 325 M228 329Q264 314 293 336M379 349Q421 336 440 313M452 305Q469 295 484 294M499 346Q571 348 630 301",null,7,4);
      path("M-57 361Q-12 335 38 362Q96 394 150 359T254 355Q307 386 354 364Q433 325 490 364Q528 387 588 353Q624 333 692 365V430H-57Z",1,0,5);
      path("M-32 367Q-4 353 31 374M64 389Q108 398 154 373M143 389Q177 360 211 362 M302 390Q339 393 386 368 M413 358Q443 350 478 370 M534 389Q587 378 614 356M605 375Q628 358 663 368",null,6,4);
      path("M5 378L19 383M171 382L191 377 M248 365Q263 376 277 377M391 380L412 374M574 361L592 352",null,0,4);
    });
  }
  function bounce(ctx,palette,a) {
    const {path,oval,place,spark}=painter(ctx,palette);
    const lift=Math.abs(Math.sin(a/2)), x=320+170*Math.sin(a),y=301-202*lift;
    path("M0 304H640V400H0Z",7);
    path("M0 304H640M0 344H640M0 388H640M320 304V400M208 304L147 400M432 304L493 400M96 304L-26 400M544 304L666 400",null,5,2);
    oval(x,349,68-42*lift,11-4*lift,5);
    place(x,y,0,1,()=>{
      const squash=Math.max(0,1-lift*7);
      ctx.translate(0,20*squash);
      ctx.scale(1+.35*squash,1-.36*squash);
      ctx.rotate(a);
      oval(0,0,54,54,2,1,5);
      path("M-53 0Q0 38 53 0 M0 -53V53M-36 -40Q-12 -13 -33 42M36 -40Q11 -12 33 42",null,1,3);
      oval(-21,-28,14,6,0,null,0,-.68);
    });
    for (const [x,y] of [[104,75],[203,117],[397,53],[537,160],[283,215]])spark(x,y,13+3*Math.sin(a+x),4,a/2);
  }
  // Quantize once when opening the sample. User edits never need to re-quantize.
  function lookup(colors){
    const table=new Uint8Array(32768);
    for(let n=0;n<table.length;n++){
      const r=(n>>>10)*8+4,g=(n>>>5&31)*8+4,b=(n&31)*8+4;
      let min=Infinity;
      colors.forEach(([x,y,z],i)=>{
        const dist=(r-x)**2+1.6*(g-y)**2+(b-z)**2;
        if(dist<min){min=dist;table[n]=i;}
      });
    }
    return table;
  }
  root.Sample=function(type) {
    if(type!=="koi" && type!=="bounce") return I.blank();
    const koiMode=type==="koi", doc=I.blank(koiMode?"Rising tide":"Rubber ball");
    doc.frames=[];doc.fps=koiMode?10:12;
    const canvas=document.createElement("canvas");canvas.width=I.W;canvas.height=I.H;
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    const table=lookup(doc.palette.slice(0,8).map(I.rgb));
    const total=koiMode?12:18;
    ctx.scale(I.W/640,I.H/400);
    for(let i=0;i<total;i++){
      ctx.fillStyle=doc.palette[0];ctx.fillRect(0,0,640,400);
      (koiMode?koi:bounce)(ctx,doc.palette,TAU*i/total);
      const data=ctx.getImageData(0,0,I.W,I.H).data;
      const f=I.frame();
      for(let j=0;j<f.pixels.length;j++){
        f.pixels[j]=table[((data[j*4]>>3)<<10)+((data[j*4+1]>>3)<<5)+(data[j*4+2]>>3)];
      }
      doc.frames.push(f);
    }
    return doc;
  };
})(globalThis);
