
const puppeteer = require('puppeteer-core');
const U = process.env.URL||'http://localhost:3101'; const sl=(m)=>new Promise(r=>setTimeout(r,m));
(async()=>{
 const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const tv = await b.newPage(); await tv.setViewport({width:1920,height:1080});
 await tv.goto(U+'/host?nofs',{waitUntil:'networkidle2'}); await sl(500); await tv.click('#splash');
 let code; for(let i=0;i<50&&!(code&&/^[A-Z]{4}$/.test(code));i++){await sl(200);code=await tv.$eval('#roomtag .code',e=>e.textContent);}
 for (const n of ['Carly','Emily','Sophie']) { const c=await b.createBrowserContext(); const p=await c.newPage(); await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.goto(U+'/?room='+code,{waitUntil:'networkidle2'}); await p.waitForSelector('#jname'); await p.type('#jname',n); await p.click('#jbtn'); await sl(300); }
 for (let i=0;i<100;i++){ await sl(300); if(await tv.$eval('#bubble',e=>e.classList.contains('on') && e.querySelectorAll('.w.s').length>6)){ break; } }
 await tv.screenshot({path:'/workspace/eitha-shots/lobby_check.png'}); await b.close();
})();