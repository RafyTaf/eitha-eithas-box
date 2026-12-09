(function(){
var d=document.documentElement,w=window,n=Date.now(),K='eitha:g',q;
try{q=new URLSearchParams(location.search)}catch(e){q={get:function(){return null},has:function(){return false}}}
function rd(){var v=null,m;try{v=localStorage.getItem(K)}catch(e){}if(v==null)try{v=sessionStorage.getItem(K)}catch(e){}if(v==null)try{m=document.cookie.match(/(?:^|; )eg=([^;]*)/);v=m&&decodeURIComponent(m[1])}catch(e){}try{var o=JSON.parse(v);if(o&&typeof o==='object')return o}catch(e){}return {}}
var g=rd();
function wr(){var v=JSON.stringify(g);try{localStorage.setItem(K,v)}catch(e){}try{sessionStorage.setItem(K,v)}catch(e){}try{document.cookie='eg='+encodeURIComponent(v)+';path=/;max-age=1800;SameSite=Lax'}catch(e){}}
var unclean=g.run===1&&n-(g.rt||0)<1800000;
g.c=(unclean||q.get('sim')==='crash')?(g.c||0)+1:(g.c||0);
if(unclean){g.cs=g.s||'start';g.cn=(g.cn||0)+1}
var ua=navigator.userAgent||'',ios=/iP(hone|ad|od)/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),
small=false,tv=/SMART-?TV|Tizen|Web0S|webOS|NetCast|VIDAA|HbbTV|BRAVIA|Roku|CrKey|AFTM|AFTB/i.test(ua),lowmem=(navigator.deviceMemory||8)<=2;
try{small=Math.min(screen.width,screen.height)<900&&matchMedia('(pointer:coarse)').matches}catch(e){}
var lvl=0;
if(unclean||q.get('sim')==='crash'){lvl=g.c>=(ios?2:3)?3:2;if(lvl>(g.l||0)){g.l=lvl;g.lt=n+1200000}}
if(g.l&&n<(g.lt||0))lvl=Math.max(lvl,g.l);else if(!unclean){g.l=0}
var s=q.get('safe'),full=q.has('full')||s==='0';
if(full){lvl=0;g.l=0;g.c=0}
else if(s==='2'||q.has('min')||q.get('lite')==='2')lvl=3;
else if(s!=null&&s!=='0')lvl=Math.max(lvl,2);
var autoLite=!full&&(ios||small||tv||lowmem||q.get('lite')==='1');
if(lvl>=3)d.classList.add('min');if(lvl>=2)d.classList.add('safe');if(lvl>=2||autoLite)d.classList.add('lite');
g.run=1;g.rt=n;g.s='head';wr();
var mark=function(){g.run=0;g.rt=n;wr()},back=function(){g.run=1;g.rt=Date.now();wr()};
w.addEventListener('pagehide',mark);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')mark();else back()});
setTimeout(function(){g.c=0;wr()},300000);
w.__guard={level:lvl,crashes:g.c,lastCrashStage:unclean?g.cs:'',total:g.cn||0,
stage:function(x){g.s=x;try{wr()}catch(e){}},
reset:function(){g.l=0;g.c=0;g.run=0;wr()}};
})();