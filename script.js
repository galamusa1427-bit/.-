const teams = [
  {id:"elite", name:"نخبة الفتح U15", age:"الثاني والثالث متوسط", count:12},
  {id:"champions", name:"أبطال الفتح U13", age:"الأول متوسط", count:12},
  {id:"cubs1", name:"أشبال الفتح 1 U12", age:"سادس ابتدائي", count:12},
  {id:"cubs2", name:"أشبال الفتح 2 U12", age:"خامس ابتدائي", count:9}
];
const STORAGE_KEY = "alfath-school-league-v2";
const LEGACY_STORAGE_KEY = "alfath-school-league-v1";
const DEFAULT_COLUMNS = [
  {key:"team",label:"اسم الفريق"},{key:"opponent",label:"الفريق المنافس"},
  {key:"date",label:"اليوم والتاريخ"},{key:"time",label:"الوقت"},
  {key:"score",label:"النتيجة"},{key:"winner",label:"الرابح"}
];
let selectedTeam = teams[0].id;
let editing = false;
let adminUnlocked = false;
let schedules = loadData();
// كلمة المرور مخصصة لقفل واجهة التعديل فقط؛ هذا ليس نظام مصادقة آمنًا على مستوى الخادم.
const ADMIN_PASSWORD = "Ali@1976";

function makeBlank(team){return {columns:DEFAULT_COLUMNS.map(c=>({...c})),matches:Array.from({length:team.count},()=>Object.fromEntries(DEFAULT_COLUMNS.map(c=>[c.key,c.key==="team"?team.name:""])))}}
function defaultData(){const d={};teams.forEach(t=>d[t.id]=makeBlank(t));return d}
function normalizeTeamData(raw,team){
  const fresh=makeBlank(team);
  if(Array.isArray(raw)){fresh.matches=fresh.matches.map((m,i)=>({...m,...(raw[i]||{})}));return fresh}
  if(raw&&typeof raw==="object"){
    if(Array.isArray(raw.columns)&&raw.columns.length)fresh.columns=raw.columns.map((c,i)=>({key:c.key||`custom_${i+1}`,label:c.label||`عمود ${i+1}`}));
    if(Array.isArray(raw.matches))fresh.matches=raw.matches.map(m=>{const row={};fresh.columns.forEach(c=>row[c.key]=m?.[c.key]??"");return row});
  }
  return fresh;
}
function loadData(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||localStorage.getItem(LEGACY_STORAGE_KEY)||"null");if(saved){const base={};teams.forEach(t=>base[t.id]=normalizeTeamData(saved[t.id],t));return base}}
  catch(e){}return defaultData()}
