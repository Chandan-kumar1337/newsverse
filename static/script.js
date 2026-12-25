const $=s=>document.querySelector(s), C=["World","Sports","Business","Sci/Tech"];
const W={home:["The world is full of stories.","Discover the category behind every headline with intelligent deep learning."],
World:["The world in focus.","Global affairs: governments, conflicts, diplomacy and events across borders.","◍"],
Sports:["Where championship stories begin.","Matches, athletes, tournaments and results.","◎"],
Business:["Follow the flow of the market.","Companies, markets, trade and the economy.","▥"],
"Sci/Tech":["The next frontier of innovation.","Science, software, space and technology.","✦"]};
const S=[["World","Leaders meet for ceasefire talks","Foreign ministers gathered on Monday to negotiate a ceasefire as the United Nations urged both governments to allow aid into the border region."],
["Sports","Underdogs take the title in final over","The visiting side won the championship after a dramatic final over, with their captain scoring an unbeaten half century before a packed stadium."],
["Business","Central bank holds interest rates","The central bank kept interest rates unchanged as inflation eased, and shares of major lenders rose in afternoon trading."],
["Sci/Tech","Researchers unveil faster chip","Scientists have designed a processor that runs artificial intelligence software while using far less power, the research team said."]];
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`), pct=v=>(v*100).toFixed(2)+"%";
let H=[];try{H=JSON.parse(localStorage.nv||"[]")}catch{}
const picked=new Set(), save=()=>{try{localStorage.nv=JSON.stringify(H)}catch{toast("History could not be saved")}draw()};
function toast(m){$("#toast").textContent=m;$("#toast").className="on";setTimeout(()=>$("#toast").className="",2500)}
function world(k){document.documentElement.dataset.world=k;$("#hero").textContent=W[k][0];$("#sub").textContent=W[k][1];$("#reset").hidden=k=="home";seed()}
function move(k){const w=$("#wipe");w.className="";void w.offsetWidth;w.className="go";setTimeout(()=>world(k),400)}
const bars=p=>C.map(c=>`<div class="bar ${p[c]==Math.max(...Object.values(p))?"top":""}"><span>${c}</span><i style="width:${p[c]*100}%"></i><span>${pct(p[c])}</span></div>`).join("");
const card=r=>`<p class="big">${W[r.predicted_category][2]} ${r.predicted_category}</p><p>${W[r.predicted_category][1]}</p>`;
function show(r){location.hash="home";move(r.predicted_category);
$("#result").innerHTML=`<div>${card(r)}<p>Confidence ${pct(r.confidence)}<meter min="0" max="1" value="${r.confidence}"></meter></p>${bars(r.all_probabilities)}<p>${esc(r.news)}</p><p class="note">${new Date(r.time).toLocaleString()}. BiGRU, AG News. Confidence is the predicted class probability, not proof the news is true. It always picks one of four classes.</p></div>`;
setTimeout(()=>$("#result").scrollIntoView({behavior:"smooth"}),500)}
let busy=false;
async function analyze(){const news=$("#news").value.trim();if(busy)return;if(!news)return toast("Enter some news text first");
busy=true;$("#go").textContent="Analyzing…";
try{const res=await fetch("/predict",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({news})});
const d=await res.json();if(!res.ok)throw Error(typeof d.detail=="string"?d.detail:"Invalid input");
const r={...d,id:Date.now(),time:Date.now()};H.push(r);save();show(r)}catch(e){toast("Prediction failed: "+e.message)}
busy=false;$("#go").textContent="Analyze news"}
function draw(){
const q=$("#q").value.toLowerCase(),f=$("#filter").value;
const L=H.filter(r=>(!f||r.predicted_category==f)&&r.news.toLowerCase().includes(q)).sort((a,b)=>$("#sort").value=="new"?b.time-a.time:a.time-b.time);
$("#total").textContent=`Total predictions: ${H.length}`;
$("#list").innerHTML=L.map(r=>`<div class="entry"><input type="checkbox" data-pick="${r.id}" aria-label="Compare" ${picked.has(r.id)?"checked":""}><b>${r.predicted_category}</b><span>${esc(r.news.slice(0,110))}<br><small>${pct(r.confidence)}, ${new Date(r.time).toLocaleString()}</small></span><button data-open="${r.id}">Reopen</button><button data-del="${r.id}">Delete</button></div>`).join("")||"<p>No entries here. Analyze an article from Home.</p>";
$("#cmp").innerHTML=H.filter(r=>picked.has(r.id)).map(r=>`<article>${card(r)}<p>${pct(r.confidence)}</p>${bars(r.all_probabilities)}<p>${esc(r.news)}</p></article>`).join("");
if(!H.length){$("#stats").innerHTML="<article><h3>No data yet</h3><p>Your statistics appear after your first prediction.</p></article>";return}
const n=C.map(c=>H.filter(r=>r.predicted_category==c).length),days={};
[...H].sort((a,b)=>a.time-b.time).forEach(r=>{const d=new Date(r.time).toLocaleDateString();days[d]=(days[d]||0)+1});
const chart=(k,v)=>k.map((x,i)=>`<div class="bar top"><span>${x}</span><i style="width:${v[i]/Math.max(...v)*100}%"></i><span>${v[i]}</span></div>`).join("");
const most=C.filter((c,i)=>n[i]==Math.max(...n)).join(", ");
$("#stats").innerHTML=`<article><p>Total: <b>${H.length}</b><br>Most predicted: <b>${most}</b><br>Average confidence: <b>${pct(H.reduce((s,r)=>s+r.confidence,0)/H.length)}</b></p><h3>Categories</h3>${chart(C,n)}<h3>Predictions per day</h3>${chart(Object.keys(days),Object.values(days))}</article>`}
const route=()=>{const id=location.hash.slice(1)||"home",s=$("main #"+CSS.escape(id))?id:"home";document.querySelectorAll("section").forEach(e=>e.classList.toggle("on",e.id==s));document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("on",a.hash=="#"+s))};
const use=i=>{$("#news").value=S[i][1]+". "+S[i][2];count();location.hash="home";$("#news").focus()};
const count=()=>$("#count").textContent=$("#news").value.length+" / 20000";
$("#library").innerHTML=S.map((s,i)=>`<article data-world="${s[0]}"><small>${s[0]}</small><h3>${s[1]}</h3><p>${s[2]}</p><button data-use="${i}">Use this article</button></article>`).join("");
$("#quick").innerHTML=S.map((s,i)=>`<button data-use="${i}">${s[0]} sample</button>`).join("");
$("#worlds").innerHTML=S.map(s=>`<article data-world="${s[0]}"><h2>${s[0]}</h2><p>${W[s[0]][1]}</p><p><i>${s[1]}</i></p><button data-explore="${s[0]}">Explore</button></article>`).join("");
$("#tick").innerHTML=S.concat(S,S,S).map(s=>`<b>${s[0]}</b> ${s[1]} &emsp; `).join("");
C.forEach(c=>$("#filter").add(new Option(c)));
$("#arch").innerHTML=["News text","Keras Tokenizer","Integer sequences","Padding (50 tokens)","Embedding (350 dimensions)","Bidirectional GRU (128 units)","Dropout (0.5)","Bidirectional GRU (64 units)","Dropout (0.5)","Dense (4 classes)","Softmax","Predicted category"].map((t,i)=>`<li style="animation-delay:${i/8}s">${t}</li>`).join("");
document.addEventListener("click",e=>{const d=e.target.dataset;
if(d.use)use(+d.use);
if(d.explore){$("#result").innerHTML=`<div><p>Exploring ${d.explore}. This is not a prediction.</p></div>`;location.hash="home";move(d.explore);scrollTo(0,0)}
if(d.open){$("#search").close();show(H.find(r=>r.id==d.open))}
if(d.del){H=H.filter(r=>r.id!=d.del);picked.delete(+d.del);save()}
if(d.use)$("#search").close()});
$("#list").onchange=e=>{const id=+e.target.dataset.pick;e.target.checked?picked.add(id):picked.delete(id);draw()};
$("#news").oninput=count;$("#go").onclick=analyze;
$("#clear").onclick=()=>{$("#news").value="";count()};
$("#paste").onclick=async()=>{try{$("#news").value=(await navigator.clipboard.readText()).slice(0,20000);count()}catch{toast("Clipboard blocked. Press Ctrl+V in the box")}};
$("#reset").onclick=()=>{$("#result").innerHTML="";move("home")};
$("#q").oninput=$("#filter").onchange=$("#sort").onchange=draw;
$("#wipeAll").onclick=()=>{if(confirm("Delete all history?")){H=[];picked.clear();save()}};
function find(){const q=$("#sq").value.toLowerCase();$("#hits").innerHTML=S.map((s,i)=>[s,i]).filter(([s])=>s.join(" ").toLowerCase().includes(q)).map(([s,i])=>`<p><button data-use="${i}">Sample: ${s[1]}</button></p>`).join("")+H.filter(r=>r.news.toLowerCase().includes(q)).slice(-6).map(r=>`<p><button data-open="${r.id}">${esc(r.news.slice(0,60))}</button></p>`).join("")}
const openSearch=()=>{if(!$("#search").open){find();$("#search").showModal()}};
$("#sq").oninput=find;$("#searchBtn").onclick=openSearch;
addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey){if(e.key=="Enter")analyze();if(e.key.toLowerCase()=="k"){e.preventDefault();openSearch()}}});
$("#full").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
// Backgrounds: all drawn in code, decorative only
const cv=$("#bg"),x=cv.getContext("2d");let w,h,t=0,P=[],mx=0,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const R=Math.random,css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let A,B;
function seed(){w=cv.width=innerWidth;h=cv.height=innerHeight;A=css("--a");B=css("--b");P=Array.from({length:w<700?45:100},()=>({x:R()*w,y:R()*h,z:.3+R(),p:R()*6.28}));paint()}
const line=(a,b,c,d)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()},dot=(a,b,r)=>{x.beginPath();x.arc(a,b,r,0,7);x.fill()};
const scene={
home(){P.slice(0,16).forEach((p,i)=>{x.save();x.translate(p.x+mx*p.z*20,(p.y+h-t*p.z*.3%h)%h);x.rotate((p.p-3)/18);x.globalAlpha=.13;x.fillStyle="#f1ead9";x.fillRect(0,0,190,120);x.fillStyle="#000";x.globalAlpha=.6;x.font="bold 15px Georgia";x.fillText(["MORNING EDITION","WORLD DESK","LATE CITY","THE DISPATCH"][i%4],10,22);for(let j=0;j<8;j++)x.fillRect(10+(j%2)*90,40+(j>>1)*18,75,4);x.restore()})},
World(){const r=Math.min(w,h)*.42,cx=w*.72+mx*20,cy=h*.55,a=t/600;x.strokeStyle=B;x.globalAlpha=.4;for(let i=0;i<9;i++){x.beginPath();x.ellipse(cx,cy,Math.abs(Math.cos(a+i*Math.PI/9))*r,r,0,0,7);x.stroke()}for(let i=-3;i<4;i++){const y=Math.sin(i*.4)*r,q=Math.cos(i*.4)*r;line(cx-q,cy+y,cx+q,cy+y)}x.strokeStyle=x.fillStyle=A;for(let i=0;i<7;i++){const p=P[i],px=cx+Math.cos(p.p+a)*r*.8,py=cy+(p.z-.8)*r;dot(px,py,3);x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(cx,cy-r,cx-r*.5,cy);x.stroke()}},
Sports(){[.08,.92].forEach((s,i)=>{const sx=w*s,end=w/2+Math.sin(t/120+i*3)*w*.3,g=x.createLinearGradient(sx,0,end,h);g.addColorStop(0,"#ffffff66");g.addColorStop(1,"#ffffff00");x.fillStyle=g;x.beginPath();x.moveTo(sx,0);x.lineTo(end-140,h);x.lineTo(end+140,h);x.fill();x.fillStyle="#fff";for(let j=0;j<8;j++)dot(sx+(j%4)*14-21,10+(j>>2)*14,5)});P.concat(P,P).forEach((p,i)=>{x.fillStyle=i%5?"#ffffff":A;x.globalAlpha=.15+.2*Math.abs(Math.sin(t/30+i));dot((i*37)%w,h-((i*13)%(h*.2))+Math.sin(t/20+i)*2,3)});x.strokeStyle="#fff";x.globalAlpha=.2;x.beginPath();x.ellipse(w/2,h,w*.4,h*.18,0,0,7);x.stroke()},
Business(){x.globalAlpha=.1;x.strokeStyle=A;for(let i=0;i<w;i+=70)line(i,0,i,h);for(let i=0;i<h;i+=70)line(0,i,w,i);x.globalAlpha=.3;for(let i=0;i<w/22;i++){const k=i+t/40,y=h*.7+Math.sin(k/3)*60+Math.sin(k*1.7)*30-i*2;x.fillStyle=x.strokeStyle=Math.sin(k*2.3)>0?B:A;const px=i*22-(t/40%1)*22;line(px,y-30,px,y+40);x.fillRect(px-5,y-10,10,25)}},
"Sci/Tech"(){P.forEach((p,i)=>{p.x=(p.x+Math.cos(p.p)*p.z*.3+w)%w;p.y=(p.y+Math.sin(p.p)*p.z*.3+h)%h;x.fillStyle=A;dot(p.x,p.y,p.z*2);x.strokeStyle=B;for(const q of P.slice(i+1)){const d=Math.hypot(p.x-q.x,p.y-q.y);if(d<130){x.globalAlpha=1-d/130;line(p.x,p.y,q.x,q.y)}}x.globalAlpha=1})}};
function paint(){x.clearRect(0,0,w,h);x.save();scene[document.documentElement.dataset.world]();x.restore()}
function loop(){if(!still){t++;paint()}requestAnimationFrame(loop)}
function motion(){document.body.classList.toggle("still",still);$("#anim").textContent=still?"Motion off":"Motion on"}
$("#anim").onclick=()=>{still=!still;motion()};
addEventListener("resize",seed);addEventListener("pointermove",e=>mx=e.clientX/innerWidth-.5);addEventListener("hashchange",route);
world("home");motion();route();draw();count();loop();
