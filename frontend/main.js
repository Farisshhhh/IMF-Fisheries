import { products } from "./products.js";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia("(prefers-reduced-motion:reduce)").matches;
const IMG={crab:"./assets/seafood/market-crabs.webp",mud:"./assets/seafood/mud-crab.webp",crab2:"./assets/seafood/blue-swimming-crab.webp",prawn:"./assets/seafood/tiger-prawns.webp",fish:"./assets/seafood/indian-mackerel.webp"};
const ALT={crab:"Fresh crabs displayed on ice at a seafood market",mud:"Live mud crab held at a coastal market",crab2:"Fresh blue swimming crabs at a seafood market",prawn:"Fresh prawns in a woven basket at a Chennai fishing market",fish:"Fresh mackerel displayed at a seafood market"};
const POS={crab:"50% 50%",crab2:"50% 45%",prawn:"35% 50%",fish:"60% 50%"};
const art=(k,eager=false)=>`<img class="art" src="${IMG[k]}" alt="${ALT[k]}" style="object-position:${POS[k]}" loading="${eager?"eager":"lazy"}" decoding="async"${eager?' fetchpriority="high"':""}>`;
$$("[data-art]").forEach(e=>e.innerHTML=art(e.dataset.art,e.closest("#home")!==null));
/* nav */
const nav=$("#nav"),bur=$(".burger");
addEventListener("scroll",()=>nav.classList.toggle("solid",scrollY>40),{passive:true});
bur.onclick=()=>{const o=nav.classList.toggle("open");bur.setAttribute("aria-expanded",String(o));bur.setAttribute("aria-label",o?"Close menu":"Open menu")};
const closeMenu=()=>{nav.classList.remove("open");bur.setAttribute("aria-expanded","false");bur.setAttribute("aria-label","Open menu")};
$$(".links a").forEach(a=>a.onclick=closeMenu);
addEventListener("keydown",event=>{if(event.key==="Escape"&&nav.classList.contains("open")){closeMenu();bur.focus()}});
/* reveal */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
$$(".rev").forEach(e=>io.observe(e));
/* scroll-driven product showcase */
const featuredProducts=products.filter(item=>["mud-crab","blue-swimming-crab"].includes(item.slug)).map(item=>item.slug==="mud-crab"?{...item,image:"mud"}:item);
const items=[...featuredProducts,{
  slug:"export-quote",
  name:"Request a Supply Quote",
  image:"crab",
  description:"Share your product, quantity, preferred packaging and destination to start a seafood supply enquiry.",
  quote:true,
}];
const fan=$("#fan"),track=$("#showcase-scroll"),sticky=$(".showcase-sticky");
let cur=0,pointerStart=null;
track.style.height=`${items.length*100}svh`;
fan.innerHTML=items.map((item,i)=>`<article class="fc${item.quote?" fc-quote":""}" data-i="${i}" role="group" aria-roledescription="slide" aria-label="${i+1} of ${items.length}: ${item.name}"><div class="ph">${art(item.image)}</div><h3>${item.name}</h3><span>${item.quote?"Share your buying requirements and destination.":"Availability and specifications confirmed per enquiry."}</span><a class="btn" href="#contact"${item.quote?"":" data-p=\""+item.name+"\""}>${item.quote?"Request a quotation":"Enquire"}</a></article>`).join("");
const cards=$$(".fc",fan),dots=$("#showcase-dots");
dots.innerHTML=items.map((item,i)=>`<button type="button" aria-label="Show ${item.name}"${i===0?' aria-current="step"':""}></button>`).join("");
const pagination=$$("button",dots);
function place(){
  const n=items.length,mobile=innerWidth<=820;
  cards.forEach((card,i)=>{
    let distance=i-cur;
    if(distance>n/2)distance-=n;
    if(distance<-n/2)distance+=n;
    const depth=Math.abs(distance);
    card.classList.toggle("on",distance===0);
    card.style.zIndex=20-depth;
    card.style.opacity=depth===0?1:depth===1?.42:.12;
    card.style.pointerEvents=distance===0?"auto":"none";
    card.style.filter=depth?"saturate(.78) blur(.4px)":"none";
    card.inert=distance!==0;
    card.setAttribute("aria-hidden",String(distance!==0));
    const offset=distance*(mobile?44:48);
    card.style.transform=`translate(-50%,-50%) translateX(${offset}%) translateY(${depth*12}px) rotateY(${distance*5}deg) rotateZ(${distance*2}deg) scale(${1-depth*.11})`;
  });
  pagination.forEach((dot,i)=>{
    if(i===cur)dot.setAttribute("aria-current","step");
    else dot.removeAttribute("aria-current");
  });
  fan.setAttribute("aria-label",`Featured product: ${items[cur].name}`);
  $("#fnote").textContent=items[cur].description;
}
function showcaseTravel(){
  const top=parseFloat(getComputedStyle(sticky).top)||72;
  return Math.max(1,track.offsetHeight-sticky.offsetHeight+top);
}
function selectCard(index,syncScroll=true){
  cur=(index+items.length)%items.length;
  place();
  if(syncScroll&&innerWidth>820){
    const pageTop=scrollY+track.getBoundingClientRect().top;
    const target=pageTop-(parseFloat(getComputedStyle(sticky).top)||72)+showcaseTravel()*cur/(items.length-1);
    scrollTo({top:target,behavior:RM?"auto":"smooth"});
  }
}
function updateFromScroll(){
  if(innerWidth<=820)return;
  const pageTop=scrollY+track.getBoundingClientRect().top;
  const top=parseFloat(getComputedStyle(sticky).top)||72;
  const progress=Math.max(0,Math.min(1,(scrollY-(pageTop-top))/showcaseTravel()));
  const next=Math.round(progress*(items.length-1));
  if(next!==cur){cur=next;place();}
}
function onShowcaseScroll(){updateFromScroll();}
$("#next").onclick=()=>selectCard(cur+1);
$("#prev").onclick=()=>selectCard(cur-1);
pagination.forEach((dot,i)=>dot.addEventListener("click",()=>selectCard(i)));
fan.addEventListener("keydown",event=>{
  if(event.key==="ArrowRight"){event.preventDefault();selectCard(cur+1);}
  if(event.key==="ArrowLeft"){event.preventDefault();selectCard(cur-1);}
});
fan.addEventListener("pointerdown",event=>{pointerStart={x:event.clientX,y:event.clientY};});
fan.addEventListener("pointerup",event=>{
  if(!pointerStart)return;
  const deltaX=event.clientX-pointerStart.x,deltaY=event.clientY-pointerStart.y;
  pointerStart=null;
  if(Math.abs(deltaX)>48&&Math.abs(deltaX)>Math.abs(deltaY))selectCard(cur+(deltaX<0?1:-1),false);
});
fan.addEventListener("pointercancel",()=>{pointerStart=null;});
cards.forEach((card,i)=>card.addEventListener("click",event=>{
  if(event.target.closest("a")){
    const product=products.find(item=>item.name===event.target.closest("a").dataset.p);
    if(product)$("[name=product]").value=product.name;
    return;
  }
  selectCard(i);
}));
addEventListener("scroll",onShowcaseScroll,{passive:true});
addEventListener("resize",()=>{place();updateFromScroll();});
place();
requestAnimationFrame(updateFromScroll);

