// An original, self-contained coastal etching, drawn at the display's resolution.
function buildHarbour(){
 let seed=473;
 const rng=()=>((seed=(seed*16807)%2147483647)/2147483647);
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const pt=x=>Math.round(x*10)/10;
 const sky=repeat(172,i=>`<circle cx="${pt(rng()*1920)}" cy="${pt(rng()*548)}" r="${pt(.55+rng()*1.7)}" fill="#fffacf" opacity="${pt(.25+rng()*.72)}"/>`);
 const bank=repeat(46,i=>{
    const x=i*43,y=704-22*Math.sin(x*.006)-rng()*65-145*Math.exp(-(((x-1744)/197)**2));
    return `L${x} ${pt(y)}l17 -11 14 12`
 });
 const water=repeat(480,i=>{
    const v=rng(),x=rng()*2060-110,y=727+Math.pow(v,1.45)*360;
    const light=Math.abs(x-1245)<rng()*(84+v*300);
    return `<path d="M${pt(x)} ${pt(y)}q${pt(26*v+3)} -${pt(1+3*v)} ${pt(17+145*v*rng())} 0" stroke="${light?'#ffdd97':i%3?'#85d7cf':'#073c51'}" opacity="${pt((light?.92:.44)*rng()+.1)}" stroke-width="${pt(.8+v*v*4)}" />`
 });
 const stripes=repeat(24,i=>`<path d="M${1301-i*.43} ${380+i*10}h${36+i*1.04}" stroke="#102f47" opacity=".28" stroke-width="1.4"/>`);
 const pine=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0V-121m0-29 -13 36 8-2-19 34 12-3-20 42 18-6-24 39 36-9 38 7-23-36 16 5-18-42 8 2-12-30 6 2Z" stroke="#082636" fill="#082636"/></g>`;
 const trees=repeat(32,i=>{let x=1580+rng()*400;return pine(pt(x),pt(702-(x-1580)*.34),pt(.44+1.1*rng()))});
 const etched=repeat(17,i=>`<path d="M${1124+i*9} ${672+i*5}l-24 42 -75 57 42-8" fill="none" stroke="#e7b175" stroke-width="2" opacity=".38"/>`);
 const birds=repeat(5,i=>`<path transform="translate(${710+i*54} ${329+Math.sin(i*1.14)*38}) scale(${pt(.36+rng()*.7)})" d="M-36 -9Q-15 -15 0 0Q12 -18 34 -22Q11 -11 0 6Q-14 -9 -36 -9" fill="#fff5d7"/>`);
 const tower=`<path d="M1271 646L1295 360H1337L1369 646Z" fill="#f9e3bc"/>
  <path d="M1320 361L1337 361L1369 646H1321Z" fill="#356070"/>
  <path d="M1306 363L1318 363L1310 635H1286Z" fill="#fff6d7"/>
  <path d="M1289 436H1345L1352 496H1284Z" fill="#d76446"/><path d="M1321 436H1345L1352 496H1321Z" fill="#873e40"/>
  ${stripes}
  <path d="M1305 643v-50a11 11 0 0 1 22 0v50M1307 537v-24h10v24M1307 405v-18h10v18" fill="#142f3c"/>
  <path d="M1274 351H1359L1335 372H1294Z" fill="#173747"/>
  <path d="M1291 348V293H1341V348Z" fill="#ffcd67" stroke="#143a4c" stroke-width="6"/>
  <path d="M1280 292L1316 268L1353 292Z" fill="#112d43"/>
  <path d="M1291 291L1316 269 1309 291Z" fill="#efb478"/>
  <path d="M1316 269V244M1304 293V342M1329 293V342M1275 350V328H1359V350M1282 328V349M1350 328V349" stroke="#173746" stroke-width="4" fill="none"/>
  <path d="M1268 347H1365V356H1268Z" fill="#082838"/>
  <path d="M1359 639V568H1455V641Z" fill="#ffd399"/><path d="M1348 572l51-44 77 37-7 8Z" fill="#9b423b"/>
  <path d="M1399 537L1456 568V644H1400Z" fill="#295262"/><path d="M1417 585h11v18h-11Zm18 0h11v18h-11Z" fill="#ffcd80"/>`;
 const cliffs=`<path d="M905 823L1046 763L1082 710L1160 670L1191 622L1285 610L1425 623L1510 648L1620 577L1713 600L1920 431V850L1670 819L1518 841L1392 808L1238 824L1160 810L1033 836Z" fill="#113c4c"/>
  <path d="M902 823L1045 762L1083 708L1155 670L1190 621L1288 608L1347 628L1265 625L1202 656L1184 693L1135 703L1090 761L1050 779L1001 813Z" fill="#b17855"/>
  <path d="M995 813L1044 785L1093 764L1142 711L1270 648L1228 689L1206 750L1163 766L1147 803ZM1266 773L1314 678L1417 698L1375 786L1364 752L1310 793Z" fill="#2b5a5d"/>
  ${etched}
  <path d="M1018 841L1185 801L1304 814L1339 789L1415 793L1467 730L1511 769L1555 680L1694 596L1756 578L1920 522V915L1700 846L1440 832L1272 851Z" fill="#082738"/>`;
 return `<svg aria-hidden="true" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
  <defs>
   <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#091d3d"/><stop offset=".49" stop-color="#1c607a"/><stop offset=".77" stop-color="#88bcb6"/><stop offset="1" stop-color="#ffc784"/></linearGradient>
   <linearGradient id="sea" x2=".15" y2="1"><stop stop-color="#438a96"/><stop offset=".42" stop-color="#125469"/><stop offset="1" stop-color="#051e35"/></linearGradient>
   <linearGradient id="beam"><stop stop-color="#ffffdd" stop-opacity="0"/><stop offset="1" stop-color="#fff3be" stop-opacity=".65"/></linearGradient>
   <radialGradient id="halo"><stop stop-color="#fffccc"/><stop offset=".28" stop-color="#ffe4a5" stop-opacity=".47"/><stop offset="1" stop-color="#ffd397" stop-opacity="0"/></radialGradient>
   <g id="tower">${tower}</g><g id="cliffs">${cliffs}</g>
  </defs>
  <rect width="1920" height="1080" fill="#f6f3e8"/>
  <g class="etch" stroke="#355668" fill="none" stroke-width="2">
   <circle cx="1185" cy="416" r="249" pathLength="1"/>
   <path d="M0 717H1920M1316 242V270L1353 292H1280L1316 270M1291 293V349H1341V294M1275 350H1359L1335 372L1369 646H1271L1295 370L1275 350M1348 572L1399 528L1476 565L1469 573H1359V641H1455V573" pathLength="1"/>
   <path d="M0 730${bank}L1920 719H0M905 823L1046 763L1082 710L1160 670L1191 622L1285 610L1425 623L1510 648L1620 577L1713 600L1920 431" pathLength="1"/>
  </g>
  <g class="under"><use href="#tower"/><use href="#cliffs"/></g>
  <g class="wash">
    <rect width="1920" height="731" fill="url(#sky)"/>
    ${sky}
    <circle cx="1185" cy="416" r="427" fill="url(#halo}"/>
    <circle cx="1185" cy="416" r="249" fill="#ffe6ac"/>
    <g stroke="#fff3c1" fill="none" opacity=".77"><circle cx="1185" cy="416" r="267"/><circle cx="1185" cy="416" r="275" stroke-dasharray="1 10" stroke-width="3"/></g>
    <path d="M0 658 Q120 569 232 582L341 641L490 605L575 636L704 612L765 643L946 547L962 550L1120 466L1273 610L1597 391L1920 606V730H0Z" fill="#82a6a6" opacity=".72"/>
    <path d="M0 685L166 623L250 627L431 678L785 595L872 637L924 631L1130 582L1205 611L1514 525L1783 487L1920 611V730H0Z" fill="#467f8c"/>
    <path d="M0 730${bank}L1920 740H0Z" fill="#265a6d"/>
    <rect y="723" width="1920" height="358" fill="url(#sea)"/>
    <g class="ripple" fill="none" stroke-linecap="round">${water}</g>
    <path d="M0 923L111 901 165 909 248 945 334 959 477 1033 625 1054 752 1080H0Z" fill="#092237"/>
    <path d="M1240 1080L1495 1011 1562 973 1679 973 1824 885 1920 875V1080Z" fill="#0a2331"/>
    ${trees}
    <use href="#tower"/><use href="#cliffs"/>
    <g class="gulls">${birds}</g>
    <g class="ray"><path d="M1318 314L180 92V483Z" fill="url(#beam)"/></g>
    <circle cx="1316" cy="316" r="65" fill="url(#halo)"/><circle cx="1316" cy="316" r="8" fill="#ffffed"/>
    <path d="M0 724H990" stroke="#ffe6ae" opacity=".59" stroke-width="3"/>
  </g>
 </svg>`
}
function startDemo(){
 const host=document.createElement('main');
 host.id='demo';host.innerHTML=buildHarbour()+'<div class="title"><i></i> LIGHTHOUSE &nbsp; / &nbsp; 01<h1>潮绘</h1><div>TIDELIGHT</div></div>';
 document.body.append(host);
 const begin=performance.now();
 gauge(host,'left','#ffe5a4',now=>[(now-begin)/1000,8.25],2.3);
 if(typeof send==='function'){
   ready();
   setTimeout(()=>{host.classList.add('end');setTimeout(()=>{done=true;send('done original-demo')},280)},8250);
 }
}
