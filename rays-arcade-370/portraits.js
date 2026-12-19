// Draw once per input at sprite resolution. Keep hard pixel edges on the TV.
function playerPortrait(port) {
  const sprite = document.createElement('canvas');
  sprite.width = 40;
  sprite.height = 42;
  sprite.setAttribute('aria-hidden','true');
  const ctx = sprite.getContext('2d');
  const ink = '#201532', skin = '#ffca94', shade = '#e58157', white = '#fff9ea';
  const [shirt, dark, light] = [
    ['#ed3030','#9a1636','#ff7962'], ['#23bc53','#056245','#99fa67'],
    ['#ff81bb','#ce3077','#ffe3ed'], ['#ffb021','#ef6018','#fff789']
  ][port-1];
  const princess = port > 2;
  const hair = port === 3 ? '#ffdc4f' : port === 4 ? '#d85a1e' : '#663124';
  const jewel = port === 4 ? '#0ae3cb' : '#239fff';
  function box(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  }
  function oval(x,y,w,h,color) {
    for (let row=0;row<h;row++) {
      const cut = Math.round(w/2*(1-Math.sqrt(1-((row+.5)*2/h-1)**2)));
      box(x+cut,y+row,w-2*cut,1,color);
    }
  }
  function outline(x,y,w,h,color) {
    oval(x-1,y-1,w+2,h+2,ink);
    oval(x,y,w,h,color);
  }
  if (princess) {
    outline(5,9,30,32,hair);
    for (const x of [3,26]) {
      outline(x,25,11,12,hair);
      if (port===4) box(x===3?2:34,28,4,3,hair);
    }
  }
  outline(5,32,30,23,shirt);
  for (const x of [5,27]) {
    if (princess) {
      outline(x-1,33,10,11,shirt);
      oval(x,34,6,4,light);
    } else {
      box(x+2,33,6,9,ink);
      box(x+3,33,4,9,'#388dff');
      box(10,38,20,5,'#1953b2');
      oval(x+3,37,4,4,'#ffdf46');
    }
  }
  if (princess) {
    outline(14,31,12,6,light);
    outline(17,35,6,6,jewel);
    box(18,36,2,2,white);
  }
  outline(5,18,30,9,shade);
  outline(8,11,24,23,shade);
  oval(9,12,22,20,skin);
  for (const x of [12,23]) {
    oval(x,17,5,8,white);
    box(x+1,18,3,6,'#328bea');
    box(x+1,18,2,5,ink);
    box(x+1,18,1,2,white);
    box(x-1,16,7,2,ink);
    if (princess) {
      box(x===12?10:28,15,2,2,ink);
      oval(x-1,25,4,2,'#ff947a');
      outline(x===12?5:30,24,5,5,port===4?white:jewel);
      box(x===12?6:31,25,3,3,jewel);
    }
  }
  oval(16,27,8,5,ink);
  box(17,27,6,2,white);
  box(18,30,4,1,'#f54e68');
  if (princess) {
    oval(6,8,28,8,hair);
    oval(6,11,6,10,hair);
    oval(28,11,6,10,hair);
    oval(16,10,8,8,hair);
    box(11,11,6,2,port===3?'#fff7a2':'#ffae4e');
    box(19,24,2,1,shade);
    for (const x of [12,18,24]) {
      const y=x===18?0:3;
      outline(x,y,4,8,'#ffcd28');
    }
    box(12,6,16,5,ink);
    box(13,6,14,4,'#ffdc42');
    oval(18,5,4,5,'#ef2352');
    box(14,7,2,2,jewel);
    box(24,7,2,2,jewel);
  } else {
    for(const x of [7,29]) box(x,14,4,8,hair);
    oval(10,24,20,4,ink);
    for (const x of [12,16,20,24]) oval(x,24,4,5,ink);
    outline(15,21,10,6,shade);
    oval(16,21,8,4,skin);
    box(17,22,3,1,'#ffe4b9');
    outline(5,port===1?3:1,30,14,dark);
    oval(6,port===1?3:1,27,12,shirt);
    oval(10,5,5,2,light);
    outline(14,3,12,11,white);
    const letter=port===1?['10001','11011','10101','10001','10001']:['10000','10000','10000','10000','11111'];
    letter.forEach((row,y)=>[...row].forEach((c,x)=>{if(c==='1')box(18+x,5+y,1,1,shirt)}));
    outline(8,12,24,4,dark);
    oval(9,12,22,2,shirt);
    for (const x of [12,23]) {
      box(x,17,5,6,white);
      box(x+1,17,3,6,'#2285d8');
      box(x+1,17,2,5,ink);
      box(x+1,17,1,1,white);
    }
    oval(16,21,8,4,skin);
    box(17,22,3,1,'#ffe4b9');
  }
  return sprite;
}
