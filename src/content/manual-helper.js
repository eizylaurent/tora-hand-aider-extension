(()=>{if(window.__toraManualHelper)return;window.__toraManualHelper=!0;const c=e=>new Promise(t=>{try{chrome.runtime.sendMessage({type:"tora.manual-helper",...e},o=>{chrome.runtime.lastError?t({ok:!1,error:"Tora Aider isn't answering."}):t(o??{ok:!1,error:"No answer."})})}catch{t({ok:!1,error:"Tora Aider was reloaded: reload this page."})}}),L=document.createElement("tora-aider-helper");L.style.cssText="position:absolute;top:0;left:0;z-index:2147483647;";const m=L.attachShadow({mode:"open"});m.innerHTML=`
    <style>
      :host { all: initial; }
      .box { position: absolute; font: 13px/1.35 system-ui, -apple-system, Segoe UI, sans-serif;
        color: #1b1b1f; background: #fff; border: 1px solid #c9ccd4; border-radius: 8px;
        box-shadow: 0 6px 24px rgba(0,0,0,.18); display: none; }
      .box.tip { padding: 0; gap: 6px; background: none; border: 0; box-shadow: none; }
      .tip button { all: unset; box-sizing: border-box; width: 30px; height: 30px; border-radius: 8px;
        display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
        color: #1b1b1f; background: #fff; border: 1px solid #c9ccd4;
        box-shadow: 0 4px 14px rgba(0,0,0,.18); }
      .tip button:hover, .tip button:focus-visible { background: #eef0f5; }
      .tip button.main { color: #2f5bea; }
      .tip svg { width: 16px; height: 16px; pointer-events: none; }
      .list { width: 360px; max-height: 280px; overflow: auto; padding: 4px 0; }
      .bar { display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 2px 4px 4px 10px; border-bottom: 1px solid #e4e6eb; margin-bottom: 2px; }
      .bar span { font-size: 11px; font-weight: 600; color: #6b6f7b; }
      .close { all: unset; cursor: pointer; width: 22px; height: 22px; border-radius: 6px;
        display: inline-flex; align-items: center; justify-content: center; font-size: 16px;
        line-height: 1; color: #6b6f7b; }
      .close:hover, .close:focus-visible { background: #eef0f5; color: #1b1b1f; }
      .head { padding: 4px 10px; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #6b6f7b; }
      .item { padding: 6px 10px; cursor: pointer; }
      .item:hover, .item.on { background: #eef2ff; }
      .label { font-size: 11px; color: #6b6f7b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .value { white-space: pre-wrap; max-height: 3.9em; overflow: hidden; }
      .toast { padding: 6px 10px; background: #1b1b1f; color: #fff; border: 0; }
      .magic { all: unset; position: fixed; box-sizing: border-box; width: 36px; height: 36px;
        border-radius: 50%; display: none; align-items: center; justify-content: center;
        background: linear-gradient(135deg, #4f6bff, #8b3dff); color: #fff;
        border: 2px solid #fff; cursor: grab; touch-action: none; user-select: none;
        box-shadow: 0 0 0 1px rgba(0,0,0,.55), 0 4px 16px rgba(0,0,0,.35);
        transition: transform .12s, box-shadow .12s; }
      .magic:hover { transform: scale(1.08); }
      .magic:focus-visible { outline: 2px solid #9db3ff; outline-offset: 2px; }
      .magic.dragging { cursor: grabbing; transform: scale(1.12); transition: none;
        box-shadow: 0 0 0 1px rgba(0,0,0,.55), 0 8px 24px rgba(0,0,0,.4); }
      .magic svg { width: 18px; height: 18px; pointer-events: none; }
      .controls { position: fixed; width: 260px; padding: 4px 0 6px; }
      .controls .bar span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .controls .who { padding: 4px 10px 2px; font-size: 12px; color: #6b6f7b; }
      .controls .job { padding: 2px 10px 4px; font-weight: 600; overflow-wrap: anywhere; }
      .ctl-body { display: grid; gap: 2px; padding: 4px 4px 0; margin-top: 4px;
        border-top: 1px solid #e4e6eb; }
      .ctl { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 8px;
        padding: 6px 8px; border-radius: 6px; cursor: pointer; }
      .ctl:hover, .ctl:focus-visible { background: #eef0f5; }
      .ctl svg { width: 16px; height: 16px; flex: none; color: #2f5bea; }
      .ctl .grow { flex: 1; }
      .switch { position: relative; flex: none; width: 28px; height: 16px; border-radius: 8px;
        background: #c9ccd4; transition: background .15s; }
      .switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px;
        border-radius: 50%; background: #fff; transition: transform .15s; }
      .ctl[aria-checked="true"] .switch { background: #2f5bea; }
      .ctl[aria-checked="true"] .switch::after { transform: translateX(12px); }
      .ctl .state { font-size: 11px; color: #6b6f7b; }
      .controls .msg { padding: 4px 10px 0; font-size: 12px; color: #c62828; }
      .controls .msg:empty { display: none; }
      .controls .msg.ok { color: #1b7f3b; }
      .ctl[disabled] { cursor: default; opacity: .6; }
      .ctl[hidden] { display: none; }
      .ctl-body[hidden] { display: none; }
      .controls .state-line { padding: 2px 10px 0; font-size: 12px; color: #6b6f7b; }
      .controls .state-line:empty { display: none; }
      .ctl[disabled]:hover { background: none; }
      @media (prefers-color-scheme: dark) {
        .box { background: #232329; color: #ececf1; border-color: #3a3a44; }
        .tip button { color: #ececf1; background: #232329; border-color: #3a3a44; }
        .tip button:hover, .tip button:focus-visible { background: #33333c; }
        .tip button.main { color: #8ea8ff; }
        .item:hover, .item.on { background: #2e3350; }
        .label, .head, .bar span, .controls .who { color: #a0a3ad; }
        .bar { border-bottom-color: #3a3a44; }
        .close:hover, .close:focus-visible { background: #33333c; color: #ececf1; }
        .ctl:hover, .ctl:focus-visible { background: #33333c; }
        .ctl svg { color: #8ea8ff; }
        .switch { background: #4a4a55; }
        .ctl[aria-checked="true"] .switch { background: #5b7cff; }
        .ctl .state { color: #a0a3ad; }
        .ctl-body { border-top-color: #3a3a44; }
        .controls .msg { color: #ff8a80; }
        .controls .msg.ok { color: #7ddc9a; }
      }
    </style>
    <div class="box tip pw" part="pw">
      <button type="button" class="main" data-do="password" title="Type the profile's password" aria-label="Password">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14.5 8.5l2 2"/>
        </svg>
      </button>
    </div>
    <div class="box tip" part="tip">
      <button type="button" class="main" data-do="jd" title="JD: send to Tora Hand as the job description" aria-label="JD">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>
        </svg>
      </button>
      <button type="button" data-do="copy" title="Copy" aria-label="Copy">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>
        </svg>
      </button>
    </div>
    <div class="box list" part="list"></div>
    <div class="box toast" part="toast"></div>
    <div class="box controls" part="controls" role="dialog" aria-label="Tora Aider">
      <div class="bar">
        <span>Tora Aider</span>
      </div>
      <div class="job"></div>
      <div class="who"></div>
      <div class="state-line"></div>
      <div class="ctl-body done-body" hidden>
        <button type="button" class="ctl" data-do="dismiss">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18"/>
          </svg>
          Close
        </button>
      </div>
      <div class="ctl-body live-body">
        <button type="button" class="ctl" data-do="generate">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11l.9 2.1 2.1.9-2.1.9L12 17l-.9-2.1-2.1-.9 2.1-.9z"/>
          </svg>
          <span>Generate resume</span>
        </button>
        <button type="button" class="ctl" data-do="cover">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>
          </svg>
          <span>Generate cover letter</span>
        </button>
        <button type="button" class="ctl" data-do="upload-resume">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
          </svg>
          <span>Upload resume</span>
        </button>
        <button type="button" class="ctl" data-do="upload-cover">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
          </svg>
          <span>Upload cover letter</span>
        </button>
        <button type="button" class="ctl" data-do="questions">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 9a3 3 0 1 1 4 2.8c-.6.3-1 .9-1 1.6V14M12 17.5v.5"/><circle cx="12" cy="12" r="9.5"/>
          </svg>
          <span>Get questions</span>
        </button>
        <button type="button" class="ctl" data-do="answer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>
          </svg>
          <span>Answer the questions</span>
        </button>
        <button type="button" class="ctl" data-do="fill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>
          </svg>
          <span>Fill answers</span>
        </button>
        <button type="button" class="ctl" data-do="copy-html">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>
          </svg>
          <span>Copy HTML</span>
        </button>
        <button type="button" class="ctl" data-do="tips" role="switch" aria-checked="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/>
          </svg>
          <span class="grow">Helper tips</span>
          <span class="state">On</span>
          <span class="switch" aria-hidden="true"></span>
        </button>
        <button type="button" class="ctl" data-do="captcha" role="switch" aria-checked="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>
          </svg>
          <span class="grow">Captcha solver</span>
          <span class="state">Off</span>
          <span class="switch" aria-hidden="true"></span>
        </button>
        <button type="button" class="ctl" data-do="show">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
          </svg>
          Open in Tora Hand
        </button>
        <button type="button" class="ctl" data-do="sent">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>
          </svg>
          Sent
        </button>
        <button type="button" class="ctl" data-do="not-sent">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5"/><path d="m9 9 6 6M15 9l-6 6"/>
          </svg>
          Not sent
        </button>
      </div>
      <div class="msg" role="status"></div>
    </div>
    <button type="button" class="magic" part="magic" title="Tora Aider" aria-label="Tora Aider">
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M10 2.5 11.8 7.7 17 9.5l-5.2 1.8L10 16.5l-1.8-5.2L3 9.5l5.2-1.8zM18 13l.9 2.6 2.6.9-2.6.9L18 20l-.9-2.6-2.6-.9 2.6-.9zM18.5 2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>
      </svg>
    </button>`;const g=m.querySelector(".tip:not(.pw)"),v=m.querySelector(".pw"),i=m.querySelector(".list"),z=m.querySelector(".toast"),u=m.querySelector(".magic"),r=m.querySelector(".controls"),x=()=>{L.isConnected||(document.body??document.documentElement).append(L)},H=(e,t,o)=>{e.style.left=`${Math.max(4,t+window.scrollX)}px`,e.style.top=`${Math.max(4,o+window.scrollY)}px`};let te=null;function N(e,t){x(),z.textContent=e,z.style.display="block",H(z,t?.left??16,(t?.bottom??16)+6),clearTimeout(te),te=setTimeout(()=>z.style.display="none",2200)}const S="manual.helperTips";let D=!0;function F(e){D=e,e||(i.style.display="none");const t=r.querySelector('[data-do="tips"]');t.setAttribute("aria-checked",String(e)),t.querySelector(".state").textContent=e?"On":"Off"}try{chrome.storage.local.get(S).then(e=>F(e?.[S]!==!1),()=>{}),chrome.storage.onChanged.addListener((e,t)=>{t==="local"&&e[S]&&F(e[S].newValue!==!1)})}catch{}const $="manual.magicButton",V=36,k=8,we=4;let y={right:24,bottom:24};function T(){const e=n=>Math.max(k,n-V-k),t=Math.min(Math.max(k,y.right),e(window.innerWidth)),o=Math.min(Math.max(k,y.bottom),e(window.innerHeight));u.style.right=`${t}px`,u.style.bottom=`${o}px`,q()&&O()}const oe=e=>e&&Number.isFinite(e.right)&&Number.isFinite(e.bottom)?{right:e.right,bottom:e.bottom}:null;function me(){try{chrome.storage.local.set({[$]:y}).catch(()=>{})}catch{}}let d=null;u.addEventListener("pointerdown",e=>{if(e.button!==0)return;const t=u.getBoundingClientRect();d={id:e.pointerId,x:e.clientX,y:e.clientY,dx:e.clientX-t.left,dy:e.clientY-t.top,moved:!1},u.setPointerCapture(e.pointerId),e.preventDefault()}),u.addEventListener("pointermove",e=>{if(!d||e.pointerId!==d.id||!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<we)return;d.moved=!0,u.classList.add("dragging");const t=e.clientX-d.dx,o=e.clientY-d.dy;y={right:Math.round(window.innerWidth-t-V),bottom:Math.round(window.innerHeight-o-V)},T()});const ne=e=>{if(!d||e.pointerId!==d.id)return;const t=d.moved;d=null,u.classList.remove("dragging"),t?me():e.type==="pointerup"&&de()};u.addEventListener("pointerup",ne),u.addEventListener("pointercancel",ne),u.addEventListener("keydown",e=>{(e.key==="Enter"||e.key===" ")&&(e.preventDefault(),de())});const q=()=>r.style.display==="block";function O(){const e=u.getBoundingClientRect(),t=r.offsetWidth,o=r.offsetHeight,n=8,a=e.left+e.width/2>window.innerWidth/2,p=e.top+e.height/2>window.innerHeight/2,b=a?e.right-t:e.left,l=p?e.top-o-n:e.bottom+n,M=(B,A,E)=>Math.min(Math.max(k,B),A-E-k);r.style.left=`${M(b,window.innerWidth,t)}px`,r.style.top=`${M(l,window.innerHeight,o)}px`}function s(e,t=!1){const o=r.querySelector(".msg");o.textContent=e,o.title="",o.classList.toggle("ok",t),q()&&O()}const re={generate:{idle:"Generate resume",busy:"Writing resume\u2026",done:"Resume written"},cover:{idle:"Generate cover letter",busy:"Writing cover letter\u2026",done:"Cover letter written"},answer:{idle:"Answer the questions",busy:"Answering\u2026",done:"Questions answered"}},f=new Set,C={jd:!1,resume:!1,cover:!1,answers:!1},ye={generate:["jd","Send the JD first"],cover:["resume","Generate the resume first"],"upload-resume":["resume","Generate the resume first"],"upload-cover":["cover","Generate the cover letter first"],answer:["resume","Generate the resume first"],fill:["answers","Answer the questions first"]};function I(){for(const[e,[t,o]]of Object.entries(ye)){if(f.has(e))continue;const n=r.querySelector(`[data-do="${e}"]`);n.disabled=!C[t],n.title=C[t]?"":o}}async function ve(e){const t=re[e];if(f.has(e))return;f.add(e);const o=r.querySelector(`[data-do="${e}"]`);o.disabled=!0,o.querySelector("span").textContent=t.busy,s("");const n=await c({action:e});f.delete(e),o.disabled=!1,o.querySelector("span").textContent=t.idle,I(),n.ok?n.skipped?s(`Evaluation prompt: no \u2014 ${n.skipped}`):typeof n.count=="number"?s(`${n.count} answered`,!0):s(t.done,!0):s(n.error)}const se={"upload-resume":{kind:"resume",idle:"Upload resume",done:"Resume"},"upload-cover":{kind:"cover",idle:"Upload cover letter",done:"Cover letter"}};async function xe(e){const t=se[e];if(f.has(e))return;f.add(e);const o=r.querySelector(`[data-do="${e}"]`);o.disabled=!0,o.querySelector("span").textContent="Uploading\u2026",s("");const n=await c({action:"upload",kind:t.kind});f.delete(e),o.querySelector("span").textContent=t.idle,I();const a=n.format==="pdf"?"PDF":"DOCX";s(n.ok?`${t.done} ${a} uploaded: ${n.label}`:n.error,n.ok)}const ie={questions:{idle:"Get questions",busy:"Reading\u2026"},fill:{idle:"Fill answers",busy:"Filling\u2026"}};async function ke(e){const t=ie[e];if(f.has(e))return;f.add(e);const o=r.querySelector(`[data-do="${e}"]`);o.disabled=!0,o.querySelector("span").textContent=t.busy,s("");const n=await c({action:e});if(f.delete(e),o.querySelector("span").textContent=t.idle,o.disabled=!1,I(),!n.ok)return s(n.error);if(e==="questions")return s(n.count?`${n.count} questions sent`:"No questions found",!0);const a=n.missed??[],p=a.slice(0,3).map(b=>b.label.slice(0,40));a.length>3&&p.push(`+${a.length-3}`),s(`Filled ${n.filled}`+(a.length?` \xB7 not filled: ${p.join(", ")}`:""),n.filled>0),a.length&&(r.querySelector(".msg").title=a.map(b=>`${b.label}: ${b.why}`).join(`
`))}const W=r.querySelector('[data-do="captcha"]');function X(e){W.setAttribute("aria-checked",String(e)),W.querySelector(".state").textContent=e?"On":"Off"}async function ae(){f.size||s(""),r.style.display="block",O();const e=await c({action:"data"}),t=e.ok?[e.title,e.company].filter(Boolean).join(" \u2014 "):"";r.querySelector(".job").textContent=t||(e.ok?"":e.error),r.querySelector(".who").textContent=e.ok?(e.details??[]).find(o=>o.label==="Full name")?.value??"":"",Ce(e.ok&&e.done===!0,e.status),C.jd=e.ok&&e.hasJd===!0,C.resume=e.ok&&e.hasResume===!0,C.cover=e.ok&&e.hasCover===!0,C.answers=e.ok&&e.hasAnswers===!0,X(e.ok&&e.captchaSolve===!0),I(),q()&&O()}const le=()=>{r.style.display="none"};function Ce(e,t=""){r.querySelector(".live-body").hidden=e,r.querySelector(".done-body").hidden=!e,r.querySelector(".state-line").textContent=e?String(t??""):""}function de(){q()?le():ae()}r.addEventListener("click",async e=>{const t=e.target?.closest?.("[data-do]")?.dataset?.do;if(t==="show"){const o=await c({action:"show"});s(o.ok?"":o.error)}if(t==="dismiss"){const o=await c({action:"dismiss"});o.ok||s(o.error)}if(t==="sent"||t==="not-sent"){const o=await c({action:"show",finish:t});s(o.ok?"":o.error)}if(re[t]&&ve(t),se[t]&&xe(t),ie[t]&&ke(t),t==="copy-html"){const o=await c({action:"html"}),n=o.ok&&await ue(o.html);s(n?"HTML copied":o.error??"Couldn't copy",n)}if(t==="tips"){const o=!D;F(o);try{await chrome.storage.local.set({[S]:o})}catch{s("Tora Aider was reloaded: reload this page.")}}if(t==="captcha"){const o=W.getAttribute("aria-checked")!=="true";X(o);const n=await c({action:"captcha",solve:o});n.ok||(X(!o),s(n.error))}});async function ce(){const e=await c({action:"data"});u.style.display=e.ok?"flex":"none",e.ok?q()&&ae():le()}if(window.top===window){x(),T(),ce(),window.addEventListener("resize",T);try{chrome.storage.local.get($).then(e=>{y=oe(e?.[$])??y,T()},()=>{}),chrome.storage.onChanged.addListener((e,t)=>{const o=t==="local"?oe(e[$]?.newValue):null;o&&!d&&(y=o,T()),t==="local"&&e["manual.works"]&&ce()})}catch{}setInterval(x,2e3)}let G="",Y=null;const P=e=>e.composedPath().includes(L);document.addEventListener("mouseup",e=>{P(e)||setTimeout(()=>{const t=window.getSelection(),o=t?String(t).trim():"";if(o.length<3||!t.rangeCount){g.style.display="none";return}G=o;const n=Math.min(e.clientX+8,window.innerWidth-84),a=Math.min(e.clientY+12,window.innerHeight-40);Y={left:n,bottom:a+30},x(),g.style.display="flex",H(g,n,a)},0)}),document.addEventListener("mousedown",e=>{P(e)||(g.style.display="none")}),g.addEventListener("mousedown",e=>e.preventDefault());async function ue(e){try{return await navigator.clipboard.writeText(e),!0}catch{let t=!1;const o=n=>{n.stopImmediatePropagation(),n.preventDefault(),n.clipboardData.setData("text/plain",e),t=!0};window.addEventListener("copy",o,!0);try{return document.execCommand("copy")&&t}catch{return!1}finally{window.removeEventListener("copy",o,!0)}}}g.addEventListener("click",async e=>{const t=e.target?.closest?.("[data-do]")?.dataset?.do;if(!t||!G)return;if(g.style.display="none",t==="copy"){N(await ue(G)?"Copied":"Couldn't copy",Y);return}const o=await c({action:"jd",text:G});N(o.ok?"JD sent to Tora Hand":o.error,Y)});const Me=new Set(["","text","email","tel","url","search","number"]),Ee=e=>(e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement&&Me.has(e.type))&&!e.disabled&&!e.readOnly;let h=null,R=null,J=null;function pe(e,t){const o=Object.getPrototypeOf(e),n=Object.getOwnPropertyDescriptor(o,"value")?.set;n?n.call(e,t):e.value=t,e.dispatchEvent(new Event("input",{bubbles:!0})),e.dispatchEvent(new Event("change",{bubbles:!0}))}function fe(){i.style.display="none",J=h}const Le=500;let _=null,U=!1;function K(){clearTimeout(_),_=null}function he(){K(),_=setTimeout(()=>{_=null,U||(i.style.display="none")},Le)}i.addEventListener("mouseenter",()=>{U=!0,K()}),i.addEventListener("mouseleave",()=>{U=!1,he()}),i.addEventListener("mousedown",e=>e.preventDefault());function be(){if(!D||!h||!R||J===h)return;const e=h.value.trim().toLowerCase(),t=l=>!e||`${l.label}
${l.value}`.toLowerCase().includes(e),o=[["Profile",R.details??[]],["Answers",(R.answers??[]).map(l=>({label:l.question,value:l.answer}))]].map(([l,M])=>[l,M.filter(t)]).filter(([,l])=>l.length);if(i.replaceChildren(),!o.length){i.style.display="none";return}const n=document.createElement("div");n.className="bar";const a=document.createElement("span");a.textContent="Tora Aider";const p=document.createElement("button");p.type="button",p.className="close",p.title="Close (Esc)",p.setAttribute("aria-label","Close"),p.textContent="\xD7",p.addEventListener("mousedown",l=>{l.preventDefault(),fe()}),n.append(a,p),i.append(n);for(const[l,M]of o){const B=document.createElement("div");B.className="head",B.textContent=l,i.append(B);for(const A of M){const E=document.createElement("div");E.className="item";const Z=document.createElement("div");Z.className="label",Z.textContent=A.label;const ee=document.createElement("div");ee.className="value",ee.textContent=A.value,E.append(Z,ee),E.addEventListener("mousedown",Te=>{Te.preventDefault(),h&&pe(h,A.value),i.style.display="none"}),i.append(E)}}const b=h.getBoundingClientRect();x(),K(),i.style.display="block",i.style.width=`${Math.max(280,Math.min(480,b.width))}px`,H(i,b.left,b.bottom+4)}document.addEventListener("focusin",async e=>{const t=e.target;if(!Ee(t)||P(e)||!D)return;h=t,J=null;const o=await c({action:"data"});h===t&&(R=o.ok?o:null,be())}),document.addEventListener("input",e=>{e.target===h&&be()}),document.addEventListener("focusout",e=>{e.target===h&&he()});let w=null,j=null;const Se=e=>e instanceof HTMLInputElement&&e.type==="password"&&!e.disabled&&!e.readOnly;function ge(){if(!w)return;const e=w.getBoundingClientRect(),t=30,o=e.right+6+t<=window.innerWidth;x(),v.style.display="flex",H(v,o?e.right+6:e.right-t-4,e.top+(e.height-t)/2)}function Q(){clearTimeout(j),j=null,v.style.display="none"}document.addEventListener("focusin",e=>{const t=e.target;if(!P(e)){if(!Se(t)){w&&Q(),w=null;return}clearTimeout(j),w=t,ge()}}),document.addEventListener("focusout",e=>{e.target===w&&(clearTimeout(j),j=setTimeout(()=>{document.activeElement!==w&&Q()},300))}),window.addEventListener("resize",()=>{v.style.display!=="none"&&ge()}),v.addEventListener("mousedown",e=>e.preventDefault()),v.addEventListener("click",async()=>{const e=w;if(!e)return;const t=await c({action:"password"});if(!t.ok){N(t.error??"No password.",e.getBoundingClientRect());return}pe(e,t.password),e.focus()}),document.addEventListener("keydown",e=>{e.key==="Escape"&&(i.style.display!=="none"&&fe(),g.style.display="none",Q())})})();
