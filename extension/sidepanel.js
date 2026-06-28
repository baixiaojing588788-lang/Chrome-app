"use strict";
(function(){

  // ---------- 配置 ----------
  const STYLES = [
    {id:"magazine", nm:"杂志风", bg:"#ece7de", ac:"#e8682a", ink:"#2b2722"},
    {id:"xhs",      nm:"小红书", bg:"#fff6f2", ac:"#ff5a5f", ink:"#33302e"},
    {id:"morandi",  nm:"莫兰迪", bg:"#d7d1c7", ac:"#6f7f7b", ink:"#494640"},
    {id:"minimal",  nm:"极简",   bg:"#ffffff", ac:"#1a1a1a", ink:"#1a1a1a"},
  ];
  const SIZES = [
    {id:"portrait",  nm:"竖版", sub:"1080×1350", w:1080, h:1350},
    {id:"square",    nm:"方版", sub:"1080×1080", w:1080, h:1080},
    {id:"landscape", nm:"横版", sub:"1280×720",  w:1280, h:720},
  ];
  const state = { style:"magazine", count:1, size:"portrait" };
  const $ = id => document.getElementById(id);

  // ---------- 风格缩略图 ----------
  const stylesEl = $("styles");
  STYLES.forEach(s=>{
    const el=document.createElement("div");
    el.className="style-opt"+(s.id===state.style?" sel":"");
    el.dataset.id=s.id;
    el.innerHTML=`<div class="thumb" style="background:${s.bg}">
        <div class="t-tag" style="background:${s.ac}"></div>
        <div class="t-h" style="background:${s.ink}"></div>
        <div class="t-l" style="background:${s.ink}"></div>
        <div class="t-l short" style="background:${s.ac}"></div>
      </div><div class="nm">${s.nm}</div>`;
    el.onclick=()=>{state.style=s.id;[...stylesEl.children].forEach(c=>c.classList.toggle("sel",c.dataset.id===s.id));};
    stylesEl.appendChild(el);
  });

  // ---------- 张数 / 尺寸 ----------
  const countsEl=$("counts");
  [1,2,3,4].forEach(n=>{
    const p=document.createElement("div");
    p.className="pill"+(n===state.count?" sel":"");
    p.textContent=n; p.dataset.n=n;
    p.onclick=()=>{state.count=n;[...countsEl.children].forEach(c=>c.classList.toggle("sel",+c.dataset.n===n));};
    countsEl.appendChild(p);
  });
  const sizesEl=$("sizes");
  SIZES.forEach(z=>{
    const p=document.createElement("div");
    p.className="pill"+(z.id===state.size?" sel":"");
    p.innerHTML=`${z.nm}<small>${z.sub}</small>`; p.dataset.id=z.id;
    p.onclick=()=>{state.size=z.id;[...sizesEl.children].forEach(c=>c.classList.toggle("sel",c.dataset.id===z.id));};
    sizesEl.appendChild(p);
  });

  // ---------- AI 开关 ----------
  const aiToggle=$("aiToggle"), apiKey=$("apiKey");
  apiKey.value=localStorage.getItem("pc_key")||"";
  aiToggle.onchange=()=>apiKey.classList.toggle("hidden",!aiToggle.checked);
  apiKey.oninput=()=>localStorage.setItem("pc_key",apiKey.value.trim());

  // ---------- 接收右键带入的选中文字 ----------
  function applyPending(text){
    if(!text) return;
    $("text").value=text;
    const ta=$("text"); ta.focus(); ta.scrollTop=0;
  }
  if(window.chrome && chrome.storage && chrome.storage.session){
    chrome.storage.session.get(["pendingText"]).then(d=>{
      if(d && d.pendingText){ applyPending(d.pendingText); chrome.storage.session.remove("pendingText"); }
    }).catch(()=>{});
    chrome.storage.session.onChanged.addListener(ch=>{
      if(ch.pendingText && ch.pendingText.newValue){
        applyPending(ch.pendingText.newValue);
        chrome.storage.session.remove("pendingText");
      }
    });
  }

  // ---------- 文案设计：内置智能拆分 ----------
  function splitSentences(t){return t.split(/[\n。；;！!？?]+/).map(s=>s.trim()).filter(Boolean);}
  function pickEN(s){const m=s.match(/[A-Za-z][A-Za-z0-9 .+\-]{1,30}[A-Za-z0-9]/);return m?m[0].trim():"";}
  function splitPoint(s){
    const m=s.match(/^(.{2,12}?)[，,：:、\-—\s]+(.+)$/);
    if(m && m[2].length>4) return {title:m[1].trim(), desc:m[2].trim()};
    return {title:s.slice(0,10).trim(), desc:s};
  }
  function localDesign(raw,count){
    const lines=raw.split(/\n+/).map(s=>s.trim()).filter(Boolean);
    let headSrc, rest;
    if(lines.length>=2){ headSrc=lines[0]; rest=lines.slice(1); }
    else { const ss=splitSentences(raw); headSrc=ss[0]||"未命名"; rest=ss.slice(1); }
    let pts=[];
    rest.forEach(r=>splitSentences(r).forEach(s=>{ if(s) pts.push(splitPoint(s)); }));
    if(!pts.length) pts=[{title:"要点",desc:headSrc}];
    pts=pts.slice(0,4);
    const en=pickEN(headSrc);
    const titleCN=en?headSrc.replace(en,"").replace(/什么是|是什么|[:：]/g,"").trim()||"什么是":headSrc.slice(0,12);
    const sub=pts[0]?`${pts[0].title} · 一看就懂的概念卡`:"";
    return {
      no:"No. 01", course:"Pretty Card",
      tag:"CONCEPT", titleCN:titleCN||headSrc.slice(0,8), titleEN:en,
      subtitle:sub, points:pts,
      brand:(en||titleCN||"Card"), meta:"由 pretty-card 生成<br>文字 → 视觉卡片"
    };
  }

  // ---------- 文案设计：可选 Claude 直连 ----------
  async function claudeDesign(raw){
    const key=apiKey.value.trim();
    if(!key) throw new Error("未填写 API Key");
    const sys="你是中文视觉卡片文案设计师。把用户文本提炼成卡片字段，只返回 JSON（不要解释、不要 markdown 代码块）。"
      +"字段：no(如 No. 01), course(短栏目名), tag(英文小标签如 CONCEPT/TIPS), titleCN(中文主标题,≤12字),"
      +"titleEN(可选英文术语,无则空串), subtitle(一句话副标题), points(2-4个,每个 {title:≤10字, desc:≤30字}),"
      +"brand(品牌词), meta(底部两行,用<br>分隔)。";
    const res=await fetch("https://api.anthropic.com/v1/messages",{
      method:"POST",
      headers:{"content-type":"application/json","x-api-key":key,
        "anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
      body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:1024,system:sys,messages:[{role:"user",content:raw}]})
    });
    if(!res.ok){throw new Error("API "+res.status+"："+(await res.text()).slice(0,120));}
    const data=await res.json();
    let txt=(data.content&&data.content[0]&&data.content[0].text||"").trim();
    txt=txt.replace(/^```json\s*/i,"").replace(/^```\s*/,"").replace(/```$/,"").trim();
    const obj=JSON.parse(txt);
    obj.points=(obj.points||[]).slice(0,4);
    return obj;
  }

  // ---------- 构建卡片 DOM ----------
  function esc(s){return String(s==null?"":s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));}
  function buildCard(c, mode, idx){
    const el=document.createElement("div");
    el.className="pc"; el.dataset.style=state.style; el.dataset.size=state.size;
    const head=`<div class="pc-top"><div class="pc-no">${esc(c.no)}</div><div class="pc-course">${esc(c.course)}</div></div>`;
    const foot=`<div class="pc-foot"><div class="pc-brand">${esc(c.brand)}<span>·</span></div><div class="pc-meta">${c.meta||""}</div></div>`;
    if(mode==="point"){
      const p=c.points[idx];
      el.innerHTML=head+`<div class="pc-detail"><span class="pc-tag">POINT ${idx+1}</span>
           <div class="big">${esc(p.title)}</div>
           <div class="pc-sub" style="margin-top:28px">${esc(p.desc)}</div></div>`+foot;
    }else{
      const pts=c.points.map((p,i)=>`<div class="pc-pt"><div class="pc-idx">${i+1}</div>
        <div><div class="pc-ptt">${esc(p.title)}</div><div class="pc-ptd">${esc(p.desc)}</div></div></div>`).join("");
      const enLine=c.titleEN?`<br><span class="en">${esc(c.titleEN)}</span>`:"";
      el.innerHTML=head+`<div class="pc-tb"><span class="pc-tag">${esc(c.tag)}</span>
           <h1 class="pc-h">${esc(c.titleCN)}${enLine}</h1>
           <div class="pc-sub">${esc(c.subtitle)}</div></div>
         <div class="pc-points">${pts}</div>`+foot;
    }
    return el;
  }
  function planCards(c,count){
    const plan=[{mode:"cover"}];
    for(let i=0;i<c.points.length && plan.length<count;i++) plan.push({mode:"point",idx:i});
    while(plan.length<count) plan.push({mode:"cover"});
    return plan.slice(0,count);
  }

  // ---------- 导出 ----------
  const stage=$("stage");
  async function renderPng(node){
    const size=SIZES.find(z=>z.id===state.size);
    const job=window.htmlToImage.toPng(node,{width:size.w,height:size.h,pixelRatio:2,skipFonts:true,style:{margin:"0"}});
    const guard=new Promise((_,rej)=>setTimeout(()=>rej(new Error("渲染超时，请重试")),15000));
    return await Promise.race([job,guard]);
  }

  // ---------- 主流程 ----------
  const go=$("go"), res=$("res");
  go.onclick=async ()=>{
    const raw=$("text").value.trim();
    if(!raw){ res.innerHTML=`<div class="res-empty">⚠️ 先输入一段文字</div>`; return; }
    go.disabled=true;
    res.innerHTML=`<div class="spinner"></div><div class="loading-txt">正在设计文案、排版渲染…</div>`;
    try{
      await (document.fonts?document.fonts.ready:Promise.resolve());
      let content;
      if(aiToggle.checked){
        try{ content=await claudeDesign(raw); }
        catch(e){ content=localDesign(raw,state.count);
          setTimeout(()=>{const lt=res.querySelector(".loading-txt"); if(lt) lt.textContent="Claude 失败，改用内置排版："+e.message;},0); }
      }else{ content=localDesign(raw,state.count); }
      if(!content.points||!content.points.length) content.points=localDesign(raw,state.count).points;

      const plan=planCards(content,state.count);
      const pngs=[];
      for(const step of plan){
        const node=buildCard(content, step.mode, step.idx);
        stage.appendChild(node);
        await new Promise(r=>setTimeout(r,30));
        const url=await renderPng(node);
        pngs.push(url);
        stage.removeChild(node);
      }
      showResults(pngs);
    }catch(err){
      res.innerHTML=`<div class="res-empty">❌ 生成失败：${esc(err.message)}</div>`;
    }finally{ go.disabled=false; }
  };

  function showResults(pngs){
    const thumbs=pngs.map((u,i)=>`<img src="${u}" class="${i===0?'active':''}" data-i="${i}">`).join("");
    const multi=pngs.length>1;
    res.innerHTML=`<div class="res-show" id="show">
        <div class="preview-box"><img id="bigPrev" src="${pngs[0]}"></div>
        ${multi?`<div class="thumbs">${thumbs}</div>`:""}
        <div class="dl-row">
          <button class="dl-btn" id="dlOne">下载本张</button>
          ${multi?`<button class="dl-btn ghost" id="dlAll">下载全部</button>`:""}
        </div>
      </div>`;
    const show=$("show");
    requestAnimationFrame(()=>requestAnimationFrame(()=>show.classList.add("in")));
    let sel=0; const big=$("bigPrev");
    res.querySelectorAll(".thumbs img").forEach(im=>{
      im.onclick=()=>{ sel=+im.dataset.i; big.src=pngs[sel];
        res.querySelectorAll(".thumbs img").forEach(x=>x.classList.toggle("active",+x.dataset.i===sel)); };
    });
    const fname=i=>`pretty-card-${state.style}-${state.size}-${i+1}.png`;
    function dl(url,name){const a=document.createElement("a");a.href=url;a.download=name;a.click();}
    $("dlOne").onclick=()=>dl(pngs[sel],fname(sel));
    if(multi) $("dlAll").onclick=()=>pngs.forEach((u,i)=>setTimeout(()=>dl(u,fname(i)),i*250));
  }

})();
