
(()=>{
if(location.hostname!=="fc.bhata.gov.bd"){
 alert("Please open fc.bhata.gov.bd first.");
 return;
}
if(document.getElementById("AJIM-AUTO"))return;

const KEY="AJIM_FAMILY_DATA";

const promptText=`Read all uploaded NID and Birth Certificate images carefully.
Return ONLY valid JSON. Never guess missing information.
Preserve Bangla spelling. Transliterate English names if absent and mark for manual verification.
Keep ID numbers exactly as printed. Dates must be DD/MM/YYYY.
Format:
{
 "applicant":{
  "name_bn":"","name_en":"","nid":"","dob":"",
  "father_bn":"","father_en":"","mother_bn":"","mother_en":""
 },
 "members":[{
  "name_bn":"","name_en":"","id_type":"NID or Birth Certificate",
  "id_number":"","dob":"",
  "father_bn":"","father_en":"","mother_bn":"","mother_en":""
 }]
}
Put applicant only in applicant. Put all other people in members.
Use empty strings for unknown values.`;

const panel=document.createElement("div");
panel.id="AJIM-AUTO";
panel.style.cssText="position:fixed;z-index:2147483647;top:10px;right:8px;width:min(410px,95vw);max-height:90vh;overflow:auto;box-sizing:border-box;background:#101b32;color:white;border:2px solid #20c9a5;border-radius:14px;padding:14px;font:14px Arial;box-shadow:0 8px 30px #0009";

panel.innerHTML=`
<div style="display:flex;justify-content:space-between">
<b style="font-size:18px;color:#55e4c1">AJIM AUTO FILL</b>
<button id="ajClose">CLOSE ×</button>
</div>
<button id="ajPrompt" class="ajBtn">1. COPY GEMINI PROMPT</button>
<textarea id="ajJson" placeholder="Paste Gemini JSON here..." style="width:100%;height:145px;box-sizing:border-box;margin:10px 0;padding:9px;border-radius:7px"></textarea>
<button id="ajApplicant" class="ajBtn">2. APPLICANT AUTO FILL</button>
<button id="ajParents" class="ajBtn">3. PARENTS AUTO FILL</button>
<button id="ajMember" class="ajBtn">4. HOUSEHOLD MEMBER AUTO FILL</button>
<div id="ajStatus" style="margin-top:10px;color:#8fe8d3"></div>
<p style="font-size:11px;color:#cbd5e1">Check every field manually. Complete dropdowns, CAPTCHA, verification and submission yourself.</p>`;

document.head.appendChild(Object.assign(document.createElement("style"),{
 textContent:"#AJIM-AUTO .ajBtn{display:block;width:100%;padding:11px;margin:6px 0;border:0;border-radius:7px;background:#087f70;color:white;font-weight:bold}#AJIM-AUTO button:not(.ajBtn){padding:7px;border:0;border-radius:6px}"
}));
document.body.appendChild(panel);

const $=id=>panel.querySelector("#"+id);
const status=t=>$("ajStatus").textContent=t;

$("ajJson").value=sessionStorage.getItem(KEY)||"";
$("ajJson").addEventListener("input",()=>{
 sessionStorage.setItem(KEY,$("ajJson").value);
});

$("ajClose").onclick=()=>panel.remove();

$("ajPrompt").onclick=()=>{
 const t=document.createElement("textarea");
 t.value=promptText;
 panel.appendChild(t);
 t.select();
 try{
  document.execCommand("copy");
  status("Prompt copied. Paste it into Gemini.");
 }catch(e){
  status("Please copy the prompt manually.");
 }
 t.remove();
};

function getData(){
 let s=$("ajJson").value.trim()
 .replace(/^```(?:json)?\s*/i,"")
 .replace(/\s*```$/,"");
 const d=JSON.parse(s);
 sessionStorage.setItem(KEY,$("ajJson").value);
 return d;
}

function setValue(el,value){
 if(!el||value===undefined||value===null||String(value).trim()==="")return false;
 const proto=el.tagName==="TEXTAREA"
 ?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
 const setter=Object.getOwnPropertyDescriptor(proto,"value")?.set;
 if(setter)setter.call(el,String(value));
 else el.value=String(value);
 el.dispatchEvent(new Event("input",{bubbles:true}));
 el.dispatchEvent(new Event("change",{bubbles:true}));
 return true;
}

function dateValue(v){
 if(!v)return "";
 const m=String(v).match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
 return m?m[1].padStart(2,"0")+"/"+m[2].padStart(2,"0")+"/"+m[3]:v;
}

// Applicant fields: IDs identified on the current form.
function applicantFill(a){
 let count=0;
 if(setValue(document.getElementById("input-232"),a.name_bn))count++;
 if(setValue(document.getElementById("input-234"),a.name_en))count++;
 if(setValue(document.getElementById("input-236"),a.nid))count++;
 if(setValue(document.getElementById("input-242"),dateValue(a.dob)))count++;
 return count;
}

function norm(s){
 return (s||"").toLowerCase()
 .replace(/[_\-:：]/g," ")
 .replace(/\s+/g," ").trim();
}

function fields(){
 return [...document.querySelectorAll(
 'input:not([type=hidden]):not([type=radio]):not([type=checkbox]),textarea'
 )].filter(e=>e.getClientRects().length);
}

function labelOf(e){
 const lab=e.id
 ?document.querySelector('label[for="'+CSS.escape(e.id)+'"]')
 :null;
 return norm([
  lab?.innerText,
  e.placeholder,
  e.getAttribute("aria-label"),
  e.name,
  e.id,
  e.closest("label")?.innerText,
  e.parentElement?.innerText
 ].filter(Boolean).join(" "));
}

function findField(keys){
 const all=fields();
 for(const key of keys){
  const k=norm(key);
  const found=all.find(e=>labelOf(e).includes(k));
  if(found)return found;
 }
 return null;
}

function fillByLabels(items){
 let count=0;
 for(const [keys,value] of items){
  if(!value)continue;
  const el=findField(keys);
  if(el&&setValue(el,value))count++;
 }
 return count;
}

const fatherBN=["পিতার নাম বাংলা","পিতার নাম বাংলায়","পিতার নাম"];
const fatherEN=["পিতার নাম ইংরেজি","পিতার নাম ইংরেজিতে","Father Name English","Father's Name"];
const motherBN=["মাতার নাম বাংলা","মাতার নাম বাংলায়","মাতার নাম"];
const motherEN=["মাতার নাম ইংরেজি","মাতার নাম ইংরেজিতে","Mother Name English","Mother's Name"];

$("ajApplicant").onclick=()=>{
 try{
  const a=getData().applicant||{};
  const n=applicantFill(a);
  status(n+" of 4 applicant fields filled. Verify the information.");
 }catch(e){status("Invalid JSON: "+e.message);}
};

$("ajParents").onclick=()=>{
 try{
  const a=getData().applicant||{};
  const n=fillByLabels([
   [fatherBN,a.father_bn],
   [fatherEN,a.father_en],
   [motherBN,a.mother_bn],
   [motherEN,a.mother_en]
  ]);
  status(n+" parent fields filled. Check all names.");
 }catch(e){status("Invalid JSON: "+e.message);}
};

$("ajMember").onclick=()=>{
 try{
  const d=getData();
  const members=d.members||[];
  if(!members.length){
   status("No household members found in JSON.");
   return;
  }
  const number=Number(prompt(
   "Enter household member number (1-"+members.length+")","1"
  ));
  if(!Number.isInteger(number)||number<1||number>members.length){
   status("Invalid member number.");
   return;
  }
  const m=members[number-1];
  const isNid=(m.id_type||"").toLowerCase().includes("nid");
  const n=fillByLabels([
   [["সদস্যের নাম বাংলা","পূর্ণ নাম বাংলা","নাম বাংলা"],m.name_bn],
   [["সদস্যের নাম ইংরেজি","পূর্ণ নাম ইংরেজি","নাম ইংরেজি"],m.name_en],
   [["জাতীয় পরিচিতি নম্বর","জাতীয় পরিচিতি নম্বর","NID Number"],isNid?m.id_number:""],
   [["জন্ম নিবন্ধন নম্বর","জন্মনিবন্ধন নম্বর","Birth Registration Number"],isNid?"":m.id_number],
   [["জন্ম তারিখ","জন্মতারিখ","Date of Birth"],dateValue(m.dob)],
   [fatherBN,m.father_bn],
   [fatherEN,m.father_en],
   [motherBN,m.mother_bn],
   [motherEN,m.mother_en]
  ]);
  status("Member "+number+": "+n+" fields filled. Verify manually.");
 }catch(e){status("Error: "+e.message);}
};
})();
(()=>{
if(location.hostname!=="fc.bhata.gov.bd"){
 alert("Please open fc.bhata.gov.bd first.");
 return;
}
if(document.getElementById("AJIM-AUTO"))return;

const KEY="AJIM_FAMILY_DATA";

const promptText=`Read all uploaded NID and Birth Certificate images carefully.
Return ONLY valid JSON. Never guess missing information.
Preserve Bangla spelling. Transliterate English names if absent and mark for manual verification.
Keep ID numbers exactly as printed. Dates must be DD/MM/YYYY.
Format:
{
 "applicant":{
  "name_bn":"","name_en":"","nid":"","dob":"",
  "father_bn":"","father_en":"","mother_bn":"","mother_en":""
 },
 "members":[{
  "name_bn":"","name_en":"","id_type":"NID or Birth Certificate",
  "id_number":"","dob":"",
  "father_bn":"","father_en":"","mother_bn":"","mother_en":""
 }]
}
Put applicant only in applicant. Put all other people in members.
Use empty strings for unknown values.`;

const panel=document.createElement("div");
panel.id="AJIM-AUTO";
panel.style.cssText="position:fixed;z-index:2147483647;top:10px;right:8px;width:min(410px,95vw);max-height:90vh;overflow:auto;box-sizing:border-box;background:#101b32;color:white;border:2px solid #20c9a5;border-radius:14px;padding:14px;font:14px Arial;box-shadow:0 8px 30px #0009";

panel.innerHTML=`
<div style="display:flex;justify-content:space-between">
<b style="font-size:18px;color:#55e4c1">AJIM AUTO FILL</b>
<button id="ajClose">CLOSE ×</button>
</div>
<button id="ajPrompt" class="ajBtn">1. COPY GEMINI PROMPT</button>
<textarea id="ajJson" placeholder="Paste Gemini JSON here..." style="width:100%;height:145px;box-sizing:border-box;margin:10px 0;padding:9px;border-radius:7px"></textarea>
<button id="ajApplicant" class="ajBtn">2. APPLICANT AUTO FILL</button>
<button id="ajParents" class="ajBtn">3. PARENTS AUTO FILL</button>
<button id="ajMember" class="ajBtn">4. HOUSEHOLD MEMBER AUTO FILL</button>
<div id="ajStatus" style="margin-top:10px;color:#8fe8d3"></div>
<p style="font-size:11px;color:#cbd5e1">Check every field manually. Complete dropdowns, CAPTCHA, verification and submission yourself.</p>`;

document.head.appendChild(Object.assign(document.createElement("style"),{
 textContent:"#AJIM-AUTO .ajBtn{display:block;width:100%;padding:11px;margin:6px 0;border:0;border-radius:7px;background:#087f70;color:white;font-weight:bold}#AJIM-AUTO button:not(.ajBtn){padding:7px;border:0;border-radius:6px}"
}));
document.body.appendChild(panel);

const $=id=>panel.querySelector("#"+id);
const status=t=>$("ajStatus").textContent=t;

$("ajJson").value=sessionStorage.getItem(KEY)||"";
$("ajJson").addEventListener("input",()=>{
 sessionStorage.setItem(KEY,$("ajJson").value);
});

$("ajClose").onclick=()=>panel.remove();

$("ajPrompt").onclick=()=>{
 const t=document.createElement("textarea");
 t.value=promptText;
 panel.appendChild(t);
 t.select();
 try{
  document.execCommand("copy");
  status("Prompt copied. Paste it into Gemini.");
 }catch(e){
  status("Please copy the prompt manually.");
 }
 t.remove();
};

function getData(){
 let s=$("ajJson").value.trim()
 .replace(/^```(?:json)?\s*/i,"")
 .replace(/\s*```$/,"");
 const d=JSON.parse(s);
 sessionStorage.setItem(KEY,$("ajJson").value);
 return d;
}

function setValue(el,value){
 if(!el||value===undefined||value===null||String(value).trim()==="")return false;
 const proto=el.tagName==="TEXTAREA"
 ?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
 const setter=Object.getOwnPropertyDescriptor(proto,"value")?.set;
 if(setter)setter.call(el,String(value));
 else el.value=String(value);
 el.dispatchEvent(new Event("input",{bubbles:true}));
 el.dispatchEvent(new Event("change",{bubbles:true}));
 return true;
}

function dateValue(v){
 if(!v)return "";
 const m=String(v).match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
 return m?m[1].padStart(2,"0")+"/"+m[2].padStart(2,"0")+"/"+m[3]:v;
}

// Applicant fields: IDs identified on the current form.
function applicantFill(a){
 let count=0;
 if(setValue(document.getElementById("input-232"),a.name_bn))count++;
 if(setValue(document.getElementById("input-234"),a.name_en))count++;
 if(setValue(document.getElementById("input-236"),a.nid))count++;
 if(setValue(document.getElementById("input-242"),dateValue(a.dob)))count++;
 return count;
}

function norm(s){
 return (s||"").toLowerCase()
 .replace(/[_\-:：]/g," ")
 .replace(/\s+/g," ").trim();
}

function fields(){
 return [...document.querySelectorAll(
 'input:not([type=hidden]):not([type=radio]):not([type=checkbox]),textarea'
 )].filter(e=>e.getClientRects().length);
}

function labelOf(e){
 const lab=e.id
 ?document.querySelector('label[for="'+CSS.escape(e.id)+'"]')
 :null;
 return norm([
  lab?.innerText,
  e.placeholder,
  e.getAttribute("aria-label"),
  e.name,
  e.id,
  e.closest("label")?.innerText,
  e.parentElement?.innerText
 ].filter(Boolean).join(" "));
}

function findField(keys){
 const all=fields();
 for(const key of keys){
  const k=norm(key);
  const found=all.find(e=>labelOf(e).includes(k));
  if(found)return found;
 }
 return null;
}

function fillByLabels(items){
 let count=0;
 for(const [keys,value] of items){
  if(!value)continue;
  const el=findField(keys);
  if(el&&setValue(el,value))count++;
 }
 return count;
}

const fatherBN=["পিতার নাম বাংলা","পিতার নাম বাংলায়","পিতার নাম"];
const fatherEN=["পিতার নাম ইংরেজি","পিতার নাম ইংরেজিতে","Father Name English","Father's Name"];
const motherBN=["মাতার নাম বাংলা","মাতার নাম বাংলায়","মাতার নাম"];
const motherEN=["মাতার নাম ইংরেজি","মাতার নাম ইংরেজিতে","Mother Name English","Mother's Name"];

$("ajApplicant").onclick=()=>{
 try{
  const a=getData().applicant||{};
  const n=applicantFill(a);
  status(n+" of 4 applicant fields filled. Verify the information.");
 }catch(e){status("Invalid JSON: "+e.message);}
};

$("ajParents").onclick=()=>{
 try{
  const a=getData().applicant||{};
  const n=fillByLabels([
   [fatherBN,a.father_bn],
   [fatherEN,a.father_en],
   [motherBN,a.mother_bn],
   [motherEN,a.mother_en]
  ]);
  status(n+" parent fields filled. Check all names.");
 }catch(e){status("Invalid JSON: "+e.message);}
};

$("ajMember").onclick=()=>{
 try{
  const d=getData();
  const members=d.members||[];
  if(!members.length){
   status("No household members found in JSON.");
   return;
  }
  const number=Number(prompt(
   "Enter household member number (1-"+members.length+")","1"
  ));
  if(!Number.isInteger(number)||number<1||number>members.length){
   status("Invalid member number.");
   return;
  }
  const m=members[number-1];
  const isNid=(m.id_type||"").toLowerCase().includes("nid");
  const n=fillByLabels([
   [["সদস্যের নাম বাংলা","পূর্ণ নাম বাংলা","নাম বাংলা"],m.name_bn],
   [["সদস্যের নাম ইংরেজি","পূর্ণ নাম ইংরেজি","নাম ইংরেজি"],m.name_en],
   [["জাতীয় পরিচিতি নম্বর","জাতীয় পরিচিতি নম্বর","NID Number"],isNid?m.id_number:""],
   [["জন্ম নিবন্ধন নম্বর","জন্মনিবন্ধন নম্বর","Birth Registration Number"],isNid?"":m.id_number],
   [["জন্ম তারিখ","জন্মতারিখ","Date of Birth"],dateValue(m.dob)],
   [fatherBN,m.father_bn],
   [fatherEN,m.father_en],
   [motherBN,m.mother_bn],
   [motherEN,m.mother_en]
  ]);
  status("Member "+number+": "+n+" fields filled. Verify manually.");
 }catch(e){status("Error: "+e.message);}
};
})();
