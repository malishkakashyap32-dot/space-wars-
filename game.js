(() => {
"use strict";
const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
const $=id=>document.getElementById(id);
const ui={menu:$("menu"),tutorial:$("tutorial"),pause:$("pause"),result:$("result"),hud:$("hud"),touch:$("touch-controls"),level:$("level"),score:$("score"),health:$("health-fill"),boss:$("boss-label"),toast:$("toast")};
let W=innerWidth,H=innerHeight,dpr=1,last=0,raf=0,scene="menu",level=1,score=0,health=100,frame=0,spawnTimer=0,boss=null,bossSpawned=false,adLock=false;
let player,shots=[],enemyShots=[],enemies=[],asteroids=[],particles=[],stars=[],keys={},pointer=null,soundOn=true,audioCtx=null;
const SDK=(()=>{try{return window.CrazyGames?.SDK||null}catch(e){return null}})();
function sdkCall(path,...args){try{let obj=SDK;for(let i=0;i<path.length-1;i++)obj=obj?.[path[i]];const fn=obj?.[path.at(-1)];if(typeof fn==="function")fn.apply(obj,args)}catch(e){console.debug("CrazyGames SDK:",e)}}
function sdkStart(){sdkCall(["game","gameplayStart"])}
function sdkStop(){sdkCall(["game","gameplayStop"])}
function sdkHappy(){sdkCall(["game","happytime"])}
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=Math.floor(W*dpr);canvas.height=Math.floor(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener("resize",resize);resize();
function audio(freq=440,duration=.06,type="sine",vol=.025){if(!soundOn)return;try{audioCtx ||= new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration)}catch(e){}}
function showToast(t){ui.toast.textContent=t;ui.toast.classList.remove("hidden");clearTimeout(showToast.t);showToast.t=setTimeout(()=>ui.toast.classList.add("hidden"),1500)}
function hideAll(){Object.values(ui).forEach(x=>x.classList?.add("hidden"))}
function showMenu(){scene="menu";sdkStop();hideAll();ui.menu.classList.remove("hidden")}
function startGame(){level=1;score=0;beginLevel()}
function beginLevel(){scene="playing";health=Math.min(100,health+18);player={x:W/2,y:H*.78,r:17,cool:0,invuln:100};shots=[];enemyShots=[];enemies=[];asteroids=[];particles=[];boss=null;bossSpawned=false;spawnTimer=0;frame=0;hideAll();ui.hud.classList.remove("hidden");if(isTouch())ui.touch.classList.remove("hidden");sdkStart();updateHud();showToast("SECTOR "+level+" — LAUNCH")}
function updateHud(){ui.level.textContent=level;ui.score.textContent=score;ui.health.style.width=Math.max(0,health)+"%";ui.boss.textContent=boss?Math.ceil(boss.hp):"—"}
function isTouch(){return matchMedia("(pointer:coarse)").matches||innerWidth<760}
function pause(){if(scene!=="playing")return;scene="paused";sdkStop();ui.pause.classList.remove("hidden");ui.touch.classList.add("hidden")}
function resume(){if(scene!=="paused")return;scene="playing";ui.pause.classList.add("hidden");if(isTouch())ui.touch.classList.remove("hidden");sdkStart();last=performance.now()}
function endLevel(){scene="result";sdkStop();ui.touch.classList.add("hidden");ui.result.classList.remove("hidden");$("result-eyebrow").textContent="SECTOR "+level+" REPORT";$("result-title").textContent=level>=5?"GALAXY SECURED":"SECTOR CLEARED";$("result-text").textContent=level>=5?"All five guardians have been overcome. The frontier is safe — for now.":"Guardian defeated. Your flight path is clear for the next sector."; $("final-score").textContent=score;$("next-btn").textContent=level>=5?"PLAY AGAIN":"NEXT SECTOR ▶";sdkHappy();updateHud()}
function gameOver(){if(scene!=="playing")return;scene="result";sdkStop();ui.touch.classList.add("hidden");ui.result.classList.remove("hidden");$("result-eyebrow").textContent="SIGNAL LOST";$("result-title").textContent="MISSION FAILED";$("result-text").textContent="Your starfighter needs repairs. Regroup and try this sector again."; $("final-score").textContent=score;$("next-btn").textContent="RETRY SECTOR";$("retry-btn").classList.add("hidden");updateHud()}
function requestMidgameAd(done){const ad=SDK?.ad;if(!ad||typeof ad.requestAd!=="function"){done();return}let finished=false;const finish=()=>{if(finished)return;finished=true;adLock=false;done()};adLock=true;try{ad.requestAd("midgame",{adStarted:()=>{sdkStop();if(audioCtx)audioCtx.suspend()},adFinished:()=>{if(audioCtx)audioCtx.resume();finish()},adError:()=>{if(audioCtx)audioCtx.resume();finish()}});setTimeout(finish,12000)}catch(e){finish()}}
function nextLevel(){if(level>=5){level=1;score=0;health=100}else level++;ui.result.classList.add("hidden");requestMidgameAd(beginLevel)}
function retry(){ui.result.classList.add("hidden");requestMidgameAd(beginLevel)}
function rand(a,b){return a+Math.random()*(b-a)}
function starfield(){stars=Array.from({length:130},()=>({x:Math.random()*W,y:Math.random()*H,z:rand(.3,1.8),a:rand(.25,.9)}))}
starfield();addEventListener("resize",starfield);
function burst(x,y,color,n=12){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=rand(1,4);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(18,38),max:38,color,r:rand(1,3)})}}
function shoot(){if(!player||player.cool>0)return;shots.push({x:player.x-7,y:player.y-15,vy:-10,r:4},{x:player.x+7,y:player.y-15,vy:-10,r:4});player.cool=12;audio(660,.045,"square",.012)}
function spawnEnemy(){const type=Math.random()<.25?"zig": "basic";enemies.push({x:rand(30,W-30),y:-35,r:type==="zig"?19:15,hp:type==="zig"?3:2,type,v:rand(1.4,2.5)+level*.18,t:0,fire:rand(70,150)})}
function spawnAsteroid(){asteroids.push({x:rand(20,W-20),y:-30,r:rand(11,25),v:rand(1.4,3)+level*.15,rot:rand(0,6),spin:rand(-.04,.04)})}
function spawnBoss(){bossSpawned=true;boss={x:W/2,y:105,r:48,hp:30+level*18,max:30+level*18,t:0,dir:1,fire:55};showToast("GUARDIAN DETECTED");audio(130,.4,"sawtooth",.04)}
function hitPlayer(){if(player.invuln>0)return;health-=12;player.invuln=55;burst(player.x,player.y,"#ff6b9d",18);audio(100,.18,"sawtooth",.05);if(health<=0)gameOver();updateHud()}
function update(){
 frame++;stars.forEach(s=>{s.y+=s.z*1.3;if(s.y>H){s.y=0;s.x=Math.random()*W}});
 if(!player)return;
 const speed=5.2;let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
 if(pointer){const tx=pointer.x,ty=pointer.y;player.x+=(tx-player.x)*.18;player.y+=(ty-player.y)*.18}else{player.x+=dx*speed;player.y+=dy*speed}
 player.x=Math.max(20,Math.min(W-20,player.x));player.y=Math.max(55,Math.min(H-35,player.y));
 if(keys[" "]||keys.Space||fireTouch)shoot();if(player.cool>0)player.cool--;if(player.invuln>0)player.invuln--;
 if(!boss){spawnTimer--;if(spawnTimer<=0){spawnEnemy();if(Math.random()<.72)spawnAsteroid();spawnTimer=Math.max(24,68-level*6)}if(frame>900+level*100&&!bossSpawned)spawnBoss()}
 shots.forEach(s=>s.y+=s.vy);shots=shots.filter(s=>s.y>-20);
 enemyShots.forEach(s=>{s.x+=s.vx;s.y+=s.vy;if(Math.hypot(s.x-player.x,s.y-player.y)<s.r+player.r*.65)hitPlayer()});enemyShots=enemyShots.filter(s=>s.y<H+30&&s.x>-30&&s.x<W+30);
 enemies.forEach(e=>{e.t++;e.y+=e.v;e.x+=Math.sin(e.t*.045)* (e.type==="zig"?2.1:.55);e.fire--;if(e.fire<=0){const a=Math.atan2(player.y-e.y,player.x-e.x);enemyShots.push({x:e.x,y:e.y,vx:Math.cos(a)*2.2,vy:Math.sin(a)*2.2,r:5});e.fire=rand(100,170)-level*5}if(Math.hypot(e.x-player.x,e.y-player.y)<e.r+player.r*.65)hitPlayer()});
 asteroids.forEach(a=>{a.y+=a.v;a.rot+=a.spin;if(Math.hypot(a.x-player.x,a.y-player.y)<a.r+player.r*.55)hitPlayer()});
 for(const s of shots){for(const e of enemies){if(e.hp>0&&Math.hypot(s.x-e.x,s.y-e.y)<e.r+s.r){e.hp--;s.y=-100;burst(e.x,e.y,"#ff74c8",5);if(e.hp<=0){score+=100;burst(e.x,e.y,"#ff74c8",15);audio(210,.08,"triangle");}break}}
 if(boss&&Math.hypot(s.x-boss.x,s.y-boss.y)<boss.r+s.r){boss.hp--;s.y=-100;burst(s.x,s.y,"#55f6ff",3);if(boss.hp<=0){score+=1000;burst(boss.x,boss.y,"#55f6ff",60);boss=null;updateHud();endLevel();return}}}
 enemies=enemies.filter(e=>e.hp>0&&e.y<H+50);asteroids=asteroids.filter(a=>a.y<H+40);
 if(boss){boss.t++;boss.x+=boss.dir*(1.5+level*.16);if(boss.x>W-boss.r||boss.x<boss.r)boss.dir*=-1;boss.y=95+Math.sin(boss.t*.025)*25;boss.fire--;if(boss.fire<=0){for(let i=-1;i<=1;i++)enemyShots.push({x:boss.x,y:boss.y+boss.r*.6,vx:i*1.5,vy:3.1+level*.2,r:7});boss.fire=Math.max(26,65-level*5)}}
 particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vx*=.98;p.vy*=.98;p.life--});particles=particles.filter(p=>p.life>0);
 if(frame%8===0)updateHud();
}
function drawShip(x,y,scale=1,color="#55f6ff"){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.shadowBlur=22;ctx.shadowColor=color;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-23);ctx.lineTo(17,15);ctx.lineTo(5,10);ctx.lineTo(0,17);ctx.lineTo(-5,10);ctx.lineTo(-17,15);ctx.closePath();ctx.fill();ctx.fillStyle="#e9ffff";ctx.beginPath();ctx.ellipse(0,-4,4,9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#ff66c4";ctx.fillRect(-4,17,8,rand(7,14));ctx.restore()
}
function draw(){
 ctx.clearRect(0,0,W,H);const g=ctx.createRadialGradient(W*.5,H*.48,10,W*.5,H*.48,Math.max(W,H)*.75);g.addColorStop(0,"#111d40");g.addColorStop(1,"#040713");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 stars.forEach(s=>{ctx.globalAlpha=s.a;ctx.fillStyle="#b8e9ff";ctx.fillRect(s.x,s.y,s.z,s.z*2)});ctx.globalAlpha=1;
 // distant nebula streaks
 ctx.strokeStyle="rgba(82,125,220,.08)";for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(i*W/6,0);ctx.lineTo(i*W/6+90,H);ctx.stroke()}
 asteroids.forEach(a=>{ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.rot);ctx.fillStyle="#68728b";ctx.strokeStyle="#b2bfd6";ctx.lineWidth=1.5;ctx.beginPath();for(let i=0;i<9;i++){const ang=i*Math.PI*2/9,r=a.r*(.78+Math.sin(i*12.3)*.2);ctx.lineTo(Math.cos(ang)*r,Math.sin(ang)*r)}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()});
 enemies.forEach(e=>{ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle=e.type==="zig"?"#ff5cbd":"#ff865e";ctx.shadowBlur=18;ctx.shadowColor=ctx.fillStyle;ctx.beginPath();ctx.moveTo(0,20);ctx.lineTo(-18,-10);ctx.lineTo(0,-3);ctx.lineTo(18,-10);ctx.closePath();ctx.fill();ctx.restore()});
 shots.forEach(s=>{ctx.fillStyle="#75ffff";ctx.shadowBlur=14;ctx.shadowColor="#55f6ff";ctx.fillRect(s.x-2,s.y-9,4,15)});ctx.shadowBlur=0;
 enemyShots.forEach(s=>{ctx.fillStyle="#ff75b8";ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill()});
 if(boss){ctx.save();ctx.translate(boss.x,boss.y);ctx.shadowBlur=28;ctx.shadowColor="#ff4cba";ctx.fillStyle="#a83b91";ctx.strokeStyle="#ff9be0";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-boss.r);ctx.lineTo(boss.r,0);ctx.lineTo(boss.r*.65,boss.r*.7);ctx.lineTo(0,boss.r*.48);ctx.lineTo(-boss.r*.65,boss.r*.7);ctx.lineTo(-boss.r,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();ctx.restore();ctx.fillStyle="#252b46";ctx.fillRect(W*.25,30,W*.5,7);ctx.fillStyle="#ff4cba";ctx.fillRect(W*.25,30,W*.5*Math.max(0,boss.hp/boss.max),7)}
 particles.forEach(p=>{ctx.globalAlpha=p.life/p.max;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()});ctx.globalAlpha=1;
 if(player&&scene==="playing"&&player.invuln%8<4)drawShip(player.x,player.y);
}
function loop(t){const dt=Math.min(34,t-last||16);last=t;if(scene==="playing"&&!adLock)update();draw();raf=requestAnimationFrame(loop)}
raf=requestAnimationFrame(loop);
let fireTouch=false;
addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();keys[e.key]=true;if(e.key.toLowerCase()==="p")scene==="playing"?pause():resume()});
addEventListener("keyup",e=>keys[e.key]=false);
canvas.addEventListener("pointerdown",e=>{if(isTouch()&&scene==="playing"){pointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener("pointermove",e=>{if(pointer&&scene==="playing")pointer={x:e.clientX,y:e.clientY}});
canvas.addEventListener("pointerup",()=>pointer=null);canvas.addEventListener("pointercancel",()=>pointer=null);
$("fire-btn").addEventListener("pointerdown",e=>{e.preventDefault();fireTouch=true});["pointerup","pointercancel","pointerleave"].forEach(ev=>$("fire-btn").addEventListener(ev,()=>fireTouch=false));
$("play-btn").onclick=()=>{audio(520);startGame()};$("how-btn").onclick=()=>{ui.menu.classList.add("hidden");ui.tutorial.classList.remove("hidden")};$("tutorial-back").onclick=()=>{ui.tutorial.classList.add("hidden");ui.menu.classList.remove("hidden")};
$("pause-btn").onclick=pause;$("resume-btn").onclick=resume;$("restart-btn").onclick=()=>{ui.pause.classList.add("hidden");health=100;startGame()};$("menu-btn").onclick=showMenu;
$("next-btn").onclick=()=>{if(scene!=="result")return;if($("result-title").textContent==="MISSION FAILED"){retry()}else nextLevel()};
$("retry-btn").onclick=retry;
$("sound-btn").onclick=()=>{soundOn=!soundOn;$("sound-btn").textContent="SOUND: "+(soundOn?"ON":"OFF")};
window.addEventListener("wheel",e=>e.preventDefault(),{passive:false});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&scene==="playing")pause()});
// SDK v3 API: use the current CrazyGames SDK object when available. Local play remains fully functional without it.
try{sdkCall(["game","loadingStart"]);sdkCall(["game","loadingStop"])}catch(e){}
})();