/* accordion */
$$(".acc-i button").forEach(b=>b.onclick=()=>{const it=b.parentElement,open=!it.classList.contains("open");$$(".acc-i").forEach(x=>{x.classList.remove("open");$("button",x).setAttribute("aria-expanded",false)});if(open){it.classList.add("open");b.setAttribute("aria-expanded",true)}});
/* parallax framed card */
const fr=$("#framed");
if(!RM)addEventListener("scroll",()=>{const r=$("#frame").getBoundingClientRect(),p=Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/innerHeight));fr.style.transform=`translateY(${p*60}px) scale(${1-Math.abs(p)*.12})`},{passive:true});
/* form */
const f=$("#f"),msg=$("#msg");
const queryProduct=new URLSearchParams(location.search).get("product");
const initialProduct=products.find(item=>item.slug===queryProduct);
if(initialProduct)f.product.value=initialProduct.name;
f.addEventListener("input",()=>{msg.className="";msg.textContent=""});
function validateField(name,valid,message){const el=f.elements.namedItem(name),error=el.closest("label")?.querySelector(".err");el.setAttribute("aria-invalid",String(!valid));if(error)error.textContent=valid?"":message;return valid}
const validators={
name:[v=>v.trim().length>=2,"Enter your name."],
company:[v=>v.trim().length>=2,"Enter your business or company name."],
email:[v=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim()),"Enter a valid business email."],
phone:[v=>/^\+[0-9][0-9\s().-]{6,23}$/.test(v.trim()),"Include + and your international country calling code."],
country:[v=>v.trim().length>=2,"Enter your country."],
type:[v=>!!v,"Choose an enquiry type."],
product:[v=>!!v,"Choose a product category."],
qty:[v=>v.trim().length>0,"Enter the requested quantity and unit."],
destination:[v=>v.trim().length>=2,"Enter the required delivery destination."],
message:[v=>v.trim().length>=10,"Add a message of at least 10 characters."]
};
Object.entries(validators).forEach(([name,[check,error]])=>f.elements.namedItem(name).addEventListener("blur",event=>validateField(name,check(event.target.value),error)));
f.addEventListener("submit",async e=>{e.preventDefault();msg.className="";msg.textContent="";
if(f.elements.namedItem("website").value){return}
let valid=true;
Object.entries(validators).forEach(([name,[check,error]])=>{if(!validateField(name,check(f.elements.namedItem(name).value),error))valid=false});
if(!valid){msg.className="bad";msg.textContent="Please review the highlighted RFQ fields.";f.querySelector('[aria-invalid="true"]')?.focus();return}
const payload=Object.fromEntries(new FormData(f).entries());
const button=f.querySelector('button[type="submit"]');button.disabled=true;button.setAttribute("aria-busy","true");button.textContent="Sending RFQ…";
try{const apiUrl=(window.IMF_API_URL||"").replace(/\/$/,"");
const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
let res,result;
try{res=await fetch(apiUrl+"/api/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:controller.signal});result=await res.json().catch(()=>({}));}finally{clearTimeout(timeout)}
if(!res.ok)throw new Error(result.error||"Unable to submit your RFQ. Please try again later.");
if(res.status===201 && result.ok===true){
  try{window.IMFAnalytics?.track("generate_lead")}catch{}
}
f.reset();f.querySelectorAll("[aria-invalid]").forEach(el=>el.removeAttribute("aria-invalid"));msg.className="ok";msg.textContent="Thank you. Your seafood supply enquiry was received. Submission is a request for review and does not confirm availability or a quotation.";
}catch(err){msg.className="bad";msg.textContent=err.name==="AbortError"?"The request timed out. Please try again.":err.message||"Submission failed. Please try again later.";}finally{button.disabled=false;button.removeAttribute("aria-busy");button.textContent="Send supply RFQ";}});