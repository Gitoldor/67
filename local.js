"use strict";
(() => {
 const STORAGE={profiles:"the12-local-profiles-v3",saved:"the12-local-saved-v3"};
 const examples=[
 {id:"sample-01",name:"Ganesh Local Rides",category:"Transport",service:"Rickshaw · Local trips",area:"Sawantwadi town",description:"Illustrative listing for local rides and nearby drop-offs.",initials:"GR",sample:true},
 {id:"sample-02",name:"Konkan Electric Works",category:"Home",service:"Electrician · Home visits",area:"Sawantwadi and nearby",description:"Illustrative listing for household electrical fitting and repairs.",initials:"KE",sample:true},
 {id:"sample-03",name:"Maya Study Support",category:"Learning",service:"Tuition · Classes 1–8",area:"Moti Talao area",description:"Illustrative listing for after-school learning support.",initials:"MS",sample:true},
 {id:"sample-04",name:"Ayaan Mobile Care",category:"Repairs",service:"Mobile phone repair",area:"Main market",description:"Illustrative listing for common phone repairs.",initials:"AM",sample:true},
 {id:"sample-05",name:"Riya Photo Studio",category:"Events",service:"Photography · Small events",area:"Sawantwadi",description:"Illustrative listing for portraits and small family events.",initials:"RP",sample:true},
 {id:"sample-06",name:"Fresh Tiffin Kitchen",category:"Daily needs",service:"Homemade tiffin",area:"College road area",description:"Illustrative listing for pre-ordered home-style meals.",initials:"FT",sample:true}
 ];
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 const state={category:"All",savedOnly:false,query:"",profiles:readList(STORAGE.profiles),saved:readList(STORAGE.saved),fuse:null,toastTimer:0};
 function readList(key){try{const current=localStorage.getItem(key);const legacyKey=key.replace("-v3","-v2");const raw=current===null?localStorage.getItem(legacyKey):current;const v=JSON.parse(raw||"[]");return Array.isArray(v)?v:[]}catch{return[]}}
 function writeList(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
 function allListings(){return[...state.profiles,...examples]}
 function buildSearchIndex(){if(typeof window.Fuse!=="function"){state.fuse=null;return}state.fuse=new window.Fuse(allListings(),{keys:[{name:"name",weight:.36},{name:"service",weight:.30},{name:"category",weight:.16},{name:"area",weight:.13},{name:"description",weight:.05}],threshold:.34,ignoreLocation:true,minMatchCharLength:2})}
 function searchListings(list,query){if(!query)return list;if(state.fuse){const allowed=new Set(list.map(item=>item.id));return state.fuse.search(query).map(result=>result.item).filter(item=>allowed.has(item.id))}const q=query.toLocaleLowerCase();return list.filter(item=>[item.name,item.service,item.category,item.area,item.description].join(" ").toLocaleLowerCase().includes(q))}
 function makeListing(item,index){
  const article=document.createElement("article");article.className="listing";
  const number=document.createElement("span");number.className="listing-index";number.textContent=String(index+1).padStart(2,"0");
  const main=document.createElement("div");main.className="listing-main";
  const titleLine=document.createElement("div");titleLine.className="listing-title";
  const title=document.createElement("h3");title.textContent=item.name;titleLine.append(title);
  if(item.sample){const tag=document.createElement("span");tag.className="sample-label";tag.textContent="Example";titleLine.append(tag)}
  const service=document.createElement("p");service.className="listing-service";service.textContent=item.service;
  const area=document.createElement("span");area.className="listing-area";area.innerHTML='<i data-lucide="map-pin"></i>';area.append(document.createTextNode(item.area));main.append(titleLine,service,area);
  const actions=document.createElement("div");actions.className="listing-actions";
  const view=document.createElement("button");view.type="button";view.className="view-link";view.dataset.view=item.id;view.innerHTML='View details <i data-lucide="arrow-up-right"></i>';
  const save=document.createElement("button");save.type="button";save.className="save-link"+(state.saved.includes(item.id)?" is-saved":"");save.dataset.save=item.id;save.setAttribute("aria-pressed",String(state.saved.includes(item.id)));save.innerHTML=state.saved.includes(item.id)?'Saved <i data-lucide="bookmark-check"></i>':'Save <i data-lucide="bookmark"></i>';
  actions.append(view,save);article.append(number,main,actions);return article;
 }
 function render(){
  let items=allListings();if(state.category!=="All")items=items.filter(x=>x.category===state.category);if(state.savedOnly)items=items.filter(x=>state.saved.includes(x.id));items=searchListings(items,state.query);
  const list=$("#listingList"),fragment=document.createDocumentFragment();items.forEach((item,i)=>fragment.append(makeListing(item,i)));list.replaceChildren(fragment);list.setAttribute("aria-busy","false");
  $("#noResults").hidden=items.length!==0;$("#resultCount").textContent=String(items.length).padStart(2,"0")+" "+(items.length===1?"ENTRY":"ENTRIES");$("#savedCount").textContent=String(state.saved.length);$("#savedToggle").setAttribute("aria-pressed",String(state.savedOnly));$("#clearSearch").hidden=!state.query;
  $$(".category-link").forEach(button=>{const active=button.dataset.category===state.category;button.classList.toggle("is-active",active);button.setAttribute("aria-pressed",String(active))});window.lucide?.createIcons?.();
 }
 function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("is-visible");clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove("is-visible"),2400)}
 function openDialog(el){if(!el.open)el.showModal()}
 function closeDialogs(){$$('dialog[open]').forEach(el=>el.close())}
 function showDetails(id){
  const item=allListings().find(x=>x.id===id);if(!item)return;const body=$("#detailBody");body.replaceChildren();
  const description=document.createElement("p");description.className="detail-description";description.textContent=item.description||"No introduction has been added.";
  const facts=document.createElement("div");facts.className="detail-facts";
  [["Service",item.service],["Category",item.category],["Area",item.area],["Listing",item.sample?"Illustrative example":"Saved on this device"]].forEach(([label,value])=>{const row=document.createElement("div");row.className="detail-fact";const key=document.createElement("span");key.textContent=label;const val=document.createElement("strong");val.textContent=value;row.append(key,val);facts.append(row)});
  body.append(description,facts);
  if(!item.sample&&item.phone){const call=document.createElement("a");call.className="detail-phone";call.href="tel:"+item.phone;call.textContent="Call "+item.phone;body.append(call)}
  const disclaimer=document.createElement("p");disclaimer.className="detail-disclaimer";disclaimer.textContent=item.sample?"This is an example entry. It is not a real or verified provider and has no contact number.":"This listing exists only in this browser. It has not been sent to THE12 or published publicly.";body.append(disclaimer);
  $("#detailTitle").textContent=item.name;openDialog($("#detailDialog"));window.lucide?.createIcons?.();
 }
 function normalizeIndianPhone(value){const digits=String(value||"").replace(/\D/g,"");if(digits.length===10&&/^[6-9]/.test(digits))return digits;if(digits.length===12&&digits.startsWith("91")&&/^[6-9]/.test(digits.slice(2)))return "+"+digits;return""}
 function init(){
  buildSearchIndex();render();
  $("#searchInput").addEventListener("input",e=>{state.query=e.target.value.trim();render()});
  $("#searchInput").addEventListener("keydown",e=>{if(e.key==="Escape"){e.target.value="";state.query="";render()}});
  $("#clearSearch").addEventListener("click",()=>{$("#searchInput").value="";state.query="";render();$("#searchInput").focus()});
  $("#categoryList").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(b){state.category=b.dataset.category;state.savedOnly=false;render()}});
  $("#savedToggle").addEventListener("click",()=>{state.savedOnly=!state.savedOnly;state.category="All";render()});
  $("#listingList").addEventListener("click",e=>{const view=e.target.closest("[data-view]"),save=e.target.closest("[data-save]");if(view)showDetails(view.dataset.view);if(save){const id=save.dataset.save;state.saved=state.saved.includes(id)?state.saved.filter(x=>x!==id):[...state.saved,id];if(!writeList(STORAGE.saved,state.saved)){toast("Browser storage is unavailable. Your save was not kept.");return}render();toast(state.saved.includes(id)?"Added to your saved list.":"Removed from your saved list.")}});
  $("#resetFilters").addEventListener("click",()=>{state.category="All";state.savedOnly=false;state.query="";$("#searchInput").value="";render()});
  $("#openProfile").addEventListener("click",()=>openDialog($("#profileDialog")));
  $$("[data-close-dialog]").forEach(b=>b.addEventListener("click",closeDialogs));
  $$("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d)d.close()}));
  $("#profileForm").addEventListener("submit",e=>{
   e.preventDefault();const form=e.currentTarget,data=new FormData(form),name=String(data.get("name")||"").trim(),service=String(data.get("service")||"").trim(),area=String(data.get("area")||"").trim(),category=String(data.get("category")||""),phone=normalizeIndianPhone(data.get("phone"));const error=$("#formError");let message="";
   if(name.length<2)message="Add a name with at least two characters.";else if(!category)message="Choose the service category.";else if(service.length<3)message="Describe the service in a few words.";else if(area.length<2)message="Add the area you serve.";else if(!phone)message="Enter a valid Indian mobile number.";
   if(message){error.textContent=message;error.hidden=false;return}error.hidden=true;
   const profile={id:"local-"+Date.now().toString(36),name,category,service,area,phone,description:String(data.get("description")||"").trim(),initials:name.split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase(),sample:false};state.profiles.unshift(profile);
   if(!writeList(STORAGE.profiles,state.profiles)){state.profiles.shift();error.textContent="This browser could not save the listing. Check storage settings and try again.";error.hidden=false;return}
   buildSearchIndex();state.category="All";state.savedOnly=false;state.query="";$("#searchInput").value="";render();form.reset();$("#profileDialog").close();toast("Your sample listing is saved on this device.");
  });
  document.addEventListener("keydown",e=>{if(e.key==="/"&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)){e.preventDefault();$("#searchInput").focus()}});
  window.lucide?.createIcons?.();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();