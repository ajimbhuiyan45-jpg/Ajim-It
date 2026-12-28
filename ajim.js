(()=>{
if(location.hostname!=="fc.bhata.gov.bd"){
 alert("Please open fc.bhata.gov.bd first.");
 return;
}
if(document.getElementById("AJIM-AUTO"))return;

const promptText=`Read all uploaded NID or Birth Certificate images carefully. Return ONLY valid JSON.
Do not invent missing information. Preserve Bangla spelling exactly. If English names are absent, transliterate Bangla names into English and mark them for manual verification. Father and mother names must be provided in Bangla and English. Keep ID numbers exactly as printed. Dates must be DD/MM/YYYY. Use empty strings for unknown values.
Format:
{"applicant":{"name_bn":"","name_en":"","nid":"","dob":"","father_bn":"","father_en":"","mother_bn":"","mother_en":""},"members":[{"name_bn":"","name_en":"","id_type":"NID or Birth Certificate","id_number":"","dob":"","father_bn":"","father_en":"","mother_bn":"","mother_en":""}]}
Put the applicant only in applicant. Put every other person in members. Do not guess relation, gender, marital status, religion, mobile, education, livelihood or health.`;

const panel=document.createElement("div");
panel.id="AJIM-AUTO";
panel.style.cssText="position:fixed;z-index:2147483647;top:10px;right:8px;width:min(410px,95vw);max-height:90vh;overflow:auto;box-sizing:border-box;background:#101b32;color:white;border:2px solid #20c9a5;border-radius:14px;padding:14px;font:14px Arial;box-shadow:0 8px 30px #0009";

panel.innerHTML=`
<div style="display:flex;justify-content:space-between;align-items:center">
<b style="font-size:18px;color:#55e4c1">AJIM AUTO FILL</b>
<button id="ajClose">CLOSE ×</button>
</div>
<p>Paste Gemini JSON below.</p>
<button id="ajPrompt" class="ajBtn">1. COPY GEMINI PROMPT</button>
<textarea id="ajJson" placeholder="Paste Gemini JSON here..." style="width:100%;height:145px;box-sizing:border-box;margin:10px 0;padding:9px;border-radius:7px"></textarea>
<button id="ajApplicant" class="ajBtn">2. FILL APPLICANT DETAILS</button>
<button id="ajParents" class="ajBtn">3. FILL PARENTS' NAMES</button>
<button id="ajMember" class="ajBtn">4. FILL HOUSEHOLD MEMBER</button>
<div id="ajStatus" style="margin-top:10px;color:#8fe8d3"></div>
<p style="font-size:11px;color:#cbd5e1">Verify all information. English transliterations may need correction. Select dropdowns and complete CAPTCHA, NID verification and submission manually.</p>`;

document.head.appendChild(Object.assign(document.createElement("style"),{
 textContent:"#AJIM-AUTO .ajBtn{display:block;width:100%;padding:11px;margin:5px 0;border:0;border-radius:7px;background:#087f70;color:white;font-weight:bold}#AJIM-AUTO button:not(.ajBtn){padding:7px;border:0;border-radius:6px}"
}));
document.body.appendChild(panel);

const $=id=>panel.querySelector("#"+id);
const status=t=>$("ajStatus").textContent=t;

$("ajClose").onclick=()=>panel.remove();

$("ajPrompt").onclick=()=>{
 const t=document.createElement("textarea");
 t.value=promptText;
 panel.appendChild(t);
 t.select();
 try{
  document.execCommand("copy");
  status("Prompt copied. Paste it into Gemini with the document images.");
 }catch(e){
  status("Select and copy the prompt manually.");
 }
 t.remove();
};

function getData(){
 let s=$("ajJson").value.trim()
 .replace(/^```(?:json)?\s*/i,"")
 .replace(/\s*```$/,"");
 return JSON.parse(s);
}

const norm=s=>(s||"").toLowerCase().replace(/[_\-:：]/g," ").replace(/\s+/g," ").trim();

function visibleFields(){
 return [...document.querySelectorAll('input:not([type=hidden]):not([type=radio]):not([type=checkbox]),textarea')]
 .filter(e=>e.getClientRects().length);
}

function fieldLabel(e){
 const lab=e.id?document.querySelector('label[for="'+CSS.escape(e.id)+'"]'):null;
 return [lab?.innerText,e.placeholder,e.getAttribute("aria-label"),e.name,e.id,e.closest("label")?.innerText,e.parentElement?.innerText]
 .filter(Boolean).join(" ");
}

function fillField(keys,value){
 if(value===undefined||value===null||String(value).trim()==="")return false;
 const list=Array.isArray(keys)?keys:[keys];
 const el=visibleFields().find(e=>list.some(k=>norm(fieldLabel(e)).includes(norm(k))));
 if(!el)return false;
 const proto=el.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
 const setter=Object.getOwnPropertyDescriptor(proto,"value")?.set;
 if(setter)setter.call(el,String(value));else el.value=String(value);
 el.dispatchEvent(new Event("input",{bubbles:true}));
 el.dispatchEvent(new Event("change",{bubbles:true}));
 return true;
}

function dateValue(v){
 if(!v)return "";
 const m=String(v).match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
 return m?m[1].padStart(2,"0")+"/"+m[2].padStart(2,"0")+"/"+m[3]:v;
}

function fillList(items){
 let count=0;
 for(const [keys,value] of items){
  if(fillField(keys,value))count++;
 }
 return count;
}

const nameBN=["নাম বাংলা","বাংলা নাম","পূর্ণ নাম বাংলা","আবেদনকারীর নাম বাংলা"];
const nameEN=["নাম ইংরেজি","ইংরেজি নাম","পূর্ণ নাম ইংরেজি","আবেদনকারীর নাম ইংরেজি"];
const dobKeys=["জন্ম তারিখ","জন্মতারিখ","Date of Birth"];

$("ajApplicant").onclick=()=>{
 try{
  const a=getData().applicant||{};
  const n=fillList([
   [nameBN,a.name_bn],
   [nameEN,a.name_en],
   [["জাতীয় পরিচিতি নম্বর","জাতীয় পরিচিতি নম্বর","NID Number"],a.nid],
   [dobKeys,dateValue(a.dob)]
  ]);
  status(n+" applicant field(s) filled. Please verify.");
 }catch(e){status("Invalid JSON: "+e.message);}
};

$("ajParents").onclick=()=>{
 try{
  const a=getData().applicant||{};
  const n=fillList([
   [["পিতার নাম বাংলা","পিতার নাম বাংলায়","Father Name Bangla"],a.father_bn],
   [["পিতার নাম ইংরেজি","পিতার নাম ইংরেজিতে","Father Name English"],a.father_en],
   [["মাতার নাম বাংলা","মাতার নাম বাংলায়","Mother Name Bangla"],a.mother_bn],
   [["মাতার নাম ইংরেজি","মাতার নাম ইংরেজিতে","Mother Name English"],a.mother_en]
  ]);
  status(n+" parent name field(s) filled. Verify English spelling.");
 }catch(e){status("Invalid JSON: "+e.message);}
};

$("ajMember").onclick=()=>{
 try{
  const d=getData();
  const members=d.members||[];
  const number=Number(prompt("Enter household member number (1-"+members.length+")","1"));
  if(!Number.isInteger(number)||number<1||number>members.length){
   status("Invalid member number.");return;
  }
  const m=members[number-1];
  const isNid=(m.id_type||"").toLowerCase().includes("nid");
  const n=fillList([
   [nameBN,m.name_bn],
   [nameEN,m.name_en],
   [dobKeys,dateValue(m.dob)],
   [["জাতীয় পরিচিতি নম্বর","জাতীয় পরিচিতি নম্বর","NID Number"],isNid?m.id_number:""],
   [["জন্ম নিবন্ধন নম্বর","জন্মনিবন্ধন নম্বর","Birth Registration Number"],isNid?"":m.id_number],
   [["পিতার নাম বাংলা","পিতার নাম বাংলায়"],m.father_bn],
   [["পিতার নাম ইংরেজি","পিতার নাম ইংরেজিতে"],m.father_en],
   [["মাতার নাম বাংলা","মাতার নাম বাংলায়"],m.mother_bn],
   [["মাতার নাম ইংরেজি","মাতার নাম ইংরেজিতে"],m.mother_en]
  ]);
  status("Member "+number+": "+n+" field(s) filled. Select other fields manually.");
 }catch(e){status("Error: "+e.message);}
};
})();