function escapeHTML(value){return String(value??"").replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll("'","&#39;")}
function renderCards(){
  document.getElementById("teamCards").innerHTML=teams.map((t,i)=>`<button class="team-card ${t.id===selectedTeam?"active":""}" data-team="${t.id}" type="button"><div class="team-top"><span class="team-mark">${["15","13","12","12"][i]}</span><span class="team-arrow">←</span></div><h3>${t.name}</h3><p>${t.age}</p><span class="match-count">${schedules[t.id].matches.length} مباراة في الجدول</span></button>`).join("");
  document.querySelectorAll(".team-card").forEach(btn=>btn.addEventListener("click",()=>{selectedTeam=btn.dataset.team;render();showTeamChangeNotice();document.getElementById("scheduleSection").scrollIntoView({behavior:"smooth",block:"start"})}));
}
function renderTable(){
  const team=teams.find(t=>t.id===selectedTeam),data=schedules[selectedTeam];
  document.getElementById("selectedTeamTitle").textContent=team.name;
  document.getElementById("selectedTeamSubtitle").textContent=team.age;
  const completed=data.matches.filter(m=>String(m.score||"").trim()!=="").length;
  document.getElementById("summary").textContent=`${data.matches.length} مباراة · ${completed} مكتملة`;
  const headCells=data.columns.map(c=>`<th><input class="column-name" data-col-label="${escapeHTML(c.key)}" value="${escapeHTML(c.label)}" ${editing?"":"disabled"} aria-label="اسم العمود">${editing&&data.columns.length>1?`<button class="delete-col" data-delete-col="${escapeHTML(c.key)}" type="button" title="حذف العمود">حذف العمود</button>`:""}</th>`).join("");
  document.getElementById("tableHead").innerHTML=`<tr><th>م</th>${headCells}${editing?"<th>إجراء</th>":""}</tr>`;
  document.getElementById("matchRows").innerHTML=data.matches.length?data.matches.map((row,i)=>`<tr><td class="row-number">${i+1}</td>${data.columns.map(c=>`<td><input class="cell-input" data-row="${i}" data-key="${escapeHTML(c.key)}" aria-label="${escapeHTML(c.label)}" placeholder="${escapeHTML(c.label)}" value="${escapeHTML(row[c.key]||"")}" ${editing?"":"disabled"}></td>`).join("")}${editing?`<td><button class="delete-row" data-delete-row="${i}" type="button">حذف الصف</button></td>`:""}</tr>`).join(""):`<tr><td colspan="${data.columns.length+2}" class="empty-state">لا توجد مباريات في الجدول. اضغط «إضافة مباراة» لإضافة مباراة جديدة.</td></tr>`;
  document.querySelectorAll(".cell-input").forEach(input=>input.addEventListener("input",e=>{const i=Number(e.target.dataset.row),key=e.target.dataset.key;schedules[selectedTeam].matches[i][key]=e.target.value;updateStats()}));
  document.querySelectorAll(".column-name").forEach(input=>input.addEventListener("change",e=>{const col=data.columns.find(c=>c.key===e.target.dataset.colLabel);if(col){col.label=e.target.value.trim()||"عمود جديد";renderTable()}}));
  document.querySelectorAll("[data-delete-row]").forEach(btn=>btn.addEventListener("click",()=>{if(confirm("هل تريد حذف هذا الصف؟")){data.matches.splice(Number(btn.dataset.deleteRow),1);render()}}));
  document.querySelectorAll("[data-delete-col]").forEach(btn=>btn.addEventListener("click",()=>{if(data.columns.length<=1)return;if(confirm("سيتم حذف العمود وبياناته من جميع الصفوف. هل تريد المتابعة؟")){data.columns=data.columns.filter(c=>c.key!==btn.dataset.deleteCol);render()}}));
}
function showTeamChangeNotice(){
  const notice=document.getElementById("teamChangeNotice");
  const team=teams.find(t=>t.id===selectedTeam);
  notice.textContent=`↓ تم تحديث جدول ${team.name} — جدول المباريات بالأسفل`;
  notice.hidden=false;
  notice.classList.remove("notice-pop");
  void notice.offsetWidth;
  notice.classList.add("notice-pop");
  window.clearTimeout(showTeamChangeNotice.timer);
  showTeamChangeNotice.timer=window.setTimeout(()=>{notice.hidden=true},4200);
}
function updateStats(){const all=teams.reduce((n,t)=>n+schedules[t.id].matches.length,0),played=teams.reduce((n,t)=>n+schedules[t.id].matches.filter(m=>String(m.score||"").trim()!=="").length,0);document.getElementById("teamStat").textContent=teams.length;document.getElementById("matchStat").textContent=all;document.getElementById("playedStat").textContent=played}
function render(){
  renderCards();renderTable();updateStats();
  document.body.classList.toggle("editing",editing);
  document.getElementById("loginToggle").hidden=adminUnlocked;
  document.getElementById("editToggle").hidden=!adminUnlocked;
  document.getElementById("logoutBtn").hidden=!adminUnlocked;
  document.getElementById("editToggle").textContent=editing?"✓ إنهاء التعديل":"بدء التعديل";
  document.getElementById("editActions").hidden=!editing;
  document.getElementById("tableTools").hidden=!editing;
  document.getElementById("editHint").textContent=editing?"عدّلي البيانات أو أضيفي واحذفي الصفوف والأعمدة، ثم اضغطي حفظ التعديلات.":"جداول الدوري متاحة للاطلاع.";
}

const loginOverlay=document.getElementById("loginOverlay");
document.getElementById("loginToggle").addEventListener("click",()=>{loginOverlay.hidden=false;document.getElementById("adminPassword").focus()});
document.getElementById("loginClose").addEventListener("click",()=>{loginOverlay.hidden=true;document.getElementById("loginError").hidden=true});
document.getElementById("loginForm").addEventListener("submit",e=>{
  e.preventDefault();
  const entered=document.getElementById("adminPassword").value;
  if(entered===ADMIN_PASSWORD){adminUnlocked=true;editing=true;loginOverlay.hidden=true;document.getElementById("adminPassword").value="";document.getElementById("loginError").hidden=true;render();}
  else{document.getElementById("loginError").hidden=false;document.getElementById("adminPassword").select();}
});
document.getElementById("editToggle").addEventListener("click",()=>{if(!adminUnlocked)return;editing=!editing;render()});
document.getElementById("logoutBtn").addEventListener("click",()=>{adminUnlocked=false;editing=false;render()});
document.getElementById("addRowBtn").addEventListener("click",()=>{const d=schedules[selectedTeam],team=teams.find(t=>t.id===selectedTeam),row={};d.columns.forEach(c=>row[c.key]=c.key==="team"?team.name:"");d.matches.push(row);render()});
document.getElementById("addColumnBtn").addEventListener("click",()=>{const d=schedules[selectedTeam],key=`custom_${Date.now()}`;const label=prompt("اكتب اسم العمود الجديد:","ملاحظات");if(label===null)return;d.columns.push({key,label:label.trim()||"عمود جديد"});d.matches.forEach(row=>row[key]="");render()});
document.getElementById("saveBtn").addEventListener("click",()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(schedules));alert("تم حفظ جميع تعديلات الدوري على هذا الجهاز.")}catch(e){alert("تعذر الحفظ. قد تكون مساحة التخزين ممتلئة.")}});
document.getElementById("exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(schedules,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="alfath-league-data.json";a.click();URL.revokeObjectURL(url)});
document.getElementById("importFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const imported=JSON.parse(await file.text());teams.forEach(t=>{if(imported[t.id])schedules[t.id]=normalizeTeamData(imported[t.id],t)});render();alert("تم استيراد البيانات. اضغط حفظ التعديلات لتثبيتها.")}catch(err){alert("تعذر قراءة الملف. تأكد أنه ملف بيانات الدوري.")}e.target.value=""});
render();
