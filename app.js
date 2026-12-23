
/* ============ 数据 & 状态 ============ */
/* 站点资源需 sharecode 鉴权：微信 webview 首次打开若 URL 被重写成无 sharecode，
   刷新/二次进入会 403「链接不完整」。所有 replaceState 必须保留 sharecode。 */
function withSC(url){
  try{
    let sc=new URLSearchParams(location.search).get('sharecode');
    /* 微信 webview 首次可能把 URL 里的 sharecode 规范化掉；一旦丢过一次，
       location.search 就再也读不到。用 sessionStorage 固化，保证每个 replaceState 都能补回。 */
    if(sc){ try{ sessionStorage.setItem('__sc',sc); }catch(e){} }
    if(!sc){ try{ sc=sessionStorage.getItem('__sc')||''; }catch(e){} }
    if(!sc) return url;
    const u=new URL(url||location.href,location.href);
    if(!u.searchParams.has('sharecode')) u.searchParams.set('sharecode',sc);
    return u.pathname+u.search+(u.hash||'');
  }catch(e){ return url; }
}
/* 12-17 s：微信 webview 不再用 history API 同步页签/筛选。
   微信会把 replaceState 也当成一次导航，进而弹出底部前进后退工具栏；
   这里改成 sessionStorage 记忆，刷新/二次进入仍可恢复，分享则走显式复制。 */
const IS_WX=/MicroMessenger/i.test(navigator.userAgent||'');
/* 12-19 兜底：微信下站内各处已不再写 history（setRoute/applyUrl/启动对齐都已按 IS_WX 跳过），
   这里再把 pushState/replaceState 置为 no-op，防止以后新增代码漏判，导致微信底部弹出前进/后退栏。 */
if(IS_WX && window.history){ try{ history.pushState=function(){}; history.replaceState=function(){}; }catch(e){} }
/* 12-21 说明：hideToolbar 只对企业微信有效，普通公众号/iOS 微信调用报「方法无效」，已移除。
   iOS 微信底部前进后退栏由 webview 的浏览历史触发，官方没有隐藏接口；页面侧能做的只有「不产生历史记录」（上面已做）。
   下面保留一个 ?histdiag=1 诊断浮层：默认不启用，打开链接时加该参数才显示，用来核对 history.length / 视口高度 / 是否发生 history 调用。 */
(function(){
  try{
    if(!/[?&]histdiag=1/.test(location.search)) return;
    var calls=[], hchg=0, pop=0, h0=0, t0=Date.now();
    ['pushState','replaceState'].forEach(function(k){
      var f=history[k];
      try{ history[k]=function(){ calls.push(k+'@'+(Date.now()-t0)); try{ return f.apply(this,arguments); }catch(e){} }; }catch(e){}
    });
    window.addEventListener('hashchange',function(){ hchg++; });
    window.addEventListener('popstate',function(){ pop++; });
    function render(){
      var d=document.getElementById('__histdiag');
      if(!d){
        d=document.createElement('div'); d.id='__histdiag';
        d.style.cssText='position:fixed;left:0;top:0;right:0;z-index:2147483647;background:#fff;color:#111;font:12px/1.45 ui-monospace,Menlo,monospace;padding:6px 8px;white-space:pre-wrap;word-break:break-all;border-bottom:2px solid #e33;box-shadow:0 2px 8px rgba(0,0,0,.2)';
        (document.body||document.documentElement).appendChild(d);
        h0=window.innerHeight;
      }
      d.textContent=[
        'DIAG WX='+IS_WX+' len='+history.length+' state='+(history.state?JSON.stringify(history.state):'-'),
        'h0='+h0+' hNow='+window.innerHeight+' vv='+(window.visualViewport?Math.round(window.visualViewport.height):'-')+' sh='+document.documentElement.scrollHeight,
        'calls='+(calls.length?calls.join(','):'0')+' hash='+hchg+' pop='+pop,
        'ref='+(document.referrer||'-'),
        'url='+location.href
      ].join('\n');
    }
    var tick=setInterval(render,250);
    setTimeout(function(){ clearInterval(tick); render(); },12000);
    document.addEventListener('DOMContentLoaded',render);
  }catch(e){}
})();
const SS={
  get(k){ try{ return sessionStorage.getItem(k); }catch(e){ return null; } },
  set(k,v){ try{ sessionStorage.setItem(k,String(v)); }catch(e){} }
};
function setRoute(name,yearHash){
  if(IS_WX){
    SS.set('__tab',name);
    if(yearHash) SS.set('__year',String(yearHash).replace(/^year-/,''));
    return;
  }
  const url=yearHash?withSC('#'+yearHash):withSC('#'+name);
  try{ history.replaceState({tab:name},'',url); }catch(e){}
}
const GROUPS=['全部','主食','菜肴','甜点','酒饮'];
/* 胃口/方式图标统一用 Emoji：与猫头鹰棚屋、国旗、成就贴纸等全站图标保持同一风格 */
const GEMOJI={'主食':'🍚','菜肴':'🍲','甜点':'🍰','酒饮':'🍷'};
function gIcon(g){ return GEMOJI[g]||''; }
/* 拓展领域：卡片头 badge 用 emoji 代替原来的领域首字（覆盖 PATH2.explore + 四胃口各分组） */
const DOM_EMOJI={
  '音乐':'🎵','美术 · 艺术史':'🎨','经济学':'📊','科学 · 自然':'🔬','心理 · 进阶':'🧠',
  '历史 · 读懂来处':'🏛️','哲学 · 追问本质':'🦉','社会与性别 · 看见结构':'⚖️','写作与审美 · 把感受变成文字':'✍️',
  '俄国文学 · 灵魂的重量':'🇷🇺','法国文学 · 人间的镜子':'🇫🇷','拉美文学 · 神话揉进现实':'🌎','日本文学 · 物哀与克制':'🇯🇵','华语文学 · 故土与时代':'🇨🇳','反乌托邦 · 时代的寓言':'👁️',
  '爱情 · 心动的模样':'💗','友情 · 并肩的人':'🤝','悬疑 · 烧脑之夜':'🔎','治愈 · 温柔的陪伴':'🫖','成长 · 她们的故事':'🌱','科幻 · 想象力的边界':'🚀',
  '魔法世界 · 哈利波特':'🪄','英文经典 · 一晚一本':'📖','轻英文 · 睡前读物':'🌙'
};
/* 国家文学 badge 用内嵌小旗子，避免 Windows 把旗帜 emoji 显示成 RU/FR/JP 字母 */
const DOM_FLAG={'俄国文学 · 灵魂的重量':'ru','法国文学 · 人间的镜子':'fr','日本文学 · 物哀与克制':'jp','华语文学 · 故土与时代':'cn'};
/* 胃口小标记：按书名取 books.json 里的 g（主食/菜肴/甜点/酒饮），用于「正在读」等处。数据驱动，无 g 则不显示。 */
function appetiteTag(title){
  const b=(ALL||[]).find(x=>x.t===title); const g=b&&b.g;
  return (g&&GEMOJI[g])?`<span class="apt-tag">${gIcon(g)} ${g}</span>`:'';
}
const SEASONS=['全部','春','夏','秋','冬','四季皆宜'];
const STATES=['全部','未读','已读'];
const LS_KEY='whatToRead_saved_v1', LS_KEY_C='whatToRead_cancelled_v1';
let ALL=[], RATINGS={}, DOTS=null, MONTHLY=[], READPATH=[], PATH2=null, DAILY={}, CAT_QUOTES=[], MARK_COUNT={}, APPETITE=null, CATFUN=null, RHYTHM=null, READ_TIME={}, BOOK_FINISH={}, COVER_DIMS={}, READ_PROGRESS={}, REC_WORDS={}, READ_NOW=[], AUDIO_NOW=[], ACH={}, ACH_STAMPS=[], ACH_LINES=[], BOOK_MONTH_REAL={books:{}}, THREE_Q=null, INSIGHT_EXTRAS=null, pathPane='continue', _hnTimer=null;
/* 划线词表：词云、国别抽屉共用一份，均从 CAT_QUOTES 现算 */
const KW_WORDS=['自己','世界','家','爱','光','生活','痛苦','雨','时间','幸福','希望','海','死亡','自由','战争','孩子','母亲','父亲','失去','孤独','命运','时代','社会','真实','内心','灵魂','记忆','温柔','平静','成长','人生','春天','夏天','秋天','冬天','夜晚','故事'];
/* 某国的划线高频词 + 一句代表原句（全部现算，随数据更新）。供地图国家抽屉用。 */
function nationQuoteSummary(n){
  const nationOf={}; ALL.forEach(b=>{ if(b.t&&b.n) nationOf[b.t]=b.n; });
  const w={}, lines=[];
  (CAT_QUOTES||[]).forEach(x=>{
    if(nationOf[x.b]!==n) return;
    KW_WORDS.forEach(k=>{ if((x.t||'').indexOf(k)>=0) w[k]=(w[k]||0)+1; });
    if(x.t) lines.push({t:x.t,b:x.b});
  });
  const top=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const key=top[0]?top[0][0]:'';
  /* 摘这句的理由：它含这个国家被划得最多的那个词；优先挑完整、含该词的句子 */
  const cands=lines.filter(x=>x.t.length>=16&&x.t.length<=60);
  const hit=cands.filter(x=>key&&x.t.indexOf(key)>=0).sort((a,b)=>b.t.length-a.t.length);
  const pick=hit[0]||cands.sort((a,b)=>b.t.length-a.t.length)[0]||lines[0]||null;
  return {top,total:lines.length,quote:pick?pick.t.slice(0,58):'',quoteBook:pick?pick.b:'',quoteKey:key};
}
/* 成就页两条时间轴的分类筛选状态；只重绘对应的时间轴，不重算整页数据 */
const TL_FILTER={owl:'all',trophy:'all',trophySub:'all'}, TL_RENDER={};
const ROOM_SCROLL={};  /* 每个房间记住展开前的滚动位置 */
/* 手风琴：高度与滚动共用同一条曲线/时长，边撑边滚，消除「先展开完再滚」的串行感 */
function bezierEase(x1,y1,x2,y2){
  const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx;
  const cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
  const sx=t=>((ax*t+bx)*t+cx)*t, sy=t=>((ay*t+by)*t+cy)*t, dx=t=>(3*ax*t+2*bx)*t+cx;
  return x=>{
    if(x<=0) return 0; if(x>=1) return 1;
    let t=x;
    for(let i=0;i<6;i++){ const d=dx(t); if(Math.abs(d)<1e-6) break; t=Math.max(0,Math.min(1,t-(sx(t)-x)/d)); }
    return sy(t);
  };
}
const ROOM_EASE=bezierEase(.22,1,.36,1);
/* 导读风琴用更缓的曲线：起步不猛冲，收起能一路平滑回到原位 */
const ACC_EASE=bezierEase(.4,0,.2,1);
const ROOM_DUR=420;
let ROOM_RAF=0;
/* rAF 补间滚动：getTarget 每帧重测，兼容「开一个关另一个」时布局漂移 */
function roomScrollTo(getTarget,ease=ROOM_EASE,dur=ROOM_DUR){
  cancelAnimationFrame(ROOM_RAF);
  const y0=window.scrollY, t0=performance.now();
  const step=now=>{
    const p=Math.min(1,(now-t0)/dur), e=ease(p);
    window.scrollTo({top:y0+(getTarget()-y0)*e,behavior:'instant'});
    if(p<1) ROOM_RAF=requestAnimationFrame(step);
  };
  ROOM_RAF=requestAnimationFrame(step);
}
/* 收起房间：从当前高度对称收回 0（420ms 回弹），保证展开/收起同一条曲线 */
function collapseRoom(room){
  const body=room.querySelector('.room-body'); if(!body) return;
  body.style.maxHeight=body.scrollHeight+'px'; void body.offsetHeight; body.style.maxHeight='0px';
  clearTimeout(room._animT);
}
function toggleRoom(id){
  const room=document.getElementById(id); if(!room) return;
  const open=!room.classList.contains('open');
  const hd=room.querySelector('.room-hd'); if(!hd) return;
  const body=room.querySelector('.room-body');
  /* 展开前记下当前位置，供收起时原样送回 */
  if(open) ROOM_SCROLL[id]=window.scrollY;
  /* 手风琴：开一个必关另一个 */
  if(open) document.querySelectorAll('.room.open').forEach(r=>{
    if(r===room) return;
    collapseRoom(r);
    r.classList.remove('open');
    const other=r.querySelector('.room-hd'); if(other) other.setAttribute('aria-expanded','false');
  });
  /* 先量真实内容高度（此时尚未 open，scrollHeight 即完整高度），再加类、从 0 撑开 */
  const fullH=open?body.scrollHeight:0;
  room.classList.toggle('open',open);
  hd.setAttribute('aria-expanded',open?'true':'false');
  clearTimeout(room._animT);
  if(open){
    body.style.maxHeight='0px'; void body.offsetHeight; body.style.maxHeight=fullH+'px';
    /* 边撑边滚：滚动与高度动画同步；每帧重测头卡的文档位置以补偿布局漂移 */
    roomScrollTo(()=>hd.getBoundingClientRect().top+window.scrollY);
    room._animT=setTimeout(()=>{ if(room.classList.contains('open')) body.style.maxHeight='none'; },ROOM_DUR+10);
  }else{
    const y=(typeof ROOM_SCROLL[id]==='number')?ROOM_SCROLL[id]:0;
    collapseRoom(room);
    /* 边收边滚回展开前位置，同一条曲线同一时长 */
    roomScrollTo(()=>y);
  }
}
function setTlFilter(kind,val){
  if(!(kind in TL_FILTER)) return;
  /* 无「全部」按钮；再点一次已选项即可取消筛选回到 all */
  TL_FILTER[kind]=(TL_FILTER[kind]===val)?'all':val;
  if(kind==='trophy') TL_FILTER.trophySub='all';
  if(kind==='trophySub'){ if(TL_RENDER.trophy) TL_RENDER.trophy(); }
  else if(TL_RENDER[kind]) TL_RENDER[kind]();
}
const CH_EMOJI={'美食打卡':'🍜','我的书架':'📚','猫猫日记':'🐾','环游世界':'🌍'};

/* ============ 阅读速度 / 推荐书预计时长：全部现算，数字不写死 ============
   速度用已读书 w/rt 的【中位数】（mean 会被 rt 失真的书拉飞，绝不用）；
   有真实字数才算时长，没字数宁可不显示，不编造。 */
let _READ_SPEED=null, _spd=null, _recWordN=0, _recTotalH=0, _recMedW=0, _recMedH=0;
/* 性格坐标视图：全部总图 / 按胃口拆（切换后由 qcSwitch 改 DOM，重渲染时按此值还原） */
let _qcView='all';
function qcSwitch(m){
  _qcView=m;
  const w=document.querySelector('.qc-wrap'); if(!w) return;
  w.querySelectorAll('.qc-seg button').forEach(b=>b.classList.toggle('on',b.dataset.qcv===m));
  w.querySelectorAll('.qc-pane').forEach(v=>v.style.display=(v.dataset.qcp===m)?'':'none');
}
function readSpeed(){
  if(_READ_SPEED) return _READ_SPEED;
  const src=ALL.filter(b=>b.r===1&&b.w&&b.rt&&!b.audio&&b.lang!=='en');
  /* 逐书速度明细（供手绘速度卡按火候档位弹抽屉）：口径必须与下面中位数完全一致 */
  const detail=src.map(b=>({t:b.t,i:b.i,w:b.w,rt:b.rt,v:Math.round(b.w/b.rt*60)}))
                  .sort((a,b)=>a.v-b.v);
  const sp=src.map(b=>b.w/b.rt*60).sort((a,b)=>a-b);
  const mid=arr=>{const n=arr.length;return n?((n%2)?arr[(n-1)/2]:(arr[n/2-1]+arr[n/2])/2):0;};
  _READ_SPEED={median:Math.round(mid(sp)),p25:Math.round(mid(sp.slice(0,Math.floor(sp.length/2)))),p75:Math.round(mid(sp.slice(Math.ceil(sp.length/2)))),n:sp.length,detail};
  return _READ_SPEED;
}
/* 常规主题的阅读速度仪表盘：与手绘烤箱同一份数据、不同画法。
   半环四段（小火→大火）用四季明度阶，指针指中位数，点弧弹速度抽屉。 */
function speedGaugeNative(){
  const s=readSpeed();
  const med=s.median||0, VMIN=250, VMAX=1000;
  const W=400, H=162, cx=200, cy=145, R=115, ri=82;
  const clamp=v=>Math.max(VMIN,Math.min(VMAX,v));
  const A=v=>-180+(clamp(v)-VMIN)/(VMAX-VMIN)*180;   /* 半环：左 180°→右 0° */
  const pol=(r,d)=>[cx+r*Math.cos(d*Math.PI/180),cy+r*Math.sin(d*Math.PI/180)];
  const arc=(r0,r1,a0,a1)=>{ const p0=pol(r1,a0),p1=pol(r1,a1),q0=pol(r0,a1),q1=pol(r0,a0);
    return `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${r1} ${r1} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L${q0[0].toFixed(1)} ${q0[1].toFixed(1)} A${r0} ${r0} 0 0 0 ${q1[0].toFixed(1)} ${q1[1].toFixed(1)} Z`; };
  const TIERS=[['小火',250,437,'var(--hc1)'],['中火',437,625,'var(--hc2)'],
               ['中大火',625,812,'var(--hc3)'],['大火',812,1000,'var(--accent)']];
  const segs=TIERS.map(([nm,lo,hi,col])=>{ const a0=A(lo),a1=A(hi);
    return `<g class="sg-seg" role="button" tabindex="0" data-speed-tier="${nm}" onclick="openSpeedDrawer('${nm}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openSpeedDrawer('${nm}')}">`
      +`<title>${nm} ${lo}–${hi} 字/分 · 点开看书单</title>`
      +`<path d="${arc(ri,R,a0+.6,a1-.6)}" fill="${col}"/>`
      +`</g>`; }).join('');
  const ticks=[250,500,750,1000].map(v=>{ const a=A(v),p=pol(R+14,a),t=pol(R+24,a);
    return `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${t[0].toFixed(1)}" y2="${t[1].toFixed(1)}" stroke="var(--faint)" stroke-width="1"/>`
      +`<text x="${pol(R+34,a)[0].toFixed(1)}" y="${pol(R+34,a)[1].toFixed(1)}" text-anchor="middle" dominant-baseline="middle" class="sg-tick">${v}</text>`; }).join('');
  const na=A(med);
  /* 纯小三角：贴在弧内缘，尖朝外，不要长杆、不碰中心数字 */
  const pTip=pol(ri-3,na), pL=pol(ri-12,na-6), pR=pol(ri-12,na+6);
  const needle=`<path d="M${pTip[0].toFixed(1)} ${pTip[1].toFixed(1)} L${pL[0].toFixed(1)} ${pL[1].toFixed(1)} L${pR[0].toFixed(1)} ${pR[1].toFixed(1)} Z" fill="var(--accent-d)"/>`;
  return `<div class="sp-gauge"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="阅读速度仪表盘：中位数 ${med} 字/分，四段火候">`
    +segs+ticks+needle
    +`<text x="${cx}" y="${cy-24}" text-anchor="middle" class="sg-num">${med}</text>`
    +`<text x="${cx}" y="${cy-6}" text-anchor="middle" class="sg-unit">字/分 · 中位数</text>`
    +`</svg></div>`;
}
function fillSpeedGauge(){
  const host=document.getElementById('speedHost');
  if(host&&!document.body.classList.contains('hand')&&!host.dataset.mcId) host.innerHTML=speedGaugeNative();
}
function recHours(t){
  const w=REC_WORDS[t]&&REC_WORDS[t].words;
  if(!w) return '';
  const v=readSpeed();
  return w/v.median/60;
}
function recHoursTag(t){
  const h=recHours(t);
  if(!h) return '';
  return `<span class="rec-h">约 ${h<1?Math.round(h*60)+' 分':Math.round(h)+' 小时'}</span>`;
}
let _catPool=[], _catLast='', _catFirst=true, _quoteDeck=[], _quoteCursor=0, _insightCursor=0;
let curMon=null, curYear=null;
/* 选书默认：状态「未读」在前且选中，季节默认当前季（当前季在初始化数据加载后设置，避开 JIEQI_MD 的 TDZ） */
let st={g:'全部',s:'全部',t:'未读'};
let saved=new Set(), cancelled=new Set();
let results=[], picked=null, query='', pickMode='draw', cloudType='cat';
let catFilter='';  /* 书架一级分类筛选（中图大类），点分类条真正过滤书架 */
let catSub='';      /* 二级细分筛选（仅文学有），一级切走时清空 */
/* 角标显示用最细一级：文学有二级就显示二级名，其余显示一级名 */
function topicLeaf(b){ const [l1,l2]=topicPair(b); return l2||l1; }

/* 图片模式：每次打开询问用户网络（WiFi 有图 / 移动数据无图），本次有效，不持久化 */
let liteMode=false;
function applyImgMode(){
  document.body.classList.toggle('lite',liteMode);
  if(liteMode){ closeAchLine(); const ab=document.getElementById('achLineBody'); if(ab) ab.innerHTML=''; }  /* 切无图时关掉明信片与详情，清掉残留图片节点 */
  const el=document.getElementById('imgmode');
  if(el){ el.classList.toggle('lite',liteMode); el.querySelector('.im-txt').textContent=liteMode?'无图':'有图'; }
}
function toggleImgMode(){
  liteMode=!liteMode;
  applyImgMode();
  refreshAllViews();
  toast(liteMode?'已切换无图模式，更省流量':'已切换有图模式');
}
/* 统一封面：有图返回 img，无图返回纯文字色块（不发图片请求） */
function coverHTML(b,cls,extra){
  if(liteMode){
    const cat=topicLeaf(b)||'';
    const tc=cls==='pick-cover'?'tc-pick':cls==='tier-cover'?'tc-tier':cls==='nb-cover'?'tc-nbook':cls==='mbook-cover'?'tc-mbook':'';
    const inner=cls==='nb-cover'?`<span class="tc-t">${esc(b.t.slice(0,4))}</span>`:`<span class="tc-t">${esc(b.t)}</span>${cat?`<span class="tc-genre">${esc(cat)}</span>`:''}`;
    return `<div class="txtcover ${tc}" ${extra||''}>${inner}</div>`;
  }
  /* 真实宽高做占位：浏览器据此提前算出比例，图片加载前后高度不变，避免瀑布流抽搐 */
  const dim=COVER_DIMS[b.i];
  const dimAttr=(dim&&dim[0]&&dim[1])?` width="${dim[0]}" height="${dim[1]}"`:'';
  if(cls==='nb-cover') return `<img src="${esc(b.c)}" alt="" loading="lazy" decoding="async"${dimAttr} ${extra||''}>`;
  return `<img class="${cls}" src="${esc(b.c)}" alt="${esc(b.t)}" loading="lazy" decoding="async"${dimAttr} onerror="this.classList.add('ph');this.removeAttribute('src');this.textContent='封面加载失败'" ${extra||''}>`;
}

var _sc=new URLSearchParams(location.search).get('sharecode');
function isRead(b){ return (b.r===1 && !cancelled.has(b.i)) || saved.has(b.i); }
/* 按节气判定季节：立春~立夏=春，立夏~立秋=夏，立秋~立冬=秋，立冬~立春=冬。
   节气日期每年浮动约1天，用常用近似日(2/4 5/5 8/7 11/7)；优先读节气表，缺失则用近似。 */
const JIEQI_MD={'立春':'2-4','立夏':'5-5','立秋':'8-7','立冬':'11-7'};
function seasonOfMonth(){
  const now=new Date(), m=now.getMonth()+1, d=now.getDate(), key=m+'-'+String(d).padStart(2,'0');
  const jj=(typeof RHYTHM!=='undefined'&&RHYTHM&&RHYTHM.jieqi)||JIEQI_MD;
  const md=s=>{const p=(s||'').split('-');return (+p[0])*100+(+p[1]);};
  const cur=md(key), L=md(jj['立秋']), D=md(jj['立冬']), C=md(jj['立春']), X=md(jj['立夏']);
  if(cur>=D || cur<C) return '冬';
  if(cur>=C && cur<X) return '春';
  if(cur>=X && cur<L) return '夏';
  return '秋';
}
/* 距下一个节气的天数文案（如「秋末 · 距立冬 15 天」） */
function jieqiCountdown(){
  const now=new Date(), y=now.getFullYear();
  const jj=(typeof RHYTHM!=='undefined'&&RHYTHM&&RHYTHM.jieqi)||JIEQI_MD;
  const names=['立春','立夏','立秋','立冬'];
  const next=names.map(n=>{const p=jj[n].split('-');return {n,t:new Date(y,+p[0]-1,+p[1])};})
    .filter(x=>x.t>now).sort((a,b)=>a.t-b.t)[0]||{n:'立春',t:new Date(y+1,1,4)};
  const days=Math.ceil((next.t-now)/86400000);
  return {name:next.n,days};
}
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function mainCat(c){ return c ? String(c).split('-')[0] : ''; }
/* 12-16 题材口径：微信读书原始 cat 混了「频道」和「题材」（文学/精品小说不是题材），
   直接拿一级分类会又乱又空。这里做展示层归一化：以二级分类为主，压到 10 个稳定题材。
   24 本原生 cat 为空的书用书名兜底，避免分析页出现一大片「未分类」。 */
/* 12-17 阅读分类改版：参考《中国图书馆分类法》做两级。
   一级=中图大类（文学/历史地理/哲学宗教/社科总论/政治法律/经济/艺术/自然科学）；
   二级=仅把占七成的「文学」按体裁摊开（小说/外国文学/散文随笔/纪实文学/中国文学/诗歌戏剧/文学理论），
   哲学宗教下再分「心理」。全站书架/角标/导读/词频/三问共用同一口径，474 本全部归位无「其他」。 */
const TOPIC_ORDER=['文学','历史地理','哲学宗教','社科总论','政治法律','经济','艺术','自然科学','其他'];
const SUB_OF={
  '文学':['外国文学','小说','散文随笔','纪实文学','中国文学','诗歌戏剧','文学理论'],
  '哲学宗教':['哲学','心理']
};
/* 无原始 cat 的书按书名兜底到中图大类[一级,二级] */
const TOPIC_ALIAS={
  '哲学与人生':['哲学宗教','哲学'],'小狗钱钱':['经济',''],'刘擎西方现代思想讲义':['哲学宗教','哲学'],
  '规训与惩罚 - 监狱的诞生':['政治法律',''],'写给大家的西方美术史':['艺术',''],
  '李自成':['文学','小说'],'风过钱唐：吴越王妃以智守国':['文学','小说'],
  '一读就懂的道德经':['哲学宗教','哲学'],'故都的秋':['文学','散文随笔'],
  '寻找百忧解':['哲学宗教','心理'],'弃长安':['历史地理',''],
  '小公务员之死':['文学','小说'],'透过地理看历史系列':['历史地理',''],
  '宋慈洗冤笔记 第1-2季':['文学','小说'],'万事法则':['哲学宗教','心理'],'炸裂志':['文学','小说'],
  'The Score':['文学','小说'],'Project Hail Mary':['文学','小说'],'The Legacy':['文学','小说'],
  'The Goal':['文学','小说'],'Call Me by Your Name':['文学','小说'],'Flipped':['文学','小说'],
  'The Deal':['文学','小说'],'The Mistake':['文学','小说']
};
/* 两级分类内核：返回 [一级, 二级]。原始 cat 是一级频道，按中图大类归一；二级只对文学/哲学细分。 */
function topicPair(b){
  if(!b) return ['其他',''];
  const t=String(b.t||'');
  if(TOPIC_ALIAS[t]) return TOPIC_ALIAS[t];
  const raw=String(b.cat||'').trim();
  if(!raw) return ['其他',''];
  const [a,z='']=raw.split('-');
  let l1='其他', l2='';
  if(a==='文学'||a==='精品小说'||a==='童书') l1='文学';
  else if(a==='历史'||a==='人物传记') l1='历史地理';
  else if(a==='哲学宗教'||a==='心理'||a==='个人成长') l1='哲学宗教';
  else if(a==='社会文化') l1='社科总论';
  else if(a==='政治军事') l1='政治法律';
  else if(a==='经济理财') l1='经济';
  else if(a==='艺术') l1='艺术';
  else if(a==='科学技术') l1='自然科学';
  if(l1==='文学'){
    if(a==='精品小说'||a==='童书') l2=/纪实/.test(z)?'纪实文学':'小说';
    else if(a==='文学'){
      if(z==='外国文学') l2='外国文学';
      else if(/散文|杂著/.test(z)) l2='散文随笔';
      else if(/诗词|诗歌|戏剧/.test(z)) l2='诗歌戏剧';
      else if(/纪实/.test(z)) l2='纪实文学';
      else if(/鉴赏|理论/.test(z)) l2='文学理论';
      else l2='中国文学';
    }
  } else if(l1==='哲学宗教'){
    l2=(a==='心理'||a==='个人成长')?'心理':'哲学';
  }
  return [l1,l2];
}
function topicOf(b){ return topicPair(b)[0]; }
function topicSub(b){ return topicPair(b)[1]; }
/* 12-17 知识空白权重：一级大类的「存量 / 已读 / 空白度」全站共用一份口径（中图分类）。
   gap=1-read/total，越大表示这类书读得越少；冷门大类读得少 gap 就高。
   既给分析页的「知识版图」卡用，也给导读的补白权重用，避免两处各算各的。 */
function topicStat(){
  const map={};
  TOPIC_ORDER.forEach(k=>{ map[k]={k,total:0,read:0,gap:0}; });
  ALL.forEach(b=>{ const k=topicOf(b), o=map[k]; if(!o) return; o.total++; if(isRead(b)) o.read++; });
  Object.values(map).forEach(o=>{ o.gap=o.total? +(1-o.read/o.total).toFixed(3):0; });
  return map;
}
/* 导读分组标题 → topicOf 题材。带「·」副标题取主标题匹配，覆盖 explore + 四胃口全部分组。 */
function domainTopic(cn){
  const s=String(cn||'').split(' · ')[0];
  if(/音乐|美术|艺术/.test(s)) return '艺术';
  if(/写作/.test(s)) return '文学';
  if(/经济|理财/.test(s)) return '经济';
  if(/科学|自然/.test(s)) return '自然科学';
  if(/心理/.test(s)) return '哲学宗教';
  if(/历史/.test(s)) return '历史地理';
  if(/哲学/.test(s)) return '哲学宗教';
  if(/社会|性别|政治|法律/.test(s)) return '社科总论';
  if(/文学|反乌托邦|爱情|友情|治愈|成长|悬疑|科幻|魔法|英文|经典/.test(s)) return '文学';
  return '';
}
function cleanAuthor(a){ return String(a||'佚名').replace(/^\[[^\]]+\]\s*/,'').trim(); }

function refreshAllViews(){
  apply();
  try{ initCoverflow(); }catch(e){}   /* 封面轮播不走 coverHTML，切换有图/无图时需重渲染 */
  markMapDirty();
  if(document.getElementById('sec-map').classList.contains('on')) renderMapPage(true);
  if(document.getElementById('sec-achieve').classList.contains('on')) renderAchieve();
  if(document.getElementById('sec-path').classList.contains('on')) renderPath();
  if(picked && document.getElementById('mask').classList.contains('show')) showPick(pickMode);
}

function toast(msg){ const el=document.getElementById('toast'); el.textContent=msg; el.classList.add('show'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('show'),1700); }
/* 空头按钮：复制结构化更新提示，用户可粘贴给维护者（静态站无法收消息） */
function copyUpdateHint(kind){
  const head=kind==='guide'?'更新导读 · 在读清单':'更新阅读记录';
  const txt=head+'\n站点：今天读什么（what-to-read-today）\n数据时间：'+(document.getElementById('updated')?.textContent||'—')+
    '\n\n请按下面格式补充要变更的书：\n- 读完《书名》：作者 / 读完月份 / 星级(1-5)\n- 新在读《书名》：作者\n- 其他变更：\n\n（把这段发给维护者即可更新数据）';
  const done=()=>toast('更新提示已复制，粘贴给维护者即可');
  if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done).catch(()=>fallbackCopy(txt,done)); }
  else fallbackCopy(txt,done);
}
function fallbackCopy(txt,done){
  const ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0';
  document.body.appendChild(ta); ta.select();
  try{ document.execCommand('copy'); done(); }catch(e){ toast('复制失败，请长按文字手动复制'); }
  document.body.removeChild(ta);
}

/* ============ 小狸花助手 ============ */
function _shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function _pick(a){ return a[Math.floor(Math.random()*a.length)]; }
function catGreet(){
  const h=new Date().getHours(), sw={春:'春天',夏:'夏天',秋:'秋天',冬:'冬天'}[seasonOfMonth()]||'';
  let pool;
  if(h>=23||h<6) pool=[
    '这么晚还醒着呀。书页间的夜色，也值得慢慢翻。',
    '我还没睡，陪你再读一会儿吧。',
    '夜读的人，心里都亮着一盏不肯熄的灯。'
  ];
  else if(h<11) pool=[
    `早安，${sw}的光落下来了。今天想从哪一页开始？`,
    '早上好。先别急着赶路，留十分钟翻两页也好。',
    '晨光很好，适合读一点温柔的东西。'
  ];
  else if(h<14) pool=[
    '中午好。读到喜欢的句子，记得划下来给我看。',
    '午休时间，翻几页也算没有辜负今天。',
    '书和饭一样，都要慢慢嚼才尝得出味道。'
  ];
  else if(h<18) pool=[
    '下午好。窗外的光在挪，书里的故事也在往前走。',
    '有点困了吧？换本轻松的，我陪你。',
    `${sw}的午后，适合读一点不用太用力的话。`
  ];
  else pool=[
    '晚上好。一天里最安静的时间，留给喜欢的那本书吧。',
    '天黑了，灯亮了，该翻书了。',
    `${sw}的夜里，适合读长一点的书。`
  ];
  return _pick(pool);
}
function catInsights(){
  const secs=Object.values(DAILY).reduce((a,b)=>a+b,0);
  const _td=totalDur();
  const hours=_td.h;
  const days=Object.values(DAILY).filter(v=>v>0).length;
  const read=readCount(), unread=ALL.filter(b=>!isRead(b)).length;
  const out=[];
  if(hours) out.push(`今年你在书里待了 ${_td.hm}，差不多是 ${Math.round(hours/24)} 个完整的昼夜。`);
  if(days) out.push(`一年里有 ${days} 天留下了阅读的痕迹——你比自己以为的更常翻开书。`);
  if(MONTHLY.length){
    const best=MONTHLY.reduce((a,b)=>(b.hours||0)>(a.hours||0)?b:a);
    out.push(`${best.cn}是你最投入的一个月，那阵子页码走得比别处都快。`);
  }
  out.push(`书架上有 ${unread} 本还没翻开，已经读完 ${read} 本。不急，我们慢慢来。`);
  const top=Object.keys(RATINGS).filter(t=>RATINGS[t]==='夯');
  if(top.length) out.push(`《${_pick(top)}》被你归到「夯」，那是很高的评价了。`);
  const cats={}; ALL.forEach(b=>{ const m=topicOf(b); if(m) cats[m]=(cats[m]||0)+1; });
  const topCat=Object.keys(cats).sort((a,b)=>cats[b]-cats[a])[0];
  if(topCat) out.push(`你的书架上「${topCat}」类的书最多，有 ${cats[topCat]} 本——口味其实很诚实。`);
  return out;
}
/* 划线轮转：557条打乱成一副牌，依次发完再重洗，保证每条都出现且短期不重复 */
function nextQuote(){
  if(!CAT_QUOTES.length) return null;
  if(_quoteCursor>=_quoteDeck.length){ _quoteDeck=_shuffle(CAT_QUOTES.map((_,i)=>i)); _quoteCursor=0; }
  const q=CAT_QUOTES[_quoteDeck[_quoteCursor++]];
  if(!q) return null;
  return {tag:'你的划线',text:q.t,src:`——《${q.b}》 ${q.m}月划线`};
}
function buildCatLines(){
  const lines=[];
  /* 问候只在首次点击出现（catNext 里单独处理），池子里不再放，避免反复出现 */
  /* 观察类轮转：每轮取 2 句，不一次全塞 */
  const ins=catInsights();
  if(ins.length){
    for(let i=0;i<2;i++) lines.push({tag:'阅读观察',text:ins[_insightCursor++%ins.length],src:'来自你的书架'});
  }
  /* 划线：每轮放 10 条，走轮转游标依次发，短期不重复 */
  for(let i=0;i<10;i++){ const q=nextQuote(); if(q) lines.push(q); }
  return _shuffle(lines);
}
function catNext(){
  if(!_catPool.length) _catPool=buildCatLines();
  if(_catFirst){ _catFirst=false; const g={tag:'今日问候',text:catGreet(),src:''}; _catLast=g.text; return g; }
  if(_catPool.length>1 && _catPool[0].text===_catLast) _catPool.push(_catPool.shift());
  const it=_catPool.shift();
  if(it.tag==='今日问候') it.text=catGreet();   /* 问候实时读当前时段，页面开久了也会跟着变 */
  _catLast=it.text; return it;
}
function catSpeak(){
  const it=catNext(), b=document.getElementById('catBubble');
  document.getElementById('cbTag').textContent=it.tag;
  document.getElementById('cbText').textContent=it.text;
  const s=document.getElementById('cbSrc');
  s.textContent=it.src||'';
  s.style.display=it.src?'':'none';
  b.classList.add('show');
}
function hideCatBubble(){ document.getElementById('catBubble').classList.remove('show'); }
/* 气泡方向：靠近顶部翻到下方，靠近左侧翻到右侧 */
function orientCatBubble(){
  const dock=document.getElementById('catDock');
  const r=dock.getBoundingClientRect();
  dock.classList.toggle('below', r.top < 190);
  dock.classList.toggle('flipx', r.right < 320);
}
/* 趣味台词轮换：每类用独立游标洗牌，发完重洗，短期不重复 */
const _funCursor={}, _funDeck={};
function catFunSay(type, tag){
  const pool=(CATFUN&&CATFUN[type])||[];
  if(!pool.length) return false;
  if(_funCursor[type]===undefined||_funCursor[type]>=_funDeck[type].length){
    _funDeck[type]=_shuffle(pool.map((_,i)=>i)); _funCursor[type]=0;
  }
  const txt=pool[_funDeck[type][_funCursor[type]++]];
  const b=document.getElementById('catBubble');
  document.getElementById('cbTag').textContent=tag||'小八';
  document.getElementById('cbText').textContent=txt;
  document.getElementById('cbSrc').style.display='none';
  document.getElementById('catHint').classList.remove('show');
  orientCatBubble();
  b.classList.add('show');
  return true;
}
/* 趣味反应专属展示：台词 + 醒目气泡 + 飘字，短时间内锁住不被普通话覆盖 */
let _reactLockUntil=0;
function catReact(type, tag, fx){
  if(!catFunSay(type,tag)) return false;
  const b=document.getElementById('catBubble');
  b.classList.add('reacting');
  const f=document.getElementById('catFx');
  if(f && fx){ f.textContent=fx; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  _reactLockUntil=Date.now()+1400;
  clearTimeout(catReact._t);
  catReact._t=setTimeout(()=>b.classList.remove('reacting'),1400);
  return true;
}
function initCat(){
  const cat=document.getElementById('cat'), dock=document.getElementById('catDock'), hint=document.getElementById('catHint');
  const tail=document.getElementById('catTail');
  const LS_POS='catDockPos_v1', LS_HIDE='catDockHidden_v1', LS_ZOOM='catDockZoom_v1';
  const ZOOM_MIN=0.65, ZOOM_MAX=2.0;
  let catZoom=1;
  try{ const z=parseFloat(localStorage.getItem(LS_ZOOM)||'1'); if(isFinite(z)&&z>=ZOOM_MIN&&z<=ZOOM_MAX) catZoom=z; }catch(e){}
  dock.style.setProperty('--zoom',catZoom);

  /* 拖动定位：pointer 事件同时支持鼠标与触屏 */
  function bounds(){
    const w=dock.offsetWidth, h=dock.offsetHeight;
    /* 右边界跟随 .app 实际宽度（手机上=视口宽，宽屏下=居中的480），避免锁定宽度后猫跑到页面外 */
    const app=document.querySelector('.app');
    const appRect=app?app.getBoundingClientRect():null;
    const rightEdge=appRect?appRect.right:window.innerWidth;
    return {x:Math.max(2,rightEdge-w-2), y:Math.max(2,window.innerHeight-h-2)};
  }
  function clamp(x,y){ const b=bounds(); return [Math.max(2,Math.min(b.x,x)), Math.max(2,Math.min(b.y,y))]; }
  function setPos(x,y){ dock.style.left=x+'px'; dock.style.top=y+'px'; dock.style.right='auto'; dock.style.bottom='auto'; }
  /* 缩放后把猫重新约束回可视区（缩放改变了 dock 的宽高） */
  function reflowAfterZoom(){
    if(hidden||!dock.style.left) return;
    const c=clamp(parseFloat(dock.style.left)||2, parseFloat(dock.style.top)||2);
    setPos(c[0],c[1]);
  }
  try{
    const p=JSON.parse(localStorage.getItem(LS_POS)||'null');
    if(p&&typeof p.x==='number'&&typeof p.y==='number'){ const c=clamp(p.x,p.y); setPos(c[0],c[1]); }
  }catch(e){}

  /* ===== 边缘磁吸隐藏：拖到左/右边缘松手 → 猫滑出屏外，只露尾巴 ===== */
  let hidden=false, hideSide=null, homeX=2, homeY=2;
  let autoHidden=false;   /* 成就页自动贴边隐藏（临时，不写本地记忆） */
  function setTailY(){
    const th=tail.offsetHeight||96;
    tail.style.top=Math.max(2,Math.min(window.innerHeight-th-2, homeY+dock.offsetHeight-th))+'px';
  }
  function hideCat(side,silent){
    if(hidden) return;
    hidden=true; hideSide=side;
    homeX=parseFloat(dock.style.left)||2; homeY=parseFloat(dock.style.top)||2;
    try{ localStorage.setItem(LS_POS,JSON.stringify({x:homeX,y:homeY})); localStorage.setItem(LS_HIDE,side); }catch(e){}
    dock.classList.add('docked');
    const w=dock.offsetWidth;
    setPos(side==='right'? window.innerWidth+12 : -w-12, homeY);
    tail.classList.toggle('left',side==='left');
    tail.classList.toggle('right',side==='right');
    tail.classList.add('show');
    setTailY();
    hideCatBubble();
  }
  function showCat(){
    if(!hidden) return;
    hidden=false; hideSide=null;
    tail.classList.remove('show','left','right');
    dock.classList.remove('docked');
    const c=clamp(homeX,homeY); setPos(c[0],c[1]);
    try{ localStorage.removeItem(LS_HIDE); }catch(e){}
  }
  window.addEventListener('resize',()=>{
    if(hidden){
      const w=dock.offsetWidth;
      const y=Math.max(2,Math.min(window.innerHeight-dock.offsetHeight-2,homeY));
      setPos(hideSide==='right'? window.innerWidth+12 : -w-12, y);
      setTailY();
      return;
    }
    if(autoHidden){
      const r=dock.getBoundingClientRect(), th=tail.offsetHeight||96;
      tail.style.top=Math.max(2,Math.min(window.innerHeight-th-2, r.top+r.height-th))+'px';
    }
    if(!dock.style.left) return;
    const c=clamp(parseFloat(dock.style.left),parseFloat(dock.style.top)); setPos(c[0],c[1]);
  });
  /* 恢复上次的隐藏态 */
  try{
    const hs=localStorage.getItem(LS_HIDE);
    if(hs==='left'||hs==='right'){
      const p=JSON.parse(localStorage.getItem(LS_POS)||'null');
      if(p&&typeof p.x==='number'&&typeof p.y==='number'){ const c=clamp(p.x,p.y); setPos(c[0],c[1]); }
      hideCat(hs,true);
    }
  }catch(e){}
  /* ===== 成就页自动贴边隐藏：进成就页右侧收起只露尾巴，离开恢复；不写本地记忆、不干扰手动停靠 ===== */
  function autoDockCat(on){
    if(hidden) return;                       /* 用户已手动藏起 → 交给手动态，不干预 */
    if(on){
      if(autoHidden) return;
      const r=dock.getBoundingClientRect();
      autoHidden=true;
      hideCatBubble();
      dock.classList.add('auto-hidden');
      const th=tail.offsetHeight||96;
      tail.style.top=Math.max(2,Math.min(window.innerHeight-th-2, r.top+r.height-th))+'px';
      tail.classList.remove('left'); tail.classList.add('right','show');
    }else{
      if(!autoHidden) return;
      autoHidden=false;
      dock.classList.remove('auto-hidden');
      tail.classList.remove('show','right');
    }
  }
  window.catAutoDock=autoDockCat;
  tail.addEventListener('click',()=>{ showCat(); if(autoHidden) autoDockCat(false); catFunSay('wake','我回来啦'); });
  tail.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); showCat(); if(autoHidden) autoDockCat(false); catFunSay('wake','我回来啦'); } });

  /* ===== 趣味互动状态 ===== */
  let dragging=false, moved=false, sx=0, sy=0, ox=0, oy=0;
  let lastX=0, lastDir=0, reverses=0, lastMoveT=0;   // 摇晕检测
  let clickTimes=[];                                   // 连点挠痒
  const activePointers=new Map();                      // 捏合：追踪活跃触点
  let pinching=false, pinchDist0=0, pinchZoom0=1, suppressClickUntil=0;
  function pinchDistance(){
    const it=activePointers.values(), a=it.next().value, b=it.next().value;
    if(!a||!b) return 0;
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  let sleepy=false, wasSleepyOnDown=false, dizzyUntil=0, tickleUntil=0;
  let actToken=0, annoyance=0, idleTimer=null, napTimer=null, lyingUntil=0, lieLockUntil=0;

  /* 动作令牌：旧延时回调不覆盖新动作 */
  function showAction(action,ms){
    const tok=++actToken; setDockImg(action);
    if(action==='lie') lyingUntil=Date.now()+ms;
    if(ms) setTimeout(()=>{ if(tok===actToken && !sleepy && !dragging){ setDockImg('stand'); lyingUntil=0; } },ms);
  }
  /* 待机小动作：猫清醒时随机眨眼、趴下 */
  function scheduleIdle(){
    clearTimeout(idleTimer);
    idleTimer=setTimeout(()=>{
      if(sleepy||dragging||cat.classList.contains('dizzy')||cat.classList.contains('tickle')){ scheduleIdle(); return; }
      const r=Math.random();
      if(r<0.70){ if(Date.now()<lyingUntil){ scheduleIdle(); return; } showAction('blink',140); }
      else if(r<0.82) showAction('lie',16000+Math.random()*10000);
      scheduleIdle();
    },3000+Math.random()*5000);
  }
  /* 白天小睡：猫是分段式 cat nap，不只在夜里，睡一阵会自己醒 */
  function scheduleNap(){
    clearTimeout(napTimer);
    napTimer=setTimeout(()=>{
      if(dragging){ scheduleNap(); return; }
      actToken++;
      sleepy=true; dock.classList.add('sleepy'); cat.classList.add('sleepy');
      setDockImg('sleep'); hideCatBubble();
      setTimeout(()=>{ if(sleepy) wakeUp(); },8000+Math.random()*7000);
    },70000+Math.random()*70000);
  }
  function wakeUp(){
    if(sleepy){ sleepy=false; dock.classList.remove('sleepy'); cat.classList.remove('sleepy'); }
    if(Date.now()<lieLockUntil) return;  /* 刚趴下的缓冲期内，点击不唤醒 */
    /* 点一下就站起来：点击唤醒时清除趴下计时，让猫立刻站起 */
    lyingUntil=0;
    if(!cat.classList.contains('dizzy') && !cat.classList.contains('tickle')) setDockImg('stand');
    scheduleNap();
  }
  function isLate(){ const h=new Date().getHours(); return h>=23||h<6; }
  function playFx(cls,ms){
    cat.classList.remove(cls); void cat.offsetWidth; cat.classList.add(cls);
    const tok=++actToken;
    if(cls==='dizzy'||cls==='tickle') setDockImg(cls==='dizzy'?'dizzy':'angry');
    setTimeout(()=>{
      cat.classList.remove(cls);
      if(tok===actToken && !sleepy && !dragging) setDockImg('stand');
    },ms);
  }
  /* 被反复折腾 → 猫趴下不干了 */
  function onAnnoyed(){
    annoyance++;
    if(annoyance<3) return;
    annoyance=0;
    actToken++;
    cat.classList.remove('dizzy'); cat.classList.remove('tickle');
    showAction('lie',20000);
    lieLockUntil=Date.now()+1500;  /* 刚趴下这一会儿点它不站起，给它歇口气 */
    catFunSay('sleep','歇会儿');
    _reactLockUntil=Date.now()+1400;
  }

  cat.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0) return;
    /* 捏合：第二个触点落下 → 进入缩放，取消单指拖动 */
    try{ cat.setPointerCapture(e.pointerId); }catch(err){}
    activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(activePointers.size>=2){
      pinching=true; dragging=false; moved=true;
      dock.classList.remove('dragging'); dock.classList.add('pinching');
      hideCatBubble();
      pinchDist0=pinchDistance()||1; pinchZoom0=catZoom;
      return;
    }
    if(pinching) return;
    dragging=true; moved=false; sx=e.clientX; sy=e.clientY;
    lastX=e.clientX; lastDir=0; reverses=0; lastMoveT=Date.now();
    const r=dock.getBoundingClientRect(); ox=r.left; oy=r.top;
    wasSleepyOnDown=sleepy;
    if(sleepy) wakeUp();
    hideCatBubble();
    /* 连点计数放在按下瞬间：拖动/误触也不会漏计，比 click 更可靠 */
    const now=Date.now();
    clickTimes=clickTimes.filter(t=>now-t<2000);
    clickTimes.push(now);
    if(clickTimes.length>=5){
      clickTimes=[];
      if(now>tickleUntil){ tickleUntil=now+2000; playFx('tickle',2000); catReact('tickle','痒死了','咯咯咯~'); onAnnoyed(); }
    }
    try{ cat.setPointerCapture(e.pointerId); }catch(err){}
  });
  cat.addEventListener('pointermove',e=>{
    if(activePointers.has(e.pointerId)) activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinching){
      const d=pinchDistance();
      if(d>0){
        catZoom=Math.max(ZOOM_MIN,Math.min(ZOOM_MAX,pinchZoom0*(d/pinchDist0)));
        dock.style.setProperty('--zoom',catZoom);
        reflowAfterZoom();
      }
      return;
    }
    if(!dragging) return;
    const dx=e.clientX-sx, dy=e.clientY-sy;
    if(Math.abs(dx)>4||Math.abs(dy)>4) moved=true;
    if(!moved) return;
    dock.classList.add('dragging');
    const c=clamp(ox+dx,oy+dy); setPos(c[0],c[1]);
    /* 摇晕：1.2秒内水平方向反转≥6次且累计幅度够大 */
    const now=Date.now(), vx=e.clientX-lastX;
    if(Math.abs(vx)>5){
      const dir=vx>0?1:-1;
      const dt=now-lastMoveT;
      if(lastDir!==0 && dir!==lastDir && dt<160) reverses++;
      lastDir=dir; lastX=e.clientX; lastMoveT=now;
      if(reverses>=6 && now>dizzyUntil){
        dizzyUntil=now+3000;
        reverses=0;
        playFx('dizzy',2000);
        catReact('shake','被摇晕了','晕~');
        onAnnoyed();
      }
    }
  });
  function endDrag(e){
    activePointers.delete(e.pointerId);
    try{ cat.releasePointerCapture(e.pointerId); }catch(err){}
    if(pinching){
      if(activePointers.size<2){
        pinching=false; dock.classList.remove('pinching');
        suppressClickUntil=Date.now()+400;
        try{ localStorage.setItem(LS_ZOOM,String(catZoom)); }catch(err){}
      }
      return;
    }
    if(!dragging) return;
    dragging=false; dock.classList.remove('dragging');
    if(moved){
      const px=parseFloat(dock.style.left), py=parseFloat(dock.style.top);
      const b=bounds(), halfW=dock.offsetWidth/2;
      /* 磁吸：必须真正拖到贴边（距边缘 ≤10px）且横向位移超过半本书宽，才滑出隐藏。
         避免轻碰边缘或只想靠边摆放时误触发。 */
      const dxTotal=e.clientX-sx;
      const farEnough=Math.abs(dxTotal)>=halfW;
      if(px<=10 && dxTotal<0 && farEnough) hideCat('left');
      else if(px>=b.x-10 && dxTotal>0 && farEnough) hideCat('right');
      else { try{ localStorage.setItem(LS_POS,JSON.stringify({x:px,y:py})); }catch(err){} }
    }
    scheduleNap();
  }
  cat.addEventListener('pointerup',endDrag);
  cat.addEventListener('pointercancel',endDrag);

  let seen=false; try{ seen=localStorage.getItem('catHelperHint')==='1'; }catch(e){}
  if(!seen) setTimeout(()=>{ hint.classList.add('show'); setTimeout(()=>hint.classList.remove('show'),8000); },2600);

  function onCatActivate(){
    hint.classList.remove('show');
    try{ localStorage.setItem('catHelperHint','1'); }catch(e){}
    const now=Date.now();
    /* 从打盹中被点醒 → 优先说唤醒台词 */
    if(wasSleepyOnDown){ wasSleepyOnDown=false; catFunSay('wake','刚睡醒'); return; }
    wakeUp();
    /* 趣味反应（挠痒/摇晕）展示期间不覆盖气泡，避免刚触发就被下一句盖掉 */
    if(now<_reactLockUntil) return;
    orientCatBubble();
    /* 深夜优先说夜猫子台词 */
    if(isLate()) catFunSay('late','夜深了');
    else catSpeak();
  }
  cat.addEventListener('click',()=>{
    if(pinching||Date.now()<suppressClickUntil){ wasSleepyOnDown=false; return; }
    if(moved){ wasSleepyOnDown=false; moved=false; return; }
    onCatActivate();
  });
  cat.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); onCatActivate(); } });
  document.getElementById('catBubble').addEventListener('click',hideCatBubble);
  document.addEventListener('click',e=>{ if(!dock.contains(e.target)) hideCatBubble(); });
  scheduleNap(); scheduleIdle();
}

function loadSaved(){
  try{ saved=new Set(JSON.parse(localStorage.getItem(LS_KEY)||'[]')); }catch(e){ saved=new Set(); }
  try{ cancelled=new Set(JSON.parse(localStorage.getItem(LS_KEY_C)||'[]')); }catch(e){ cancelled=new Set(); }
}
const GUIDE_ITEMS=[
  ['🍚','主食','#C08A55','#F7EEE4','文史哲社科正经读物：历史、哲学、经济、社会学、传记。要花心思慢慢啃的精神主食。'],
  ['🍲','菜肴','#4F8071','#E6EFEB','有分量的文学名著与严肃小说：经典长篇、诺奖作品、外国文学。像一道需要细品的硬菜。'],
  ['🍰','甜点','#C9817E','#F8EAEA','轻松好读的治愈系：通俗小说、散文随笔、推理科幻、漫画故事。随手翻翻的甜。'],
  ['🍷','酒饮','#8E7BA6','#F0EBF6','英文原版与进口书：全英文阅读，像小酌一杯，慢慢品。'],
];
function renderGuide(){
  const b=document.getElementById('guideBody'); if(!b) return;
  b.innerHTML=GUIDE_ITEMS.map(([ic,n,col,bg,d])=>{
    const cnt=ALL.filter(b=>b.g===n).length;
    return `<div class="gi"><span class="gi-ic" style="background:${bg}">${ic}</span><div class="gi-tx"><span class="gi-name" style="color:${col}">${n}</span><span class="gi-n">${cnt} 本</span><div class="gi-desc">${d}</div></div></div>`;
  }).join('');
}
/* 胃口分类标准：角标下方一句话点开弹窗（12-10 由页内折叠块改为弹窗） */
function openGuide(){
  renderGuide();
  const m=document.getElementById('guideMask'); if(!m) return;
  m.classList.add('show');
}
function closeGuide(){ const m=document.getElementById('guideMask'); if(m) m.classList.remove('show'); }
function readCount(){ return ALL.filter(b=>isRead(b)).length; }
/* 全年总时长：精确到分钟，避免 Math.round 把 264h44m 显示成 265h */
function totalDur(){
  const sec=Object.values(DAILY).reduce((a,b)=>a+(+b||0),0);
  const h=Math.floor(sec/3600), m=Math.floor((sec%3600)/60);
  return {h, m, sec, hm:(h?h+'小时':'')+(m?m+'分':'')};
}
function durOf(D){
  const sec=Object.values(D||{}).reduce((a,b)=>a+(+b||0),0);
  const h=Math.floor(sec/3600), m=Math.floor((sec%3600)/60);
  return {h, m, sec, hm:(h?h+'小时':'')+(m?m+'分':'')};
}
function dailyForYear(y){
  if(!y||y==='all') return DAILY;
  const pre=String(y)+'-', o={};
  Object.keys(DAILY).forEach(k=>{ if(k.indexOf(pre)===0) o[k]=DAILY[k]; });
  return o;
}
function bookYear(b){
  const ts=(BOOK_FINISH||{})[b&&b.t];
  return ts?new Date(ts*1000).getFullYear():null;
}
function booksForYear(y){
  if(!y||y==='all') return ALL.filter(isRead);
  return ALL.filter(b=>isRead(b)&&bookYear(b)===y);
}

/* ============ 分区切换 ============ */
/* 12-16 页面过渡：退场浮层清理。浮层是原 sec 的绝对定位副本，动画结束后由 animationend 自行收尾；
   clearPageTrans 只在「下一次切换前」兜底清掉上一次未播完的浮层，避免残留。 */
let _pgTransOld=null, _pgResetTimer=0;
/* 把所有 .sec 的过渡态强制归位：清类、清浮层内联样式、摘事件监听。
   这是唯一的收尾出口——动画正常结束、被打断、快速连点，最终都走这里，不再依赖 animationend 时序。 */
function _pgResetAll(){
  if(_pgTransOld){ _pgTransOld.removeEventListener('animationend',_pgOnOutEnd); _pgTransOld=null; }
  document.querySelectorAll('.sec').forEach(s=>{
    s.classList.remove('sec-out','sec-in');
    s.removeEventListener('animationend',_pgOnOutEnd);
    s.removeEventListener('animationend',_pgOnInEnd);
    ['position','top','left','width','margin','z-index','pointer-events'].forEach(p=>s.style.removeProperty(p));
  });
}
function clearPageTrans(){ clearTimeout(_pgResetTimer); _pgResetAll(); }
function _pgOnOutEnd(e){
  if(e.animationName!=='secOut' || !e.target.classList.contains('sec-out')) return;
  const s=e.target;
  if(_pgTransOld===s) _pgTransOld=null;
  s.classList.remove('sec-out','on');
  s.removeEventListener('animationend',_pgOnOutEnd);
  ['position','top','left','width','margin','zIndex','pointerEvents'].forEach(p=>s.style.removeProperty(p));
}
/* 新页入场动画结束后移除 sec-in：animation-fill-mode:both 会残留合成层/透明度状态，
   清掉类确保后续 fixed 吸顶标题与重绘不受影响 */
function _pgOnInEnd(e){
  const s=e.currentTarget;
  if(e.animationName!=='secIn') return;
  s.classList.remove('sec-in');
  s.removeEventListener('animationend',_pgOnInEnd);
}
function switchTab(name,fromPop){
  /* 12-16 离开分析页前复位吸顶章标题（fixed 元素不随 scrollTo 事件自动复位） */
  if(typeof ysAnchorStop==='function') ysAnchorStop();
  if(typeof chapStickyReset==='function') chapStickyReset();
  /* 离开导读页时把在读列表容器的高度限制收回来，否则页面会一直保持放开状态 */
  if(name!=='path'){
    const pl=document.getElementById('pathList');
    if(pl){ clearTimeout(pl._hsT); pl.style.minHeight=''; pl.classList.remove('has-open','pad-end'); }
    const dl=document.getElementById('domainList');
    if(dl){ clearTimeout(dl._accMinT); dl.style.minHeight=''; }
    document.querySelectorAll('#domainList .dom-acc, #pathList .ncard').forEach(c=>{
      clearTimeout(c._snapT); clearTimeout(c._foldT); c.style.maxHeight=''; c.style.flex='';
    });
  }
  /* 换页瞬时回顶：此前 smooth 回顶与入场淡入并行，用户会先看到新页中段再挪到顶，很顿。
     注意 html 有全局 scroll-behavior:smooth，必须显式 instant 覆盖，否则 scrollTo(0,0) 仍会平滑滚。
     平滑滚动保留给「回到顶部」按钮和页内锚点。
     12-16 性能：回顶必须放在切页签之前——切完再 scrollTo 会让浏览器对新显示页（手绘版 DOM 很重）
     立刻做一次同步布局/滚动范围校验，点页签就卡几百毫秒；旧页还在时滚到 0 才便宜。 */
  window.scrollTo({top:0,behavior:'instant'});
  /* 小猫只在首页完整展示，其余页签自动右侧贴边隐藏（只露尾巴）；手动停靠/隐藏状态不受影响。
     12-16 性能：必须在切 .sec 之前调用——它要量 dock 的 getBoundingClientRect，
     等新页显示后再量会强制对手绘版整页做一次同步布局（实测 1.6s）。 */
  if(typeof window.catAutoDock==='function') window.catAutoDock(name!=='home');
  /* 12-17 s：页签/内容切换仍只做「新页淡入+轻微上浮」一个动作，旧页直接消失。
     入场触发挪到本函数末尾——原来放在重绘前，分析/日历/成就页的同步渲染会吃掉首帧，看着像硬切。 */
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.tab===name));
  document.querySelectorAll('.sec').forEach(s=>{
    s.classList.toggle('on',s.id==='sec-'+name);
    s.classList.remove('sec-in');
  });
  const brand=document.getElementById('brandHome'); if(brand) brand.classList.toggle('on',name==='home');
  syncAccTop();
  if(name==='map'){ if(typeof window.__warmMap==='function') window.__warmMap(); _lastMapRebuilt=renderMapPage(); switchYrPane(yrPane);
    /* 12-21 常规线绘：进入地图页时 renderMapPage 可能缓存命中不重绘，主动触发一次线绘挂载
       （内部判断不在地图页/手绘主题会直接 return，且引擎未载时才按需下 handkit）。 */
    if(!document.body.classList.contains('hand')&&typeof mountCleanMaps==='function') requestAnimationFrame(mountCleanMaps);
    /* 12-16 首屏曾在隐藏态渲染，词云防重叠要等可见后再排一次（只排一次，之后不重复跑） */
    requestAnimationFrame(()=>{ const ip=document.getElementById('yrPaneInsight'); if(ip&&!ip._wcLaid){ ip._wcLaid=true; if(typeof layoutWordCloud==='function') layoutWordCloud(ip); }
      if(typeof ysInitHeightTrack==='function') ysInitHeightTrack(); });
  }  /* 分析：缓存复用，仅必要时候全量重建 */
  if(name==='cal'){  /* 日历独立成页：进页时初始化/重绘；月度章已迁入本页，首次进页补渲染（之后年份切换由 renderMonthly 自己刷） */
    if(typeof initReadCal==='function') initReadCal();
    const mp=document.getElementById('monPanel');
    if(mp&&!mp.children.length&&typeof renderMonthly==='function') renderMonthly();
    /* 12-23b 在足迹页切年份时 renderMonthly 会跳过日历月面板，进日历页补齐 */
    if(typeof renderCalMonthPanel==='function') renderCalMonthPanel();
  }
  if(name==='achieve'){
    renderAchieve();
    /* 看过就熄灭爪印提醒，并记住当前已解锁总数（有新章解锁时再点亮） */
    try{
      const gotNow=(ACH_STAMPS||[]).filter(s=>s.got).length;
      localStorage.setItem('achSeen',String(gotNow));
      const tab=document.querySelector('.tab[data-tab="achieve"]'); if(tab) tab.classList.remove('has-new');
    }catch(e){}
  }
  if(name==='path') renderPath();
  /* 12-17 s：微信里不再碰 history——replaceState 本身也会触发微信底部前进后退栏。
     状态改存 sessionStorage；非微信仍同步 hash，刷新/分享可恢复当前页签。 */
  try{ if(!fromPop) setRoute(name); }catch(e){}
  document.body.classList.remove('hide-top');
  /* 12-17 s：切页入场统一为整页一个 sec-in，不再跑 runStagger 的逐块交错（两层入场=累）。
     字体补套是功能不是动画，保留；入场触发必须放在所有重绘之后，否则首帧会被吃掉。 */
  scheduleHandFontScale();
  const _newSec=document.getElementById('sec-'+name);
  if(_newSec && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    _newSec.removeEventListener('animationend',_pgOnInEnd);
    _newSec.addEventListener('animationend',_pgOnInEnd);
    void _newSec.offsetWidth; _newSec.classList.add('sec-in');
  }
}
/* 交错入场：给目标页顶层块依次加 stg-item + 递增延迟，动画结束即清理 */
/* 需要交错入场的顶层块。注意 .sec.stg-on > .stg-item 只作用于直接子元素，
   所以这里只能列 :scope > X；此前写的 :scope > #yrPaneRead > .xxx 是孙级死选择器，已清除。
   图表容器（迷你曲线/月度主体/年报 pane）此前遗漏导致"文字淡入、图表硬显"，现纳入。 */
const STG_SEL=':scope > .cover-hero, :scope > .scroll-cue, :scope > .home-foot, :scope > .eyebrow, :scope > .hero-row, :scope > .cols, :scope > .cols > .shelf, :scope > .rpt-chap, :scope > .stats-board, :scope > .hl-grid, :scope > .sb-grid, :scope > .cloud-box, :scope > .map-card, :scope > .map-stat, :scope > .cont-section, :scope > .yr-tabs, :scope > .mon-tabs, :scope > .mini-curve, :scope > #monPanel, :scope > #yrPaneRead, :scope > #yrPaneInsight, :scope > .path-intro, :scope > .path-seg, :scope > .path-pane, :scope > .yr-seg, :scope > .rev-seg, :scope > .rev-pane, :scope > .ach-book, :scope > .room, :scope > .ach-foot';
function runStagger(name){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sec=document.getElementById('sec-'+name); if(!sec) return;
  sec.querySelectorAll('.stg-item').forEach(el=>{el.classList.remove('stg-item');el.style.removeProperty('--d');});
  sec.classList.remove('stg-on');
  const items=[...sec.querySelectorAll(STG_SEL)].filter(el=>{
    const cs=getComputedStyle(el); return cs.display!=='none' && el.getBoundingClientRect().height>0;
  }).slice(0,12);
  if(!items.length) return;
  items.forEach((el,i)=>{ el.style.setProperty('--d',(i*38)+'ms'); el.classList.add('stg-item'); });
  // 强制重排后启用动画，确保每次进页都重新播放
  void sec.offsetWidth; sec.classList.add('stg-on');
}
/* 选项卡切换：整块水平平移（不再逐项交错闪现）。dir='l' 从左侧滑入，默认从右侧。导读/足迹共用 */
function pulsePane(pane,dir){
  if(!pane || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cls=pane.classList.contains('yr-pane')?'yr-pane':'pane-in';
  pane.classList.remove(cls,'from-left'); void pane.offsetWidth;
  if(dir==='l') pane.classList.add('from-left');
  pane.classList.add(cls);
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>switchTab(t.dataset.tab)));

/* ============ 选书区 ============ */
/* 季节筛选项显示名：值仍是「四季皆宜」（要与 books.json 的 s 对上），只把字缩短，避免小屏换行 */
const CHIP_LABEL={'四季皆宜':'四季'};
function chip(val,key){
  return `<div class="chip ${st[key]===val?'on':''}" onclick="setF('${key}','${val}')">${esc(CHIP_LABEL[val]||val)}</div>`;
}
function renderChips(){
  document.getElementById('g').innerHTML=GROUPS.map(v=>chip(v,'g')).join('');
  document.getElementById('s').innerHTML=SEASONS.map(v=>chip(v,'s')).join('');
  document.getElementById('t').innerHTML=STATES.map(v=>chip(v,'t')).join('');
}
/* 第二项为 theme-color，与各季 --bg 实际底色一致（原写死的浅色与实际不符） */
const SEASON_THEME={'春':['theme-spring','#eef0e9'],'夏':['theme-summer','#f1ede6'],'秋':['theme-autumn','#f0ece7'],'冬':['theme-winter','#eceef0']};
/* 小八联动四季：按当前季节换装动作图；头像/品牌恒为站立款 */
let _catSeason='秋';
const CAT_SEASON_EN={'春':'spring','夏':'summer','秋':'autumn','冬':'winter'};
function catImg(action){ return 'assets/cat/cat_'+action+'_'+(CAT_SEASON_EN[_catSeason]||'autumn')+'.webp'; }
function setDockImg(action){
  const cat=document.getElementById('cat'), im=cat&&cat.querySelector('img');
  if(im) im.src=catImg(action);
}
function setCatSeason(s){
  _catSeason=s;
  document.querySelectorAll('[data-cat-img="avatar"],[data-cat-img="brand"],[data-cat-img="passport"]').forEach(im=>im.src=catImg('stand'));
  const cat=document.getElementById('cat');
  if(cat){
    /* 换季时保留猫当前动作，但换成新季节配色的图，避免睡着/眩晕时残留旧季装扮 */
    let act='stand';
    if(cat.classList.contains('sleepy')) act='sleep';
    else if(cat.classList.contains('dizzy')) act='dizzy';
    else if(cat.classList.contains('tickle')) act='angry';
    else if(cat.classList.contains('lie')) act='lie';
    setDockImg(act);
  }
}
/* 自选主题：默认自动跟随季节，用户选了则覆盖；存 localStorage */
const THEME_LS='themeChoice_v1';
function themeChoice(){ try{ return localStorage.getItem(THEME_LS)||'auto'; }catch(e){ return 'auto'; } }
function activeSeason(){ const c=themeChoice(); return c==='auto'?seasonOfMonth():c; }
function setThemeChoice(v){
  try{ if(v==='auto') localStorage.removeItem(THEME_LS); else localStorage.setItem(THEME_LS,v); }catch(e){}
  updateBadge(); renderThemeMenu();
  toast(v==='auto'?('已恢复自动跟随季节，当前为'+seasonOfMonth()+'季'):('已切换 '+v+' 季主题'));
}
function renderThemeMenu(){
  const cur=themeChoice();
  /* 色点色见 CSS .tp-dot，已与各季真实 accent 对齐（夏由旧 #c4a877 改为 #c9b26b） */
  const opts=[['auto','自动'],['春','春'],['夏','夏'],['秋','秋'],['冬','冬']];
  const pal=document.getElementById('tp-palette');
  if(pal) pal.innerHTML=opts.map(([k,lb])=>
    `<button class="tp-sw${cur===k?' on':''}" onclick="setThemeChoice('${k}')" aria-pressed="${cur===k}"><i class="tp-dot ${k==='auto'?'auto':'s'+k}"></i><span class="tp-lb">${lb}</span></button>`).join('');
  const label=document.getElementById('tp-label');
  if(label) label.textContent=cur==='auto'?seasonOfMonth()+'季':cur+'季';
}
function togglePalette(){
  const row=document.querySelector('.tp-row'); if(!row) return;
  row.classList.toggle('open');
}
/* 明暗：默认跟随手机系统（系统的时间表 / 日出日落），点按可固定，再点回到自动 */
const DARK_LS='darkMode_v2';
const DARK_META={'春':'#111a16','夏':'#1b1712','秋':'#1b1512','冬':'#141a1f'};
const _darkMQ=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
function darkChoice(){ try{ return localStorage.getItem(DARK_LS)||'auto'; }catch(e){ return 'auto'; } }
function darkEffective(){ const c=darkChoice(); return c==='auto'?!!(_darkMQ&&_darkMQ.matches):c==='1'; }
function applyDark(on){
  document.body.classList.toggle('dark',!!on);
  const c=darkChoice();
  const t=document.getElementById('darkTxt'); if(t) t.textContent=(c==='auto'?'自动·':'')+(on?'暗':'浅');
  const b=document.getElementById('darkToggle');
  if(b) b.title=c==='auto'?'跟随手机明暗 · 点按固定为浅色':(c==='1'?'已固定暗色 · 点按恢复自动':'已固定浅色 · 点按改为暗色');
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta){ const s=activeSeason(); meta.setAttribute('content',document.body.classList.contains('hand')?(on?HAND_META.dark:HAND_META.light):(on?(DARK_META[s]||'#141a1f'):((SEASON_THEME[s]||SEASON_THEME['春'])[1]))); }
}
function initDark(){
  applyDark(darkEffective());
  if(_darkMQ){
    const onChange=()=>{ if(darkChoice()==='auto') applyDark(_darkMQ.matches); };
    if(_darkMQ.addEventListener) _darkMQ.addEventListener('change',onChange);
    else if(_darkMQ.addListener) _darkMQ.addListener(onChange);
  }
}
function toggleDark(){
  const c=darkChoice();
  let next,msg;
  if(c==='auto'){ next='0'; msg='已固定浅色（再点改为暗色）'; }
  else if(c==='0'){ next='1'; msg='已固定暗色（再点恢复自动）'; }
  else { next='auto'; msg='已恢复自动，跟随手机明暗'; }
  if(next==='auto'){ try{ localStorage.removeItem(DARK_LS); }catch(e){} }
  else { try{ localStorage.setItem(DARK_LS,next); }catch(e){} }
  applyDark(darkEffective()); toast(msg);
}
/* 手绘风：独立叠加开关，只切 body.hand 一套配色与标题字体；四季、明暗、猫、数据都不受影响 */
const HAND_LS='handTheme_v1';
const HAND_META={light:'#e6ddcc',dark:'#1a1612'};
function handOn(){ try{ return localStorage.getItem(HAND_LS)==='1'; }catch(e){ return false; } }
/* 手绘图引擎按需加载：只有开了手绘风才去下 assets/handkit.js（约 150KB gzip），常规主题不受影响 */
function loadHandkit(cb){
  if(window.MC) return cb&&cb();
  const old=document.getElementById('handkitJs');
  if(old){ if(cb) old.addEventListener('load',cb,{once:true}); return; }
  const s=document.createElement('script'); s.id='handkitJs'; s.src='assets/handkit.js?v=20261221j';
  if(cb) s.addEventListener('load',cb,{once:true});
  document.body.appendChild(s);
}
function applyHand(on){
  document.body.classList.toggle('hand',!!on);
  const t=document.getElementById('handTxt'); if(t) t.textContent=on?'手绘':'常规';
  const b=document.getElementById('handToggle');
  if(b){ b.title=on?'手绘风 · 点按回到常规配色':'常规配色 · 点按切换手绘风'; b.classList.toggle('on',!!on); }
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta && on) meta.setAttribute('content',document.body.classList.contains('dark')?HAND_META.dark:HAND_META.light);
  const repaint=()=>{
    const secOn=document.getElementById('sec-map').classList.contains('on');
    /* 12-17 性能：分析页全量重绘（手绘 SVG 大量插 DOM）很贵，实测切主题同步做要 600ms。
       正看着分析页就必须即时重画；不在分析页时丢到浏览器空闲做——让「切画风」这个动作先瞬时完成。
       renderMapPage 自带 _mapTheme 缓存判断，空闲期间若用户点了分析页已画好，回调会跳过不重复。 */
    const redrawMap=()=>{ if(_mapDirty || _mapTheme!==mapThemeKey()){ try{ renderMapPage(true); }catch(e){} } };
    if(secOn){ markMapDirty(); redrawMap(); }
    else if(_bootReady){
      /* 12-22 性能：不在分析页时不预热重绘——上次启动就因为这里 idle 画了 1.9 万 SVG，
         每次打开都卡 ~500ms。只标记 dirty，等用户真进分析页时 switchTab('map') 的 renderMapPage 会重画。 */
      markMapDirty();
    }
    if(typeof mountHandCharts==='function') mountHandCharts();   /* 阅读/足迹页的手绘卡（甜甜圈、每月本数）也要跟着换 */
    const _shv=document.getElementById('rcGridWrap');             /* 12-15 书架格视图：手绘/常规来回切时重画 */
    if(_shv && !_shv.hidden && typeof renderShelfInto==='function') renderShelfInto(_shv);
  };
  if(on){
    /* 12-17 性能：切手绘要把整页换成手绘图（handkit render + 大量 SVG 插 DOM，实测 ~400ms），
       这是必须做的工作，但不该卡住「点画风开关」这一下。让 class 先切、toast 先弹（视觉即时响应），
       repaint 整体挪到空闲执行；用户感知是「立刻切成手绘配色，图随后补上」。
       全量字号补套一并在 repaint 后做。 */
    const doRepaint=()=>{ repaint();
      if('requestIdleCallback' in window) requestIdleCallback(()=>handFontScale(),{timeout:1200});
      else setTimeout(()=>handFontScale(),300);
    };
    loadHandkit(()=>{
      if('requestIdleCallback' in window) requestIdleCallback(doRepaint,{timeout:300});
      else requestAnimationFrame(()=>setTimeout(doRepaint,0));
    });
  }else{
    clearHandFontScale(); clearHandCharts(); if(window.MC) repaint();
  }
}
/* 切回常规配色时，把手绘插进来的 SVG、说明、data-hand-hide 全撤掉；
   否则常规主题里会残留手绘图（原先就是这里漏了清理）。 */
function clearHandCharts(){
  document.querySelectorAll('.mc-svg').forEach(e=>e.remove());
  document.querySelectorAll('.mc-hnote').forEach(e=>e.remove());
  document.querySelectorAll('[data-mc-id]').forEach(e=>{ e.dataset.mcId=''; e.classList.remove('mc-slot'); });
  document.querySelectorAll('[data-hand-hide]').forEach(e=>e.removeAttribute('data-hand-hide'));
  document.querySelectorAll('.mc-map,.mc-map-cn,.mc-tower').forEach(e=>e.remove());
  const rc=document.getElementById('ringCloud'); if(rc){ rc.innerHTML=''; rc._ringKey=''; }
  const abn=document.getElementById('appBubbleNote');
  if(abn){ abn.textContent=''; delete abn.dataset.abInit; }
  /* 速度卡：手绘烤箱被移除后，恢复常规半环仪表盘 */
  const sh=document.getElementById('speedHost'); if(sh){ sh.dataset.mcId=''; sh.classList.remove('mc-slot'); }
  fillSpeedGauge();
}
function toggleHand(){
  const next=!handOn();
  try{ if(next && window.__warmHandFonts) window.__warmHandFonts(); }catch(e){}  /* 点击兜底预热，确保直接点击也立刻开始下字体 */
  try{ if(next) localStorage.setItem(HAND_LS,'1'); else localStorage.removeItem(HAND_LS); }catch(e){}
  markMapDirty();  /* 12-16：主题切换要让分析页缓存失效，applyHand 回调里会后台重画 */
  applyHand(next); toast(next?'已切换手绘风 · 纸墨配色':'已回到常规配色');
}
function updateBadge(){
  const s=activeSeason(), isAuto=themeChoice()==='auto';
  const ICON={'春':'🍃','夏':'☀️','秋':'🍂','冬':'❄️'};
  const SW={'春':'春天','夏':'夏天','秋':'秋天','冬':'冬天'};
  const NEXT_S={'立春':'春天','立夏':'夏天','立秋':'秋天','立冬':'冬天'};
  const word=SW[s]||(s+'季');
  /* 季节名 + emoji（12-10 简化：去掉「距离下一季还有 N 天」，只留季节名和图标） */
  const line=word+' '+(ICON[s]||'');
  const badge=document.getElementById('badge');
  badge.textContent=line;
  badge.className='hero-badge season-'+s;
  const home=document.getElementById('homeSeason');
  if(home){ home.textContent=line; home.className='ch-season season-'+s; }
  // 整站季节配色
  const th=SEASON_THEME[s]||SEASON_THEME['春'];
  document.body.classList.remove('theme-spring','theme-summer','theme-autumn','theme-winter');
  document.body.classList.add(th[0]);
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute('content',document.body.classList.contains('hand')?(document.body.classList.contains('dark')?HAND_META.dark:HAND_META.light):(document.body.classList.contains('dark')?(DARK_META[s]||'#141a1f'):th[1]));
  setCatSeason(s);
  buildSeasonFx(s);
}
/* 生成季节飘落粒子（只构建一次当前季节） */
let _fxSeason=null;
function buildSeasonFx(season){
  const box=document.getElementById('seasonFx'); if(!box) return;
  if(_fxSeason===season) return; _fxSeason=season;
  let html='';
  const rnd=(a,b)=>Math.random()*(b-a)+a;
  if(season==='春'){
    // 飘散的柳叶：狭披针形，淡绿，从高处缓缓飘落
    const leaf=(fill)=>`<svg viewBox="0 0 14 22"><path d="M7 1 C 12 6, 12 15, 7 21 C 2 15, 2 6, 7 1 Z" fill="${fill}"/><path d="M7 2 L7 20" stroke="rgba(255,255,255,.5)" stroke-width="0.8"/></svg>`;
    const tones=['#8FBB72','#A6C98C','#7FAC66','#B4D29E'];
    for(let i=0;i<12;i++) html+=`<span class="fx willowleaf" style="left:${rnd(2,96)}%;width:${rnd(13,20)}px;height:${rnd(20,30)}px;animation-duration:${rnd(9,15)}s;animation-delay:${rnd(-14,0)}s">${leaf(tones[i%4])}</span>`;
  }else if(season==='夏'){
    /* 夏季太阳表情已按用户要求去掉，只留云朵 */
    const cloud=`<svg viewBox="0 0 64 30"><path d="M14 24 Q4 24 4 16 Q4 9 12 9 Q14 3 22 4 Q28 0 34 5 Q42 3 45 10 Q54 9 56 17 Q58 24 50 24 Z" fill="#FFFFFF" stroke="#E4D3B4" stroke-width="1.2"/></svg>`;
    for(let i=0;i<3;i++) html+=`<span class="fx cloud" style="animation-duration:${rnd(16,24)}s;animation-delay:${rnd(-20,0)}s;transform:scale(${rnd(.75,1.15)})">${cloud}</span>`;
  }else if(season==='秋'){
    const cls=['','gold','red'];
    for(let i=0;i<11;i++) html+=`<span class="fx leaf ${cls[i%3]}" style="left:${rnd(2,95)}%;animation-duration:${rnd(8,14)}s;animation-delay:${rnd(-13,0)}s"></span>`;
    html+=`<span class="fx maple"><svg viewBox="410 108 200 302">
      <defs>
        <path id="mfLeaf" d="M32 6 Q35 16 40 18 Q46 12 52 16 Q48 24 50 28 Q58 26 60 32 Q52 36 52 40 Q58 46 54 52 Q46 48 42 50 Q42 58 36 60 Q32 54 32 54 Q32 54 28 60 Q22 58 22 50 Q18 48 10 52 Q6 46 12 40 Q12 36 4 32 Q6 26 14 28 Q16 24 12 16 Q18 12 24 18 Q29 16 32 6 Z"/>
        <g id="mf"><use href="#mfLeaf"/><path d="M32 54 L31 66" stroke="#7A5238" stroke-width="3" stroke-linecap="round"/><path d="M32 41 L32 12 M32 41 L49 20 M32 41 L54 46 M32 41 L10 46 M32 41 L15 20" stroke="rgba(90,45,20,.28)" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>
      </defs>
      <ellipse cx="506" cy="402" rx="34" ry="5" fill="rgba(110,70,35,.13)"/>
      <path d="M506 400 L508 285 Q506 248 505 212" stroke="#7A5238" stroke-width="12" fill="none" stroke-linecap="round"/>
      <path d="M507 270 Q478 232 462 210 M507 255 Q538 222 556 205 M507 300 Q482 282 470 272" stroke="#7A5238" stroke-width="5.5" fill="none" stroke-linecap="round"/>
      <use href="#mf" fill="#A8462C" transform="translate(439 150) scale(1.05) rotate(-18 32 34)"/>
      <use href="#mf" fill="#D98B3F" transform="translate(485 128) scale(1.15) rotate(8 32 34)"/>
      <use href="#mf" fill="#C15A2E" transform="translate(532 148) scale(1.05) rotate(24 32 34)"/>
      <use href="#mf" fill="#E0A05A" transform="translate(420 192) scale(.9) rotate(-34 32 34)"/>
      <use href="#mf" fill="#C15A2E" transform="translate(470 186) scale(1.1) rotate(-6 32 34)"/>
      <use href="#mf" fill="#D98B3F" transform="translate(520 188) scale(1.05) rotate(14 32 34)"/>
      <use href="#mf" fill="#A8462C" transform="translate(566 196) scale(.88) rotate(36 32 34)"/>
      <use href="#mf" fill="#E0A05A" transform="translate(452 224) scale(.86) rotate(-20 32 34)"/>
      <use href="#mf" fill="#C15A2E" transform="translate(505 226) scale(.95) rotate(6 32 34)"/>
      <use href="#mf" fill="#D98B3F" transform="translate(548 230) scale(.82) rotate(26 32 34)"/>
    </svg></span>`;
  }else{
    // 六角雪花结晶
    const arm=`<g stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="3.3" y1="7" x2="20.7" y2="17"/><line x1="3.3" y1="17" x2="20.7" y2="7"/><line x1="12" y1="6" x2="8.5" y2="3.6"/><line x1="12" y1="6" x2="15.5" y2="3.6"/><line x1="12" y1="18" x2="8.5" y2="20.4"/><line x1="12" y1="18" x2="15.5" y2="20.4"/></g>`;
    const flake=`<svg viewBox="0 0 24 24">${arm}<circle cx="12" cy="12" r="1.6" fill="#FFFFFF"/></svg>`;
    for(let i=0;i<14;i++) html+=`<span class="fx snow" style="left:${rnd(2,97)}%;width:${rnd(16,23)}px;height:${rnd(16,23)}px;animation-duration:${rnd(7,13)}s;animation-delay:${rnd(-12,0)}s">${flake}</span>`;
    html+=`<span class="fx snowman"><svg viewBox="0 0 80 106">
      <ellipse cx="40" cy="101" rx="27" ry="4.5" fill="rgba(70,105,135,.13)"/>
      <circle cx="40" cy="72" r="27" fill="#FBFCFD" stroke="#B9D0E0" stroke-width="1.6"/>
      <circle cx="40" cy="34" r="19" fill="#FFFFFF" stroke="#B9D0E0" stroke-width="1.6"/>
      <path d="M24 16 h32 v3 h-32 z" fill="#3D667E"/><path d="M29 16 l3-13 h16 l3 13 z" fill="#4E7597"/><circle cx="40" cy="2.5" r="4" fill="#EAF2F8" stroke="#B9D0E0" stroke-width="1"/>
      <circle cx="33" cy="31" r="2.3" fill="#37474F"/><circle cx="47" cy="31" r="2.3" fill="#37474F"/>
      <path d="M40 35 l11 3 -11 3 z" fill="#E8843C"/>
      <path d="M32 42 Q40 49 48 42" fill="none" stroke="#37474F" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M23 49 q17 6 34 0 l1 6 q-18 6 -36 0 z" fill="#C0554E"/><path d="M54 53 l6 10 -6 2 -5 -10 z" fill="#C0554E"/>
      <circle cx="40" cy="62" r="2.6" fill="#37474F"/><circle cx="40" cy="73" r="2.6" fill="#37474F"/><circle cx="40" cy="84" r="2.6" fill="#37474F"/>
      <path d="M14 66 L2 56 M16 72 L4 70" stroke="#8A6A4F" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M66 66 L78 56 M64 72 L76 70" stroke="#8A6A4F" stroke-width="2.6" stroke-linecap="round"/>
    </svg></span>`;
  }
  box.innerHTML=html;
}
/* ===== 筛选状态 ↔ URL 参数（?gu=&season=&status=&q=），可分享可还原 =====
   12-17 s：微信里不再写 history，筛选状态存 sessionStorage；非微信仍同步 URL。 */
const GKEY={g:'gu',s:'season',t:'status'}, RKEY={gu:'g',season:'s',status:'t'};
function filterQS(){
  const p=new URLSearchParams();
  if(st.g!=='全部') p.set('gu',st.g);
  if(st.s!=='全部') p.set('season',st.s);
  if(st.t!=='全部') p.set('status',st.t==='未读'?'未读':'已读');
  if(catFilter) p.set('cat',catFilter);
  if(catSub) p.set('cs',catSub);
  p.set('drawer',DRAWER?'1':'0');
  if(query.trim()) p.set('q',query.trim());
  return p.toString();
}
function routeHash(){
  const sec=document.querySelector('.sec.on');
  let h=sec?sec.id.replace('sec-',''):'home';
  if(h==='map' && curYear && curYear!=='all') h='year-'+curYear;
  return h;
}
function buildShareUrl(){
  const qs=filterQS();
  return withSC(location.pathname+(qs?'?'+qs:'')+'#'+routeHash());
}
function copyCurrentLink(){
  const txt=buildShareUrl();
  const done=()=>toast('当前页链接已复制，可粘贴分享');
  if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done).catch(()=>fallbackCopy(txt,done)); }
  else fallbackCopy(txt,done);
}
function applyUrl(){
  const qs=filterQS();
  if(IS_WX){ SS.set('__filters',qs); return; }
  history.replaceState(null,'',withSC(location.pathname+(qs?'?'+qs:'')+location.hash));
}
function readUrl(){
  const src=IS_WX ? (SS.get('__filters')||location.search.replace(/^\?/,'')) : location.search.replace(/^\?/,'');
  const p=new URLSearchParams(src);
  const g=p.get('gu'), s=p.get('season'), t=p.get('status'), q=p.get('q'), c=p.get('cat');
  if(g && GROUPS.includes(g)) st.g=g;
  if(s && SEASONS.includes(s)) st.s=s;
  if(t==='未读'||t==='已读'||t==='全部') st.t=t;
  if(c) catFilter=c;
  const cs=p.get('cs'); if(cs) catSub=cs;
  if(q){ query=q; const el=document.getElementById('q'); if(el) el.value=q; }
}
function setF(k,v){ st[k]=v; renderChips(); updateBadge(); apply(); }
function reset(){ st={g:'全部',s:(typeof seasonOfMonth==='function'?seasonOfMonth():'全部'),t:'未读'}; catFilter=''; catSub=''; query=''; document.getElementById('q').value=''; renderChips(); updateBadge(); apply(); }

/* ===== 书架视图：卡片/列表 + 两种虚拟滚动方案（?vscroll=chunk|virtual） ===== */
const VSCROLL=new URLSearchParams(location.search).get('vscroll')||'chunk';
const DRAWER=new URLSearchParams(location.search).get('drawer')!=='0';  /* 默认抽屉，?drawer=0 回退页内展开 */
/* 地图氛围底纹两版：?mapbg=b 用几何网格版，默认 a 点阵柔化版 */
(function(){ const mc=document.getElementById('mapCard'); if(mc){ const b=new URLSearchParams(location.search).get('mapbg')==='b'; mc.classList.toggle('map-bg-a',!b); mc.classList.toggle('map-bg-b',b); } })();
if(DRAWER) document.body.classList.add('drawer-mode');
let bookView='card', _chunkShown=0, _chunkStep=60, _vObs=null;
const CHUNK=()=>VSCROLL==='virtual';
function bookCard(b,i){
  return `<div class="book" data-idx="${i}" style="--i:${Math.min(i,8)}" data-cat="${esc(topicOf(b)||'其他')}" onclick="openBook('${esc(b.i)}')">
    <span class="cover-wrap">
      ${coverHTML(b,'cover','')}
      ${topicOf(b)?`<span class="cat-tag">${esc(topicLeaf(b))}</span>`:''}
      ${isRead(b)?'<span class="readmark">读过</span>':''}
    </span>
    <span class="bt">${esc(b.t)}</span><span class="ba">${esc(b.a||'佚名')}</span>
  </div>`;
}
function apply(){
  const q=query.trim().toLowerCase();
  const base=ALL.filter(b=>{   /* 未加题材过滤的基准，供分类条统计，避免点选后只剩一类 */
    if(st.g!=='全部' && b.g!==st.g) return false;
    if(st.s!=='全部' && b.s!==st.s) return false;
    if(st.t==='未读' && isRead(b)) return false;
    if(st.t==='已读' && !isRead(b)) return false;
    if(q && !((b.t||'').toLowerCase().includes(q) || (b.a||'').toLowerCase().includes(q))) return false;
    return true;
  });
  results=catFilter ? base.filter(b=>(topicOf(b)||'其他')===catFilter && (!catSub || topicSub(b)===catSub)) : base;
  try{ initCoverflow(); }catch(e){}  /* 书架一角跟随当前筛选结果 */
  applyUrl();  /* 筛选状态同步到 URL */
  document.getElementById('cnt').textContent=results.length;
  /* 未读筛选=剔除全部已读，明确提示避免误以为数据丢失 */
  const hint=document.getElementById('hiddenHint');
  if(hint){
    if(st.t==='未读'){ const n=ALL.filter(isRead).length; hint.textContent=n?('已隐藏 '+n+' 本已读书籍'):''; }
    else if(st.t==='已读'){ hint.textContent='只看已读'; }
    else hint.textContent='';
  }
  const grid=document.getElementById('grid');
  grid.classList.toggle('list-mode',bookView==='list');
  grid.classList.toggle('v-mode',CHUNK()&&bookView==='card');
  if(_vObs){ _vObs.disconnect(); _vObs=null; }
  if(!results.length){
    grid.innerHTML='<div class="empty"><div class="empty-ic">◌</div>这个组合下暂时没有书<br><span>换个条件，或清空搜索试试</span><div class="empty-act" onclick="reset()">清空筛选</div></div>';
    renderCatJump(base); return;
  }
  if(CHUNK() && bookView==='card') renderVirtual();
  else if(bookView==='card') renderChunk();
  else grid.innerHTML=results.map((b,i)=>bookCard(b,i)).join('');
  renderCatJump(base);
  if(document.body.classList.contains('drawer-open')) renderAllTextGrid();
}
/* 方案1：分批渲染，滚动到底自动追加（视觉与瀑布流完全一致） */
function renderChunk(){
  const grid=document.getElementById('grid');
  _chunkShown=Math.min(_chunkStep,results.length);
  grid.innerHTML=results.slice(0,_chunkShown).map((b,i)=>bookCard(b,i)).join('')+chunkMore();
  const more=grid.querySelector('.grid-more');
  if(more && 'IntersectionObserver' in window){
    _vObs=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)) loadChunk(); },{rootMargin:'400px'});
    _vObs.observe(more);
  }
}
function chunkMore(){
  if(_chunkShown>=results.length) return '';
  return `<div class="grid-more" onclick="loadChunk()"><span class="gm-ic">↓</span>往下还有 ${results.length-_chunkShown} 本 · 点此或继续滑动</div>`;
}
function loadChunk(){
  const grid=document.getElementById('grid');
  const next=Math.min(_chunkShown+_chunkStep,results.length);
  if(next<=_chunkShown) return;
  const more=grid.querySelector('.grid-more'); if(more) more.remove();
  grid.insertAdjacentHTML('beforeend',results.slice(_chunkShown,next).map((b,i)=>bookCard(b,_chunkShown+i)).join('')+chunkMore());
  _chunkShown=next;
  const nm=grid.querySelector('.grid-more');
  if(nm && _vObs) _vObs.observe(nm);
}
/* 方案2：真虚拟滚动——规整网格，只渲染可视区（列宽自适应，DOM 恒定约十几条） */
function renderVirtual(){
  const grid=document.getElementById('grid');
  const gap=10, cols=grid.clientWidth>=980?5:grid.clientWidth>=560?4:3;
  const cw=(grid.clientWidth-16-gap*(cols-1))/cols;      // 单列宽
  const ch=cw*(4.2/3)+46;                                // 封面高 + 标题行
  const rows=Math.ceil(results.length/cols), totalH=rows*ch;
  grid.innerHTML=`<div class="v-info" id="vInfo">共 ${results.length} 本 · 仅渲染可视区</div><div class="v-spacer" id="vSpacer" style="height:${totalH}px"></div>`;
  const spacer=document.getElementById('vSpacer');
  function paint(){
    /* 每次重算几何：all-panel 展开动画期间首次测宽可能偏小，导致 cols/ch 过期、渲染过多卡片 */
    const _cols=grid.clientWidth>=980?5:grid.clientWidth>=560?4:3;
    const _cw=(grid.clientWidth-16-gap*(_cols-1))/_cols, _ch=_cw*(4.2/3)+46;
    const _rows=Math.ceil(results.length/_cols);
    spacer.style.height=(_rows*_ch)+'px';
    const top=grid.scrollTop, vh=grid.clientHeight||560;
    const r0=Math.max(0,Math.floor((top-30)/_ch)), r1=Math.min(_rows-1,Math.ceil((top+vh+30)/_ch));
    /* 至少铺满一个视口高度，避免 all-panel 展开动画期间 clientHeight 偏小只画一行、留下大片空白 */
    const minR1=Math.min(_rows-1,Math.ceil((top+560+30)/_ch));
    const endR=Math.max(r1,minR1);
    let html='';
    for(let r=r0;r<=endR;r++) for(let c=0;c<_cols;c++){
      const i=r*_cols+c; if(i>=results.length) break;
      const b=results[i];
      html+=`<div class="book" data-idx="${i}" data-cat="${esc(topicOf(b)||'其他')}" style="left:${c*(100/_cols)}%;top:${r*_ch}px;width:${100/_cols}%" onclick="openBook('${esc(b.i)}')">
        <span class="cover-wrap">${coverHTML(b,'cover','')}${topicOf(b)?`<span class="cat-tag">${esc(topicLeaf(b))}</span>`:''}${isRead(b)?'<span class="readmark">读过</span>':''}</span>
        <span class="bt">${esc(b.t)}</span></div>`;
    }
    spacer.innerHTML=html;
    const info=document.getElementById('vInfo'); if(info) info.textContent=`共 ${results.length} 本 · 显示第 ${r0*_cols+1}–${Math.min(results.length,(endR+1)*_cols)} 本`;
  }
  grid.onscroll=paint; paint();
  /* 网格从隐藏(宽0)到展开时重绘：初始化时 apply 早于书架展开，首次量宽为0会算错列高 */
  if(!grid._vro && 'ResizeObserver' in window){
    grid._vro=new ResizeObserver(()=>{ if(grid.clientWidth>0 && document.getElementById('vSpacer')) paint(); });
    grid._vro.observe(grid);
  }
}
/* 分类跳转条：基于未加题材过滤的基准集统计，点选即真正过滤书架 */
function renderCatJump(base){
  const box=document.getElementById('catJump'); if(!box) return;
  const list=base||results;
  /* 一级按中图大类统计；二级只在选中「文学」时统计并展开 */
  const order={}, subOrder={};
  list.forEach(b=>{ const [l1,l2]=topicPair(b); order[l1]=(order[l1]||0)+1; if(l2) subOrder[l2]=(subOrder[l2]||0)+1; });
  const keys=TOPIC_ORDER.filter(k=>order[k]&&(k!=='其他'||order[k]>=3));
  const cur=catFilter;
  let html = keys.length>1
    ? `<div class="cj ${cur===''?'on':''}" data-c="" onclick="jumpCat('')">全部<small>${list.length}</small></div>`+
      keys.map(k=>`<div class="cj ${cur===k?'on':''}" data-c="${esc(k)}" onclick="jumpCat('${esc(k)}')">${esc(k)}<small>${order[k]}</small></div>`).join('')
    : '';
  /* 文学大类下展开二级细分：全部 + 各体裁，随一级过滤后的基准集计数 */
  if(cur==='文学'){
    const subs=SUB_OF['文学'].filter(k=>subOrder[k]);
    if(subs.length>1){
      html += `<div class="cj-sub">`+
        `<div class="cj cj2 ${catSub===''?'on':''}" onclick="jumpSub('')">全部<small>${order['文学']||0}</small></div>`+
        subs.map(k=>`<div class="cj cj2 ${catSub===k?'on':''}" onclick="jumpSub('${esc(k)}')">${esc(k)}<small>${subOrder[k]}</small></div>`).join('')+
        `</div>`;
    }
  }
  box.innerHTML=html;
  rubberBand(box);
}
function jumpCat(cat){
  if(cat===catFilter){ catFilter=''; catSub=''; }   /* 再点一次同类回到全部 */
  else { catFilter=cat; catSub=''; }                /* 切大类清空二级 */
  apply();
}
function jumpSub(sub){
  catFilter='文学';
  catSub=(sub===catSub)?'':sub;                     /* 再点一次同类回到文学全部 */
  apply();
}
/* 足迹卡「书架的主题版图」：只算读过的书，按中图法一级大类切开（已读为 0 的类先不显示，以后读到会自动出现）。
   手绘主题用 Minicharts 官方 Pie 原图画成一张真派（只换数据、关纸纹），常规主题留一张同数据原生饼；
   点任一块弹抽屉，看这一类读过的书。 */
/* 12-18：常规主题版图配色改用站点现成四季明度阶（--accent-d/--accent/--hc3/--hc2/--hc1），纯色填充。
   与同心圆 --ring-1..5 的用色方式一致：每块一个纯色变量，不用渐变；随春夏秋冬自动换色、暗夜各有取值。
   （--ring-3=--accent 与 --ring-2 同色，故不复用同心圆那套；这里五阶确实递增。）
   按已读本数降序给色：读得越多颜色越深；超过五类用 --faint 兜底。手绘主题走 handkit，不受影响。 */
function topicPieRows(){
  const st=topicStat();
  return TOPIC_ORDER.filter(k=>st[k]&&st[k].read>0).map(k=>({k,n:st[k].read})).sort((a,b)=>b.n-a.n);
}
function topicAnalysisText(rows){
  const N=rows.reduce((a,r)=>a+r.n,0);
  if(!N) return '还没有读完的书。读完第一本，这块版图才会开始有形状。';
  const st=topicStat();
  const top=rows[0], rest=rows.slice(1);
  const missing=TOPIC_ORDER.filter(k=>st[k]&&st[k].total>0&&st[k].read===0);
  let s=`读过的 ${N} 本里，${top.k}占了 ${top.n} 本`;
  if(rest.length) s+=`，剩下 ${N-top.n} 本散在${rest.map(r=>r.k).join('、')}。`;
  else s+='。';
  if(missing.length) s+=`${missing.join('、')}还空着，想换口味时，从这几类里挑一本就好。`;
  return s;
}
function topicBoardHtml(rows){
  const r=rows||topicPieRows();
  window.__MC_TOPIC__={total:r.reduce((a,x)=>a+x.n,0), rows:r.map(x=>[x.k,x.n])};
  return `<div class="ins-card span2 topic-board"><div class="ins-t">书架的主题版图</div><div class="tp-pie" id="topicPieHost"></div></div>`;
}
/* 全部视图：每一类书架上有多少本、实际读了多少本（同一比例尺，浅线=书架，深线=已读） */
function topicShelfNative(){
  const st=topicStat();
  const rows=TOPIC_ORDER.filter(k=>st[k]&&st[k].total>0).map(k=>st[k]).sort((a,b)=>b.total-a.total);
  const W=400, rowH=30, padTop=6, H=padTop+rows.length*rowH+6;
  const BX=104, BW=178, maxT=rows[0]?rows[0].total:1;
  const SHADES=['var(--accent-d)','var(--accent)','var(--hc3)','var(--hc2)','var(--hc1)'];
  let bars='';
  rows.forEach((r,i)=>{
    const y=padTop+i*rowH, cy=y+15;
    const col=SHADES[Math.min(i,4)];
    const bwT=Math.max(4,BW*(r.total/maxT));
    const bwR=Math.max(0,BW*(r.read/maxT));
    const pct=Math.round(r.read/Math.max(1,r.total)*100);
    bars+=`<g class="tp-bar-row" onclick="showTopicDrawer('${esc(r.k)}','')"><title>${esc(r.k)} · 书架 ${r.total} 本，已读 ${r.read} 本（${pct}%）</title>`
      +`<text class="tp-bar-name" x="4" y="${cy+4}">${esc(r.k)}</text>`
      +`<line class="tp-bar-bg" x1="${BX}" y1="${cy}" x2="${(BX+bwT).toFixed(1)}" y2="${cy}" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/>`
      +`<line class="tp-bar-fill" x1="${BX}" y1="${cy}" x2="${(BX+bwR).toFixed(1)}" y2="${cy}" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`
      +`<circle class="tp-bar-dot" cx="${BX}" cy="${cy}" r="2.6" fill="${col}"/>`
      +`<circle class="tp-bar-end" cx="${(BX+bwR).toFixed(1)}" cy="${cy}" r="2.8" fill="${col}"/>`
      +`<circle class="tp-bar-cap" cx="${(BX+bwT).toFixed(1)}" cy="${cy}" r="2.6" fill="var(--card)" stroke="var(--faint)" stroke-width="1"/>`
      +`<text class="tp-bar-n" x="${BX+BW+10}" y="${cy+4}">${r.read} / ${r.total} 本</text>`
      +`<text class="tp-bar-pct" x="${W-2}" y="${cy+4}" text-anchor="end">${pct}%</text>`
      +`</g>`;
  });
  return `<div class="tp-native"><svg class="tp-nsv" viewBox="0 0 ${W} ${H}" role="img" aria-label="书架上各类图书与已读本数对比，浅线是书架总数，深线是已读">${bars}</svg></div>`;
}
/* 常规主题：横向排行条（12-20 方案 B）——同为「部分占整体」，但造型与下方甜甜圈区分开。
   按已读本数降序，条长正比本数；点整行/悬停同样开抽屉、看书数；配色沿用五个明度阶。 */
function topicPieNative(rows){
  const T=rows.reduce((a,r)=>a+r.n,0)||1;
  /* 12-23：粗胶囊条改「细刻线 + 端点圆点」——细、轻、有刻度感，标题与图之间也不再空一大截 */
  const W=400, rowH=30, padTop=16, H=padTop+rows.length*rowH+6;
  const BX=104, BW=178, maxN=rows[0]?rows[0].n:1;
  const SHADES=['var(--accent-d)','var(--accent)','var(--hc3)','var(--hc2)','var(--hc1)'];
  let bars='';
  rows.forEach((r,i)=>{
    const y=padTop+i*rowH, cy=y+15;
    const col=SHADES[Math.min(i,4)];
    const bw=Math.max(4,BW*(r.n/maxN));
    const pct=(r.n/T*100).toFixed(1);
    bars+=`<g class="tp-bar-row" onclick="showTopicDrawer('${esc(r.k)}','')"><title>${esc(r.k)} · 已读 ${r.n} 本（${pct}%）</title>`
      +`<text class="tp-bar-name" x="4" y="${cy+4}">${esc(r.k)}</text>`
      +`<line class="tp-bar-bg" x1="${BX}" y1="${cy}" x2="${BX+BW}" y2="${cy}" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/>`
      +`<line class="tp-bar-fill" x1="${BX}" y1="${cy}" x2="${(BX+bw).toFixed(1)}" y2="${cy}" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`
      +`<circle class="tp-bar-dot" cx="${BX}" cy="${cy}" r="2.6" fill="${col}"/>`
      +`<circle class="tp-bar-end" cx="${(BX+bw).toFixed(1)}" cy="${cy}" r="2.8" fill="${col}"/>`
      +`<text class="tp-bar-n" x="${BX+BW+10}" y="${cy+4}">${r.n} 本</text>`
      +`<text class="tp-bar-pct" x="${W-2}" y="${cy+4}" text-anchor="end">${pct}%</text>`
      +`</g>`;
  });
  return `<div class="tp-native"><svg class="tp-nsv" viewBox="0 0 ${W} ${H}" role="img" aria-label="读过的书按图书馆分类排行，细刻线图">${bars}</svg></div>`;
}
/* 手绘主题：官方 Pie 手绘卡；常规主题：原生饼。切换画风/重绘都会走这里 */
function renderTopicHand(host){
  if(!host||!window.MC) return;
  host.dataset.mcId='st_topic'; host.innerHTML='';
  const svg=MC.render('st_topic',host,{});
  if(!svg){ host.dataset.mcId=''; return; }
  host.classList.add('mc-slot');
  /* 12-19：图下说明——与 Mini Charts 其余图一致，点扇区把 data-n 说明写进 .mc-note */
  let note=host.nextElementSibling;
  if(!note||!note.classList.contains('mc-note')){ note=document.createElement('div'); note.className='mc-note mc-hnote'; host.parentNode.insertBefore(note,host.nextSibling); }
  const c=(MC.cards()||[]).find(x=>x.id==='st_topic'); note.textContent=(c&&c.note)||'';
  if(!host._tpBound){
    host._tpBound=1;
    host.addEventListener('click',e=>{ const p=e.target.closest&&e.target.closest('.p'); if(!p) return;
      /* 点到配件：先显示说明（跟罐子那套一致），再开书单抽屉 */
      if(p.dataset.n) note.textContent=p.dataset.n;
      const cat=p.dataset.cat; if(cat&&typeof showTopicDrawer==='function') showTopicDrawer(cat,''); });
    host.addEventListener('pointerleave',()=>{ const c2=(MC.cards()||[]).find(x=>x.id==='st_topic'); note.textContent=(c2&&c2.note)||''; });
  }
  try{ handMotion(host); }catch(e){}
}
function mountTopicBoard(rows,isAll){
  const host=document.getElementById('topicPieHost'); if(!host) return;
  const r=rows||topicPieRows();
  window.__MC_TOPIC__={total:r.reduce((a,x)=>a+x.n,0), rows:r.map(x=>[x.k,x.n])};
  /* 全部：书架 vs 已读；年份：当年读过的书按主题排行（手绘主题继续用手绘披萨） */
  if(isAll){
    host.dataset.mcId=''; host.classList.remove('mc-slot');
    const note=host.nextElementSibling; if(note&&note.classList.contains('mc-note')) note.textContent='';
    host.innerHTML=topicShelfNative();
    return;
  }
  if(document.body.classList.contains('hand')){
    if(window.MC){ renderTopicHand(host); }
    else loadHandkit(()=>{ const h=document.getElementById('topicPieHost'); if(h) renderTopicHand(h); });
  }else{
    if(!r.length){ host.innerHTML=''; return; }
    host.innerHTML=topicPieNative(r);
  }
}
/* 点主题扇区/图例 → 底部抽屉看这一类书，沿用国家抽屉样式 */
function showTopicDrawer(cat,sub){
  const readAll=ALL.filter(b=>{ const pr=topicPair(b); return pr[0]===cat&&isRead(b); });
  const list=sub?readAll.filter(b=>topicPair(b)[1]===sub):readAll;
  const star=t=>RATINGS[t]?tierStars(RATINGS[t]):'';
  const row=b=>`<div class="nd-rd" onclick="openBook('${esc(b.i)}',true)" title="${esc(b.t)}"><div class="nd-rdt">${esc(b.t)}</div><div class="nd-rds">${star(b.t)}</div></div>`;
  let body='';
  const cnt={}; readAll.forEach(b=>{ const pr=topicPair(b); if(pr[1]) cnt[pr[1]]=(cnt[pr[1]]||0)+1; });
  const used=(SUB_OF[cat]||[]).filter(s=>cnt[s]);
  if(used.length>1){
    body+=`<div class="td-subs"><span class="td-chip${!sub?' on':''}" onclick="showTopicDrawer('${esc(cat)}','')">全部 ${readAll.length}</span>`+
      used.map(s=>`<span class="td-chip${sub===s?' on':''}" onclick="showTopicDrawer('${esc(cat)}','${esc(s)}')">${esc(s)} ${cnt[s]}</span>`).join('')+`</div>`;
  }
  if(list.length) body+=`<div class="nd-gp">已读 · ${list.length} 本</div><div class="nd-read-grid">`+list.map(row).join('')+`</div>`;
  else body=`<div class="nd-empty">这一类还没有读完的书</div>`;
  document.getElementById('tdTitle').textContent=cat+(sub?' · '+sub:'')+' · 已读 '+list.length+' 本';
  document.getElementById('tdBody').innerHTML=body;
  document.getElementById('topicMask').classList.add('show');
  document.getElementById('topicDrawer').classList.add('show');
}
function closeTopicDrawer(){
  document.getElementById('topicMask').classList.remove('show');
  document.getElementById('topicDrawer').classList.remove('show');
}
function topicBoardGo(cat,sub){
  catFilter=cat||''; catSub=sub||'';
  switchTab('pick');
  try{ apply(); }catch(e){}
}
/* 两端弹簧：横滑越过左右边界时阻尼跟随，松手用 spring 曲线弹回 */
function rubberBand(el){
  if(el._rb) return; el._rb=1;
  let sx=0, pull=0;
  el.addEventListener('touchstart',e=>{ sx=e.touches[0].clientX; el.style.transition=''; },{passive:true});
  el.addEventListener('touchmove',e=>{
    const dx=e.touches[0].clientX-sx;
    const atStart=el.scrollLeft<=0, atEnd=el.scrollLeft+el.clientWidth>=el.scrollWidth-1;
    if((atStart&&dx>0)||(atEnd&&dx<0)){ pull=dx*0.32; el.style.transform='translateX('+pull+'px)'; }
  },{passive:true});
  el.addEventListener('touchend',()=>{
    if(pull){ el.style.transition='transform 420ms cubic-bezier(.34,1.56,.64,1)'; el.style.transform=''; pull=0; setTimeout(()=>el.style.transition='',460); }
  });
  el.addEventListener('mouseup',()=>{ if(pull){ el.style.transition='transform 420ms cubic-bezier(.34,1.56,.64,1)'; el.style.transform=''; pull=0; } });
}
document.getElementById('q').addEventListener('input',function(e){ query=e.target.value; switchTab('pick'); apply(); });
/* 搜索框：默认收起为放大镜小圆框，聚焦展开；空内容失焦后收回 */
(function(){
  const input=document.getElementById('q'); if(!input) return;
  const box=input.closest('.search'), nav=document.getElementById('navbar');
  const setOpen=on=>{ if(box) box.classList.toggle('open',on); if(nav) nav.classList.toggle('searching',on); };
  input.addEventListener('focus',()=>setOpen(true));
  input.addEventListener('blur',()=>{ if(!input.value.trim()) setOpen(false); });
  document.addEventListener('click',e=>{ if(box&&!box.contains(e.target)&&!input.value.trim()) setOpen(false); });
})();

/* ===== 书架一角 3D 轮播：跟随当前筛选结果 + 类型角标 + 自动轮播 ===== */
let cfBooks=[], cfCur=0, cfTimer=null, cfResume=null;
function initCoverflow(){
  const stage=document.getElementById('cfStage'); if(!stage) return;
  // 跟随选书页当前筛选（胃口/季节/读态/搜索/题材）；轮播是封面墙，仍要求有封面、非赠送
  let pool=(results||[]).filter(b=>b.c && b.g!=='赠送');
  const rank={'夯':0,'顶级':1,'人上人':2,'NPC':3,'拉完了':4};
  pool.sort((a,b)=>{
    const ra=RATINGS[a.t], rb=RATINGS[b.t];
    if(ra&&!rb) return -1; if(!ra&&rb) return 1;
    if(ra&&rb) return (rank[ra]??9)-(rank[rb]??9);
    return 0;
  });
  // 按胃口类型轮转取书，避免连续同类：先各类取一本，再补齐
  const byKind={};
  pool.forEach(b=>{ const k=mainCat(b.g)||b.g||'其他'; (byKind[k]=byKind[k]||[]).push(b); });
  const kinds=Object.keys(byKind);
  const picked=[];
  for(let r=0;picked.length<9 && r<9;r++) for(const k of kinds){ if(byKind[k][r] && picked.length<9) picked.push(byKind[k][r]); }
  cfBooks=picked;
  cfCur=0;  /* 切换筛选后从中间重新展示，避免索引越界 */
  if(!cfBooks.length){ stage.style.display='none'; cfPause(); return; }
  stage.style.display='';  /* 之前空结果隐藏过，恢复显示 */
  stage.innerHTML=cfBooks.map((b,i)=>{ const ssn=b.s||''; const sn=(ssn&&ssn!=='四季皆宜')?ssn+'季':(ssn==='四季皆宜'?'四季':'');
    /* 无图模式：封面用纯文字色块，不发图片请求（与其他 tab 的 coverHTML 一致） */
    const cover=liteMode?`<div class="txtcover tc-pick"><span class="tc-t">${esc(b.t)}</span>${topicOf(b)?`<span class="tc-genre">${esc(topicOf(b))}</span>`:''}</div>`:`<img src="${esc(b.c)}" alt="" loading="lazy" decoding="async">`;
    return `<div class="cf-card" data-off="${i-0}" onclick="cfTap(${i},event)"><span class="cf-tags"><span class="cf-kind">${esc(mainCat(b.g)||b.g||'未分类')}</span>${sn?`<span class="cf-season season-${esc(ssn)}">${esc(sn)}</span>`:''}</span>${cover}<div class="cf-t">${esc(b.t)}</div></div>`; }).join('');
  cfRender(); cfPlay();
}
function cfRender(){
  const n=cfBooks.length, cards=document.querySelectorAll('#cfStage .cf-card');
  cards.forEach((el,i)=>{
    let off=i-cfCur; if(off>n/2)off-=n; if(off<-n/2)off+=n;
    el.dataset.off=off; el.classList.toggle('center',off===0); el.hidden=Math.abs(off)>3;
  });
}
function cfGo(d){ if(!cfBooks.length)return; cfCur=(cfCur+d+cfBooks.length)%cfBooks.length; cfRender(); }
function cfTap(i,ev){
  if(i===cfCur){
    /* 把被点封面的位置交给详情卡：详情从这张封面自然翻出来，而不是凭空在屏幕中央翻牌 */
    const el=ev&&ev.currentTarget;
    if(el&&el.getBoundingClientRect){ const r=el.getBoundingClientRect(); window.__PICK_ORIGIN__={left:r.left,top:r.top,width:r.width,height:r.height}; }
    openBook(cfBooks[i].i); return;
  }
  cfCur=i; cfRender(); cfPause(); cfResumeLater();
}
function cfPlay(){ clearInterval(cfTimer); cfTimer=setInterval(()=>cfGo(1),4500); }
function cfPause(){ clearInterval(cfTimer); clearTimeout(cfResume); }
function cfResumeLater(){ clearTimeout(cfResume); cfResume=setTimeout(cfPlay,6000); }
let gridOpen=false;
function renderAllTextGrid(){
  const box=document.getElementById('allTextGrid'); if(!box) return;
  const title=document.getElementById('drawerTitle');
  const label=catFilter||((st&&st.g&&st.g!=='全部')?st.g:'全部书架');
  if(title) title.textContent=label+' · '+results.length+' 本';
  box.innerHTML=results.length
    ? results.map((b,i)=>`<div class="at-row" onclick="openBook('${esc(b.i)}')"><span class="at-n">${i+1}</span><span class="at-t">${esc(b.t)}</span></div>`).join('')
    : '<div class="at-empty">这个分类下暂时没有书</div>';
}
function viewAllBooks(forceClose){
  const shelf=document.querySelector('.shelf'), btn=document.querySelector('.shelf-viewall');
  if(!shelf) return;
  gridOpen = forceClose ? false : !gridOpen;
  shelf.classList.toggle('viewing-all',gridOpen);
  btn.textContent=gridOpen?'收起 ↑':'查看全部 ›';
  const panel=document.getElementById('allPanel');
  if(panel) panel.style.transform='';
  if(DRAWER){
    if(gridOpen){
      dockDrawer(true);
      document.body.classList.add('drawer-open');
      document.body.style.overflow='hidden';
      renderAllTextGrid();
      cfPause();
    } else {
      document.body.classList.remove('drawer-open');
      document.body.style.overflow='';
      cfPlay();
      setTimeout(()=>dockDrawer(false),540);   /* 等收起动画结束再归位（CSS 520ms） */
    }
    return;   /* 抽屉浮层：不滚动页面，下滑/遮罩/关闭按钮收起 */
  }
  if(gridOpen){ cfPause(); setTimeout(()=>document.getElementById('allPanel').scrollIntoView({behavior:'smooth',block:'start'}),300); }
  else { cfPlay(); setTimeout(()=>document.querySelector('.shelf-hd').scrollIntoView({behavior:'smooth',block:'start'}),60); }
}
/* 抽屉浮层脱离 .cols 的包含块（其 will-change:transform 会让 fixed 错位）：打开时移到 body，关闭时归位 */
let _panelHome=null, _maskHome=null;
function dockDrawer(open){
  if(!DRAWER) return;
  const panel=document.getElementById('allPanel'), mask=document.getElementById('drawerMask');
  if(open){
    if(!_panelHome){ _panelHome=panel.parentNode; _maskHome=mask.parentNode; }
    document.body.appendChild(mask); document.body.appendChild(panel);
  } else if(_panelHome){
    _panelHome.appendChild(panel); _maskHome.appendChild(mask);
  }
}
/* 抽屉把手：下滑关闭；桌面可按 ESC */
(function(){
  const hd=document.getElementById('drawerHd'); if(!hd) return;
  let sy=null, dy=0;
  hd.addEventListener('pointerdown',e=>{ if(e.target.closest('.view-toggle')) return;  /* 切换按钮：不触发抽屉下滑 */ sy=e.clientY; dy=0; const p=document.getElementById('allPanel'); p.classList.add('dragging'); hd.setPointerCapture(e.pointerId); });
  hd.addEventListener('pointermove',e=>{ if(sy===null) return; dy=Math.max(0,e.clientY-sy); document.getElementById('allPanel').style.transform='translateY('+dy+'px)'; });
  const end=()=>{ if(sy===null) return; const p=document.getElementById('allPanel'); p.classList.remove('dragging'); p.style.transform=''; sy=null; if(dy>110) viewAllBooks(true); dy=0; };
  hd.addEventListener('pointerup',end); hd.addEventListener('pointercancel',end);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && DRAWER && gridOpen) viewAllBooks(true); });
})();
(function(){
  const st=document.getElementById('cfStage');
  st.addEventListener('mouseenter',()=>clearInterval(cfTimer));
  st.addEventListener('mouseleave',()=>{ if(cfBooks.length) cfPlay(); });
  let sx=null;
  st.addEventListener('touchstart',e=>{ sx=e.touches[0].clientX; cfPause(); },{passive:true});
  st.addEventListener('touchend',e=>{ if(sx!==null){ const dx=e.changedTouches[0].clientX-sx; if(Math.abs(dx)>40) cfGo(dx<0?1:-1); sx=null; } cfResumeLater(); },{passive:true});
})();
function draw(switching){
  /* switching=true 只用于抽书结果卡里的「换一本」：才做翻牌。
     点「抽一本」打开结果时直接亮出书卡，不先翻一次。 */
  const dc0=document.getElementById('dailyCard'); if(dc0) dc0.classList.remove('anim','anim-out');
  const btn=document.getElementById('drawbtn'); btn.classList.remove('spinning'); void btn.offsetWidth; btn.classList.add('spinning');
  if(!results.length){ toast('当前条件下没有书'); return; }
  let pool=results;
  if(st.t==='未读'){ const u=results.filter(b=>!isRead(b)); if(u.length) pool=u; }
  picked=pool[Math.floor(Math.random()*pool.length)];
  const dl=document.getElementById('drawLive'); if(dl) dl.textContent='抽中了《'+picked.t+'》';
  window.__DRAW_SWITCH__=!!switching;
  setTimeout(()=>showPick('draw'), switching?0:80);
}
function openBook(id,keepDrawer){ if(!keepDrawer){ closeNationDrawer(); } picked=ALL.find(b=>b.i===id); if(picked) showPick('view'); }
/* 抽一本与直接点书共用同一张详情卡：只差眉题与「换一本」按钮 */
function renderPickCard(){
  const b=picked, isDraw=pickMode==='draw';
  document.getElementById('pickEyebrow').textContent=isDraw?'今 天 就 读 这 本':'书 籍 详 情';
  const rb=document.getElementById('redrawbtn'), cb=document.querySelector('#mask .pick-actions .act:last-child');
  rb.style.display=isDraw?'':'none';
  if(rb&&cb){ rb.className='act '+(isDraw?'solid':'ghost'); cb.className='act '+(isDraw?'ghost':'solid'); }
  document.getElementById('pc-wrap').innerHTML=coverHTML(b,'pick-cover','id="pc"');
  document.getElementById('pt').textContent=b.t;
  document.getElementById('pa').textContent=b.a||'佚名';
  document.getElementById('ptags').innerHTML=
    `<span class="ptag">${esc(b.g)}</span>`+
    (b.s&&b.s!=='四季皆宜'?`<span class="ptag">${esc(b.s)}季</span>`:(b.s==='四季皆宜'?'<span class="ptag">四季</span>':''))+
    (topicOf(b)?`<span class="ptag">${esc(topicLeaf(b))}</span>`:'')+
    (isRead(b)?'<span class="ptag">已读完</span>':'');
  document.getElementById('pd').textContent=b.d||'这本书暂时没有简介，翻开看看吧。';
  /* 简介可滚动提示：内容超出时显示渐隐与"向下滑动"，滚到底自动收起 */
  (function(){
    const w=document.querySelector('#mask .pick-desc-wrap'); if(!w) return;
    w.classList.remove('scrollable','at-end'); w.scrollTop=0;
    const check=()=>{ w.classList.toggle('scrollable',w.scrollHeight-w.clientHeight>8); w.classList.toggle('at-end',w.scrollTop+w.clientHeight>=w.scrollHeight-6); };
    requestAnimationFrame(check);
    w.onscroll=check;
  })();
  document.getElementById('mask').dataset.picked='1';
}
function showPick(mode){
  if(!picked) return;
  pickMode=mode||'view';
  const mask=document.getElementById('mask');
  /* 关闭淡出途中若又打开（点书/抽书），打断淡出并恢复显示 */
  clearTimeout(mask._closeTimer); mask.classList.remove('closing');
  mask.classList.add('show');
  mask.classList.remove('show-draw');
  const switching=!!(pickMode==='draw' && window.__DRAW_SWITCH__);
  window.__DRAW_SWITCH__=false;
  const _pcard=document.querySelector('#mask .pick-card');
  const reduce=matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.__PICK_ORIGIN__=null;
  /* 「换一本」：旧卡先翻到侧面隐去 → 中点换内容 → 新卡从另一侧翻回，仍是同一张卡 */
  if(switching && _pcard && mask.dataset.picked==='1' && _pcard.animate && !reduce){
    if(_pcard._flipAnim){ try{_pcard._flipAnim.cancel();}catch(e){} _pcard._flipAnim=null; }
    _pcard.classList.remove('anim','anim-out');
    try{ if(picked.c){ const pre=new Image(); pre.decoding='async'; pre.src=picked.c; if(pre.decode) pre.decode().catch(()=>{}); } }catch(e){}
    const out=_pcard.animate([
      {opacity:1, transform:'perspective(1400px) rotateY(0deg)'},
      {opacity:.88, transform:'perspective(1400px) rotateY(-72deg)', offset:.74},
      {opacity:0, transform:'perspective(1400px) rotateY(-88deg)'}
    ],{duration:250, easing:'cubic-bezier(.52,.04,.82,.42)', fill:'both'});
    _pcard._flipAnim=out;
    out.finished.then(()=>{
      if(_pcard._flipAnim!==out) return;
      try{out.cancel();}catch(e){}
      renderPickCard();
      const inn=_pcard.animate([
        {opacity:0, transform:'perspective(1400px) rotateY(88deg)'},
        {opacity:1, transform:'perspective(1400px) rotateY(34deg)', offset:.62},
        {opacity:1, transform:'perspective(1400px) rotateY(0deg)'}
      ],{duration:300, easing:'cubic-bezier(.16,.8,.28,1)', fill:'both'});
      _pcard._flipAnim=inn;
      inn.finished.then(()=>{ try{inn.cancel();}catch(e){} if(_pcard._flipAnim===inn) _pcard._flipAnim=null; }).catch(()=>{});
    }).catch(()=>{ if(_pcard._flipAnim===out){ renderPickCard(); _pcard._flipAnim=null; } });
    return;
  }
  if(_pcard&&_pcard._flipAnim){ try{_pcard._flipAnim.cancel();}catch(e){} _pcard._flipAnim=null; }
  renderPickCard();
  if(_pcard){
    _pcard.classList.remove('anim','anim-out'); void _pcard.offsetWidth;
    if(!reduce){
      _pcard.classList.add('anim');
      _pcard.addEventListener('animationend',()=>_pcard.classList.remove('anim'),{once:true});
    }
  }
}
function fillDaily(b){
  const dc=document.getElementById('dailyCard');
  const mask=document.getElementById('mask');
  /* 换一本：一次连贯翻转——前半翻走、到侧面中点换内容、后半翻回。
     不再等 img.decode()（远程封面解码忽快忽慢正是顿挫来源），也不在中途撤 class 造成回弹。 */
  const switching=!!window.__DRAW_SWITCH__; window.__DRAW_SWITCH__=false;
  /* 只有「换一本」才翻牌；首次抽中或关掉再点「抽一本」直接出书 */
  const repaint=!!(switching && dc && mask && mask.classList.contains('show-draw') && dc.dataset.filled==='1');
  const paint=()=>{
    document.getElementById('dcCover').innerHTML=coverHTML(b,'','');
    const cover=document.querySelector('#dcCover img'); if(cover){cover.style.width='100%';cover.style.height='100%';cover.style.objectFit='contain';cover.style.objectPosition='center center';}
    document.getElementById('dcStamp').textContent=(b.s&&b.s!=='四季皆宜'?b.s+'季 · ':'')+'今日抽中';
    document.getElementById('dcName').textContent=b.t;
    const g=RATINGS[b.t];
    const ge=document.getElementById('dcGrade'); ge.textContent=g||''; ge.style.display=g?'':'none';
    document.getElementById('dcBy').textContent=b.a||'佚名';
    const fullDesc=b.d?String(b.d).replace(/<[^>]*>/g,''):'';
    document.getElementById('dcQuote').textContent=fullDesc?'「'+fullDesc+'」':'';
    document.getElementById('dcDesc').textContent='';
    document.getElementById('dcTags').innerHTML=
      '<span class="ptag">'+esc(b.g||'未分类')+'</span>'+
      (b.s&&b.s!=='四季皆宜'?'<span class="ptag">'+esc(b.s)+'季</span>':'')+
      (isRead(b)?'<span class="ptag">已读完</span>':'');
    dc.dataset.filled='1';
  };
  if(!dc){ paint(); return; }
  if(repaint && dc.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    /* 两段式翻牌（12-16 晚修）：旧卡先翻到侧面并彻底隐去 → 中点换内容 → 新卡从另一侧翻回正面。
       不再用一张卡 0→-84→0 中途半透明换字，避免「旧卡还没翻完，新书已经叠着露出来」。 */
    if(dc._flipAnim){ try{dc._flipAnim.cancel();}catch(e){} dc._flipAnim=null; }
    /* 翻走这半秒里并行预取/解码新封面，翻回时封面已经就绪，不会晚一帧蹦出来 */
    try{ if(b.c){ const pre=new Image(); pre.decoding='async'; pre.src=b.c; if(pre.decode) pre.decode().catch(()=>{}); } }catch(e){}
    const OUT=250, IN=300;
    const out=dc.animate([
      {opacity:1, transform:'perspective(1400px) rotateY(0deg)'},
      {opacity:.88, transform:'perspective(1400px) rotateY(-72deg)', offset:.74},
      {opacity:0, transform:'perspective(1400px) rotateY(-88deg)'}
    ],{duration:OUT, easing:'cubic-bezier(.52,.04,.82,.42)', fill:'both'});
    dc._flipAnim=out;
    out.finished.then(()=>{
      if(dc._flipAnim!==out) return;   /* 已被下一次「换一本」接管 */
      try{out.cancel();}catch(e){}
      paint();                          /* 此刻卡片侧立且 opacity 0，换内容不可见 */
      const inn=dc.animate([
        {opacity:0, transform:'perspective(1400px) rotateY(88deg)'},
        {opacity:1, transform:'perspective(1400px) rotateY(34deg)', offset:.62},
        {opacity:1, transform:'perspective(1400px) rotateY(0deg)'}
      ],{duration:IN, easing:'cubic-bezier(.16,.8,.28,1)', fill:'both'});
      dc._flipAnim=inn;
      inn.finished.then(()=>{ try{inn.cancel();}catch(e){} if(dc._flipAnim===inn) dc._flipAnim=null; }).catch(()=>{});
    }).catch(()=>{ if(dc._flipAnim===out){ paint(); dc._flipAnim=null; } });
  }else{
    if(dc._flipAnim){ try{dc._flipAnim.cancel();}catch(e){} dc._flipAnim=null; }
    paint();
    dc.classList.remove('anim','anim-out');   /* 打开抽书结果：不翻牌，直接显示 */
  }
}
/* 详情卡关闭（12-17）：卡片柔和淡出 scale 1→.985 + 遮罩同步淡出，播完再真正收起；
   与打开时的 pickCardIn 对称。抽书卡（show-draw）保留原样，只让遮罩淡出、不碰翻牌。 */
function closePick(){
  const mask=document.getElementById('mask');
  if(!mask || !mask.classList.contains('show') || mask.classList.contains('closing')) return;
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDraw=mask.classList.contains('show-draw');
  const card=mask.querySelector('.pick-card');
  const finish=()=>{
    clearTimeout(mask._closeTimer);
    mask.classList.remove('show','show-draw','closing');
    mask.dataset.picked='';
    if(card) card.classList.remove('anim-out');
  };
  if(reduce || isDraw){ finish(); return; }
  /* 详情卡淡出 */
  if(card){
    card.classList.remove('anim'); void card.offsetWidth;
    card.classList.add('anim-out');
  }
  /* 遮罩淡出：以卡片动画结束为准，另加兜底定时器防止 animationend 丢失 */
  mask.classList.add('closing');
  let done=false;
  const once=()=>{ if(done) return; done=true; finish(); };
  mask._closeTimer=setTimeout(once, 300);
  if(card) card.addEventListener('animationend',function h(e){
    if(e.animationName!=='pickCardOut') return;
    card.removeEventListener('animationend',h);
    once();
  });
}
function openAbout(){ document.getElementById('aboutMask').classList.add('show'); }
function closeAbout(){ document.getElementById('aboutMask').classList.remove('show'); }
/* ===== 头像左侧分区抽屉 ===== */
function openSideDrawer(section,ev){
  /* 12-11：头像按钮只传了 event，旧签名 (section,ev) 把 event 当成 section，
     ev 恒为 undefined → stopPropagation 没跑 → 点猫头冒泡成「回首页」，抽屉像点不上。
     兼容两种调用：第一个参数是 Event 时，把它当 ev、section 置空。 */
  if(section&&typeof section.stopPropagation==='function'){ ev=section; section=undefined; }
  if(ev) ev.stopPropagation();  /* 猫头在品牌位内，别让点它冒泡成「回首页」 */
  const d=document.getElementById('sideDrawer'), m=document.getElementById('sideMask');
  if(!d||!m) return;
  d.classList.add('on'); m.classList.add('on');
  document.querySelectorAll('.sd-item').forEach(it=>it.classList.remove('open'));
  document.querySelectorAll('.sd-row').forEach(r=>r.classList.remove('on'));
  if(section==='settings'||section==='years'||section==='intro'){
    const it=document.getElementById('sd'+section.charAt(0).toUpperCase()+section.slice(1));
    if(it){ it.classList.add('open'); const row=it.querySelector('.sd-row'); if(row) row.classList.add('on'); }
  }
  if(section==='years') renderSideYears();
}
function closeSideDrawer(){
  const d=document.getElementById('sideDrawer'), m=document.getElementById('sideMask');
  if(d) d.classList.remove('on');
  if(m) m.classList.remove('on');
}
function sideOpen(key){
  const it=document.getElementById('sd'+key.charAt(0).toUpperCase()+key.slice(1)); if(!it) return;
  const willOpen=!it.classList.contains('open');
  document.querySelectorAll('.sd-item').forEach(x=>x.classList.remove('open'));
  document.querySelectorAll('.sd-row').forEach(r=>r.classList.remove('on'));
  if(willOpen){ it.classList.add('open'); const row=it.querySelector('.sd-row'); if(row) row.classList.add('on'); }
  if(willOpen&&key==='years') renderSideYears();
}
function openAboutFromSide(){ closeSideDrawer(); openAbout(); }
function yearHours(y){
  const d=durOf(dailyForYear(y));
  return (d.h?d.h+'小时':'')+(d.m?d.m+'分':'');
}
function renderSideYears(){
  const box=document.getElementById('sdYearList'); if(!box) return;
  const ys=mapDataYears();
  const nextY=new Date().getFullYear()+1;
  if(!ys.includes(nextY)) ys.unshift(nextY);
  box.innerHTML=ys.map(y=>{
    const has=mapDataYears().includes(y);
    const n=has?yearBookCount(y):0;
    const c=has?new Set(booksForYear(y).map(b=>b.n).filter(x=>x&&x!=='其他')).size:0;
    const detail=has?`${n} 本 · ${yearHours(y)||'0 分钟'} · ${c} 国`:'待续 · 还可以写';
    return `<div class="sd-year${y===curYear?' on':''}" onclick="goYearFromSide(${y})"><div><div class="sy-t">${y}</div><div class="sy-d">${detail}</div></div><span class="sy-n">${has?'查看 ›':'待续'}</span></div>`;
  }).join('');
}
function goYearFromSide(y){
  closeSideDrawer();
  switchTab('map');
  const apply=()=>{
    selectYear(y);
    const a=document.getElementById('yearBlock');
    if(a) a.scrollIntoView({behavior:'smooth',block:'start'});
    setRoute('map','year-'+y);
  };
  if(curYear===y) apply(); else setTimeout(apply,60);
}
/* 旧页签重定向：洞察已并入足迹，老链接 #insight 自动换成 #map（不影响收藏） */
function canonHash(h){ return h==='insight'?'map':h; }
/* 浏览器后退/前进：按 hash 恢复到对应页签，不重复压栈 */
window.addEventListener('popstate',e=>{
  const raw=(location.hash||'').replace('#',''), h=canonHash(raw);
  const ym=h.match(/^year-(\d{4})$/);
  if(ym){
    switchTab('map',true);
    setTimeout(()=>{ selectYear(Number(ym[1])); },60);
  }else if(h && document.getElementById('sec-'+h)){
    switchTab(h,true);
    if(raw==='insight') switchYrPane('insight');  /* 旧 #insight 收藏落回洞察栏 */
  }
  else switchTab('home',true);
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ closeAbout(); closeSideDrawer(); closeAudioDrawer(); } });
document.getElementById('mask').addEventListener('click',e=>{ if(e.target===e.currentTarget) closePick(); });
document.getElementById('mask2').addEventListener('click',e=>{ if(e.target===e.currentTarget) closeMask2(); });
function closeMask2(){ document.getElementById('mask2').classList.remove('show'); }

/* ============ 阅读数据看板 ============ */
const CAT_COLORS={'主食':'#C08A55','菜肴':'#4F8071','甜点':'#C9817E','酒饮':'#8E7BA6','在读':'#9FB3AA','赠送':'#B9C2BD'};
function dotProg(host,p,count,color,bubble){
  if(!host) return;
  const v=Math.max(0,Math.min(100,p||0));
  const lit=v>0?Math.max(1,Math.round(v/100*count)):0;
  let h='';
  for(let i=0;i<count;i++) h+=`<i class="${i<lit?'on':''}"${i<lit&&color?` style="background:${color}"`:''}></i>`;
  if(bubble&&lit>0){ const pos=((lit-0.5)/count*100).toFixed(1)+'%'; h+=`<b class="bub" style="--pos:${pos}">${v.toFixed(1)}%</b>`; }
  host.innerHTML=h;
}
/* 封面首行右侧只保留日期，跟在「此刻某季」后面；不再做时段问候和 IP 定位 */
function paintGreet(){
  const el=document.getElementById('chGreet'); if(!el) return;
  const now=new Date();
  const dateStr=now.getFullYear()+'年'+(now.getMonth()+1)+'月'+now.getDate()+'日 '+['周日','周一','周二','周三','周四','周五','周六'][now.getDay()];
  el.innerHTML=`<span class="gd">${dateStr}</span>`;
}
function renderGreeting(){ paintGreet(); }
function renderYearBoard(y){
  /* 足迹页年记：选具体年份只吃该年 DAILY；选「全部」吃全量并走跨年汇总口径 */
  const isAll=(y==='all');
  const D=dailyForYear(y);
  const yr=y;
  const read=booksForYear(y);
  const dailyVals=Object.values(D);
  const totalH=dailyVals.reduce((a,b)=>a+(+b||0),0)/3600;
  // KPI（年记层）
  const readDays=dailyVals.filter(v=>v>0).length;
  const mSum={}; Object.keys(D).forEach(k=>{ const m=parseInt(k.slice(5,7),10); mSum[m]=(mSum[m]||0)+D[k]; });
  const monthsActive=Object.values(mSum).filter(v=>v>0).length;
  const peakEnt=Object.entries(mSum).sort((a,b)=>b[1]-a[1])[0]||[0,0];
  const peakMonth=+peakEnt[0], peakH=peakEnt[1]/3600;
  const allKeys=Object.keys(D).sort();
  const spanDays=allKeys.length>1?(new Date(allKeys[allKeys.length-1]+'T00:00:00')-new Date(allKeys[0]+'T00:00:00'))/86400000+1:365;
  const daysInYear=isAll?spanDays:(new Date(yr+1,0,1)-new Date(yr,0,1))/86400000;  /* 全年天数，闰年自动 366（热力图用） */
  const _td=durOf(D);
  // 高光指标提前算：放进第一块数据卡右侧三行（最长连续/单日最长/每天日均）
  const keys=Object.keys(D).sort();
  let best=0,bStart='',bEnd='',cur=0,cStart='';
  keys.forEach(k=>{
    if(D[k]>0){ if(!cur) cStart=k; cur++; if(cur>best){best=cur;bStart=cStart;bEnd=k;} }
    else cur=0;
  });
  /* 12-23：日期区间带年份，「单日最长」标出具体是哪一天；切年份时整块按 dailyForYear(y) 重算 */
  const ymd=k=>{ const p=k.split('-'); return p[0]+'.'+(+p[1])+'.'+(+p[2]); };
  const rangeTxt=(bStart&&bEnd)?(ymd(bStart)+' — '+ymd(bEnd)):'';
  let maxSec=0, maxDay='';
  keys.forEach(k=>{ const v=D[k]; if(v>maxSec){ maxSec=v; maxDay=k; } });
  /* 每天日均：从微信读书第一个有记录的日子算到最后一天有记录的日子。
     前面 167 个零分钟是还没开始用，不能摊薄均值。 */
  const activeKeys=keys.filter(k=>+D[k]>0);
  const firstActive=activeKeys[0], lastActive=activeKeys[activeKeys.length-1];
  const activeDays=firstActive&&lastActive
    ? Math.max(1,Math.round((new Date(lastActive+'T00:00:00')-new Date(firstActive+'T00:00:00'))/86400000)+1)
    : 0;
  const everyDayAvg=Math.round(totalH*60/Math.max(1,activeDays));

  document.getElementById('sbKpis').innerHTML=
    `<div class="kpi-hero">
       <div class="kh-left">
         <div class="khi-num"><b>${_td.h}</b><span>小时${_td.m?_td.m+'分':''}</span></div>
         <div class="khi-sub">${rangeTxt}</div>
       </div>
       <div class="kh-right">
         <div class="kpi-mini"><span class="km-lb">最长连续</span><b>${best}<small>天</small></b></div>
         <div class="kpi-mini"><span class="km-lb">单日最长</span><b>${(maxSec/3600).toFixed(1)}<small>小时</small></b>${maxDay?`<i class="kpi-range">${ymd(maxDay)}</i>`:''}</div>
         <div class="kpi-mini"><span class="km-lb">每天日均</span><b>${everyDayAvg}<small>分</small></b></div>
       </div>
     </div>`;


  // 月度节奏图：Lieflat 横档柱，每档约 5 小时，档数数得出来。
  // 12-10：每根柱按「当月真实阅读（含在读）」拆成四胃口配色；柱高仍取每日记录 DAILY，
  // 分色只吃已读完且有 rt 的书（198h），与每日总量（285h）口径不同，故在说明里写清。
  (function(){
    const unit=5;
    const GORDER=['主食','菜肴','甜点','酒饮'];
    const GCLS={'主食':'s-zhu','菜肴':'s-cai','甜点':'s-tian','酒饮':'s-jiu'};
    /* 四胃口分段：按「真实阅读月」逐段归集（微信读书 /book/readinfo 逐日时长）。
       一本连读几个月的书，每个月只计入它当月真实读的秒数，不再整本堆到读完月。
       12-10：数据源换成 book_daily_full.json（含在读），不再以「已读 r=1」为门槛——
       只要当月真实读过就计入，所以 12 月在读书也能上色，不再灰色素坯。
       monthSeg = 按月 1-12（手绘 12 摞用；isAll 跨年同月合并 / 选具体年只吃该年）
       yearSeg  = 按年（仅「全部」视图的常规柱用） */
    const mk4=()=>({主食:0,菜肴:0,甜点:0,酒饮:0});
    const monthSeg={}, yearSeg={};
    const putSeg=(target,slot,g,sec)=>{ (target[slot]||(target[slot]=mk4()))[g]=(target[slot][g]||0)+sec; };
    /* 数据源：全量逐日（含在读）优先，退回旧的已读版 */
    const DC=(window.__RC_DATA__&&window.__RC_DATA__.books)
      ? window.__RC_DATA__.books
      : (BOOK_MONTH_REAL&&BOOK_MONTH_REAL.books)||{};
    Object.keys(DC).forEach(t=>{
      const rb=DC[t], ym=rb.byYearMonth||{}, ks=Object.keys(ym);
      if(!ks.length) return;
      const g=rb.g||'其他';
      ks.forEach(k=>{
        const yy=+k.slice(0,4), mm=+k.slice(5,7), sec=ym[k];
        if(isAll){ putSeg(monthSeg,mm,g,sec); putSeg(yearSeg,yy,g,sec); }
        else if(yy==yr){ putSeg(monthSeg,mm,g,sec); }
      });
    });
    const bySlot=isAll?yearSeg:monthSeg;
    /* 12-09：改成「四胃口分段竖柱」。柱还是竖的、还是一根一根，但不再用一条条 4px 细横档，
       而是把整根按四胃口的真实秒数占比切成几段实心块（缝隙露出纸色），一眼能看出这段是谁读的。
       分段口径与手绘同位置那张（st_month 月时长）完全一致：同一份 bySlot（读完的书 rt 按完成月聚合）+ mSum。 */
    const MAXP=170;                                  // 最高那根柱的像素高
    const segsOf=slot=>{
      const acc=bySlot[slot]; if(!acc) return null;
      const sum=GORDER.reduce((a,g)=>a+(acc[g]||0),0); if(!sum) return null;
      return GORDER.filter(g=>(acc[g]||0)>0).map(g=>({c:GCLS[g],w:acc[g]}));
    };
    const col=(lb,h,mx)=>{
      const px=h>0?Math.max(3,Math.round(h/mx*MAXP)):0;
      const segs=h>0?segsOf(lb):null;
      const nil=h>0?`<i class="seg s-na" style="flex:1 1 0"></i>`:'';
      const stack=h>0?(segs
        ? segs.map(s=>`<i class="seg ${s.c}" style="flex:${s.w} 1 0"></i>`).join('')
        : nil):'';
      return `<div class="rung-col"><span class="rung-cap">${h>0?Math.round(h):''}</span>`
           + `<div class="rung-stack" style="height:${px}px">${stack}</div>`
           + `<span class="rung-lb">${lb}</span></div>`;
    };
    let ch='';
    if(isAll){
      /* 全部统计：柱状图按年，一根一年 */
      const ySum={};
      Object.keys(D).forEach(k=>{ const yy=+k.slice(0,4); ySum[yy]=(ySum[yy]||0)+D[k]; });
      const ykeys=Object.keys(ySum).map(Number).sort((a,b)=>b-a);
      const mx=Math.max(1,...ykeys.map(yy=>ySum[yy]/3600));
      ykeys.forEach(yy=>{ ch+=col(yy,ySum[yy]/3600,mx); });
    }else{
      const hrs=m=>(mSum[m]||0)/3600;
      const mx=Math.max(1,...Array.from({length:12},(_,i)=>hrs(i+1)));
      for(let m=1;m<=12;m++) ch+=col(m,hrs(m),mx);
    }
    /* 手绘风卡片需要同一份数据：挂到 window 上，卡片直接读，避免两套口径。
       bySlot：常规柱（isAll 按年 / 选年按月）；monthSeg：手绘 12 摞（永远按月 1-12，真实分月）。 */
    window.__MC_MONTH__={bySlot, monthSeg, mSum, isAll, unit};
    const hc=document.getElementById('hoursChart'); if(hc){ hc.innerHTML=ch; requestAnimationFrame(()=>hc.classList.add('enter'));
      /* 手绘宿主只画一次（mcId 缓存）：切年份后 monthSeg 变了，必须清标记让它按新数据重画，
         否则 12 月等「选年才计入」的分段会停留在首次(all)渲染的灰色素坯。 */
      if(hc._handHost) hc._handHost.dataset.mcId='';
      if(document.body.classList.contains('hand')&&window.MC) requestAnimationFrame(mountHandCharts); }
    /* 图例只在有分色数据时显示 */
    const lg=document.getElementById('rungLegend'); if(lg) lg.style.display=Object.keys(bySlot).length?'':'none';
  })();

  // 阅读热力图：具体年份=一年 365 天的日历（每格一天）；全部=每年一行、每行 12 格按月且撑满一行。
  (function(){
    const box=document.getElementById('monthCals'); if(!box) return;
    /* 手绘卡要用同一份日数据：挂出来，卡片自己按年份取 */
    window.__MC_HEAT__={days:D, isAll:!!isAll, yr:isAll?null:yr, zoom:0};
    /* 手绘挂历必须等这份日数据挂上去之后再画：之前若已经画过空图，这里清掉标记重画 */
    if(window.MC&&document.body.classList.contains('hand')){
      const hh=box._handHost; if(hh) hh.dataset.mcId='';
      requestAnimationFrame(mountHandCharts);
    }
    const tipEl=document.querySelector('.cal-tip');
    if(tipEl) tipEl.textContent=isAll?'每年一行 · 一格一月':'左右滑动 · 每格一天';
    const wdEl=document.querySelector('.heat-wd');
    if(wdEl) wdEl.style.display=isAll?'none':'';  /* 365 日日历才需要七行星期标签 */

    if(isAll){
      /* 全部统计：一年一行、一行 12 格代表 1–12 月；格子按容器宽度放大到撑满整行。 */
      const yset=[...new Set(Object.keys(D).map(k=>+k.slice(0,4)))].sort((a,b)=>b-a);
      const monH={};
      Object.keys(D).forEach(k=>{ const yy=+k.slice(0,4), mm=parseInt(k.slice(5,7),10); const key=yy+'-'+mm; monH[key]=(monH[key]||0)+D[k]; });
      const mLevel=h=>h<=0?0:h<5*3600?1:h<15*3600?2:h<30*3600?3:4;
      const avail=Math.max(260,box._cw||320), labelW=32, GAP=6;  /* 12-16 用缓存的容器宽，避免读 clientWidth 触发手绘版整页重排 */
      const CELL=Math.max(16,Math.floor((avail-labelW-11*GAP-4)/12)), STEP=CELL+GAP, X0=labelW, Y0=20;
      const W=X0+11*STEP+CELL+4, H=Y0+yset.length*STEP+8;
      const fs=CELL>=20?10:9;
      const p=[`<svg width="${W.toFixed(0)}" height="${H.toFixed(0)}" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" role="grid" aria-label="各年度阅读热力图">`];
      for(let m=0;m<12;m++) p.push(`<text class="yh-lb" font-size="${fs}" x="${(X0+m*STEP+CELL/2).toFixed(1)}" y="${(Y0-7).toFixed(1)}" text-anchor="middle">${m+1}月</text>`);
      yset.forEach((yy,ri)=>{
        p.push(`<text class="yh-lb" font-size="${fs}" x="2" y="${(Y0+ri*STEP+CELL/2+3).toFixed(1)}">${yy}</text>`);
        for(let m=1;m<=12;m++){
          const h=monH[yy+'-'+m]||0, lv=mLevel(h);
          const t=yy+' 年 '+m+' 月 '+(+h/3600).toFixed(1)+' 小时';
          p.push(`<rect class="yh-cell l${lv}" role="gridcell" aria-label="${t}" x="${(X0+(m-1)*STEP).toFixed(1)}" y="${(Y0+ri*STEP).toFixed(1)}" width="${CELL}" height="${CELL}" rx="2.25"><title>${t}</title></rect>`);
        }
      });
      p.push('</svg>'); box.innerHTML=p.join('');
      requestAnimationFrame(()=>{ const f=()=>{ box.scrollLeft=0; }; if(!ysDefer(f)) f(); });  /* 复位滚动放到帧里，别在切屏当帧强制量滚动范围 */
      return;
    }

    /* 具体年份：用 12-05 交接包那版 365 日日历——大格 15、无月份虚线、星期由 DOM 七行标签提供。 */
    const level=v=>v<=0?0:v<1800?1:v<3600?2:v<7200?3:4;
    const CELL=15,GAP=3.75,STEP=CELL+GAP,X0=4,Y0=24,ROWS=7;
    const pad=(new Date(yr,0,1).getDay()+6)%7; // 周一为第一行
    const cols=Math.ceil((pad+daysInYear)/7);
    const W=X0+cols*STEP+4,H=Y0+ROWS*STEP+6;
    const mNames=['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
    const mStart=[];let acc=0;
    for(let mm=0;mm<12;mm++){ mStart.push(acc); acc+=new Date(yr,mm+1,0).getDate(); }
    const p=[`<svg width="${W.toFixed(0)}" height="${H.toFixed(0)}" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" role="grid" aria-label="${yr} 年阅读热力图">`];
    /* 月份标签：标在每月 1 号所在列上方 */
    mStart.forEach((start,mi)=>{
      const c=Math.floor((start+pad)/7);
      p.push(`<text class="yh-lb" x="${(X0+c*STEP).toFixed(1)}" y="${(Y0-9).toFixed(1)}">${mNames[mi]}</text>`);
    });
    for(let c=0;c<cols;c++) for(let r=0;r<ROWS;r++){
      const di=c*7+r-pad; if(di<0||di>=daysInYear) continue;
      const dt=new Date(yr,0,1+di);
      const key=yr+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');
      const lv=level(D[key]||0);
      const t=(dt.getMonth()+1)+'月'+dt.getDate()+'日 '+(lv>0?'有阅读':'未阅读');
      p.push(`<rect class="yh-cell l${lv}" role="gridcell" aria-label="${t}" x="${(X0+c*STEP).toFixed(1)}" y="${(Y0+r*STEP).toFixed(1)}" width="${CELL}" height="${CELL}" rx="2.25"><title>${t}</title></rect>`);
    }
    p.push('</svg>'); box.innerHTML=p.join('');
    /* 首屏定位到最近一个有阅读记录的月份 */
    const _fitMonth=()=>{
      let lastM=-1;
      for(let mm=0;mm<12;mm++){
        const start=mStart[mm], end=mm<11?mStart[mm+1]:daysInYear;
        for(let di=start;di<end;di++){
          const dt=new Date(yr,0,1+di);
          const k=yr+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');
          if((D[k]||0)>0){ lastM=mm; break; }
        }
      }
      if(lastM>=0){
        const c=Math.floor((mStart[lastM]+pad)/7), x=X0+c*STEP;
        const max=Math.max(0,box.scrollWidth-box.clientWidth);
        box.scrollLeft=Math.max(0,Math.min(max,x-box.clientWidth+80));
      }
    };
    requestAnimationFrame(()=>{ if(!ysDefer(_fitMonth)) _fitMonth(); });
  })();

  /* 年记标题跟着年份走 */
  const ht=document.getElementById('hoursTitle');
  if(ht) ht.textContent=isAll?'一年一年读过来':(peakMonth?(peakMonth+' 月读得最久'):'这一年的阅读节奏');
  const ct=document.getElementById('calTitle');
  if(ct) ct.textContent=isAll?'每年一行 · 一月的阅读痕迹':(readDays?`${readDays} 天，留下阅读的痕迹`:'阅读留下的痕迹');
  /* 四季卡已迁到洞察页，由 renderInsights 统一渲染；阅读路线同理 */
}
/* 每季最爱读（回顾页·年度）：归季口径与主题季节完全一致（同一个节气判定），以每月15号代入节气边界；
   只取所选年份的 MONTHLY，2027 无数据则四季都显示空状态。 */
/* ===== 12-13 新增：四胃口定位图（气泡）账本 =====
   本数/时长来自书架完成度与逐日阅读记录：40 本里 38 本有逐日明细，2 本短文用总时长兜底。
   属足迹总账，不随年份筛选变（与书架完成度同类）。每本均时 = 时长/本数。 */
/* 12-13：四泡改用当季同色系的四档深浅（hc4→hc1，深→浅），随四季主题自动变；
   hc 变量由 theme.css 按春绿/夏暖黄/秋棕/冬蓝定义，深浅方向在明暗主题下均正确。 */
const APP_BUBBLE_DATA=[
  {g:'主食',n:6, h:69.8, c:'var(--hc4)'},
  {g:'菜肴',n:9, h:34.4, c:'var(--hc3)'},
  {g:'甜点',n:23,h:119.4,c:'var(--hc2)'},
  {g:'酒饮',n:2, h:22.9, c:'var(--hc1)'}
];
window.__APP_BUBBLE__=APP_BUBBLE_DATA;
/* 12-13：站点四胃口图直接复用官方 bubble（吹泡泡）卡片。D 格式与官方一致：[名字, 横轴本数, 纵轴小时, 泡半径]；泡半径按每本均时放大，越久泡越大。 */
window.__APP_BUBBLE_FOUR__=APP_BUBBLE_DATA.map(o=>[o.g,o.n,o.h,12+(o.h/o.n)*2.1]);
function renderAppBubble(){
  const host=document.getElementById('appBubble'); if(!host) return;
  const D=APP_BUBBLE_DATA, X=v=>60+v*16.2, Y=v=>300-v*2.05;
  /* 白底：不画任何垫子，卡片自身白底透出；网格保持极淡用于定位 */
  /* 12-15：泡改成干净的普通圆形——原来的肥皂泡高光/反光与常规画风不一致 */
  const p=[`<svg viewBox="0 0 520 340" role="img" aria-label="四胃口定位图：横轴本数，纵轴合计时长，圆越大每本读得越久">`];
  /* 网格 */
  for(let v=0;v<=25;v+=5){ p.push(`<line x1="${X(v)}" y1="48" x2="${X(v)}" y2="300" stroke="var(--line)" stroke-width=".7" opacity=".55"/>`); }
  for(let v=0;v<=120;v+=30){ p.push(`<line x1="60" y1="${Y(v)}" x2="470" y2="${Y(v)}" stroke="var(--line)" stroke-width=".7" opacity=".55"/>`); }
  /* 坐标轴 */
  p.push(`<line x1="60" y1="300" x2="470" y2="300" stroke="var(--ink2)" stroke-width="1.2"/>`);
  p.push(`<line x1="60" y1="48" x2="60" y2="300" stroke="var(--ink2)" stroke-width="1.2"/>`);
  [0,5,10,15,20,25].forEach(v=>p.push(`<text x="${X(v)}" y="318" text-anchor="middle" font-size="12" fill="var(--ink2)">${v}</text>`));
  [30,60,90,120].forEach(v=>p.push(`<text x="53" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="var(--ink2)">${v}</text>`));
  p.push(`<text x="265" y="335" text-anchor="middle" font-size="13" fill="var(--ink2)">本数 →</text>`);
  /* 纵轴标题：小时竖排沿 Y 轴，↑ 放最上面；原点只留横轴一个 0 */
  ['↑','小','时'].forEach((ch,i)=>p.push(`<text x="20" y="${150+i*16}" text-anchor="middle" font-size="13" fill="var(--ink2)">${ch}</text>`));
  /* 12-15：普通圆形——实心填色 + 细描边，去掉高光弧/反光点，画风与站点统一；点圆弹框看明细 */
  D.forEach(({g,n,h,c})=>{
    const per=h/n, cx=X(n), cy=Y(h), r=6+per*1.35;
    p.push(`<g class="ab-bub" data-g="${g}" data-n="${n}" data-h="${h}" data-per="${per.toFixed(1)}" tabindex="0" role="button" aria-label="${g}：${n}本，共${h}小时，每本约${per.toFixed(1)}小时"><title>${g}：${n}本，共${h}小时，每本约${per.toFixed(1)}小时</title>`);
    /* 12-17 用户要求去掉气泡圆圈外描边，改为实心圆，无深色边线 */
    p.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" stroke="none"/>`);
    p.push(`</g>`);
    p.push(`<text x="${cx}" y="${cy-r-8}" text-anchor="middle" font-size="13" fill="var(--ink2)" font-weight="600">${g}</text>`);
  });
  p.push(`</svg>`);
  p.push(`<div class="ab-tip" id="abTip" role="status" aria-live="polite"></div>`);
  host.innerHTML=p.join('');
  bindAppBubbleTip(host);
}
/* 点击泡泡弹出小气泡框：显示本数/时长/每本均时；定位随泡、自动避开卡片边缘 */
function bindAppBubbleTip(host){
  if(host._tipBound) return; host._tipBound=true;
  const tip=host.querySelector('#abTip'); if(!tip) return;
  const close=()=>tip.classList.remove('on');
  host.addEventListener('click',e=>{
    const g=e.target.closest('.ab-bub');
    if(!g){ close(); return; }
    const d=g.dataset;
    tip.innerHTML=`<b>${d.g}</b><span>读完 <em>${d.n}</em> 本 · 共 <em>${d.h}</em> 小时</span><span>每本平均约 <em>${d.per}</em> 小时</span>`;
    const hb=host.getBoundingClientRect(), gb=g.getBoundingClientRect();
    const cx=gb.left-hb.left+gb.width/2, cy=gb.top-hb.top+gb.height/2;
    tip.className='ab-tip'+(cx>hb.width*.68?' right':cx<hb.width*.32?' left':'')+(cy<hb.height*.36?' below':'');
    tip.style.left=cx+'px'; tip.style.top=cy+'px';
    tip.classList.add('on');
  });
  host.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('ab-bub')){
      e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    } else if(e.key==='Escape') close();
  });
  document.addEventListener('click',e=>{ if(!host.contains(e.target)) close(); });
}

/* 12-15 单层矩形树图：squarified 算法——每块面积∝v，块尽量接近正方、铺满 X/Y/W/H 不留缝 */
function squarifyTreemap(items,X,Y,W,H){
  const total=items.reduce((s,o)=>s+o.v,0)||1;
  const data=items.map(o=>({k:o.k,a:o.v/total*W*H})).sort((a,b)=>b.a-a.a);
  const rects=[];
  let free=data.slice(), x=X, y=Y, w=W, h=H;
  const worst=(row,side)=>{
    const sum=row.reduce((s,o)=>s+o.a,0), lo=Math.min(...row.map(o=>o.a)), hi=Math.max(...row.map(o=>o.a));
    const s2=side*side;
    return Math.max(s2*hi/(sum*sum), sum*sum/(s2*lo));
  };
  while(free.length){
    const side=Math.min(w,h), row=[free[0]];
    while(free.length>1){ const cand=[...row,free[1]]; if(worst(cand,side)<=worst(row,side)){row.push(free[1]);free.shift();}else break; }
    const sum=row.reduce((s,o)=>s+o.a,0), thick=sum/side;
    if(w>=h){
      let cy=y;
      row.forEach(o=>{const oh=o.a/thick; rects.push({k:o.k,x,y:cy,w:thick,h:oh}); cy+=oh;});
      x+=thick; w-=thick;
    }else{
      let cx=x;
      row.forEach(o=>{const ow=o.a/thick; rects.push({k:o.k,x:cx,y,w:ow,h:thick}); cx+=ow;});
      y+=thick; h-=thick;
    }
    free=free.slice(row.length);
  }
  return rects;
}


/* ============================================================================
   12-15 书架完成度「书架格」视图：一面书架（常规版原生 SVG / 手绘版 MC 卡 shelfcase）
   数据从 ALL/isRead 动态算；刻度阶梯 K 自适应（书变多书脊数量不变）；四格按在架本数自动切。
   ============================================================================ */
const SHV_COL = {'主食':'#5b7a99', '菜肴':'#7d9b6e', '甜点':'#d6826d', '酒饮':'#d9a520'};
const SHV_KEYS = ['主食','菜肴','甜点','酒饮'];
function shelfVizData(){
  const shelf = {}, readC = {};
  (ALL||[]).forEach(b=>{ if(SHV_KEYS.indexOf(b.g)>=0) shelf[b.g]=(shelf[b.g]||0)+1; });
  (ALL||[]).forEach(b=>{ if(SHV_KEYS.indexOf(b.g)>=0 && isRead(b)) readC[b.g]=(readC[b.g]||0)+1; });
  return SHV_KEYS.filter(k=>shelf[k]).map(k=>({g:k, read:readC[k]||0, n:shelf[k], col:SHV_COL[k]}));
}
function shelfVizPayload(){
  const D = shelfVizData();
  const total = D.reduce((a,d)=>a+d.n, 0), read = D.reduce((a,d)=>a+d.read, 0);
  const K = [1,2,5,10,20,50,100].find(k=>total/k<=115) || 100;
  /* 12-16：书塔删掉后，把它那句「读完的本数 · 总字数」并进这里，数据口径与书塔完全一致 */
  const readWithW=(ALL||[]).filter(b=>isRead(b)&&b.w>0), words=readWithW.reduce((s,b)=>s+b.w,0);
  const tally=`读完的 ${readWithW.length} 本合计 ${(words/10000).toFixed(0)} 万字，按 11 万字≈1cm 摞起来约 ${(words/110000).toFixed(0)}cm。`;
  return {
    data: D.map(d=>[d.g, d.read, d.n, d.col]),
    total, read, k: K,
    note: tally+(K>1
      ? ` 每根书脊代表 ${K} 本在架的书（末根不足 ${K} 本时按余数变细），上色的是读完的部分。`
      : ` 一根书脊代表一本在架的书，上色的是读完的部分。`)
  };
}
function shvMix(a, b, t){
  if(a.length!==7) return a;
  const q=(c,i)=>parseInt(c.substr(i,2),16);
  return '#'+[1,3,5].map(i=>Math.round(q(a,i)*(1-t)+q(b,i)*t).toString(16).padStart(2,'0')).join('');
}
/* 常规版：单层矩形树图（块面积∝在架本数，底部色带=读完率，与手绘版「一面书架」同一份数据）
   12-16：常规版按用户要求回到矩形树图；手绘版才画「一面书架」。 */
function buildTreemapViz(){
  const D = shelfVizData();
  if(!D.length) return '';
  const total = D.reduce((a,d)=>a+d.n,0), read = D.reduce((a,d)=>a+d.read,0);
  const TX0=3, TY0=3, TW=362, TH=228;
  const rects = squarifyTreemap(D.map(d=>({k:d.g, v:d.n})), TX0, TY0, TW, TH);
  const byG = {}; D.forEach(d=>{ byG[d.g]=d; });
  const GCVAR = {'主食':'var(--hc4)', '菜肴':'var(--hc3)', '甜点':'var(--hc2)', '酒饮':'var(--hc1)'};
  const bins = rects.map(r=>{
    const d=byG[r.k], w=r.w, h=r.h, c=GCVAR[d.g]||'var(--hc1)';
    const rate=d.n?d.read/d.n*100:0, rateTxt=rate.toFixed(1)+'%';
    const cx=(r.x+w/2).toFixed(1), cy=r.y;
    const bandH=Math.max(0,(h-6)*rate/100);
    const base=`<g class="gsh-bin" role="img" aria-label="${esc(d.g)}：在架${d.n}本，读完${d.read}本，${rateTxt}"><title>${esc(d.g)}：在架${d.n}本，读完${d.read}本，${rateTxt}</title>`
      +`<rect x="${r.x.toFixed(1)}" y="${cy.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" class="gsh-box" style="--bin:${c}"/>`
      +`<rect class="gsh-fill" x="${r.x.toFixed(1)}" y="${(r.y+h-bandH).toFixed(1)}" width="${w.toFixed(1)}" height="${bandH.toFixed(1)}" style="--bin:${c}"/>`;
    /* 窄块（如酒饮）：只放图标 + 小号数字，不溢出 */
    if(w<56){
      /* 窄块（如酒饮）：三行居中，字号随块宽自动收，保证不出框 */
      const fsN=Math.max(8, Math.min(12, (w-6)/(rateTxt.length*0.6)));
      return base
        +`<text x="${cx}" y="${(cy+17).toFixed(1)}" text-anchor="middle" class="gsh-name" style="font-size:11.5px">${esc(d.g)}</text>`
        +`<text x="${cx}" y="${(cy+h/2+5).toFixed(1)}" text-anchor="middle" class="gsh-num" style="font-size:${fsN.toFixed(1)}px">${rateTxt}</text>`
        +`<text x="${cx}" y="${(cy+h-7).toFixed(1)}" text-anchor="middle" class="gsh-cnt" style="font-size:9.5px">${d.read}/${d.n}</text></g>`;
    }
    const nf=(w<84||h<74)?' style="font-size:17px"':'';
    const nameY=+(cy+(h<62?15:19)).toFixed(1);
    const numY=+(r.y+h/2+(h<70?5:9)).toFixed(1);
    const cntY=+(r.y+h-8).toFixed(1);
    return base
      +`<text x="${cx}" y="${nameY}" text-anchor="middle" class="gsh-name">${gIcon(d.g)}${esc(d.g)}</text>`
      +`<text x="${cx}" y="${numY}" text-anchor="middle" class="gsh-num"${nf}>${rateTxt}</text>`
      +`<text x="${cx}" y="${cntY}" text-anchor="middle" class="gsh-cnt">${d.read}/${d.n}</text></g>`;
  }).join('');
  /* 12-17 用户要求去掉四胃口「占比图例」（每块矩树上已带 read/n 与比例，图例冗余） */
  /* 12-16：书塔删除后，读完本数/总字数/摞起高度并进这里（常规版），口径与书塔一致 */
  const rw=(ALL||[]).filter(b=>isRead(b)&&b.w>0), words=rw.reduce((s,b)=>s+b.w,0);
  const tally=`<div class="shr-tally">这 ${rw.length} 本合计 ${(words/10000).toFixed(0)} 万字，按 11 万字≈1cm 摞起约 ${(words/110000).toFixed(0)}cm。</div>`;
  return `<svg class="gsh-svg" viewBox="0 0 368 234" role="img" aria-label="四胃口书架完成度矩形树图：在架 ${total} 本，读完 ${read} 本，完成度 ${(read/total*100).toFixed(1)}%。每块面积按胃口的在架本数，底部色带按读完比例。">${bins}</svg>${tally}`;
}
/* 把书架完成度画进容器：常规模式画矩形树图，手绘模式用 Minicharts 卡 shelfcase（一面书架） */
function renderShelfInto(host){
  if(!host) return;
  const P = shelfVizPayload();
  window.__SHELF_VIZ__ = P;
  const hand = document.body.classList.contains('hand');
  if(hand && window.MC){
    const sig = 'hand' + P.total + ':' + P.read + ':' + P.data.map(d=>d[1]).join(',');
    if(host.dataset.shvSig === sig) return;
    host.dataset.shvSig = sig;
    host.innerHTML = '';
    const h = document.createElement('div'); h.className = 'shv-hand-host';
    host.appendChild(h);
    let ok = false;
    try{ ok = !!MC.render('shelfcase', h, {}); }catch(e){ ok = false; }
    if(ok){
      const note = document.createElement('div'); note.className = 'mc-note shv-note'; note.textContent = P.note;
      host.appendChild(note);
    }else{
      host.dataset.shvSig = '';
      host.innerHTML = buildTreemapViz();
    }
  }else{
    host.dataset.shvSig = '';
    host.innerHTML = buildTreemapViz();
  }
}

function renderStats(){
  /* 足迹页总账：只读书架与胃口完成率，不随年份变；四季卡片已移至回顾页年度 */
  const dailyVals=Object.values(DAILY);
  // 书架 vs 已读：数字卡片（总量 + 按胃口的完成率）
  const shelf={}, readC={};
  ALL.forEach(b=>{ const k=b.g||'其他'; shelf[k]=(shelf[k]||0)+1; });
  ALL.filter(isRead).forEach(b=>{ const k=b.g||'其他'; readC[k]=(readC[k]||0)+1; });
  const shelfTotal=ALL.length||1;
  const readTotal=ALL.filter(isRead).length;
  const pct=n=>(n/shelfTotal*100).toFixed(1)+'%';
  document.getElementById('rcRead').textContent=readTotal;
  document.getElementById('rcShelf').textContent=shelfTotal;
  document.getElementById('rcPct').textContent=pct(readTotal);
  /* 12-19 A3：数字主角版，无进度条（矩形书架图已表达进度），无需驱动条宽 */
  /* 12-16：按用户要求只留「一面书架」视图（同心圆 / 堆叠条去掉） */
  const gridWrap=document.getElementById('rcGridWrap');
  if(gridWrap) renderShelfInto(gridWrap);

  /* 胃口读完率 */
  const cap=document.getElementById('rcCap');
  if(cap){
    const rate=g=>shelf[g]?Math.round((readC[g]||0)/shelf[g]*100):0;
    const gs=['甜点','主食','菜肴','酒饮'].filter(g=>shelf[g]).sort((a,b)=>rate(b)-rate(a));
    cap.textContent=gs.length>=2?`${gs[0]}读完 ${rate(gs[0])}%，${gs[gs.length-1]}只啃 ${rate(gs[gs.length-1])}% —— 但翻过就作数`:'每一本翻过的，都算数';
  }
  renderAppBubble();   /* 12-13 新增：四胃口定位图（总账，不随年份变） */
}
/* 足迹页统一入口：总账（书架/地图/路线）不随年份变；年度块+月度块按当前年份联动。
   年份筛选在页顶 mmini/mmenu，选 all 时年度走跨年汇总、月度走全部月份。 */
function renderFootprint(){
  renderStats(); renderMap(); renderCloud();
  renderMonthly();   /* 内部已含 renderYearTabs，不再重复调用 */
}
/* ============ 阅读日历（独立日历页 · 一天读了哪几本 · 连续阅读甘特条） ========
   数据：window.__BUNDLE__['book_daily_full.json'].dayBooks = { 'YYYY-MM-DD': [[书名, 秒], ...] }
   同一本书连续读的日期合并成一条横条跨日拉长（书名得以完整显示），跨周按周切段；
   同一天读多本时按 lane 上下分层，避免重叠。日期底格 + 绝对定位横条共用的坐标系。 */
let _rcState={ym:'',inited:false};
let _rcCats=null; // 日历类别筛选集合；null=全部。元素：主食/菜肴/甜点/酒饮/听书
const RC_GAP=5, RC_DAY_H=22, RC_LANE_H=19, RC_PAD=6, RC_MIN_ROW=62;
/* ===== 手绘风日历装饰（仅 body.hand 显示）：荧光笔书条 / 井字格 / 今日手绘圈 =====
   颜色全部走 CSS 变量（--bc 分类色 / --accent-d 今日），不写死季节色；确定性伪随机让同一本书笔迹稳定不闪。 */
function _rcHash(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)}
function _rcRng(seed){let x=seed||1;return()=>{x=(x*1103515245+12345)&0x7fffffff;return x/0x7fffffff}}
function _rcRibbon(x0,x1,cy,half,r){
  const steps=8,cap=Math.min(half*1.15,(x1-x0)/2),tilt=(r()-.5)*1.0;
  const yT=t=>cy-half+tilt*(t-.5)+(r()-.5)*.55;
  const yB=t=>cy+half+tilt*(t-.5)+(r()-.5)*.55;
  const pts=[];
  for(let i=0;i<=steps;i++){const t=i/steps;pts.push([x0+cap+(x1-x0-2*cap)*t,yT(t)])}
  for(let i=1;i<7;i++){const a=-Math.PI/2+Math.PI*i/7;pts.push([x1-cap+cap*Math.cos(a),cy+half*Math.sin(a)])}
  for(let i=steps;i>=0;i--){const t=i/steps;pts.push([x0+cap+(x1-x0-2*cap)*t,yB(t)])}
  for(let i=1;i<7;i++){const a=Math.PI/2+Math.PI*i/7;pts.push([x0+cap+cap*Math.cos(a),cy+half*Math.sin(a)])}
  return 'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
}
/* 一条书条的荧光笔 SVG：两道圆帽笔触，偏移仅 0.6px（保留轻微叠色、不头晕） */
function _rcInkSvg(name,span){
  /* 12-12 R33：笔触中心锁定在 8.7（两道笔触叠加后视觉中心≈9，缩放后正好压在 19px 书条的文字中线）。
     此前 cy=8+r()*2 让每条书条的笔触中心 randomly 上下漂 2px，乡土中国/编舟记看着字偏上。
     手抖只保留在边缘路径 _rcRibbon 里，不再动中心。 */
  const r=_rcRng(_rcHash(name)),W=Math.round(span*40+8),H=18,cy=8.7+(r()-.5)*0.5;
  const d1=_rcRibbon(2,W-2,cy,5.6,r), d2=_rcRibbon(2,W-2,cy+0.6,5.3,r);
  /* 12-11：原 opacity .30/.22 太淡，分类色几乎看不出、看着像灰条。
     提到 .52/.40 让四季主题色清楚显出来（按胃口深浅仍有层次）。 */
  return `<svg class="rc-ink" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><g filter="url(#rcHandRough)"><path d="${d1}" fill="var(--bc)" opacity=".52"/><path d="${d2}" fill="var(--bc)" opacity=".40"/></g></svg>`;
}
/* 今日日期手绘圈：两笔徒手圈。圆心严格锁在 viewBox 中心 (12,12)，半径~10，
   两笔只在起收笔处轻微搭接错位，保证数字落在圈正中（12-12 曾因路径偏右下、双笔错位过大看着不居中）。 */
function _rcRingSvg(){
  const d1="M12 2.1 C17.4 2.1 21.9 6.6 21.9 12 C21.9 17.4 17.4 21.9 12 21.9 C6.6 21.9 2.1 17.4 2.1 12 C2.1 6.6 6.6 2.1 12 2.1 C12.5 2.1 12.9 2.2 13.3 2.4";
  const d2="M11.2 2.4 C6.1 2.8 2.3 7.1 2.3 12.1 C2.3 17.2 6.7 21.7 12.1 21.7 C17.4 21.7 21.7 17.2 21.7 11.9 C21.7 6.8 17.3 2.4 12 2.4 C11.6 2.4 11.3 2.5 11.0 2.7";
  return `<svg class="rc-ring" viewBox="0 0 24 24" aria-hidden="true"><path d="${d1}" fill="none" stroke="var(--accent-d)" stroke-width="1.6" stroke-linecap="round" filter="url(#rcRingRough)"/><path d="${d2}" fill="none" stroke="var(--accent-d)" stroke-width="1" stroke-linecap="round" opacity=".5" filter="url(#rcRingRough)"/></svg>`;
}
/* 未读日的徒手斜线：一组不规则短斜线，长度/间距/角度都带抖动，避免 repeating-linear-gradient 的尺子感 */
function _rcFutureSvg(){
  const r=_rcRng(77123);let s='';
  for(let i=0;i<9;i++){
    const x=-30+i*14, wob=(r()-.5)*4, len=26+r()*10;
    s+=`<path d="M${x} 4 q${wob.toFixed(1)} ${(len/2).toFixed(1)} ${(wob*1.6).toFixed(1)} ${len.toFixed(1)}" stroke="var(--line)" stroke-width="1" fill="none" opacity=".55" stroke-linecap="round"/>`;
  }
  return `<svg class="rc-future-ink" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
}
/* 井字格：6 条竖线贯穿全月 + 每周一条横线，横线位置跟真实 rowTop 走。
   12-12 r30：常规版＝笔直细线（rl-straight），手绘版＝徒手抖动线（rl-sketch），两套同时输出由 CSS 按 body.hand 切换。
   竖线必须画到 acc（含终点）：原来循环步长 18 可能停在 acc 之前，导致最下面那条横线和竖线接不上。 */
function _rcGridSvg(weekN,rowTop,acc){
  const W=1000,r=_rcRng(20261210);
  // 竖线的 x 位置（+轻微抖动只用于手绘版）
  const xs=Array.from({length:6},(_,i)=>({base:(i+1)*W/7, sketch:r()}));
  // 横线基准 y：每周一条 + 最下边界
  const ys=[...rowTop,acc];
  // ---- 常规版：完全笔直、无抖动 ----
  let straight='';
  /* 12-12 R32：格线走四季色 --hc4（原来 --line 是米灰、手绘还写死 #968d80），两版都随季节换色 */
  for(const o of xs) straight+=`<line x1="${o.base.toFixed(1)}" y1="0" x2="${o.base.toFixed(1)}" y2="${acc}" stroke="var(--hc4)" stroke-width="1" fill="none" opacity=".55" vector-effect="non-scaling-stroke"/>`;
  for(const y of ys) straight+=`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="var(--hc4)" stroke-width="1" fill="none" opacity=".55" vector-effect="non-scaling-stroke"/>`;
  // ---- 手绘版：徒手抖动（竖线终点强制落到 acc，保证与底部横线相接） ----
  let sketch='';
  for(const o of xs){let d=`M${o.base.toFixed(1)} 0`;
    for(let yy=18;yy<acc;yy+=18)d+=` L${(o.base+(r()-.5)*3).toFixed(1)} ${yy}`;
    d+=` L${(o.base+(r()-.5)*1.5).toFixed(1)} ${acc}`;  // 终点补齐到 acc
    sketch+=`<path d="${d}" stroke="var(--hc4)" stroke-width="1" fill="none" opacity=".5" vector-effect="non-scaling-stroke"/>`}
  const hLine=y=>{let d=`M0 ${y}`;for(let xx=22;xx<W;xx+=22)d+=` L${xx} ${(y+(r()-.5)*2.6).toFixed(1)}`;d+=` L${W} ${y}`;return d;};
  for(const y of ys) sketch+=`<path d="${hLine(y)}" stroke="var(--hc4)" stroke-width="1" fill="none" opacity=".5" vector-effect="non-scaling-stroke"/>`;
  /* viewBox 上下各留 4px 呼吸位：手绘首末横线抖动 ±1.3px 原本压在边界被裁成断续，
     配合 CSS .rc-grid-svg 的 top:-4px/height:+8px，仍与 rowTop 的像素坐标一一对应。 */
  return `<svg class="rc-grid-svg" viewBox="0 -4 ${W} ${acc+8}" preserveAspectRatio="none" aria-hidden="true"><g class="rl-straight">${straight}</g><g class="rl-sketch">${sketch}</g></svg>`;
}
/* 全局滤镜只注入一次：笔触毛边 */
function _rcEnsureHandDefs(){
  if(document.getElementById('rcHandDefs')) return;
  const d=document.createElement('div');d.id='rcHandDefs';
  d.innerHTML='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="rcHandRough" x="-8%" y="-40%" width="116%" height="180%"><feTurbulence type="fractalNoise" baseFrequency="0.05 0.16" numOctaves="3" seed="7" result="nz"/><feDisplacementMap in="SourceGraphic" in2="nz" scale="1.9" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="rcRingRough" x="-25%" y="-25%" width="150%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="0.09 0.11" numOctaves="2" seed="13" result="nz"/><feDisplacementMap in="SourceGraphic" in2="nz" scale="0.9" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>';
  document.body.appendChild(d);
}
function initReadCal(){
  const box=document.getElementById('readCal'); if(!box) return;
  const B=window.__BUNDLE__||{};
  if(!B['book_daily_full.json']) return;
  window.__RC_DATA__=B['book_daily_full.json'];
  const db=window.__RC_DATA__.dayBooks||{};
  const days=Object.keys(db).sort();
  if(!days.length) return;
  if(!_rcState.ym) _rcState.ym=days[days.length-1].slice(0,7);
  if(!_rcState.inited){
    _rcState.inited=true;
    const pv=document.getElementById('rcPrev'), nx=document.getElementById('rcNext');
    if(pv) pv.onclick=()=>rcShiftMonth(-1);
    if(nx) nx.onclick=()=>rcShiftMonth(1);
    /* 点年月展开快速跳月面板；点别处收起 */
    const ymEl=document.getElementById('rcYm'), mjPanel=document.getElementById('rcMonths');
    if(ymEl&&mjPanel){
      ymEl.onclick=e=>{ e.stopPropagation(); mjPanel.classList.toggle('on'); };
      ymEl.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); mjPanel.classList.toggle('on'); } };
      document.addEventListener('click',ev=>{ if(!mjPanel.contains(ev.target)&&ev.target!==ymEl) mjPanel.classList.remove('on'); });
    }
    const td=document.getElementById('rcToday'); if(td) td.onclick=rcGoToday;
    // 类别筛选：全选互斥，勾选后重绘
    const flt=document.getElementById('rcFilter');
    if(flt){
      flt.addEventListener('change',e=>{
        const boxes=[...flt.querySelectorAll('input[data-cat]')];
        const all=boxes.find(b=>b.dataset.cat==='__all');
        if(e.target===all){
          boxes.forEach(b=>{ if(b!==all) b.checked=all.checked; });
        }else{
          const others=boxes.filter(b=>b!==all);
          all.checked=others.every(b=>b.checked);
        }
        const picked=boxes.filter(b=>b!==all&&b.checked).map(b=>b.dataset.cat);
        _rcCats=(picked.length===5)?null:new Set(picked);
        const cnt=document.getElementById('rcFilterCnt');
        if(cnt) cnt.textContent=_rcCats?picked.join('/'):'全';
        renderReadCal();
        if(typeof renderCalMonthPanel==='function') renderCalMonthPanel();
      });
    }
  }
  renderReadCal();
  if(typeof renderCalMonthPanel==='function') renderCalMonthPanel();
}
function rcShiftMonth(d){
  const [y,m]=_rcState.ym.split('-').map(Number);
  const dt=new Date(y,m-1+d,1);
  _rcState.ym=dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0');
  renderReadCal();
  if(typeof renderCalMonthPanel==='function') renderCalMonthPanel();  /* 下方月度块跟着翻月 */
}
function renderReadCal(){
  const box=document.getElementById('readCal'); if(!box||!window.__RC_DATA__) return;
  const data=window.__RC_DATA__, db=data.dayBooks||{}, books=data.books||{};
  const listenD=((window.__BUNDLE__||{})['listen_daily.json']||{}).days||{}; // 每日听书秒数（差值法）
  const LN=(window.__BUNDLE__||{})['listen_named.json']||{};   // 听书逐日书名 + 收听起止
  const listenNames=LN.names||{}, listenBooks=LN.books||{};
  const isAudioTitle=t=>t===AUDIO||Object.prototype.hasOwnProperty.call(listenBooks,t);
  const [y,m]=_rcState.ym.split('-').map(Number);
  const ym=document.getElementById('rcYm'); if(ym) ym.textContent=y+' 年 '+m+' 月';
  // 书名 -> 胃口 / 是否读完
  const meta={};
  Object.keys(books).forEach(t=>{ const b=books[t]; meta[t]={g:b.g||'其他',fin:!!b.finished||b.r===1}; });
  ALL.forEach(b=>{ if(!meta[b.t]&&(b.r===1||b.rt)) meta[b.t]={g:b.g||'其他',fin:b.r===1}; });
  const GCLS={'主食':'s-zhu','菜肴':'s-cai','甜点':'s-tian','酒饮':'s-jiu'};
  const AUDIO='🎧 听书';
  // 类别筛选：判断某书名是否属于当前勾选类别
  const catOf=t=>isAudioTitle(t)?'听书':(meta[t]&&meta[t].g)||'其他';
  const passCat=t=>!_rcCats||_rcCats.has(catOf(t));
  const shortName=t=>String(t||'').replace(/[（(][^）)]*[）)]\s*$/,'').trim(); // 书名末尾括号副标题不显示（沿用旧约定）
  const daysIn=new Date(y,m,0).getDate();
  const start=(new Date(y,m-1,1).getDay()+6)%7; // 周一=0
  const weekN=Math.ceil((start+daysIn)/7);
  const today=new Date(); const todayS=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
  const dsOf=d=>y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  const MIN_SEC=180; // 日历只显示当日 >= 3 分钟的书，不足 3 分钟的碎阅读不列（原始数据不动）

  // 1) 当月 每天 -> [[书名,秒],...]；书名 -> [日,...]
  const bookDays={};
  for(let d=1;d<=daysIn;d++){
    const list=db[dsOf(d)]||[];
    list.forEach(([t,sec])=>{ if(sec<MIN_SEC) return; if(passCat(t)) (bookDays[t]||(bookDays[t]=[])).push(d); });
    if(listenD[dsOf(d)]>=MIN_SEC){ const an=listenNames[dsOf(d)]||AUDIO; if(passCat(an)) (bookDays[an]||(bookDays[an]=[])).push(d); } // 听书按真实专辑名并入，连续听同一专辑跨日拉长
  }
  // 日历旁标注：当月日历里实际列出的书（随筛选/3 分钟门槛变化）与合计小时
  const mTitles=Object.keys(bookDays);
  const mSec=mTitles.reduce((a,t)=>a+bookDays[t].reduce((b,d)=>b+(isAudioTitle(t)?(listenD[dsOf(d)]||0):((db[dsOf(d)]||[]).find(x=>x[0]===t)||[0,0])[1]),0),0);
  const rcStat=document.getElementById('rcStat');
  if(rcStat) rcStat.textContent=mTitles.length?`${mTitles.length} 本 · ${(mSec/3600).toFixed(1)}h`:'0 本';

  // 2) 每本书按连续日成段，跨周切成多条（日期底格每周一行）——连续读同一本 = 一条长线，书名才读得全
  const segs=[]; // {t,d0,d1,row,cs,ce,sec}
  Object.keys(bookDays).forEach(t=>{
    const ds=bookDays[t].slice().sort((a,b)=>a-b);
    let run=[ds[0]];
    const flush=()=>{
      let sub=[run[0]];
      const pushSub=()=>{
        const d0=sub[0], d1=sub[sub.length-1];
        const row=Math.floor((start+d0-1)/7);
        const cs=start+d0-1-row*7, ce=start+d1-1-row*7;
        let sec=0; for(let d=d0;d<=d1;d++){ sec+= isAudioTitle(t) ? (listenD[dsOf(d)]||0) : ((db[dsOf(d)]||[]).find(x=>x[0]===t)||[0,0])[1]; }
        segs.push({t,d0,d1,row,cs,ce,sec});
      };
      for(let i=1;i<run.length;i++){
        const rowPrev=Math.floor((start+run[i-1]-1)/7), rowCur=Math.floor((start+run[i]-1)/7);
        if(rowCur===rowPrev) sub.push(run[i]);
        else { pushSub(); sub=[run[i]]; }
      }
      pushSub(); run=[];
    };
    for(let i=1;i<ds.length;i++){
      if(ds[i]===ds[i-1]+1) run.push(ds[i]);
      else { flush(); run=[ds[i]]; }
    }
    flush();
  });
  // 3) lane 分配：同一本书整组共用一个 lane（跨周仍是同一水平线），且整组逐段查重，绝不重叠。
  //    旧版只给书的首段找空 lane，后续段直接沿用，会和同期别的书撞在一起 → 这里按书分组重排。
  const laneCols=[];   // lane -> [[row,cs,ce],...] 已占用区间
  const byBook={};
  segs.forEach(s=>{ (byBook[s.t]||(byBook[s.t]=[])).push(s); });
  const booksBySize=Object.keys(byBook).sort((a,b)=>{
    const span=arr=>Math.max(...arr.map(s=>s.ce-s.cs));
    return span(byBook[b])-span(byBook[a])||byBook[b].length-byBook[a].length;
  });
  booksBySize.forEach(t=>{
    const list=byBook[t];
    // 先找一条能同时容纳这本书所有段的 lane；找不到才逐段分开（宁可换行也不重叠）
    let ln=laneCols.findIndex(cols=>list.every(s=>cols.every(([r,a,b])=>r!==s.row||b<s.cs||a>s.ce)));
    if(ln>=0){
      list.forEach(s=>{ laneCols[ln].push([s.row,s.cs,s.ce]); s.lane=ln; });
    }else{
      list.forEach(s=>{
        let l=laneCols.findIndex(cols=>cols.every(([r,a,b])=>r!==s.row||b<s.cs||a>s.ce));
        if(l<0){ l=laneCols.length; laneCols.push([]); }
        laneCols[l].push([s.row,s.cs,s.ce]); s.lane=l;
      });
    }
  });
  const weekLanes=Array.from({length:weekN},()=>[]);
  segs.forEach(s=>{ weekLanes[s.row].push(s.lane); });
  const rowH=weekLanes.map(ls=>Math.max(RC_MIN_ROW,RC_DAY_H+(ls.length?Math.max(...ls)+1:0)*RC_LANE_H+RC_PAD));
  const rowTop=[]; let acc=0; rowH.forEach(h=>{ rowTop.push(acc); acc+=h; });
  box.style.height=acc+'px';
  // 4) 坐标（百分比随宽度自适应，top 用 px）
  const colPct=c=>`calc(${c}*(100% - ${6*RC_GAP}px)/7 + ${c}*${RC_GAP}px)`;
  const cellW=`calc((100% - ${6*RC_GAP}px)/7)`;

  let html='';
  // 4a0) 手绘风井字格背景（常规风由 CSS 隐藏）：竖线贯穿全月 + 横线按周，位置跟真实 rowTop 走
  _rcEnsureHandDefs();
  html+=_rcGridSvg(weekN,rowTop,acc);
  // 4a) 日期底格（背景层）：未来日期淡化，与已读的日子区分
  for(let i=0;i<weekN*7;i++){
    const row=Math.floor(i/7), col=i%7, d=i-start+1;
    if(d<1||d>daysIn){ continue; }
    const ds=dsOf(d);
    const isToday=ds===todayS, isFuture=ds>todayS;
    html+=`<div class="rc-daycell${isToday?' today':''}${isFuture?' future':''}" style="left:${colPct(col)};width:${cellW};top:${rowTop[row]}px;height:${rowH[row]-RC_GAP}px"><div class="rc-d"><span>${d}</span></div>${isToday?_rcRingSvg():''}</div>`;
  }
  // 4b) 连续阅读横条（覆盖层）：连续读同一本 = 一条长线，书名能读全；不在日历上打勾
  segs.sort((a,b)=>a.row-b.row||a.lane-b.lane||a.cs-b.cs).forEach(s=>{
    const isAudio=isAudioTitle(s.t);
    const mm=meta[s.t]||{g:'其他',fin:false}, cls=isAudio?'s-audio':(GCLS[mm.g]||'s-zhu');
    const span=s.ce-s.cs+1;
    const left=`calc(${s.cs}*(100% - ${6*RC_GAP}px)/7 + ${s.cs}*${RC_GAP}px)`;
    const width=`calc(${span}*(100% - ${6*RC_GAP}px)/7 + ${span-1}*${RC_GAP}px)`;
    const top=rowTop[s.row]+RC_DAY_H+s.lane*RC_LANE_H;
    const mins=Math.round(s.sec/60), disp=shortName(s.t);
    const _days=bookDays[s.t].join(',');
    html+=`<div class="rc-span ${cls}" data-t="${esc(s.t)}" data-days="${_days}" data-sec="${Math.round(s.sec)}" data-g="${isAudio?'听书':(mm.g||'其他')}" data-fin="${mm.fin?'1':'0'}" style="left:${left};width:${width};top:${top}px" title="${esc(disp)} · ${s.d0===s.d1?s.d0+'日':s.d0+'–'+s.d1+'日'} · ${mins}分钟" onclick="openRcBook(this)">${_rcInkSvg(s.t,span)}<span class="nm">${esc(disp)}</span></div>`;
  });
  box.innerHTML=html;
  /* 有数据的月份列表 → 年月快速跳转面板（点顶部「2026 年 12 月」展开） */
  buildRcMonthJump();
}
/* ===== 日历：点年月快速跳月 / 回到本月 / 点书条看详情 ===== */
function rcDataMonths(){
  const B=window.__BUNDLE__||{}, db=(B['book_daily_full.json']||{}).dayBooks||{}, LD=(B['listen_daily.json']||{}).days||{};
  const set=new Set([...Object.keys(db),...Object.keys(LD)].map(s=>s.slice(0,7)));
  return [...set].filter(ym=>{
    const sec=Object.entries(db).filter(([d])=>d.startsWith(ym+'-')).reduce((a,[,arr])=>a+arr.reduce((x,[,s])=>x+(s>=180?s:0),0),0)
      +Object.entries(LD).filter(([d])=>d.startsWith(ym+'-')).reduce((a,[,s])=>a+(s>=180?s:0),0);
    return sec>0;
  }).sort();
}
function buildRcMonthJump(){
  const panel=document.getElementById('rcMonths'); if(!panel) return;
  const ym=rcDataMonths();
  const byYear={}; ym.forEach(x=>{const y=x.slice(0,4);(byYear[y]||(byYear[y]=[])).push(+x.slice(5,7));});
  let h='<div class="rc-mj-hd">跳到哪个月</div>';
  Object.keys(byYear).sort((a,b)=>b-a).forEach(y=>{
    h+=`<div class="rc-mj-yr">${y} 年</div><div class="rc-mj-grid">`;
    for(let m=1;m<=12;m++){
      const has=byYear[y].includes(m);
      h+=has?`<button type="button" class="rc-mj-m on" data-ym="${y}-${String(m).padStart(2,'0')}">${m}月</button>`
            :`<span class="rc-mj-m off">${m}月</span>`;
    }
    h+='</div>';
  });
  h+='<div class="rc-mj-foot">灰色月份还没有阅读记录</div>';
  panel.innerHTML=h;
  panel.querySelectorAll('button[data-ym]').forEach(b=>{
    if(b.dataset.ym===_rcState.ym) b.classList.add('cur');
    b.onclick=e=>{ e.stopPropagation(); _rcState.ym=b.dataset.ym; renderReadCal(); if(typeof renderCalMonthPanel==='function') renderCalMonthPanel(); panel.classList.remove('on'); };
  });
}
function rcGoToday(){
  const t=new Date(), ym=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0');
  _rcState.ym=ym; renderReadCal();
  if(typeof renderCalMonthPanel==='function') renderCalMonthPanel();
  const p=document.getElementById('rcMonths'); if(p) p.classList.remove('on');
}
function openRcBook(el){
  const t=el.dataset.t, days=(el.dataset.days||'').split(',').filter(Boolean).map(Number).sort((a,b)=>a-b);
  const sec=+el.dataset.sec||0, g=el.dataset.g||'其他', fin=el.dataset.fin==='1';
  const GCLS2={'主食':'s-zhu','菜肴':'s-cai','甜点':'s-tian','酒饮':'s-jiu','听书':'s-audio'};
  const [yy,mm]=_rcState.ym.split('-').map(Number);
  const dayStr=days.length===1?(days[0]+'日'):(days[0]+'日 – '+days[days.length-1]+'日');
  const card=document.getElementById('rcBookCard'), mask=document.getElementById('rcBookMask');
  if(!card||!mask) return;
  card.innerHTML=`<div class="rcbk-top"><span class="rcbk-cls ${GCLS2[g]||'s-zhu'}">${esc(g)}</span>${fin?'<span class="rcbk-fin">✓ 读完</span>':''}<button type="button" class="rcbk-x" onclick="closeRcBook()" aria-label="关闭">×</button></div>
    <div class="rcbk-name">${esc(t)}</div>
    <div class="rcbk-meta"><div><b>${dayStr}</b><span>${yy} 年 ${mm} 月 · 共 ${days.length} 天</span></div><div><b>${Math.round(sec/60)} <i>分钟</i></b><span>本月累计阅读</span></div></div>
    <div class="rcbk-days">${days.map(d=>`<span>${mm}/${d}</span>`).join('')}</div>`;
  mask.classList.add('on');
}
function closeRcBook(e){ const m=document.getElementById('rcBookMask'); if(m) m.classList.remove('on'); }
/* ============ 打卡区 点阵世界地图 ============ */
const FLAG={'中国':'🇨🇳','日本':'🇯🇵','韩国':'🇰🇷','美国':'🇺🇸','英国':'🇬🇧','法国':'🇫🇷','德国':'🇩🇪','希腊':'🇬🇷','阿富汗':'🇦🇫','马来西亚':'🇲🇾','哥伦比亚':'🇨🇴','俄罗斯':'🇷🇺','加拿大':'🇨🇦','意大利':'🇮🇹','西班牙':'🇪🇸','澳大利亚':'🇦🇺','印度':'🇮🇳','巴西':'🇧🇷','爱尔兰':'🇮🇪','奥地利':'🇦🇹','瑞士':'🇨🇭','瑞典':'🇸🇪','挪威':'🇳🇴','丹麦':'🇩🇰','荷兰':'🇳🇱','比利时':'🇧🇪','波兰':'🇵🇱','土耳其':'🇹🇷','伊朗':'🇮🇷','以色列':'🇮🇱','埃及':'🇪🇬','新西兰':'🇳🇿','墨西哥':'🇲🇽','阿根廷':'🇦🇷','智利':'🇨🇱','新加坡':'🇸🇬','越南':'🇻🇳','泰国':'🇹🇭','菲律宾':'🇵🇭','葡萄牙':'🇵🇹','芬兰':'🇫🇮','捷克':'🇨🇿','匈牙利':'🇭🇺','南非':'🇿🇦','朝鲜':'🇰🇵','其他':'🌍'};
let nationBooks={};
/* 国家 → 大洲映射（用于书架来源筛选） */
const CONTINENT_OF=(()=>{ const m={};
  const put=(c,ns)=>ns.forEach(n=>m[n]=c);
  put('亚洲',['中国','日本','韩国','阿富汗','马来西亚','印度','土耳其','伊朗','以色列','新加坡','越南','泰国','菲律宾','朝鲜']);
  put('欧洲',['英国','法国','德国','希腊','俄罗斯','意大利','西班牙','爱尔兰','奥地利','瑞士','瑞典','挪威','丹麦','荷兰','比利时','波兰','葡萄牙','芬兰','捷克','匈牙利','乌克兰']);
  put('北美洲',['美国','加拿大','墨西哥','古巴']);
  put('南美洲',['哥伦比亚','巴西','阿根廷','智利']);
  put('大洋洲',['澳大利亚','新西兰']);
  put('非洲',['埃及','南非']);
  return m;
})();
const CONT_ORDER=['亚洲','欧洲','北美洲','南美洲','大洋洲','非洲','其他'];
let curContinent='全部';  /* 足迹大洲筛选：全部/亚洲/欧洲/…，只作用于世界视角 */
/* 口味不再作为地图筛选维度：地图只回答「读到过哪些地方」 */
let curArea='全部';  /* 足迹南北筛选：全部/北方/南方，只作用于国内视角 */
/* 国内足迹：南北 → 省 → 书（按故事背景，神话/架空不计入） */
const CN_PROVINCES=[
  {p:'北京',area:'北方',city:'帝都与世事',ids:['840995','822995','3300141330']},
  {p:'山东',area:'北方',city:'高密 · 乡土叙事',ids:['26435421']},
  {p:'陕西',area:'北方',city:'西安 · 碑林与书',ids:['3300154844']},
  {p:'浙江',area:'南方',city:'人间海海',ids:['25131764']},
  {p:'广东',area:'南方',city:'岭南 · 食与城',ids:['3300103361']},
  {p:'云南',area:'南方',city:'边地小城',ids:['3300138109']},
  {p:'湖南',area:'南方',city:'中南腹地',ids:['32070899']}
];
const CN_AREAS=['北方','南方'];
/* 12-21 B版国内点状地图：3865 真实陆地点 + 省份归属预计算(idx=0..6对应下方7省,-1其它)。
   前端零射线法计算；四季色走 var(--hcN)，随主题自动切换。 */
const CN_LAND_DOTS=[[109.0,18.5,-1],[109.5,18.5,-1],[110.0,18.5,-1],[109.0,19.0,-1],[109.5,19.0,-1],[110.0,19.0,-1],[110.5,19.0,-1],[120.0,19.0,-1],[109.0,19.5,-1],[109.5,19.5,-1],[110.0,19.5,-1],[110.5,19.5,-1],[113.0,19.5,-1],[110.5,20.0,-1],[110.0,20.5,4],[110.5,20.5,4],[110.0,21.0,4],[110.5,21.0,4],[100.5,21.5,5],[101.5,21.5,5],[109.5,21.5,-1],[110.0,21.5,4],[110.5,21.5,4],[111.0,21.5,4],[100.0,22.0,5],[100.5,22.0,5],[101.0,22.0,5],[101.5,22.0,5],[107.0,22.0,-1],[107.5,22.0,-1],[108.0,22.0,-1],[108.5,22.0,-1],[109.0,22.0,-1],[109.5,22.0,-1],[110.0,22.0,-1],[110.5,22.0,4],[111.0,22.0,4],[111.5,22.0,4],[112.0,22.0,4],[112.5,22.0,4],[113.0,22.0,4],[99.5,22.5,5],[100.0,22.5,5],[100.5,22.5,5],[101.0,22.5,5],[101.5,22.5,5],[102.0,22.5,5],[103.0,22.5,5],[107.0,22.5,-1],[107.5,22.5,-1],[108.0,22.5,-1],[108.5,22.5,-1],[109.0,22.5,-1],[109.5,22.5,-1],[110.0,22.5,-1],[110.5,22.5,-1],[111.0,22.5,4],[111.5,22.5,4],[112.0,22.5,4],[112.5,22.5,4],[113.0,22.5,4],[113.5,22.5,4],[114.5,22.5,4],[120.5,22.5,-1],[100.0,23.0,5],[100.5,23.0,5],[101.0,23.0,5],[101.5,23.0,5],[102.0,23.0,5],[102.5,23.0,5],[103.0,23.0,5],[103.5,23.0,5],[104.0,23.0,5],[104.5,23.0,5],[106.0,23.0,-1],[106.5,23.0,-1],[107.0,23.0,-1],[107.5,23.0,-1],[108.0,23.0,-1],[108.5,23.0,-1],[109.0,23.0,-1],[109.5,23.0,-1],[110.0,23.0,-1],[110.5,23.0,-1],[111.0,23.0,-1],[111.5,23.0,4],[112.0,23.0,4],[112.5,23.0,4],[113.0,23.0,4],[113.5,23.0,4],[114.0,23.0,4],[114.5,23.0,4],[115.0,23.0,4],[115.5,23.0,4],[116.0,23.0,4],[116.5,23.0,4],[120.5,23.0,-1],[121.0,23.0,-1],[99.0,23.5,5],[99.5,23.5,5],[100.0,23.5,5],[100.5,23.5,5],[101.0,23.5,5],[101.5,23.5,5],[102.0,23.5,5],[102.5,23.5,5],[103.0,23.5,5],[103.5,23.5,5],[104.0,23.5,5],[104.5,23.5,5],[105.0,23.5,5],[105.5,23.5,5],[106.0,23.5,-1],[106.5,23.5,-1],[107.0,23.5,-1],[107.5,23.5,-1],[108.0,23.5,-1],[108.5,23.5,-1],[109.0,23.5,-1],[109.5,23.5,-1],[110.0,23.5,-1],[110.5,23.5,-1],[111.0,23.5,-1],[111.5,23.5,4],[112.0,23.5,4],[112.5,23.5,4],[113.0,23.5,4],[113.5,23.5,4],[114.0,23.5,4],[114.5,23.5,4],[115.0,23.5,4],[115.5,23.5,4],[116.0,23.5,4],[116.5,23.5,4],[120.5,23.5,-1],[121.0,23.5,-1],[121.5,23.5,-1],[99.0,24.0,5],[99.5,24.0,5],[100.0,24.0,5],[100.5,24.0,5],[101.0,24.0,5],[101.5,24.0,5],[102.0,24.0,5],[102.5,24.0,5],[103.0,24.0,5],[103.5,24.0,5],[104.0,24.0,5],[104.5,24.0,5],[105.0,24.0,5],[105.5,24.0,5],[106.0,24.0,5],[106.5,24.0,-1],[107.0,24.0,-1],[107.5,24.0,-1],[108.0,24.0,-1],[108.5,24.0,-1],[109.0,24.0,-1],[109.5,24.0,-1],[110.0,24.0,-1],[110.5,24.0,-1],[111.0,24.0,-1],[111.5,24.0,-1],[112.0,24.0,4],[112.5,24.0,4],[113.0,24.0,4],[113.5,24.0,4],[114.0,24.0,4],[114.5,24.0,4],[115.0,24.0,4],[115.5,24.0,4],[116.0,24.0,4],[116.5,24.0,4],[117.0,24.0,-1],[117.5,24.0,-1],[120.5,24.0,-1],[121.0,24.0,-1],[121.5,24.0,-1],[98.0,24.5,5],[98.5,24.5,5],[99.0,24.5,5],[99.5,24.5,5],[100.0,24.5,5],[100.5,24.5,5],[101.0,24.5,5],[101.5,24.5,5],[102.0,24.5,5],[102.5,24.5,5],[103.0,24.5,5],[103.5,24.5,5],[104.0,24.5,5],[104.5,24.5,5],[105.0,24.5,-1],[105.5,24.5,-1],[106.0,24.5,-1],[106.5,24.5,-1],[107.0,24.5,-1],[107.5,24.5,-1],[108.0,24.5,-1],[108.5,24.5,-1],[109.0,24.5,-1],[109.5,24.5,-1],[110.0,24.5,-1],[110.5,24.5,-1],[111.0,24.5,-1],[111.5,24.5,-1],[112.0,24.5,-1],[112.5,24.5,4],[113.0,24.5,4],[113.5,24.5,4],[114.0,24.5,4],[114.5,24.5,4],[115.0,24.5,4],[115.5,24.5,4],[116.0,24.5,4],[116.5,24.5,4],[117.0,24.5,-1],[117.5,24.5,-1],[118.0,24.5,-1],[121.0,24.5,-1],[121.5,24.5,-1],[98.0,25.0,5],[98.5,25.0,5],[99.0,25.0,5],[99.5,25.0,5],[100.0,25.0,5],[100.5,25.0,5],[101.0,25.0,5],[101.5,25.0,5],[102.0,25.0,5],[102.5,25.0,5],[103.0,25.0,5],[103.5,25.0,5],[104.0,25.0,5],[104.5,25.0,5],[105.0,25.0,-1],[105.5,25.0,-1],[106.0,25.0,-1],[106.5,25.0,-1],[107.0,25.0,-1],[107.5,25.0,-1],[108.0,25.0,-1],[108.5,25.0,-1],[109.0,25.0,-1],[109.5,25.0,-1],[110.0,25.0,-1],[110.5,25.0,-1],[111.0,25.0,6],[111.5,25.0,6],[112.0,25.0,6],[112.5,25.0,4],[113.0,25.0,4],[113.5,25.0,4],[114.0,25.0,4],[114.5,25.0,4],[115.0,25.0,-1],[115.5,25.0,-1],[116.0,25.0,-1],[116.5,25.0,-1],[117.0,25.0,-1],[117.5,25.0,-1],[118.0,25.0,-1],[118.5,25.0,-1],[119.0,25.0,-1],[121.5,25.0,-1],[122.0,25.0,-1],[98.5,25.5,5],[99.0,25.5,5],[99.5,25.5,5],[100.0,25.5,5],[100.5,25.5,5],[101.0,25.5,5],[101.5,25.5,5],[102.0,25.5,5],[102.5,25.5,5],[103.0,25.5,5],[103.5,25.5,5],[104.0,25.5,5],[104.5,25.5,-1],[105.0,25.5,-1],[105.5,25.5,-1],[106.0,25.5,-1],[106.5,25.5,-1],[107.0,25.5,-1],[107.5,25.5,-1],[108.0,25.5,-1],[108.5,25.5,-1],[109.0,25.5,-1],[109.5,25.5,-1],[110.0,25.5,-1],[110.5,25.5,-1],[111.0,25.5,-1],[111.5,25.5,6],[112.0,25.5,6],[112.5,25.5,6],[113.0,25.5,6],[113.5,25.5,6],[114.0,25.5,-1],[114.5,25.5,-1],[115.0,25.5,-1],[115.5,25.5,-1],[116.0,25.5,-1],[116.5,25.5,-1],[117.0,25.5,-1],[117.5,25.5,-1],[118.0,25.5,-1],[118.5,25.5,-1],[119.0,25.5,-1],[119.5,25.5,-1],[99.0,26.0,5],[99.5,26.0,5],[100.0,26.0,5],[100.5,26.0,5],[101.0,26.0,5],[101.5,26.0,5],[102.0,26.0,5],[102.5,26.0,5],[103.0,26.0,5],[103.5,26.0,5],[104.0,26.0,5],[104.5,26.0,-1],[105.0,26.0,-1],[105.5,26.0,-1],[106.0,26.0,-1],[106.5,26.0,-1],[107.0,26.0,-1],[107.5,26.0,-1],[108.0,26.0,-1],[108.5,26.0,-1],[109.0,26.0,-1],[109.5,26.0,-1],[110.0,26.0,-1],[110.5,26.0,-1],[111.0,26.0,-1],[111.5,26.0,6],[112.0,26.0,6],[112.5,26.0,6],[113.0,26.0,6],[113.5,26.0,6],[114.0,26.0,6],[114.5,26.0,-1],[115.0,26.0,-1],[115.5,26.0,-1],[116.0,26.0,-1],[116.5,26.0,-1],[117.0,26.0,-1],[117.5,26.0,-1],[118.0,26.0,-1],[118.5,26.0,-1],[119.0,26.0,-1],[119.5,26.0,-1],[99.0,26.5,5],[99.5,26.5,5],[100.0,26.5,5],[100.5,26.5,5],[101.0,26.5,5],[101.5,26.5,-1],[102.0,26.5,-1],[102.5,26.5,-1],[103.0,26.5,5],[103.5,26.5,5],[104.0,26.5,5],[104.5,26.5,5],[105.0,26.5,-1],[105.5,26.5,-1],[106.0,26.5,-1],[106.5,26.5,-1],[107.0,26.5,-1],[107.5,26.5,-1],[108.0,26.5,-1],[108.5,26.5,-1],[109.0,26.5,-1],[109.5,26.5,6],[110.0,26.5,6],[110.5,26.5,6],[111.0,26.5,6],[111.5,26.5,6],[112.0,26.5,6],[112.5,26.5,6],[113.0,26.5,6],[113.5,26.5,6],[114.0,26.5,6],[114.5,26.5,-1],[115.0,26.5,-1],[115.5,26.5,-1],[116.0,26.5,-1],[116.5,26.5,-1],[117.0,26.5,-1],[117.5,26.5,-1],[118.0,26.5,-1],[118.5,26.5,-1],[119.0,26.5,-1],[119.5,26.5,-1],[92.5,27.0,-1],[93.0,27.0,-1],[93.5,27.0,-1],[99.0,27.0,5],[99.5,27.0,5],[100.0,27.0,5],[100.5,27.0,5],[101.0,27.0,5],[101.5,27.0,-1],[102.0,27.0,-1],[102.5,27.0,-1],[103.0,27.0,5],[103.5,27.0,5],[104.0,27.0,-1],[104.5,27.0,-1],[105.0,27.0,-1],[105.5,27.0,-1],[106.0,27.0,-1],[106.5,27.0,-1],[107.0,27.0,-1],[107.5,27.0,-1],[108.0,27.0,-1],[108.5,27.0,-1],[109.0,27.0,-1],[109.5,27.0,-1],[110.0,27.0,6],[110.5,27.0,6],[111.0,27.0,6],[111.5,27.0,6],[112.0,27.0,6],[112.5,27.0,6],[113.0,27.0,6],[113.5,27.0,6],[114.0,27.0,-1],[114.5,27.0,-1],[115.0,27.0,-1],[115.5,27.0,-1],[116.0,27.0,-1],[116.5,27.0,-1],[117.0,27.0,-1],[117.5,27.0,-1],[118.0,27.0,-1],[118.5,27.0,-1],[119.0,27.0,-1],[119.5,27.0,-1],[120.0,27.0,-1],[89.0,27.5,-1],[92.0,27.5,-1],[92.5,27.5,-1],[93.0,27.5,-1],[93.5,27.5,-1],[94.0,27.5,-1],[99.0,27.5,5],[99.5,27.5,5],[100.0,27.5,5],[100.5,27.5,5],[101.0,27.5,-1],[101.5,27.5,-1],[102.0,27.5,-1],[102.5,27.5,-1],[103.0,27.5,-1],[103.5,27.5,5],[104.0,27.5,5],[104.5,27.5,5],[105.0,27.5,5],[105.5,27.5,-1],[106.0,27.5,-1],[106.5,27.5,-1],[107.0,27.5,-1],[107.5,27.5,-1],[108.0,27.5,-1],[108.5,27.5,-1],[109.0,27.5,-1],[109.5,27.5,6],[110.0,27.5,6],[110.5,27.5,6],[111.0,27.5,6],[111.5,27.5,6],[112.0,27.5,6],[112.5,27.5,6],[113.0,27.5,6],[113.5,27.5,6],[114.0,27.5,-1],[114.5,27.5,-1],[115.0,27.5,-1],[115.5,27.5,-1],[116.0,27.5,-1],[116.5,27.5,-1],[117.0,27.5,-1],[117.5,27.5,-1],[118.0,27.5,-1],[118.5,27.5,-1],[119.0,27.5,3],[119.5,27.5,-1],[120.0,27.5,3],[120.5,27.5,3],[86.0,28.0,-1],[86.5,28.0,-1],[87.0,28.0,-1],[87.5,28.0,-1],[88.0,28.0,-1],[89.0,28.0,-1],[91.0,28.0,-1],[91.5,28.0,-1],[92.0,28.0,-1],[92.5,28.0,-1],[93.0,28.0,-1],[93.5,28.0,-1],[94.0,28.0,-1],[94.5,28.0,-1],[95.0,28.0,-1],[97.0,28.0,-1],[98.5,28.0,5],[99.0,28.0,5],[99.5,28.0,5],[100.0,28.0,5],[100.5,28.0,-1],[101.0,28.0,-1],[101.5,28.0,-1],[102.0,28.0,-1],[102.5,28.0,-1],[103.0,28.0,-1],[103.5,28.0,-1],[104.0,28.0,5],[104.5,28.0,-1],[105.0,28.0,5],[105.5,28.0,-1],[106.0,28.0,-1],[106.5,28.0,-1],[107.0,28.0,-1],[107.5,28.0,-1],[108.0,28.0,-1],[108.5,28.0,-1],[109.0,28.0,-1],[109.5,28.0,6],[110.0,28.0,6],[110.5,28.0,6],[111.0,28.0,6],[111.5,28.0,6],[112.0,28.0,6],[112.5,28.0,6],[113.0,28.0,6],[113.5,28.0,6],[114.0,28.0,-1],[114.5,28.0,-1],[115.0,28.0,-1],[115.5,28.0,-1],[116.0,28.0,-1],[116.5,28.0,-1],[117.0,28.0,-1],[117.5,28.0,-1],[118.0,28.0,-1],[118.5,28.0,-1],[119.0,28.0,3],[119.5,28.0,3],[120.0,28.0,3],[120.5,28.0,3],[121.0,28.0,3],[85.5,28.5,-1],[86.0,28.5,-1],[86.5,28.5,-1],[87.0,28.5,-1],[87.5,28.5,-1],[88.0,28.5,-1],[88.5,28.5,-1],[89.0,28.5,-1],[89.5,28.5,-1],[90.0,28.5,-1],[90.5,28.5,-1],[91.0,28.5,-1],[91.5,28.5,-1],[92.0,28.5,-1],[92.5,28.5,-1],[93.0,28.5,-1],[93.5,28.5,-1],[94.0,28.5,-1],[94.5,28.5,-1],[95.0,28.5,-1],[95.5,28.5,-1],[96.0,28.5,-1],[96.5,28.5,-1],[97.0,28.5,-1],[97.5,28.5,-1],[98.0,28.5,-1],[98.5,28.5,-1],[99.0,28.5,5],[99.5,28.5,5],[100.0,28.5,5],[100.5,28.5,-1],[101.0,28.5,-1],[101.5,28.5,-1],[102.0,28.5,-1],[102.5,28.5,-1],[103.0,28.5,-1],[103.5,28.5,-1],[104.0,28.5,5],[104.5,28.5,-1],[105.0,28.5,-1],[105.5,28.5,-1],[106.0,28.5,-1],[106.5,28.5,-1],[107.0,28.5,-1],[107.5,28.5,-1],[108.0,28.5,-1],[108.5,28.5,-1],[109.0,28.5,-1],[109.5,28.5,6],[110.0,28.5,6],[110.5,28.5,6],[111.0,28.5,6],[111.5,28.5,6],[112.0,28.5,6],[112.5,28.5,6],[113.0,28.5,6],[113.5,28.5,6],[114.0,28.5,6],[114.5,28.5,-1],[115.0,28.5,-1],[115.5,28.5,-1],[116.0,28.5,-1],[116.5,28.5,-1],[117.0,28.5,-1],[117.5,28.5,-1],[118.0,28.5,-1],[118.5,28.5,3],[119.0,28.5,3],[119.5,28.5,3],[120.0,28.5,3],[120.5,28.5,3],[121.0,28.5,3],[121.5,28.5,3],[84.5,29.0,-1],[85.0,29.0,-1],[85.5,29.0,-1],[86.0,29.0,-1],[86.5,29.0,-1],[87.0,29.0,-1],[87.5,29.0,-1],[88.0,29.0,-1],[88.5,29.0,-1],[89.0,29.0,-1],[89.5,29.0,-1],[90.0,29.0,-1],[90.5,29.0,-1],[91.0,29.0,-1],[91.5,29.0,-1],[92.0,29.0,-1],[92.5,29.0,-1],[93.0,29.0,-1],[93.5,29.0,-1],[94.0,29.0,-1],[94.5,29.0,-1],[95.0,29.0,-1],[95.5,29.0,-1],[96.0,29.0,-1],[96.5,29.0,-1],[97.0,29.0,-1],[97.5,29.0,-1],[98.0,29.0,-1],[98.5,29.0,-1],[99.0,29.0,5],[99.5,29.0,-1],[100.0,29.0,-1],[100.5,29.0,-1],[101.0,29.0,-1],[101.5,29.0,-1],[102.0,29.0,-1],[102.5,29.0,-1],[103.0,29.0,-1],[103.5,29.0,-1],[104.0,29.0,-1],[104.5,29.0,-1],[105.0,29.0,-1],[105.5,29.0,-1],[106.0,29.0,-1],[106.5,29.0,-1],[107.0,29.0,-1],[107.5,29.0,-1],[108.0,29.0,-1],[108.5,29.0,-1],[109.0,29.0,-1],[109.5,29.0,6],[110.0,29.0,6],[110.5,29.0,6],[111.0,29.0,6],[111.5,29.0,6],[112.0,29.0,6],[112.5,29.0,6],[113.0,29.0,6],[113.5,29.0,6],[114.0,29.0,-1],[114.5,29.0,-1],[115.0,29.0,-1],[115.5,29.0,-1],[116.0,29.0,-1],[116.5,29.0,-1],[117.0,29.0,-1],[117.5,29.0,-1],[118.0,29.0,-1],[118.5,29.0,3],[119.0,29.0,3],[119.5,29.0,3],[120.0,29.0,3],[120.5,29.0,3],[121.0,29.0,3],[121.5,29.0,3],[83.5,29.5,-1],[84.0,29.5,-1],[84.5,29.5,-1],[85.0,29.5,-1],[85.5,29.5,-1],[86.0,29.5,-1],[86.5,29.5,-1],[87.0,29.5,-1],[87.5,29.5,-1],[88.0,29.5,-1],[88.5,29.5,-1],[89.0,29.5,-1],[89.5,29.5,-1],[90.0,29.5,-1],[90.5,29.5,-1],[91.0,29.5,-1],[91.5,29.5,-1],[92.0,29.5,-1],[92.5,29.5,-1],[93.0,29.5,-1],[93.5,29.5,-1],[94.0,29.5,-1],[94.5,29.5,-1],[95.0,29.5,-1],[95.5,29.5,-1],[96.0,29.5,-1],[96.5,29.5,-1],[97.0,29.5,-1],[97.5,29.5,-1],[98.0,29.5,-1],[98.5,29.5,-1],[99.0,29.5,-1],[99.5,29.5,-1],[100.0,29.5,-1],[100.5,29.5,-1],[101.0,29.5,-1],[101.5,29.5,-1],[102.0,29.5,-1],[102.5,29.5,-1],[103.0,29.5,-1],[103.5,29.5,-1],[104.0,29.5,-1],[104.5,29.5,-1],[105.0,29.5,-1],[105.5,29.5,-1],[106.0,29.5,-1],[106.5,29.5,-1],[107.0,29.5,-1],[107.5,29.5,-1],[108.0,29.5,-1],[108.5,29.5,-1],[109.0,29.5,-1],[109.5,29.5,6],[110.0,29.5,6],[110.5,29.5,6],[111.0,29.5,6],[111.5,29.5,6],[112.0,29.5,6],[112.5,29.5,6],[113.0,29.5,6],[113.5,29.5,6],[114.0,29.5,-1],[114.5,29.5,-1],[115.0,29.5,-1],[115.5,29.5,-1],[116.0,29.5,-1],[116.5,29.5,-1],[117.0,29.5,-1],[117.5,29.5,-1],[118.0,29.5,-1],[118.5,29.5,3],[119.0,29.5,3],[119.5,29.5,3],[120.0,29.5,3],[120.5,29.5,3],[121.0,29.5,3],[121.5,29.5,3],[82.5,30.0,-1],[83.0,30.0,-1],[83.5,30.0,-1],[84.0,30.0,-1],[84.5,30.0,-1],[85.0,30.0,-1],[85.5,30.0,-1],[86.0,30.0,-1],[86.5,30.0,-1],[87.0,30.0,-1],[87.5,30.0,-1],[88.0,30.0,-1],[88.5,30.0,-1],[89.0,30.0,-1],[89.5,30.0,-1],[90.0,30.0,-1],[90.5,30.0,-1],[91.0,30.0,-1],[91.5,30.0,-1],[92.0,30.0,-1],[92.5,30.0,-1],[93.0,30.0,-1],[93.5,30.0,-1],[94.0,30.0,-1],[94.5,30.0,-1],[95.0,30.0,-1],[95.5,30.0,-1],[96.0,30.0,-1],[96.5,30.0,-1],[97.0,30.0,-1],[97.5,30.0,-1],[98.0,30.0,-1],[98.5,30.0,-1],[99.0,30.0,-1],[99.5,30.0,-1],[100.0,30.0,-1],[100.5,30.0,-1],[101.0,30.0,-1],[101.5,30.0,-1],[102.0,30.0,-1],[102.5,30.0,-1],[103.0,30.0,-1],[103.5,30.0,-1],[104.0,30.0,-1],[104.5,30.0,-1],[105.0,30.0,-1],[105.5,30.0,-1],[106.0,30.0,-1],[106.5,30.0,-1],[107.0,30.0,-1],[107.5,30.0,-1],[108.0,30.0,-1],[108.5,30.0,-1],[109.0,30.0,-1],[109.5,30.0,-1],[110.0,30.0,-1],[110.5,30.0,-1],[111.0,30.0,6],[111.5,30.0,-1],[112.0,30.0,-1],[112.5,30.0,-1],[113.0,30.0,-1],[113.5,30.0,-1],[114.0,30.0,-1],[114.5,30.0,-1],[115.0,30.0,-1],[115.5,30.0,-1],[116.0,30.0,-1],[116.5,30.0,-1],[117.0,30.0,-1],[117.5,30.0,-1],[118.0,30.0,-1],[118.5,30.0,-1],[119.0,30.0,3],[119.5,30.0,3],[120.0,30.0,3],[120.5,30.0,3],[121.0,30.0,3],[121.5,30.0,3],[80.5,30.5,-1],[81.0,30.5,-1],[81.5,30.5,-1],[82.0,30.5,-1],[82.5,30.5,-1],[83.0,30.5,-1],[83.5,30.5,-1],[84.0,30.5,-1],[84.5,30.5,-1],[85.0,30.5,-1],[85.5,30.5,-1],[86.0,30.5,-1],[86.5,30.5,-1],[87.0,30.5,-1],[87.5,30.5,-1],[88.0,30.5,-1],[88.5,30.5,-1],[89.0,30.5,-1],[89.5,30.5,-1],[90.0,30.5,-1],[90.5,30.5,-1],[91.0,30.5,-1],[91.5,30.5,-1],[92.0,30.5,-1],[92.5,30.5,-1],[93.0,30.5,-1],[93.5,30.5,-1],[94.0,30.5,-1],[94.5,30.5,-1],[95.0,30.5,-1],[95.5,30.5,-1],[96.0,30.5,-1],[96.5,30.5,-1],[97.0,30.5,-1],[97.5,30.5,-1],[98.0,30.5,-1],[98.5,30.5,-1],[99.0,30.5,-1],[99.5,30.5,-1],[100.0,30.5,-1],[100.5,30.5,-1],[101.0,30.5,-1],[101.5,30.5,-1],[102.0,30.5,-1],[102.5,30.5,-1],[103.0,30.5,-1],[103.5,30.5,-1],[104.0,30.5,-1],[104.5,30.5,-1],[105.0,30.5,-1],[105.5,30.5,-1],[106.0,30.5,-1],[106.5,30.5,-1],[107.0,30.5,-1],[107.5,30.5,-1],[108.0,30.5,-1],[108.5,30.5,-1],[109.0,30.5,-1],[109.5,30.5,-1],[110.0,30.5,-1],[110.5,30.5,-1],[111.0,30.5,-1],[111.5,30.5,-1],[112.0,30.5,-1],[112.5,30.5,-1],[113.0,30.5,-1],[113.5,30.5,-1],[114.0,30.5,-1],[114.5,30.5,-1],[115.0,30.5,-1],[115.5,30.5,-1],[116.0,30.5,-1],[116.5,30.5,-1],[117.0,30.5,-1],[117.5,30.5,-1],[118.0,30.5,-1],[118.5,30.5,-1],[119.0,30.5,-1],[119.5,30.5,3],[120.0,30.5,3],[120.5,30.5,3],[121.0,30.5,3],[80.0,31.0,-1],[80.5,31.0,-1],[81.0,31.0,-1],[81.5,31.0,-1],[82.0,31.0,-1],[82.5,31.0,-1],[83.0,31.0,-1],[83.5,31.0,-1],[84.0,31.0,-1],[84.5,31.0,-1],[85.0,31.0,-1],[85.5,31.0,-1],[86.0,31.0,-1],[86.5,31.0,-1],[87.0,31.0,-1],[87.5,31.0,-1],[88.0,31.0,-1],[88.5,31.0,-1],[89.0,31.0,-1],[89.5,31.0,-1],[90.0,31.0,-1],[90.5,31.0,-1],[91.0,31.0,-1],[91.5,31.0,-1],[92.0,31.0,-1],[92.5,31.0,-1],[93.0,31.0,-1],[93.5,31.0,-1],[94.0,31.0,-1],[94.5,31.0,-1],[95.0,31.0,-1],[95.5,31.0,-1],[96.0,31.0,-1],[96.5,31.0,-1],[97.0,31.0,-1],[97.5,31.0,-1],[98.0,31.0,-1],[98.5,31.0,-1],[99.0,31.0,-1],[99.5,31.0,-1],[100.0,31.0,-1],[100.5,31.0,-1],[101.0,31.0,-1],[101.5,31.0,-1],[102.0,31.0,-1],[102.5,31.0,-1],[103.0,31.0,-1],[103.5,31.0,-1],[104.0,31.0,-1],[104.5,31.0,-1],[105.0,31.0,-1],[105.5,31.0,-1],[106.0,31.0,-1],[106.5,31.0,-1],[107.0,31.0,-1],[107.5,31.0,-1],[108.0,31.0,-1],[108.5,31.0,-1],[109.0,31.0,-1],[109.5,31.0,-1],[110.0,31.0,-1],[110.5,31.0,-1],[111.0,31.0,-1],[111.5,31.0,-1],[112.0,31.0,-1],[112.5,31.0,-1],[113.0,31.0,-1],[113.5,31.0,-1],[114.0,31.0,-1],[114.5,31.0,-1],[115.0,31.0,-1],[115.5,31.0,-1],[116.0,31.0,-1],[116.5,31.0,-1],[117.0,31.0,-1],[117.5,31.0,-1],[118.0,31.0,-1],[118.5,31.0,-1],[119.0,31.0,-1],[119.5,31.0,-1],[120.0,31.0,3],[120.5,31.0,-1],[121.0,31.0,-1],[121.5,31.0,-1],[79.0,31.5,-1],[79.5,31.5,-1],[80.0,31.5,-1],[80.5,31.5,-1],[81.0,31.5,-1],[81.5,31.5,-1],[82.0,31.5,-1],[82.5,31.5,-1],[83.0,31.5,-1],[83.5,31.5,-1],[84.0,31.5,-1],[84.5,31.5,-1],[85.0,31.5,-1],[85.5,31.5,-1],[86.0,31.5,-1],[86.5,31.5,-1],[87.0,31.5,-1],[87.5,31.5,-1],[88.0,31.5,-1],[88.5,31.5,-1],[89.0,31.5,-1],[89.5,31.5,-1],[90.0,31.5,-1],[90.5,31.5,-1],[91.0,31.5,-1],[91.5,31.5,-1],[92.0,31.5,-1],[92.5,31.5,-1],[93.0,31.5,-1],[93.5,31.5,-1],[94.0,31.5,-1],[94.5,31.5,-1],[95.0,31.5,-1],[95.5,31.5,-1],[96.0,31.5,-1],[96.5,31.5,-1],[97.0,31.5,-1],[97.5,31.5,-1],[98.0,31.5,-1],[98.5,31.5,-1],[99.0,31.5,-1],[99.5,31.5,-1],[100.0,31.5,-1],[100.5,31.5,-1],[101.0,31.5,-1],[101.5,31.5,-1],[102.0,31.5,-1],[102.5,31.5,-1],[103.0,31.5,-1],[103.5,31.5,-1],[104.0,31.5,-1],[104.5,31.5,-1],[105.0,31.5,-1],[105.5,31.5,-1],[106.0,31.5,-1],[106.5,31.5,-1],[107.0,31.5,-1],[107.5,31.5,-1],[108.0,31.5,-1],[108.5,31.5,-1],[109.0,31.5,-1],[109.5,31.5,-1],[110.0,31.5,-1],[110.5,31.5,-1],[111.0,31.5,-1],[111.5,31.5,-1],[112.0,31.5,-1],[112.5,31.5,-1],[113.0,31.5,-1],[113.5,31.5,-1],[114.0,31.5,-1],[114.5,31.5,-1],[115.0,31.5,-1],[115.5,31.5,-1],[116.0,31.5,-1],[116.5,31.5,-1],[117.0,31.5,-1],[117.5,31.5,-1],[118.0,31.5,-1],[118.5,31.5,-1],[119.0,31.5,-1],[119.5,31.5,-1],[120.0,31.5,-1],[120.5,31.5,-1],[121.0,31.5,-1],[79.0,32.0,-1],[79.5,32.0,-1],[80.0,32.0,-1],[80.5,32.0,-1],[81.0,32.0,-1],[81.5,32.0,-1],[82.0,32.0,-1],[82.5,32.0,-1],[83.0,32.0,-1],[83.5,32.0,-1],[84.0,32.0,-1],[84.5,32.0,-1],[85.0,32.0,-1],[85.5,32.0,-1],[86.0,32.0,-1],[86.5,32.0,-1],[87.0,32.0,-1],[87.5,32.0,-1],[88.0,32.0,-1],[88.5,32.0,-1],[89.0,32.0,-1],[89.5,32.0,-1],[90.0,32.0,-1],[90.5,32.0,-1],[91.0,32.0,-1],[91.5,32.0,-1],[92.0,32.0,-1],[92.5,32.0,-1],[93.0,32.0,-1],[93.5,32.0,-1],[94.0,32.0,-1],[94.5,32.0,-1],[95.0,32.0,-1],[95.5,32.0,-1],[96.0,32.0,-1],[96.5,32.0,-1],[97.0,32.0,-1],[97.5,32.0,-1],[98.0,32.0,-1],[98.5,32.0,-1],[99.0,32.0,-1],[99.5,32.0,-1],[100.0,32.0,-1],[100.5,32.0,-1],[101.0,32.0,-1],[101.5,32.0,-1],[102.0,32.0,-1],[102.5,32.0,-1],[103.0,32.0,-1],[103.5,32.0,-1],[104.0,32.0,-1],[104.5,32.0,-1],[105.0,32.0,-1],[105.5,32.0,-1],[106.0,32.0,-1],[106.5,32.0,-1],[107.0,32.0,-1],[107.5,32.0,-1],[108.0,32.0,-1],[108.5,32.0,-1],[109.0,32.0,2],[109.5,32.0,2],[110.0,32.0,-1],[110.5,32.0,-1],[111.0,32.0,-1],[111.5,32.0,-1],[112.0,32.0,-1],[112.5,32.0,-1],[113.0,32.0,-1],[113.5,32.0,-1],[114.0,32.0,-1],[114.5,32.0,-1],[115.0,32.0,-1],[115.5,32.0,-1],[116.0,32.0,-1],[116.5,32.0,-1],[117.0,32.0,-1],[117.5,32.0,-1],[118.0,32.0,-1],[118.5,32.0,-1],[119.0,32.0,-1],[119.5,32.0,-1],[120.0,32.0,-1],[120.5,32.0,-1],[121.0,32.0,-1],[121.5,32.0,-1],[78.5,32.5,-1],[79.5,32.5,-1],[80.0,32.5,-1],[80.5,32.5,-1],[81.0,32.5,-1],[81.5,32.5,-1],[82.0,32.5,-1],[82.5,32.5,-1],[83.0,32.5,-1],[83.5,32.5,-1],[84.0,32.5,-1],[84.5,32.5,-1],[85.0,32.5,-1],[85.5,32.5,-1],[86.0,32.5,-1],[86.5,32.5,-1],[87.0,32.5,-1],[87.5,32.5,-1],[88.0,32.5,-1],[88.5,32.5,-1],[89.0,32.5,-1],[89.5,32.5,-1],[90.0,32.5,-1],[90.5,32.5,-1],[91.0,32.5,-1],[91.5,32.5,-1],[92.0,32.5,-1],[92.5,32.5,-1],[93.0,32.5,-1],[93.5,32.5,-1],[94.0,32.5,-1],[94.5,32.5,-1],[95.0,32.5,-1],[95.5,32.5,-1],[96.0,32.5,-1],[96.5,32.5,-1],[97.0,32.5,-1],[97.5,32.5,-1],[98.0,32.5,-1],[98.5,32.5,-1],[99.0,32.5,-1],[99.5,32.5,-1],[100.0,32.5,-1],[100.5,32.5,-1],[101.0,32.5,-1],[101.5,32.5,-1],[102.0,32.5,-1],[102.5,32.5,-1],[103.0,32.5,-1],[103.5,32.5,-1],[104.0,32.5,-1],[104.5,32.5,-1],[105.0,32.5,-1],[105.5,32.5,-1],[106.0,32.5,-1],[106.5,32.5,-1],[107.0,32.5,-1],[107.5,32.5,2],[108.0,32.5,2],[108.5,32.5,2],[109.0,32.5,2],[109.5,32.5,2],[110.0,32.5,-1],[110.5,32.5,-1],[111.0,32.5,-1],[111.5,32.5,-1],[112.0,32.5,-1],[112.5,32.5,-1],[113.0,32.5,-1],[113.5,32.5,-1],[114.0,32.5,-1],[114.5,32.5,-1],[115.0,32.5,-1],[115.5,32.5,-1],[116.0,32.5,-1],[116.5,32.5,-1],[117.0,32.5,-1],[117.5,32.5,-1],[118.0,32.5,-1],[118.5,32.5,-1],[119.0,32.5,-1],[119.5,32.5,-1],[120.0,32.5,-1],[120.5,32.5,-1],[121.0,32.5,-1],[79.5,33.0,-1],[80.0,33.0,-1],[80.5,33.0,-1],[81.0,33.0,-1],[81.5,33.0,-1],[82.0,33.0,-1],[82.5,33.0,-1],[83.0,33.0,-1],[83.5,33.0,-1],[84.0,33.0,-1],[84.5,33.0,-1],[85.0,33.0,-1],[85.5,33.0,-1],[86.0,33.0,-1],[86.5,33.0,-1],[87.0,33.0,-1],[87.5,33.0,-1],[88.0,33.0,-1],[88.5,33.0,-1],[89.0,33.0,-1],[89.5,33.0,-1],[90.0,33.0,-1],[90.5,33.0,-1],[91.0,33.0,-1],[91.5,33.0,-1],[92.0,33.0,-1],[92.5,33.0,-1],[93.0,33.0,-1],[93.5,33.0,-1],[94.0,33.0,-1],[94.5,33.0,-1],[95.0,33.0,-1],[95.5,33.0,-1],[96.0,33.0,-1],[96.5,33.0,-1],[97.0,33.0,-1],[97.5,33.0,-1],[98.0,33.0,-1],[98.5,33.0,-1],[99.0,33.0,-1],[99.5,33.0,-1],[100.0,33.0,-1],[100.5,33.0,-1],[101.0,33.0,-1],[101.5,33.0,-1],[102.0,33.0,-1],[102.5,33.0,-1],[103.0,33.0,-1],[103.5,33.0,-1],[104.0,33.0,-1],[104.5,33.0,-1],[105.0,33.0,-1],[105.5,33.0,-1],[106.0,33.0,2],[106.5,33.0,2],[107.0,33.0,2],[107.5,33.0,2],[108.0,33.0,2],[108.5,33.0,2],[109.0,33.0,2],[109.5,33.0,2],[110.0,33.0,-1],[110.5,33.0,-1],[111.0,33.0,-1],[111.5,33.0,-1],[112.0,33.0,-1],[112.5,33.0,-1],[113.0,33.0,-1],[113.5,33.0,-1],[114.0,33.0,-1],[114.5,33.0,-1],[115.0,33.0,-1],[115.5,33.0,-1],[116.0,33.0,-1],[116.5,33.0,-1],[117.0,33.0,-1],[117.5,33.0,-1],[118.0,33.0,-1],[118.5,33.0,-1],[119.0,33.0,-1],[119.5,33.0,-1],[120.0,33.0,-1],[120.5,33.0,-1],[79.0,33.5,-1],[79.5,33.5,-1],[80.0,33.5,-1],[80.5,33.5,-1],[81.0,33.5,-1],[81.5,33.5,-1],[82.0,33.5,-1],[82.5,33.5,-1],[83.0,33.5,-1],[83.5,33.5,-1],[84.0,33.5,-1],[84.5,33.5,-1],[85.0,33.5,-1],[85.5,33.5,-1],[86.0,33.5,-1],[86.5,33.5,-1],[87.0,33.5,-1],[87.5,33.5,-1],[88.0,33.5,-1],[88.5,33.5,-1],[89.0,33.5,-1],[89.5,33.5,-1],[90.0,33.5,-1],[90.5,33.5,-1],[91.0,33.5,-1],[91.5,33.5,-1],[92.0,33.5,-1],[92.5,33.5,-1],[93.0,33.5,-1],[93.5,33.5,-1],[94.0,33.5,-1],[94.5,33.5,-1],[95.0,33.5,-1],[95.5,33.5,-1],[96.0,33.5,-1],[96.5,33.5,-1],[97.0,33.5,-1],[97.5,33.5,-1],[98.0,33.5,-1],[98.5,33.5,-1],[99.0,33.5,-1],[99.5,33.5,-1],[100.0,33.5,-1],[100.5,33.5,-1],[101.0,33.5,-1],[101.5,33.5,-1],[102.0,33.5,-1],[102.5,33.5,-1],[103.0,33.5,-1],[103.5,33.5,-1],[104.0,33.5,-1],[104.5,33.5,-1],[105.0,33.5,-1],[105.5,33.5,-1],[106.0,33.5,2],[106.5,33.5,2],[107.0,33.5,2],[107.5,33.5,2],[108.0,33.5,2],[108.5,33.5,2],[109.0,33.5,2],[109.5,33.5,2],[110.0,33.5,2],[110.5,33.5,2],[111.0,33.5,2],[111.5,33.5,-1],[112.0,33.5,-1],[112.5,33.5,-1],[113.0,33.5,-1],[113.5,33.5,-1],[114.0,33.5,-1],[114.5,33.5,-1],[115.0,33.5,-1],[115.5,33.5,-1],[116.0,33.5,-1],[116.5,33.5,-1],[117.0,33.5,-1],[117.5,33.5,-1],[118.0,33.5,-1],[118.5,33.5,-1],[119.0,33.5,-1],[119.5,33.5,-1],[120.0,33.5,-1],[120.5,33.5,-1],[79.0,34.0,-1],[79.5,34.0,-1],[80.0,34.0,-1],[80.5,34.0,-1],[81.0,34.0,-1],[81.5,34.0,-1],[82.0,34.0,-1],[82.5,34.0,-1],[83.0,34.0,-1],[83.5,34.0,-1],[84.0,34.0,-1],[84.5,34.0,-1],[85.0,34.0,-1],[85.5,34.0,-1],[86.0,34.0,-1],[86.5,34.0,-1],[87.0,34.0,-1],[87.5,34.0,-1],[88.0,34.0,-1],[88.5,34.0,-1],[89.0,34.0,-1],[89.5,34.0,-1],[90.0,34.0,-1],[90.5,34.0,-1],[91.0,34.0,-1],[91.5,34.0,-1],[92.0,34.0,-1],[92.5,34.0,-1],[93.0,34.0,-1],[93.5,34.0,-1],[94.0,34.0,-1],[94.5,34.0,-1],[95.0,34.0,-1],[95.5,34.0,-1],[96.0,34.0,-1],[96.5,34.0,-1],[97.0,34.0,-1],[97.5,34.0,-1],[98.0,34.0,-1],[98.5,34.0,-1],[99.0,34.0,-1],[99.5,34.0,-1],[100.0,34.0,-1],[100.5,34.0,-1],[101.0,34.0,-1],[101.5,34.0,-1],[102.0,34.0,-1],[102.5,34.0,-1],[103.0,34.0,-1],[103.5,34.0,-1],[104.0,34.0,-1],[104.5,34.0,-1],[105.0,34.0,-1],[105.5,34.0,-1],[106.0,34.0,-1],[106.5,34.0,2],[107.0,34.0,2],[107.5,34.0,2],[108.0,34.0,2],[108.5,34.0,2],[109.0,34.0,2],[109.5,34.0,2],[110.0,34.0,2],[110.5,34.0,2],[111.0,34.0,-1],[111.5,34.0,-1],[112.0,34.0,-1],[112.5,34.0,-1],[113.0,34.0,-1],[113.5,34.0,-1],[114.0,34.0,-1],[114.5,34.0,-1],[115.0,34.0,-1],[115.5,34.0,-1],[116.0,34.0,-1],[116.5,34.0,-1],[117.0,34.0,-1],[117.5,34.0,-1],[118.0,34.0,-1],[118.5,34.0,-1],[119.0,34.0,-1],[119.5,34.0,-1],[120.0,34.0,-1],[79.0,34.5,-1],[79.5,34.5,-1],[80.0,34.5,-1],[80.5,34.5,-1],[81.0,34.5,-1],[81.5,34.5,-1],[82.0,34.5,-1],[82.5,34.5,-1],[83.0,34.5,-1],[83.5,34.5,-1],[84.0,34.5,-1],[84.5,34.5,-1],[85.0,34.5,-1],[85.5,34.5,-1],[86.0,34.5,-1],[86.5,34.5,-1],[87.0,34.5,-1],[87.5,34.5,-1],[88.0,34.5,-1],[88.5,34.5,-1],[89.0,34.5,-1],[89.5,34.5,-1],[90.0,34.5,-1],[90.5,34.5,-1],[91.0,34.5,-1],[91.5,34.5,-1],[92.0,34.5,-1],[92.5,34.5,-1],[93.0,34.5,-1],[93.5,34.5,-1],[94.0,34.5,-1],[94.5,34.5,-1],[95.0,34.5,-1],[95.5,34.5,-1],[96.0,34.5,-1],[96.5,34.5,-1],[97.0,34.5,-1],[97.5,34.5,-1],[98.0,34.5,-1],[98.5,34.5,-1],[99.0,34.5,-1],[99.5,34.5,-1],[100.0,34.5,-1],[100.5,34.5,-1],[101.0,34.5,-1],[101.5,34.5,-1],[102.0,34.5,-1],[102.5,34.5,-1],[103.0,34.5,-1],[103.5,34.5,-1],[104.0,34.5,-1],[104.5,34.5,-1],[105.0,34.5,-1],[105.5,34.5,-1],[106.0,34.5,-1],[106.5,34.5,2],[107.0,34.5,2],[107.5,34.5,2],[108.0,34.5,2],[108.5,34.5,2],[109.0,34.5,2],[109.5,34.5,2],[110.0,34.5,2],[110.5,34.5,-1],[111.0,34.5,-1],[111.5,34.5,-1],[112.0,34.5,-1],[112.5,34.5,-1],[113.0,34.5,-1],[113.5,34.5,-1],[114.0,34.5,-1],[114.5,34.5,-1],[115.0,34.5,-1],[115.5,34.5,-1],[116.0,34.5,-1],[116.5,34.5,-1],[117.0,34.5,-1],[117.5,34.5,-1],[118.0,34.5,-1],[118.5,34.5,-1],[119.0,34.5,-1],[119.5,34.5,-1],[78.5,35.0,-1],[79.0,35.0,-1],[79.5,35.0,-1],[80.0,35.0,-1],[80.5,35.0,-1],[81.0,35.0,-1],[81.5,35.0,-1],[82.0,35.0,-1],[82.5,35.0,-1],[83.0,35.0,-1],[83.5,35.0,-1],[84.0,35.0,-1],[84.5,35.0,-1],[85.0,35.0,-1],[85.5,35.0,-1],[86.0,35.0,-1],[86.5,35.0,-1],[87.0,35.0,-1],[87.5,35.0,-1],[88.0,35.0,-1],[88.5,35.0,-1],[89.0,35.0,-1],[89.5,35.0,-1],[90.0,35.0,-1],[90.5,35.0,-1],[91.0,35.0,-1],[91.5,35.0,-1],[92.0,35.0,-1],[92.5,35.0,-1],[93.0,35.0,-1],[93.5,35.0,-1],[94.0,35.0,-1],[94.5,35.0,-1],[95.0,35.0,-1],[95.5,35.0,-1],[96.0,35.0,-1],[96.5,35.0,-1],[97.0,35.0,-1],[97.5,35.0,-1],[98.0,35.0,-1],[98.5,35.0,-1],[99.0,35.0,-1],[99.5,35.0,-1],[100.0,35.0,-1],[100.5,35.0,-1],[101.0,35.0,-1],[101.5,35.0,-1],[102.0,35.0,-1],[102.5,35.0,-1],[103.0,35.0,-1],[103.5,35.0,-1],[104.0,35.0,-1],[104.5,35.0,-1],[105.0,35.0,-1],[105.5,35.0,-1],[106.0,35.0,-1],[106.5,35.0,-1],[107.0,35.0,2],[107.5,35.0,-1],[108.0,35.0,2],[108.5,35.0,2],[109.0,35.0,2],[109.5,35.0,2],[110.0,35.0,2],[110.5,35.0,-1],[111.0,35.0,-1],[111.5,35.0,-1],[112.0,35.0,-1],[112.5,35.0,-1],[113.0,35.0,-1],[113.5,35.0,-1],[114.0,35.0,-1],[114.5,35.0,-1],[115.0,35.0,-1],[115.5,35.0,1],[116.0,35.0,1],[116.5,35.0,1],[117.0,35.0,1],[117.5,35.0,1],[118.0,35.0,1],[118.5,35.0,1],[119.0,35.0,-1],[77.5,35.5,-1],[78.0,35.5,-1],[78.5,35.5,-1],[79.0,35.5,-1],[79.5,35.5,-1],[80.0,35.5,-1],[80.5,35.5,-1],[81.0,35.5,-1],[81.5,35.5,-1],[82.0,35.5,-1],[82.5,35.5,-1],[83.0,35.5,-1],[83.5,35.5,-1],[84.0,35.5,-1],[84.5,35.5,-1],[85.0,35.5,-1],[85.5,35.5,-1],[86.0,35.5,-1],[86.5,35.5,-1],[87.0,35.5,-1],[87.5,35.5,-1],[88.0,35.5,-1],[88.5,35.5,-1],[89.0,35.5,-1],[89.5,35.5,-1],[90.0,35.5,-1],[90.5,35.5,-1],[91.0,35.5,-1],[91.5,35.5,-1],[92.0,35.5,-1],[92.5,35.5,-1],[93.0,35.5,-1],[93.5,35.5,-1],[94.0,35.5,-1],[94.5,35.5,-1],[95.0,35.5,-1],[95.5,35.5,-1],[96.0,35.5,-1],[96.5,35.5,-1],[97.0,35.5,-1],[97.5,35.5,-1],[98.0,35.5,-1],[98.5,35.5,-1],[99.0,35.5,-1],[99.5,35.5,-1],[100.0,35.5,-1],[100.5,35.5,-1],[101.0,35.5,-1],[101.5,35.5,-1],[102.0,35.5,-1],[102.5,35.5,-1],[103.0,35.5,-1],[103.5,35.5,-1],[104.0,35.5,-1],[104.5,35.5,-1],[105.0,35.5,-1],[105.5,35.5,-1],[106.0,35.5,-1],[106.5,35.5,-1],[107.0,35.5,-1],[107.5,35.5,-1],[108.0,35.5,-1],[108.5,35.5,-1],[109.0,35.5,2],[109.5,35.5,2],[110.0,35.5,2],[110.5,35.5,2],[111.0,35.5,-1],[111.5,35.5,-1],[112.0,35.5,-1],[112.5,35.5,-1],[113.0,35.5,-1],[113.5,35.5,-1],[114.0,35.5,-1],[114.5,35.5,-1],[115.0,35.5,-1],[115.5,35.5,1],[116.0,35.5,1],[116.5,35.5,1],[117.0,35.5,1],[117.5,35.5,1],[118.0,35.5,1],[118.5,35.5,1],[119.0,35.5,1],[119.5,35.5,1],[76.5,36.0,-1],[77.0,36.0,-1],[77.5,36.0,-1],[78.0,36.0,-1],[78.5,36.0,-1],[79.0,36.0,-1],[79.5,36.0,-1],[80.0,36.0,-1],[80.5,36.0,-1],[81.0,36.0,-1],[81.5,36.0,-1],[82.0,36.0,-1],[82.5,36.0,-1],[83.0,36.0,-1],[83.5,36.0,-1],[84.0,36.0,-1],[84.5,36.0,-1],[85.0,36.0,-1],[85.5,36.0,-1],[86.0,36.0,-1],[86.5,36.0,-1],[87.0,36.0,-1],[87.5,36.0,-1],[88.0,36.0,-1],[88.5,36.0,-1],[89.0,36.0,-1],[89.5,36.0,-1],[90.0,36.0,-1],[90.5,36.0,-1],[91.0,36.0,-1],[91.5,36.0,-1],[92.0,36.0,-1],[92.5,36.0,-1],[93.0,36.0,-1],[93.5,36.0,-1],[94.0,36.0,-1],[94.5,36.0,-1],[95.0,36.0,-1],[95.5,36.0,-1],[96.0,36.0,-1],[96.5,36.0,-1],[97.0,36.0,-1],[97.5,36.0,-1],[98.0,36.0,-1],[98.5,36.0,-1],[99.0,36.0,-1],[99.5,36.0,-1],[100.0,36.0,-1],[100.5,36.0,-1],[101.0,36.0,-1],[101.5,36.0,-1],[102.0,36.0,-1],[102.5,36.0,-1],[103.0,36.0,-1],[103.5,36.0,-1],[104.0,36.0,-1],[104.5,36.0,-1],[105.0,36.0,-1],[105.5,36.0,-1],[106.0,36.0,-1],[106.5,36.0,-1],[107.0,36.0,-1],[107.5,36.0,-1],[108.0,36.0,-1],[108.5,36.0,-1],[109.0,36.0,2],[109.5,36.0,2],[110.0,36.0,2],[110.5,36.0,2],[111.0,36.0,-1],[111.5,36.0,-1],[112.0,36.0,-1],[112.5,36.0,-1],[113.0,36.0,-1],[113.5,36.0,-1],[114.0,36.0,-1],[114.5,36.0,-1],[115.0,36.0,-1],[115.5,36.0,1],[116.0,36.0,1],[116.5,36.0,1],[117.0,36.0,1],[117.5,36.0,1],[118.0,36.0,1],[118.5,36.0,1],[119.0,36.0,1],[119.5,36.0,1],[120.0,36.0,1],[76.0,36.5,-1],[76.5,36.5,-1],[77.0,36.5,-1],[77.5,36.5,-1],[78.0,36.5,-1],[78.5,36.5,-1],[79.0,36.5,-1],[79.5,36.5,-1],[80.0,36.5,-1],[80.5,36.5,-1],[81.0,36.5,-1],[81.5,36.5,-1],[82.0,36.5,-1],[82.5,36.5,-1],[83.0,36.5,-1],[83.5,36.5,-1],[84.0,36.5,-1],[84.5,36.5,-1],[85.0,36.5,-1],[85.5,36.5,-1],[86.0,36.5,-1],[86.5,36.5,-1],[87.0,36.5,-1],[87.5,36.5,-1],[88.0,36.5,-1],[88.5,36.5,-1],[89.0,36.5,-1],[89.5,36.5,-1],[90.0,36.5,-1],[90.5,36.5,-1],[91.0,36.5,-1],[91.5,36.5,-1],[92.0,36.5,-1],[92.5,36.5,-1],[93.0,36.5,-1],[93.5,36.5,-1],[94.0,36.5,-1],[94.5,36.5,-1],[95.0,36.5,-1],[95.5,36.5,-1],[96.0,36.5,-1],[96.5,36.5,-1],[97.0,36.5,-1],[97.5,36.5,-1],[98.0,36.5,-1],[98.5,36.5,-1],[99.0,36.5,-1],[99.5,36.5,-1],[100.0,36.5,-1],[100.5,36.5,-1],[101.0,36.5,-1],[101.5,36.5,-1],[102.0,36.5,-1],[102.5,36.5,-1],[103.0,36.5,-1],[103.5,36.5,-1],[104.0,36.5,-1],[104.5,36.5,-1],[105.0,36.5,-1],[105.5,36.5,-1],[106.0,36.5,-1],[106.5,36.5,-1],[107.0,36.5,-1],[107.5,36.5,-1],[108.0,36.5,-1],[108.5,36.5,2],[109.0,36.5,2],[109.5,36.5,2],[110.0,36.5,2],[110.5,36.5,-1],[111.0,36.5,-1],[111.5,36.5,-1],[112.0,36.5,-1],[112.5,36.5,-1],[113.0,36.5,-1],[113.5,36.5,-1],[114.0,36.5,-1],[114.5,36.5,-1],[115.0,36.5,-1],[115.5,36.5,1],[116.0,36.5,1],[116.5,36.5,1],[117.0,36.5,1],[117.5,36.5,1],[118.0,36.5,1],[118.5,36.5,1],[119.0,36.5,1],[119.5,36.5,1],[120.0,36.5,1],[120.5,36.5,1],[75.0,37.0,-1],[75.5,37.0,-1],[76.0,37.0,-1],[76.5,37.0,-1],[77.0,37.0,-1],[77.5,37.0,-1],[78.0,37.0,-1],[78.5,37.0,-1],[79.0,37.0,-1],[79.5,37.0,-1],[80.0,37.0,-1],[80.5,37.0,-1],[81.0,37.0,-1],[81.5,37.0,-1],[82.0,37.0,-1],[82.5,37.0,-1],[83.0,37.0,-1],[83.5,37.0,-1],[84.0,37.0,-1],[84.5,37.0,-1],[85.0,37.0,-1],[85.5,37.0,-1],[86.0,37.0,-1],[86.5,37.0,-1],[87.0,37.0,-1],[87.5,37.0,-1],[88.0,37.0,-1],[88.5,37.0,-1],[89.0,37.0,-1],[89.5,37.0,-1],[90.0,37.0,-1],[90.5,37.0,-1],[91.0,37.0,-1],[91.5,37.0,-1],[92.0,37.0,-1],[92.5,37.0,-1],[93.0,37.0,-1],[93.5,37.0,-1],[94.0,37.0,-1],[94.5,37.0,-1],[95.0,37.0,-1],[95.5,37.0,-1],[96.0,37.0,-1],[96.5,37.0,-1],[97.0,37.0,-1],[97.5,37.0,-1],[98.0,37.0,-1],[98.5,37.0,-1],[99.0,37.0,-1],[99.5,37.0,-1],[100.0,37.0,-1],[100.5,37.0,-1],[101.0,37.0,-1],[101.5,37.0,-1],[102.0,37.0,-1],[102.5,37.0,-1],[103.0,37.0,-1],[103.5,37.0,-1],[104.0,37.0,-1],[104.5,37.0,-1],[105.0,37.0,-1],[105.5,37.0,-1],[106.0,37.0,-1],[106.5,37.0,-1],[107.0,37.0,-1],[107.5,37.0,2],[108.0,37.0,2],[108.5,37.0,2],[109.0,37.0,2],[109.5,37.0,2],[110.0,37.0,2],[110.5,37.0,-1],[111.0,37.0,-1],[111.5,37.0,-1],[112.0,37.0,-1],[112.5,37.0,-1],[113.0,37.0,-1],[113.5,37.0,-1],[114.0,37.0,-1],[114.5,37.0,-1],[115.0,37.0,-1],[115.5,37.0,-1],[116.0,37.0,1],[116.5,37.0,1],[117.0,37.0,1],[117.5,37.0,1],[118.0,37.0,1],[118.5,37.0,1],[119.0,37.0,1],[119.5,37.0,1],[120.0,37.0,1],[120.5,37.0,1],[121.0,37.0,1],[121.5,37.0,1],[122.0,37.0,1],[122.5,37.0,1],[75.5,37.5,-1],[76.0,37.5,-1],[76.5,37.5,-1],[77.0,37.5,-1],[77.5,37.5,-1],[78.0,37.5,-1],[78.5,37.5,-1],[79.0,37.5,-1],[79.5,37.5,-1],[80.0,37.5,-1],[80.5,37.5,-1],[81.0,37.5,-1],[81.5,37.5,-1],[82.0,37.5,-1],[82.5,37.5,-1],[83.0,37.5,-1],[83.5,37.5,-1],[84.0,37.5,-1],[84.5,37.5,-1],[85.0,37.5,-1],[85.5,37.5,-1],[86.0,37.5,-1],[86.5,37.5,-1],[87.0,37.5,-1],[87.5,37.5,-1],[88.0,37.5,-1],[88.5,37.5,-1],[89.0,37.5,-1],[89.5,37.5,-1],[90.0,37.5,-1],[90.5,37.5,-1],[91.0,37.5,-1],[91.5,37.5,-1],[92.0,37.5,-1],[92.5,37.5,-1],[93.0,37.5,-1],[93.5,37.5,-1],[94.0,37.5,-1],[94.5,37.5,-1],[95.0,37.5,-1],[95.5,37.5,-1],[96.0,37.5,-1],[96.5,37.5,-1],[97.0,37.5,-1],[97.5,37.5,-1],[98.0,37.5,-1],[98.5,37.5,-1],[99.0,37.5,-1],[99.5,37.5,-1],[100.0,37.5,-1],[100.5,37.5,-1],[101.0,37.5,-1],[101.5,37.5,-1],[102.0,37.5,-1],[102.5,37.5,-1],[103.0,37.5,-1],[103.5,37.5,-1],[104.0,37.5,-1],[104.5,37.5,-1],[105.0,37.5,-1],[105.5,37.5,-1],[106.0,37.5,-1],[106.5,37.5,-1],[107.0,37.5,-1],[107.5,37.5,2],[108.0,37.5,2],[108.5,37.5,2],[109.0,37.5,2],[109.5,37.5,2],[110.0,37.5,2],[110.5,37.5,2],[111.0,37.5,-1],[111.5,37.5,-1],[112.0,37.5,-1],[112.5,37.5,-1],[113.0,37.5,-1],[113.5,37.5,-1],[114.0,37.5,-1],[114.5,37.5,-1],[115.0,37.5,-1],[115.5,37.5,-1],[116.0,37.5,-1],[116.5,37.5,1],[117.0,37.5,1],[117.5,37.5,1],[118.0,37.5,1],[118.5,37.5,1],[120.5,37.5,1],[121.0,37.5,1],[75.0,38.0,-1],[75.5,38.0,-1],[76.0,38.0,-1],[76.5,38.0,-1],[77.0,38.0,-1],[77.5,38.0,-1],[78.0,38.0,-1],[78.5,38.0,-1],[79.0,38.0,-1],[79.5,38.0,-1],[80.0,38.0,-1],[80.5,38.0,-1],[81.0,38.0,-1],[81.5,38.0,-1],[82.0,38.0,-1],[82.5,38.0,-1],[83.0,38.0,-1],[83.5,38.0,-1],[84.0,38.0,-1],[84.5,38.0,-1],[85.0,38.0,-1],[85.5,38.0,-1],[86.0,38.0,-1],[86.5,38.0,-1],[87.0,38.0,-1],[87.5,38.0,-1],[88.0,38.0,-1],[88.5,38.0,-1],[89.0,38.0,-1],[89.5,38.0,-1],[90.0,38.0,-1],[90.5,38.0,-1],[91.0,38.0,-1],[91.5,38.0,-1],[92.0,38.0,-1],[92.5,38.0,-1],[93.0,38.0,-1],[93.5,38.0,-1],[94.0,38.0,-1],[94.5,38.0,-1],[95.0,38.0,-1],[95.5,38.0,-1],[96.0,38.0,-1],[96.5,38.0,-1],[97.0,38.0,-1],[97.5,38.0,-1],[98.0,38.0,-1],[98.5,38.0,-1],[99.0,38.0,-1],[99.5,38.0,-1],[100.0,38.0,-1],[100.5,38.0,-1],[101.0,38.0,-1],[101.5,38.0,-1],[102.0,38.0,-1],[102.5,38.0,-1],[103.0,38.0,-1],[103.5,38.0,-1],[104.0,38.0,-1],[104.5,38.0,-1],[105.0,38.0,-1],[105.5,38.0,-1],[106.0,38.0,-1],[106.5,38.0,-1],[107.0,38.0,-1],[107.5,38.0,-1],[108.0,38.0,-1],[108.5,38.0,-1],[109.0,38.0,-1],[109.5,38.0,2],[110.0,38.0,2],[110.5,38.0,2],[111.0,38.0,-1],[111.5,38.0,-1],[112.0,38.0,-1],[112.5,38.0,-1],[113.0,38.0,-1],[113.5,38.0,-1],[114.0,38.0,-1],[114.5,38.0,-1],[115.0,38.0,-1],[115.5,38.0,-1],[116.0,38.0,-1],[116.5,38.0,-1],[117.0,38.0,-1],[117.5,38.0,-1],[118.0,38.0,1],[118.5,38.0,1],[119.0,38.0,1],[75.0,38.5,-1],[75.5,38.5,-1],[76.0,38.5,-1],[76.5,38.5,-1],[77.0,38.5,-1],[77.5,38.5,-1],[78.0,38.5,-1],[78.5,38.5,-1],[79.0,38.5,-1],[79.5,38.5,-1],[80.0,38.5,-1],[80.5,38.5,-1],[81.0,38.5,-1],[81.5,38.5,-1],[82.0,38.5,-1],[82.5,38.5,-1],[83.0,38.5,-1],[83.5,38.5,-1],[84.0,38.5,-1],[84.5,38.5,-1],[85.0,38.5,-1],[85.5,38.5,-1],[86.0,38.5,-1],[86.5,38.5,-1],[87.0,38.5,-1],[87.5,38.5,-1],[88.0,38.5,-1],[88.5,38.5,-1],[89.0,38.5,-1],[89.5,38.5,-1],[90.0,38.5,-1],[90.5,38.5,-1],[91.0,38.5,-1],[91.5,38.5,-1],[92.0,38.5,-1],[92.5,38.5,-1],[93.0,38.5,-1],[93.5,38.5,-1],[94.0,38.5,-1],[94.5,38.5,-1],[95.0,38.5,-1],[95.5,38.5,-1],[96.0,38.5,-1],[96.5,38.5,-1],[97.0,38.5,-1],[97.5,38.5,-1],[98.0,38.5,-1],[98.5,38.5,-1],[99.0,38.5,-1],[99.5,38.5,-1],[100.0,38.5,-1],[100.5,38.5,-1],[101.0,38.5,-1],[101.5,38.5,-1],[102.0,38.5,-1],[102.5,38.5,-1],[103.0,38.5,-1],[103.5,38.5,-1],[104.0,38.5,-1],[104.5,38.5,-1],[105.0,38.5,-1],[105.5,38.5,-1],[106.0,38.5,-1],[106.5,38.5,-1],[107.0,38.5,-1],[107.5,38.5,-1],[108.0,38.5,-1],[108.5,38.5,-1],[109.0,38.5,-1],[109.5,38.5,2],[110.0,38.5,2],[110.5,38.5,2],[111.0,38.5,-1],[111.5,38.5,-1],[112.0,38.5,-1],[112.5,38.5,-1],[113.0,38.5,-1],[113.5,38.5,-1],[114.0,38.5,-1],[114.5,38.5,-1],[115.0,38.5,-1],[115.5,38.5,-1],[116.0,38.5,-1],[116.5,38.5,-1],[117.0,38.5,-1],[117.5,38.5,-1],[74.0,39.0,-1],[74.5,39.0,-1],[75.0,39.0,-1],[75.5,39.0,-1],[76.0,39.0,-1],[76.5,39.0,-1],[77.0,39.0,-1],[77.5,39.0,-1],[78.0,39.0,-1],[78.5,39.0,-1],[79.0,39.0,-1],[79.5,39.0,-1],[80.0,39.0,-1],[80.5,39.0,-1],[81.0,39.0,-1],[81.5,39.0,-1],[82.0,39.0,-1],[82.5,39.0,-1],[83.0,39.0,-1],[83.5,39.0,-1],[84.0,39.0,-1],[84.5,39.0,-1],[85.0,39.0,-1],[85.5,39.0,-1],[86.0,39.0,-1],[86.5,39.0,-1],[87.0,39.0,-1],[87.5,39.0,-1],[88.0,39.0,-1],[88.5,39.0,-1],[89.0,39.0,-1],[89.5,39.0,-1],[90.0,39.0,-1],[90.5,39.0,-1],[91.0,39.0,-1],[91.5,39.0,-1],[92.0,39.0,-1],[92.5,39.0,-1],[93.0,39.0,-1],[93.5,39.0,-1],[94.0,39.0,-1],[94.5,39.0,-1],[95.0,39.0,-1],[95.5,39.0,-1],[96.0,39.0,-1],[96.5,39.0,-1],[97.0,39.0,-1],[97.5,39.0,-1],[98.0,39.0,-1],[98.5,39.0,-1],[99.0,39.0,-1],[99.5,39.0,-1],[100.0,39.0,-1],[100.5,39.0,-1],[101.0,39.0,-1],[101.5,39.0,-1],[102.0,39.0,-1],[102.5,39.0,-1],[103.0,39.0,-1],[103.5,39.0,-1],[104.0,39.0,-1],[104.5,39.0,-1],[105.0,39.0,-1],[105.5,39.0,-1],[106.0,39.0,-1],[106.5,39.0,-1],[107.0,39.0,-1],[107.5,39.0,-1],[108.0,39.0,-1],[108.5,39.0,-1],[109.0,39.0,-1],[109.5,39.0,-1],[110.0,39.0,2],[110.5,39.0,2],[111.0,39.0,2],[111.5,39.0,-1],[112.0,39.0,-1],[112.5,39.0,-1],[113.0,39.0,-1],[113.5,39.0,-1],[114.0,39.0,-1],[114.5,39.0,-1],[115.0,39.0,-1],[115.5,39.0,-1],[116.0,39.0,-1],[116.5,39.0,-1],[117.0,39.0,-1],[117.5,39.0,-1],[118.5,39.0,-1],[121.5,39.0,-1],[74.0,39.5,-1],[74.5,39.5,-1],[75.0,39.5,-1],[75.5,39.5,-1],[76.0,39.5,-1],[76.5,39.5,-1],[77.0,39.5,-1],[77.5,39.5,-1],[78.0,39.5,-1],[78.5,39.5,-1],[79.0,39.5,-1],[79.5,39.5,-1],[80.0,39.5,-1],[80.5,39.5,-1],[81.0,39.5,-1],[81.5,39.5,-1],[82.0,39.5,-1],[82.5,39.5,-1],[83.0,39.5,-1],[83.5,39.5,-1],[84.0,39.5,-1],[84.5,39.5,-1],[85.0,39.5,-1],[85.5,39.5,-1],[86.0,39.5,-1],[86.5,39.5,-1],[87.0,39.5,-1],[87.5,39.5,-1],[88.0,39.5,-1],[88.5,39.5,-1],[89.0,39.5,-1],[89.5,39.5,-1],[90.0,39.5,-1],[90.5,39.5,-1],[91.0,39.5,-1],[91.5,39.5,-1],[92.0,39.5,-1],[92.5,39.5,-1],[93.0,39.5,-1],[93.5,39.5,-1],[94.0,39.5,-1],[94.5,39.5,-1],[95.0,39.5,-1],[95.5,39.5,-1],[96.0,39.5,-1],[96.5,39.5,-1],[97.0,39.5,-1],[97.5,39.5,-1],[98.0,39.5,-1],[98.5,39.5,-1],[99.0,39.5,-1],[99.5,39.5,-1],[100.0,39.5,-1],[100.5,39.5,-1],[101.0,39.5,-1],[101.5,39.5,-1],[102.0,39.5,-1],[102.5,39.5,-1],[103.0,39.5,-1],[103.5,39.5,-1],[104.0,39.5,-1],[104.5,39.5,-1],[105.0,39.5,-1],[105.5,39.5,-1],[106.0,39.5,-1],[106.5,39.5,-1],[107.0,39.5,-1],[107.5,39.5,-1],[108.0,39.5,-1],[108.5,39.5,-1],[109.0,39.5,-1],[109.5,39.5,-1],[110.0,39.5,-1],[110.5,39.5,-1],[111.0,39.5,-1],[111.5,39.5,-1],[112.0,39.5,-1],[112.5,39.5,-1],[113.0,39.5,-1],[113.5,39.5,-1],[114.0,39.5,-1],[114.5,39.5,-1],[115.0,39.5,-1],[115.5,39.5,-1],[116.0,39.5,-1],[116.5,39.5,-1],[117.0,39.5,-1],[117.5,39.5,-1],[118.0,39.5,-1],[118.5,39.5,-1],[119.0,39.5,-1],[121.5,39.5,-1],[122.0,39.5,-1],[122.5,39.5,-1],[123.0,39.5,-1],[74.0,40.0,-1],[74.5,40.0,-1],[75.0,40.0,-1],[75.5,40.0,-1],[76.0,40.0,-1],[76.5,40.0,-1],[77.0,40.0,-1],[77.5,40.0,-1],[78.0,40.0,-1],[78.5,40.0,-1],[79.0,40.0,-1],[79.5,40.0,-1],[80.0,40.0,-1],[80.5,40.0,-1],[81.0,40.0,-1],[81.5,40.0,-1],[82.0,40.0,-1],[82.5,40.0,-1],[83.0,40.0,-1],[83.5,40.0,-1],[84.0,40.0,-1],[84.5,40.0,-1],[85.0,40.0,-1],[85.5,40.0,-1],[86.0,40.0,-1],[86.5,40.0,-1],[87.0,40.0,-1],[87.5,40.0,-1],[88.0,40.0,-1],[88.5,40.0,-1],[89.0,40.0,-1],[89.5,40.0,-1],[90.0,40.0,-1],[90.5,40.0,-1],[91.0,40.0,-1],[91.5,40.0,-1],[92.0,40.0,-1],[92.5,40.0,-1],[93.0,40.0,-1],[93.5,40.0,-1],[94.0,40.0,-1],[94.5,40.0,-1],[95.0,40.0,-1],[95.5,40.0,-1],[96.0,40.0,-1],[96.5,40.0,-1],[97.0,40.0,-1],[97.5,40.0,-1],[98.0,40.0,-1],[98.5,40.0,-1],[99.0,40.0,-1],[99.5,40.0,-1],[100.0,40.0,-1],[100.5,40.0,-1],[101.0,40.0,-1],[101.5,40.0,-1],[102.0,40.0,-1],[102.5,40.0,-1],[103.0,40.0,-1],[103.5,40.0,-1],[104.0,40.0,-1],[104.5,40.0,-1],[105.0,40.0,-1],[105.5,40.0,-1],[106.0,40.0,-1],[106.5,40.0,-1],[107.0,40.0,-1],[107.5,40.0,-1],[108.0,40.0,-1],[108.5,40.0,-1],[109.0,40.0,-1],[109.5,40.0,-1],[110.0,40.0,-1],[110.5,40.0,-1],[111.0,40.0,-1],[111.5,40.0,-1],[112.0,40.0,-1],[112.5,40.0,-1],[113.0,40.0,-1],[113.5,40.0,-1],[114.0,40.0,-1],[114.5,40.0,-1],[115.0,40.0,-1],[115.5,40.0,0],[116.0,40.0,0],[116.5,40.0,0],[117.0,40.0,-1],[117.5,40.0,-1],[118.0,40.0,-1],[118.5,40.0,-1],[119.0,40.0,-1],[119.5,40.0,-1],[122.0,40.0,-1],[122.5,40.0,-1],[123.0,40.0,-1],[123.5,40.0,-1],[124.0,40.0,-1],[75.5,40.5,-1],[77.0,40.5,-1],[77.5,40.5,-1],[78.0,40.5,-1],[78.5,40.5,-1],[79.0,40.5,-1],[79.5,40.5,-1],[80.0,40.5,-1],[80.5,40.5,-1],[81.0,40.5,-1],[81.5,40.5,-1],[82.0,40.5,-1],[82.5,40.5,-1],[83.0,40.5,-1],[83.5,40.5,-1],[84.0,40.5,-1],[84.5,40.5,-1],[85.0,40.5,-1],[85.5,40.5,-1],[86.0,40.5,-1],[86.5,40.5,-1],[87.0,40.5,-1],[87.5,40.5,-1],[88.0,40.5,-1],[88.5,40.5,-1],[89.0,40.5,-1],[89.5,40.5,-1],[90.0,40.5,-1],[90.5,40.5,-1],[91.0,40.5,-1],[91.5,40.5,-1],[92.0,40.5,-1],[92.5,40.5,-1],[93.0,40.5,-1],[93.5,40.5,-1],[94.0,40.5,-1],[94.5,40.5,-1],[95.0,40.5,-1],[95.5,40.5,-1],[96.0,40.5,-1],[96.5,40.5,-1],[97.0,40.5,-1],[97.5,40.5,-1],[98.0,40.5,-1],[98.5,40.5,-1],[99.0,40.5,-1],[99.5,40.5,-1],[100.0,40.5,-1],[100.5,40.5,-1],[101.0,40.5,-1],[101.5,40.5,-1],[102.0,40.5,-1],[102.5,40.5,-1],[103.0,40.5,-1],[103.5,40.5,-1],[104.0,40.5,-1],[104.5,40.5,-1],[105.0,40.5,-1],[105.5,40.5,-1],[106.0,40.5,-1],[106.5,40.5,-1],[107.0,40.5,-1],[107.5,40.5,-1],[108.0,40.5,-1],[108.5,40.5,-1],[109.0,40.5,-1],[109.5,40.5,-1],[110.0,40.5,-1],[110.5,40.5,-1],[111.0,40.5,-1],[111.5,40.5,-1],[112.0,40.5,-1],[112.5,40.5,-1],[113.0,40.5,-1],[113.5,40.5,-1],[114.0,40.5,-1],[114.5,40.5,-1],[115.0,40.5,-1],[115.5,40.5,-1],[116.0,40.5,0],[116.5,40.5,0],[117.0,40.5,0],[117.5,40.5,-1],[118.0,40.5,-1],[118.5,40.5,-1],[119.0,40.5,-1],[119.5,40.5,-1],[120.0,40.5,-1],[120.5,40.5,-1],[122.5,40.5,-1],[123.0,40.5,-1],[123.5,40.5,-1],[124.0,40.5,-1],[124.5,40.5,-1],[125.0,40.5,-1],[77.0,41.0,-1],[77.5,41.0,-1],[78.0,41.0,-1],[78.5,41.0,-1],[79.0,41.0,-1],[79.5,41.0,-1],[80.0,41.0,-1],[80.5,41.0,-1],[81.0,41.0,-1],[81.5,41.0,-1],[82.0,41.0,-1],[82.5,41.0,-1],[83.0,41.0,-1],[83.5,41.0,-1],[84.0,41.0,-1],[84.5,41.0,-1],[85.0,41.0,-1],[85.5,41.0,-1],[86.0,41.0,-1],[86.5,41.0,-1],[87.0,41.0,-1],[87.5,41.0,-1],[88.0,41.0,-1],[88.5,41.0,-1],[89.0,41.0,-1],[89.5,41.0,-1],[90.0,41.0,-1],[90.5,41.0,-1],[91.0,41.0,-1],[91.5,41.0,-1],[92.0,41.0,-1],[92.5,41.0,-1],[93.0,41.0,-1],[93.5,41.0,-1],[94.0,41.0,-1],[94.5,41.0,-1],[95.0,41.0,-1],[95.5,41.0,-1],[96.0,41.0,-1],[96.5,41.0,-1],[97.0,41.0,-1],[97.5,41.0,-1],[98.0,41.0,-1],[98.5,41.0,-1],[99.0,41.0,-1],[99.5,41.0,-1],[100.0,41.0,-1],[100.5,41.0,-1],[101.0,41.0,-1],[101.5,41.0,-1],[102.0,41.0,-1],[102.5,41.0,-1],[103.0,41.0,-1],[103.5,41.0,-1],[104.0,41.0,-1],[104.5,41.0,-1],[105.0,41.0,-1],[105.5,41.0,-1],[106.0,41.0,-1],[106.5,41.0,-1],[107.0,41.0,-1],[107.5,41.0,-1],[108.0,41.0,-1],[108.5,41.0,-1],[109.0,41.0,-1],[109.5,41.0,-1],[110.0,41.0,-1],[110.5,41.0,-1],[111.0,41.0,-1],[111.5,41.0,-1],[112.0,41.0,-1],[112.5,41.0,-1],[113.0,41.0,-1],[113.5,41.0,-1],[114.0,41.0,-1],[114.5,41.0,-1],[115.0,41.0,-1],[115.5,41.0,-1],[116.0,41.0,-1],[116.5,41.0,-1],[117.0,41.0,-1],[117.5,41.0,-1],[118.0,41.0,-1],[118.5,41.0,-1],[119.0,41.0,-1],[119.5,41.0,-1],[120.0,41.0,-1],[120.5,41.0,-1],[121.0,41.0,-1],[121.5,41.0,-1],[122.0,41.0,-1],[122.5,41.0,-1],[123.0,41.0,-1],[123.5,41.0,-1],[124.0,41.0,-1],[124.5,41.0,-1],[125.0,41.0,-1],[125.5,41.0,-1],[126.0,41.0,-1],[79.0,41.5,-1],[79.5,41.5,-1],[80.0,41.5,-1],[80.5,41.5,-1],[81.0,41.5,-1],[81.5,41.5,-1],[82.0,41.5,-1],[82.5,41.5,-1],[83.0,41.5,-1],[83.5,41.5,-1],[84.0,41.5,-1],[84.5,41.5,-1],[85.0,41.5,-1],[85.5,41.5,-1],[86.0,41.5,-1],[86.5,41.5,-1],[87.0,41.5,-1],[87.5,41.5,-1],[88.0,41.5,-1],[88.5,41.5,-1],[89.0,41.5,-1],[89.5,41.5,-1],[90.0,41.5,-1],[90.5,41.5,-1],[91.0,41.5,-1],[91.5,41.5,-1],[92.0,41.5,-1],[92.5,41.5,-1],[93.0,41.5,-1],[93.5,41.5,-1],[94.0,41.5,-1],[94.5,41.5,-1],[95.0,41.5,-1],[95.5,41.5,-1],[96.0,41.5,-1],[96.5,41.5,-1],[97.0,41.5,-1],[97.5,41.5,-1],[98.0,41.5,-1],[98.5,41.5,-1],[99.0,41.5,-1],[99.5,41.5,-1],[100.0,41.5,-1],[100.5,41.5,-1],[101.0,41.5,-1],[101.5,41.5,-1],[102.0,41.5,-1],[102.5,41.5,-1],[103.0,41.5,-1],[103.5,41.5,-1],[104.0,41.5,-1],[104.5,41.5,-1],[105.0,41.5,-1],[105.5,41.5,-1],[106.0,41.5,-1],[106.5,41.5,-1],[107.0,41.5,-1],[107.5,41.5,-1],[108.0,41.5,-1],[108.5,41.5,-1],[109.0,41.5,-1],[109.5,41.5,-1],[110.0,41.5,-1],[110.5,41.5,-1],[111.0,41.5,-1],[111.5,41.5,-1],[112.0,41.5,-1],[112.5,41.5,-1],[113.0,41.5,-1],[113.5,41.5,-1],[114.0,41.5,-1],[114.5,41.5,-1],[115.0,41.5,-1],[115.5,41.5,-1],[116.0,41.5,-1],[116.5,41.5,-1],[117.0,41.5,-1],[117.5,41.5,-1],[118.0,41.5,-1],[118.5,41.5,-1],[119.0,41.5,-1],[119.5,41.5,-1],[120.0,41.5,-1],[120.5,41.5,-1],[121.0,41.5,-1],[121.5,41.5,-1],[122.0,41.5,-1],[122.5,41.5,-1],[123.0,41.5,-1],[123.5,41.5,-1],[124.0,41.5,-1],[124.5,41.5,-1],[125.0,41.5,-1],[125.5,41.5,-1],[126.0,41.5,-1],[126.5,41.5,-1],[127.5,41.5,-1],[128.0,41.5,-1],[80.0,42.0,-1],[80.5,42.0,-1],[81.0,42.0,-1],[81.5,42.0,-1],[82.0,42.0,-1],[82.5,42.0,-1],[83.0,42.0,-1],[83.5,42.0,-1],[84.0,42.0,-1],[84.5,42.0,-1],[85.0,42.0,-1],[85.5,42.0,-1],[86.0,42.0,-1],[86.5,42.0,-1],[87.0,42.0,-1],[87.5,42.0,-1],[88.0,42.0,-1],[88.5,42.0,-1],[89.0,42.0,-1],[89.5,42.0,-1],[90.0,42.0,-1],[90.5,42.0,-1],[91.0,42.0,-1],[91.5,42.0,-1],[92.0,42.0,-1],[92.5,42.0,-1],[93.0,42.0,-1],[93.5,42.0,-1],[94.0,42.0,-1],[94.5,42.0,-1],[95.0,42.0,-1],[95.5,42.0,-1],[96.0,42.0,-1],[96.5,42.0,-1],[97.0,42.0,-1],[97.5,42.0,-1],[98.0,42.0,-1],[98.5,42.0,-1],[99.0,42.0,-1],[99.5,42.0,-1],[100.0,42.0,-1],[100.5,42.0,-1],[101.0,42.0,-1],[101.5,42.0,-1],[102.0,42.0,-1],[102.5,42.0,-1],[103.0,42.0,-1],[106.0,42.0,-1],[106.5,42.0,-1],[107.0,42.0,-1],[107.5,42.0,-1],[108.0,42.0,-1],[108.5,42.0,-1],[109.0,42.0,-1],[109.5,42.0,-1],[110.0,42.0,-1],[110.5,42.0,-1],[111.0,42.0,-1],[111.5,42.0,-1],[112.0,42.0,-1],[112.5,42.0,-1],[113.0,42.0,-1],[113.5,42.0,-1],[114.0,42.0,-1],[114.5,42.0,-1],[115.0,42.0,-1],[115.5,42.0,-1],[116.0,42.0,-1],[116.5,42.0,-1],[117.0,42.0,-1],[117.5,42.0,-1],[118.0,42.0,-1],[118.5,42.0,-1],[119.0,42.0,-1],[119.5,42.0,-1],[120.0,42.0,-1],[120.5,42.0,-1],[121.0,42.0,-1],[121.5,42.0,-1],[122.0,42.0,-1],[122.5,42.0,-1],[123.0,42.0,-1],[123.5,42.0,-1],[124.0,42.0,-1],[124.5,42.0,-1],[125.0,42.0,-1],[125.5,42.0,-1],[126.0,42.0,-1],[126.5,42.0,-1],[127.0,42.0,-1],[127.5,42.0,-1],[128.0,42.0,-1],[80.5,42.5,-1],[81.0,42.5,-1],[81.5,42.5,-1],[82.0,42.5,-1],[82.5,42.5,-1],[83.0,42.5,-1],[83.5,42.5,-1],[84.0,42.5,-1],[84.5,42.5,-1],[85.0,42.5,-1],[85.5,42.5,-1],[86.0,42.5,-1],[86.5,42.5,-1],[87.0,42.5,-1],[87.5,42.5,-1],[88.0,42.5,-1],[88.5,42.5,-1],[89.0,42.5,-1],[89.5,42.5,-1],[90.0,42.5,-1],[90.5,42.5,-1],[91.0,42.5,-1],[91.5,42.5,-1],[92.0,42.5,-1],[92.5,42.5,-1],[93.0,42.5,-1],[93.5,42.5,-1],[94.0,42.5,-1],[94.5,42.5,-1],[95.0,42.5,-1],[95.5,42.5,-1],[96.0,42.5,-1],[96.5,42.5,-1],[97.0,42.5,-1],[97.5,42.5,-1],[98.0,42.5,-1],[98.5,42.5,-1],[99.0,42.5,-1],[99.5,42.5,-1],[100.0,42.5,-1],[100.5,42.5,-1],[101.0,42.5,-1],[101.5,42.5,-1],[110.0,42.5,-1],[110.5,42.5,-1],[111.0,42.5,-1],[111.5,42.5,-1],[112.0,42.5,-1],[112.5,42.5,-1],[113.0,42.5,-1],[113.5,42.5,-1],[114.0,42.5,-1],[114.5,42.5,-1],[115.0,42.5,-1],[115.5,42.5,-1],[116.0,42.5,-1],[116.5,42.5,-1],[117.0,42.5,-1],[117.5,42.5,-1],[118.0,42.5,-1],[118.5,42.5,-1],[119.0,42.5,-1],[119.5,42.5,-1],[120.0,42.5,-1],[120.5,42.5,-1],[121.0,42.5,-1],[121.5,42.5,-1],[122.0,42.5,-1],[122.5,42.5,-1],[123.0,42.5,-1],[123.5,42.5,-1],[124.0,42.5,-1],[124.5,42.5,-1],[125.0,42.5,-1],[125.5,42.5,-1],[126.0,42.5,-1],[126.5,42.5,-1],[127.0,42.5,-1],[127.5,42.5,-1],[128.0,42.5,-1],[128.5,42.5,-1],[129.0,42.5,-1],[129.5,42.5,-1],[80.5,43.0,-1],[81.0,43.0,-1],[81.5,43.0,-1],[82.0,43.0,-1],[82.5,43.0,-1],[83.0,43.0,-1],[83.5,43.0,-1],[84.0,43.0,-1],[84.5,43.0,-1],[85.0,43.0,-1],[85.5,43.0,-1],[86.0,43.0,-1],[86.5,43.0,-1],[87.0,43.0,-1],[87.5,43.0,-1],[88.0,43.0,-1],[88.5,43.0,-1],[89.0,43.0,-1],[89.5,43.0,-1],[90.0,43.0,-1],[90.5,43.0,-1],[91.0,43.0,-1],[91.5,43.0,-1],[92.0,43.0,-1],[92.5,43.0,-1],[93.0,43.0,-1],[93.5,43.0,-1],[94.0,43.0,-1],[94.5,43.0,-1],[95.0,43.0,-1],[95.5,43.0,-1],[96.0,43.0,-1],[111.0,43.0,-1],[111.5,43.0,-1],[112.0,43.0,-1],[112.5,43.0,-1],[113.0,43.0,-1],[113.5,43.0,-1],[114.0,43.0,-1],[114.5,43.0,-1],[115.0,43.0,-1],[115.5,43.0,-1],[116.0,43.0,-1],[116.5,43.0,-1],[117.0,43.0,-1],[117.5,43.0,-1],[118.0,43.0,-1],[118.5,43.0,-1],[119.0,43.0,-1],[119.5,43.0,-1],[120.0,43.0,-1],[120.5,43.0,-1],[121.0,43.0,-1],[121.5,43.0,-1],[122.0,43.0,-1],[122.5,43.0,-1],[123.0,43.0,-1],[123.5,43.0,-1],[124.0,43.0,-1],[124.5,43.0,-1],[125.0,43.0,-1],[125.5,43.0,-1],[126.0,43.0,-1],[126.5,43.0,-1],[127.0,43.0,-1],[127.5,43.0,-1],[128.0,43.0,-1],[128.5,43.0,-1],[129.0,43.0,-1],[129.5,43.0,-1],[130.0,43.0,-1],[130.5,43.0,-1],[131.0,43.0,-1],[81.0,43.5,-1],[81.5,43.5,-1],[82.0,43.5,-1],[82.5,43.5,-1],[83.0,43.5,-1],[83.5,43.5,-1],[84.0,43.5,-1],[84.5,43.5,-1],[85.0,43.5,-1],[85.5,43.5,-1],[86.0,43.5,-1],[86.5,43.5,-1],[87.0,43.5,-1],[87.5,43.5,-1],[88.0,43.5,-1],[88.5,43.5,-1],[89.0,43.5,-1],[89.5,43.5,-1],[90.0,43.5,-1],[90.5,43.5,-1],[91.0,43.5,-1],[91.5,43.5,-1],[92.0,43.5,-1],[92.5,43.5,-1],[93.0,43.5,-1],[93.5,43.5,-1],[94.0,43.5,-1],[94.5,43.5,-1],[95.0,43.5,-1],[95.5,43.5,-1],[112.0,43.5,-1],[112.5,43.5,-1],[113.0,43.5,-1],[113.5,43.5,-1],[114.0,43.5,-1],[114.5,43.5,-1],[115.0,43.5,-1],[115.5,43.5,-1],[116.0,43.5,-1],[116.5,43.5,-1],[117.0,43.5,-1],[117.5,43.5,-1],[118.0,43.5,-1],[118.5,43.5,-1],[119.0,43.5,-1],[119.5,43.5,-1],[120.0,43.5,-1],[120.5,43.5,-1],[121.0,43.5,-1],[121.5,43.5,-1],[122.0,43.5,-1],[122.5,43.5,-1],[123.0,43.5,-1],[123.5,43.5,-1],[124.0,43.5,-1],[124.5,43.5,-1],[125.0,43.5,-1],[125.5,43.5,-1],[126.0,43.5,-1],[126.5,43.5,-1],[127.0,43.5,-1],[127.5,43.5,-1],[128.0,43.5,-1],[128.5,43.5,-1],[129.0,43.5,-1],[129.5,43.5,-1],[130.0,43.5,-1],[130.5,43.5,-1],[131.0,43.5,-1],[80.5,44.0,-1],[81.0,44.0,-1],[81.5,44.0,-1],[82.0,44.0,-1],[82.5,44.0,-1],[83.0,44.0,-1],[83.5,44.0,-1],[84.0,44.0,-1],[84.5,44.0,-1],[85.0,44.0,-1],[85.5,44.0,-1],[86.0,44.0,-1],[86.5,44.0,-1],[87.0,44.0,-1],[87.5,44.0,-1],[88.0,44.0,-1],[88.5,44.0,-1],[89.0,44.0,-1],[89.5,44.0,-1],[90.0,44.0,-1],[90.5,44.0,-1],[91.0,44.0,-1],[91.5,44.0,-1],[92.0,44.0,-1],[92.5,44.0,-1],[93.0,44.0,-1],[93.5,44.0,-1],[94.0,44.0,-1],[94.5,44.0,-1],[95.0,44.0,-1],[95.5,44.0,-1],[112.0,44.0,-1],[112.5,44.0,-1],[113.0,44.0,-1],[113.5,44.0,-1],[114.0,44.0,-1],[114.5,44.0,-1],[115.0,44.0,-1],[115.5,44.0,-1],[116.0,44.0,-1],[116.5,44.0,-1],[117.0,44.0,-1],[117.5,44.0,-1],[118.0,44.0,-1],[118.5,44.0,-1],[119.0,44.0,-1],[119.5,44.0,-1],[120.0,44.0,-1],[120.5,44.0,-1],[121.0,44.0,-1],[121.5,44.0,-1],[122.0,44.0,-1],[122.5,44.0,-1],[123.0,44.0,-1],[123.5,44.0,-1],[124.0,44.0,-1],[124.5,44.0,-1],[125.0,44.0,-1],[125.5,44.0,-1],[126.0,44.0,-1],[126.5,44.0,-1],[127.0,44.0,-1],[127.5,44.0,-1],[128.0,44.0,-1],[128.5,44.0,-1],[129.0,44.0,-1],[129.5,44.0,-1],[130.0,44.0,-1],[130.5,44.0,-1],[131.0,44.0,-1],[80.5,44.5,-1],[81.0,44.5,-1],[81.5,44.5,-1],[82.0,44.5,-1],[82.5,44.5,-1],[83.0,44.5,-1],[83.5,44.5,-1],[84.0,44.5,-1],[84.5,44.5,-1],[85.0,44.5,-1],[85.5,44.5,-1],[86.0,44.5,-1],[86.5,44.5,-1],[87.0,44.5,-1],[87.5,44.5,-1],[88.0,44.5,-1],[88.5,44.5,-1],[89.0,44.5,-1],[89.5,44.5,-1],[90.0,44.5,-1],[90.5,44.5,-1],[91.0,44.5,-1],[91.5,44.5,-1],[92.0,44.5,-1],[92.5,44.5,-1],[93.0,44.5,-1],[93.5,44.5,-1],[94.0,44.5,-1],[111.5,44.5,-1],[112.0,44.5,-1],[112.5,44.5,-1],[113.0,44.5,-1],[113.5,44.5,-1],[114.0,44.5,-1],[114.5,44.5,-1],[115.0,44.5,-1],[115.5,44.5,-1],[116.0,44.5,-1],[116.5,44.5,-1],[117.0,44.5,-1],[117.5,44.5,-1],[118.0,44.5,-1],[118.5,44.5,-1],[119.0,44.5,-1],[119.5,44.5,-1],[120.0,44.5,-1],[120.5,44.5,-1],[121.0,44.5,-1],[121.5,44.5,-1],[122.0,44.5,-1],[122.5,44.5,-1],[123.0,44.5,-1],[123.5,44.5,-1],[124.0,44.5,-1],[124.5,44.5,-1],[125.0,44.5,-1],[125.5,44.5,-1],[126.0,44.5,-1],[126.5,44.5,-1],[127.0,44.5,-1],[127.5,44.5,-1],[128.0,44.5,-1],[128.5,44.5,-1],[129.0,44.5,-1],[129.5,44.5,-1],[130.0,44.5,-1],[130.5,44.5,-1],[131.0,44.5,-1],[80.5,45.0,-1],[81.0,45.0,-1],[81.5,45.0,-1],[82.0,45.0,-1],[82.5,45.0,-1],[83.0,45.0,-1],[83.5,45.0,-1],[84.0,45.0,-1],[84.5,45.0,-1],[85.0,45.0,-1],[85.5,45.0,-1],[86.0,45.0,-1],[86.5,45.0,-1],[87.0,45.0,-1],[87.5,45.0,-1],[88.0,45.0,-1],[88.5,45.0,-1],[89.0,45.0,-1],[89.5,45.0,-1],[90.0,45.0,-1],[90.5,45.0,-1],[91.0,45.0,-1],[91.5,45.0,-1],[92.0,45.0,-1],[92.5,45.0,-1],[93.0,45.0,-1],[112.0,45.0,-1],[112.5,45.0,-1],[114.5,45.0,-1],[115.0,45.0,-1],[115.5,45.0,-1],[116.0,45.0,-1],[116.5,45.0,-1],[117.0,45.0,-1],[117.5,45.0,-1],[118.0,45.0,-1],[118.5,45.0,-1],[119.0,45.0,-1],[119.5,45.0,-1],[120.0,45.0,-1],[120.5,45.0,-1],[121.0,45.0,-1],[121.5,45.0,-1],[122.0,45.0,-1],[122.5,45.0,-1],[123.0,45.0,-1],[123.5,45.0,-1],[124.0,45.0,-1],[124.5,45.0,-1],[125.0,45.0,-1],[125.5,45.0,-1],[126.0,45.0,-1],[126.5,45.0,-1],[127.0,45.0,-1],[127.5,45.0,-1],[128.0,45.0,-1],[128.5,45.0,-1],[129.0,45.0,-1],[129.5,45.0,-1],[130.0,45.0,-1],[130.5,45.0,-1],[131.0,45.0,-1],[82.5,45.5,-1],[83.0,45.5,-1],[83.5,45.5,-1],[84.0,45.5,-1],[84.5,45.5,-1],[85.0,45.5,-1],[85.5,45.5,-1],[86.0,45.5,-1],[86.5,45.5,-1],[87.0,45.5,-1],[87.5,45.5,-1],[88.0,45.5,-1],[88.5,45.5,-1],[89.0,45.5,-1],[89.5,45.5,-1],[90.0,45.5,-1],[90.5,45.5,-1],[116.0,45.5,-1],[116.5,45.5,-1],[117.0,45.5,-1],[117.5,45.5,-1],[118.0,45.5,-1],[118.5,45.5,-1],[119.0,45.5,-1],[119.5,45.5,-1],[120.0,45.5,-1],[120.5,45.5,-1],[121.0,45.5,-1],[121.5,45.5,-1],[122.0,45.5,-1],[122.5,45.5,-1],[123.0,45.5,-1],[123.5,45.5,-1],[124.0,45.5,-1],[124.5,45.5,-1],[125.0,45.5,-1],[125.5,45.5,-1],[126.0,45.5,-1],[126.5,45.5,-1],[127.0,45.5,-1],[127.5,45.5,-1],[128.0,45.5,-1],[128.5,45.5,-1],[129.0,45.5,-1],[129.5,45.5,-1],[130.0,45.5,-1],[130.5,45.5,-1],[131.0,45.5,-1],[131.5,45.5,-1],[132.0,45.5,-1],[132.5,45.5,-1],[133.0,45.5,-1],[82.5,46.0,-1],[83.0,46.0,-1],[83.5,46.0,-1],[84.0,46.0,-1],[84.5,46.0,-1],[85.0,46.0,-1],[85.5,46.0,-1],[86.0,46.0,-1],[86.5,46.0,-1],[87.0,46.0,-1],[87.5,46.0,-1],[88.0,46.0,-1],[88.5,46.0,-1],[89.0,46.0,-1],[89.5,46.0,-1],[90.0,46.0,-1],[90.5,46.0,-1],[116.5,46.0,-1],[117.0,46.0,-1],[117.5,46.0,-1],[118.0,46.0,-1],[118.5,46.0,-1],[119.0,46.0,-1],[119.5,46.0,-1],[120.0,46.0,-1],[120.5,46.0,-1],[121.0,46.0,-1],[121.5,46.0,-1],[122.0,46.0,-1],[122.5,46.0,-1],[123.0,46.0,-1],[123.5,46.0,-1],[124.0,46.0,-1],[124.5,46.0,-1],[125.0,46.0,-1],[125.5,46.0,-1],[126.0,46.0,-1],[126.5,46.0,-1],[127.0,46.0,-1],[127.5,46.0,-1],[128.0,46.0,-1],[128.5,46.0,-1],[129.0,46.0,-1],[129.5,46.0,-1],[130.0,46.0,-1],[130.5,46.0,-1],[131.0,46.0,-1],[131.5,46.0,-1],[132.0,46.0,-1],[132.5,46.0,-1],[133.0,46.0,-1],[133.5,46.0,-1],[83.0,46.5,-1],[83.5,46.5,-1],[84.0,46.5,-1],[84.5,46.5,-1],[85.0,46.5,-1],[85.5,46.5,-1],[86.0,46.5,-1],[86.5,46.5,-1],[87.0,46.5,-1],[87.5,46.5,-1],[88.0,46.5,-1],[88.5,46.5,-1],[89.0,46.5,-1],[89.5,46.5,-1],[90.0,46.5,-1],[90.5,46.5,-1],[91.0,46.5,-1],[117.5,46.5,-1],[118.0,46.5,-1],[118.5,46.5,-1],[119.0,46.5,-1],[119.5,46.5,-1],[120.0,46.5,-1],[120.5,46.5,-1],[121.0,46.5,-1],[121.5,46.5,-1],[122.0,46.5,-1],[122.5,46.5,-1],[123.0,46.5,-1],[123.5,46.5,-1],[124.0,46.5,-1],[124.5,46.5,-1],[125.0,46.5,-1],[125.5,46.5,-1],[126.0,46.5,-1],[126.5,46.5,-1],[127.0,46.5,-1],[127.5,46.5,-1],[128.0,46.5,-1],[128.5,46.5,-1],[129.0,46.5,-1],[129.5,46.5,-1],[130.0,46.5,-1],[130.5,46.5,-1],[131.0,46.5,-1],[131.5,46.5,-1],[132.0,46.5,-1],[132.5,46.5,-1],[133.0,46.5,-1],[133.5,46.5,-1],[83.0,47.0,-1],[83.5,47.0,-1],[85.5,47.0,-1],[86.0,47.0,-1],[86.5,47.0,-1],[87.0,47.0,-1],[87.5,47.0,-1],[88.0,47.0,-1],[88.5,47.0,-1],[89.0,47.0,-1],[89.5,47.0,-1],[90.0,47.0,-1],[90.5,47.0,-1],[120.0,47.0,-1],[120.5,47.0,-1],[121.0,47.0,-1],[121.5,47.0,-1],[122.0,47.0,-1],[122.5,47.0,-1],[123.0,47.0,-1],[123.5,47.0,-1],[124.0,47.0,-1],[124.5,47.0,-1],[125.0,47.0,-1],[125.5,47.0,-1],[126.0,47.0,-1],[126.5,47.0,-1],[127.0,47.0,-1],[127.5,47.0,-1],[128.0,47.0,-1],[128.5,47.0,-1],[129.0,47.0,-1],[129.5,47.0,-1],[130.0,47.0,-1],[130.5,47.0,-1],[131.0,47.0,-1],[131.5,47.0,-1],[132.0,47.0,-1],[132.5,47.0,-1],[133.0,47.0,-1],[133.5,47.0,-1],[134.0,47.0,-1],[86.0,47.5,-1],[86.5,47.5,-1],[87.0,47.5,-1],[87.5,47.5,-1],[88.0,47.5,-1],[88.5,47.5,-1],[89.0,47.5,-1],[89.5,47.5,-1],[90.0,47.5,-1],[119.5,47.5,-1],[120.0,47.5,-1],[120.5,47.5,-1],[121.0,47.5,-1],[121.5,47.5,-1],[122.0,47.5,-1],[122.5,47.5,-1],[123.0,47.5,-1],[123.5,47.5,-1],[124.0,47.5,-1],[124.5,47.5,-1],[125.0,47.5,-1],[125.5,47.5,-1],[126.0,47.5,-1],[126.5,47.5,-1],[127.0,47.5,-1],[127.5,47.5,-1],[128.0,47.5,-1],[128.5,47.5,-1],[129.0,47.5,-1],[129.5,47.5,-1],[130.0,47.5,-1],[130.5,47.5,-1],[131.0,47.5,-1],[131.5,47.5,-1],[132.0,47.5,-1],[132.5,47.5,-1],[133.0,47.5,-1],[133.5,47.5,-1],[134.0,47.5,-1],[134.5,47.5,-1],[86.0,48.0,-1],[86.5,48.0,-1],[87.0,48.0,-1],[87.5,48.0,-1],[88.0,48.0,-1],[88.5,48.0,-1],[89.0,48.0,-1],[89.5,48.0,-1],[116.0,48.0,-1],[116.5,48.0,-1],[117.0,48.0,-1],[117.5,48.0,-1],[118.5,48.0,-1],[119.0,48.0,-1],[119.5,48.0,-1],[120.0,48.0,-1],[120.5,48.0,-1],[121.0,48.0,-1],[121.5,48.0,-1],[122.0,48.0,-1],[122.5,48.0,-1],[123.0,48.0,-1],[123.5,48.0,-1],[124.0,48.0,-1],[124.5,48.0,-1],[125.0,48.0,-1],[125.5,48.0,-1],[126.0,48.0,-1],[126.5,48.0,-1],[127.0,48.0,-1],[127.5,48.0,-1],[128.0,48.0,-1],[128.5,48.0,-1],[129.0,48.0,-1],[129.5,48.0,-1],[130.0,48.0,-1],[130.5,48.0,-1],[133.0,48.0,-1],[133.5,48.0,-1],[134.0,48.0,-1],[134.5,48.0,-1],[86.5,48.5,-1],[87.0,48.5,-1],[87.5,48.5,-1],[88.0,48.5,-1],[116.0,48.5,-1],[116.5,48.5,-1],[117.0,48.5,-1],[117.5,48.5,-1],[118.0,48.5,-1],[118.5,48.5,-1],[119.0,48.5,-1],[119.5,48.5,-1],[120.0,48.5,-1],[120.5,48.5,-1],[121.0,48.5,-1],[121.5,48.5,-1],[122.0,48.5,-1],[122.5,48.5,-1],[123.0,48.5,-1],[123.5,48.5,-1],[124.0,48.5,-1],[124.5,48.5,-1],[125.0,48.5,-1],[125.5,48.5,-1],[126.0,48.5,-1],[126.5,48.5,-1],[127.0,48.5,-1],[127.5,48.5,-1],[128.0,48.5,-1],[128.5,48.5,-1],[129.0,48.5,-1],[129.5,48.5,-1],[130.0,48.5,-1],[130.5,48.5,-1],[87.0,49.0,-1],[87.5,49.0,-1],[116.5,49.0,-1],[117.0,49.0,-1],[117.5,49.0,-1],[118.0,49.0,-1],[118.5,49.0,-1],[119.0,49.0,-1],[119.5,49.0,-1],[120.0,49.0,-1],[120.5,49.0,-1],[121.0,49.0,-1],[121.5,49.0,-1],[122.0,49.0,-1],[122.5,49.0,-1],[123.0,49.0,-1],[123.5,49.0,-1],[124.0,49.0,-1],[124.5,49.0,-1],[125.0,49.0,-1],[125.5,49.0,-1],[126.0,49.0,-1],[126.5,49.0,-1],[127.0,49.0,-1],[127.5,49.0,-1],[128.0,49.0,-1],[128.5,49.0,-1],[129.0,49.0,-1],[129.5,49.0,-1],[130.0,49.0,-1],[116.5,49.5,-1],[117.0,49.5,-1],[117.5,49.5,-1],[118.0,49.5,-1],[118.5,49.5,-1],[119.0,49.5,-1],[119.5,49.5,-1],[120.0,49.5,-1],[120.5,49.5,-1],[121.0,49.5,-1],[121.5,49.5,-1],[122.0,49.5,-1],[122.5,49.5,-1],[123.0,49.5,-1],[123.5,49.5,-1],[124.0,49.5,-1],[124.5,49.5,-1],[125.0,49.5,-1],[125.5,49.5,-1],[126.0,49.5,-1],[126.5,49.5,-1],[127.0,49.5,-1],[127.5,49.5,-1],[128.0,49.5,-1],[128.5,49.5,-1],[119.5,50.0,-1],[120.0,50.0,-1],[120.5,50.0,-1],[121.0,50.0,-1],[121.5,50.0,-1],[122.0,50.0,-1],[122.5,50.0,-1],[123.0,50.0,-1],[123.5,50.0,-1],[124.0,50.0,-1],[124.5,50.0,-1],[125.0,50.0,-1],[125.5,50.0,-1],[126.0,50.0,-1],[126.5,50.0,-1],[127.0,50.0,-1],[119.5,50.5,-1],[120.0,50.5,-1],[120.5,50.5,-1],[121.0,50.5,-1],[121.5,50.5,-1],[122.0,50.5,-1],[122.5,50.5,-1],[123.0,50.5,-1],[123.5,50.5,-1],[124.0,50.5,-1],[124.5,50.5,-1],[125.0,50.5,-1],[125.5,50.5,-1],[126.0,50.5,-1],[126.5,50.5,-1],[127.0,50.5,-1],[120.0,51.0,-1],[120.5,51.0,-1],[121.0,51.0,-1],[121.5,51.0,-1],[122.0,51.0,-1],[122.5,51.0,-1],[123.0,51.0,-1],[123.5,51.0,-1],[124.0,51.0,-1],[124.5,51.0,-1],[125.0,51.0,-1],[125.5,51.0,-1],[126.0,51.0,-1],[126.5,51.0,-1],[127.0,51.0,-1],[120.0,51.5,-1],[120.5,51.5,-1],[121.0,51.5,-1],[121.5,51.5,-1],[122.0,51.5,-1],[122.5,51.5,-1],[123.0,51.5,-1],[123.5,51.5,-1],[124.0,51.5,-1],[124.5,51.5,-1],[125.0,51.5,-1],[125.5,51.5,-1],[126.0,51.5,-1],[126.5,51.5,-1],[121.0,52.0,-1],[121.5,52.0,-1],[122.0,52.0,-1],[122.5,52.0,-1],[123.0,52.0,-1],[123.5,52.0,-1],[124.0,52.0,-1],[124.5,52.0,-1],[125.0,52.0,-1],[125.5,52.0,-1],[126.0,52.0,-1],[121.0,52.5,-1],[121.5,52.5,-1],[122.0,52.5,-1],[122.5,52.5,-1],[123.0,52.5,-1],[123.5,52.5,-1],[124.0,52.5,-1],[124.5,52.5,-1],[125.0,52.5,-1],[125.5,52.5,-1],[126.0,52.5,-1],[120.5,53.0,-1],[121.0,53.0,-1],[121.5,53.0,-1],[122.0,53.0,-1],[122.5,53.0,-1],[123.0,53.0,-1],[123.5,53.0,-1],[124.0,53.0,-1],[124.5,53.0,-1],[125.0,53.0,-1],[125.5,53.0,-1]];
const CN_NANHAI=[[115.0,7.5],[109.0,18.5],[109.5,18.5],[110.0,18.5],[109.0,19.0],[109.5,19.0],[110.0,19.0],[110.5,19.0],[120.0,19.0],[109.0,19.5],[109.5,19.5],[110.0,19.5],[110.5,19.5],[113.0,19.5],[110.5,20.0]];

/* 书 → 省份 → 南北 映射（按故事背景，供南北胶囊筛选） */
const cnAreaOfBook={}; CN_PROVINCES.forEach(g=>g.ids.forEach(i=>cnAreaOfBook[i]=g.area));
function cnAreaMatch(b){ return curArea==='全部'||cnAreaOfBook[b.i]===curArea; }
/* 国内口径：7 省故事背景映射下的已读书（不带胃口过滤，专供 pill 计数基线；随南北筛选） */
function cnProvBooks(g){
  if(!cnAreaMatch({i:g.ids[0]})) return [];  /* 该省不在当前南北范围内 */
  const idx={}; ALL.forEach(b=>idx[b.i]=b);
  return g.ids.map(i=>idx[i]).filter(b=>b&&isRead(b));
}
/* 评级档位 → 星星 */
const TIER_STAR={'夯':5,'顶级':4,'人上人':3,'NPC':2,'拉完了':1};
function tierStars(t){const n=TIER_STAR[t]||3;return '★'.repeat(n)+'☆'.repeat(5-n);}
function renderMap(){
  /* 地图已迁到洞察页，由 renderInsights 生成 DOM 后调用；足迹页/初始化时元素不存在则跳过 */
  const mapEl0=document.getElementById('map'); if(!DOTS||!mapEl0) return;
  const [lonMin,lonMax,latMin,latMax]=DOTS.bbox;
  const W=660,H=400, pad=8;
  const px=lon=>pad+(lon-lonMin)/(lonMax-lonMin)*(W-pad*2);
  const py=lat=>pad+(latMax-lat)/(latMax-latMin)*(H-pad*2);
  const counts={}; nationBooks={};
  /* 累积打卡口径：全部已读书，不受年份/大洲筛选影响 */
  const motBooks=ALL.filter(b=>isRead(b));
  motBooks.forEach(b=>{ const n=b.n||'其他'; counts[n]=(counts[n]||0)+1; (nationBooks[n]=nationBooks[n]||[]).push(b); });
  const sorted=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  const max=Math.max(1,...sorted.map(x=>x[1]));
  /* 同一份国家/本数交给圆润线条地图卡（st_map 手绘 / st_map_clean 常规共用）；两种主题都要注入 */
  window.__MC_MAP__={dots:DOTS.dots,bbox:DOTS.bbox,centers:DOTS.cnCenters,counts:sorted};
  // 大洲水印（纯文字装饰，随季节换色，不涉国界）
  const WM=[['EUROPE',22,52],['ASIA',88,50],['AFRICA',20,3],['AMERICA',-95,42],['OCEANIA',133,-25]];
  let svg='';
  for(const [txt,lon,lat] of WM){ svg+=`<text class="map-wm" x="${px(lon).toFixed(1)}" y="${py(lat).toFixed(1)}" text-anchor="middle">${txt}</text>`; }
  // 点阵：有已读国家附近点亮季节主色，其余保持浅色
  const lit=[];
  for(const [n,c] of sorted){ const ctr=DOTS.cnCenters[n]; if(!ctr) continue;
    lit.push({x:px(ctr[0]),y:py(ctr[1]),r:7+Math.sqrt(c/max)*16}); }
  for(const [lon,lat] of DOTS.dots){
    const x=px(lon),y=py(lat);
    const on=lit.some(o=>((x-o.x)*(x-o.x)+(y-o.y)*(y-o.y))<o.r*o.r);
    svg+=`<circle class="map-dot${on?' lit':''}" cx="${x.toFixed(1)}" cy="${py(lat).toFixed(1)}" r="1.5"/>`;
  }
  for(const [n,c] of sorted){
    const ctr=DOTS.cnCenters[n]; if(!ctr) continue;
    const x=px(ctr[0]),y=py(ctr[1]), r=3+Math.sqrt(c/max)*5;
    const lv=c>=100?4:c>=20?3:c>=8?2:1, col=`var(--hc${lv})`;
    svg+=`<g class="map-hit" data-n="${esc(n)}" data-c="${c}" onmouseenter="mapEnter(event)" onmousemove="mapMove(event)" onmouseleave="mapLeave()" onclick="showNation('${esc(n)}')">`+
      `<circle class="pulse" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r+5).toFixed(1)}" fill="${col}" opacity=".16"/>`+
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" stroke="var(--paper)" stroke-width="1.2"/>`+
      `<text class="map-label" x="${x.toFixed(1)}" y="${(y-r-7).toFixed(1)}" text-anchor="middle">${c}</text></g>`;
  }
  document.getElementById('map').innerHTML=svg;
  renderMapStat();
  renderContPills();
  /* 12-21 性能：常规主题不加载 handkit。mountCleanMaps 内部有 `if(!window.MC) return`，
     为了它去下 830KB 引擎再立刻 return 是纯浪费；常规地图下方已用原生 SVG 画好（renderCNDotMap 等）。
     只有手绘主题才挂手绘图表。 */
  if(document.body.classList.contains('hand')&&typeof mountHandCharts==='function') requestAnimationFrame(mountHandCharts);
  /* 阅读路线已迁到洞察页，由 renderInsights 触发 */
  renderRegionLine();
  renderCNDotMap();
}

/* 数据卡：跟随世界/国内视角，口径与地图亮点一致 */
function renderMapStat(){
  const el=document.getElementById('mapstat'); if(!el) return;
  if(mapScope==='cn'){
    const rows=CN_PROVINCES.map(g=>({p:g.p,books:cnProvBooks(g)})).filter(x=>x.books.length);
    const total=rows.reduce((s,x)=>s+x.books.length,0);
    const top=rows.slice().sort((a,b)=>b.books.length-a.books.length)[0];
    el.innerHTML=
      `<div class="stat-box"><div class="stat-n">${total}</div><div class="stat-l">故乡已读</div></div>`+
      `<div class="stat-box"><div class="stat-n">${rows.length}</div><div class="stat-l">走过省份</div></div>`+
      `<div class="stat-box"><div class="stat-n">${top?top.books.length:'—'}</div><div class="stat-l">最多 · ${top?esc(top.p):'—'}</div></div>`;
    return;
  }
  /* 累积口径：全部已读，不随年份/大洲筛选缩水 */
  const books=ALL.filter(b=>isRead(b));
  const counts={}; books.forEach(b=>{ const n=b.n||'其他'; counts[n]=(counts[n]||0)+1; });
  const sorted=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  el.innerHTML=
    `<div class="stat-box"><div class="stat-n">${sorted.length}</div><div class="stat-l">点亮的地方</div></div>`+
    `<div class="stat-box"><div class="stat-n">${books.length}</div><div class="stat-l">读过的书</div></div>`+
    `<div class="stat-box"><div class="stat-n">${sorted[0]?sorted[0][1]:'—'}</div><div class="stat-l">最多 · ${sorted[0]?esc(sorted[0][0]):'—'}</div></div>`;
}
/* ============ 国内点阵地图：规则经纬度网格 + 省会亮点（纯散点，不画任何边界） ============ */
let mapScope='world';
/* 省会坐标（公开地理坐标，仅作散点亮点，不含任何边界信息） */
const CN_CITY_LL={'北京':[116.4,39.9],'山东':[117.0,36.7],'陕西':[108.9,34.3],'浙江':[120.2,30.3],'广东':[113.3,23.1],'云南':[102.7,25.0],'湖南':[113.0,28.2]};
function switchMapScope(s){
  mapScope=s;
  const isCN=s==='cn';
  const w=document.getElementById('map'), c=document.getElementById('mapCN');
  if(w) w.style.display=isCN?'none':'';
  if(c) c.style.display=isCN?'':'none';
  /* 手绘/常规两种主题的地图卡：世界 / 国内，按视角互相让位 */
  const hm=document.querySelector('.map-card .mc-map'); if(hm) hm.style.display=isCN?'none':'';
  const hc=document.querySelector('.map-card .mc-map-cn'); if(hc) hc.style.display=isCN?'':'none';
  const cm=document.querySelector('.map-card .mc-map-clean'); if(cm) cm.style.display=isCN?'none':'';
  const cc=document.querySelector('.map-card .mc-map-cn-clean'); if(cc) cc.style.display=isCN?'':'none';
  if(document.body.classList.contains('hand')&&typeof mountHandCharts==='function') requestAnimationFrame(mountHandCharts);
  else if(typeof mountCleanMaps==='function') requestAnimationFrame(mountCleanMaps);
  const thumb=document.getElementById('mapSegThumb'); if(thumb) thumb.classList.toggle('to-cn',isCN);
  document.querySelectorAll('#mapSeg .map-seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.s===s));
  const lg=document.getElementById('mapLegend');
  if(lg) lg.innerHTML=isCN
    ?'<i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> 亮点是该省读过的书，点一下翻开这座城'
    :'<i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> 已读本数';
  /* 阅读路线已迁到洞察页，不再随足迹地图视角切换 */
  renderContPills(); renderMapStat(); renderRegionLine();  /* 地域胶囊换成对应视角的大洲/南北 */
}
function renderCNDotMap(){
  const svg=document.getElementById('mapCN'); if(!svg) return;
  const provs=CN_PROVINCES.map(g=>({p:g.p,ll:CN_CITY_LL[g.p],n:cnProvBooks(g).length})).filter(x=>x.ll);
  /* 同一份省/本数交给圆润线条国内地图卡（st_mapcn 手绘 / st_mapcn_clean 常规共用）；两种主题都要注入 */
  window.__MC_MAPCN__={bbox:[73,135,18,54],provs,dots:DOTS.dots};
  /* 12-21 B版：真实陆地点阵铺出中国轮廓（3865 点，省份归属已预计算内联）。
     读过的省按本数取四季色阶 hc2/hc3/hc4（随主题自动变色），其余淡色；不勾省界。 */
  const lonMin=73,lonMax=135,latMin=18,latMax=54, W=660,H=400,pad=10;
  const px=lon=>pad+(lon-lonMin)/(lonMax-lonMin)*(W-pad*2);
  const py=lat=>pad+(latMax-lat)/(latMax-latMin)*(H-pad*2);
  const max=Math.max(1,...provs.map(x=>x.n));
  const PROV_ORDER=['北京','山东','陕西','浙江','广东','云南','湖南'];
  const provN={}; provs.forEach(x=>{ provN[x.p]=x.n; });
  const depth=n=>n>=3?'var(--hc4)':n>=2?'var(--hc3)':'var(--hc2)';
  let out='';
  out+=`<text class="map-wm" x="${(W/2).toFixed(1)}" y="${(H/2).toFixed(1)}" text-anchor="middle" style="font-size:34px;opacity:.12">HOME</text>`;
  for(const d of CN_LAND_DOTS){
    const x=px(d[0]),y=py(d[1]),pi=d[2];
    if(pi>=0 && provN[PROV_ORDER[pi]]>0){
      out+=`<circle class="cn-land" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.9" style="fill:${depth(provN[PROV_ORDER[pi]])}"/>`;
    }else{
      out+=`<circle class="cn-land" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.2" style="fill:var(--map-unlit,var(--line));opacity:.55"/>`;
    }
  }
  /* 南海诸岛插图（小框，右下） */
  const nb=[107,123,3,20],nbx=568,nby=268,nbw=76,nbh=92;
  const nqx=lo=>nbx+4+(lo-nb[0])/(nb[1]-nb[0])*(nbw-8);
  const nqy=la=>nby+4+(nb[2]-la)/(nb[2]-nb[3])*(nbh-20);
  out+=`<rect x="${nbx}" y="${nby}" width="${nbw}" height="${nbh}" rx="2" fill="none" stroke="var(--map-unlit,var(--line))" stroke-width="1"/>`;
  for(const q of CN_NANHAI) out+=`<circle cx="${nqx(q[0]).toFixed(1)}" cy="${nqy(q[1]).toFixed(1)}" r="1.2" style="fill:var(--map-unlit,var(--line));opacity:.6"/>`;
  out+=`<text x="${nbx+nbw/2}" y="${nby+nbh-5}" text-anchor="middle" font-size="9" style="fill:var(--ink2)">南海诸岛</text>`;
  provs.forEach(x=>{
    const xp=px(x.ll[0]),yp=py(x.ll[1]),r=3+Math.sqrt(x.n/max)*5;
    const col=x.n>0?depth(x.n):'var(--map-unlit,var(--line))';
    out+=`<g class="map-hit" data-p="${esc(x.p)}" onclick="showProvince('${esc(x.p)}')" onmouseenter="mapEnter(event)" onmousemove="mapMove(event)" onmouseleave="mapLeave()">`+
      (x.n>0?`<circle class="pulse" cx="${xp.toFixed(1)}" cy="${yp.toFixed(1)}" r="${(r+5).toFixed(1)}" fill="${col}" opacity=".16"/>`:'')+
      `<circle cx="${xp.toFixed(1)}" cy="${yp.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" stroke="var(--paper)" stroke-width="1.2"/>`+
      `<text class="map-label" x="${xp.toFixed(1)}" y="${(yp-r-7).toFixed(1)}" text-anchor="middle">${x.n>0?esc(x.p)+' '+x.n:esc(x.p)}</text></g>`;
  });
  svg.innerHTML=out;
  /* 常规主题：国内地图卡跟着省/本数重画（手绘版的 sig 逻辑在 mountHandCharts 里） */
  if(!document.body.classList.contains('hand')&&typeof mountCleanMaps==='function') requestAnimationFrame(mountCleanMaps);
}
/* 地区叙事短句：按大洲聚合已读，取最多的洲；跟随胃口筛选口径 */
function renderRegionLine(){
  const el=document.getElementById('regionLine'); if(!el) return;
  const read=worldBooks();
  const LABEL={'亚洲':'亚洲','欧洲':'欧洲','北美洲':'北美','南美洲':'拉美','大洋洲':'澳洲','非洲':'非洲','其他':'各地'};
  if(mapScope==='cn'){
    if(!CN_PROVINCES.some(g=>cnProvBooks(g).length)){ el.textContent=''; return; }
    if(curArea==='全部'){
      const byArea={}; CN_PROVINCES.forEach(g=>{ const n=cnProvBooks(g).length; if(n) byArea[g.area]=(byArea[g.area]||0)+n; });
      const top=Object.entries(byArea).sort((a,b)=>b[1]-a[1])[0];
      el.innerHTML='今年读得最多的是<b>'+esc(top[0])+'</b>的故事，'+top[1]+' 本';
    } else {
      const byProv={}; CN_PROVINCES.filter(g=>g.area===curArea).forEach(g=>{ const n=cnProvBooks(g).length; if(n) byProv[g.p]=n; });
      const top=Object.entries(byProv).sort((a,b)=>b[1]-a[1])[0];
      if(!top){ el.textContent=''; return; }
      el.innerHTML=esc(curArea)+'里读得最多的是<b>'+esc(top[0])+'</b>，'+top[1]+' 本';
    }
    return;
  }
  if(!read.length){ el.textContent=''; return; }
  if(curContinent==='全部'){
    const byCont={}; read.forEach(b=>{ const c=CONTINENT_OF[b.n||'其他']||'其他'; byCont[c]=(byCont[c]||0)+1; });
    const top=Object.entries(byCont).sort((a,b)=>b[1]-a[1])[0];
    el.innerHTML='今年读得最多的是<b>'+esc(LABEL[top[0]]||top[0])+'</b>地区的作品，'+top[1]+' 本';
  } else {
    const byCty={}; read.forEach(b=>{ const n=b.n||'其他'; byCty[n]=(byCty[n]||0)+1; });
    const top=Object.entries(byCty).sort((a,b)=>b[1]-a[1])[0];
    el.innerHTML=esc(LABEL[curContinent]||curContinent)+'里读得最多的是<b>'+esc(top[0])+'</b>，'+top[1]+' 本';
  }
}
/* ============ 阅读路线：按月份串已读国家（每国只留首次，叙事成线） ============ */
let _routeNodes=[];
/* ============ 地域胶囊：地图卡下方，世界=大洲 / 国内=南北 ============
   点选联动地图/数据卡/短句/轨迹；计数按全国口径、不随选中项缩水 */
function contMatch(b){ return curContinent==='全部'||(CONTINENT_OF[b.n||'其他']||'其他')===curContinent; }
/* 世界视角口径：已读 + 当前胃口 + 当前大洲，地图亮点/数据卡/短句/轨迹共用 */
function worldBooks(){ return ALL.filter(b=>isRead(b)&&contMatch(b)); }
function renderContPills(){
  const box=document.getElementById('contPills'); if(!box) return;
  /* 计数基线：全部已读书；世界按大洲、国内按南北统计，均不随选中项缩水 */
  const base=ALL.filter(b=>isRead(b));
  if(mapScope==='cn'){
    const byArea={}; CN_AREAS.forEach(a=>byArea[a]=0);
    base.forEach(b=>{ const a=cnAreaOfBook[b.i]; if(a) byArea[a]++; });
    const keys=CN_AREAS.filter(a=>byArea[a]);
    if(!keys.includes(curArea)) curArea='全部';
    const cnBase=base.filter(b=>cnAreaOfBook[b.i]);
    box.innerHTML=['全部',...keys].map(a=>{
      const cnt=(a==='全部')?cnBase.length:byArea[a];
      return `<div class="cont-pill ${a===curArea?'on':''}" data-c="${esc(a)}" onclick="selectArea('${esc(a)}')">${esc(a)} <span style="opacity:.65">${cnt}</span></div>`;
    }).join('');
    return;
  }
  const byCont={}; base.forEach(b=>{ const c=CONTINENT_OF[b.n||'其他']||'其他'; byCont[c]=(byCont[c]||0)+1; });
  const keys=CONT_ORDER.filter(c=>byCont[c]);
  if(!keys.includes(curContinent)) curContinent='全部';
  const LABEL={'亚洲':'亚洲','欧洲':'欧洲','北美洲':'北美','南美洲':'拉美','大洋洲':'澳洲','非洲':'非洲','其他':'各地'};
  box.innerHTML=['全部',...keys].map(c=>{
    const cnt=(c==='全部')?base.length:byCont[c];
    const label=(c==='全部')?'全部':(LABEL[c]||c);
    return `<div class="cont-pill ${c===curContinent?'on':''}" data-c="${esc(c)}" onclick="selectContinent('${esc(c)}')">${esc(label)} <span style="opacity:.65">${cnt}</span></div>`;
  }).join('');
}
function selectContinent(c){
  if(c===curContinent) return;
  curContinent=c;
  renderMap();  /* 地图亮点/数据卡/短句/轨迹/胃口计数一起重算 */
}
function selectArea(a){
  if(a===curArea) return;
  curArea=a;
  renderMap();  /* 国内点阵/数据卡/短句/轨迹/胃口计数一起重算 */
}

/* ============ 年报双板块：阅读 / 洞察 ============ */
/* ===== 年报 · 满屏书塔封面：真实已读书按字数堆叠（实时算），11 万字≈1cm
     高度自适应：书堆永不溢出舞台(≈一屏)。≤70cm 用原基准，超过则等比缩小，刻度与参照文字同步重排 ===== */
function renderTowerCover(){
  const ruler=document.getElementById('ytRuler'), stack=document.getElementById('ytStack'), anno=document.getElementById('ytAnno');
  if(!ruler||!stack||!anno) return;
  /* 按书单归属月份升序：与「按月翻阅」一致，早读的在底、最新读的在顶（stack 是 column-reverse）。同月内按字数升序。
     不用 readUpdateTime：那是「最后翻开时间」，重翻旧书会刷新到本月，与书单归属冲突（如有 6 本差好几个月）。 */
  const monOf={};
  (MONTHLY||[]).forEach(x=>(x.books||[]).forEach(bk=>{ if(bk.t) monOf[bk.t]=x.m; }));
  const read=ALL.filter(isRead).filter(b=>b.w>0)
    .sort((a,b)=>(monOf[a.t]||99)-(monOf[b.t]||99) || a.w-b.w);
  const qmap={}; CAT_QUOTES.forEach(x=>{ if(x.b) qmap[x.b]=(qmap[x.b]||0)+1; });
  const tot=read.reduce((s,b)=>s+b.w,0), cm=tot/110000;
  /* 动态比例：书堆永远不超过舞台(≈一屏)。≤70cm 用原基准 5.714px/cm，观感不变；
     超过则按高度选刻度步长、把上限抬到步长整数倍，等比缩小 px/cm，让最高刻度恰好落在舞台顶。
     舞台高度由 --yt-stage-h 统一控制（当前 330px），CSS 与 JS 共用同一数值，改一处即可。 */
  const step=cm>280?50:cm>140?20:10;
  const scaleMax=Math.max(70,Math.ceil(cm/step)*step);
  const stageH=parseFloat(getComputedStyle(document.getElementById('ytCover')).getPropertyValue('--yt-stage-h'))||330;
  const pxcm=stageH/scaleMax;
  const hd=document.querySelector('#ytCover .yt-hd em'); if(hd) hd.textContent=cm.toFixed(0)+'cm';
  /* 12-09：用户说手绘塔顶那行「38 本 · 723 万字」不错，常规也加一行。
     位置放在书堆下方，和手绘那行同一口径（读完且有字数的本数 / 真实总字数），运行时算。 */
  const fc=document.getElementById('ytFootCount');
  if(fc) fc.textContent=`${read.length} 本 · ${(tot/10000).toFixed(0)} 万字`;
  let r=''; for(let c=0;c<=scaleMax;c+=step) r+=`<i class="${c%(step*2)===0?'maj':''}" style="bottom:${(c*pxcm).toFixed(1)}px"></i><span style="bottom:${(c*pxcm).toFixed(1)}px">${c}</span>`;
  ruler.innerHTML=r;
  const qcolor=q=>q===0?'var(--hc1)':q<10?'var(--hc2)':q<25?'var(--hc3)':q<50?'var(--hc4)':'var(--accent-d)';
  stack.innerHTML=read.map(b=>{ const c=b.w/110000; const mo=monOf[b.t]; return `<div class="bk" style="height:${Math.max(1,c*pxcm).toFixed(1)}px;background:${qcolor(qmap[b.t]||0)}" data-t="${esc(b.t)}" data-w="${(b.w/10000).toFixed(1)}" data-cm="${c.toFixed(1)}" data-d="${mo?mo+' 月读':''}"></div>`; }).join('');
  /* 参照文字：≤70cm 沿用原四档生活参照；书堆长高后启用更大的参照物，并按新比例重新排布位置与措辞。 */
  const CLASSIC=[[55,'≈ 半米高的一摞书'],[30,'≈ 一层书架的层高'],[25,'≈ 一只乖巧蹲坐的小猫'],[15,'≈ 一部还亮着屏的手机'],[10,'≈ 一只咖啡香四溢的马克杯']];
  const EXT=[[280,'≈ 一层楼那么高'],[170,'≈ 一个成年人的身高'],[120,'≈ 一张双人床的宽度'],[90,'≈ 一台立式空调的高度'],[70,'≈ 一台滚筒洗衣机的高度'],[55,'≈ 半米高的一摞书'],[42,'≈ 一张办公桌的高度'],[30,'≈ 一层书架的层高'],[25,'≈ 一只乖巧蹲坐的小猫'],[15,'≈ 一部还亮着屏的手机'],[10,'≈ 一只咖啡香四溢的马克杯']];
  const topAnchor=(scaleMax-cm)*pxcm;
  let A;
  if(cm<=70){
    A=[[cm,'你这一整年的日子',0,topAnchor]];
    CLASSIC.forEach(([v,lab])=>A.push([v,lab,1,(scaleMax-v)*pxcm]));
    A=A.filter(x=>Math.abs(x[0]-cm)>1||x[2]===0);
  }else{
    A=[[cm,'你这一整年的日子',0,topAnchor]];
    let lastTop=topAnchor;
    for(const [v,lab] of EXT){
      if(v>cm-3) continue;                       /* 参照物必须矮于书堆顶 */
      const top=(scaleMax-v)*pxcm;
      if(top-lastTop<28) continue;               /* 相邻标签拉开距离，避免叠字 */
      A.push([v,lab,1,top]); lastTop=top;
      if(A.length>=6) break;
    }
  }
  /* 12-10：参照物按真实 cm 定位会「上挤下挤、中间空一大段」。数字仍保留真实值，
     但把参照标签在书堆高度内均匀铺开，读起来才整齐。第一行（整年）仍贴书堆顶。 */
  const refs=A.filter(x=>x[2]===1).sort((a,b)=>a[3]-b[3]);
  if(refs.length>1){ const hi=topAnchor+22, lo=stageH-12, span=(lo-hi)/(refs.length-1);
    refs.forEach((x,i)=>{ x[3]=hi+i*span; }); }
  anno.innerHTML=A.map(([v,lab,m,top])=>`<div class="an ${m?'mut':''}" style="top:${top.toFixed(1)}px"><span class="d"></span><span class="l"></span><span><b>${Math.round(v)}cm</b> ${lab}</span></div>`).join('');
  /* 悬浮提示：书名 + 字数 + 厚度 */
  let tip=document.getElementById('ytTip');
  if(!tip){ tip=document.createElement('div'); tip.id='ytTip'; tip.className='yt-tip'; document.body.appendChild(tip); }
  const tipHtml=bk=>`《${bk.dataset.t}》· ${bk.dataset.w}万字 · 约${bk.dataset.cm}cm${bk.dataset.d?' · '+bk.dataset.d:''}`;
  /* 边界翻转：优先书脊右侧，右边不够翻到左侧；垂直方向 clamp 在视口内，避免被容器裁切 */
  const placeTip=bk=>{
    tip.textContent=tipHtml(bk); tip.classList.add('show');
    const tw=tip.offsetWidth||220, th=tip.offsetHeight||40, pad=8;
    const r2=bk.getBoundingClientRect();
    let left=r2.right+10;
    if(left+tw>window.innerWidth-pad) left=r2.left-tw-10;  /* 翻到左侧 */
    left=Math.max(pad,Math.min(left,window.innerWidth-tw-pad));
    let top=r2.top;
    top=Math.max(pad,Math.min(top,window.innerHeight-th-pad));
    tip.style.left=left+'px'; tip.style.top=top+'px';
  };
  stack.addEventListener('mouseover',e=>{ const bk=e.target.closest('.bk'); if(bk) placeTip(bk); });
  stack.addEventListener('mouseout',e=>{ if(e.target.closest('.bk')) tip.classList.remove('show'); });
  stack.addEventListener('click',e=>{ const bk=e.target.closest('.bk'); if(!bk)return; placeTip(bk); setTimeout(()=>tip.classList.remove('show'),2200); });
}
/* 数字滚动动画：从 0 过渡到目标，reduced-motion 下直接显示终值 */
function rollNum(el,target,suffix,dec){
  if(!el) return;
  dec=dec||0;
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce){ el.textContent=target.toFixed(dec)+(suffix||''); return; }
  const dur=900, t0=performance.now();
  function step(now){
    const p=Math.min(1,(now-t0)/dur), e=1-Math.pow(1-p,3);
    el.textContent=(target*e).toFixed(dec)+(suffix||'');
    if(p<1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
let yrPane='read', insRendered=false;
/* 12-14 性能：分析页 04-09 是全量总账、不随年份变。点胶囊来回切时复用已渲染 DOM，
   只有首次进入 / 主题切换 / 数据变化才全量重建（避免手绘版每次切页 900-1200ms 的推倒重来）。 */
let _mapDirty=true, _mapTheme='', _lastMapRebuilt=false, _bootReady=false;
let _ysFlipQueue=[];   /* 12-16 翻页期间延后的重活（量高/挂手绘图/字体缩放），滑完统一执行 */
let _ysFlipEndTimer=0;
let _ysPrepping=false; /* 12-15 点击翻页：内容/图表在起滑前先画好，只有高度补间留到滑完 */
function mapThemeKey(){ return document.body.classList.contains('hand')?'hand':'clean'; }
function markMapDirty(){ _mapDirty=true; }
function renderMapPage(force){
  const tk=mapThemeKey();
  if(!force && !_mapDirty && _mapTheme===tk) return false;
  renderFootprint();
  renderInsights();
  renderRingCloud(curYear);
  _mapTheme=tk; _mapDirty=false;
  return true;
}
/* 分析页两栏：12-13 对调——四季书单从洞察移到足迹，阅读速度从足迹移到洞察。
   年份下拉在页顶共用：切年份时 renderFootprint/renderInsights 都重算，谁可见谁更新。 */
const FOOT_BLOCKS=['yrPaneRead','glanceBar','yearBlock','ins-chap-season'], INS_BLOCKS=['ins-chap-main','yrPaneInsight','speedCardSlot'];
function switchYrPane(p){
  /* 12-14 足迹+洞察合并为一页：分段控件已删除，此函数退化为「确保两栏都常显 + 内容渲染」。
     保留签名与 renderInsights 调用，兼容 tab 切换/初始化等既有调用点。 */
  if(!document.getElementById('yrPaneInsight')) return;
  yrPane=p||'read';
  [...FOOT_BLOCKS,...INS_BLOCKS].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    el.classList.remove('stg-item'); el.style.removeProperty('--d');
    el.style.display=(id==='ins-chap-season'?'flex':'block');
  });
  const mnav=document.getElementById('mapChapNav'); if(mnav) mnav.style.display='';
  if(!insRendered){ renderInsights(); insRendered=true; }
  syncAccTop();
  buildMapNav();
}
/* 12-14 分析页快速跳转：生成章节目录条（12 章，点章跳转 + 滚动高亮 + 进度线）。
   目录条 HTML/CSS 早就有（.map-chapnav）但被重构架空，这里接回来。 */
let _mnavChaps=[], _mnavKey='';
function buildMapNav(){
  const sec=document.getElementById('sec-map'), box=document.getElementById('mcnIn');
  if(!sec||!box) return;
  /* 章节点都常显（双屏显隐只在各章内部），不再逐节点 getComputedStyle 查 display——
     手绘版刚切完页签时没有有效布局，第一次 getComputedStyle 会强制整页重排（实测 0.5s）。 */
  const chaps=[...sec.querySelectorAll('.rpt-chap')].map(e=>({no:(e.querySelector('.no')||{}).textContent||'',tt:(e.querySelector('.tt')||{}).textContent||'',el:e}));
  if(!chaps.length) return;
  _mnavChaps=chaps;
  /* 12-16 性能：目录条 DOM 没变就不再重写 innerHTML（此前每次切进分析页都要重建+强制布局） */
  const key=chaps.map(c=>c.no+'|'+c.tt).join('~');
  if(key===_mnavKey && box.children.length===chaps.length) return;
  _mnavKey=key;
  box.innerHTML=chaps.map((c,i)=>`<button class="mcn-chip${i===0?' on':''}" data-i="${i}" data-no="${c.no}" onclick="jumpMapChap(${i})">${c.tt}</button>`).join('');
}
function jumpMapChap(i){
  const c=_mnavChaps[i]; if(!c) return;
  const nav=document.getElementById('mapChapNav');
  const fixed=nav&&nav.classList.contains('seg-fixed');
  const off=(fixed?(nav.getBoundingClientRect().height||40)+16:8);
  const top=c.el.getBoundingClientRect().top+window.scrollY-off;
  window.scrollTo({top:Math.max(0,top),behavior:'smooth'});
  document.querySelectorAll('#mcnIn .mcn-chip').forEach((b,j)=>b.classList.toggle('on',j===i));
}

/* ===== 年份工具：只服务回顾页年份下拉与抽屉历年（足迹页不再分年） ===== */
function mapDataYears(){
  const s=new Set(MONTHLY.map(x=>x.y||2026));
  Object.values(BOOK_FINISH||{}).forEach(ts=>s.add(new Date(ts*1000).getFullYear()));
  return [...s].filter(y=>y<=new Date().getFullYear()+1).sort((a,b)=>b-a);
}
function yearBookCount(y){
  const ft=BOOK_FINISH||{};
  return Object.values(ft).filter(ts=>new Date(ts*1000).getFullYear()===y).length;
}
document.addEventListener('click',function(e){
  const menu=document.getElementById('mmenu'), mini=document.getElementById('mmini');
  if(menu&&mini&&!menu.contains(e.target)&&!mini.contains(e.target)){
    menu.classList.remove('on'); mini.classList.remove('open');
  }
    /* 合上书的三个问题：点主线展开/收起你划下的原话 */
  const qt=e.target.closest('.qt-line');
  if(qt&&qt.contains(e.target)){
    const body=qt.querySelector('.qt-body');
    const open=qt.classList.toggle('open');
    const tg=qt.querySelector('.qt-toggle');
    if(tg) tg.textContent=open?'▴':'▾';
    if(body) body.setAttribute('aria-hidden',open?'false':'true');
  }
  /* 读完之后，合上书之前：点条目展开/收起原文与解读 */
  const im=e.target.closest('.im-line');
  if(im&&im.contains(e.target)){
    const open=im.classList.toggle('open');
    const tg=im.querySelector('.im-toggle');
    if(tg) tg.textContent=open?'▴':'▾';
  }
});
/* ===== 足迹章节吸顶导航：只有总账两章 ===== */
function insPt(i,v,cy,mx){ const a=-Math.PI/2+i*Math.PI/3; return [92+62*v/mx*Math.cos(a),cy+62*v/mx*Math.sin(a)]; }
/* ===== 手绘卡的“动”：官方 gallery 是两层 =====
   ① 循环微动：draw 里的 MOVE('fall'|'steam'|'drift'|'buzz'|…) 把某个部件包成
      <g class="mv xxx">，动作全在 CSS keyframes 里（theme.css 已照官方搬齐）。
   ② 指针拾取：碰到哪个部件，它抬起来、其余淡下去、红笔圈一下——官方 run.js 的行为。
   这里只补 ② 和“划出屏幕就暂停”，①纯 CSS 不需要 JS。 */
function handMotion(host){
  const svg=host&&host.querySelector('svg.mc-svg'); if(!svg) return;
  if(host._hsvg!==svg){                       /* 重画过就换绑，旧观察器收掉 */
    if(host._hio){ host._hio.disconnect(); host._hio=null; }
    host._hsvg=svg;
    if('IntersectionObserver' in window){
      const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('mc-off',!e.isIntersecting)),{rootMargin:'140px 0px'});
      svg.classList.add('mc-off'); io.observe(svg); host._hio=io;
    }
  }
  if(svg._picked) return; svg._picked=1;
  /* 红笔圈：绕部件的包围盒画一圈略抖的圈，和官方 ringOf 一个意思 */
  const ring=p=>{ if(p.dataset.ringed) return; p.dataset.ringed=1;
    let b; try{ b=p.getBBox(); }catch(e){ return; }
    if(!b.width&&!b.height) return;
    const cx=b.x+b.width/2, cy=b.y+b.height/2, rx=b.width/2+9, ry=b.height/2+8, a0=Math.abs(cx*7+cy*13)%6;
    const d=Array.from({length:41},(_,i)=>{ const t=a0+i/36*2*Math.PI, w=1+.035*Math.sin(i*2.7);
      return (i?'L':'M')+(cx+rx*w*Math.cos(t)).toFixed(1)+' '+(cy+ry*w*Math.sin(t)).toFixed(1); }).join('');
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('class','halo'); g.setAttribute('pointer-events','none');
    g.innerHTML='<path d="'+d+'Z" fill="none" stroke="#b23a38" stroke-width="1.5" stroke-linecap="round"/>';
    p.appendChild(g); };
  const rest=()=>{ svg.classList.remove('mc-live'); svg.querySelectorAll('.p.on').forEach(e=>e.classList.remove('on')); };
  const wake=p=>{ svg.classList.add('mc-live'); svg.querySelectorAll('.p.on').forEach(e=>e.classList.remove('on'));
                  p.classList.add('on'); if(p.classList.contains('rg')) ring(p); };
  svg.addEventListener('pointerover',e=>{ if(e.pointerType&&e.pointerType!=='mouse') return;
    const p=e.target.closest&&e.target.closest('.p'); if(p&&svg.contains(p)) wake(p); });
  svg.addEventListener('pointerleave',e=>{ if(e.pointerType&&e.pointerType!=='mouse') return; rest(); });
  svg.addEventListener('pointerdown',e=>{ const p=e.target.closest&&e.target.closest('.p');
    if(p&&svg.contains(p)){ wake(p); setTimeout(()=>{ if(!p.matches(':hover')) rest(); },900); } });
}
/* ===== 手绘风下把站点图表换成 Minicharts 画法（只在 body.hand 时挂载） ===== */
let _ysHandPending=false;
function mountHandCharts(){
  if(!document.body.classList.contains('hand')||!window.MC) return;
  if(document.body.classList.contains('ys-flipping')){
    if(!_ysHandPending){ _ysHandPending=true; _ysFlipQueue.push(()=>{ _ysHandPending=false; mountHandCharts(); }); }
    return;  /* 翻页滑入中先别挂重图，滑完再挂（同一轮只排一次） */
  }
  const put=(id,host)=>{
    if(!host||host.dataset.mcId===id) return;
    host.dataset.mcId=id; host.innerHTML='';
    const svg=MC.render(id,host,{});
    if(!svg){ host.dataset.mcId=''; return; }
    host.classList.add('mc-slot');
    let note=host.nextElementSibling;
    if(!note||!note.classList.contains('mc-note')){ note=document.createElement('div'); note.className='mc-note mc-hnote'; host.parentNode.insertBefore(note,host.nextSibling); }
    const c=(MC.cards()||[]).find(x=>x.id===id); note.textContent=(c&&c.note)||'';
    /* 12-19 眼睛与耳朵：小时已标在图上百分比旁，说明讲判断、不复述数字 */
    if(id==='doughnut_eye'&&window.__MC_EAR__){
      note.textContent='文字是你的主场，耳朵只占一小角——听书对你更像陪伴，真正沉进去的阅读，还是得用眼睛。';
    }
    /* 四胃口定位图用官方 bubble 卡片；说明改成中文站点口径（原生 #appBubbleNote 在常规版显示，这里给手绘版用）。 */
    if(id==='bubble'&&window.__APP_BUBBLE_FOUR__) note.textContent='';
    /* 12-14 堆叠巧克力：全部屏一年一摞，年份屏一月一摞，说明跟着口径走 */
    if(id==='st_month'&&window.__MC_MONTH__) note.textContent=window.__MC_MONTH__.isAll
      ? '一摞就是一年。厚的地方，是那阵子读得最投入；薄下来的年份也没断过——你读书不靠爆发，靠一直都在。'
      : '一摞就是一个月。忙的月份读得少些，闲下来就补上——你读书不靠爆发，靠一直都在。点一摞看它读了多少小时。';
    /* 评分讲打分习惯，不复述各档本数；火候保留真实中位数 */
    if(id==='st_score'&&window.__MC_INS__&&window.__MC_INS__.ranks){
      const rk=window.__MC_INS__.ranks.filter(x=>x[1]>0), tot=rk.reduce((s,x)=>s+x[1],0), top=rk.find(x=>x[0]==='夯');
      if(tot) note.textContent=`${tot} 本里，被你叫「夯」的只有 ${top?top[1]:0} 本。这个字你轻易不给——给了，就是真认下了。`;
    }
    if(id==='st_speed'&&window.__MC_INS__&&window.__MC_INS__.median)
      note.textContent+=' 旋钮稳稳停在 '+window.__MC_INS__.median+' 字/分——不追最快，也不拖沓。';
    if(!host._pBound){ host._pBound=1; host.addEventListener('click',e=>{ const p=e.target.closest('.p'); if(!p||id==='st_cloud') return; note.textContent=p.dataset.n; }); }
    handMotion(host);
  };
  /* 目前只上「官方画法派生」的两张：火候盘（gauge）、评分华夫格（waffle）。
     其余四张是我自造画法的粗糙版，已撤下，回落原图，等按官方画法重做后再挂。 */
  /* 有原图可换的地方，插一个手绘宿主、把原图收起来（切回常规自动恢复） */
  const putFig=(id,orig,box,before)=>{
    if(!orig) return;
    let h=orig._handHost;
    if(!h){ h=document.createElement('div'); h.className='mc-fig';
      if(before&&before.parentNode===orig.parentNode) orig.parentNode.insertBefore(h,before); /* 12-19 气泡图：插到注释前，别让注释跑到图上面 */
      else (box||orig.parentNode).appendChild(h); orig._handHost=h; }
    orig.setAttribute('data-hand-hide','1'); put(id,h);
  };
  if(window.__MC_INS__){
    put('st_speed',document.getElementById('speedHost'));
    put('st_clock',document.getElementById('clockHost'));
    put('st_score',document.getElementById('scoreHost'));
    put('st_author',document.getElementById('starHost'));
    /* 12-08 第二批：官方画法的甜甜圈、四条光谱、每月本数两张、十字坐标 */
    put('doughnut_eye',document.getElementById('earHandHost'));
    put('spectrum_four',document.getElementById('pfHandHost'));
    /* 12-12：应要求移除「读完本数的月份节奏」整卡（棒棒糖 + 曼哈顿天际线） */
    /* 性格坐标：只留总图（用户 12-09：按胃口拆的小坐标两边都去掉） */
    put('qc_cross',document.getElementById('qcPlot'));
    /* 词云：把手写便签铺进原词云容器，点词仍开原抽屉 */
    const cb=document.querySelector('#yrPaneInsight .ins-cloud2');
    if(cb){ put('st_cloud',cb);
      /* 12-19：词云补图下说明（点词开对应书的抽屉） */
      const cn=cb.nextElementSibling;
      if(cn&&cn.classList.contains('mc-note')&&!cn.textContent) cn.textContent='你划下的这些词，是读书时真正停下来的地方——它们大多关于人和命运。你读的不是热闹，是别人的一生。点一个词，回到那一页。';
      if(!cb._wcBound){ cb._wcBound=1;
        cb.addEventListener('click',e=>{ const p=e.target.closest('.p'); if(!p) return;
          const w=p.dataset.w; if(w&&typeof openWordDrawer==='function') openWordDrawer(w); }); } }
    /* 12-13 R42：按用户要求移除划线曼哈顿楼图（原 st_markmonths），词云卡改放「合上书的三个问题」。 */
  /* 12-12：应要求移除「三种读法」整块（常规版+手绘版都不再显示） */
    const ht=document.getElementById('hoursTitle'); if(ht) ht.textContent='一个月一摞书';
    putFig('st_month',document.getElementById('hoursChart'));
    /* 12-16：手绘版的四胃口定位图恢复成 Minicharts 吹泡泡手绘画法（数据仍走 window.__APP_BUBBLE_FOUR__ 的中文口径） */
    const abOrig=document.getElementById('appBubble');
    if(abOrig && window.__APP_BUBBLE_FOUR__){
      const abn0=document.getElementById('appBubbleNote');
      putFig('bubble', abOrig, null, abn0);   /* 12-19：气泡图插在注释前，注释统一在图下方 */
      const abn=document.getElementById('appBubbleNote');
      if(abn && !abn.dataset.abInit){ abn.dataset.abInit='1'; abn.textContent=''; }
      const ah=abOrig._handHost;
      if(ah && !ah._abBound){ ah._abBound=1;
        ah.addEventListener('click', e=>{ const p=e.target.closest('.p'); if(p && abn && p.dataset.n) abn.textContent=p.dataset.n; });
        ah.addEventListener('pointerover', e=>{ const p=e.target.closest('.p'); if(p && abn && p.dataset.n) abn.textContent=p.dataset.n; });
        ah.addEventListener('pointerleave', ()=>{ if(abn) abn.textContent=''; }); }
    }
    const mc=document.getElementById('monthCals');
    const heatCard=mc?mc.closest('.heat-wrap'):null;
    if(mc&&heatCard){ heatCard.setAttribute('data-hand-hide','1'); }
    const ct=document.getElementById('calTitle'); if(ct) ct.textContent=(window.__MC_HEAT__&&window.__MC_HEAT__.isAll)?'一年一行，一月的阅读痕迹':'一年的阅读，挂成一页月历';
    putFig('st_heat',document.getElementById('monthCals'),mc&&mc.closest('.sb-card'));
    /* 12-09：「一整年垒成一座山」整张卡已从 index.html 删除，不再挂载。 */
    /* 读过的世界：点阵换成手绘地图（数据由 renderMap 塞进 __MC_MAP__） */
    const mp=document.getElementById('map');
    if(mp&&window.__MC_MAP__){
      const pc=mp.closest('.map-card');
      if(pc){
        mp.style.display='';                       /* 清掉常规主题挂的 inline none，交给 data-hand-hide 管 */
        const lg=document.getElementById('mapLegend'); if(lg) lg.style.display='';
        mp.setAttribute('data-hand-hide','1');
        const lg2=document.getElementById('mapLegend'); if(lg2) lg2.setAttribute('data-hand-hide','1');
        let h=pc.querySelector('.mc-map');
        if(!h){ h=document.createElement('div'); h.className='mc-map'; pc.insertBefore(h,mp); }
        if(!h.querySelector('svg.mc-svg')){ h.dataset.mcId='st_map'; if(MC.render('st_map',h,{vb:[520,355]})){ h.classList.add('mc-slot'); const _sv=h.querySelector('svg.mc-svg'); if(_sv)_sv.setAttribute('viewBox','0 36 520 310'); } }
        /* 点圈开原来的国家抽屉（手绘版不接管数据，只负责把点击转过去） */
        if(!h._nbBound){ h._nbBound=1; h.addEventListener('click',e=>{
          const p=e.target.closest('.p'); if(!p) return;
          const raw=(p.dataset.n||'').trim(), m=/^(.+?) · (\d+) 本$/.exec(raw);
          const name=m?m[1]:raw;
          if(name&&typeof showNation==='function') showNation(name); }); }
        h.style.display=mapScope==='cn'?'none':'';
      }
    }
    /* 国内视角：另一张手绘地图（数据由 renderCNDotMap 塞进 __MC_MAPCN__） */
    const mpcn=document.getElementById('mapCN');
    if(mpcn&&window.__MC_MAPCN__){
      const pc=mpcn.closest('.map-card');
      if(pc){
        mpcn.style.display='';                     /* 清掉常规主题挂的 inline none */
        mpcn.setAttribute('data-hand-hide','1');
        let h=pc.querySelector('.mc-map-cn');
        if(!h){ h=document.createElement('div'); h.className='mc-map-cn'; pc.insertBefore(h,mpcn.nextSibling); }
        /* 南北筛选会改各省本数：数据一变就重画这张（别用 dataset.mcId 挡住） */
        const sig=window.__MC_MAPCN__.provs.map(x=>x.p+x.n).join(',');
        if(h._sig!==sig){ h._sig=sig; h.dataset.mcId=''; h.innerHTML=''; }
        if(!h.querySelector('svg.mc-svg')){ h.dataset.mcId='st_mapcn'; if(MC.render('st_mapcn',h,{vb:[520,355]})){ h.classList.add('mc-slot'); const _sv=h.querySelector('svg.mc-svg'); if(_sv)_sv.setAttribute('viewBox','0 36 520 310'); } }
        if(!h._pvBound){ h._pvBound=1; h.addEventListener('click',e=>{
          const p=e.target.closest('.p'); if(!p) return;
          const raw=(p.dataset.n||'').trim(), m=/^(.+?) · (\d+) 本$/.exec(raw);
          const name=m?m[1]:raw;
          if(name&&typeof showProvince==='function') showProvince(name); }); }
        h.style.display=mapScope==='cn'?'':'none';
      }
    }
    /* 年度同心圆：手绘主题不再另画一张卡——直接用常规那张，只换字体与颜色（见 renderRingCloud） */
    /* 洞察页顶上那摞书：换成手绘的摞书 + 同一把尺子量的实物 */
    const yc=document.getElementById('ytCover');
    if(yc){
      const stg=yc.querySelector('.yt-stage');
      if(stg){
        stg.querySelectorAll('.yt-ruler,.yt-stack,.yt-anno').forEach(e=>e.setAttribute('data-hand-hide','1'));
        let h=stg.querySelector('.mc-tower');
        if(!h){ h=document.createElement('div'); h.className='mc-tower'; stg.appendChild(h); }
        if(!h.querySelector('svg.mc-svg')){ h.dataset.mcId='st_tower'; if(MC.render('st_tower',h,{})) h.classList.add('mc-slot'); }
      }
    }
    /* 热力图翻页：点某张月历翻到那个月，再点一下回到整年。
       单年挂历的 data-zoom 是单数字月号 1–12，0=整年；全部模式12格无 data-zoom，不翻页。 */
    const hh=mc&&mc._handHost;
    if(hh&&!hh._zoomBound){ hh._zoomBound=1;
      /* 若此时 st_heat 还没 put 上来，hh 里没有 .p，但事件挂在 host 上仍有效（后续重画子节点也冒泡到这里）。 */
      hh.addEventListener('click',e=>{ const p=e.target.closest('.p'); if(!p) return;
        const z=p.dataset.zoom; if(z===undefined) return;
        window.__MC_HEAT__=window.__MC_HEAT__||{days:{},yr:new Date().getFullYear()};
        window.__MC_HEAT__.zoom=+z; hh.dataset.mcId=''; put('st_heat',hh); }); }
    /* 评分卡的格子仍能点开原抽屉：note 里带着档位名 */
    const sh=document.getElementById('scoreHost');
    if(sh&&!sh._scBound){ sh._scBound=1;
      sh.addEventListener('click',e=>{ const p=e.target.closest('.p'); if(!p) return;
        const m=/「(.+?)」/.exec(p.dataset.n||''); if(m&&typeof openScoreDrawer==='function') openScoreDrawer(m[1]); }); }
    /* 速度火候环：点四段环弹出该速度区间的书单（和披萨/评分卡一样，点一下文案+抽屉） */
    const spdHost=document.getElementById('speedHost');
    if(spdHost&&!spdHost._spdBound){ spdHost._spdBound=1;
      spdHost.addEventListener('click',e=>{ const p=e.target.closest('.p'); if(!p) return;
        const tier=p.dataset.speedTier; if(tier&&typeof openSpeedDrawer==='function') openSpeedDrawer(tier); }); }
  }
  /* 12-15 书架完成度：手绘模式下「书架格」视图换成手绘书架卡（shelfcase） */
  const shvWrap=document.getElementById('rcGridWrap');
  if(shvWrap && !shvWrap.hidden) renderShelfInto(shvWrap);
}

/* 12-11：常规主题也换成「圆润线条+手绘点阵+底色深浅」地图卡（与手绘版同一套几何，
   字体/配色由 CSS 按 body 类自动切回常规）。隐藏原始黑白点阵，插入 st_map_clean/st_mapcn_clean。 */
function mountCleanMaps(){
  if(document.body.classList.contains('hand')) return;
  /* 常规主题恢复线绘：仅真正进入地图页（sec-map.on）时才按需下 handkit，
     首屏 renderMap 预热不加载，保住 12-21 性能（首屏 1.4MB）。点阵先兜底，引擎就绪后回调重入盖上去。 */
  if(!window.MC){
    const sec=document.getElementById('sec-map');
    if(!sec||!sec.classList.contains('on')) return;   /* 不在地图页：不加载，等 switchTab('map') 重绘时再进 */
    loadHandkit(()=>mountCleanMaps()); return;
  }
  /* data-n 可能是「国家 · N 本」，也可能（地图卡的情况）直接就是国家/省份名 —— 两种都认 */
  const bind=(h,fn)=>{ if(h&&!h._nbBound){ h._nbBound=1; h.addEventListener('click',e=>{
    const p=e.target.closest('.p'); if(!p) return;
    const raw=(p.dataset.n||'').trim();
    const m=/^(.+?) · (\d+) 本$/.exec(raw);
    const name=m?m[1]:raw;
    if(name&&typeof fn==='function') fn(name); }); } };
  const mp=document.getElementById('map');
  if(mp&&window.__MC_MAP__){
    const pc=mp.closest('.map-card');
    if(pc){
      mp.style.display='none';                       /* 常规没有 data-hand-hide 规则，直接隐藏原图 */
      const lg=document.getElementById('mapLegend'); if(lg) lg.style.display='none';
      let h=pc.querySelector('.mc-map-clean');
      if(!h){ h=document.createElement('div'); h.className='mc-map-clean'; pc.insertBefore(h,mp); }
      if(h.dataset.mcId!=='st_map_clean'||!h.querySelector('svg.mc-svg')){
        h.dataset.mcId='st_map_clean'; h.innerHTML='';
        if(MC.render('st_map_clean',h,{vb:[520,330]})){ h.classList.add('mc-slot'); const _sv=h.querySelector('svg.mc-svg'); if(_sv)_sv.setAttribute('viewBox','0 36 520 310'); } else h.dataset.mcId='';
      }
      bind(h,typeof showNation==='function'?showNation:null);
      h.style.display=mapScope==='cn'?'none':'';
    }
  }
  const mpcn=document.getElementById('mapCN');
  if(mpcn&&window.__MC_MAPCN__){
    const pc=mpcn.closest('.map-card');
    if(pc){
      mpcn.style.display='none';
      let h=pc.querySelector('.mc-map-cn-clean');
      if(!h){ h=document.createElement('div'); h.className='mc-map-cn-clean'; pc.insertBefore(h,mpcn.nextSibling); }
      const sig=(window.__MC_MAPCN__.provs||[]).map(x=>x.p+x.n).join(',');
      if(h._sig!==sig){ h._sig=sig; h.dataset.mcId=''; h.innerHTML=''; }
      if(h.dataset.mcId!=='st_mapcn_clean'||!h.querySelector('svg.mc-svg')){
        h.dataset.mcId='st_mapcn_clean';
        if(MC.render('st_mapcn_clean',h,{})){ h.classList.add('mc-slot'); const _sv=h.querySelector('svg.mc-svg'); if(_sv)_sv.setAttribute('viewBox','0 36 520 310'); } else h.dataset.mcId='';
      }
      bind(h,typeof showProvince==='function'?showProvince:null);
      h.style.display=mapScope==='cn'?'':'none';
    }
  }
}

/* ===== 常规主题：划线「按月」的山脊剖面（原生 SVG，不依赖 handkit） =====
   数据还是 window.__MC_MARKM__：q=当月条数、bks=当月读完本数，纵轴取「每本几条」。
   月份个数跟数据走（目前 6–11 共 6 个点），不是写死 12 格。 */
function mountCleanMarkMonths(){
  /* 12-13 R42：按用户要求移除常规版划线波浪图（山脊剖面），词云卡改放「合上书的三个问题」。 */
  return;
  if(document.body.classList.contains('hand')) return;
  const bento=document.getElementById('markBento'); if(!bento) return;
  const M=(window.__MC_MARKM__||[]).slice().sort((a,b)=>a.m-b.m);
  if(M.length<2) return;
  let host=bento.querySelector('.mc-mark-clean');
  if(!host){ host=document.createElement('div'); host.className='ins-card span2 mc-mark-clean'; bento.appendChild(host); }
  const sig=M.map(d=>d.m+':'+d.q+':'+d.bks).join(',');
  if(host._sig===sig&&host.querySelector('svg')) return;
  host._sig=sig;
  const rate=M.map(d=>d.bks>0?Math.round(d.q/d.bks*10)/10:0);
  const tot=M.reduce((s,d)=>s+d.q,0);
  const W=520,H=250,L=54,R=20,T=26,B=48, X0=L, X1=W-R, YB=H-B;
  const ymax=Math.max.apply(null,rate.concat([1]))*1.2;
  const step=(X1-X0)/(M.length-1);
  const P=M.map((d,i)=>[X0+step*i, YB-rate[i]/ymax*(YB-T)]);
  const f=v=>v.toFixed(1);
  const smooth=(pts,close)=>{
    let d='M'+f(pts[0][0])+' '+f(pts[0][1]);
    for(let i=0;i<pts.length-1;i++){
      const p0=pts[i-1]||pts[i], p1=pts[i], p2=pts[i+1], p3=pts[i+2]||p2;
      const c1=[p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6];
      const c2=[p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6];
      d+='C'+f(c1[0])+' '+f(c1[1])+' '+f(c2[0])+' '+f(c2[1])+' '+f(p2[0])+' '+f(p2[1]);
    }
    if(close) d+='L'+f(pts[pts.length-1][0])+' '+YB+'L'+f(pts[0][0])+' '+YB+'Z';
    return d;
  };
  const line=smooth(P,false), area=smooth(P,true);
  const gid='mmG'+Math.abs(M.reduce((a,d)=>a*31+d.q,7));
  const grid=[1/3,2/3].map(k=>{ const y=YB-(YB-T)*k;
    return `<line x1="${X0}" y1="${f(y)}" x2="${X1}" y2="${f(y)}" stroke="var(--line)" stroke-width=".8" stroke-dasharray="3 4" opacity=".85"/>`; }).join('');
  const nodes=P.map((p,i)=>{
    const on=rate[i]>0;
    return `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${on?4.6:2.6}" fill="var(--paper)" stroke="${on?'var(--accent-d)':'var(--line)'}" stroke-width="1.6"/>`+
      (on?`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="1.7" fill="var(--accent-d)"/>`:'')+
      (on?`<text x="${f(p[0])}" y="${f(p[1]-10)}" text-anchor="middle" font-size="10.5" fill="var(--faint)">每本 ${rate[i]}</text>`:'');
  }).join('');
  const ticks=M.map((d,i)=>`<text x="${f(X0+step*i)}" y="${YB+20}" text-anchor="middle" font-size="11.5" fill="var(--ink2)">${d.m} 月</text>`+
    `<text x="${f(X0+step*i)}" y="${YB+35}" text-anchor="middle" font-size="9.5" fill="var(--faint)">${d.q} 条</text>`).join('');
  const hi=rate.indexOf(Math.max.apply(null,rate));
  const loIdx=rate.indexOf(Math.min.apply(null,rate.filter(v=>v>0)));
  const svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="一年里每月平均每本书划下多少条线">`+
    `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">`+
      `<stop offset="0" stop-color="var(--accent)" stop-opacity=".34"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".03"/></linearGradient></defs>`+
    grid+
    `<line x1="${X0}" y1="${YB}" x2="${X1}" y2="${YB}" stroke="var(--line)" stroke-width="1.1"/>`+
    `<path d="${area}" fill="url(#${gid})"/>`+
    `<path d="${line}" fill="none" stroke="var(--accent-d)" stroke-width="2.1" stroke-linecap="round"/>`+
    nodes+ticks+
    `<text x="14" y="${f((YB+T)/2)}" font-size="10.5" fill="var(--faint)" transform="rotate(-90 14 ${f((YB+T)/2)})" text-anchor="middle">每本几条</text>`+
    `</svg>`;
  const concl=`<div class="mm-concl">`+
    `<div>最舍得划的是 <em>${M[hi].m} 月</em>：每本 ${rate[hi]} 条（${M[hi].q} 条 / 读完 ${M[hi].bks} 本）。</div>`+
    `<div>最克制的是 <em>${M[loIdx].m} 月</em>：每本 ${rate[loIdx]} 条；${M.length} 个月里一共划下 ${tot} 条。</div>`+
    `</div>`;
  host.innerHTML=`<div class="ins-t">一年里，你划下的记号 <span style="font-size:10px;color:var(--faint);font-weight:400">· 每读完一本，平均划下几条</span></div>`+svg+concl;
}

/* 手绘方格纸要用的同一份坐标数据：按当前年份现算，常规点图与手绘图同口径 */
function qcData(){
  const y=(curYear==='all'||curYear==null)?null:Number(curYear);
  const inY=b=>{ if(y==null) return true; const ts=BOOK_FINISH[b.t]; return !!ts&&new Date(ts*1000).getFullYear()===y; };
  const books=ALL.filter(b=>isRead(b)&&!b.audio&&b.w>0&&b.rt>0&&inY(b))
    .map(b=>({t:b.t,w:b.w,s:Math.round(b.w/b.rt*60),g:b.g||'其他'}));
  const o={all:{books:books,
    minW:books.length?Math.min.apply(null,books.map(p=>p.w)):1,
    maxW:books.length?Math.max.apply(null,books.map(p=>p.w)):10,
    minS:books.length?Math.min.apply(null,books.map(p=>p.s)):0,
    maxS:books.length?Math.max.apply(null,books.map(p=>p.s)):100},byG:{}};
  ['主食','菜肴','甜点','酒饮'].forEach(g=>{
    const l=books.filter(p=>p.g===g); if(!l.length) return;
    o.byG[g]={books:l,
      minW:Math.min.apply(null,l.map(p=>p.w)),maxW:Math.max.apply(null,l.map(p=>p.w)),
      minS:Math.min.apply(null,l.map(p=>p.s)),maxS:Math.max.apply(null,l.map(p=>p.s))};
  });
  return o;
}
/* 12-14 性能：02 章单年坐标卡独立重绘。切年份时只跑这里，不再整页重建 04-09。 */
function renderTasteSlot(){
  /* ===== 书的性格坐标：只取已读完的实体书（听书时长不能当阅读速度） =====
     x=字数（对数刻度），y=阅读速度 w/rt*60（字/分）。刻度范围按真实数据分布。
     12-14 按年轮换：全部年份=四胃口气泡总账；具体年份=该年读完的每本书（按 BOOK_FINISH 归年）。
     没有完成日期的书不归任何一年，只在「全部」口径下不参与本图（本图单年视图用）。 */
  const _qcYear=(curYear==='all'||curYear==null)?null:Number(curYear);
  const _qcInYear=b=>{ if(_qcYear==null) return true; const ts=BOOK_FINISH[b.t]; return !!ts && new Date(ts*1000).getFullYear()===_qcYear; };
  const qcBooks=ALL.filter(b=>isRead(b)&&!b.audio&&b.w>0&&b.rt>0&&_qcInYear(b))
    .map(b=>({t:b.t,w:b.w,s:Math.round(b.w/b.rt*60),g:b.g||'其他'}));
  /* 坐标范围随真实数据动态伸缩：书越多、出现更厚或更快的书，点仍铺满图内不溢出；空年份给安全默认值 */
  const _ws=qcBooks.map(p=>p.w), _ss=qcBooks.map(p=>p.s);
  const QC_MINW=_ws.length?Math.min.apply(null,_ws):1, QC_MAXW=_ws.length?Math.max.apply(null,_ws):10;
  const QC_MINS=_ss.length?Math.min.apply(null,_ss):0, QC_MAXS=_ss.length?Math.max.apply(null,_ss):100;
  const QC_WSPAN=Math.max(0.001,Math.log(QC_MAXW)-Math.log(QC_MINW));
  const QC_SSPAN=Math.max(1,QC_MAXS-QC_MINS);
  /* 手绘主题下四种胃口换成能分得开的红/橙/褐/蓝（--qcg1..4），图例与手绘散点、HTML 点共用一套 */
  const QC_GCOLOR=document.body.classList.contains('hand')
    ? {'主食':'var(--qcg3)','菜肴':'var(--qcg2)','甜点':'var(--qcg1)','酒饮':'var(--qcg4)'}
    : {'主食':'var(--hc4)','菜肴':'var(--hc3)','甜点':'var(--hc2)','酒饮':'var(--hc1)'};
  /* 通用：给定书集与范围，生成坐标轴 + 点（总图用全局范围，小图用本类范围） */
  const qcAxes=`<div class="qc-ln v"></div><div class="qc-ln h"></div>`+
    `<div class="qc-arr up" style="left:50%;top:0;transform:translateX(-50%)"></div>`+
    `<div class="qc-arr rt" style="right:0;top:50%;transform:translateY(-50%)"></div>`+
    `<div class="qc-axlbl" style="left:calc(50% + 12px);top:2px">快</div>`+
    `<div class="qc-axlbl" style="left:calc(50% + 12px);bottom:3px">慢</div>`+
    `<div class="qc-axlbl" style="right:13px;top:calc(50% - 19px)">厚</div>`+
    `<div class="qc-axlbl" style="left:9px;top:calc(50% - 19px)">薄</div>`+
    `<span class="qc-q q1">一口吞</span><span class="qc-q q2">大口吃</span>`+
    `<span class="qc-q q3">细细嚼</span><span class="qc-q q4">慢慢啃</span>`;
  const _qcPlot=(list,loW,hiW,loS,hiS)=>{
    const wSpan=Math.max(0.001,Math.log(hiW)-Math.log(loW)), sSpan=Math.max(1,hiS-loS);
    return list.map(p=>{
      const x=Math.max(6,Math.min(94,(Math.log(p.w)-Math.log(loW))/wSpan*88+6));
      const y=Math.max(2,Math.min(96,(p.s-loS)/sSpan*88+6));
      const color=QC_GCOLOR[p.g]||'var(--accent)';
      return `<div class="qc-dot" style="left:${x.toFixed(1)}%;bottom:${y.toFixed(1)}%;background:${color}" data-t="${esc(p.t)}" data-s="${p.s}" data-w="${p.w}" data-g="${esc(p.g)}"></div>`;
    }).join('');
  };
  const qcDots=qcAxes+_qcPlot(qcBooks,QC_MINW,QC_MAXW,QC_MINS,QC_MAXS);
  /* 按胃口拆：每张按本类真实范围落点，看得清同类书之间的差别 */
  const _gwan=v=>(Math.round(v/1000)/10).toFixed(1).replace(/\.0$/,'');
  const qcGcards=['主食','菜肴','甜点','酒饮'].map(g=>{
    const list=qcBooks.filter(p=>p.g===g); if(!list.length) return '';
    const loW=Math.min.apply(null,list.map(p=>p.w)), hiW=Math.max.apply(null,list.map(p=>p.w));
    const loS=Math.min.apply(null,list.map(p=>p.s)), hiS=Math.max.apply(null,list.map(p=>p.s));
    return `<div class="qc-gcard" data-g="${g}">`+
      `<div class="qc-gt"><i style="background:${QC_GCOLOR[g]}"></i>${g} · ${list.length} 本</div>`+
      `<div class="qc-plot qc-mini">${qcAxes}${_qcPlot(list,loW,hiW,loS,hiS)}</div>`+
      `<div class="qc-grng">${_gwan(loW)}–${_gwan(hiW)} 万字 · ${loS}–${hiS} 字/分</div></div>`;
  }).join('');
  /* 四象限分组（x<50薄 / x>=50厚；y>50快 / y<=50慢），供四段动态分析用 */
  const qcGroups={fastThin:[],fastThick:[],slowThin:[],slowThick:[]};
  qcBooks.forEach(p=>{
    const x=(Math.log(p.w)-Math.log(QC_MINW))/QC_WSPAN*88+6;
    const y=(p.s-QC_MINS)/QC_SSPAN*88+6;
    qcGroups[(y>50?'fast':'slow')+(x<50?'Thin':'Thick')].push(p);
  });
  Object.values(qcGroups).forEach(g=>g.sort((a,b)=>b.s-a.s));  /* 各组按速度降序，取"最快/最慢"才准确 */
  const _wan=w=>(Math.round(w/1000)/10).toFixed(1).replace(/\.0$/,'');
  const _bn=p=>`《${p.t}》${_wan(p.w)}万字`;
  const ft=qcGroups.fastThin, fk=qcGroups.fastThick, st=qcGroups.slowThin, sk=qcGroups.slowThick;
  const _topG=arr=>{const c={};arr.forEach(p=>c[p.g]=(c[p.g]||0)+1);
    const k=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];return k?{g:k,n:c[k]}:null;};
  const fkG=_topG(fk);
  const skThick=sk.slice().sort((a,b)=>b.w-a.w)[0];
  const qcSegs=[
    ['一口吞 · '+ft.length+' 本<span class="aq">（薄/快）</span>',
      '全年只来了 '+ft.length+' 本。'+(ft[0]?_bn(ft[0])+'，每分钟 '+ft[0].s+' 字。':'')+'薄册在手，翻起来就是快。'],
    ['大口吃 · '+fk.length+' 本<span class="aq">（厚/快）</span>',
      (fkG?(fkG.n===fk.length?'清一色是'+fkG.g:fk.length+' 本里 '+fkG.n+' 本是'+fkG.g)+'。':'')+
      (fk[0]?_bn(fk[0])+'每分钟 '+fk[0].s+' 字，全年最快。':'')+'故事勾着人，厚度根本拦不住。'],
    ['细细嚼 · '+st.length+' 本<span class="aq">（薄/慢）</span>',
      '最挤的一格，'+st.length+' 本。书不厚，你却读得慢'+(st[st.length-1]?'，最慢的一本每分钟只有 '+st[st.length-1].s+' 字':'')+
      '。里面那些得停下来想的句子，把人绊住了。'],
    ['慢慢啃 · '+sk.length+' 本<span class="aq">（厚/慢）</span>',
      sk.length+' 本，四种胃口都在。'+(skThick?_bn(skThick)+'每分钟 '+skThick.s+' 字，其实并不慢。':'')+
      (sk[sk.length-1]?'最慢的那本只有 '+sk[sk.length-1].s+' 字。':'')+'厚不怕，费神才慢。']
  ];
  const qcAnalysis=qcSegs.map(s=>`<div class="an-row"><b>${s[0]}</b><p>${s[1]}</p></div>`).join('');
  /* 12-14 按年轮换：02 章槽位 —— 全部=气泡总账（静态卡），具体年份=该年每本书的厚薄快慢坐标。
     气泡卡数据写死、口径是全账，只负责「全部」；坐标按 BOOK_FINISH 归年，只负责单年详情。 */
  const tasteHost=document.getElementById('tasteSlot');
  const bubCard=document.getElementById('appBubbleCard');
  if(tasteHost){
    if(_qcYear==null){
      /* 全部态：坐标屏留一句提示（此刻不会显示，滑到年份屏前 selectYear 已重绘） */
      tasteHost.innerHTML='';
    } else {
      const yr=_qcYear;
      const head=`<div class="ins-bento"><div class="ins-card span2 qc-wrap">`+
        `<div class="qc-hd">A MAP OF YOUR BOOKS</div>`+
        `<div class="qc-title">${yr} 年 · 厚与薄，快与慢</div>`+
        `<div class="qc-sub"></div>`;
      const body=qcBooks.length
        ? `<div class="qc-plot" id="qcPlot">${qcDots}</div>`+
          `<div class="qc-legend">${['主食','菜肴','甜点','酒饮'].map(g=>`<span><i style="background:${QC_GCOLOR[g]}"></i>${g}</span>`).join('')}</div>`+
          `<div class="qc-analysis">${qcAnalysis}</div>`+
          `<div class="qc-note">点一个点看书名 · 听书不参与（听书时长不能当阅读速度）</div>`
        : `<div class="qc-empty">${yr} 年还没有读完的书。切到有记录的年份，就能看那一年每本书的厚与薄。</div>`;
      tasteHost.innerHTML=head+body+`</div></div>`;
    }
  }
  /* 手绘方格纸读的就是这份数据，年份切换时同步更新，避免画回上一年 */
  if(window.__MC_INS__) window.__MC_INS__.qc=qcData();
  if(document.body.classList.contains('hand')&&window.MC) requestAnimationFrame(mountHandCharts);
  bindQcDots();
}
/* 点位点击委托：全局只绑一次，槽位重绘后仍有效 */
function bindQcDots(){
  /* 性格坐标点选：坐标卡在 ip 外的按年槽位，事件委托挂 document；浮出书名/万字/字/分 */
  let qcTip=document.getElementById('qcTip');
  if(!qcTip){ qcTip=document.createElement('div'); qcTip.className='qc-tip'; qcTip.id='qcTip'; document.body.appendChild(qcTip); }
  if(!window._qcDocBound){
    window._qcDocBound=true;
    let qcTimer=null;
    document.addEventListener('click',function(e){
      const d=e.target.closest&&e.target.closest('.qc-dot'); if(!d) return;
      clearTimeout(qcTimer);
      document.querySelectorAll('.qc-dot.on').forEach(x=>x.classList.remove('on'));
      d.classList.add('on');
      qcTip.textContent=d.dataset.t+' · '+Math.round(d.dataset.w/10000)/10+' 万字 · '+d.dataset.s+' 字/分';
      qcTip.classList.add('on');
      /* 几秒后自动渐变收起标签，圆点回归原样（靠 CSS transition 平滑过渡） */
      qcTimer=setTimeout(()=>{ d.classList.remove('on'); qcTip.classList.remove('on'); },3000);
    });
  }
}
/* ============ 按年份归档的深度复盘：合上书的三个问题 + 读完之后，合上书之前 ============
   数据存 data/three_questions.json 与 data/insight_extras.json 的 archive 字段。
   每年一份，由我从当年书目/划线/点评归纳写入，只增不删；前端跟随足迹页「全部 / 年份」筛选。 */
let _yrDeepCache={}, _yrDeepCacheQ={}, _yrDeepCacheX={};
function deepArchiveOf(obj){
  if(!obj) return {};
  if(obj.archive && typeof obj.archive==='object') return obj.archive;
  const y=obj.year||obj.generatedFrom&&String(obj.generatedFrom).match(/^(\d{4})/)&&+RegExp.$1;
  return y?{[y]:obj}:{};
}
function renderAnnualDeep(){
  const host=document.getElementById('yrDeepHost'); if(!host) return;
  const TQ=deepArchiveOf(THREE_Q), IX=deepArchiveOf(INSIGHT_EXTRAS);
  const yrs=[...new Set([...Object.keys(TQ),...Object.keys(IX)])].map(Number).filter(Boolean).sort((a,b)=>b-a);
  const oneYear=y=>{
    if(_yrDeepCache[y]) return _yrDeepCache[y];
    const t=TQ[y]||{}, x=IX[y]||{};
    const qHtml=(t.threads||[]).map((t,i)=>{
      const steps=(t.steps||[]).map((st,si)=>{
        const paper=(st.body||[]).filter(l=>l.startsWith('>')).map(line=>{
          const q=line.replace(/^>\s*/,'');const m=q.match(/^([\s\S]*?)\s*——\s*(.+)$/);
          return m?`<p class="qt-quote">${esc(m[1])}</p><div class="qt-src">${esc(m[2])}</div>`:`<p class="qt-quote">${esc(q)}</p>`;
        }).join('');
        const explain=(st.body||[]).filter(l=>!l.startsWith('>')).map(line=>`<p class="qt-explain">${esc(line)}</p>`).join('');
        const qh=`<div class="qt-step-q"><span class="qt-step-no">${String(si+1).padStart(2,'0')}</span>${esc(st.question)}</div>`;
        return `<div class="qt-step"><div class="qt-paper">${qh}${paper}</div>${explain}</div>`;
      }).join('');
      const tail=[
        ...(t.answer||[]).map(a=>`<p class="qt-explain">${esc(a)}</p>`),
        t.note?`<p class="qt-conclusion">${esc(t.note)}</p>`:''
      ].filter(Boolean).join('');
      return `<div class="qt-line qt-card" data-qt="${i}">
        <div class="qt-top"><span class="qt-no">${String(i+1).padStart(2,'0')}</span><span class="qt-tag">${esc(t.label||'')}</span><span class="qt-more"><span class="qt-toggle">▾</span></span></div>
        <div class="qt-main">${esc(t.question)}</div>
        ${t.lead?`<p class="qt-lead">${esc(t.lead)}</p>`:''}
        <div class="qt-body" id="qtBody${i}">
          ${steps}
          ${tail?`<div class="qt-answer">${tail}</div>`:''}
        </div>
      </div>`;
    }).join('');
    const qSec=qHtml?`<div class="yr-deep-q">
      <div class="ins-bento">
        <div class="ins-card span2">
          <div class="q-merge" id="qMerge-${y}">
            <div class="qm-head">
              <div class="qm-head-txt">
                <div class="qm-hd">合上书，留下${(t.threads||[]).length}个问题</div>
              </div>
            </div>
            ${qHtml}
          </div>
        </div>
      </div>
    </div>`:'';
    const mods=(x.modules||[]).map((m,mi)=>{
      const items=(m.items||[]).map(it=>{
        const body=(it.body||[]).map(line=>{
          const quote=line.startsWith('>');
          if(quote){
            /* 自己写的书评：前后加中文双引号，并在右下角标出对应的书评书名 */
            const q=line.replace(/^>\s*/,'');const mm=q.match(/^([\s\S]*?)\s*——\s*(.+)$/);
            const books=[...new Set((it.meta||'').match(/《[^》]+》/g)||[])].join(' × ');
            if(mm) return `<p class="im-quote">“${esc(mm[1])}”</p><div class="im-src">${esc(mm[2])}</div>`;
            return `<p class="im-quote">“${esc(q)}”</p>${books?`<div class="im-src">—— ${esc(books)}书评</div>`:''}`;
          }
          return `<p class="im-explain">${esc(line)}</p>`;
        }).join('');
        return `<div class="im-line">
          <div class="im-head"><b>${esc(it.head)}</b><span class="im-toggle">▾</span></div>
          <div class="im-meta">${esc(it.meta||'')}</div>
          <div class="im-body">${body}</div>
        </div>`;
      }).join('');
      return `<div class="ins-card span2 im-card">
        <div class="im-top"><span class="im-no">${String(mi+1).padStart(2,'0')}</span><span class="im-label">${esc(m.label)}</span></div>
        <div class="im-title">${esc(m.title)}</div>
        ${m.note?`<div class="im-note">${esc(m.note)}</div>`:''}
        <div class="im-items">${items}</div>
      </div>`;
    }).join('');
    const xSec=mods?`<div class="yr-deep-x">
      <div class="rpt-chap"><span class="no">08</span><span class="tt">读完之后，合上书之前</span><span class="rule"></span>
        <div class="ysbar" data-ch="08" data-pane="1"><span class="ysb-thumb"></span><span class="ysb-tab" data-p="0" onclick="ysGo('08',0)">全部</span><span class="ysb-tab on" data-p="1" onclick="ysGo('08',1,event)"><span class="ysb-y">2026</span><span class="ysb-caret"> ▾</span></span><div class="ysb-menu" id="ysbmenu-08"></div></div>
      </div>
      <div class="ins-bento" id="insightExtrasBento-${y}">${mods}</div>
    </div>`:'';
    const html=`<div class="yr-deep" data-year="${y}">${qSec}${xSec}</div>`;
    _yrDeepCache[y]=html; _yrDeepCacheQ[y]=qSec; _yrDeepCacheX[y]=xSec;
    return html;
  };
  /* 12-23：三问与「读完之后，合上书之前」已分别并入词云卡 / ISFP 卡的 2026 视图，
     这里只预生成缓存，不再单独挂出，避免同一份内容在页面上出现两次。 */
  yrs.forEach(oneYear);
  host.innerHTML='';
}
function renderInsights(){
  const ip=document.getElementById('yrPaneInsight'); if(!ip) return;
  if(document.body.classList.contains('hand')&&window.MC) requestAnimationFrame(mountHandCharts);
  else if(window.MC) requestAnimationFrame(mountCleanMaps);
  requestAnimationFrame(mountCleanMarkMonths);
  _spd=readSpeed();
  /* 坐标卡数据与文案已拆到 renderTasteSlot()，年份切换只重绘那一张卡 */
  const _rw=Object.values(REC_WORDS).filter(v=>v&&v.words>0).map(v=>v.words).sort((a,b)=>a-b);
  _recWordN=_rw.length;
  _recTotalH=_rw.length?Math.round(_rw.reduce((a,b)=>a+b,0)/_spd.median/60):0;
  _recMedW=_rw.length?(_rw[Math.floor(_rw.length/2)]||0):0;
  _recMedH=_recMedW?Math.round(_recMedW/_spd.median/60*10)/10:0;
  const read=ALL.filter(isRead); const N=read.length||1;
  /* 阅读口味：豆包建议两版（保留5小节润色 / 重构3组叙事），段落式、不点书名、不给行动建议 */
  const _tsec=(t,ps,n)=>`<div class="tp-sec"><div class="tp-h"${n?` data-n="${n}"`:''}>${t}</div>${ps.map(x=>`<p class="tp-p">${x}</p>`).join('')}</div>`;
  const _lp=(window.TASTE_LAYOUT==='base'?'':(window.TASTE_LAYOUT&&['card','mag','quote'].indexOf(window.TASTE_LAYOUT)>=0)?window.TASTE_LAYOUT:'mag');
  const _lpCls=_lp?('lp-'+_lp):'';
  const LINK_QA=`<div class="tp-link">和你划线词也对得上：你记下<b>痛苦</b>，也收集<b>光</b>——这份偏好，藏在你读的书里。</div>`;
  const TASTE_V={
    /* 方案一：保留5小节，润色措辞、理顺逻辑、去网络梗 */
    one:`<div class="taste-prose">
      <p class="taste-lede">比起单纯好看的故事，你更容易记住那些能在心底留下余震的文字。</p>
      ${_tsec('01 · 你常翻开的书',[
        '小说与文学是阅读主力，历史类紧随其后。外文读物多于中文，尤其偏爱日本作者的书写。'
      ])}
      ${_tsec('02 · 你的阅读偏好',[
        '看重故事与人物，不爱生硬的说教；喜欢异国叙事里克制、细腻的表达。',
        '治愈与悬疑两种感受你都接纳，格外偏爱女性视角。'
      ])}
      ${_tsec('03 · 评分比口头感受诚实',[
        '标记为高评价的 <b>11 本</b>里，历史、心理、散文占了一半；评价平淡的 <b>10 本</b>里七成是小说——读起来流畅，却没能真正触动你。',
        '打动你的不只是「好看」，是读完之后心里<b>久久震荡一下</b>的作品。'
      ])}
      ${_tsec('04 · 甜蜜的故事，你打分反而审慎',[
        '轻松治愈的读物，大多只给到中等评价。真正让你给高分的，往往<b>先带你体会钝痛，再慢慢透出光亮</b>。',
        '你不偏爱一路圆满的甜，更喜欢<b>苦难里生长出来的温柔</b>。'
      ])}
      ${_tsec('05 · 评分可以敷衍，时间从不说谎',[
        '高分书平均读 <b class="tnum">4.2 小时</b>，评价平淡的书平均只有 <b class="tnum">2.9 小时</b>。分数是一瞬间的感受，时长是你本能的选择——愿意为共振的文字留出更多夜晚。',
        '有一本厚重的历史书，你慢慢读了<b>大半个月</b>，投入超过所有小说。'
      ])}
      ${LINK_QA}
    </div>`,
    /* 方案二：重构为3组叙事，和 ISFP 洞察卡片文风统一 */
    two:`<div class="taste-prose ${_lpCls}">
      <p class="taste-lede">你寻找的文字，不负责一直哄你开心；它们带着真实的重量，慢慢透出光。</p>
      ${_tsec('读物底色',[
        '阅读版图以文学小说为主，历史为辅。外文作品占比更高，尤其钟情日式克制、留白感的叙事，偏爱女性视角下细腻的情绪。',
        '比起道理，鲜活的人物与情节更能留住你。'
      ],'01')}
      ${_tsec('打分的秘密',[
        '好读的小说常常流畅，却很难拿到最高评价；反而是历史、散文、心理类文本更容易获得你的认可。',
        '甜而圆满的治愈故事很难成为心头好——真正戳中你的，是<b>先承住苦楚，而后生出温柔</b>的那种。'
      ],'02')}
      ${_tsec('时间才是无声的标尺',[
        '一时的感受可以左右评分，投入的时长却很难伪装。高分书平均 <b class="tnum">4.2 小时</b>，评价平淡的书平均 <b class="tnum">2.9 小时</b>。',
        '一本厚重的历史著作，被你慢慢品读<b>半月有余</b>，这份耐心胜过许多一口气读完的故事。'
      ],'03')}
      ${LINK_QA}
    </div>`
  };
  const _tv=(window.TASTE_VARIANT&&TASTE_V[window.TASTE_VARIANT])?window.TASTE_VARIANT:'two';
  /* 按胃口拆阅读速度：中文书按字/分，英文原版按词/分；剔除明显误记的极短时长 */
  const _midA=a=>a.length?(a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2):0;
  const _apSpd={};
  ['甜点','菜肴','主食','酒饮'].forEach(g=>{
    const en=g==='酒饮';
    const v=read.filter(b=>b.g===g&&b.rt&&!b.audio)
      .map(b=>{const w=(en&&b.lang==='en'&&b.enWords)?b.enWords:b.w;return {w:w,s:w?w/b.rt*60:0};})
      .filter(x=>x.w&&x.s>=100&&x.s<=2000).map(x=>x.s).sort((a,b)=>a-b);
    _apSpd[g]={v:Math.round(_midA(v)),n:v.length,unit:'字/分'};
  });
  const _apMax=Math.max(1,...Object.values(_apSpd).map(x=>x.v));
  /* 各胃口速度成因：全部从书架真实字段算（题材/国别/最快最慢书名） */
  const _apRows={};
  ['甜点','菜肴','主食','酒饮'].forEach(g=>{
    const en=g==='酒饮';
    _apRows[g]=read.filter(b=>b.g===g&&b.rt&&!b.audio)
      .map(b=>{const w=(en&&b.lang==='en'&&b.enWords)?b.enWords:b.w;return {t:b.t,s:w?w/b.rt*60:0,cat:b.cat||'',n:b.n||''};})
      .filter(x=>x.s>=100&&x.s<=2000).sort((a,b)=>a.s-b.s);
  });
  const _apNovel=_apRows['甜点'].filter(x=>/小说|外国文学/.test(x.cat)).length;
  const _apForeign=_apRows['菜肴'].filter(x=>x.n&&x.n!=='中国').length;
  const _apEng=_apRows['酒饮'].filter(x=>/^[A-Za-z]/.test(x.t)).length;
  const _apFast=g=>{const a=_apRows[g];return a.length?`《${a[a.length-1].t}》${Math.round(a[a.length-1].s)}`:'';};
  const _apSlow=g=>{const a=_apRows[g];return a.length?`《${a[0].t}》${Math.round(a[0].s)}`:'';};
  const _apWhy={
    '甜点':`${_apNovel} 本里大半是小说，情节推着走。最快的是${_apFast('甜点')} 字/分。`,
    '主食':`内部差得最开：${_apSlow('主食')} 字/分要慢慢啃，${_apFast('主食')} 字/分却一路顺。`,
    '菜肴':`${_apForeign} 本是外国作者，翻译的文字读起来更费劲。`,
    '酒饮':`${_apEng} 本英文原版${_apRows['酒饮'].length?`：《${_apRows['酒饮'].map(x=>x.t).slice(0,3).join('》《')}》`:''}，约 ${_apSpd['酒饮'].v} 字/分。`
  };
  /* 书架还要读多久：按真实书架本数实时算（剔除 27 本赠送书后约 447 本 / 已读随状态增长 / 待读相应递减） */
  const _readDays=Object.values(DAILY).filter(v=>+v>0).length;
  const _lastDay=Object.keys(DAILY).filter(k=>+DAILY[k]>0).sort().pop();
  const _span=Math.max(1,Math.round((new Date(_lastDay)-new Date('2026-01-01'))/86400000)+1);
  const _shelfN=ALL.length, _readN=read.length, _pendN=Math.max(0,_shelfN-_readN);
  const _perYear=Math.round(_readN/_span*365);
  const _yearsNeed=_pendN/Math.max(1,_readN/_span*365);
  const _yearsR=Math.round(_yearsNeed);
  const _readDaysNeed=Math.round(_pendN/(_readN/_readDays)/100)*100;
  const lv=b=>{ const c=(b.cat||'').split('-')[0]; return c||'其他'; };
  const rc={},sc={},gs={},rv={},sm={};
  read.forEach(b=>{ rc[lv(b)]=(rc[lv(b)]||0)+1; gs[b.g||'其他']=(gs[b.g||'其他']||0)+1;
    const r=RATINGS[b.t]||'未评'; rv[r]=(rv[r]||0)+1;
    if(['春','夏','秋','冬'].includes(b.s)) sm[b.s]=(sm[b.s]||0)+1; });
  let shelfCatTotal=0; ALL.forEach(b=>{ if(b.cat){ sc[lv(b)]=(sc[lv(b)]||0)+1; shelfCatTotal++; } });
  const CATS=['文学','精品小说','历史','社会文化','哲学宗教','心理'];
  const readV=CATS.map(c=>rc[c]||0);
  const shelfV=CATS.map(c=>Math.round((sc[c]||0)/Math.max(shelfCatTotal,1)*N));
  const RANKS=['夯','顶级','人上人','NPC'];
  const WF=RANKS.map(r=>[r,rv[r]||0]);
  const genPct=Math.round((rv['人上人']||0)/N*100);
  const ca={},sa={};
  read.forEach(b=>{ ca[b.a]=(ca[b.a]||0)+1; });
  ALL.forEach(b=>{ if(!isRead(b)&&b.a) sa[b.a]=(sa[b.a]||0)+1; });
  const cleanA=x=>esc(x.replace(/\[[^\]]*\]/,''));
  const topA=Object.keys(ca).sort((a,b)=>ca[b]-ca[a])[0]||'';
  const topATotal=topA?ca[topA]+(sa[topA]||0):0;
  const pit=Object.keys(sa).sort((a,b)=>sa[b]-sa[a]||a.localeCompare(b,'zh')).slice(0,4);
  const tbr=ALL.filter(b=>!isRead(b)).length;
  const yrs=tbr/N;
  const sweetPct=Math.round((gs['甜点']||0)/N*100);
  const storyPct=Math.round(((rc['精品小说']||0)+(rc['文学']||0))/N*100);
  const per5=Math.max(1,Math.round((rv['人上人']||0)/N*5));
  const topS=Object.keys(sm).sort((a,b)=>sm[b]-sm[a])[0];
  const mx=Math.max(1,...readV,...shelfV)+1;
  /* ===== 作者引力：回头客 + 一面之缘里的厚重者 ===== */
  const aBooks={}, aWords={};
  read.forEach(b=>{ const a=cleanAuthor(b.a); (aBooks[a]=aBooks[a]||[]).push(b.t); aWords[a]=(aWords[a]||0)+(b.w||0); });
  const returners=Object.keys(aBooks).filter(a=>aBooks[a].length>=2)
    .sort((x,y)=>aBooks[y].length-aBooks[x].length||(aWords[y]||0)-(aWords[x]||0));
  const onceAuthors=Object.keys(aBooks).filter(a=>aBooks[a].length===1);
  const thickestOnce=onceAuthors.slice().sort((x,y)=>(aWords[y]||0)-(aWords[x]||0))[0]||'';
  const totalWords=read.reduce((s,b)=>s+(b.w||0),0);
  const thickPct=Math.round((aWords[thickestOnce]||0)/Math.max(1,totalWords)*100);
  /* 作者关系：三行清单——2 位回头客 + 1 位"一面之缘却最厚"的作者，讲出"回头次数≠投入分量" */
  const relRows=returners.map(a=>{
    const n=aBooks[a].length, booksTxt=aBooks[a].map(t=>esc(t)).join(' · ');
    return `<div class="rel-row"><div class="rel-main"><span class="rel-tag ret">回头 ${n-1} 次</span><span class="rel-name">${esc(a)}</span><div class="rel-books">${booksTxt}</div></div><span class="rel-meta">${n} 本</span></div>`;
  }).join('');
  const relThick=thickestOnce?`<div class="rel-sect">一面之缘 · 却留得最重</div><div class="rel-row hi"><div class="rel-main"><span class="rel-tag once">只见 1 面</span><span class="rel-name">${esc(cleanAuthor(thickestOnce))}</span><div class="rel-books">《${esc(aBooks[thickestOnce][0])}》</div></div><span class="rel-meta">${thickPct}% 字数</span></div><div class="rel-punch">${thickPct}% 的字数落在这一本上——你没回头找他，却给了他整座书塔最重的一次。</div>`:'';
  /* ===== 作者三档：全部按「你打的分 + 读了几本」现算，不写死任何作者 =====
     常读=读过2本以上；偏爱=拿过「夯」；没对味=拿过「NPC」。同一作者可同时出现在不同档。 */
  const SCORE_ORDER={'夯':5,'顶级':4,'人上人':3,'NPC':2};
  const WMAP={}; ALL.forEach(b=>{ if(b.t&&b.w) WMAP[b.t]=b.w; });   /* 书名→字数：用来挑"分量最重"的典型 */
  const authorStat={};
  read.forEach(b=>{ const a=cleanAuthor(b.a), r=RATINGS[b.t]; if(!a||!r) return;
    const s=authorStat[a]=authorStat[a]||{a,n:0,best:0,worst:9,topBooks:[],lowBooks:[]};
    s.n++; s.best=Math.max(s.best,SCORE_ORDER[r]||0); s.worst=Math.min(s.worst,SCORE_ORDER[r]||0);
    if(r==='夯') s.topBooks.push(b.t); if(r==='NPC') s.lowBooks.push(b.t);
  });
  const auList=Object.values(authorStat);
  const wOf=ts=>Math.max(0,...ts.map(t=>WMAP[t]||0));
  const auOften=auList.filter(s=>s.n>=2).sort((a,b)=>b.n-a.n||b.best-a.best);   /* 回头找过 */
  const auLove=auList.filter(s=>s.best>=5).sort((a,b)=>wOf(b.topBooks)-wOf(a.topBooks)||b.n-a.n); /* 打过夯 */
  /* ===== E+G：作者星图 + 作者台词。全部现算，台词里的本数/书名都是真数据 ===== */
  const starOften=auOften.slice(0,3), starLove=auLove.slice(0,4);
  const starCX=150,starCY=128,starR=95;
  const starPos=(i,total,side)=>{
    const a=side==='l'?(total===1?180:120+i*120/(total-1)):(total===1?0:-58+i*116/(total-1));
    const rad=a*Math.PI/180;
    return {x:starCX+starR*Math.cos(rad), y:starCY+starR*Math.sin(rad)};
  };
  let starLines='',starNodes='';
  /* 连线从「你」圆外起笔（圆 r=21，留 3px 空隙），不穿进圆里 */
  const starFrom=p=>{ const dx=p.x-starCX,dy=p.y-starCY,len=Math.hypot(dx,dy)||1,r=24;
    return {x:(starCX+dx/len*r).toFixed(1),y:(starCY+dy/len*r).toFixed(1)}; };
  starOften.forEach((s,i)=>{ const p=starPos(i,starOften.length,'l'), f=starFrom(p);
    starLines+=`<line x1="${f.x}" y1="${f.y}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="var(--hc3)" stroke-width="2"/>`;
    const r=s.n>=3?10:8, ty=p.y<starCY?p.y-13:p.y+19;
    starNodes+=`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="var(--hc3)"/>`+
      `<text x="${p.x.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="11" fill="var(--ink)">${esc(s.a)} ${s.n}</text>`;
  });
  starLove.forEach((s,i)=>{ const p=starPos(i,starLove.length,'r'), f=starFrom(p);
    starLines+=`<line x1="${f.x}" y1="${f.y}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="var(--line)" stroke-width="1" stroke-dasharray="4 4"/>`;
    const ty=p.y<starCY?p.y-12:p.y+18;
    starNodes+=`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" fill="var(--warm)"/>`+
      `<text x="${p.x.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="10.5" fill="var(--ink)">${esc(s.a)}</text>`;
  });
  const starSvg=`<svg viewBox="0 0 300 255" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:310px;height:auto;margin:0 auto;display:block">`+
    `<circle cx="${starCX}" cy="${starCY}" r="21" fill="var(--accent-d)"/>`+
    `<text x="${starCX}" y="${starCY+5}" text-anchor="middle" font-family="var(--font-serif)" font-size="14" fill="var(--on-accent)" font-weight="700">你</text>`+
    starLines+starNodes+`</svg>`;
  /* 台词：回头派优先挑"既回头又打过NPC"的（反差最强），偏爱派挑一面之缘里分量最重的 */
  const talk=[];
  const twist=auOften.find(s=>s.lowBooks.length);
  if(twist) talk.push({a:twist.a,cls:'often',who:twist.a+' · 回头找了 '+twist.n+' 次',
    say:`你找了我 ${twist.n} 回，还给我打过一个 NPC……可你还是又回来了。`});
  else if(auOften[0]){ const s=auOften[0]; talk.push({a:s.a,cls:'often',who:s.a+' · 读过 '+s.n+' 本',
    say:`你回头找了我 ${s.n-1} 次。这一回，你没把我忘记。`}); }
  const oneLove=auLove.find(s=>s.n===1)||auLove[0];
  if(oneLove&&oneLove.topBooks.length) talk.push({a:oneLove.a,cls:'love',who:oneLove.a+' · 只见了一面',
    say:`我们只见了一面，你就把《${oneLove.topBooks[0]}》封了「夯」。`});
  const talkHtml=talk.map(x=>`<div class="bub ${x.cls}"><div class="ava">${esc(x.a.slice(0,1))}</div><div class="say"><span class="who">${esc(x.who)}</span>${esc(x.say)}</div></div>`).join('');
  const auPunch=`你只回头找过 <b>${auOften.length}</b> 位，却把 <b>${auLove.reduce((s,x)=>s+x.topBooks.length,0)}</b> 本「夯」给了${auLove.every(s=>s.n===1)?'只见一面的人':'别人'}——<b>回头找的人，和让你拍案叫绝的人，不是同一批。</b>`;
  /* ===== 那些特别的书：六个维度各取真实第一名。全部现算 =====
     数据来源：books.json 的 rt(秒)/w(字) + BOOK_FINISH(读完日期) + CAT_QUOTES(划线) */
  const CQ=CAT_QUOTES||[];
  /* 划线数字用微信读书真实 bookmarklist 条数，不用猫的引用池（引用池是人工挑的句子，数量≠划线数）。
     老包没有该字段时退回引用池计数，避免空卡。 */
  const mfPool={}; CQ.forEach(x=>{ if(x.b) mfPool[x.b]=(mfPool[x.b]||0)+1; });
  const mfCount={}; read.forEach(b=>{ mfCount[b.t]=(MARK_COUNT[b.t]&&Number(MARK_COUNT[b.t].count))||mfPool[b.t]||0; });
  const mfH=sec=>(sec/3600).toFixed(1), mfW=w=>(w/10000).toFixed(1);
  const mfPhys=read.filter(b=>b.rt>0&&b.w>0&&!b.audio);  /* 听书不参与阅读速度极值 */
  const mfTopBy=fn=>read.slice().sort(fn)[0];
  const mfThick=mfTopBy((a,b)=>b.w-a.w);           // 最厚
  const mfLines=Object.keys(mfCount).sort((a,b)=>mfCount[b]-mfCount[a])[0];  // 划得最多
  /* 速度过滤：至少 300 秒，且 w/rt 落在 1~40 字/秒，避开音频与录入误差 */
  const mfFast=mfPhys.filter(b=>b.rt>=300&&b.w/b.rt>=1&&b.w/b.rt<=40).sort((a,b)=>b.w/b.rt-a.w/a.rt)[0];
  const mfSlow=mfPhys.filter(b=>b.rt>=300&&b.w/b.rt>=1&&b.w/b.rt<=40).sort((a,b)=>a.w/a.rt-b.w/b.rt)[0];
  const mfRecent=read.filter(b=>BOOK_FINISH[b.t]).sort((a,b)=>BOOK_FINISH[b.t]-BOOK_FINISH[a.t])[0];
  const mfSmall=read.filter(b=>b.w>0).sort((a,b)=>a.w-b.w)[0];
  /* 划线最少：只看有划线的书里最低的那本（0 条的没意义，跟「没读透」混在一起） */
  const mfFewKeys=Object.keys(mfCount).filter(k=>mfCount[k]>0).sort((a,b)=>mfCount[a]-mfCount[b]);
  const mfFew=mfFewKeys[0]||'';
  /* 12-19 最近刚开始读：在读清单里累计阅读时长最少的那本（progress 常为 0，如《牛虻》，不能按 progress>0 过滤） */
  const nowProgKeys=Object.keys(READ_PROGRESS||{}).filter(k=>READ_PROGRESS[k]&&!READ_PROGRESS[k].finished);
  nowProgKeys.sort((a,b)=>(READ_PROGRESS[a].readSec||0)-(READ_PROGRESS[b].readSec||0));
  const mfNew=ALL.find(x=>x.t===nowProgKeys[0])||null;
  /* firstReadDate（真实开始有阅读记录的那天）→ M月D日；不要用微信读书 startReadingTime(首次打开/入架) */
  const zfDate=s=>{const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?(+m[2])+'月'+(+m[3])+'日':'';};
  /* 12-12 定稿：四则「词典词条」——快慢/厚薄/多少/先后，每个词头①是极值、②是另一端。
     数据仍由下面四组 pairs 现算，只把呈现换成词典释义；数字/书名都能读全。 */
  const lxSplit=s=>{ const t=String(s==null?'':s).trim();
    if(/月|日/.test(t)) return {n:t,u:''};
    const m=t.match(/^([\d.]+)\s*(.*)$/); return m?{n:m[1],u:m[2]}:{n:t,u:''}; };
  const lxVal=o=>{ const v=lxSplit(o.val); return esc(v.n)+(v.u?`<i>${esc(v.u)}</i>`:''); };
  const LEX={'速度':{w:'快慢',py:'kuài màn',d:'翻页的速率。',d2:'一页一页慢下来的那本。'},
    '厚薄':{w:'厚薄',py:'hòu bó',d:'篇幅的厚薄。',d2:'薄到能一口气读完。'},
    '划线':{w:'多少',py:'duō shǎo',d:'划下的痕迹。',d2:'忍住没划的克制。'},
    '先后':{w:'先后',py:'xiān hòu',d:'最近合上的那本。',d2:'最近翻开的这本。'}};
  const pairs=[];
  /* ① 读得最快 / 读得最慢 */
  pairs.push({k:'速度',
    l:mfFast?{tag:'读得最快',b:mfFast,val:Math.round(mfFast.w/mfFast.rt*60)+' 字/分',note:'一口气翻完',raw:mfFast.w/mfFast.rt}:null,
    r:mfSlow?{tag:'读得最慢',b:mfSlow,val:Math.round(mfSlow.w/mfSlow.rt*60)+' 字/分',note:'一个字一个字嚼完',raw:mfSlow.w/mfSlow.rt}:null});
  /* ② 最厚 / 最短 */
  pairs.push({k:'厚薄',
    l:mfThick?{tag:'最厚的一本',b:mfThick,val:mfW(mfThick.w)+' 万字',note:'块头最大的那本',raw:mfThick.w}:null,
    r:mfSmall?{tag:'最短的一本',b:mfSmall,val:mfW(mfSmall.w)+' 万字',note:'一个晚上翻完',raw:mfSmall.w}:null});
  /* ③ 划线最多 / 划线最少 */
  pairs.push({k:'划线',
    l:mfLines?{tag:'划线最多',b:read.find(x=>x.t===mfLines)||{t:mfLines},val:mfCount[mfLines]+' 条',note:'停下了 '+mfCount[mfLines]+' 次',raw:mfCount[mfLines]}:null,
    r:mfFew?{tag:'划线最少',b:read.find(x=>x.t===mfFew)||{t:mfFew},val:mfCount[mfFew]+' 条',note:'只停了 '+mfCount[mfFew]+' 次',raw:mfCount[mfFew]}:null});
  /* ④ 最近读完 / 最近刚开始读 */
  const mfRecentEnd=mfRecent?(function(){const d=new Date(BOOK_FINISH[mfRecent.t]*1000),ds=(d.getMonth()+1)+'月'+d.getDate()+'日';return {tag:'最近读完',b:mfRecent,val:ds,note:'画下今年最后一个句号',raw:0};})():null;
  /* 刚开始读也用日期：取 firstReadDate（真实开始有阅读记录的那天），没有才退回百分比 */
  const mfNewVal=mfNew?(zfDate(READ_PROGRESS[mfNew.t]&&READ_PROGRESS[mfNew.t].firstReadDate)||((READ_PROGRESS[mfNew.t]&&READ_PROGRESS[mfNew.t].progress||0)+'%')):'';
  pairs.push({k:'先后',l:mfRecentEnd,
    r:mfNew?{tag:'最近刚开始读',b:mfNew,val:mfNewVal,note:'刚翻开没多久',raw:0}:null});
  /* 手绘风：序号改用普通数字 1/2，让 CSS 画的手绘圈当唯一的圈（字符①②自带圈会叠成双圈）。
     常规风仍用 ①② 字符自带圈；主题切换会重画洞察，两边各自生效。 */
  const lxMark=n=>document.body.classList.contains('hand')?String(n):(n===1?'①':'②');
  const lexSense=(mark,def,o,second)=>o
    ?`<div class="zf-lx-s"><span class="zf-lx-n">${mark}</span><span class="zf-lx-t">${esc(def)}<u>例</u>《${esc(o.b.t)}》<span class="zf-lx-v${second?' lo':''}">${lxVal(o)}</span></span></div>`:'';
  /* 12-19 那些特别的书：常规主题 = 对开书页；手绘主题 = 摊开书（整幅 SVG 手绘图，自动等比缩放）
     四组极值对：左页=左极值（最快/最厚/最多/最近读完），右页=右极值（最慢/最短/最少/刚开始读） */
  const zfPairs=pairs.filter(p=>p.l||p.r);
  const zfbIt=o=>o?`<div class="zfb-it"><div class="zfb-k">${esc(o.tag)}</div><div class="zfb-v">${lxVal(o)}</div><div class="zfb-b">《${esc(o.b.t)}》</div></div>`:'';
  const zfBook=`<div class="zf-book">
      <div class="zfb-pg zfb-l">${zfPairs.map(p=>zfbIt(p.l)).join('')}</div>
      <i class="zfb-spine" aria-hidden="true"></i>
      <div class="zfb-pg zfb-r">${zfPairs.map(p=>zfbIt(p.r)).join('')}</div>
    </div>`;
  /* 手绘摊开书：12-22 重画——统一到 handkit 墨线画风（米白纸 + 淡墨手抖线），
     去掉硬壳封皮/书签/页边层叠，只留干净的摊开两页；字号行距放大，解决字糊行距密。
     viewBox 374×322；每项三行：标签 / 数值 / 书名。 */
  const zfHandSvg=(function(groups){
    const INK='#2a2b2f', CREAM='#fdf9f1', PAPER='#fbf6ec';
    const P=(x,y)=>x.toFixed(1)+' '+y.toFixed(1);
    const quad=(a,c,b,n)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n,m=1-t;o.push([m*m*a[0]+2*m*t*c[0]+t*t*b[0],m*m*a[1]+2*m*t*c[1]+t*t*b[1]]);}return o;};
    const jit=(pts,amp,seed,closed)=>{const n=pts.length,out=[];for(let i=0;i<n;i++){const t=closed?i/n:i/(n-1),A=pts[i],Q=pts[(i-1+n)%n],B=pts[(i+1)%n];const dx=B[0]-Q[0],dy=B[1]-Q[1],L=Math.hypot(dx,dy)||1;const env=closed?Math.min(1,10*Math.sin(Math.PI*t)+0.45):Math.sin(Math.PI*t);const w=amp*env*(0.58*Math.sin(t*9.7+seed)+0.28*Math.sin(t*23.3+seed*2.1)+0.14*Math.sin(t*41+seed*0.7));out.push([A[0]-dy/L*w,A[1]+dx/L*w]);}return out;};
    const dOf=(pts,closed)=>{let d='';for(let i=0;i<pts.length;i++)d+=(i?'L':'M')+P(pts[i][0],pts[i][1]);return d+(closed?'Z':'');};
    const blk=(pts,col,o)=>{o=o||{};const d=dOf(jit(pts,o.amp==null?1.15:o.amp,o.seed||1,true),true);
      return '<path d="'+d+'" fill="'+(col||'none')+'"'+(o.sw!==0?' stroke="'+(o.stroke||INK)+'" stroke-width="'+(o.sw==null?1.5:o.sw)+'" stroke-linejoin="round"'+(o.op?' opacity="'+o.op+'"':''):'')+'/>';};
    const out=[];
    /* 1 两页纸：干净的摊开轮廓，顶/底只在中缝处微微下弯（像翻开的书），无封皮无页边层叠 */
    const pagePts=()=>{const r=8,xo=26,xi=184,yTo=34,yTi=36,yBo=290,yBi=288;let p=[];
      p=p.concat(quad([xo,yTo+r],[xo,yTo],[xo+r,yTo],5).slice(1));
      p=p.concat(quad([xo+r,yTo],[110,yTo-1],[xi,yTi],18).slice(1));
      p=p.concat([[xi,yBi]]);
      p=p.concat(quad([xi,yBi],[110,yBo+1.2],[xo+r,yBo],18).slice(1));
      p=p.concat(quad([xo+r,yBo],[xo,yBo],[xo,yBo-r],5).slice(1));
      p=p.concat([[xo,yTo+r]]);return p;};
    const LP=pagePts(), RP=LP.map(p=>[374-p[0],p[1]]);
    out.push(blk(LP,CREAM,{amp:1.15,seed:3,sw:1.6,stroke:'#6b6357'}));
    out.push(blk(RP,PAPER,{amp:1.15,seed:17,sw:1.6,stroke:'#6b6357'}));
    /* 2 书脊：一条淡弧线 + 几道轻压痕，表示两页相接（不做厚重阴影/渐变） */
    out.push('<path d="M187 36 Q190 162 187 288" fill="none" stroke="#9a8e7c" stroke-width="1.2" opacity=".55"/>');
    for(let i=0;i<6;i++){const y=58+(276-58)*i/5;out.push('<path d="M184.6 '+y.toFixed(1)+' Q187 '+(y-2.2).toFixed(1)+' 189.4 '+y.toFixed(1)+'" fill="none" stroke="#a89a86" stroke-width="1" opacity=".45"/>');}
    /* 3 分隔线：细淡手抖横线（每页 3 条，把 4 项分开） */
    const hline=(x1,x2,y,seed)=>{let d='M'+x1+' '+y;const n=3;for(let k=1;k<=n;k++){const xa=x1+(x2-x1)*(k-1)/n,xb=x1+(x2-x1)*k/n;const c1=(y-0.8+((k+seed)%3)*0.22).toFixed(1),c2=(y+0.6-((k+seed)%2)*0.22).toFixed(1);d+=' C'+(xa+(xb-xa)*.33).toFixed(1)+' '+c1+' '+(xa+(xb-xa)*.67).toFixed(1)+' '+c2+' '+xb.toFixed(1)+' '+y;}return d;};
    [104,164,224].forEach((y,i)=>{out.push('<path d="'+hline(42,174,y,i+1)+'" fill="none" stroke="'+INK+'" stroke-width="0.9" opacity="0.16"/>');out.push('<path d="'+hline(200,332,y,i+4)+'" fill="none" stroke="'+INK+'" stroke-width="0.9" opacity="0.16"/>');});
    /* 4 文字：左右页各 4 项，标签 / 数值 / 书名三行。字号放大、行距拉开。 */
    const E=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const txt=[];
    [[44,'zfh-warm'],[202,'zfh-cool']].forEach((cv,side)=>{
      const x=cv[0],cls=cv[1];
      for(let i=0;i<4;i++){
        const o=groups[i]&&groups[i][side===0?'l':'r'];if(!o)continue;
        const y0=44+i*60, v=lxSplit(o.val);
        txt.push('<text x="'+x+'" y="'+(y0+14).toFixed(1)+'" class="zfh-k">'+E(o.tag)+'</text>');
        var vc=(!v.u&&/[\u6708\u65e5]/.test(v.n))?' zfh-date':(/\./.test(v.n)?' zfh-dec':'');
        txt.push('<text x="'+x+'" y="'+(y0+38).toFixed(1)+'" class="zfh-v '+cls+vc+'">'+E(v.n)+(v.u?'<tspan class="zfh-u" dx="2">'+E(v.u)+'</tspan>':'')+'</text>');
        txt.push('<text x="'+x+'" y="'+(y0+55).toFixed(1)+'" class="zfh-b">《'+E(o.b.t)+'》</text>');
      }
    });
    return '<svg class="zfh-svg" viewBox="0 0 374 322" role="img" aria-label="那些特别的书：摊开的手绘书" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke-linecap="round" stroke-linejoin="round">'+out.join('')+'</g><g>'+txt.join('')+'</g></svg>';
  })(zfPairs);
  const mfSpecial=zfBook+'<div class="zf-handbook">'+zfHandSvg+'</div>';
  /* ===== 阅读节奏：夜间时段 + 听读双修 ===== */
  const RH=RHYTHM||{};
  const RH_H=RH.hours||{};
  const RH_ORDER=['06','07','08','09','10','11','12','13','14','15','16','17','18','19','20','21','22','23','00','01','02','03','04','05'];
  const rhSec=k=>RH_H[k]||0;
  const rhMax=Math.max(1,...RH_ORDER.map(rhSec));
  const rhPeak=RH_ORDER.reduce((a,b)=>rhSec(b)>rhSec(a)?b:a,'22');
  /* 时段称号随真实高峰时段走，不写死「深夜读者」——习惯变了标题自己会变 */
  const rhHour=+rhPeak;
  const rhTitle=rhHour>=5&&rhHour<9?['早起的书香','']
    :rhHour>=9&&rhHour<12?['上午的时光','']
    :rhHour>=12&&rhHour<14?['午后的小憩','']
    :rhHour>=14&&rhHour<18?['下午的安静','']
    :rhHour>=18&&rhHour<21?['灯下的伴侣','']
    :['深夜读者',''];
  const rhDeep=['23','00','01','02','03','04','05'].reduce((s,k)=>s+rhSec(k),0)/3600;
  const rhMorn=['06','07','08','09'].reduce((s,k)=>s+rhSec(k),0)/3600;
  const rhPeakH=Math.round(rhSec(rhPeak)/3600);
  const rhH7=Math.round(rhSec('07')/3600);
  const rhH16=Math.round(rhSec('16')/3600);
  const rhH12=Math.round(rhSec('12')/3600);
  const rhH0=Math.round(rhSec('00')/3600);
  // 24 小时时段：颜色深浅=时长（深夜墨色系 / 白天主题色系）
  const rhHrs=Array.from({length:24},(_,i)=>String(i).padStart(2,'0'));
  const rhDeepH=k=>(+k>=22||+k<=5);
  const rhLvl=k=>{const v=rhSec(k)/3600;return v<=0?0:v<1?1:v<8?2:v<25?3:4;};
  const rhShade=k=>{const L=rhLvl(k);if(!L)return 'transparent';
    if(rhDeepH(k))return ['transparent','color-mix(in srgb,var(--nightseg) 16%,transparent)','color-mix(in srgb,var(--nightseg) 38%,transparent)','color-mix(in srgb,var(--nightseg) 70%,transparent)','var(--nightseg)'][L];
    return ['transparent','var(--hc1)','var(--hc2)','var(--hc3)','var(--accent-d)'][L];};
  // 四段均分时段：每段6小时，各占一个象限（按真实24小时方位）
  const rhSeg=[['晚间 18–24',18,24],['深夜 00–06',0,6],['清晨 06–12',6,12],['白天 12–18',12,18]];
  const segSec=(a,b)=>{let t=0;for(let h=a;h<b;h++)t+=rhSec(String(h).padStart(2,'0'));return t;};
  const rhSegH=rhSeg.map(([lab,a,b])=>Math.round(segSec(a,b)/3600));
  const rhTotal=rhHrs.reduce((t,k)=>t+rhSec(k),0);
  const segShade=sec=>{const p=sec/Math.max(1,rhTotal);return p<.08?'var(--hc1)':p<.2?'var(--hc2)':p<.36?'var(--hc3)':'var(--accent-d)';};
  // 视图1：24 小时水滴花瓣时钟（径向渐变/间隙/细线三角/圆心留白）
  const pcx=180,pcy=132,pr0=18,pr1=98,pnum=113;
  const prot=(x,y,h)=>{const a=(h*15-90)*Math.PI/180;return [pcx+x*Math.cos(a)-y*Math.sin(a),pcy+x*Math.sin(a)+y*Math.cos(a)];};
  const ppolar=(r,h)=>prot(r,0,h);
  /* 细瘦花瓣：根部圆弧不收尖、中段微鼓、外端圆弧；开度受控间隙清晰，花心缩小 */
  const ppetal=(h,rout)=>{
    const rad=d=>d*Math.PI/180;
    const P=(r,dd)=>{const g=rad(h*15-90+dd);return [pcx+r*Math.cos(g),pcy+r*Math.sin(g)];};
    const f=v=>v.toFixed(1),pt=p=>`${f(p[0])},${f(p[1])}`;
    const openDeg=5.3,ctrl=openDeg*1.05,outerA=openDeg*0.62,rootDeg=3.6;
    const R=rout*Math.sin(rad(outerA));
    const r1=pr0+(rout-pr0)*0.30,r2=pr0+(rout-pr0)*0.76;
    const rl=P(pr0,-rootDeg),rr=P(pr0,rootDeg),a=P(rout,-outerA),b=P(rout,outerA);
    const c1=P(r1,-ctrl),c2=P(r2,-ctrl*0.92),c3=P(r2,ctrl*0.92),c4=P(r1,ctrl);
    return `M${pt(rl)} C${pt(c1)} ${pt(c2)} ${pt(a)} `
      +`A${f(R)},${f(R)} 0 0 1 ${pt(b)} C${pt(c3)} ${pt(c4)} ${pt(rr)} `
      +`A${f(pr0)},${f(pr0)} 0 0 0 ${pt(rl)} Z`;
  };
  /* 径向渐变：圆心浅→外缘深（同色系），每档一套，主题色自适应 */
  const GRAD=[['var(--hc1)','color-mix(in srgb,var(--accent) 42%,var(--hc2))'],
              ['color-mix(in srgb,var(--accent) 22%,var(--hc2))','var(--hc3)'],
              ['var(--hc3)','color-mix(in srgb,var(--accent-d) 65%,var(--hc3))'],
              ['color-mix(in srgb,var(--accent) 45%,var(--hc3))','var(--accent-d)']];
  const gradDefs=GRAD.map((g,i)=>`<radialGradient id="npg${i}" gradientUnits="userSpaceOnUse" cx="${pcx}" cy="${pcy}" r="${pr1}"><stop offset="0.30" stop-color="${g[0]}"/><stop offset="1" stop-color="${g[1]}"/></radialGradient>`).join('');
  let petalsBg='',petalsFg='',hourNums='';
  for(let h=0;h<24;h++){
    const key=String(h).padStart(2,'0'),v=rhSec(key);
    const tip=`${h} 点 · 阅读 ${v<=0?'0':(v/3600).toFixed(1)} 小时`;
    petalsBg+=`<path d="${ppetal(h,pr1)}" fill="color-mix(in srgb,var(--accent) 12%,var(--card))"><title>${tip}</title></path>`;
    if(v>0){const len=pr0+(pr1-pr0)*Math.pow(v/rhMax,0.6),lv=rhLvl(key);
      petalsFg+=`<path d="${ppetal(h,len)}" fill="url(#npg${Math.min(3,lv-1)})"><title>${tip}</title></path>`;}
    const [nx,ny]=ppolar(pnum,h);
    hourNums+=`<text class="nr-ph${h===+rhPeak?' peak':''}" x="${nx.toFixed(1)}" y="${(ny+3).toFixed(1)}" text-anchor="middle">${h}</text>`;
  }
  /* 峰值：极小纤细三角，贴最长花瓣顶端外侧，与外圈小时数字拉开距离 */
  const pkAng=(+rhPeak*15-90)*Math.PI/180,[mkx,mky]=ppolar(pr1+4,+rhPeak);
  const th=pr1*0.035;
  const pkTri=[[th*1.5,0],[-th*0.6,-th*0.6],[-th*0.6,th*0.6]].map(([dx,dy])=>`${(mkx+dx*Math.cos(pkAng)-dy*Math.sin(pkAng)).toFixed(1)},${(mky+dx*Math.sin(pkAng)+dy*Math.cos(pkAng)).toFixed(1)}`).join(' ');
  /* 此刻呼应：只作正文小字，不占用花心 */
  const now=new Date(), nowH=now.getHours(), nowM=now.getMinutes();
  const nowKey=String(nowH).padStart(2,'0');
  const nowSec=rhSec(nowKey), nowHint=nowSec<=0?'这个点你几乎不读':nowSec>=rhMax*0.6?'这个点你读得正凶':nowSec>=rhMax*0.25?'这个点你偶尔翻书':'这个点你读得不多';
  const hhmm=String(nowH).padStart(2,'0')+':'+String(nowM).padStart(2,'0');
  const clockView=`<svg class="nr-clock nr-petal" viewBox="0 0 360 264">
    <defs>${gradDefs}</defs>
    <circle cx="${pcx}" cy="${pcy}" r="${pr0-3}" fill="var(--card)"/>
    ${petalsBg}${petalsFg}
    ${hourNums}
    <polygon points="${pkTri}" fill="none" stroke="var(--accent-d)" stroke-width="1"/>
  </svg>`;
  const segIco=['🌆','🌙','🌅','☀️'];
  const quadRow=`<div class="nr-quad">${rhSeg.map(([lab],i)=>`<div class="nr-q"><span>${segIco[i]} ${lab}</span><b>${rhSegH[i]}<small>h</small></b></div>`).join('')}</div>`;
  const rhH13=Math.round(rhSec('13')/3600);
  const textH=Math.round((RH.textSec||0)/3600), listenH=Math.round((RH.listenSec||0)/3600);
  const textPct=Math.round((RH.textSec||0)/Math.max(1,RH.totalSec||1)*100);
  const audios=ALL.filter(b=>b&&b.audio).sort((a,b)=>{
    if(a.audio.finished!==b.audio.finished) return a.audio.finished?1:-1; // 在听的排最前，避开右下浮猫且突出"正在听"
    return (b.audio.listenTime||0)-(a.audio.listenTime||0);
  });
  const audioDone=audios.filter(b=>b.audio.finished).length;
  const audioRows=audios.map(b=>{
    const a=b.audio;
    const ep=a.ep!=null?a.ep:(a.trackId?parseInt(a.trackId.split('_').pop(),10):0);
    const pct=a.finished?100:Math.max(0,Math.min(100,Math.round(ep/Math.max(1,a.tracks)*100)));
    const mask=a.finished?'':`<div class="nr-mask" style="height:${pct}%"><span>听到 ${pct}%</span></div>`;
    return `<div class="nr-bk"><div class="nr-bkwrap">${coverHTML(b,'au-cover','')}${mask}</div><div class="nr-bknm">${esc(b.t.slice(0,5))}</div></div>`;
  }).join('');
  /* 愿望 vs 现实：同一批真实分类数据，5 种呈现（A 雷达优化 / B 对比条 / C 哑铃 / D 双环玫瑰 / E 档案卡） */
  const radarDiff=CATS.map((c,i)=>({c,d:readV[i]-shelfV[i]})).sort((a,b)=>b.d-a.d);
  const up=radarDiff.filter(x=>x.d>0).slice(0,2);
  const down=radarDiff.filter(x=>x.d<0).slice(-2).reverse();
  const radarNote=[];
  if(up.length) radarNote.push(`真正读下去的，是<b class="rn-em">${up.map(x=>x.c).join('、')}</b>——比书架里的比例多读了 ${up.map(x=>`${x.c} ${x.d} 本`).join('、')}。`);
  if(down.length) radarNote.push(`而<b class="rn-em">${down.map(x=>x.c).join('、')}</b>攒在架上却很少翻开，各有 ${down.map(x=>Math.abs(x.d)).join('、')} 本的落差。`);
  const radarNoteHtml=radarNote.length?radarNote.join('<br>'):'你的阅读口味和书架几乎重合——攒什么，就真的读什么。';
  const rmx=mx;
  /* A · 花瓣雷达：平方根刻度让小类也撑开、平滑曲线代替尖角折线，数字标在点上 */
  const srmx=Math.sqrt(rmx);
  const RFILL=typeof window.RADAR_FILL==='number'?window.RADAR_FILL:0;  /* 小值视觉底线：0=真实比例，0.32=让 1 本也撑开 */
  const aPt=(i,v)=>insPt(i,(RFILL+(1-RFILL)*Math.sqrt(v)/srmx)*srmx,92,srmx);
  const smoothPath=pts=>{ const n=pts.length; if(n<3)return '';
    let d='M'+pts[0][0].toFixed(1)+' '+pts[0][1].toFixed(1);
    for(let i=0;i<n;i++){ const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];
      const c1x=p1[0]+(p2[0]-p0[0])/6,c1y=p1[1]+(p2[1]-p0[1])/6;
      const c2x=p2[0]-(p3[0]-p1[0])/6,c2y=p2[1]-(p3[1]-p1[1])/6;
      d+=' C'+c1x.toFixed(1)+' '+c1y.toFixed(1)+' '+c2x.toFixed(1)+' '+c2y.toFixed(1)+' '+p2[0].toFixed(1)+' '+p2[1].toFixed(1);
    } return d+'Z'; };
  let rings='';
  [1/3,2/3,1].forEach(k=>{ const ps=CATS.map((_,i)=>insPt(i,srmx*k,92,srmx).map(v=>v.toFixed(1)).join(',')).join(' ');
    rings+=`<polygon points="${ps}" fill="none" style="stroke:var(--line)" stroke-width="0.6"/>`; });
  const spokes=CATS.map((_,i)=>{ const [x,y]=insPt(i,srmx,92,srmx); return `<line x1="92" y1="92" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" style="stroke:var(--line)" stroke-width="0.6"/>`; }).join('');
  /* 六个角的类别顺序可调（数据不变，只换谁站在哪个角）；预览里用 RADAR_ORDER 对比 */
  const ORD=Array.isArray(window.RADAR_ORDER)?window.RADAR_ORDER:CATS.map((_,i)=>i);
  const oCats=ORD.map(k=>CATS[k]), oRead=ORD.map(k=>readV[k]), oShelf=ORD.map(k=>shelfV[k]);
  const labs=oCats.map((c,i)=>{ const [x,y]=insPt(i,srmx,92,srmx); const dx=x<85?-10:x>99?10:0, dy=y>92?16:-8;
    return `<text x="${(x+dx).toFixed(1)}" y="${(y+dy).toFixed(1)}" text-anchor="middle" font-size="11" style="fill:var(--ink2)">${esc(c)}</text>`; }).join('');
  const shelfPath=smoothPath(oCats.map((_,i)=>aPt(i,oShelf[i])));
  const readPath=smoothPath(oCats.map((_,i)=>aPt(i,oRead[i])));
  const dots=oRead.map((v,i)=>{ const [x,y]=aPt(i,v);
    const a=-Math.PI/2+i*Math.PI/3, ux=Math.cos(a), uy=Math.sin(a);
    const ratio=Math.sqrt(v)/srmx, sign=ratio>0.75?-1:1;  /* 靠外的点数字往内挪，避免撞类目名 */
    const lx=x+ux*11*sign, ly=y+uy*11*sign+(uy>0.5?4:uy<-0.5?-2:3);
    const anchor=ux>0.3?'start':ux<-0.3?'end':'middle';
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" style="fill:var(--accent-d);stroke:var(--paper)" stroke-width="1"/>`+
      `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-size="10.5" style="fill:var(--accent-d);font-weight:600;paint-order:stroke;stroke:var(--paper);stroke-width:3px;stroke-linejoin:round">${v} 本</text>`; }).join('');
  const radarA=`<svg viewBox="0 0 184 184" width="100%" style="display:block">${rings}${spokes}<path d="${shelfPath}" fill="none" style="stroke:var(--faint)" stroke-width="1.4" stroke-dasharray="4 3"/><path d="${readPath}" style="fill:var(--accent);fill-opacity:.32;stroke:var(--accent-d)" stroke-width="1.8" stroke-linejoin="round"/>${dots}${labs}</svg><div class="rv-lg"><span><i class="sh"></i>书架折算</span><span><i class="rd"></i>已读</span></div><div class="rv-scale">花瓣按平方根刻度画${RFILL?`，小类做了视觉撑开`:''}；数字是真实本数。</div>`;
  /* B · 对比条：每类两根水平条，灰=书架、accent=已读，右标真实本数 */
  const radarB=`<div class="rv-bars">${CATS.map((c,i)=>`<div class="rvb-row"><span class="rvb-k">${esc(c)}</span><span class="rvb-bar"><i class="rvb-sh" style="width:${(shelfV[i]/rmx*100).toFixed(1)}%"></i><i class="rvb-rd" style="width:${(readV[i]/rmx*100).toFixed(1)}%"></i></span><span class="rvb-v">${readV[i]}<em>/${shelfV[i]}</em></span></div>`).join('')}</div><div class="rv-lg"><span><i class="sh"></i>书架折算</span><span><i class="rd"></i>已读</span></div>`;
  /* C · 哑铃：每类一条线连起书架点与已读点，右标真实差值 */
  const radarC=`<div class="rv-dumb-hd">灰点是书架、深色点是已读，两点离得越远、差得越多。数字已经写在右边，不用算。</div><div class="rv-dumb">${CATS.map((c,i)=>{const d=readV[i]-shelfV[i],x1=shelfV[i]/rmx*100,x2=readV[i]/rmx*100;return `<div class="rvd-row"><span class="rvd-k">${esc(c)}</span><span class="rvd-track"><i style="left:${Math.min(x1,x2)}%;width:${Math.abs(x2-x1)}%"></i><b class="sh" style="left:${x1}%"></b><b class="rd" style="left:${x2}%"></b></span><span class="rvd-v"><b>${readV[i]}<em> / ${shelfV[i]}</em></b><i class="${d>0?'up':d<0?'down':''}">${d>0?'多读 '+d:d<0?'少读 '+(-d):'持平'}</i></span></div>`;}).join('')}</div><div class="rv-lg"><span><i class="sh rnd"></i>书架折算</span><span><i class="rd rnd"></i>已读</span></div>`;
  /* D · 双环玫瑰：外环书架、内环已读，6 扇区半径按真实值 */
  const cx0=100,cy0=100;
  const wedge=(v,i,rBase,rSpan,inner)=>{const a0=-Math.PI/2+i*Math.PI/3-Math.PI/6,a1=a0+Math.PI/3,R=rBase+v/rmx*rSpan;
    const pt=(ang,rad)=>`${(cx0+rad*Math.cos(ang)).toFixed(1)} ${(cy0+rad*Math.sin(ang)).toFixed(1)}`;
    const fill=inner?'var(--accent-d)':'var(--faint)',op=inner?'.55':'.3',stroke=inner?'var(--accent-d)':'var(--ink2)';
    return `<path d="M${pt(a0,rBase)} L${pt(a0,R)} A${R.toFixed(1)} ${R.toFixed(1)} 0 0 1 ${pt(a1,R)} L${pt(a1,rBase)} A${rBase.toFixed(1)} ${rBase.toFixed(1)} 0 0 0 ${pt(a0,rBase)} Z" style="fill:${fill};fill-opacity:${op};stroke:${stroke}" stroke-width=".7"/>`;};
  const roseOut=CATS.map((c,i)=>wedge(shelfV[i],i,40,40,false)).join('');
  const roseIn=CATS.map((c,i)=>wedge(readV[i],i,8,28,true)).join('');
  const roseLabs=CATS.map((c,i)=>{const a=-Math.PI/2+i*Math.PI/3;return `<text x="${(cx0+90*Math.cos(a)).toFixed(1)}" y="${(cy0+90*Math.sin(a)+4).toFixed(1)}" text-anchor="middle" font-size="10.5" style="fill:var(--ink2)">${esc(c)}</text>`;}).join('');
  const radarD=`<svg viewBox="0 0 200 200" width="100%" style="display:block">${roseOut}${roseIn}${roseLabs}</svg><div class="rv-lg"><span><i class="sh"></i>外圈·书架</span><span><i class="rd"></i>内圈·已读</span></div>`;
  /* E · 分类档案卡：每类一张小卡，读了多少 / 架上多少 / 差值 */
  const radarE=`<div class="rv-cards">${CATS.map((c,i)=>{const d=readV[i]-shelfV[i];return `<div class="rve-card"><div class="rve-k">${esc(c)}</div><div class="rve-n"><b>${readV[i]}</b><span>已读 · 架上 ${shelfV[i]}</span></div><div class="rve-d ${d>0?'up':d<0?'down':''}">${d>0?'多读 '+d:d<0?'少读 '+(-d):'持平'}</div></div>`;}).join('')}</div>`;
  /* F · 水波图：一排六个水球，水位=已读本数，球内虚线=书架折算，轻波荡漾 */
  const waveD=(topY,amp,phase)=>{ let d='M0 '+topY.toFixed(1);
    for(let x=0;x<=128;x+=4) d+=' L'+x+' '+(topY+Math.sin(x/64*Math.PI*2+phase)*amp).toFixed(1);
    return d+' L128 66 L0 66 Z'; };
  const radarF=`<div class="rvf-row">${CATS.map((c,i)=>{
    const lv=0.28+0.72*Math.sqrt(readV[i]/rmx), topY=(1-lv)*64;
    const sl=0.28+0.72*Math.sqrt(shelfV[i]/rmx), sy=(1-sl)*64;
    return `<div class="rvf-item"><div class="rvf-ball"><svg viewBox="0 0 64 64">
      <defs><clipPath id="wv${i}"><circle cx="32" cy="32" r="29"/></clipPath></defs>
      <circle cx="32" cy="32" r="29" fill="var(--soft)"/>
      <g clip-path="url(#wv${i})"><path class="rvf-wave2" d="${waveD(topY+2,1.6,Math.PI)}" style="fill:var(--accent)" fill-opacity=".4"/><path class="rvf-wave1" d="${waveD(topY,2.2,0)}" style="fill:var(--accent)"/></g>
      <line x1="3" y1="${sy.toFixed(1)}" x2="61" y2="${sy.toFixed(1)}" style="stroke:var(--ink2)" stroke-width="1" stroke-dasharray="2.5 2" clip-path="url(#wv${i})"/>
      <circle cx="32" cy="32" r="29" fill="none" style="stroke:var(--line)" stroke-width=".8"/>
    </svg><span class="rvf-num">${readV[i]}</span></div><div class="rvf-k">${esc(c)}</div><div class="rvf-sub">架上 ${shelfV[i]}</div></div>`; }).join('')}</div><div class="rv-lg"><span><i class="rd" style="height:8px;width:8px;border-radius:50%"></i>水面=已读</span><span><i class="sh" style="height:0;border-top:1px dashed var(--ink2);width:14px"></i>虚线=书架</span></div><div class="rv-scale">水面越高读得越多，虚线是架上折算的位置；水面下数字是真实本数。</div>`;
  /* G · 水位槽：横向水槽，水位=已读，虚线=书架折算，数字挪到槽外右侧不再被波纹切断 */
  const radarG=`<div class="rvg-wave">${CATS.map((c,i)=>{
    const lv=.10+.90*Math.sqrt(readV[i]/rmx), topY=(1-lv)*58;
    const sl=.10+.90*Math.sqrt(shelfV[i]/rmx), sy=(1-sl)*58;
    return `<div class="rvg-row"><span class="rvg-k">${esc(c)}</span>`+
      `<span class="rvg-tank"><svg viewBox="0 0 128 64" preserveAspectRatio="none">`+
      `<defs><clipPath id="tg${i}"><rect x="0" y="0" width="128" height="64" rx="8"/></clipPath></defs>`+
      `<g clip-path="url(#tg${i})"><rect x="0" y="0" width="128" height="64" fill="var(--soft)"/>`+
      `<g class="rvg-w2"><path d="${waveD(topY+2,1.6,Math.PI)}" style="fill:var(--accent)" fill-opacity=".5"/></g>`+
      `<g class="rvg-w1"><path d="${waveD(topY,2.2,0)}" style="fill:var(--accent-d)"/></g>`+
      `<line x1="0" y1="${sy.toFixed(1)}" x2="128" y2="${sy.toFixed(1)}" style="stroke:var(--paper)" stroke-width="1.6" stroke-dasharray="4 4" opacity=".9"/></g></svg></span>`+
      `<span class="rvg-v">${readV[i]}<em>架上 ${shelfV[i]}</em></span></div>`; }).join('')}</div>`+
    `<div class="rv-lg"><span><i class="rd"></i>水位=已读</span><span><i class="sh" style="height:0;border-top:1px dashed var(--ink2);width:14px"></i>虚线=书架</span></div>`;
  /* H · 玻璃水球：球放大、描边+高光，数字移到球下方 */
  const radarH=`<div class="rvh-row">${CATS.map((c,i)=>{
    const lv=.14+.86*Math.sqrt(readV[i]/rmx), topY=(1-lv)*60;
    const sl=.14+.86*Math.sqrt(shelfV[i]/rmx), sy=(1-sl)*60;
    return `<div class="rvh-it"><div class="rvh-ball"><svg viewBox="0 0 64 64">`+
      `<defs><clipPath id="th${i}"><circle cx="32" cy="32" r="29"/></clipPath></defs>`+
      `<circle cx="32" cy="32" r="29" fill="var(--soft)"/>`+
      `<g clip-path="url(#th${i})"><g class="rvh-w2"><path d="${waveD(topY+2,1.8,Math.PI)}" style="fill:var(--accent)" fill-opacity=".55"/></g>`+
      `<g class="rvh-w1"><path d="${waveD(topY,2.4,0)}" style="fill:var(--accent-d)"/></g>`+
      `<line x1="2" y1="${sy.toFixed(1)}" x2="62" y2="${sy.toFixed(1)}" style="stroke:var(--paper)" stroke-width="1.4" stroke-dasharray="3 3" opacity=".9"/></g>`+
      `<circle cx="32" cy="32" r="29" fill="none" style="stroke:var(--line)" stroke-width=".8"/>`+
      `<path d="M14.5 19 A25 25 0 0 1 42 11.5" fill="none" stroke="var(--paper)" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>`+
      `</svg></div><div class="rvh-n">${readV[i]}</div><div class="rvh-k">${esc(c)}</div><div class="rvh-s">架上 ${shelfV[i]}</div></div>`; }).join('')}</div>`+
    `<div class="rv-lg"><span><i class="rd"></i>水位=已读</span><span><i class="sh" style="height:0;border-top:1px dashed var(--ink2);width:14px"></i>虚线=书架</span></div>`;
  /* I · 涟漪：同心水波，中心水点半径随已读数；外圈淡环=书架折算 */
  const radarI=`<div class="rvi-row">${CATS.map((c,i)=>{
    const rr=4+8*Math.sqrt(readV[i]/rmx), sr=4+8*Math.sqrt(shelfV[i]/rmx);
    return `<div class="rvi-it"><svg viewBox="0 0 64 64">`+
      `<circle cx="32" cy="32" r="30" fill="var(--soft)"/>`+
      `<circle class="rvi-rip" cx="32" cy="32" r="17" fill="none" style="stroke:var(--accent);stroke-width:1.3;animation-delay:${(i*.35).toFixed(2)}s"/>`+
      `<circle class="rvi-rip" cx="32" cy="32" r="24" fill="none" style="stroke:var(--accent);stroke-width:1;animation-delay:${(i*.35+.55).toFixed(2)}s"/>`+
      `<circle cx="32" cy="32" r="${sr.toFixed(1)}" fill="none" style="stroke:var(--ink2)" stroke-width="1" stroke-dasharray="2.5 2.5" opacity=".75"/>`+
      `<circle cx="32" cy="32" r="${rr.toFixed(1)}" style="fill:var(--accent-d)"/>`+
      `</svg><div class="rvi-n">${readV[i]}</div><div class="rvi-k">${esc(c)}</div><div class="rvi-s">架上 ${shelfV[i]}</div></div>`; }).join('')}</div>`+
    `<div class="rv-lg"><span><i class="rd rnd"></i>水点=已读</span><span><i class="sh rnd"></i>虚环=书架</span></div>`+
    `<div class="rv-scale">涟漪越大、水点越饱满，读得越多；虚环是书架折算位置。</div>`;
  /* J · 连绵水波：一整片海，六个波峰对应六类，实线=已读、虚线=书架 */
  const seaX=i=>40+i*56, seaY=v=>100-76*Math.sqrt(v/rmx);
  const seaPts=arr=>arr.map((v,i)=>[seaX(i),seaY(v)]);
  const seaSmooth=arr=>{const p=seaPts(arr);if(p.length<2)return'';
    let d='M'+p[0][0].toFixed(1)+' '+p[0][1].toFixed(1);
    for(let i=0;i<p.length-1;i++){const p0=p[i-1]||p[i],p1=p[i],p2=p[i+1],p3=p[i+2]||p2;
      const c1x=p1[0]+(p2[0]-p0[0])/6,c1y=p1[1]+(p2[1]-p0[1])/6,c2x=p2[0]-(p3[0]-p1[0])/6,c2y=p2[1]-(p3[1]-p1[1])/6;
      d+=' C'+c1x.toFixed(1)+' '+c1y.toFixed(1)+' '+c2x.toFixed(1)+' '+c2y.toFixed(1)+' '+p2[0].toFixed(1)+' '+p2[1].toFixed(1);
    } return d;};
  const seaRead=seaSmooth(readV), seaShelf=seaSmooth(shelfV);
  const radarJ=`<div class="rvj-sea"><svg viewBox="0 0 360 122" width="100%" style="display:block">`+
    `<rect x="0" y="0" width="360" height="122" rx="10" fill="var(--soft)"/>`+
    `<path d="${seaRead} L320 108 L40 108 Z" style="fill:var(--accent)" fill-opacity=".38"/>`+
    `<path d="${seaRead}" fill="none" style="stroke:var(--accent-d)" stroke-width="2.4" stroke-linecap="round"/>`+
    `<path d="${seaShelf}" fill="none" style="stroke:var(--ink2)" stroke-width="1.4" stroke-dasharray="4 3" opacity=".85"/>`+
    CATS.map((c,i)=>{const x=seaX(i),y=seaY(readV[i]);return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" style="fill:var(--accent-d);stroke:var(--paper)" stroke-width="1.4"/>`+
      `<text x="${x.toFixed(1)}" y="${(y-8).toFixed(1)}" text-anchor="middle" font-size="13" style="fill:var(--accent-d);font-weight:600">${readV[i]}</text>`+
      `<text x="${x.toFixed(1)}" y="99" text-anchor="middle" font-size="12" style="fill:var(--ink2)">${esc(c)}</text>`;}).join('')+
    `</svg></div><div class="rv-lg"><span><i class="rd"></i>波峰=已读</span><span><i class="sh" style="height:0;border-top:1px dashed var(--ink2);width:14px"></i>虚线=书架</span></div>`+
    `<div class="rv-scale">六类连成一片海——浪头最高的是你真正读进去的那类，波峰上的数字是真实本数。</div>`;
  const radarViews=`<div class="rv rv-a">${radarA}</div><div class="rv rv-b">${radarB}</div><div class="rv rv-c">${radarC}</div><div class="rv rv-d">${radarD}</div><div class="rv rv-e">${radarE}</div><div class="rv rv-f">${radarF}</div><div class="rv rv-g">${radarG}</div><div class="rv rv-h">${radarH}</div><div class="rv rv-i">${radarI}</div><div class="rv rv-j">${radarJ}</div>`;
  /* 评分分布：分段横条（占满卡片宽度，颜色越深评价越高） */
  const WFC={'夯':'var(--accent-d)','顶级':'var(--accent)','人上人':'var(--hc3)','NPC':'var(--hc1)'};
  const segTotal=WF.reduce((s,[,v])=>s+v,0)||1;
  const segBar=`<div class="score-segbar">${WF.map(([r,v])=>`<i style="flex:${v};background:${WFC[r]}" role="button" tabindex="0" aria-label="查看${r}的${v}本书" onclick="openScoreDrawer('${r}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openScoreDrawer('${r}')}"></i>`).join('')}</div><div class="score-scale">${WF.map(([r,v])=>`<span style="flex:${v}">${v}</span>`).join('')}</div>`;
  const topRank=WF.slice().sort((a,b)=>b[1]-a[1])[0];
  /* 12-17 文案重写（资深编辑口吻）：不复述图上的数字，讲出打分习惯背后的判断。
     segTotal=已评本数，RANKS[0]='夯'为最高档，rv 为各档本数，均实时计算。 */
  const topTier=rv['夯']||0;
  const waffle=segBar+`<div class="score-hint">从左到右：评价由高到低 · 点色块看是哪几本 →</div><div class="ins-lgrow" style="justify-content:center">${WF.map(([r,v])=>`<span class="ins-lg"><i style="background:${WFC[r]}"></i>${r} <b>${v}</b></span>`).join('')}</div>`;
  /* 手绘卡要用同一份数据：时段、评分、速度，全部挂出来，避免另算一套口径 */
  window.__MC_INS__={hours:(RH.hours||{}),peak:rhPeak,ranks:WF.slice(),often:starOften,love:starLove,
    median:_spd.median,n:_spd.n,p25:_spd.p25,p75:_spd.p75,detail:_spd.detail||[],
    apSpd:_apSpd,apMax:_apMax,
    /* 性格坐标：总图一份 + 按胃口四份，各带自己的真实范围，手绘方格纸直接用 */
    qc:qcData()};
  /* 每月读完几本：全部用 BOOK_FINISH 的真实日期，按当前年，给手绘棒棒糖 / 天际线用 */
  window.__MC_BM__=(()=>{ const yr=new Date().getFullYear(), out=new Array(12).fill(0);
    ALL.forEach(b=>{ const ts=(BOOK_FINISH||{})[b&&b.t]; if(!ts) return;
      const d=new Date(ts*1000); if(d.getFullYear()===yr) out[d.getMonth()]++; });
    return out; })();
  /* 12-11：这两张（棒棒糖 / 天际线）只作节奏小图，不承担分析口径。
     每月本数已有分段柱状图、书堆已讲厚度，这里不另算字数，避免同一件事说三遍。 */
  /* 划线密度（12-11 新增）：一份数据，两个口径——
     按月看条数（配当月读完本数，摊成「每本几条」）；按书看条数与每小时条数，双榜对照。 */
  window.__MC_MARKM__=(()=>{ const bym={};
    CAT_QUOTES.forEach(x=>{ const m=x&&x.m; if(!(m>0)) return; bym[m]=(bym[m]||0)+1; });
    return Object.keys(bym).map(Number).sort((a,b)=>a-b)
      .map(m=>({m, q:bym[m], bks:(window.__MC_BM__||[])[m-1]||0})); })();
  /* 一本书的旅程（12-11 第二批）：逐日真实分钟数，挑出三种读法的极端样本。
     一口气=天数≤3 里单日读得最久的那本；慢炖=在读天数最多的那本；分分合合=跨度最长但天数不多的那本。
     全部现算，书名不写死；横轴=从第一次翻到最后一次过了多少天，纵轴=那天真读了多少分钟。 */
  window.__MC_JOURNEY__=(()=>{
    const raw=((window.__BUNDLE__||{})['book_daily_full.json']||{}).books||{};
    const rows=[];
    Object.keys(raw).forEach(k=>{
      const v=raw[k]||{}, d=v.daily||[];
      if(d.length<1) return;
      const pts=d.map(x=>[x[0],(x[1]||0)/60]).filter(x=>x[1]>0);
      if(!pts.length) return;
      const t0=Date.parse(pts[0][0]+'T00:00:00'), t1=Date.parse(pts[pts.length-1][0]+'T00:00:00');
      const span=Math.round((t1-t0)/86400000)+1;
      rows.push({t:v.t||k, daily:pts, span,
                 n:pts.length, max:Math.max.apply(null,pts.map(p=>p[1])),
                 tot:pts.reduce((s,p)=>s+p[1],0)});
    });
    if(!rows.length) return null;
    /* 把每天折成「第几天」，再算三种读法的极端样本 */
    rows.forEach(r=>{ const t0=Date.parse(r.daily[0][0]+'T00:00:00');
      r.days=r.daily.map(p=>[Math.round((Date.parse(p[0]+'T00:00:00')-t0)/86400000), p[1]]); });
    const roar=rows.filter(r=>r.n<=3).sort((a,b)=>b.max-a.max)[0];
    const stew=rows.slice().sort((a,b)=>b.n-a.n)[0];
    const mix=rows.filter(r=>r.n<=30&&r!==stew).sort((a,b)=>b.span-a.span)[0];
    const pick=[];
    const add=(r,mode)=>{ if(r&&!pick.some(x=>x.t===r.t)) pick.push({mode,t:r.t,days:r.days,span:r.span,n:r.n,max:r.max,tot:r.tot}); };
    add(roar,'连着读'); add(stew,'摊开读'); add(mix,'断了又续');
    rows.slice().sort((a,b)=>b.span-a.span).forEach(r=>{ if(pick.length<3) add(r,'断了又续'); });
    rows.slice().sort((a,b)=>b.n-a.n).forEach(r=>{ if(pick.length<3) add(r,'摊开读'); });
    /* 全部有逐日记录的书的跨度中位数：三个极端样本要有个参照，不然读者不知道 105 天算长还是短 */
    const sp=rows.map(r=>r.span).sort((a,b)=>a-b);
    const med=sp.length? (sp.length%2 ? sp[(sp.length-1)/2] : Math.round((sp[sp.length/2-1]+sp[sp.length/2])/2)) : 0;
    return {rows:pick, med, cnt:rows.length, maxMin:Math.max.apply(null,pick.map(p=>p.max)), maxSpan:Math.max.apply(null,pick.map(p=>p.span))};
  })();
  /* 作者花盘：四种胃口下各有哪些作者、各占几本多少字，全部现算 */
  window.__MC_AUTH__=(()=>{
    const G4=['甜点','菜肴','主食','酒饮'];
    const segs=G4.map(g=>{
      const mp={};
      read.filter(b=>(b.g||'其他')===g).forEach(b=>{ const a=cleanAuthor(b.a); if(!a) return;
        (mp[a]=mp[a]||{a,n:0,w:0}); mp[a].n++; mp[a].w+=(b.w||0); });
      return {g,authors:Object.values(mp).sort((x,y)=>y.n-x.n||y.w-x.w).slice(0,6)};
    });
    return {segs,total:read.length,authors:Object.keys(aBooks).length};
  })();
  /* 作者引力 */
  const lol=[['已收服',topA,`${ca[topA]||0} / ${topATotal} 本`,'var(--accent-d)',ca[topA]||0]]
    .concat(pit.map(a=>['坑底未动',a,`${sa[a]} 本在架`,'var(--faint)',sa[a]]));
  const lolRows=lol.map(([tag,name,note,col,val])=>{ const w=Math.max(6,Math.round(val/8*66));
    return `<div class="ins-lr"><span class="ins-ltag">${tag}</span><span class="ins-ln">${cleanA(name)}</span><svg viewBox="0 0 70 12" width="70" height="12" style="flex:none"><line x1="0" y1="6" x2="${w}" y2="6" style="stroke:${col}" stroke-width="2.5" stroke-linecap="round"/><circle cx="${w}" cy="6" r="4" style="fill:${col}"/></svg><span class="ins-lv" style="color:${col}">${note}</span></div>`; }).join('');
  /* 胃口光谱 */
  const GORDER=['甜点','菜肴','主食','酒饮'];
  const GC={'甜点':'var(--accent-d)','菜肴':'var(--accent)','主食':'var(--line)','酒饮':'var(--soft)'};
  const gTotal=GORDER.reduce((s,k)=>s+(gs[k]||0),0)||1;
  const sweetBar=`<div class="ins-bigrow"><b class="ins-huge">${sweetPct}<i>%</i></b><span class="ins-bignote">甜点胃口<br>${gs['甜点']||0} / ${gTotal} 本</span></div><div class="ins-sbar">${GORDER.filter(k=>gs[k]).map(k=>`<i style="flex:${gs[k]};background:${GC[k]}"></i>`).join('')}</div><div class="ins-lgrow">${GORDER.map(k=>`<span class="ins-lg"><i style="background:${GC[k]}"></i>${k} <b>${gs[k]||0}</b></span>`).join('')}</div>`;
  /* ---- 划线语义洞察：全部由 CAT_QUOTES 现算，数字不写死 ---- */
  const Q=CAT_QUOTES||[];
  const qText=Q.map(x=>x.t||'').join('\n');
  const qBooks=new Set(Q.map(x=>x.b).filter(Boolean)).size;
  const countW=ws=>[...new Set(ws)].reduce((s,w)=>s+(qText.split(w).length-1),0);
  const THEMES=[
    ['孤独与自我',['孤独','自己','自我','内心','真实','灵魂','分离','独自','存在','迷失'],'var(--accent-d)'],
    ['当下与夏日',['夏天','阳光','光','此刻','当下','活着','生活','幸福','喜悦','感官','自由'],'var(--accent)'],
    ['痛苦与坚韧',['痛苦','苦难','坚韧','勇气','坚强','绝望','坚持','折磨','伤','挣扎','熬','信念'],'var(--accent-d)'],
    ['命运与时代',['历史','时代','命运','战争','权力','天下','国家','王朝','政治','制度','革命'],'var(--accent)'],
    ['家庭与羁绊',['家','母亲','父亲','孩子','家人','亲人','妈妈','女儿','儿子'],'var(--accent)'],
    ['内心的和解',['接纳','改变','成长','和解','放下','宽恕','平静','治愈','疗愈','原谅'],'var(--accent)']
  ].map(([n,ws,c])=>[n,countW(ws),c]).sort((a,b)=>b[1]-a[1]);
  const MAXV=Math.max(1,...THEMES.map(t=>t[1]));
  /* 集中度 = 1 - 归一化熵，越接近 100 越钻在少数主题里 */
  const sumV=THEMES.reduce((s,t)=>s+t[1],0)||1;
  const ent=-THEMES.reduce((s,t)=>{const p=t[1]/sumV;return s+(p>0?p*Math.log(p):0);},0);
  const focus=Math.round((1-ent/Math.log(Math.max(2,THEMES.length)))*100);
  /* 词云：候选词从真实划线词频现算并排序（新划线进来会自己改词、改大小），不写死「世界最大」 */
  const KW=KW_WORDS;
  const wc=KW.map(w=>[w,countW([w])]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  const wcMax=Math.max(1,...wc.map(x=>x[1]));
  /* 手绘词云卡要同一份词表：直接挂出来，避免另算一套口径 */
  if(window.__MC_INS__) window.__MC_INS__.cloud=wc.slice(0,24);
  /* ===== 洞察新章：全部从 CAT_QUOTES + books.n + ratings 现算，不写死任何数字 =====
     打卡地图：点亮国家 + 本数由 renderMap 画；点国家时抽屉里显示该国划线高频词（nationQuoteSummary）。
     作者欠账：架上未读按作者聚集，与已读作者回头形成对照。 */
  /* 词频文字挪到词云卡，跟它解释的词待在一起，不再占「书读你」的位置 */
  /* 12-17 文案重写：不报词频，讲划线落在哪里这件事 */
  const topWordsLine=`划得最多的三个词是<b>「${esc(wc[0]?wc[0][0]:'—')}」「${esc(wc[1]?wc[1][0]:'—')}」「${esc(wc[2]?wc[2][0]:'—')}」</b>。人家的故事里，你总在找自己的影子。`;
  const cLight=countW(['光']), cPain=countW(['痛苦']);
  const lightLine=cLight>=cPain
    ? `你划下「痛苦」${cPain} 次，也划下「光」${cLight} 次——<b>光比痛苦还多 ${cLight-cPain} 次</b>。这不是自我安慰，是你真的相信：看清了世界的难，还能笑着往前走的人，才算厉害。`
    : `你划下「痛苦」${cPain} 次，也划下「光」${cLight} 次——<b>痛苦比光还多 ${cPain-cLight} 次</b>。但你没有停在原地，仍在书页里一遍遍找出口。`;
  /* 词云：同心环布局——最高频居中，逐环外扩，与副标题「越靠中心，笔记越密」自洽。
     旋转归零便于阅读；环间留白避免压字；词数上限 24。 */
  const cloud=wc.slice(0,24).map(([w,n],i)=>{
    const fs=(13+Math.round(n/wcMax*16))+'px';
    let x=50,y=48;
    if(i>0){
      let ring,inRing,count;
      if(i<=6){ ring=1; inRing=i-1; count=6; }
      else if(i<=14){ ring=2; inRing=i-7; count=8; }
      else { ring=3; inRing=i-15; count=9; }
      const R=[0,17,31,44][ring];
      const ang=(inRing/count)*2*Math.PI+(ring%2?0.32:0);
      x=50+R*Math.cos(ang)*1.16;
      y=48+R*Math.sin(ang)*0.95;
    }
    const rot=0;
    const dur=(3.6+((i*7)%5)*0.55).toFixed(2), del=(-((i*11)%9)*0.4).toFixed(2);
    return `<span style="--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--fs:${fs};--rot:${rot}deg;--dur:${dur}s;--del:${del}s" onclick="openWordDrawer('${esc(w)}')" title="点开看「${esc(w)}」住过的完整句子 · 划下 ${n} 次">${esc(w)}</span>`;
  }).join('');
  /* 阅读人格：四维各由真实数据映射，并给出看得懂的理由；不是心理测评 */
  const theme=n=>{const t=THEMES.find(x=>x[0]===n);return t?t[1]:0;};
  const inner=theme('孤独与自我')+theme('内心的和解'), outer=theme('命运与时代')+theme('家庭与羁绊');
  const idea=(rc['哲学宗教']||0)+(rc['历史']||0), life=(rc['文学']||0)+(rc['精品小说']||0);
  const feelN=['爱','家','幸福','希望','光','温暖','温柔','心','喜欢','美好','快乐','眼泪','梦想'].reduce((s,w)=>s+countW([w]),0);
  const thinkN=['时代','历史','命运','权力','制度','战争','政治','真相','逻辑','思想','社会','规则','国家'].reduce((s,w)=>s+countW([w]),0);
  const h1=Object.keys(DAILY).filter(k=>k<'2026-07-01'&&DAILY[k]>0).length;
  const h2=Object.keys(DAILY).filter(k=>k>='2026-07-01'&&DAILY[k]>0).length;
  const pct=(a,b)=>Math.round(a/Math.max(1,a+b)*100);
  /* 书内容证据：从真实书目、记得最深的人物、月度关键词里现取，零 AI、随数据增长 */
  const subCat={}; read.forEach(b=>{ if(b.cat) subCat[b.cat]=(subCat[b.cat]||0)+1; });
  const nForeign=subCat['文学-外国文学']||0, nFemale=subCat['精品小说-女性小说']||0;
  const people=(_meetData&&_meetData.people)||[];
  const themeN=t=>people.filter(p=>p.theme===t).length;
  const nStruggle=themeN('struggle'), nGrit=themeN('endure')+themeN('forward');
  const mKeys=MONTHLY.map(m=>(m.keywords||[])[0]).filter(Boolean);
  const mFirst=mKeys[0]||'', mLast=mKeys[mKeys.length-1]||'';
  const fourSeason=read.filter(b=>b.s==='四季皆宜').length, summer=read.filter(b=>b.s==='夏').length;
  /* 每维：[字母, 维度, 百分比, 数据理由, 书证] —— 判定不变，两段分行显示 */
  const dims=[];
  dims.push(pct(inner,outer)>=50
    ? ['I','内倾',pct(inner,outer),`划线里「孤独·自我」${inner} 次，多过「时代·命运」${outer} 次`,`记得最深的 ${people.length} 人里，${nStruggle} 个在跟自己较劲`]
    : ['E','外倾',pct(outer,inner),`划线里「时代·命运」${outer} 次，多过向内的 ${inner} 次`,`记得最深的人里，${nGrit} 个在扛住或往前走`]);
  dims.push(pct(life,idea)>=50
    ? ['S','实感',pct(life,idea),`${read.length} 本里文学与小说 ${life} 本，历史哲学只有 ${idea} 本`,`外国文学 ${nForeign} 本、女性小说 ${nFemale} 本——更爱具体的人`]
    : ['N','直觉',pct(idea,life),`历史哲学 ${idea} 本、文学小说 ${life} 本`,`${nFemale} 本女性小说之外，你也追问背后的道理`]);
  dims.push(pct(feelN,thinkN)>=50
    ? ['F','情感',pct(feelN,thinkN),`感受词 ${feelN} 次，是思辨词 ${thinkN} 次的 ${(feelN/Math.max(1,thinkN)).toFixed(1)} 倍`,`月度关键词从「${mFirst}」走到「${mLast}」，落在心情上`]
    : ['T','思考',pct(thinkN,feelN),`思辨词 ${thinkN} 次，多过感受词的 ${feelN} 次`,`历史与哲学 ${idea} 本，你要的是事情怎么发生`]);
  dims.push(pct(h2,h1)>=50
    ? ['P','随性',pct(h2,h1),`${h1+h2} 个阅读日里 ${h2} 天在下半年`,`${fourSeason} 本标「四季皆宜」、${summer} 本归夏天`]
    : ['J','计划',pct(h1,h2),`上半年 ${h1} 天、下半年 ${h2} 天，节奏更匀`,`${fourSeason} 本「四季皆宜」，读书不挑时候`]);
  const mbti=dims.map(d=>d[0]).join('');
  /* 手绘「四条光谱」用同一份真实四维数据，别再硬编码百分比 */
  window.__MC_PF__=dims.map(d=>[d[1],d[2],({I:'外倾',E:'内倾',S:'直觉',N:'实感',F:'思考',T:'情感',P:'计划',J:'随性'})[d[0]]||'']);
  const mbtiName={'INFP':'内省的理想主义者','INFJ':'温柔的观察者','INTJ':'冷静的战略家','INTP':'冷静的追问者','ISFP':'安静的感受者','ISTJ':'踏实的理解者','ENFP':'热情的探索者','ESFP':'活泼的体验者'}[mbti]||'独行的阅读者';
  /* 手绘人格图要自己写人格码和名字（名片的 HTML 部分在手绘主题下收起来） */
  window.__MC_MBTI__={code:mbti,name:mbtiName};
  const mbtiWhy=dims.map(d=>`<div class="ins-dim"><b>${d[0]}</b><span class="dn">${d[1]}</span><span class="dp">${d[2]}%</span><span class="dr">${d[3]}；${d[4]}</span></div>`).join('');
  /* 人格剖面：四维整齐排列，数据一行、书证另起一行淡色小字 */
  /* 阅读 MBTI 测试结果：大字人格码 + 四维刻度，全部来自真实统计 */
  /* 定稿：A 的名片排版（大字人格码 + 四行刻度）＋ B 的人话侧写。
     每行主文案是一句人话，下面仍挂真实统计作证据，不是凭空写的性格标签。 */
  /* 定稿：四维侧写用 B 的人话措辞；解读句保留直白版；排版与数据一律不动 */
  const SIDE={I:'先想清楚，再开口',E:'边说边想，越聊越亮',S:'信看得见摸得着的事',N:'总追问事情背后',F:'先照顾心情，再讲道理',T:'先把道理摆平',P:'不赶进度，跟着状态走',J:'喜欢把事情排整齐'};
  /* 维度名加 title，鼠标/长按住可看全称，不新增可见元素、不动排版。 */
  const DIM_FULL={I:'内倾：注意力更多放在自己的感受与想法上',E:'外倾：注意力更多放在外部的人与事上',
    S:'实感：更信具体、可验证的事',N:'直觉：更爱追问背后的规律与可能',
    F:'情感：做判断时先看对人、对心情的影响',T:'思考：做判断时先讲逻辑与道理',
    P:'感知：喜欢留余地、跟着状态走',J:'判断：喜欢提前安排、把事情定下来'};
  /* 每行：左侧维度名 + 醒目大百分比 + 细刻度条；右侧人话短句 + 淡色数据证据 */
  const pfRows=dims.map(d=>`<div class="pf-row"><span class="pf-k"><span class="pf-kn" title="${esc(DIM_FULL[d[0]]||'')}">${d[1]}<i>(${d[0]})</i></span><b class="pf-pct">${d[2]}<em>%</em></b><em class="pf-meter"><b style="width:${d[2]}%"></b></em></span><span class="pf-v"><span class="pf-d">${esc(SIDE[d[0]]||'')}</span><span class="pf-e"><span>${d[3]}</span><span>${d[4]}</span></span></span></div>`).join('');
  const pfHtml=`<div class="pf-block">
    <div class="pf-hero" data-hand-hide>
      <div class="pf-code">${mbti}</div>
      <div class="pf-left">
        <div class="pf-who"><b>${mbtiName}</b></div>
        <div class="pf-read">安静是你的外壳，柔软是内核——你没把世界想得太好，也没打算因此不喜欢它。</div>
      </div>
    </div>
    <div class="mc-fig" id="pfHandHost"></div>
    <div class="pf-rows">${pfRows}</div>
  </div>`;
  /* 阅读动机：按分类归三类 */
  /* 阅读动机沿用「胃口」口径，与选书筛选器一致：甜点=放松、菜肴=正餐、主食=补知识、酒饮=点缀 */
  const MOT=[['甜点','var(--accent-d)'],['菜肴','var(--accent)'],['主食','var(--hc3)'],['酒饮','var(--hc1)']];
  const motN=MOT.map(([n])=>[n,gs[n]||0]);
  const motTot=motN.reduce((s,x)=>s+x[1],0)||1;
  const motRank=MOT.slice().sort((a,b)=>(gs[b[0]]||0)-(gs[a[0]]||0)).map(([n,col])=>{
    const cnt=gs[n]||0, pct=Math.round(cnt/motTot*100);
    return `<div class="mot-r"><span class="mot-r-n"><i style="background:${col}"></i>${n}</span><span class="mot-r-t"><i style="width:${pct}%;background:${col}"></i></span><span class="mot-r-v">${cnt} 本 · ${pct}%</span></div>`;
  }).join('');
  /* 12-16：书塔「2026 年你摞起了 xx cm」已删（与书架完成度同为量化读过的书，主题重合）；
     它那句读完本数/总字数已并入书架说明（见 shelfVizPayload）。towerHtml 不再插入。 */
  /* 四段式：阅读速度卡并入「你翻书的方式」章，变量沿用本函数作用域 */
  const speedHtml=
`<div class="ins-card span2"><div class="ins-t">你的阅读速度</div><div id="speedHost"></div>`+
        /* 12-17：左列「10 年 + 说明」整齐堆叠，右侧放推算依据，整体垂直居中 */
        `<div class="sp-hero"><div class="sp-hero-l"><div class="sp-hero-num"><b class="sp-big">${_yearsR}</b><span class="sp-unit">年</span></div><i class="sp-subcap">按现在的速度读完书架</i></div>`+
        `<div class="sp-shelf"><div class="sp-sh-t">架上还剩 <b>${_pendN}</b> 本，照眼下的速度，要读 <b>${_yearsR}</b> 年。不急，书不会跑，你也不必追。</div></div></div>`+
        `<div class="ap-grid">${['甜点','主食','菜肴','酒饮'].map(g=>`<div class="ap-cell"><div class="ap-k">${gIcon(g)} ${g}</div><div class="ap-v">${_apSpd[g].v||'—'}<small>${_apSpd[g].unit||'字/分'} · ${_apSpd[g].n} 本</small></div><div class="ap-why">${_apWhy[g]}</div></div>`).join('')}</div>`+
      `</div>`;
  ip.innerHTML=`    <div class="rpt-chap"><span class="no">04</span><span class="tt">你翻书的方式</span><span class="rule"></span>
      <div class="ysbar" data-ch="04" data-pane="0"><span class="ysb-thumb"></span><span class="ysb-tab on" data-p="0" onclick="ysGo('04',0)">全部</span><span class="ysb-tab" data-p="1" onclick="ysGo('04',1,event)"><span class="ysb-y">年份</span><span class="ysb-caret"> ▾</span></span><div class="ysb-menu" id="ysbmenu-04"></div></div>
    </div>
    <div id="earsCardSlot"></div>
    <div class="ins-bento" id="clockCardSlot"></div>
    <div class="ins-bento" id="speedCardSlot">${speedHtml}</div>
    <div class="rpt-chap"><span class="no">05</span><span class="tt">你读过的地方</span><span class="rule"></span>
      <div class="ysbar" data-ch="05" data-pane="0"><span class="ysb-thumb"></span><span class="ysb-tab on" data-p="0" onclick="ysGo('05',0)">全部</span><span class="ysb-tab" data-p="1" onclick="ysGo('05',1,event)"><span class="ysb-y">年份</span><span class="ysb-caret"> ▾</span></span><div class="ysb-menu" id="ysbmenu-05"></div></div>
    </div>
    <div class="ins-bento">
      <div class="ins-card span2 map-host-card">
        <div class="map-card map-bg-a" id="mapCard">
          <div class="map-atmos" id="mapAtmos" aria-hidden="true"></div>
          <div class="map-topbar">
            <div class="map-seg" id="mapSeg">
              <div class="map-seg-thumb" id="mapSegThumb"></div>
              <div class="map-seg-btn on" data-s="world" onclick="switchMapScope('world')">世界</div>
              <div class="map-seg-btn" data-s="cn" onclick="switchMapScope('cn')">国内</div>
            </div>
            <div class="map-legend" id="mapLegend"><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>读得越多越深</span></div>
          </div>
          <svg class="map-svg" id="map" viewBox="0 0 660 400" preserveAspectRatio="xMidYMid meet"></svg>
          <svg class="map-svg" id="mapCN" viewBox="0 0 660 400" preserveAspectRatio="xMidYMid meet" style="display:none"></svg>
        </div>
        <div class="map-stat cum" id="mapstat"></div>
      </div>
    </div>
    <div class="rpt-chap"><span class="no">06</span><span class="tt">你和作者与书</span><span class="rule"></span>
      <div class="ysbar" data-ch="06" data-pane="0"><span class="ysb-thumb"></span><span class="ysb-tab on" data-p="0" onclick="ysGo('06',0)">全部</span><span class="ysb-tab" data-p="1" onclick="ysGo('06',1,event)"><span class="ysb-y">年份</span><span class="ysb-caret"> ▾</span></span><div class="ysb-menu" id="ysbmenu-06"></div></div>
    </div>
    <div class="ins-bento">
      <div class="ins-card span2"><div class="ins-t">${read.length} 本书，${Object.keys(aBooks).length} 位作者</div>
        <div id="starHost">${starSvg}</div>
        <div class="star-legend"><span><i style="background:var(--hc3)"></i>回头找过</span><span><i style="background:var(--warm)"></i>打过「夯」</span></div>
        <div class="talk-sec"><div class="talk-hd">他们想对你说</div>${talkHtml}</div>
      </div>
    </div>
    <div class="ins-bento">
      <div class="ins-card span2 zf-wrap zf-lexicon">
        <!-- 手绘词条并入「你和作者与书」章，卡片内不再重复小标题 -->
        <div class="zf-lx-list">${mfSpecial}</div>
      </div>
    </div>
    <div class="rpt-chap"><span class="no">07</span><span class="tt">书读出的你</span><span class="rule"></span>
      <div class="ysbar" data-ch="07" data-pane="0"><span class="ysb-thumb"></span><span class="ysb-tab on" data-p="0" onclick="ysGo('07',0)">全部</span><span class="ysb-tab" data-p="1" onclick="ysGo('07',1,event)"><span class="ysb-y">年份</span><span class="ysb-caret"> ▾</span></span><div class="ysb-menu" id="ysbmenu-07"></div></div>
    </div>
    <div id="markBento"></div>
    <div id="yrDeepHost"></div>
    <div id="selfBento"></div>
    </div>`;
  renderAnnualDeep();
  /* 12-12：应要求移除「三种读法」整块（常规版+手绘版都不再显示） */
  /* 基础数据补充卡：变量 waffle/_spd/_apSpd/_apWhy 等在本函数作用域内已算好，直接复用。
     12-17：评分光谱挪到 02「阅读口味」的 scoreCardSlot；主题版图留在 03「架上与心上」书架完成度后。 */
  /* 12-23：评分光谱 / 主题版图 / 眼睛与耳朵 / 偏好的阅读时间 全部接入「全部 / 2026」；
     词云卡对应的 2026 视图 = 合上书，留下 3 个问题；ISFP 卡对应的 2026 视图 = 读完之后，合上书之前。 */
  const scoreSegOf=wf=>`<div class="score-segbar">${wf.map(([r,v])=>`<i style="flex:${v};background:${WFC[r]}" role="button" tabindex="0" aria-label="查看${r}的${v}本书" onclick="openScoreDrawer('${r}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openScoreDrawer('${r}')}"></i>`).join('')}</div><div class="score-scale">${wf.map(([r,v])=>`<span style="flex:${v}">${v}</span>`).join('')}</div>`+`<div class="score-hint">从左到右：评价由高到低 · 点色块看是哪几本 →</div><div class="ins-lgrow" style="justify-content:center">${wf.map(([r,v])=>`<span class="ins-lg"><i style="background:${WFC[r]}"></i>${r} <b>${v}</b></span>`).join('')}</div>`;
  const topicRowsFor=list=>{
    const st={}; list.forEach(b=>{ const k=topicPair(b)[0]; st[k]=(st[k]||0)+1; });
    return TOPIC_ORDER.filter(k=>st[k]>0).map(k=>({k,n:st[k]})).sort((a,b)=>b.n-a.n);
  };
  const clockCardHtml=y=>{
    const _yy=(y==='all'||y==null)?null:Number(y), _d=dailyForYear(_yy||'all');
    const _days=Object.values(_d).filter(v=>v>0).length;
    const _now=_yy!=null
      ? `${_yy} 年的 ${_days} 个阅读日里，${String(rhPeak).padStart(2,'0')} 点累计读得最多 · 约 ${Math.round(rhSec(rhPeak)/3600)} 小时`
      : `${String(rhPeak).padStart(2,'0')} 点累计读得最多 · 约 ${Math.round(rhSec(rhPeak)/3600)} 小时，占全年 ${Math.round(rhSec(rhPeak)/rhTotal*100)}%`;
    return `<div class="ins-card span2"><div class="ins-t">偏好的阅读时间</div>
      <div class="nr-big">${rhTitle[0]}</div>
      <div class="nr-now">${_now}</div>
      <div class="nr-clock-wrap" id="clockHost">${clockView}</div>
      ${quadRow}
      <div class="nr-pills nr-pills-text">花瓣长度 = 该时段阅读时长</div>
    </div>`;
  };
  const renderYearVariantCards=()=>{
    const y=(curYear==='all'||curYear==null)?null:Number(curYear);
    const readY=booksForYear(y||'all');
    /* 评分光谱：按当年读完的书重新统计四档评分 */
    const scoreSlot=document.getElementById('scoreCardSlot');
    if(scoreSlot){
      const rvY={}; readY.forEach(b=>{ const r=RATINGS[b.t]||'未评'; rvY[r]=(rvY[r]||0)+1; });
      const wfY=y!=null?RANKS.map(r=>[r,rvY[r]||0]):WF;
      scoreSlot.innerHTML=`<div class="ins-card span2"><div class="ins-t">评分光谱</div><div style="margin-top:10px" id="scoreHost">${y!=null?scoreSegOf(wfY):waffle}</div></div>`;
    }
    /* 书架的主题版图：按当年读完的书重新统计分类 */
    const extra=document.getElementById('readExtraCards');
    const rowsY=y!=null?topicRowsFor(readY):null;
    if(extra){
      extra.innerHTML=topicBoardHtml(rowsY);
      requestAnimationFrame(()=>mountTopicBoard(rowsY,y==null));
    }
    /* 眼睛与耳朵：按当年逐日文字 + 逐日听书汇总 */
    renderEarsCard(y);
    /* 偏好的阅读时间 */
    const clockSlot=document.getElementById('clockCardSlot');
    if(clockSlot) clockSlot.innerHTML=clockCardHtml(y);
    /* 词云卡：全部=词云；2026=合上书，留下 3 个问题 */
    const mb=document.getElementById('markBento');
    if(mb) mb.innerHTML=(y!=null&&_yrDeepCacheQ[y])?_yrDeepCacheQ[y]
      :`<div class="ins-bento"><div class="ins-card span2"><div class="ins-voice"><div class="sub">${topWordsLine}</div><div class="sub">${lightLine}</div></div><div class="ins-cloud2">${cloud}</div></div></div>`;
    /* ISFP 卡：全部=ISFP 人格；2026=读完之后，合上书之前 */
    const sb=document.getElementById('selfBento');
    if(sb) sb.innerHTML=(y!=null&&_yrDeepCacheX[y])?_yrDeepCacheX[y]
      :`<div class="ins-bento"><div class="ins-card span2">${pfHtml}</div></div>`;
    if(document.body.classList.contains('hand')&&window.MC) requestAnimationFrame(mountHandCharts);
    requestAnimationFrame(()=>layoutWordCloud(ip));
    try{ hlInsightNums(ip); }catch(e){ console.warn('number highlight failed',e); }
    ip._wcLaid=false;
  };
  window.renderYearVariantCards=renderYearVariantCards;
  renderTasteSlot();
  /* 阅读速度卡：常规主题填半环仪表盘，手绘主题由 mountHandCharts 挂烤箱覆盖 */
  if(!document.body.classList.contains('hand')) fillSpeedGauge();
  /* 阅读速度卡已并入 06 章，这里只补手绘图表挂载（含刚生成的单年坐标卡） */
  if(document.body.classList.contains('hand')&&window.MC) requestAnimationFrame(mountHandCharts);
  renderYearVariantCards();
  bindQcDots();
  try{ renderMap(); }catch(e){ console.warn('map in insight failed',e); }  /* 打卡地图：从足迹迁来，累积口径 */
  insRendered=true;
  /* 04-07 章标题是动态重建的，重建后同步一次全部/2026 开关状态与标签 */
  if(typeof ysApply==='function') ysApply((curYear==='all'||curYear==null)?0:1,false);
  ip._wcLaid=false;  /* 12-16 洞察 DOM 重建后，下次进分析页重新排一次词云 */
}
/* 词云防重叠：保留同心环初始位置，按实测文字盒推开相邻词，再留出晃动余量。
   动画只做 ±2px 的上下浮动，布局时已预留 6px 纵向安全间距，因此晃动中不会互相压字。 */
function layoutWordCloud(root){
  const box=root&&root.querySelector('.ins-cloud2'); if(!box) return;
  const spans=[...box.querySelectorAll('span')]; if(!spans.length) return;
  const W=box.clientWidth,H=box.clientHeight; if(!W||!H) return;
  const items=spans.map((el,i)=>({
    el,i,
    x:parseFloat(el.style.getPropertyValue('--x'))/100*W,
    y:parseFloat(el.style.getPropertyValue('--y'))/100*H,
    w:el.offsetWidth,h:el.offsetHeight
  }));
  const PADX=9,PADY=10,EDGE=3;
  for(let pass=0;pass<90;pass++){
    let moved=false;
    for(let a=0;a<items.length;a++) for(let b=a+1;b<items.length;b++){
      const A=items[a],B=items[b];
      const mx=(A.w+B.w)/2+PADX, my=(A.h+B.h)/2+PADY;
      const dx=B.x-A.x, dy=B.y-A.y;
      if(Math.abs(dx)>=mx||Math.abs(dy)>=my) continue;
      const ox=mx-Math.abs(dx), oy=my-Math.abs(dy);
      if(ox<oy){ const s=dx>=0?1:-1; A.x-=s*ox/2; B.x+=s*ox/2; }
      else { const s=dy>=0?1:-1; A.y-=s*oy/2; B.y+=s*oy/2; }
      moved=true;
    }
    items.forEach(t=>{
      t.x=Math.max(t.w/2+EDGE,Math.min(W-t.w/2-EDGE,t.x));
      t.y=Math.max(t.h/2+EDGE,Math.min(H-t.h/2-EDGE,t.y));
    });
    if(!moved) break;
  }
  items.forEach(t=>{
    t.el.style.left=t.x.toFixed(1)+'px';
    t.el.style.top=t.y.toFixed(1)+'px';
    t.el.style.setProperty('--x',(t.x/W*100).toFixed(2)+'%');
    t.el.style.setProperty('--y',(t.y/H*100).toFixed(2)+'%');
  });
}
let _wcResizeTimer=null;
window.addEventListener('resize',()=>{
  clearTimeout(_wcResizeTimer);
  _wcResizeTimer=setTimeout(()=>{ layoutWordCloud(document.getElementById('yrPaneInsight'));
    const sw=document.getElementById('rcGridWrap');
    if(sw && typeof renderShelfInto==='function') renderShelfInto(sw);
  },180);
});
/* 只给叙述性文案里的数字加浅色高亮：白名单容器 + 文本节点处理，跳过 b 内已强调、跳过装饰编号与大数字展示 */
function hlInsightNums(root){
  /* MBTI 卡的 .pf-d/.pf-e/.pf-who 不纳入：那里让大百分比当唯一重点，避免数字太杂 */
  const sels='.ins-voice .sub, .ins-voice .lead, .q-line div>span, .rel-note';
  root.querySelectorAll(sels).forEach(el=>{
    const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null,false);
    const texts=[]; while(w.nextNode()) texts.push(w.currentNode);
    texts.forEach(n=>{
      if(!n.parentElement||n.parentElement.closest('i,.nhi')) return;  /* 只跳过已高亮的，b 内的数字也要高亮（如 114 次） */
      if(!/\d/.test(n.nodeValue)) return;
      const frag=document.createDocumentFragment(); let last=0;
      /* 正则不带捕获组：回调第二参就是偏移量，避免把匹配串当偏移导致数字重复 */
      n.nodeValue.replace(/\d+(?:\.\d+)?/g,(m,off)=>{
        if(off>last) frag.appendChild(document.createTextNode(n.nodeValue.slice(last,off)));
        const h=document.createElement('i'); h.className='nhi'; h.textContent=m; frag.appendChild(h);
        last=off+m.length; return m;
      });
      if(last<n.nodeValue.length) frag.appendChild(document.createTextNode(n.nodeValue.slice(last)));
      n.parentNode.replaceChild(frag,n);
    });
  });
}
function mapEnter(e){ e.currentTarget.classList.add('hover'); const tip=document.getElementById('maptip');
  tip.innerHTML=`<b>${esc(e.currentTarget.dataset.n)}</b> ${e.currentTarget.dataset.c} 本已读，点击查看`; tip.style.display='block'; mapMove(e); }
function mapMove(e){ const tip=document.getElementById('maptip'); tip.style.left=Math.min(e.clientX+14,innerWidth-190)+'px'; tip.style.top=(e.clientY-14)+'px'; }
function mapLeave(){ document.querySelectorAll('.map-hit').forEach(g=>g.classList.remove('hover')); document.getElementById('maptip').style.display='none'; }
function showNation(n){
  mapLeave();
  const read=(nationBooks[n]||[]).slice();
  /* 已读优先；同国书架未读的搁浅书其次（按国家字段匹配） */
  const resting=ALL.filter(b=>!isRead(b)&&(b.n||'其他')===n);
  const row=(b,withQ)=>{
    const star=withQ&&RATINGS[b.t]?tierStars(RATINGS[b.t]):'';
    return withQ
      ? `<div class="nd-rd" onclick="openBook('${esc(b.i)}',true)" title="${esc(b.t)}"><div class="nd-rdt">${esc(b.t)}</div><div class="nd-rds">${star}</div></div>`
      : `<div class="nd-row" onclick="openBook('${esc(b.i)}',true)" title="${esc(b.t)}"><div class="nd-rmin"><div class="nd-rt"><span class="nd-t">${esc(b.t)}</span></div></div></div>`;
  };
  let body='';
  /* 累积打卡：这个国家留下了什么——划线高频词 + 一句原文（全部现算） */
  const ns=nationQuoteSummary(n);
  if(ns.total){
    const words=ns.top.map(([w,c])=>`${esc(w)}<i>${c}</i>`).join('');
    body+=`<div class="nd-kw"><div class="nd-gp">你在这里划下的词 <span>· ${ns.total} 条划线</span></div>`+
      `<div class="nc-words">${words||'<span class="nc-none">未命中高频词</span>'}</div>`+
      (ns.quote?`<div class="nc-quote">${esc(ns.quote)}</div>`+
        `<div class="nc-quote-from">— 摘自《${esc(ns.quoteBook)}》${ns.quoteKey?`，因为这句话里有你划得最多的「${esc(ns.quoteKey)}」`:''}</div>`:'')+`</div>`;
  }
  if(read.length){
    body+=`<div class="nd-gp">已读 · ${read.length} 本</div><div class="nd-read-grid">`+read.map(b=>row(b,true)).join('')+`</div>`;
  }else{
    body+=`<div class="nd-empty">这里还没有读完的书</div>`;
  }
  if(resting.length){
    body+=`<div class="nd-gp">书架上还躺着 ${resting.length} 本</div><div class="nd-rest-grid">`+resting.slice(0,50).map(b=>row(b,false)).join('')+`</div>`;
  }
  if(!read.length&&!resting.length){
    body=`<div class="nd-empty">这个国家还没有书<br>等一个合适的日子</div>`;
  }
  document.getElementById('ndTitle').textContent=(FLAG[n]||'🌍')+' '+n+' · 已读 '+read.length+' 本';
  document.getElementById('ndBody').innerHTML=body;
  document.getElementById('nationMask').classList.add('show');
  document.getElementById('nationDrawer').classList.add('show');
}
function closeNationDrawer(){
  document.getElementById('nationMask').classList.remove('show');
  document.getElementById('nationDrawer').classList.remove('show');
}

/* ============ 评分抽屉：点色块看该档具体书（纯文字，无封面） ============ */
function openScoreDrawer(rank){
  const mask=document.getElementById('scoreMask'), drawer=document.getElementById('scoreDrawer');
  if(!mask||!drawer) return;
  const books=ALL.filter(b=>isRead(b)&&RATINGS[b.t]===rank);
  const rows=books.map(b=>`<div class="nd-row" onclick="openBook('${esc(b.i)}',true)" title="${esc(b.t)}"><div class="nd-rmin"><div class="nd-rt"><span class="nd-t">${esc(b.t)}</span></div></div></div>`).join('');
  document.getElementById('scoreDrawerTitle').textContent=rank+' · '+books.length+' 本';
  document.getElementById('scoreDrawerBody').innerHTML=`<div class="nd-score-top">${tierStars(rank)}</div>`+(rows?`<div class="nd-rest-grid">${rows}</div>`:'<div class="nd-empty">这一档还没有书</div>');
  mask.classList.add('show'); drawer.classList.add('show');
}
function closeScoreDrawer(){
  document.getElementById('scoreMask').classList.remove('show');
  document.getElementById('scoreDrawer').classList.remove('show');
}

/* ============ 速度火候抽屉：点手绘烤箱四段火候环，看该速度区间的书单 ============
   档位边界与手绘卡 st_speed 的四段环一致：小火 250-437 / 中火 437-625 /
   中大火 625-812 / 大火 812-1000。逐书速度来自 readSpeed().detail，口径 r=1&&w&&rt&&!audio。 */
const SPEED_TIERS={
  '小火':   {lo:250,hi:437,desc:'慢慢啃，一页一页嚼'},
  '中火':   {lo:437,hi:625,desc:'多数书都在这档'},
  '中大火': {lo:625,hi:812,desc:'读得挺快'},
  '大火':   {lo:812,hi:1000,desc:'一口气到底'}
};
function openSpeedDrawer(tier){
  const mask=document.getElementById('speedMask'), drawer=document.getElementById('speedDrawer');
  if(!mask||!drawer) return;
  const cfg=SPEED_TIERS[tier];
  if(!cfg) return;
  const detail=(window.__MC_INS__&&window.__MC_INS__.detail)||[];
  /* 区间左闭右开；末档含上界。首档下界也含（250 起） */
  const inTier=d=> d.v>=cfg.lo && (tier==='大火' ? d.v<=cfg.hi : d.v<cfg.hi);
  const rows=detail.filter(inTier);
  const fmtWan=w=>(Math.round(w/1000)/10).toFixed(1).replace(/\.0$/,'');
  const fmtH=rt=>(Math.round(rt/360)/10).toFixed(1).replace(/\.0$/,'');
  const rowsHTML=rows.map(d=>`<div class="nd-row" onclick="openBook('${esc(d.i)}',true)" title="${esc(d.t)} · 约 ${d.v} 字/分 · ${d.w.toLocaleString()} 字 · ${Math.round(d.rt/60)} 分钟">`+
    `<div class="nd-rmin"><div class="nd-rt"><span class="nd-t">${esc(d.t)}</span><span class="spd-tag">${d.v} 字/分</span></div>`+
    `<div class="nd-rsub">${fmtWan(d.w)}万字 · ${fmtH(d.rt)}小时</div></div></div>`).join('');
  document.getElementById('speedDrawerTitle').textContent=tier+' · '+rows.length+' 本';
  /* 列优先填充：左列从上到下慢→快，满了再排右列。rows 已按速度升序，
     grid-auto-flow:column + 固定行数让 DOM 顺序按列走，两列顺着读不左右跳。 */
  const nRows=Math.ceil(rows.length/2);
  const listStyle=rows.length>1?` style="grid-auto-flow:column;grid-template-rows:repeat(${nRows},auto)"`:'';
  document.getElementById('speedDrawerBody').innerHTML=
    `<div class="nd-score-top">${cfg.lo}–${cfg.hi} 字/分 · ${cfg.desc}</div>`+
    (rowsHTML?`<div class="nd-speed-list"${listStyle}>${rowsHTML}</div>`:'<div class="nd-empty">这一档还没有书</div>');
  mask.classList.add('show'); drawer.classList.add('show');
}
function closeSpeedDrawer(){
  document.getElementById('speedMask').classList.remove('show');
  document.getElementById('speedDrawer').classList.remove('show');
}

/* ============ 词云抽屉：点词看它住过的完整原句（逐字取自 Q） ============ */
function openWordDrawer(w){
  const mask=document.getElementById('wordMask'), drawer=document.getElementById('wordDrawer');
  if(!mask||!drawer) return;
  const all=(CAT_QUOTES||[]).filter(x=>(x.t||'').includes(w));
  /* 优先取完整、长度适中的句子；引号须成对，避免截断片段 */
  const score=x=>{
    const t=(x.t||'').trim(), n=t.length;
    if(n<10||n>80) return -1;
    if((t.match(/“/g)||[]).length!==(t.match(/”/g)||[]).length) return -1;
    return 100-Math.abs(n-34);
  };
  const picks=all.map(x=>({x,s:score(x)})).filter(o=>o.s>=0)
    .sort((a,b)=>b.s-a.s).slice(0,3).map(o=>o.x);
  const rows=picks.map(x=>{
    const bk=ALL.find(b=>b.t===x.b);
    const tx=esc(x.t).replace(w,`<em>${esc(w)}</em>`);
    const bkClick=bk?`onclick="openBook('${esc(bk.i)}',true)"`:'';
    return `<div class="wd-item" ${bkClick} title="${esc(x.b)} · 点开看这本书"><div class="wd-tx">${tx}</div><div class="wd-bk">— ${esc(x.b)}${bk?' · 点开看书':''}</div></div>`;
  }).join('');
  const times=all.reduce((s,x)=>s+((x.t||'').split(w).length-1),0);
  document.getElementById('wordDrawerTitle').textContent='「'+w+'」· '+all.length+' 条划线';
  document.getElementById('wordDrawerBody').innerHTML=`<div class="ins-src" style="margin-top:0;border-top:0;padding-top:0">「${esc(w)}」共出现 ${times} 次，写在 ${all.length} 条划线里。下面挑了 3 句最完整的，逐字原文未做改写。</div>`+(rows||'<div class="nd-empty">还没有划过这个词</div>');
  mask.classList.add('show'); drawer.classList.add('show');
}
function closeWordDrawer(){
  document.getElementById('wordMask').classList.remove('show');
  document.getElementById('wordDrawer').classList.remove('show');
}

/* ============ 国内省份抽屉：与国家抽屉同款 ============ */
function showProvince(p){
  const g=CN_PROVINCES.find(x=>x.p===p); if(!g) return;
  const idx={}; ALL.forEach(b=>idx[b.i]=b);
  const read=g.ids.map(i=>idx[i]).filter(b=>b&&isRead(b));
  const resting=g.ids.map(i=>idx[i]).filter(b=>b&&!isRead(b));
  const row=(b,withQ)=>{
    const star=withQ&&RATINGS[b.t]?tierStars(RATINGS[b.t]):'';
    return withQ
      ? `<div class="nd-rd" onclick="openBook('${esc(b.i)}',true)" title="${esc(b.t)}"><div class="nd-rdt">${esc(b.t)}</div><div class="nd-rds">${star}</div></div>`
      : `<div class="nd-row" onclick="openBook('${esc(b.i)}',true)" title="${esc(b.t)}"><div class="nd-rmin"><div class="nd-rt"><span class="nd-t">${esc(b.t)}</span></div></div></div>`;
  };
  let body='';
  if(read.length) body+=`<div class="nd-gp">读过 · ${read.length} 本</div><div class="nd-read-grid">`+read.map(b=>row(b,true)).join('')+`</div>`;
  else body+=`<div class="nd-empty">这座城还没有读完的书</div>`;
  if(resting.length) body+=`<div class="nd-gp">书架上还躺着 ${resting.length} 本</div><div class="nd-rest-grid">`+resting.map(b=>row(b,false)).join('')+`</div>`;
  document.getElementById('ndTitle').textContent='📍 '+p+' · 已读 '+read.length+' 本';
  document.getElementById('ndBody').innerHTML=body;
  document.getElementById('nationMask').classList.add('show');
  document.getElementById('nationDrawer').classList.add('show');
}

/* ============ 国内阅读路线：按月串省份（连续同省去重） ============ */
let _cnRouteNodes=[];
/* ============ 词云 ============ */
function renderCloud(){
  if(!document.getElementById('cloud')) return;   /* 足迹词云已下线 */
  const books=ALL.filter(b=>isRead(b));
  let freq={};
  if(cloudType==='cat'){ books.forEach(b=>{ const c=topicOf(b)||'未分类'; freq[c]=(freq[c]||0)+1; }); }
  else if(cloudType==='author'){ books.forEach(b=>{ const a=cleanAuthor(b.a); freq[a]=(freq[a]||0)+1; }); }
  else{ books.forEach(b=>{ const n=b.n||'其他'; freq[n]=(freq[n]||0)+1; }); }
  const arr=Object.entries(freq).sort((a,b)=>b[1]-a[1]);
  const max=Math.max(1,...arr.map(x=>x[1]));
  document.getElementById('cloud').innerHTML=arr.map(([w,c],i)=>{
    const size=Math.round(13+(c/max)*20);
    const op=(0.5+(c/max)*0.5).toFixed(2);
    return `<span class="cw" style="font-size:${size}px;opacity:${op};animation-delay:${i*22}ms" title="${esc(w)} ${c} 本">${esc(w)}<span class="cw-sub">${c}</span></span>`;
  }).join('')||'<span class="cw">暂无数据</span>';
}
document.querySelectorAll('.cloud-tab').forEach(t=>t.addEventListener('click',()=>{
  document.querySelectorAll('.cloud-tab').forEach(x=>x.classList.toggle('on',x===t));
  cloudType=t.dataset.c; renderCloud();
}));

/* ===== 回顾·年度·书名同心圆：圈数随当年读完的书数生长，中心词沿弧成拱形 =====
   5 本起画；1 圈起步，每圈容量递增，书越多圈越大越多；不跨年累加。 */
let _ringM=null;
/* 量字宽用当前这套字：手绘主题换成手写体后，若仍按 Georgia 量，圈的容量会算大、字会互相压住 */
let _ringMeasFont='';
let _ringW100=new Map();  /* 12-17 性能：字宽基准缓存。measureText 宽度与字号严格成正比，只需在 100px 量一次，其它字号按比例缩放 */
function _ringFontKey(){ return _ringMeasFont||'Georgia,"Songti SC","SimSun",serif'; }
function _ringTextW100(t){ const k=t+'\u0000'+_ringFontKey(); let w=_ringW100.get(k);
  if(w==null){ if(!_ringM)_ringM=document.createElement('canvas').getContext('2d');
    _ringM.font='100px '+_ringFontKey(); w=_ringM.measureText(t).width/100; _ringW100.set(k,w); }
  return w; }
function _ringTextW(t,sz){ return _ringTextW100(t)*sz; }
function _ringFitSz(ws,r,gap){
  /* 12-17 性能：旧版 22 次二分×每圈每个字 measureText，几千次调用≈160ms，是每次打开首页卡一下的主因。
     改为先把每个字在基准字号的宽度量一次缓存，二分里纯算术缩放（measureText 宽度随字号线性），
     同样的字重复渲染直接命中缓存。 */
  const circ=2*Math.PI*r; let lo=8,hi=34,best=8;
  const u=ws.map(x=>_ringTextW(x.t,1));  /* 每字只量一次：1px 下的宽度 */
  for(let k=0;k<22;k++){ const mid=(lo+hi)/2; let tot=gap*ws.length; for(let i=0;i<u.length;i++)tot+=u[i]*mid;
    if(tot<=circ*0.98){best=mid;lo=mid;}else hi=mid; }
  return best;
}
function renderRingCloud(y){ /* 按年份取书：跟随足迹顶部的年份切换，每年一图，不跨年累加。
     「全部」时落到当前时间所属年份（动态取），并加小字标注，不做跨年混算。 */
  const isAll=(y==='all'||y==null);
  const nowY=new Date().getFullYear();
  const ringY=isAll?nowY:y;              /* 实际取书年份：全部→当前年 */
  const box=document.getElementById('ringCloud'); if(!box) return;
  const ttl=document.getElementById('ringTitle');
  if(ttl) ttl.textContent=ringY+' 的书，围成一圈';
  const sub=document.querySelector('#ringCard .sb-sub');
  if(sub) sub.textContent=isAll?('全部视图 · 当前 '+nowY+' 年'):'每年一图 · 按住可转';
  const qmap={}; CAT_QUOTES.forEach(x=>{ if(x.b) qmap[x.b]=(qmap[x.b]||0)+1; });
  /* 12-09：同心圆书单不能只靠 monthly.json（那张表只到 11 月），
     否则 12 月读完的《沧浪之水》根本不会出现。按 BOOK_FINISH 的完成时间，
     把「今年读完的书」并进来；月表里没有的新读完书额外加权，确保排进前 38 槽位。 */
  const monTitles=monthsOfYear(ringY).reduce((a,m)=>a.concat((m.books||[]).map(b=>b.t)),[]);
  const finTitles=Object.keys(BOOK_FINISH).filter(t=>{
    const ts=BOOK_FINISH[t]; return ts && new Date(ts*1000).getFullYear()===ringY;
  });
  const newTitles=finTitles.filter(t=>!monTitles.includes(t));
  const yearTitles=[...new Set(monTitles.concat(finTitles))];
  const read=yearTitles.map(t=>({t,w:(qmap[t]||0)+1+(newTitles.includes(t)?2:0)}))
    .sort((a,b)=>b.w-a.w||a.t.localeCompare(b.t,'zh'));
  if(read.length<6){ box.innerHTML='<div style="font-size:12px;color:var(--faint)">'+ringY+' 年读的书还不够围成圈</div>'; return; }
  /* 手绘主题：版式完全照常规这张（同一套半径、每圈词数、textPath 排法），
     只换字体（975Maru / 快乐体）和颜色（手绘墨色），别的都不动。 */
  const hand=document.body.classList.contains('hand');
  window.__MC_RING__=null;
  box.classList.remove('mc-slot'); delete box.dataset.mcId;
  /* 12-16 性能：手绘版重排这张 SVG 很贵（字体量宽+整段 innerHTML）。同一本书单+同一主题
     直接复用已画好的图——「全部」与当前年份其实是同一年（都是今年），来回切屏不该重画。 */
  const _rk=ringY+'|'+(hand?'h':'c')+'|'+read.map(x=>x.t+':'+x.w).join(',');
  if(box._ringKey===_rk && box.firstChild) return;
  box._ringKey=_rk;
  const S=480,CX=240,CY=240;
  /* 字体名一律带引号：canvas 的 font 与 SVG 的 font-family 都按 CSS 解析，
     975Maru 这种以数字开头的名字不加引号会被判成非法整串——量宽时 font 赋值悄悄失败，
     留在上一次的字号上，于是量出来的字宽全偏大、圈上的字被压到最小。 */
  /* 12-09：手绘主题的环上书名改用「手绘标题」那套字（--font-title：
     HandKuaiLe 快乐体，退回 975Maru），跟卡片标题、词云里的字同一套；
     常规主题仍是原来的 Georgia / 宋体栈，一个字没动。
     注意：字体名必须用单引号——这串会拼进 SVG 的 font-family="…"，
     双引号会把属性值当场截断（只剩 Georgia），字就退回继承字体。 */
  const SIM=hand?"'HandKuaiLe','975Maru','PingFang SC',sans-serif"
                 :'Georgia,"Songti SC","SimSun",serif';
  const TITLEF=SIM;
  /* 12-09：用户说「同心圆颜色好像没有随着四季更换」——上一版 hand 分支写死了
     一组朱砂/褐色，切春夏秋冬都不动。改成和常规同一套 CSS 变量，季节一换就跟着换；
     手绘只保留手写字体这一层质感。 */
  const PAL=['var(--accent-d)','var(--accent)','var(--hc4)','var(--ink2)','var(--faint)'];
  _ringMeasFont=hand?SIM:'';   /* 量与画用同一栈：手写体比 Georgia 宽，留白要按实际字宽算 */
  /* 恢复原版紧凑排布：每圈词数按原版比例 [3,6,9,10,10]，字号用 _ringFitSz 二分到「刚好撑满整圈」。
     这是原来好看的关键——词少、字大、紧密相连。书数增减时按比例重新分配槽位，字号自动二分适配，
     不再出现某圈只剩一两本、被巨大间距甩到圆外的情况。 */
  const books=read.slice(1), N=books.length;
  const R=[82,118,150,182,214];              /* 5圈半径：由内向外（原版） */
  const BASE=[3,6,9,10,10], bsum=BASE.reduce((a,b)=>a+b,0);
  /* 按原版比例把 N 本书分到 5 圈；多退少补，至少每圈 2 本 */
  let slots=BASE.map(x=>Math.max(2,Math.round(N*x/bsum)));
  let diff=N-slots.reduce((a,b)=>a+b,0);
  while(diff>0){ let k=0; for(let i=1;i<R.length;i++) if(slots[i]>slots[k]) k=i; slots[k]++; diff--; }
  while(diff<0){ let k=-1; for(let i=0;i<R.length;i++) if(slots[i]>2&&(k<0||slots[i]>slots[k])) k=i; if(k<0) break; slots[k]--; diff++; }
  /* 12-17 修正：同心圆直接引用 body 上的四季色阶变量（--ring-1…5）。
     原来 JS 读 computed style 再写死 rgb，而 rgbOf 不认主题变量的 #hex，
     实际一直退回写死的暖灰色；且换季后 SVG 不会重画。现在换季/明暗都即时生效。 */
  const RING_FILLS=['--ring-1','--ring-2','--ring-3','--ring-4','--ring-5'].map(n=>`var(${n})`);
  let defs='',body='',centerBody='';
  /* 中心词：上半圈拱形，居中。字号小巧（不靠放大抢眼），路径与圆环共用同一圆心。 */
  const cw=read[0].t,cr=44,pid='ringC';
  defs+=`<path id="${pid}" fill="none" d="M ${CX-cr},${CY} A ${cr},${cr} 0 0 1 ${CX+cr},${CY}"/>`;
  let csz=11; const cW20=_ringTextW(cw,csz),cHalf=Math.PI*cr;
  if(cW20>cHalf*0.82) csz=csz*(cHalf*0.82/cW20);
  const frac=_ringTextW(cw,csz)/cHalf, off=(0.5-frac/2)*100;
  centerBody+=`<text font-family="${TITLEF}" font-size="${csz.toFixed(1)}" font-weight="600" style="fill:${RING_FILLS[0]}"><textPath href="#${pid}" startOffset="${off.toFixed(2)}%">${esc(cw)}</textPath></text>`;
  const gapp=hand?11:10;
  let idx=0;
  R.forEach((r,ri)=>{
    const ws=books.slice(idx,idx+slots[ri]); idx+=slots[ri];
    if(!ws.length) return;
    const circ=2*Math.PI*r,p='ring'+ri;
    const sz=_ringFitSz(ws,r,gapp);          /* 二分：字号刚好撑满整圈 → 紧凑 */
    defs+=`<path id="${p}" fill="none" d="M ${CX},${CY-r} A ${r},${r} 0 1,1 ${CX-0.01},${CY-r}"/>`;
    const wArr=ws.map(x=>_ringTextW(x.t,sz));
    const gap=(circ-wArr.reduce((a,b)=>a+b,0))/ws.length;  /* 富余均摊、首尾相接（修掉顶部缺口） */
    let acc=0;
    ws.forEach((x,i)=>{
      body+=`<text font-family="${SIM}" font-size="${sz.toFixed(1)}" style="fill:${RING_FILLS[ri]}"${hand?' font-weight="500"':''}><textPath href="#${p}" startOffset="${(acc/circ*100).toFixed(3)}%">${esc(x.t)}</textPath></text>`;
      acc+=wArr[i]+gap;
    });
  });
  /* 12-17：中心词也跟着转——用户改主意，之前放在旋转组外是旧要求。
     中心词用独立的半圆路径，绕同一圆心 rotate，转起来不会跑偏。 */
  box.innerHTML=`<svg viewBox="0 0 ${S} ${S}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><defs>${defs}</defs><g class="ring-spin">${body}${centerBody}</g></svg>`;
  initRingSpin(box);
}
/* 同心圆 360° 旋转：鼠标/触摸拖动 + 滚轮，松手轻惯性；整组文字绕圆心转，下方倒着的书名可转到上方读。
   事件只绑一次，角度存在 box._ringDeg，年份/主题重绘后自动沿用。 */
function initRingSpin(box){
  /* 重绘后 g 元素是新的：先把已保存的角度贴回新节点，再复用原来的事件监听 */
  if(box._spinBound){ if(box._ringApply) box._ringApply(); return; } box._spinBound=1;
  let deg=box._ringDeg||0, vel=0, raf=0, dragging=false, lastAng=0, lastT=0;
  const apply=()=>{ const g=box.querySelector('.ring-spin'); if(g) g.setAttribute('transform',`rotate(${deg.toFixed(2)} 240 240)`); box._ringDeg=deg; };
  box._ringApply=apply;
  const center=()=>{ const r=box.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; };
  const angOf=e=>{ const c=center(); return Math.atan2(e.clientY-c.y,e.clientX-c.x)*180/Math.PI; };
  const stop=()=>{ if(raf){cancelAnimationFrame(raf);raf=0;} };
  box.addEventListener('pointerdown',e=>{ stop(); dragging=true; lastAng=angOf(e); lastT=performance.now(); vel=0; if(box.setPointerCapture) try{box.setPointerCapture(e.pointerId)}catch(_){} });
  box.addEventListener('pointermove',e=>{
    if(!dragging) return;
    const a=angOf(e); let d=a-lastAng; if(d>180)d-=360; if(d<-180)d+=360;
    const now=performance.now(), dt=Math.max(8,now-lastT);
    deg+=d; vel=Math.max(-18,Math.min(18,d/dt*16)); lastAng=a; lastT=now; apply();
  });
  const end=()=>{ if(!dragging) return; dragging=false;
    const glide=()=>{ if(Math.abs(vel)<.08){raf=0;return;} deg+=vel; vel*=.94; apply(); raf=requestAnimationFrame(glide); };
    raf=requestAnimationFrame(glide);
  };
  box.addEventListener('pointerup',end); box.addEventListener('pointercancel',end); box.addEventListener('pointerleave',end);
  box.addEventListener('wheel',e=>{ e.preventDefault(); stop(); deg+=(e.deltaY>0?14:-14); apply(); },{passive:false});
  apply();
}
/* ============ 月度回顾（支持多年份） ============ */
function starStr(n){ return n>0 ? '★'.repeat(n)+'☆'.repeat(5-n) : ''; }
/* ===== 12-14 年份双屏滑杆：全部屏 ↔ 年份屏 =====
   三章（01刻度/02口味/03架上）各有一个滑杆，共用一个视图状态；页顶年份下拉与它联动。
   curYear==='all' 恒等于「全部屏」；具体年份恒等于「年份屏」。 */
let ysPane=0;  /* 0=全部屏，1=年份屏 */
/* 外框不跳：切换前锁住旧高度，渲染完补间到新高度再放回 auto。
   内容可以变高变矮，但卡片边界是平滑伸缩的，不会突然闪一下。 */
/* 12-16 性能：外框高度平时由 ResizeObserver 记在 v._ysH。手绘版强制读一次 offsetHeight
   可能要几百毫秒，切屏快照直接用缓存值，不再为了「量旧高度」触发整页重排。 */
function ysInitHeightTrack(){
  document.querySelectorAll('.yslide').forEach(s=>{
    const v=s.querySelector('.yslide-view'); if(!v||v._ysTrack) return; v._ysTrack=1;
    if(window.ResizeObserver){
      v._ysRO2=new ResizeObserver(es=>{
        const p=v.querySelector('.yslide-pane');
        if(p){ p._oL=p.offsetLeft; p._oT=p.offsetTop; p._oW=p.offsetWidth; }
        if(v.style.height) return;              /* 高度补间锁定期间不覆盖缓存 */
        const h=v.offsetHeight; if(h>0) v._ysH=h;
      });
      v._ysRO2.observe(v);
    }
  });
  /* 00 章热力图要按容器宽算格子：用观察器记宽度，渲染时不再读 clientWidth 触发整页强制布局 */
  const hb=document.getElementById('monthCals');
  if(hb&&!hb._wTrack&&window.ResizeObserver){
    hb._wTrack=1;
    hb._wRO=new ResizeObserver(es=>{ const w=Math.round(es[0].contentRect.width); if(w>0) hb._cw=w; });
    hb._wRO.observe(hb);
  }
}
/* 12-16 锁滚动：切屏重排期间内容高度会变，浏览器会把 window.scrollY 自动 clamp / 锚定，
   表现为「画面自己滚一下」。切屏这几百毫秒用户几乎不会主动滚，先记下 scrollY 锁住，
   任何非预期滚动都拉回；补间结束释放（带 900ms 兜底，防止个别路径漏释放）。 */
const _ysScrollLock={y:0,on:false,t:0,seek:false};
let _ysAnchorT=0,_ysAnchorRaf=0,_ysAnchorActive=false;
function ysEndScrollLock(){
  _ysScrollLock.on=false; clearTimeout(_ysScrollLock.t);
  /* 锚定补间还在跑时别提前放开 overflow-anchor，否则高度补间会把画面顶一下 */
  if(!_ysAnchorActive && !_ysAnchorT) document.documentElement.classList.remove('ys-anchor-lock');
}
function ysBeginScrollLock(){
  _ysScrollLock.y=window.scrollY; _ysScrollLock.on=true;
  document.documentElement.classList.add('ys-anchor-lock');
  clearTimeout(_ysScrollLock.t); _ysScrollLock.t=setTimeout(ysEndScrollLock,900);
}
function ysOnScrollLock(){
  if(!_ysScrollLock.on || _ysScrollLock.seek) return;
  if(Math.abs(window.scrollY-_ysScrollLock.y)>1){
    _ysScrollLock.seek=true;
    window.scrollTo({top:_ysScrollLock.y,behavior:'instant'});
    setTimeout(()=>{ _ysScrollLock.seek=false; },0);
  }
}
function ysHeightSnapshot(){
  ysBeginScrollLock();
  const snap={};
  document.querySelectorAll('.yslide').forEach(s=>{
    const v=s.querySelector('.yslide-view'); if(!v) return;
    const h=(v._ysH!=null?v._ysH:v.offsetHeight)||v.offsetHeight;
    snap[s.id]=h;
    v.style.height=h+'px';
  });
  /* 锁高度写入会同步触发一次锚定 clamp，当场拉回，别等到补间那帧才纠（否则偶发十几二十px跳） */
  ysOnScrollLock();
  return snap;
}
function ysHeightSettle(snap){
  if(!snap) return;
  /* 12-16b 生手感根因：旧版高度补间 340~520ms，而滑动 transform 固定 300ms，
     滑到位后框还在「抽」一两百毫秒；再加 ResizeObserver 到点后又「啪」地二次改高度。
     改法：高度与滑动同为 300ms / 同曲线 cubic-bezier(.22,.7,.2,1)，一气呵成、不再拖尾；
     图表/font 都在 done() 里同步画好了，这里量到的目标高度是准的，不用再挂 RO 跟尾二次弹跳。 */
  const DUR=300, EASE='cubic-bezier(.22,.7,.2,1)';
  /* 单 rAF：纠偏必须及时——双 rAF 会让快照后那帧的锚定跳晚一帧才拉回，偶发 +42px。
     与滑动同为 300ms/同曲线，滑动晚一帧启动看不出来，观感仍同步。 */
  requestAnimationFrame(()=>{
    /* 起补间这一帧先纠一次滚动：snapshot 锁高度那下浏览器可能已锚定跳了几像素 */
    ysOnScrollLock();
    let any=false;
    document.querySelectorAll('.yslide').forEach(s=>{
      const v=s.querySelector('.yslide-view'); if(!v) return;
      const old=snap[s.id]; if(old==null) return;
      const target=v.scrollHeight;
      if(Math.abs(target-old)<2){ v.style.height=''; return; }
      any=true;
      v.style.transition='height '+DUR+'ms '+EASE;
      v.style.height=old+'px'; void v.offsetHeight;
      v.style.height=target+'px';
      /* 写高度会同步触发一次滚动 clamp（scroll 事件还没派发），当场拉回 */
      ysOnScrollLock();
      clearTimeout(v._ysHT);
      v._ysHT=setTimeout(()=>{
        v.style.height='';
        v.style.transition='';
      },DUR+40);
    });
    /* 补间走完释放滚动锁（兜底 900ms 已在 ysBeginScrollLock 里挂好） */
    if(any) setTimeout(ysEndScrollLock,DUR+60);
    else ysEndScrollLock();
  });
}
/* 12-16 翻页动画期间（body.ys-flipping）把「强制量布局 / 挂手绘图」这类重活延后到滑完再做，
   否则切屏当帧主线程被占住，两页会停在起点、过一会儿才突然跳过去。 */
let _ysSilent=false;  /* 12-16 拖动预渲染期间：只切 .yslide 的屏状态，先不动顶部「全部/年份」开关与圆点，松手确认后再同步 */
function ysDefer(fn){
  if(document.body.classList.contains('ys-flipping')){ _ysFlipQueue.push(fn); return true; }
  return false;
}
function ysFlushDeferred(){
  const q=_ysFlipQueue; _ysFlipQueue=[];
  q.forEach(f=>{ try{ f(); }catch(e){ console.warn('ys defer',e); } });
}
function ysApply(pane,animate){
  ysPane=pane;
  if(!_ysSilent){
    document.querySelectorAll('.ysbar').forEach(b=>{
      b.dataset.pane=pane;
      b.querySelectorAll('.ysb-tab').forEach(t=>t.classList.toggle('on',+t.dataset.p===pane));
      const lab=b.querySelector('.ysb-y'); if(lab) lab.textContent=(pane&&curYear!=='all')?curYear:(years().filter(y=>monthsOfYear(y).length>0)[0]||new Date().getFullYear());
    });
    document.querySelectorAll('.ys-dots').forEach(d=>{
      d.querySelectorAll('.ys-dot').forEach(x=>x.classList.toggle('on',+x.dataset.p===pane));
    });
  }
  document.querySelectorAll('.yslide').forEach(s=>{
    s.dataset.pane=pane;
  });
}
/* 目标屏内容切换（年份屏/全部屏）：拖动预渲染与点击切屏共用 */
function ysSwitchPaneContent(pane){
  if(pane===1){
    const needYear=(curYear==='all'||curYear==null);
    if(needYear){
      const avail=years().filter(y=>monthsOfYear(y).length>0);
      const pick=avail.length?avail[0]:new Date().getFullYear();
      selectYear(pick);
    } else ysApply(1,false);
  }else{
    if(curYear!=='all') selectYear('all');
    else ysApply(0,false);
  }
}
/* 把当前屏内容冻结成静态快照（ghost）：留在原位继续滑出用。
   克隆里删掉 HTML 的 id（避免和新渲染内容抢 getElementById），保留 svg 内部 id（url(#..) 纹理引用）。 */
function ysMakeGhost(s,oldPane){
  const p=s.querySelector('.yslide-pane'), v=s.querySelector('.yslide-view');
  if(!p||!v) return null;
  /* 12-16 性能：pane 的位置/宽度用 ResizeObserver 缓存；没有时才读 offset*，避免切屏瞬间强制重排 */
  const GL=(p._oL!=null?p._oL:p.offsetLeft), GT=(p._oT!=null?p._oT:p.offsetTop);
  const W=Math.round(p._oW||p.offsetWidth||300);
  try{
    const ghost=p.cloneNode(true);
    ghost.querySelectorAll('[id]').forEach(el=>{ if(!(el.closest&&el.closest('svg'))) el.removeAttribute('id'); });
    ghost.querySelectorAll('.ys-only-all').forEach(e=>{ e.style.display=oldPane===0?'block':'none'; });
    ghost.querySelectorAll('.ys-only-year').forEach(e=>{ e.style.display=oldPane===1?'block':'none'; });
    ghost.classList.add('ys-ghost');
    ghost.style.cssText+=';position:absolute;left:'+GL+'px;top:'+GT+'px;width:'+W+'px;margin:0;transition:none;pointer-events:none;';
    const clip=document.createElement('div'); clip.className='ys-ghost-clip';
    clip.appendChild(ghost);
    return {clip, ghost, W};
  }catch(e){ return null; }
}
/* 12-16 轮播翻页（点击切屏用）：旧页快照与新页同时相向滑动，全程无空白。
   dir: -1=往年份屏(左滑)，+1=往全部屏(右滑)。 */
function ysFlip(s,dir,done){
  const p=s.querySelector('.yslide-pane'); if(!p){ if(done) done(); return; }
  const v=s.querySelector('.yslide-view'); if(!v){ if(done) done(); return; }
  clearTimeout(p._flipT);
  v.querySelectorAll('.ys-ghost-clip').forEach(n=>n.remove());
  const oldPane=s.dataset.pane==='1'?1:0;
  const g=ysMakeGhost(s,oldPane);
  const W=g?g.W:Math.round(p.offsetWidth||300);
  /* 12-15：先把新一年的内容/手绘图画好，再开始滑动。
     旧版先进 ys-flipping 再 render，手绘图被延后到 500ms 后，用户就看到「切过去等一秒图才变」。
     这里在起滑前同步补画；高度补间仍留到滑完，不占起滑当帧。 */
  _ysPrepping=true;
  try{
    if(done) done();
    if(document.body.classList.contains('hand')&&window.MC){
      if(_hfsRaf){ cancelAnimationFrame(_hfsRaf); _hfsRaf=0; }
      try{ mountHandCharts(); }catch(e){ console.warn('prefill hand',e); }
      /* 12-16：字体放大必须在起滑前同步做完（只扫这一屏，不碰全页）。
         旧的 _hfsFlush() 此刻 MutationObserver 还没排进任务，等于空跑；随后排进来的那次
         又被 ys-flipping 挡进 500ms 延后队列，滑动动画(340ms)早结束了字才放大 → 肉眼看到
         「滑过来字小、滑完字突然变大」。这里直接对本屏子树同步放大，滑入时字号就已是最终值。 */
      try{ handFontScale(s); }catch(e){ console.warn('prefill font',e); }
    }
  } finally { _ysPrepping=false; }
  document.body.classList.add('ys-flipping');
  /* 等 300ms 滑动 + 双 rAF 启动余量都结束再补做延后的重活，避免刚起滑就被长任务卡住 */
  clearTimeout(_ysFlipEndTimer);
  _ysFlipEndTimer=setTimeout(()=>{ document.body.classList.remove('ys-flipping'); ysFlushDeferred(); },500);
  if(g){
    g.ghost.style.transform=p.style.transform||'translate3d(0,0,0)';
    v.appendChild(g.clip);
  }
  p.style.transition='none';
  p.style.transform='translate3d('+(-dir*W)+'px,0,0)';
  /* 12-16 性能：不再读 p.offsetWidth 强制同步布局（手绘版切完内容后这一下要几百毫秒~1 秒）。
     改成双 rAF：第一帧让浏览器把新内容摆到对侧并完成排版，第二帧再挂 transition 滑回 0。 */
  requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      const tr='transform .3s cubic-bezier(.22,.7,.2,1)';
      if(g){ g.ghost.style.transition=tr; g.ghost.style.transform='translate3d('+(dir*W)+'px,0,0)'; }
      p.style.transition=tr;
      p.style.transform='translate3d(0,0,0)';
      p._flipT=setTimeout(()=>{
        if(g&&g.clip.parentNode) g.clip.remove();
        p.style.transition=''; p.style.transform='';
      },340);
    });
  });
}
function ysCloseMenus(){ document.querySelectorAll('.ysb-menu.on').forEach(m=>m.classList.remove('on')); }
function ysOpenYearMenu(ch,ev){
  if(ev) ev.stopPropagation();
  const menu=document.getElementById('ysbmenu-'+ch); if(!menu) return;
  const wasOn=menu.classList.contains('on'); ysCloseMenus();
  if(wasOn) return;
  const opts=[{y:'all',label:'全部',note:'总账'}].concat(years().map(y=>{
    const has=monthsOfYear(y).length>0;
    return {y:y,label:y+' 年',note:has?((yearBookCount(y)||0)+' 本'):'待续'};
  }));
  menu.innerHTML='<div class="ymenu-hd">按年份翻看</div>'+opts.map(o=>{
    const arg=(o.y==='all')?"'all'":String(o.y);
    return `<div class="ymenu-it${String(o.y)===String(curYear)?' on':''}" onclick="ysPickYear(${arg},event,'${ch}')"><span>${o.label}</span><span class="yc">${o.note}</span></div>`;
  }).join('');
  menu.classList.add('on');
}
function ysPickYear(y,ev,ch){
  if(ev) ev.stopPropagation();
  ysCloseMenus();
  const target=(y==='all')?'all':Number(y);
  if(String(target)===String(curYear)){ ysApply(target==='all'?0:1,false); return; }
  selectYear(target);
  ysAnchorChapter(ch);
}
/* 12-23b：点某章「全部 / 2026」后把该章标题带到吸顶线再开始读。
   旧版等 420ms 才解滚动锁、再 instant 硬跳，期间滚动锁与浏览器锚定互拉 + 突然瞬移，就是「卡一下」。
   现在：点击即解除滚动钳制但保留 overflow-anchor:none，翻页补间收尾后用一段 260ms easeOutCubic
   平滑滚到本章标题线；动画期间冻结吸顶重排，落点只同步一次，用户手动滚动立刻让位。 */
function ysAnchorStop(){
  clearTimeout(_ysAnchorT); _ysAnchorT=0;
  if(_ysAnchorRaf) cancelAnimationFrame(_ysAnchorRaf);
  _ysAnchorRaf=0; _ysAnchorActive=false;
  document.removeEventListener('wheel',ysAnchorStop,true);
  document.removeEventListener('touchstart',ysAnchorStop,true);
  if(!_ysScrollLock.on) document.documentElement.classList.remove('ys-anchor-lock');
}
function ysAnchorChapter(ch){
  if(!ch) return;
  ysAnchorStop();
  /* 只关滚动钳制，不松开 overflow-anchor：高度补间期间不能让浏览器重新锚定 */
  _ysScrollLock.on=false; clearTimeout(_ysScrollLock.t);
  document.documentElement.classList.add('ys-anchor-lock');
  _ysAnchorT=setTimeout(()=>{
    _ysAnchorT=0;
    const bar=document.querySelector('.ysbar[data-ch="'+ch+'"]');
    const head=(bar&&bar.closest('.rpt-chap'))||bar;
    if(!head){ ysEndScrollLock(); return; }
    /* 先还原吸顶态再量原始位置，避免把 fixed 态坐标当成文档坐标 */
    try{ if(typeof chapStickyReset==='function') chapStickyReset(); }catch(e){}
    const startY=window.scrollY||0;
    const line=document.body.classList.contains('hide-top')?8:70;
    const target=Math.max(0,Math.round(head.getBoundingClientRect().top+startY-line));
    if(Math.abs(target-startY)<3){
      ysEndScrollLock();
      try{ if(typeof chapStickyUpdate==='function') chapStickyUpdate(); }catch(e){}
      return;
    }
    const down=target>startY;
    document.body.classList.toggle('hide-top',down);
    _ysAnchorActive=true;
    document.addEventListener('wheel',ysAnchorStop,{passive:true,capture:true});
    document.addEventListener('touchstart',ysAnchorStop,{passive:true,capture:true});
    const DUR=260, t0=performance.now();
    const step=now=>{
      if(!_ysAnchorActive) return;
      const p=Math.min(1,(now-t0)/DUR);
      const e=1-Math.pow(1-p,3);
      const y=Math.round(startY+(target-startY)*e);
      window.scrollTo({top:y,behavior:'instant'});
      if(p<1){ _ysAnchorRaf=requestAnimationFrame(step); return; }
      _ysAnchorActive=false; _ysAnchorRaf=0;
      document.removeEventListener('wheel',ysAnchorStop,true);
      document.removeEventListener('touchstart',ysAnchorStop,true);
      ysEndScrollLock();
      try{ if(typeof chapStickyUpdate==='function') chapStickyUpdate(); }catch(e){}
    };
    _ysAnchorRaf=requestAnimationFrame(step);
    head.classList.remove('ys-anchor-flash'); void head.offsetWidth;
    head.classList.add('ys-anchor-flash');
    setTimeout(()=>head.classList.remove('ys-anchor-flash'),1100);
  },340);
}
function ysGo(ch,pane,ev,opts){
  if(ev) ev.stopPropagation();
  ysCloseMenus();
  opts=opts||{};
  const s=document.getElementById('yslide-'+ch);
  const cur=s?+s.dataset.pane:0;
  /* 真正的内容切换 */
  const doSwitch=()=>ysSwitchPaneContent(pane);
  if(pane!==cur && s && !opts.noFlip){
    /* 统一的连续平移：拖动与点击都走这里。opts.dir 让拖动沿用手指方向；
       点击时按目标屏推断方向（去年份向左、回全部向右）。 */
    const dir=opts.dir!=null?opts.dir:(pane===1?-1:1);
    ysFlip(s,dir,doSwitch);
  }else{
    doSwitch();
  }
  /* 12-16 点「年份 ▾」：在全部屏只切到年份视图，不弹菜单挡内容；
     已在年份屏再点才展开选年菜单（此时不重放平移，直接弹）。 */
  if(ev && pane===1 && cur===1){ const menu=document.getElementById('ysbmenu-'+ch);
    if(menu && !menu.classList.contains('on')) ysOpenYearMenu(ch,ev); }
  /* 点击切「全部 / 2026」（非拖动）时把本章标题锚到视口顶部 */
  if(pane!==cur && !opts.dir && !opts.noAnchor) ysAnchorChapter(ch);
}
/* 12-16 双页相邻轮播：手指拖动到一定距离时，先在手指还按着的时候把下一屏渲染好、
   紧贴在旧屏旁边（旧屏冻结为 ghost 快照）；拖动过程中两屏像轨道一样一起跟手，
   下一屏从侧边跟着露出来；松手时直接无缝吸附，松手瞬间不再做任何渲染/布局（之前的版本在
   松手时克隆+渲染+强制布局，主线程被堵 50ms~数百毫秒，看起来就是「卡一下再跳」）。 */
function ysBindSwipe(){
  document.querySelectorAll('.yslide').forEach(s=>{
    if(s._ysBound) return; s._ysBound=true;
    const v=s.querySelector('.yslide-view'), p=s.querySelector('.yslide-pane');
    if(!v||!p) return;
    let x0=null,y0=null,drag=false,moved=false;
    let prep=null, startPane=0, prevYear=null;
    const skip=e=>{
      const h=e.target&&e.target.closest&&e.target.closest('.year-heat');
      return !!(h&&h.scrollWidth>h.clientWidth+4);
    };
    const dropPrep=()=>{
      if(!prep) return;
      try{ if(prep.clip&&prep.clip.parentNode) prep.clip.remove(); }catch(e){}
      prep=null;
    };
    /* 方向确认后预渲染目标屏：旧内容冻结成 ghost 留在原位，真 pane 渲染新内容摆到对侧 */
    const startPrep=(dir)=>{
      const g=ysMakeGhost(s,startPane); if(!g) return null;
      const hSnap=ysHeightSnapshot();   /* 锁住外框当前高度，拖动中框高不跳 */
      g.ghost.style.transform=p.style.transform||'translate3d(0,0,0)';
      v.appendChild(g.clip);
      _ysSilent=true;   /* 预渲染：先不同步顶部开关与圆点，松手确认后再同步 */
      try{ ysSwitchPaneContent(startPane?0:1); }
      catch(e){ console.warn('drag prep',e); }
      finally{ _ysSilent=false; }
      return {ghost:g.ghost, clip:g.clip, W:g.W, dir:dir, hSnap:hSnap, prevYear:prevYear};
    };
    const begin=(x,y,e)=>{
      if(skip(e)) return;
      dropPrep(); p.style.transition=''; p.style.transform='';
      x0=x; y0=y; drag=true; moved=false;
      startPane=s.dataset.pane==='1'?1:0;
      prevYear=curYear;
      document.body.classList.add('ys-busy');  /* 拖动期间暂停手绘/季节常驻动画，避免跟手掉帧 */
    };
    let raf=0, mx=0, my=0;
    const paint=()=>{
      const dx=mx-x0, dy=my-y0;
      if(!moved){
        if(Math.abs(dx)<8) return;
        if(Math.abs(dx)<Math.abs(dy)*1.1){ drag=false; moved=false; document.body.classList.remove('ys-busy'); return; }
        moved=true;
      }
      /* 左滑(全部→年份，dir=-1)、右滑(年份→全部，dir=+1)；反方向到头给阻尼 */
      const validDir=(startPane===0&&dx<0)||(startPane===1&&dx>0);
      if(validDir && !prep && Math.abs(dx)>=12){
        prep=startPrep(startPane===0?-1:1);
      }
      if(prep){
        const d=dx;
        p.style.transition='none';
        prep.ghost.style.transform='translate3d('+d.toFixed(1)+'px,0,0)';
        p.style.transform='translate3d('+(d-prep.dir*prep.W).toFixed(1)+'px,0,0)';
        return;
      }
      let d=dx;
      if(!validDir) d*=0.35;
      p.style.transition='none';
      p.style.transform='translate3d('+d.toFixed(1)+'px,0,0)';
    };
    /* 跟手位移合并到每一帧写一次，避免高刷屏上疯狂改样式掉帧 */
    const move=(x,y)=>{
      if(!drag||x0==null) return;
      mx=x; my=y;
      if(raf) return;
      raf=requestAnimationFrame(()=>{ raf=0; paint(); });
    };
    const finish=(x,y)=>{
      if(!drag) return;
      if(raf){ cancelAnimationFrame(raf); raf=0; }
      drag=false;
      document.body.classList.remove('ys-busy');
      const dx=(x==null?x0:x)-x0, dy=(y==null?y0:y)-y0;
      x0=null; y0=null;
      if(!moved){
        /* 没拖动：把可能的一点点位移平滑归位 */
        p.style.transition='transform .2s ease-out';
        p.style.transform='translate3d(0,0,0)';
        setTimeout(()=>{ p.style.transition=''; },220);
        return;
      }
      moved=false;
      const at1=startPane===1;
      const passed=Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.2;
      /* 左滑=去年份屏、右滑=回全部屏；已经在该方向尽头就放弃（回弹） */
      const canGo=passed && ((dx<0 && !at1)||(dx>0 && at1));
      if(prep && canGo){
        /* 松手即吸附：两屏已经就位，直接同时滑到终点，没有任何阻塞工作 */
        const g=prep.ghost, clip=prep.clip, W=prep.W, pd=prep.dir, hSnap=prep.hSnap;
        prep=null;
        s._ysNoClick=true; setTimeout(()=>{ s._ysNoClick=false; },650);
        ysApply(curYear==='all'?0:1,false);   /* 顶部「全部/年份」与圆点此刻同步到位 */
        if(hSnap) ysHeightSettle(hSnap);      /* 外框高度跟着一起平滑过渡 */
        const tr='transform .3s cubic-bezier(.22,.7,.2,1)';
        g.style.transition=tr; g.style.transform='translate3d('+(pd*W)+'px,0,0)';
        p.style.transition=tr; p.style.transform='translate3d(0,0,0)';
        clearTimeout(s._ysFlipClean);
        s._ysFlipClean=setTimeout(()=>{
          if(clip&&clip.parentNode) clip.remove();
          p.style.transition=''; p.style.transform='';
        },330);
        return;
      }
      if(prep){
        /* 没过阈值/方向无效：两屏一起弹回，回位后撤掉快照并还原旧内容 */
        const g=prep.ghost, clip=prep.clip, W=prep.W, pd=prep.dir, py=prep.prevYear;
        prep=null;
        const tr='transform .24s cubic-bezier(.22,.7,.2,1)';
        g.style.transition=tr; g.style.transform='translate3d(0,0,0)';
        p.style.transition=tr; p.style.transform='translate3d('+(-pd*W)+'px,0,0)';
        clearTimeout(s._ysCancelT);
        s._ysCancelT=setTimeout(()=>{
          /* 此时旧屏快照仍盖在最上面，还原渲染过程不可见 */
          if(String(curYear)!==String(py)){
            try{ selectYear(py==='all'?'all':py); }catch(e){ console.warn('drag cancel',e); }
          }
          if(clip&&clip.parentNode) clip.remove();
          p.style.transition=''; p.style.transform='';
        },260);
        return;
      }
      if(!canGo){
        p.style.transition='transform .22s ease-out';
        p.style.transform='translate3d(0,0,0)';
        setTimeout(()=>{ p.style.transition=''; },240);
        return;
      }
      /* 极快甩动：方向有效但没来得及预渲染就松手 —— 回退到点击翻页路径 */
      s._ysNoClick=true; setTimeout(()=>{ s._ysNoClick=false; },650);
      ysGo(s.dataset.ch||'01',at1?0:1,null,{dir:at1?1:-1});
    };
    /* 拖动后别让图上的元素再收到那一下 click（气泡/散点/书架条目） */
    v.addEventListener('click',e=>{
      if(s._ysNoClick){ e.stopPropagation(); e.preventDefault(); }
    },true);
    v.addEventListener('touchstart',e=>{ const t=e.touches[0]; begin(t.clientX,t.clientY,e); },{passive:true});
    v.addEventListener('touchmove',e=>{ const t=e.touches[0]; move(t.clientX,t.clientY); },{passive:true});
    v.addEventListener('touchend',e=>{ const t=e.changedTouches[0]; finish(t.clientX,t.clientY); },{passive:true});
    v.addEventListener('touchcancel',()=>finish(null,null),{passive:true});
    v.addEventListener('mousedown',e=>{ if(e.button!==0) return; begin(e.clientX,e.clientY,e); });
    window.addEventListener('mousemove',e=>{ if(drag) move(e.clientX,e.clientY); });
    window.addEventListener('mouseup',e=>{ if(drag) finish(e.clientX,e.clientY); });
  });
}
/* 年份选项：全部 + 数据里出现过的年份 + 次年占位；随数据更新自动往后长。
   all 用字符串，年份用数字，故比较/传参都要注意类型（selectYear 里用 String 归一化）。 */
function years(){ const s=[...new Set(MONTHLY.map(x=>x.y||2026))]; s.push(new Date().getFullYear()+1); return [...new Set(s)].sort((a,b)=>b-a); }
function monthsOfYear(y){ if(y==='all'||y==null) return MONTHLY.slice().sort((a,b)=>(a.y-b.y)||(a.m-b.m)); return MONTHLY.filter(x=>(x.y||2026)===y).sort((a,b)=>a.m-b.m); }
function renderYearTabs(){
  const menu=document.getElementById('mmenu');
  const valid=['all',...years()];
  if(curYear==null || !valid.map(String).includes(String(curYear))) curYear='all';
  if(!menu) return;
  const totalN=ALL.filter(isRead).length;
  const opts=[{y:'all',label:'全部',note:totalN+' 本'}].concat(years().map(y=>{
    const has=monthsOfYear(y).length>0;
    return {y:y,label:y+' 年',note:has?((yearBookCount(y)||0)+' 本'):'待续'};
  }));
  menu.innerHTML='<div class="ymenu-hd">按年份翻看</div>'+opts.map(o=>{
    const arg=(o.y==='all')?"'all'":String(o.y);  /* 数字年份就传数字，别传字符串 */
    return `<div class="ymenu-it${String(o.y)===String(curYear)?' on':''}" data-y="${o.y}" onclick="selectYear(${arg})"><span>${o.label}</span><span class="yc">${o.note}</span></div>`;
  }).join('');
  const mini=document.getElementById('mminiTxt'); if(mini) mini.textContent=(curYear==='all'?'年份':curYear);
}
function toggleMonthYearMenu(e){
  if(e) e.stopPropagation();
  const menu=document.getElementById('mmenu'), mini=document.getElementById('mmini');
  if(!menu||!mini) return;
  const on=menu.classList.toggle('on');
  mini.classList.toggle('open',on);
}
/* 回顾页：年度 / 月度左右分段（与导读「在读/拓展」同款滑块） */
let revPane='year';
function selectYear(y){
  /* 年份菜单传字符串、抽屉/路由传数字，统一成数字，否则 monthsOfYear/booksForYear
     严格相等会判成空年份，把年记的 01/02/03 全清空。 */
  if(y!=='all') y=Number(y);
  /* 12-17 s：微信里不写 URL，但年份要记住，刷新后仍能回到这一年 */
  if(IS_WX) SS.set('__year',String(y));
  const menu=document.getElementById('mmenu'), mini=document.getElementById('mmini');
  if(menu) menu.classList.remove('on');
  if(mini) mini.classList.remove('open');
  if(y===curYear) return;
  const hSnap=ysHeightSnapshot();
  const prevPane=ysPane;
  curYear=y;
  const mt=document.getElementById('mminiTxt'); if(mt) mt.textContent=(y==='all'?'年份':y);
  /* 12-14 双屏联动：年份→年份屏，全部→全部屏；只在屏状态真的变化时播放滑动 */
  const newPane=(y==='all')?0:1;
  ysApply(newPane,newPane!==prevPane);
  const ms=monthsOfYear(y);
  /* 与 renderMonthly 的 key 口径保持一致：全部模式存 'y-m'，单年存 m */
  curMon=ms.length?(y==='all'?ms[ms.length-1].y+'-'+ms[ms.length-1].m:ms[ms.length-1].m):null;
  renderMonthly();
  renderSideYears();
  /* 12-23：年份切换只重绘接入年份口径的卡（02 单年坐标 / 03 同心圆 / 评分光谱 / 主题版图 /
     眼睛与耳朵 / 偏好的阅读时间 / 词云↔三问 / ISFP↔读完之后），不再整页重建 04-09 */
  if(document.getElementById('sec-map').classList.contains('on')){
    try{ renderTasteSlot(); }catch(e){ console.warn('taste slot',e); }
    try{ if(window.renderYearVariantCards) window.renderYearVariantCards(); }catch(e){ console.warn('year variant cards',e); }
  }
  /* 12-16 性能：画框高度与滑动动画同步补间，滑到位时框也到位。
     旧版把补间塞进 _ysFlipQueue 等 500ms 才做，于是「滑完→再抽 340ms」，两屏内容差越大越明显卡。
     拖动路径（finish）本就同步补间，点击这里对齐成同一行为。 */
  if(!_ysSilent) ysHeightSettle(hSnap);
}
/* 划线打字机：从全部划线随机抽一池，逐字显示，轻点切下一条 */
let _monQuotePool=[], monQuoteRot=0, _monQuoteKey='';
function buildMonQuotePool(){
  /* 同一个月重复渲染（如切有图/无图）不再重抽，避免划线跟着跳变 */
  const key=curYear+'-'+curMon;
  if(_monQuotePool.length && key===_monQuoteKey) return;
  _monQuoteKey=key;
  /* 只用「这个月」自己的划线，绝不混其他月份。
     cat_lines.json 是全量划线源（如奥德赛9条），monthly.highlights 只是精选摘要——
     两源都按当月 m 取并去重，保证「这个月的划线」是全部而非一句。 */
  const seen=new Set(), own=[];
  const push=(text,book)=>{
    if(!text) return;
    const key=String(text).trim();
    if(!key||seen.has(key)) return;
    seen.add(key); own.push({t:key,b:book||''});
  };
  const _mo=(curYear==='all'?monthsOfYear('all').find(x=>String(x.y+'-'+x.m)===String(curMon)):monthsOfYear(curYear).find(x=>String(x.m)===String(curMon)))||{};
  const _mm=+_mo.m, _my=+_mo.y;
  (CAT_QUOTES||[]).filter(x=>x.m===_mm).forEach(x=>push(x.t,x.b));
  const d=_mo;
  (d.highlights||[]).forEach(h=>push(h.text,h.book));
  /* 每月最多展示 10 句：先打乱全量再截取，轮转只在这 10 句里，避免"几百句"吓人 */
  _monQuotePool=_shuffle(own).slice(0,10);
  monQuoteRot=0;
}
function monQuoteCards(){
  const q=_monQuotePool[monQuoteRot%Math.max(1,_monQuotePool.length)];
  if(!q) return '';
  return `<div class="mon-qcard"><div class="qt">${esc(q.t)}</div><div class="qb">— 《${esc(q.b)}》</div></div>`;
}
function typeMonQuote(){
  const st=document.querySelector('.mon-qstage');
  if(!st||!_monQuotePool.length) return;
  /* 整句淡入上浮；重建 DOM 触发 CSS 动画，不用逐字定时器 */
  st.innerHTML=monQuoteCards();
  const pg=document.getElementById('monQProg');
  if(pg) pg.textContent=(monQuoteRot%_monQuotePool.length+1)+'/'+_monQuotePool.length;
}
function rotateMonQuotes(){
  if(_monQuotePool.length<2) return;
  monQuoteRot=(monQuoteRot+1)%_monQuotePool.length;
  typeMonQuote();
}
function renderMonthly(){
  if(!MONTHLY.length) return;
  renderRingCloud(curYear);   /* 同心圆跟随年份切换：每年一图 */
  renderYearTabs();
  /* 年度/月度共用同一个年份；无数据年只留一句空状态。
     年度块与月度块已合并进足迹页，旧的年度/月度分段（revSeg/revPane*）已移除。 */
  const ms=monthsOfYear(curYear);
  const emp=document.getElementById('monYearEmpty'),
        tabs=document.getElementById('monTabs'), panel=document.getElementById('monPanel'),
        ah=document.getElementById('annualHeadTxt');
  if(ah) ah.textContent='这一年的刻度';  /* 12-14 按卡重组：01 章改名，年份已由顶部下拉承载 */
  if(!ms.length){
    const hc=document.getElementById('hoursChart'); if(hc) hc.innerHTML='';
    const hb=document.getElementById('sbKpis'); if(hb) hb.innerHTML='';
    const mc=document.getElementById('monthCals'); if(mc) mc.innerHTML='';
    if(tabs) tabs.innerHTML=''; if(panel) panel.innerHTML='';
    if(emp){ const e1=emp.querySelector('.e1'); if(e1) e1.textContent=curYear+' 年还没有阅读记录'; emp.style.display=''; }
    return;
  }
  if(emp) emp.style.display='none';
  renderYearBoard(curYear);
  /* 月度柱状图已按用户要求移除（由 mon-tabs 关键词板块顶替） */
  /* 12-23b 日历页不在前台时跳过月面板重绘（省 ~30ms 足迹切年份的主线程耗时），进日历页时补刷 */
  const _calSec=document.getElementById('sec-cal');
  if(!_calSec||_calSec.classList.contains('on')) renderCalMonthPanel();
}

/* 日历下方的「这个月的书」：跟随日历当前月份。
   书单口径＝当月日历上出现过的书（与日历同口径：单日 ≥180 秒；听书专辑同日历）：
   - 在当月读完的 → 右上角评分角标 + 「本月读完/听完」；
   - 当月出现过但没在当月读完的 → 「在读」。
   同一本 10 月读到 11 月、12 月才读完：10 月和 11 月都标「在读」，到读完的那个月才变「读完」。
   在读进度只在当前月显示（历史月份没有当时的进度快照，不拿现在的百分比冒充当月进度）。 */
function renderCalMonthPanel(){
  const panel=document.getElementById('monPanel');
  if(!panel) return;
  const B=window.__BUNDLE__||{};
  const db=(B['book_daily_full.json']||{}).dayBooks||{};
  const lday=(B['listen_daily.json']||{}).days||{}, lnames=(B['listen_named.json']||{}).names||{};
  const allDays=Object.keys(db).sort();
  let ym=(typeof _rcState!=='undefined'&&_rcState.ym)||'';
  if(!ym) ym=allDays.length?allDays[allDays.length-1].slice(0,7):'';
  const latestYm=allDays.length?allDays[allDays.length-1].slice(0,7):'';
  const isCurMonth=ym===latestYm;
  const [y,m]=ym.split('-').map(Number);
  const d=MONTHLY.find(x=>(x.y||2026)===y&&x.m===m);
  const baseName=t=>String(t||'').replace(/[（(][^）)]*[）)]\s*$/,'').trim();
  const findRec=t=>ALL.find(x=>x.t===t)||ALL.find(x=>x.t===baseName(t))||{};
  const rankCls={'夯':'hang','顶级':'top','人上人':'above','NPC':'npc','拉完了':'low'};
  const rateOf=t=>RATINGS[t]||RATINGS[baseName(t)]||RATINGS[String(t).replace(/[？?！!]/g,'')]||'';
  const finInMonth=t=>{ const ts=(BOOK_FINISH||{})[t]; if(!ts) return false; const dt=new Date(ts*1000); return dt.getFullYear()===y&&dt.getMonth()+1===m; };

  /* 1) 当月日历里出现过的书（顺序＝首次出现在日历上的顺序） */
  const seen=[], seenSet={};
  allDays.forEach(day=>{
    if(day.slice(0,7)!==ym) return;
    (db[day]||[]).forEach(([t,sec])=>{ if(sec<180) return; const k=baseName(t); if(!seenSet[k]){ seenSet[k]=1; seen.push(t); } });
    if((lday[day]||0)>=180){ const an=lnames[day]; if(an){ const k=baseName(an); if(!seenSet[k]){ seenSet[k]=1; seen.push(an); } } }
  });

  /* 2) 当月读完集合：有月度小结用 monthly.books（和小结「本月读完 N 本」同口径）；没有小结用读完时间落在当月 */
  const doneSet={};
  if(d) d.books.forEach(b=>{ doneSet[baseName(b.t||b)]=1; });
  else Object.keys(BOOK_FINISH||{}).forEach(t=>{ if(finInMonth(t)) doneSet[baseName(t)]=1; });
  let doneBooks=d?d.books.slice():Object.keys(BOOK_FINISH||{}).filter(finInMonth).map(t=>{ const r=findRec(t); return {t:r.t||baseName(t),a:r.a||'',c:r.c||'',i:r.i||''}; });
  let doingBooks=seen.filter(t=>!doneSet[baseName(t)]).map(t=>{ const r=findRec(t); return {t:r.t||baseName(t),a:r.a||'',c:r.c||'',i:r.i||''}; });
  /* 12-23：本月书单按胃口固定顺序排——🍚主食 → 🍲菜肴 → 🍰甜点 → 🍷酒饮，同组沿用原顺序，听书/无归类排末尾 */
  const G_RANK={'主食':0,'菜肴':1,'甜点':2,'酒饮':3};
  const gRankOf=t=>{ const g=(findRec(t)||{}).g||''; return G_RANK[g]!=null?G_RANK[g]:9; };
  doneBooks=doneBooks.slice().sort((a,b)=>gRankOf(a.t)-gRankOf(b.t));
  doingBooks=doingBooks.slice().sort((a,b)=>gRankOf(a.t)-gRankOf(b.t));

  const cbOf=b=>{ const r=findRec(b.t)||{}; return Object.assign({},r,{t:b.t,a:b.a||r.a||'',c:b.c||r.c||'',i:b.i||r.i||''}); };
  /* 读完日期：真实完成时间戳 M.D，放在书名前（ Book_finish_time 无记录的书不显示） */
  const finDate=t=>{ const ts=(BOOK_FINISH||{})[t]||(BOOK_FINISH||{})[baseName(t)]; if(!ts) return ''; const d0=new Date(ts*1000); return (d0.getMonth()+1)+'.'+String(d0.getDate()).padStart(2,'0'); };
  /* 紧凑书目行：小封面 + 单行书名（不换行，超出省略）+ 第二行状态小标（评分/在读） */
  const bookRow=(b,i)=>{
    const rec=findRec(b.t)||{}, cb=cbOf(b), bid=cb.i, isAudio=!!rec.audio;
    const cover=coverHTML(cb,'mbook-cover','');
    const rk=rateOf(b.t), rcls=rankCls[rk]||'above';
    const gEm=gIcon(rec.g);
    const fd=finDate(b.t);
    const meta=rk?`<span class="mtag">${gEm?'<i class="mtag-em">'+gEm+'</i>':''}<i class="rkdot r-${rcls}"></i>${esc(rk)}</span>`:`<span class="mtag">${gEm?'<i class="mtag-em">'+gEm+'</i>':''}<i class="rkdot"></i>${isAudio?'听完':'读完'}</span>`;
    return `<div class="mrow" style="--i:${Math.min(i,8)}" ${bid?`onclick="openBook('${esc(bid)}')" role="button" tabindex="0"`:''} title="${esc(b.t)} · ${esc(cleanAuthor(cb.a))} · ${isAudio?'本月听完':'本月读完'}${fd?' · '+fd:''}${rk?' · 评分 '+esc(rk):''}">
      <span class="mrow-cv">${cover}</span>
      <span class="mrow-info"><span class="mrow-t">${fd?`<i class="mrow-d">${fd}</i>`:''}${isAudio?'🎧 ':''}${esc(b.t)}</span>${meta}</span>
    </div>`;
  };
  const doingCard=(b,i)=>{
    const rec=findRec(b.t)||{}, cb=cbOf(b), bid=cb.i, isAudio=!!rec.audio;
    const cover=coverHTML(cb,'mbook-cover','');
    /* 在读统一只标「在读」，不再展示进度百分比（12 月也一样） */
    const gEm=gIcon(rec.g);
    const tag=`<span class="mtag now">${gEm?'<i class="mtag-em">'+gEm+'</i>':''}<i class="rkdot rk-now"></i>在读</span>`;
    const tip='在读';
    return `<div class="mrow" style="--i:${Math.min(i,8)}" ${bid?`onclick="openBook('${esc(bid)}')" role="button" tabindex="0"`:''} title="${esc(b.t)} · ${esc(cleanAuthor(cb.a))} · ${tip}">
      <span class="mrow-cv">${cover}</span>
      <span class="mrow-info"><span class="mrow-t">${isAudio?'🎧 ':''}${esc(b.t)}</span>${tag}</span>
    </div>`;
  };

  let h='';
  if(!d){
    const dayN=allDays.filter(k=>k.startsWith(ym)).length;
    h=`<div class="mon-panel" key="${y}-${m}"><div class="mon-head"><div class="mon-title">${m} 月</div><div class="mon-title-en">这个月还没写成月度小结</div></div><div class="mon-summary">日历里记着 ${dayN} 天的阅读，月度小结还没整理出来。</div>`;
  }else{
    const totalBooks=d.books.length;
    buildMonQuotePool();
    h=`<div class="mon-panel" key="${d.y}-${d.m}">`;
    if(_monQuotePool.length){
      h+=`<div class="mon-qstack"><div class="mon-qhd">这个月的划线<span class="qhint">${_monQuotePool.length} 句${_monQuotePool.length>1?' · 轻点换一句':''}</span><span class="mon-qprog" id="monQProg">1/${_monQuotePool.length}</span></div><div class="mon-qstage" onclick="rotateMonQuotes()"></div></div>`;
    }
    h+=`<div class="mon-head">
      <div class="mon-title">${d.cn}</div>
      <div class="mon-title-en">${d.en}${d.keywords.length?` <span class="mon-kwline">关键词 · ${d.keywords.map(esc).join(' / ')}</span>`:''}</div>
      <div class="mon-metrics">
        <div class="metric"><div class="mv">${totalBooks}</div><div class="ml">本月读完</div></div>
        <div class="metric"><div class="mv">${doingBooks.length}</div><div class="ml">本月读过</div></div>
        <div class="metric"><div class="mv">${d.hours}</div><div class="ml">阅读小时</div></div>
      </div>`;
    if(d.summary) h+=`<div class="mon-summary">${esc(d.summary)}</div>`;
    h+=`</div>`;
  }
  /* 读完的书合成一张卡（听书用 🎧 标在书名前），不再拆听书/阅读两张卡、也避免单本时出现空荡的大框 */
  h+=`<div class="mon-sec-hd">本月读完 · ${doneBooks.length} 本</div>`+
    `<div class="mlist${doneBooks.length===1?' solo':''}">`+
    (doneBooks.length?doneBooks.map((b,i)=>bookRow(b,i)).join(''):'<div class="mrow mrow-empty">这个月还没有读完的书</div>')+
    `</div>`;
  if(doingBooks.length){
    h+=`<div class="mon-sec-hd now-hd">本月在读 · ${doingBooks.length} 本</div><div class="mlist${doingBooks.length===1?' solo':''}">${doingBooks.map((b,i)=>doingCard(b,i)).join('')}</div>`;
  }
  h+=`</div>`;
  panel.innerHTML=h;
  const el=panel.querySelector('.mon-panel');
  if(el){ el.style.animation='none'; void el.offsetWidth; el.style.animation=''; }
  typeMonQuote();
}
function selectMon(m){
  if(m===curMon) return;
  curMon=m;
  renderMonthly();
  const act=document.querySelector('.mon-tab.on');
  if(act) act.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});
}

/* ============ 成就页：段位 / 里程碑 / 徽章，全部由真实数据现算 ============
   数据口径（换电脑改数字不用动这里，改 data/*.json 即可）：
   - 已读：isRead(b)（书架 r=1 且未取消，或手动加入）
   - 时长：totalDur()（DAILY 求和，秒→时分）
   - 连续天数 / 单日峰值 / 夜读占比 / 听书时长：DAILY + RHYTHM
   - 国家 / 大洲：书的 n 字段（背景国家），沿用 CONTINENT_OF 映射
   - 里程碑日期：READ_TIME（每本书的最早阅读时间戳） */
const ACH_TAG={ranks:'按本数',epi:'读过的范围',journey:'一路读下来',country:'按国家',appetite:'按胃口',theme:'按题材',trifle:'阅读日常'};
const ACH_COLOR={ranks:'#9A6E5B',epi:'#7E8C72',journey:'#8E7A9B',country:'#B0765E',appetite:'#B98A50',theme:'#6E8A7E',trifle:'#8A7F9E'};
const ACH_CATS=['assets/cat/cat_stand_autumn.webp','assets/cat/cat_lie_spring.webp','assets/cat/cat_blink_summer.webp','assets/cat/cat_sleep_winter.webp','assets/cat/cat_tail.webp','assets/cat/cat_stand_spring.webp','assets/cat/cat_dizzy_autumn.webp','assets/cat/cat_lie_winter.webp'];
function achFmt(v){ v=Math.max(0,Math.round(v||0)); return v>=10000?(v/10000).toFixed(1).replace(/\.0$/,'')+'万':String(v); }
function achSpan(){
  const ks=Object.keys(DAILY||{}).filter(k=>(DAILY[k]|0)>0).sort();
  if(!ks.length) return '—';
  const f=s=>String(s).replace(/-/g,'.');
  return f(ks[0])+' — '+f(ks[ks.length-1]);
}
function achHow(tpl,n,name){
  n=Math.max(0,Math.round(n||0));
  const s=String(tpl||'').replace(/\{n\}/g,achFmt(n)).replace(/\{name\}/g,name||'');
  return s||'读完 '+achFmt(n)+' 本书';
}
/* 线圈手账贴纸：弹窗与页内二级小标题共用，每张贴纸写清小标题/条件/句子/获得日期 */
function achStickers(l){
  const isRank=l.key==='rank', unit=l.unit||'本';
  const cleanHead=s=>String(s==null?'':s).replace(/[，。；、：,\s]+$/g,'');
  const dotEmoji=CH_EMOJI[l.name]||({appetite:'🍜',theme:'📚',trifle:'🐾',rank:'🧭'}[l.grp]||'📖');
  return l.tiers.map((t,j)=>{
    const got=t.cur>=t.need;
    const cond=t.need===0?(isRank?'出发的那天':achHow(t.how||l.how,t.need,(t.howName||l.howName||l.name)))
      :(isRank?`读满 ${achFmt(t.need)} 本`:achHow(t.how||l.how,t.need,(t.howName||l.howName||l.name)));
    const place=String(t.place||''), line=String(t.line||'');
    const base=place.trim()?cleanHead(place)+'，'+line:line;
    const rawPaw=String(t.paw||'').replace(/^——\s*/,'').trim();
    const paw=rawPaw.indexOf('原句自带')>=0?'':rawPaw;
    const quote=paw?cleanHead(base)+'，'+paw:base;
    const tail=got?(t.doneDate?`${esc(String(t.doneDate).replace(/-/g,'.'))} 抵达`:'已抵达')
      :(j===l.lv+1?`还差 ${achFmt(Math.max(0,t.need-t.cur))}${esc(unit)}`:'还在远方');
    return `<div class="tl-item ${got?'got':'lock'} ${l.lv===j?'cur':''}">
      <span class="tl-node"></span><span class="tl-date">${esc(tail)}</span>
      <div class="jr-st ${got?'got':'lock'} ${l.lv===j?'cur':''}">
        <div class="jr-st-hd">${isRank?'':`<span class="jr-st-em">${dotEmoji}</span>`}<span class="jr-st-nm">${esc(t.name)}</span></div>
        <div class="jr-st-cond">达成条件：${esc(cond)}</div>
        <div class="jr-st-quote">「${esc(quote)}」</div>
      </div>
    </div>`;
  }).join('');
}
/* 成就页弹窗焦点管理：打开记下触发元素，Tab 在弹窗内循环，关闭归还焦点 */
let _modalTrigger=null;
function trapModalTab(e,modal){
  if(!modal.classList.contains('on')) return;
  if(e.key!=='Tab') return;
  const f=[...modal.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null);
  if(!f.length) return;
  const first=f[0], last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
  else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
  else if(!modal.contains(document.activeElement)){ e.preventDefault(); first.focus(); }
}
function openModalFocus(modal,trigger){
  _modalTrigger=trigger||null;
  setTimeout(()=>{ const b=modal.querySelector('.ac-close,.pc-close'); if(b) b.focus(); },0);
}
function restoreModalFocus(){
  const t=_modalTrigger; _modalTrigger=null;
  if(t&&document.contains(t)) t.focus();
}
function openAchLine(i){
  const l=(ACH_LINES||[])[i]; if(!l) return;
  const modal=document.getElementById('achLineModal'), body=document.getElementById('achLineBody'); if(!modal||!body) return;
  const isRank=l.key==='rank';
  const unit=l.unit||'本';
  const cur=l.tiers[l.lv]||l.tiers[0]||{};
  const nextT=l.tiers[l.lv+1]||null;
  const allDone=l.tiers.length>0&&l.tiers.every(t=>t.cur>=t.need);
  const pct=Math.max(0,Math.min(100,Math.round((l.cur||0)/Math.max(1,l.need||1)*100)));
  const gapN=nextT?Math.max(0,nextT.need-l.cur):0;
  const gapTxt=allDone?'这一条已经集齐了':(nextT?`再${esc(unit==='本'?'读':'攒')}${achFmt(gapN)}${esc(unit)}，就能去往「${esc(nextT.name)}」啦`:'');
  const tiers=achStickers(l);
  const rangeText=isRank?`${achFmt(l.cur)} / ${achFmt(l.need)} 本`:`${achFmt(l.cur)} / ${achFmt(l.need)} ${esc(unit)}`;
  body.innerHTML=`
    <div class="ac-kicker"><span>${isRank?'等级路线':'翻到这一页'}</span><span>${esc(ACH_TAG[l.grp]||'')}</span></div>
    <div class="ac-title">${esc(l.name)}</div>
    <div class="ac-sub">${esc(cur.name||'')}</div>
    <div class="ac-range">${rangeText}</div>
    <div class="ac-topbar"><i style="width:${pct}%"></i></div>
    <div class="ac-gap">${gapTxt}</div>
    <div class="tl ac-tl">${tiers}</div>
    <div class="ac-footline">${isRank?'书读够了，就升级':'一路盖到这里'}</div>`;
  modal.style.setProperty('--tag',ACH_COLOR[l.grp]||'var(--accent)');
  modal.classList.add('on'); document.body.classList.add('ac-lock');
  openModalFocus(modal,document.activeElement);
}
function closeAchLine(){
  const modal=document.getElementById('achLineModal'); if(!modal) return;
  if(!modal.classList.contains('on')) return;
  modal.classList.remove('on'); document.body.classList.remove('ac-lock');
  restoreModalFocus();
}
/* 奖杯陈列室 K 版：单枚奖杯的点开详情（名字 / 达成条件 / 文案 / 日期），复用成就弹窗 */
function openTrophyDetail(el){
  if(!el) return;
  const modal=document.getElementById('achLineModal'), body=document.getElementById('achLineBody'); if(!modal||!body) return;
  const g=k=>String(el.getAttribute('data-'+k)||'');
  const got=g('got')==='1';
  body.innerHTML=`
    <div class="ac-kicker"><span>${esc(g('sub'))}</span><span>${got?'已经擦亮':'还没拿到'}</span></div>
    <div class="ac-title" style="font-size:26px;letter-spacing:3px">${esc(g('nm'))}</div>
    <div class="ac-range" style="margin-top:10px">${esc(g('date'))}</div>
    <div class="ac-gap" style="margin-top:14px;text-align:left;line-height:1.7">${esc(g('cond'))}</div>
    <div class="ac-footline">「${esc(g('quote'))}」</div>`;
  modal.style.setProperty('--tag','var(--accent-d)');
  modal.classList.add('on'); document.body.classList.add('ac-lock');
  openModalFocus(modal,el);
}
function openPostcard(el){
  const img=el&&el.querySelector?el.querySelector('img'):null;
  const viewer=document.getElementById('postcardViewer'); if(!img||!viewer) return;
  const big=document.getElementById('postcardImg');
  big.removeAttribute('data-empty'); big.src=img.currentSrc||img.src; big.alt=(el.getAttribute('data-pc-sub')||'明信片')+' 放大图';
  document.getElementById('postcardTitle').textContent=el.getAttribute('data-pc-title')||'';
  document.getElementById('postcardSub').textContent=el.getAttribute('data-pc-sub')||'';
  const lineEl=document.getElementById('postcardLine'); if(lineEl) lineEl.textContent=el.getAttribute('data-pc-line')||'';
  const stampName=document.getElementById('postcardStampName');
  if(stampName){
    const d=String(el.getAttribute('data-pc-date')||'');
    const m=d.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    stampName.textContent=m?`${m[1].slice(2)}.${('0'+m[2]).slice(-2)}.${('0'+m[3]).slice(-2)}`:'';
  }
  const got=el.getAttribute('data-pc-got')!=='0';
  viewer.classList.toggle('pc-locked',!got);
  viewer.classList.add('on'); document.body.classList.add('pc-lock');
  openModalFocus(viewer,el);
}
function closePostcard(){
  const viewer=document.getElementById('postcardViewer'); if(!viewer) return;
  if(!viewer.classList.contains('on')) return;
  viewer.classList.remove('on'); document.body.classList.remove('pc-lock');
  restoreModalFocus();
}
document.addEventListener('keydown',e=>{
  /* 弹窗打开时把 Tab 圈在弹窗内，Esc 关闭 */
  const v=document.getElementById('postcardViewer'), m=document.getElementById('achLineModal');
  if(v&&v.classList.contains('on')){ trapModalTab(e,v); if(e.key==='Escape'){ e.preventDefault(); closePostcard(); } return; }
  if(m&&m.classList.contains('on')){ trapModalTab(e,m); if(e.key==='Escape'){ e.preventDefault(); closeAchLine(); } return; }
});
/* 成就页图片统一走这里：无图模式只出文字徽记，不发图片请求（跟随全站有图/无图切换） */
function renderAchieve(){
  const A=ACH||{};
  const HOW=A.how||{};
  const read=ALL.filter(isRead);
  const readN=read.length;
  const td=totalDur();
  const RH=RHYTHM||{};
  const listenH=Math.round((RH.listenSec||0)/3600);
  const nightSec=(RH.hours?['22','23','00','01','02','03','04','05']:[]).reduce((a,h)=>a+(+RH.hours[h]||0),0);
  const nightPct=RH.totalSec?Math.round(nightSec/RH.totalSec*100):0;
  const nightH=Math.round(nightSec/3600);
  const notesN=(CAT_QUOTES||[]).length;
  const marksN=Object.values(MARK_COUNT||{}).reduce((s,x)=>s+(Number(x&&x.count)||0),0);
  const wordsWan=Math.round(read.reduce((s,b)=>s+(b.w||0),0)/10000);
  const keys=Object.keys(DAILY).sort();
  let best=0,curDays=0;
  keys.forEach(k=>{ const v=DAILY[k]|0; if(v>0){curDays++; if(curDays>best)best=curDays;}else curDays=0; });
  const readNations=[...new Set(read.map(b=>b.n).filter(n=>n&&n!=='其他'&&!/^[宋明波苏五代]+$/.test(n)))];
  const readConts=[...new Set(read.map(b=>CONTINENT_OF[b.n||'其他']).filter(c=>c&&c!=='其他'))];
  const DYNASTY_CN=['宋','明','五代'];  /* 中国古代朝代归入中国；'波'=波兰、'苏'=苏联不算 */
  const LATAM=['哥伦比亚','阿根廷','巴西','智利','墨西哥','秘鲁','委内瑞拉','乌拉圭','古巴'];  /* 拉美地区：按书中真实国别归并 */
  const nationMatch=(b,n)=> n==='拉美' ? LATAM.indexOf(b.n)>=0
    : (b.n===n||(n==='中国'&&DYNASTY_CN.indexOf(b.n)>=0));
  const cntNation=n=>read.filter(b=>nationMatch(b,n)).length;
  const cntAppetite=n=>read.filter(b=>(b.g||'')===n).length;
  /* 主题匹配统一口径：cat 前缀匹配 + 书名白名单(names)/关键词(byName) + 书名排除(excludeNames)。
     例：绝叫虽被微信读书标成「女性小说」，按内容归「悬疑推理」；神话宗教按书名关键词收录。 */
  const themeMatch=(b,r)=>{
    const t=b.t||'', c=b.cat||'';
    if((r.excludeNames||[]).indexOf(t)>=0) return false;          /* 书名排除优先 */
    if((r.names||[]).indexOf(t)>=0) return true;                  /* 书名白名单 */
    if(r.byName&&r.byName.some(k=>t.indexOf(k)>=0)) return true;  /* 书名关键词 */
    if(r.byName) return false;                                    /* 纯书名主题不误收 cat */
    return (r.cats||[]).some(x=>c===x||c.startsWith(x+'-'));
  };
  const cntTheme=r=>read.filter(b=>themeMatch(b,r)).length;
  const metric=m=>({hours:td.h,nightpct:nightPct,nighth:nightH,listen:listenH,notes:notesN,words:wordsWan,continent:readConts.length,nation:readNations.length})[m]||0;
  const short=(v,d)=>v>=10000?(v/10000).toFixed(0)+'万':(d?v.toFixed(d):v);
  const FLAG={'日本':'🇯🇵','中国':'🇨🇳','美国':'🇺🇸','英国':'🇬🇧','法国':'🇫🇷','德国':'🇩🇪','韩国':'🇰🇷','俄罗斯':'🇷🇺','拉美':'🌎'};
  const GRP_LABEL={epi:'扉页',journey:'沿途',country:'异国',appetite:'胃口',theme:'题材',trifle:'日常'};
  const GRP_ORDER={epi:0,journey:1,country:2,appetite:3,theme:4,trifle:5};
  const ROT=[-1.2,0.9,-0.7,1.1,-0.9,0.6];

  /* 完成日期：书类用微信读书 finishTime，时长类用每日记录累计；没有真实日期就不写 */
  const FIN=BOOK_FINISH||{};
  const dateFmt=ts=>{ if(!ts) return ''; const d=new Date(ts*1000); return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; };
  const nthDate=(arr,n)=>{ const s=arr.filter(x=>x>0).sort((a,b)=>a-b); return s[n-1]?dateFmt(s[n-1]):''; };
  const bookTs=fn=>read.filter(fn).map(b=>+FIN[b.t]||0);
  const dailyDate=sec=>{ let sum=0; for(const k of keys){ sum+=+DAILY[k]||0; if(sum>=sec) return k; } return ''; };
  const wordsDate=wan=>{ let sum=0; const arr=read.map(b=>({ts:+FIN[b.t]||0,w:+b.w||0})).filter(x=>x.ts).sort((a,b)=>a.ts-b.ts); for(const x of arr){ sum+=x.w; if(sum>=wan*10000) return dateFmt(x.ts); } return ''; };
  const firstOf=(valFn,okFn)=>{ const m={}; read.forEach(b=>{ const v=valFn(b), ts=+FIN[b.t]||0; if(okFn(v)&&ts&&(!m[v]||ts<m[v])) m[v]=ts; }); return Object.values(m); };
  const achDoneDate=(key,t,l)=>{
    const need=Math.round(t.need||0); if(!need) return '';
    if(key==='rank'||key==='journey') return nthDate(bookTs(()=>true),need);
    if(key==='epi'){
      if(t.metric==='continent') return nthDate(firstOf(b=>CONTINENT_OF[b.n||'其他'],v=>v&&v!=='其他'),need);
      if(t.metric==='nation') return nthDate(firstOf(b=>b.n,v=>v&&v!=='其他'&&!/^[宋明波苏五代]+$/.test(v)),need);
      return '';
    }
    if(key.indexOf('c.')===0) return nthDate(bookTs(b=>nationMatch(b,l.name)),need);
    if(key.indexOf('app.')===0) return nthDate(bookTs(b=>(b.g||'')===l.name),need);
    if(key.indexOf('th.')===0) return nthDate(bookTs(b=>themeMatch(b,l)),need);
    if(key.indexOf('tri.')===0){
      if(t.metric==='hours') return dailyDate(need*3600);
      if(t.metric==='words') return wordsDate(need);
      return '';
    }
    return '';
  };
  /* 详情顶部日期区间：有逐本书日期就用这本书集的首尾，否则退回真实阅读区间 */
  const lineSpan=(key,l)=>{
    const fmtD=ts=>{ const d=new Date(ts*1000); return `${d.getFullYear()}.${pad2(d.getMonth()+1)}.${pad2(d.getDate())}`; };
    let ts=[];
    if(key==='rank'||key==='journey'||key==='epi') ts=bookTs(()=>true);
    else if(key.indexOf('c.')===0) ts=bookTs(b=>nationMatch(b,l.name));
    else if(key.indexOf('app.')===0) ts=bookTs(b=>(b.g||'')===l.name);
    else if(key.indexOf('th.')===0) ts=bookTs(b=>themeMatch(b,l));
    const v=ts.filter(x=>x>0).sort((a,b)=>a-b);
    if(v.length>=2) return fmtD(v[0])+' — '+fmtD(v[v.length-1]);
    return achSpan();
  };

  /* —— 小书签：段位与总量，占地方越少越好 —— */
  const ranks=A.ranks||[];
  const pad2=n=>String(n||0).padStart(2,'0');
  let ri=0; ranks.forEach((r,i)=>{ if(readN>=r.min) ri=i; });
  const rk=ranks[ri]||{title:'—',min:0,line:'',paw:''}, next=ranks[ri+1];
  const expNow=Math.max(0,Math.round(readN));
  const expGoal=next?Math.max(0,Math.round(next.min)):expNow;
  const expLeft=next?Math.max(0,next.min-readN):0;
  const expPct=next?Math.max(0,Math.min(100,Math.round(expNow/Math.max(1,expGoal)*100))):100;
  const nextTxt=next?`下一站 · ${esc(next.title||'')}`:`已经走到最高阶「${esc(rk.title||'')}」啦`;
  const nextSub=next?`再读${expLeft}本，就能去往下一站啦`:'往后的日子，慢慢走就好';
  const lvNote='走得慢也没关系，看过的风景都算数';

  /* —— 每条成就线 = 一张卡；每一级 = 点开后的一张贴纸 —— */
  const lines=[];
  const mk=(key,name,grp,tiers,icon,glyph,meta={})=>{
    let lv=0; tiers.forEach((t,i)=>{ if(t.cur>=t.need) lv=i; });
    const all=tiers.length>0 && tiers.every(t=>t.cur>=t.need);
    if(all) lv=tiers.length-1;
    const t=tiers[lv]||{}, goal=all?t:(tiers[lv+1]||t);
    /* 卡片上的当前值必须和目标取自同一级（同一 metric/unit），否则扉页会显示“3洲 / 18国”这种混单位 */
    const line={idx:lines.length,key,name,grp,tiers,lv,icon:icon||ACH_CATS[0],glyph:glyph||'读',unit:goal.unit||t.unit||'本',cur:Math.round(goal.cur!=null?goal.cur:(t.cur||0)),need:Math.round(goal.need||t.need||0),how:goal.how||t.how||'',howName:goal.howName||'',desc:all?'这一条已经集齐了。':(t.place?t.place+'，'+t.line:t.line),...meta};
    line.span=lineSpan(key,line);
    line.tiers.forEach(x=>{ x.doneDate=achDoneDate(key,x,line); });
    lines.push(line);
  };
  mk('rank','我的段位','ranks',ranks.map((r,i)=>({name:r.title||`LV.${pad2(i+1)}`,lv:r.lv||i+1,need:r.min,cur:readN,unit:'本',line:r.line,paw:r.paw,how:HOW.ranks})),ACH_CATS[0],'级');
  (A.countries||[]).forEach((c,ci)=>mk('c.'+c.name,c.name,'country',(c.tiers||[]).map(t=>({name:t.name,need:t.need,cur:cntNation(c.name),unit:'本',line:t.line,place:t.place,loc:t.loc,img:t.img,how:HOW.country,howName:c.name})),ACH_CATS[(ci+2)%ACH_CATS.length],FLAG[c.name]||'国'));
  (A.appetite||[]).forEach((l,i)=>mk('app.'+l.name,l.name,'appetite',(l.tiers||[]).map(t=>({name:t.name,need:t.need,cur:cntAppetite(l.name),unit:'本',line:t.line,img:t.img,how:HOW.appetite,howName:l.name})),ACH_CATS[(i+3)%ACH_CATS.length],'味'));
  (A.themes||[]).forEach((l,i)=>mk('th.'+l.name,l.name,'theme',(l.tiers||[]).map(t=>({name:t.name,need:t.need,cur:cntTheme(l),unit:'本',line:t.line,img:t.img,how:HOW.theme,howName:l.name})),ACH_CATS[(i+4)%ACH_CATS.length],'题',l));
  const tg={}; (A.trifles||[]).forEach(t=>{ (tg[t.group]=tg[t.group]||[]).push(t); });
  Object.keys(tg).forEach((g,i)=>mk('tri.'+g,g,'trifle',tg[g].map(t=>({name:t.name,need:t.need,cur:metric(t.metric),unit:t.unit,line:t.line,img:t.img,metric:t.metric,how:HOW['trifle.'+t.metric]})),ACH_CATS[(i+5)%ACH_CATS.length],'常'));
  ACH_LINES=lines;
  ACH_STAMPS=lines.reduce((a,l)=>a.concat(l.tiers.map(t=>({grp:l.grp,name:t.name,need:t.need,cur:t.cur,unit:t.unit,got:t.cur>=t.need}))),[]);

  /* —— 两册入口：明信片册收全部国家档位（无图国家留占位），成就册收全部章 —— */
  const pcEntries=lines.filter(l=>l.grp==='country').reduce((a,l)=>a.concat(l.tiers.map(t=>({...t,nation:l.name,flag:FLAG[l.name]||'',hasImg:!!t.img}))),[]);
  const pcImgEntries=pcEntries.filter(t=>t.hasImg);
  const pcGot=pcImgEntries.filter(t=>t.cur>=t.need).length;

  /* —— 段位卡：头像栏（点开看段位路线）+ 六格属性，全用真实数据 —— */
  const cover=document.getElementById('achRank');
  if(cover){
    const passportCat=liteMode
      ? `<div class="bk2-cat-txt">🐱</div>`
      : `<div class="bk2-cat"><img data-cat-img="passport" src="${catImg('stand')}" alt="" title="当前季节的小八"></div>`;
    cover.innerHTML=
      `<div class="bk-cover">
        <div class="bk2-head" role="button" tabindex="0" title="点这里，看看完整的段位路线" aria-label="点这里，看看完整的段位路线" onclick="openAchLine(0)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openAchLine(0)}">
          ${passportCat}
          <div class="bk2-meta">
            <div class="bk2-rankline"><span class="bk2-lv">LV.${pad2(rk.lv||ri+1)}</span><span class="bk2-rank">${esc(rk.title||'')}</span></div>
            <div class="bk2-quote">${esc(rk.line||'')}</div>
          </div>
          <span class="bk2-arrow" aria-hidden="true">›</span>
        </div>
        <div class="bk2-stats">
          <div class="bk2-st"><b>${expNow}</b><small>已读本数</small></div>
          <div class="bk2-st"><b>${td.h}</b><small>总阅读时长</small></div>
          <div class="bk2-st"><b>${readNations.length}</b><small>国家足迹</small></div>
          <div class="bk2-st"><b>${ALL.length}</b><small>书架本数</small></div>
          <div class="bk2-st"><b>${marksN}</b><small>划线条数</small></div>
          <div class="bk2-st"><b>${wordsWan}</b><small>读过万字</small></div>
        </div>
      </div>`;
  }

  /* 成就册只统计留下的三章（环游世界照片已归明信片册） */
  const achChapters=(A.chapters||[]).filter(c=>c.id!=='world');

  /* 时间轴公共：把档位按真实完成日期升序排列，已达成在前、未达成排末尾；同行按日期再按 need */
  const orderTiers=arr=>arr.slice().sort((a,b)=>{
    const ga=a.got?1:0, gb=b.got?1:0;
    if(ga!==gb) return gb-ga;
    const da=a.date||'9999', db=b.date||'9999';
    if(da!==db) return da<db?-1:1;
    return (a.need||0)-(b.need||0);
  });
  const dateLabel=d=>String(d||'').replace(/-/g,'.');
  const cleanLine=(place,line)=>{ const s=String(place||'').replace(/[，。；、：,\s]+$/g,''); return (s?s+'，':'')+String(line||''); };

  /* ===== 猫头鹰棚屋：国家选项筛选；4:3 明信片；地点标注；组内按真实抵达日期 ===== */
  const owlTl=document.getElementById('owleryTl'), owlFilter=document.getElementById('owleryFilter');
  const owlGot=pcEntries.filter(t=>t.cur>=t.need).length;
  const owlCount=document.getElementById('owleryCount');
  if(owlCount) owlCount.innerHTML=`带回 <b>${owlGot}</b> / ${pcEntries.length} 张`;
  const owlItems=pcEntries.map(t=>{
    const got=t.cur>=t.need;
    return {...t,got,date:got?(t.doneDate||''):'',cond:achHow(t.how||HOW.country,t.need,t.howName||t.nation)};
  });
  const renderOwl=t=>{
    const quote=cleanLine(t.place,t.line);
    const place=String(t.loc||t.nation||'').split(/[·•]/).pop().trim();
    const dateTxt=t.got?((t.date?dateLabel(t.date)+' 抵达':'已带回')+place)
      :('还差 '+achFmt(Math.max(0,t.need-t.cur))+' 本 · '+place);
    const stateCls=t.got?'got':'lock';
    const media=liteMode||!t.hasImg
      ? `<span class="tl-ph"><b>🗺️</b><i>明信片待补</i></span>`
      : `<img class="tl-img" src="${esc(t.img)}" alt="${esc(t.name)}的明信片" loading="lazy" decoding="async">`;
    const body=`<span class="tl-body">`
      +`<span class="tl-nm">${esc(t.name)}</span>`
      +`<span class="tl-cond">${esc(t.cond)}</span>`
      +(quote?`<span class="tl-quote">「${esc(quote)}」</span>`:'')+`</span>`;
    const inner=media+body+(t.got?'<span class="tl-got">✦</span>':'');
    const card=(liteMode||!t.hasImg)
      ? `<div class="tl-card tl-withimg">${inner}</div>`
      : `<button type="button" class="tl-card tl-withimg" onclick="openPostcard(this)" data-pc-title="${esc(t.loc||t.nation)}" data-pc-sub="${esc(t.name)}" data-pc-line="${esc(quote)}" data-pc-date="${esc(t.date||'')}" data-pc-got="${t.got?'1':'0'}" aria-label="${esc(t.name)}，${esc(t.cond)}，点开放大明信片">${inner}</button>`;
    return `<div class="tl-item ${stateCls}"><span class="tl-node"></span><span class="tl-date">${esc(dateTxt)}</span>${card}</div>`;
  };
  const renderOwlTl=()=>{
    if(!owlTl) return;
    const f=TL_FILTER.owl, src=f==='all'?owlItems:owlItems.filter(t=>t.nation===f), sorted=orderTiers(src);
    const groups=[], seen={};
    if(f==='all'){
      (A.countries||[]).forEach(c=>{ const arr=sorted.filter(t=>t.nation===c.name); if(arr.length){ groups.push({label:c.name,items:arr}); seen[c.name]=1; } });
      sorted.forEach(t=>{ if(!seen[t.nation]){ groups.push({label:t.nation,items:sorted.filter(x=>x.nation===t.nation)}); seen[t.nation]=1; } });
    } else groups.push({label:f,items:sorted});
    owlTl.innerHTML=groups.map(g=>`<div class="tl-group"><div class="tl-group-hd"><span class="tl-group-em">${FLAG[g.label]||'🌍'}</span><b>${esc(g.label)}</b><span>${g.items.filter(x=>x.got).length} / ${g.items.length} 张</span></div>${g.items.map(renderOwl).join('')}</div>`).join('');
  };
  const renderOwlFilter=()=>{
    if(!owlFilter) return;
    const opts=(A.countries||[]).map(c=>({k:c.name,label:c.name}));
    owlFilter.innerHTML=opts.map(o=>`<button type="button" class="tl-fb ${TL_FILTER.owl===o.k?'on':''}" data-f="${esc(o.k)}" onclick="setTlFilter('owl',this.dataset.f)">${esc(o.label)}</button>`).join('');
  };
  TL_RENDER.owl=()=>{renderOwlFilter();renderOwlTl();};
  TL_RENDER.owl();
  const owlEnd=document.getElementById('owleryEnd');
  if(owlEnd) owlEnd.innerHTML=`信筒里还空着几个位置，等下一次夜航。<br>风景会一张张飞来，别催猫头鹰。`;

  /* ===== 奖杯陈列室：章选项筛选 + 二级标题；段位只在护照卡点击里 ===== */
  const trophyTl=document.getElementById('trophyTl'), trophyFilter=document.getElementById('trophyFilter'), trophySubFilter=document.getElementById('trophySubFilter');
  const chName=id=>(achChapters.find(c=>c.id===id)||{}).name||'';
  const grpDef=[
    {key:'appetite',label:chName('food')||'美食打卡'},
    {key:'theme',label:chName('shelf')||'我的书架'},
    {key:'trifle',label:chName('diary')||'猫猫日记'}
  ];
  const trophyLines=lines.filter(l=>l.grp!=='country'&&l.grp!=='epi'&&l.grp!=='journey'&&l.grp!=='ranks');
  const tItems=[];
  trophyLines.forEach(l=>{
    l.tiers.forEach(t=>{
      const got=t.cur>=t.need;
      const cond=achHow(t.how||l.how,t.need,(t.howName||l.howName||l.name));
      const base=String(t.place||'').replace(/[，。；、：,\s]+$/g,'');
      const quote=base?base+'，'+String(t.line||''):String(t.line||'');
      tItems.push({name:t.name,grp:l.grp,sub:l.name,got,date:got?(t.doneDate||''):'',need:t.need,cur:t.cur,unit:l.unit,cond,quote,em:CH_EMOJI[l.name]||({appetite:'🍜',theme:'📚',trifle:'🐾'}[l.grp]||'🏆')});
    });
  });
  const tGot=tItems.filter(t=>t.got).length;
  const tCount=document.getElementById('trophyCount');
  if(tCount) tCount.innerHTML=`陈列 <b>${tGot}</b> / ${tItems.length} 枚`;
  const renderTrophy=t=>{
    const dateTxt=t.got?(t.date?dateLabel(t.date)+' 达成':'已达成'):('还差 '+achFmt(Math.max(0,t.need-t.cur))+esc(t.unit||'本'));
    return `<div class="tl-item ${t.got?'got':'lock'}" role="button" tabindex="0" onclick="openTrophyDetail(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTrophyDetail(this)}" data-nm="${esc(t.name)}" data-sub="${esc(t.sub)}" data-cond="${esc(t.cond)}" data-quote="${esc(t.quote)}" data-date="${esc(dateTxt)}" data-got="${t.got?'1':'0'}" aria-label="${esc(t.name)}，${esc(dateTxt)}，点开看详情">`
      +`<span class="tl-node"></span>`
      +`<span class="tl-date">${esc(dateTxt)}</span>`
      +`<div class="tl-card tl-text">`
      +`<span class="tl-nm">${esc(t.name)}</span>`
      +`<span class="tl-cond">${esc(t.cond)}</span>`
      +(t.quote?`<span class="tl-quote">「${esc(t.quote)}」</span>`:'')
      +`</div>`+(t.got?'<span class="tl-got">✦</span>':'')+`</div>`;
  };
  const subOrder=(grp,sub)=>{
    const src=grp==='appetite'?(A.appetite||[]).map(x=>x.name)
      :grp==='theme'?(A.themes||[]).map(x=>x.name)
      :[...new Set((A.trifles||[]).map(x=>x.group))];
    const i=src.indexOf(sub); return i<0?999:i;
  };
  const renderTrophyTl=()=>{
    if(!trophyTl) return;
    const f=TL_FILTER.trophy, sf=TL_FILTER.trophySub;
    let src=f==='all'?tItems.slice():tItems.filter(t=>t.grp===f);
    if(f!=='all'&&sf!=='all') src=src.filter(t=>t.sub===sf);
    const sorted=orderTiers(src);
    trophyTl.innerHTML=grpDef.map(g=>{
      if(f!=='all'&&f!==g.key) return '';
      const arr=sorted.filter(t=>t.grp===g.key);
      if(!arr.length) return '';
      const subs=[];
      arr.forEach(t=>{ let s=subs.find(x=>x.label===t.sub); if(!s){s={label:t.sub,items:[]};subs.push(s);} s.items.push(t); });
      subs.sort((a,b)=>subOrder(g.key,a.label)-subOrder(g.key,b.label));
      return `<div class="tl-group"><div class="tl-group-hd"><span class="tl-group-em">${CH_EMOJI[g.label]||({appetite:'🍜',theme:'📚',trifle:'🐾'}[g.key]||'🏆')}</span><b>${esc(g.label)}</b><span>${arr.filter(x=>x.got).length} / ${arr.length} 枚</span></div>`
        +subs.filter(s=>sf==='all'||s.label===sf).map(s=>`<div class="tl-sub"><div class="tl-sub-hd"><b>${esc(s.label)}</b><span>${s.items.filter(x=>x.got).length} / ${s.items.length}</span></div>${s.items.map(renderTrophy).join('')}</div>`).join('')
        +`</div>`;
    }).join('');
  };
  const subOpts=()=>{
    const f=TL_FILTER.trophy;
    if(f==='appetite') return (A.appetite||[]).map(x=>x.name);
    if(f==='theme') return (A.themes||[]).map(x=>x.name);
    if(f==='trifle') return [...new Set((A.trifles||[]).map(x=>x.group))];
    return [];
  };
  const renderTrophySubFilter=()=>{
    if(!trophySubFilter) return;
    const opts=subOpts();
    if(!opts.length){ trophySubFilter.hidden=true; trophySubFilter.innerHTML=''; return; }
    trophySubFilter.hidden=false;
    const list=opts.map(x=>({k:x,label:x}));
    trophySubFilter.innerHTML=list.map(o=>`<button type="button" class="tl-fb ${TL_FILTER.trophySub===o.k?'on':''}" data-f="${esc(o.k)}" onclick="setTlFilter('trophySub',this.dataset.f)">${esc(o.label)}</button>`).join('');
  };
  const renderTrophyFilter=()=>{
    if(!trophyFilter) return;
    const opts=grpDef.map(g=>({k:g.key,label:g.label}));
    trophyFilter.innerHTML=opts.map(o=>`<button type="button" class="tl-fb ${TL_FILTER.trophy===o.k?'on':''}" data-f="${esc(o.k)}" onclick="setTlFilter('trophy',this.dataset.f)">${esc(o.label)}</button>`).join('');
  };
  TL_RENDER.trophy=()=>{renderTrophyFilter();renderTrophySubFilter();renderTrophyTl();};
  TL_RENDER.trophy();
  const trophyEnd=document.getElementById('trophyEnd');
  if(trophyEnd) trophyEnd.innerHTML=`奖杯擦好了，魔杖也收好了。<br>空着的展位，等下一枚自己飞进来。`;
  const foot=document.getElementById('achFoot');
  if(foot) foot.innerHTML='';
  /* 成就 tab 淡爪印：有新章解锁且用户没看过时点亮（不打扰，只在 tab 上） */
  try{
    const gotNow=ACH_STAMPS.filter(s=>s.got).length;
    const seen=parseInt(localStorage.getItem('achSeen')||'0',10);
    const tab=document.querySelector('.tab[data-tab="achieve"]');
    if(tab && document.getElementById('sec-achieve').classList.contains('on')===false && gotNow>seen) tab.classList.add('has-new');
  }catch(e){}
}

/* ============ 评分区 分级榜 ============ */
const TIER_ORDER=[['夯','HANG'],['顶级','TOP'],['人上人','ABOVE AVG'],['NPC','NPC'],['拉完了','LOW']];
const TIER_COLOR={'夯':'#C0623E','顶级':'#C08A55','人上人':'#4F8071','NPC':'#6E8A9E','拉完了':'#9AA39E'};

/* ============ 推荐阅读区（延续 + 开拓） ============ */
function lvTag(lv){ return lv?`<span class="lv lv-${esc(lv)}">${esc(lv)}</span>`:''; }
/* 推荐阅读：难度从易到难为主轴（易读→相当→进阶→其他），同难度内按预计时长从短到长；时长缺失的排本组最后，同级时长相同保持原有先后 */
const LV_RANK={'易读':0,'相当':1,'进阶':2};
const _recH=h=>{ const v=recHours(h); return v?Number(v):Infinity; };
const _cmpH=(ta,tb)=>{ const ha=_recH(ta),hb=_recH(tb); return ha===Infinity&&hb===Infinity?0:ha-hb; };
function sortByLevel(recs){
  return (recs||[]).map((r,i)=>({r,i}))
    .sort((a,b)=>((LV_RANK[a.r.lv]??3)-(LV_RANK[b.r.lv]??3))
      ||_cmpH(a.r.t,b.r.t)||(a.i-b.i))
    .map(x=>x.r);
}
/* 左右滑动切分段已移除：改为只点分段按钮切换，避免手势误触。
   （用户反馈手机底部疑似出现左右箭头，排查后本站并未渲染箭头 DOM，
     但按用户要求去掉横向滑动切换，分段按钮点击切换保留。） */

function switchPathPane(p,dir){
  if(p===pathPane) return;
  pathPane=p;
  document.querySelectorAll('.path-seg-btn').forEach(t=>t.classList.toggle('on',t.dataset.pane===p));
  const thumb=document.getElementById('pathSegThumb'); if(thumb) thumb.classList.toggle('to-explore',p==='explore');
  /* 切页前先清掉两个 pane 的入场 stg-item：进导读页时 runStagger 给可见的 pane-continue
     打了 stg-item 且未清理，.sec.stg-on > .stg-item 的纵向淡入(stgIn)优先级高于 .pane-in，
     会把切换的横向平移压掉——这正是「拓展切回在读变淡入」的根因。清掉后平移才能生效。 */
  document.querySelectorAll('.path-pane').forEach(el=>{el.classList.remove('stg-item');el.style.removeProperty('--d');});
  /* 复位在读列表容器；若切回来后仍有展开的卡片，再放开（否则会被固定高裁掉） */
  const _pl=document.getElementById('pathList');
  if(_pl){
    clearTimeout(_pl._hsT);
    _pl.style.minHeight='';
    _pl.classList.toggle('has-open', p==='continue' && !!_pl.querySelector('.ncard.open'));
    if(p!=='continue') _pl.classList.remove('pad-end');
    else _pl.querySelectorAll('.ncard').forEach(c=>{ clearTimeout(c._snapT); clearTimeout(c._foldT); c.style.maxHeight=''; c.style.flex=''; });
  }
  const cur=document.getElementById('pane-'+p);
  document.querySelectorAll('.path-pane').forEach(el=>el.classList.toggle('on',el.id==='pane-'+p));
  /* 轮播方向由调用方按选项顺序给出（往右点→从右滑入 dir='r'，往左点→从左滑入 dir='l'）；
     老逻辑「在读固定左、拓展固定右」改为统一跟手。 */
  pulsePane(cur, dir||'r');
  syncAccTop();
}
/* 12-14 导读合并：一排五个选项（在读｜主食｜菜肴｜甜点｜酒饮）。
   点在读 → pane-continue；点胃口 → 设 apptKey、渲染对应领域、切 pane-explore。 */
function guideSel(g){
  const btns=[...document.querySelectorAll('#pathSeg .guide5-btn')];
  const idx=btns.findIndex(b=>b.dataset.g===g);
  /* 轮播方向：往右的选项→内容从右滑入(dir='r')；往左→从左滑入(dir='l')。
     和当前 on 的项比索引；首帧无参照时默认从右。 */
  const prevIdx=btns.findIndex(b=>b.classList.contains('on'));
  const dir=idx>prevIdx?'r':'l';
  btns.forEach(b=>b.classList.toggle('on',b.dataset.g===g));
  /* 共享下划线滑到选中项：五按钮 flex 等分，每项宽 20%，translateX 用「项序号×100%」(相对自身宽度) */
  const ink=document.getElementById('guide5Ink');
  if(ink&&idx>=0) ink.style.transform='translateX('+idx*100+'%)';
  if(g==='continue'){ switchPathPane('continue',dir); return; }
  const wasExplore=pathPane==='explore';   /* 四胃口之间互切：两个 pane 都不换，需单独给内容过渡 */
  apptKey=g;
  renderAppetite();
  switchPathPane('explore',dir);
  if(wasExplore){
    /* 同一 pane 内换内容：按方向重放带位移的滑入（先移除+回流+重加），不是纯淡入 */
    const pe=document.getElementById('pane-explore');
    if(pe){ pe.classList.remove('pane-in','from-left'); void pe.offsetWidth;
      if(dir==='l') pe.classList.add('from-left');
      pe.classList.add('pane-in'); }
  }
}
function renderPath(){
  // 在读以微信读书「在读」分组为准（READ_NOW），读过的语义(theme/why/recs)从 PATH2 取；
  // 分组里新加、还没写导读节点的书，用真实书目信息生成基础节点，不再因进度=0被漏掉。
  const sem=(PATH2&&PATH2.continue&&PATH2.continue.length)?PATH2.continue:READPATH;
  let base=READ_NOW&&READ_NOW.length?READ_NOW.map(n=>{
    const hit=sem.find(g=>g.now===n.t);
    if(hit) return hit;
    const bk=ALL.find(b=>b.t===n.t);
    return {now:n.t, nowAuthor:n.a||(bk&&bk.a)||'', recs:[]};
  }):sem.slice();
  /* 听书也算在读：并入未听完的听书；有语义节点（theme/why/recs）就带上，否则用基础节点；挂 __audio 供进度/时长使用 */
  AUDIO_NOW.forEach(a=>{
    if(base.some(g=>g.now===a.t)) return;
    const hit=sem.find(g=>g.now===a.t);
    base.push(hit?Object.assign({},hit,{__audio:a}):{now:a.t,nowAuthor:a.a||'',recs:[],__audio:a});
  });
  // 在读顺序：主食→菜肴→甜点→酒饮→听书（听书固定排最后，即使它有胃口分类）
  const APT_ORDER={'主食':0,'菜肴':1,'甜点':2,'酒饮':3};
  const _grpApt=g=>g.__audio?4:(APT_ORDER[((ALL||[]).find(x=>x.t===g.now)||{}).g]??4);
  const groups=base.slice().sort((a,b)=>_grpApt(a)-_grpApt(b));
  const box=document.getElementById('pathList');
  if(!groups.length){ box.innerHTML='<div class="empty">暂无导读数据</div>'; }
  else{
    let h='';
    groups.forEach((g,gi)=>{
      const nowBook=ALL.find(b=>b.t===g.now);
      const auInfo=g.__audio;
      const pg=auInfo?{progress:auInfo.progress,readSec:auInfo.listenSec,finished:false}:READ_PROGRESS[g.now];
      const nowFinished=!!(pg&&pg.finished);
      const nowPct=pg?Math.max(0,Math.min(100,Math.round(pg.progress))):0;
      const progLabel=auInfo?('听到 '+nowPct+'%'):(nowFinished?'已读完':('读到 '+nowPct+'%'));
      const nowMask=pg
        ? `<div class="cv-mask${nowFinished?' done':''}" style="height:${nowFinished?100:Math.max(20,nowPct)}%"><span>${progLabel}</span></div>` : '';
      const readSec=(pg&&pg.readSec)||0;
      /* 有真实已读进度就用你自己的速度外推，比套全书平均更贴体感；没有才退回统一速度。 */
      const estH=(readSec>0&&nowPct>0)?readSec/nowPct*100/3600:recHours(g.now);
      const estTip=(readSec>0&&nowPct>0)?`按你读到 ${nowPct}% 的实际速度推算`:`按平均速度估算`;
      const fmtH=h=>h<1?Math.round(h*60)+' 分':(h%1?h.toFixed(1):Math.round(h))+' 小时';
      /* 听书不显示胃口分类，改用 🎧 听书 标签（标题旁的 path-audio 也去掉，避免重复） */
      const aptTag=auInfo?'<span class="apt-tag">🎧 听书</span>':appetiteTag(g.now);
      /* 已读/预计合成一个标签：已读 X / 预计 Y。缺一边就只显示另一边，都不缺才用斜杠。 */
      const readTxt=readSec>0?('<b>已读 '+fmtH(readSec/3600)+'</b>'):'';
      const estTxt=estH>0?('预计 '+fmtH(estH)):'';
      const timeTag=(readTxt||estTxt)?`<span class="ntt-time" title="${estTip}">${readTxt&&estTxt?readTxt+' / '+estTxt:(readTxt||estTxt)}</span>`:'';
      /* 进度行去 pill 底色，做成一行淡字：emoji+accent 色当锚点，与作者行区分；不用竖线 */
      const nowTimeTags=(timeTag||aptTag)
        ? `<div class="now-time-tags">${aptTag}${aptTag&&timeTag?'<span class="ntt-sep">·</span>':''}${timeTag}</div>`
        : '';
      const recList=sortByLevel(g.recs).filter(r=>!READ_NOW.some(n=>n.t===r.t));
      const roomEm=auInfo?'🎧':(GEMOJI[(nowBook&&nowBook.g)]||'📖');
      /* 在读书封面：书封完整显示+底部进度条；远程图加载失败自动回退文字封面，绝不出现破图问号 */
      const nowCover=liteMode
        ? `<div class="path-now-cv-txt">${esc(g.now.slice(0,7))}</div>`
        : (nowBook?`<div class="ncard-cover"><img class="ncard-cv" src="${esc(nowBook.c)}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.classList.add('img-err')"><div class="cv-fb">${esc(g.now.slice(0,8))}</div>${nowMask}</div>`:`<span class="ncard-em">${roomEm}</span>`);
      h+=`<div class="ncard now-acc" data-apt="${auInfo?'听书':esc((nowBook&&nowBook.g)||'其他')}" data-k="${esc(g.now)}" style="animation-delay:${gi*0.06}s">
        <div class="ncard-hd" onclick="toggleNCard(this)" role="button" aria-expanded="false">
          ${nowCover}
          <div class="ncard-main">
            <div class="now-row1">
              <div class="ncard-t">${esc(g.now)}</div>
              <span class="dom-leader" aria-hidden="true"></span>
              <span class="ncard-fold" aria-hidden="true"></span>
            </div>
            <div class="ncard-a">${esc(g.nowAuthor||'')}</div>
            ${nowTimeTags}
          </div>
        </div>
        <div class="ncard-body"><div class="ncard-inner"><div class="dom-acc-panel">
          <div class="path-why">${esc(g.why)}</div>
          <div class="path-rec-hd">推荐阅读</div>`;
      recList.forEach((r,ri)=>{
        const rb=r.i?ALL.find(b=>b.i===r.i):ALL.find(b=>b.t===r.t);
        const cov=liteMode
          ? `<div class="path-rec-cv-txt">${esc(r.t.slice(0,6))}</div>`
          : (rb?`<img class="path-rec-cv" src="${esc(rb.c)}" alt="" loading="lazy">`:'<div class="path-rec-cv-txt"></div>');
        h+=`<div class="path-rec" ${rb?`onclick="openBook('${esc(rb.i)}')"`:''}>
          ${cov}
          <div class="path-rec-body">
            <div class="path-rec-top"><div class="path-rec-t">${esc(r.t)}${!rb?'<span class="noshelf">书架外</span>':''}</div><span class="rec-tags">${recHoursTag(r.t)}${lvTag(r.lv)}</span></div>
            <div class="path-rec-r">${esc(r.r)}</div>
          </div>
          ${rb?'<span class="path-rec-arrow">›</span>':''}
        </div>`;
      });
      if(!recList.length) h+='<div class="path-rec-r">暂无推荐</div>';
      h+='</div></div></div></div>';
    });
    box.innerHTML=h;
  }
  // 拓展：四胃口二级标签（在读已改为风琴紧凑列表，无需筛选）
  renderAppetite();
  switchPathPane(pathPane);
}

/* 丝滑风琴：只切 class，高度交给 CSS Grid 自己算；不自动滚页面，不 JS 测高 */
/* 列表内部滚动，和 CSS 展开动画同帧率（rAF），不再逐帧强制 window.scrollTo 抢滚动——
   列表已是独立滚动容器，页面本身不会动，抢滚动正是卡顿来源。 */
/* 物理手感：每次点击重放一次按压脉冲（先移除 class + 强制回流，保证连点也能触发） */
function pressPulse(card){
  if(!card) return;
  card.classList.remove('press');
  void card.offsetWidth;                       /* 触发回流，重置 animation */
  card.classList.add('press');
  clearTimeout(card._pressTimer);
  card._pressTimer=setTimeout(()=>card.classList.remove('press'),360);
}
function toggleNCard(hd){
  const card=hd.parentElement;
  const list=document.getElementById('pathList');
  pressPulse(card);
  clearTimeout(card._snapT);
  const willOpen=!card.classList.contains('open');
  if(willOpen){
    /* 与拓展一致：记住展开前的页面位置，收起时原样平滑送回 */
    card._scrollBefore=window.scrollY;
    if(list){ clearTimeout(list._hsT); list.style.minHeight=''; }
    document.querySelectorAll('#pathList .ncard.open').forEach(c=>{
      if(c===card) return;
      c.classList.remove('open');
      const h=c.querySelector('.ncard-hd');
      if(h) h.setAttribute('aria-expanded','false');
    });
    card.classList.add('open');
    hd.setAttribute('aria-expanded','true');
    /* 收起态靠 flex 均分撑满一屏，高度通常比内容自然高度多十几像素；
       解掉 max-height 的瞬间会先缩一下再长。锁住当前高度，等内容长过它自然接管。 */
    const h0=card.getBoundingClientRect().height;
    card.style.minHeight=Math.round(h0)+'px';
    clearTimeout(card._minHT);
    card._minHT=setTimeout(()=>{ card.style.minHeight=''; },ROOM_DUR+100);
    /* 放开列表容器 → 整页滚动，把这张卡的头送到吸顶导航下方 */
    if(list) list.classList.add('has-open');
    syncAccTop();
    /* 读一次 rect 强制重排，拿到刚收起的上一组已生效的位置；getTarget 每帧重测，
       吃掉上方卡片收起带来的整段上移，边撑边滚不串行 */
    const target=()=>card.getBoundingClientRect().top+window.scrollY-cardTop();
    if(Math.abs(target()-window.scrollY)>6){
      roomScrollTo(target,ACC_EASE);
      /* 高度是 grid 0fr→1fr 渐长生长的，补间末尾可能被页面最大滚动量卡住几像素，
         高度到位后再校正一次，保证卡片头真的落在导航下方 */
      card._snapT=setTimeout(()=>{
        const d=card.getBoundingClientRect().top-cardTop();
        if(Math.abs(d)>4) window.scrollTo({top:window.scrollY+d,behavior:'instant'});
        fitPanelBottom(card);
      },ROOM_DUR+50);
    }
  }else{
    /* 不再垫高列表容器：垫高会把列表锁在展开时的高度，卡片内容收缩完后
       列表仍空着一截（用户看到的「空行」），直到定时器撤销才合上。
       现在外壳与内容同步平滑收缩，列表高度自然跟着回落，滚动与折叠共用同一条 420ms 曲线。 */
    if(list) clearTimeout(list._hsT);
    /* 在读卡片收起态有 max-height:130px：一去掉 open 就会被瞬间 clamp 到 130，
       420ms 的 grid 收缩被截断，所以收起期间临时解除上限。
       flex 均分不再冻结：之前用 flex:0 0 auto 让外壳缩到内容高度 88，动画末尾恢复
       flex 时又被撑回均分高度 112，那一下就是「收完晃一下」。现在全程保留 flex，
       让外壳高度随 grid 内容连续回落到均分值，末尾不再有跳变。 */
    clearTimeout(card._minHT);
    clearTimeout(card._foldT);
    card.style.minHeight='';
    card.style.maxHeight='none';
    card.classList.remove('open');
    hd.setAttribute('aria-expanded','false');
    syncAccTop();
    const backTo=Number.isFinite(card._scrollBefore)?card._scrollBefore:0;
    /* 12-19：收起比展开更快归位——下面几本书不再「过一会儿」才收回。
       收起滚动 280ms，与 CSS .ncard-body 收起曲线一致；展开仍用 420ms。 */
    const FOLD_DUR=280;
    roomScrollTo(()=>backTo,ACC_EASE,FOLD_DUR);
    /* grid 收缩完成后解除临时上限；flex 全程未冻结，无需恢复，
       所以卡片高度不会在末尾再从内容高度跳回均分高度。 */
    card._foldT=setTimeout(()=>{ card.style.maxHeight=''; },FOLD_DUR+20);
    /* 高度动画结束后收起列表容器；若期间又点了别组则交给那组的逻辑接管 */
    if(list) list._hsT=setTimeout(()=>{
      if(!list.querySelector('.ncard.open')) list.classList.remove('has-open');
    },FOLD_DUR+40);
  }
}


/* 四胃口：标签 + 描述 + subgroup 卡片 */
let apptKey='staple';
function renderAppetite(){
  const tabs=(APPETITE&&APPETITE.tabs)?APPETITE.tabs:[];
  const tbox=document.getElementById('apptTabs');
  if(!tabs.length){
    /* 无新数据时退回旧 explore */
    const dbox=document.getElementById('domainList');
    const doms=(PATH2&&PATH2.explore)?PATH2.explore:[];
    tbox.innerHTML='';
    dbox.innerHTML=doms.map(g=>domCardHTML(g,0)).join('')||'<div class="empty">暂无领域数据</div>';
    return;
  }
  if(!tabs.some(t=>t.key===apptKey)) apptKey=tabs[0].key;
  tbox.innerHTML=tabs.map(t=>{
    const on=t.key===apptKey;
    return `<div class="appt-tab${on?' on':''}" data-k="${esc(t.key)}" onclick="switchAppetite('${esc(t.key)}')"><span class="ap-emoji">${t.emoji||gIcon(t.cn)}</span>${esc(t.cn)}</div>`;
  }).join('');
  const cur=tabs.find(t=>t.key===apptKey);
  let groups=cur.groups;
  /* 12-16 主食=知识板块：按真实空白度加权排序，越缺的越先补；
     其余三 tab 是文学/情感/英文路径，保留原编排顺序，不被打乱。 */
  const gapWeighted=cur.key==='staple';
  if(gapWeighted){
    const st=topicStat();
    groups=groups.slice().map((g,i)=>({g,i,sc:st[domainTopic(g.cn)]?st[domainTopic(g.cn)].gap:-1}))
      .sort((a,b)=>b.sc-a.sc||a.i-b.i).map(x=>x.g);
  }
  document.getElementById('domainList').innerHTML=groups.map((g,i)=>domCardHTML(g,i)).join('');
}
function switchAppetite(k){
  apptKey=k;
  const dl=document.getElementById('domainList');
  if(dl){ clearTimeout(dl._accMinT); dl.style.minHeight=''; }
  renderAppetite();
}
function domCardHTML(g,gi){
  /* 拓展风琴：一组一折，header 点开/收起，交互与在读风琴一致 */
  const _cp=g.cn.split(' · ');
  const cnMain=_cp[0], cnSub=_cp.slice(1).join(' · ');
  const recs0=sortByLevel(g.recs).filter(r=>{
    if(READ_NOW.some(n=>n.t===r.t)) return false;
    const b=r.i?ALL.find(x=>x.i===r.i):ALL.find(x=>x.t===r.t);
    return !b || !isRead(b);
  });
  let dh=`<div class="dom-card dom-acc" data-gi="${esc(g.cn)}" style="animation-delay:${gi*0.06}s">
    <div class="dom-acc-hd" onclick="toggleDomAcc(this)" role="button" aria-expanded="false">
      <span class="dom-idx">${String(gi+1).padStart(2,'0')}</span>
      <div class="dom-hd-txt"><div class="dom-title-row"><span class="dom-cn">${esc(cnMain)}</span>${cnSub?`<span class="dom-sub">· ${esc(cnSub)}</span>`:''}<span class="dom-leader" aria-hidden="true"></span><span class="dom-badge">${esc(g.en||g.badge||'')}</span><span class="dom-acc-fold" aria-hidden="true"></span></div></div>
    </div>
    <div class="dom-acc-body"><div class="dom-acc-inner"><div class="dom-acc-panel">
    <div class="dom-why">${esc(g.why)}</div>
    <div class="dom-path-hd">推荐阅读</div>`;
  sortByLevel(g.recs).filter(r=>{
    /* 正在读、读完的书都不再当作「拓展」推荐——随微信读书在读分组实时更新 */
    if(READ_NOW.some(n=>n.t===r.t)) return false;
    const b=r.i?ALL.find(x=>x.i===r.i):ALL.find(x=>x.t===r.t);
    return !b || !isRead(b);   /* 书架外，或书架内且当前未读 */
  }).forEach((r,ri)=>{
    const rb=r.i?ALL.find(b=>b.i===r.i):ALL.find(b=>b.t===r.t);
    const inner=(liteMode||!rb)
      ? `<div class="dom-cv-txt">${esc(r.t.slice(0,6))}</div>`
      : `<img class="dom-cv" src="${esc(rb.c)}" alt="" loading="lazy">`;
    dh+=`<div class="dom-step" ${rb?`onclick="openBook('${esc(rb.i)}')"`:''}>
      <div class="dom-cv-wrap">${inner}</div>
      <div class="dom-step-body">
        <div class="dom-step-top"><div class="dom-step-t">${esc(r.t)}${!rb?'<span class="noshelf">书架外</span>':''}</div><span class="rec-tags">${recHoursTag(r.t)}${lvTag(r.lv)}</span></div>
        <div class="dom-step-r">${esc(r.r)}</div>
      </div>
      ${rb?'<span class="dom-step-arrow">›</span>':''}
    </div>`;
  });
  return dh+'</div></div></div></div>';
}

/* 拓展风琴：点开即把这组挪到视口上方（与成就房间同一套 420ms 边撑边滚），互斥收起 */
const DOM_TOP=54;   /* 顶栏不可见时的兜底距离 */
/* 分段胶囊不再漂浮，卡片展开后对齐到顶部导航下方；用顶栏真实高度，避免写死 142px */
function cardTop(){
  const nb=document.querySelector('.navbar');
  if(!nb) return DOM_TOP;
  const top=parseFloat(getComputedStyle(nb).top)||0;
  return Math.ceil(top+nb.offsetHeight)+8;
}
function syncAccTop(){
  const sec=document.getElementById('sec-path');
  const any=document.querySelector('#domainList .dom-acc.open, #pathList .ncard.open');
  const on=!!(sec&&sec.classList.contains('on')&&any);
  document.body.classList.toggle('acc-open',on);
  /* 展开时顶栏保持可见，卡片头按 cardTop() 落到它下方 */
  if(on) document.body.classList.remove('hide-top');
}
/* 小屏兜底：展开区底部若还差一点进不了视口，就再往上推一点（只补 120px 内，
   再多说明这组内容本来就超过一屏，交给用户自己滑） */
function fitPanelBottom(card){
  const pn=card.querySelector('.dom-acc-panel'); if(!pn) return;
  const over=pn.getBoundingClientRect().bottom-(window.innerHeight-12);
  if(over<=0||over>120) return;
  /* 最多把卡片头推到目标位置，不能再往上——否则卡片头会钻到吸顶的分段胶囊底下 */
  const hd=card.querySelector('.dom-acc-hd,.ncard-hd');
  const minTop=(typeof cardTop==='function'?cardTop():DOM_TOP)+2;
  const room=hd?Math.max(0,Math.round(hd.getBoundingClientRect().top)-minTop):over;
  const move=Math.min(over,room);
  if(move>0) window.scrollBy({top:move,behavior:'instant'});
}
function toggleDomAcc(hd){
  const card=hd.parentElement;
  const list=document.getElementById('domainList');
  pressPulse(card);
  clearTimeout(card._snapT);
  const willOpen=!card.classList.contains('open');
  if(willOpen){
    /* 记住展开前的页面位置，收起时原样送回，不再停在半路 */
    card._scrollBefore=window.scrollY;
    if(list){ clearTimeout(list._accMinT); list.style.minHeight=''; }
    document.querySelectorAll('#domainList .dom-acc.open').forEach(c=>{
      if(c===card) return;
      c.classList.remove('open');
      const h=c.querySelector('.dom-acc-hd');
      if(h) h.setAttribute('aria-expanded','false');
    });
    card.classList.add('open');
    hd.setAttribute('aria-expanded','true');
    syncAccTop();
    /* 读一次 rect 会强制重排，拿到「刚收起的上一组」已生效的位置；
       之后 getTarget 每帧重测，吃掉上方卡片收起带来的整段上移，边撑边滚不串行 */
    const target=()=>hd.getBoundingClientRect().top+window.scrollY-cardTop();
    if(Math.abs(target()-window.scrollY)>6){
      roomScrollTo(target,ACC_EASE);
      /* 高度是 grid 0fr→1fr 渐长生长的，补间末尾可能被页面最大滚动量卡住几像素，
         高度到位后再校正一次，保证卡片头真的落在 54px 处（偏差>4px 才动，几乎不可见） */
      card._snapT=setTimeout(()=>{
        const d=hd.getBoundingClientRect().top-cardTop();
        if(Math.abs(d)>4) window.scrollTo({top:window.scrollY+d,behavior:'instant'});
        fitPanelBottom(card);
      },ROOM_DUR+50);
    }
  }else{
    /* 收起时先垫住列表高度，避免内容骤然变矮把 scrollTop 卡在半路；
       页面高度会跟着动画回落，滚动与折叠共用同一条 420ms 曲线 */
    if(list){
      clearTimeout(list._accMinT);
      list.style.minHeight=Math.round(list.getBoundingClientRect().height)+'px';
    }
    card.classList.remove('open');
    hd.setAttribute('aria-expanded','false');
    syncAccTop();
    const backTo=Number.isFinite(card._scrollBefore)?card._scrollBefore:0;
    roomScrollTo(()=>backTo,ACC_EASE);
    if(list) list._accMinT=setTimeout(()=>{ list.style.minHeight=''; },ROOM_DUR+60);
  }
}
/* 键盘可达：聚焦卡片头后回车/空格切换 */
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ') return;
  const el=document.activeElement;
  if(!el||!el.classList||(!el.classList.contains('ncard-hd')&&!el.classList.contains('dom-acc-hd'))) return;
  e.preventDefault();
  el.click();
});

/* ============ 眼睛与耳朵：从洞察移到「阅读」板块 ============ */
function renderEarsCard(y){
  const slot=document.getElementById('earsCardSlot'); if(!slot) return;
  const _y=(y==='all'||y==null)?null:Number(y);
  const RH=RHYTHM||{};
  /* 全部=官方节奏总账；具体年份=当日逐日文字（DAILY）+ 当日逐日听书（listen_daily）真实汇总 */
  let textSec=RH.textSec||0, listenSec=RH.listenSec||0;
  if(_y!=null){
    /* DAILY 是每日总阅读秒数（文字+听书），先扣掉当年听书逐日，才是纯文字阅读 */
    const ld=((window.__BUNDLE__||{})['listen_daily.json']||{}).days||{}, pre=_y+'-';
    listenSec=0; Object.keys(ld).forEach(k=>{ if(k.indexOf(pre)===0) listenSec+=(+ld[k]||0); });
    const totalSec=Object.values(dailyForYear(_y)).reduce((s,v)=>s+(+v||0),0);
    textSec=Math.max(0,totalSec-listenSec);
  }
  const textH=Math.round(textSec/3600), listenH=Math.round(listenSec/3600);
  const textPct=Math.round(textSec/Math.max(1,textSec+listenSec)*100);
  const rhSrc=(RH.source||'').replace(/^微信读书官方\s*API\s*·\s*/,'').replace(/\s*（[^）]*更新）$/,'');  /* 口径后缀只留「全部历史阅读记录」 */
  const audios=ALL.filter(b=>b&&b.audio).sort((a,b)=>{
    if(a.audio.finished!==b.audio.finished) return a.audio.finished?1:-1;
    return (b.audio.listenTime||0)-(a.audio.listenTime||0);
  });
  const audioDone=audios.filter(b=>b.audio.finished).length;
  /* 手绘甜甜圈用同一份真实占比 */
  window.__MC_EAR__={text:textPct,listen:100-textPct,textH,listenH};
  slot.innerHTML=`<div class="sb-card wide ears-card">
    <div class="sb-hd"><span class="sb-t">眼睛与耳朵</span></div>
    <div class="ear-wrap"><div class="mc-fig" id="earHandHost"></div><div class="ear-donut" style="background:conic-gradient(var(--accent) 0 ${textPct}%, var(--nightseg) ${textPct}% 100%)"><div class="ear-hole"><b>${textPct}%</b><span>文字</span></div></div><div class="ear-info"><div class="ear-line"><i style="background:var(--accent)"></i>文字阅读 <b>${textH}<small>小时</small></b></div><div class="ear-line"><i style="background:var(--nightseg)"></i>听书 <b>${listenH}<small>小时</small></b></div></div></div>
    <div class="nr-div"></div>
    <div class="nr-lead nr-lead-btn" role="button" tabindex="0" onclick="openAudioDrawer()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openAudioDrawer()}">${audioDone} 本听完 · ${audios.length-audioDone} 本在听 <span class="nr-lead-more">展开听书清单 ›</span></div>
  </div>`;
  if(document.body.classList.contains('hand')&&typeof mountHandCharts==='function') mountHandCharts();
}
function openAudioDrawer(){
  const mask=document.getElementById('audioMask'), drawer=document.getElementById('audioDrawer');
  if(!mask||!drawer) return;
  const audios=ALL.filter(b=>b&&b.audio).sort((a,b)=>{
    if(a.audio.finished!==b.audio.finished) return a.audio.finished?1:-1;
    return (b.audio.listenTime||0)-(a.audio.listenTime||0);
  });
  const done=audios.filter(b=>b.audio.finished).length;
  const rows=audios.map(b=>{
    const a=b.audio;
    const ep=a.ep!=null?a.ep:(a.trackId?parseInt(a.trackId.split('_').pop(),10):0);
    const pct=a.finished?100:Math.max(0,Math.min(100,Math.round(ep/Math.max(1,a.tracks)*100)));
    const tag=a.finished?'<span class="ad-done">已听完</span>':`<span class="ad-prog">听到 ${pct}%</span>`;
    const hrs=a.listenTime?(+a.listenTime/3600).toFixed(1):'';
    return `<div class="nd-row" onclick="openBook('${esc(b.i)}',true)" title="${esc(b.t)}"><div class="nd-rmin"><div class="nd-rt">${esc(b.t)}</div><div class="nd-ra">${esc(b.a||'')}${hrs?' · 听了 '+hrs+' 小时':''}</div></div>${tag}</div>`;
  }).join('');
  document.getElementById('audioDrawerTitle').textContent='听书清单 · '+audios.length+' 本';
  document.getElementById('audioDrawerBody').innerHTML=`<div class="nd-gp">${done} 本听完 · ${audios.length-done} 本在听</div>`+(rows||'<div class="nd-empty">还没有听书记录</div>');
  mask.classList.add('show'); drawer.classList.add('show');
}
function closeAudioDrawer(){
  document.getElementById('audioMask').classList.remove('show');
  document.getElementById('audioDrawer').classList.remove('show');
}

/* ============ 这一年遇见的人：气质星群 ============ */
let _meetData=null;
const MP_SVG='<svg viewBox="0 0 320 300" role="img"><title>人物气质星群</title><circle cx="20" cy="40" r="1.0" fill="var(--line)" opacity=".7"/><circle cx="60" cy="28" r="1.2" fill="var(--line)" opacity=".7"/><circle cx="120" cy="42" r="1.4" fill="var(--line)" opacity=".7"/><circle cx="182" cy="28" r="1.0" fill="var(--line)" opacity=".7"/><circle cx="222" cy="48" r="1.2" fill="var(--line)" opacity=".7"/><circle cx="284" cy="34" r="1.4" fill="var(--line)" opacity=".7"/><circle cx="302" cy="84" r="1.0" fill="var(--line)" opacity=".7"/><circle cx="22" cy="92" r="1.2" fill="var(--line)" opacity=".7"/><circle cx="138" cy="78" r="1.4" fill="var(--line)" opacity=".7"/><circle cx="172" cy="116" r="1.0" fill="var(--line)" opacity=".7"/><circle cx="302" cy="124" r="1.2" fill="var(--line)" opacity=".7"/><circle cx="18" cy="162" r="1.4" fill="var(--line)" opacity=".7"/><circle cx="118" cy="158" r="1.0" fill="var(--line)" opacity=".7"/><circle cx="202" cy="168" r="1.2" fill="var(--line)" opacity=".7"/><circle cx="302" cy="182" r="1.4" fill="var(--line)" opacity=".7"/><circle cx="38" cy="212" r="1.0" fill="var(--line)" opacity=".7"/><circle cx="88" cy="222" r="1.2" fill="var(--line)" opacity=".7"/><circle cx="232" cy="214" r="1.4" fill="var(--line)" opacity=".7"/><circle cx="284" cy="242" r="1.0" fill="var(--line)" opacity=".7"/><circle cx="28" cy="268" r="1.2" fill="var(--line)" opacity=".7"/><circle cx="126" cy="286" r="1.4" fill="var(--line)" opacity=".7"/><circle cx="204" cy="284" r="1.0" fill="var(--line)" opacity=".7"/><circle cx="292" cy="270" r="1.2" fill="var(--line)" opacity=".7"/><circle cx="160" cy="58" r="1.4" fill="var(--line)" opacity=".7"/><path d="M58,84 L88,140 L104,92 L46,128 Z" fill="var(--accent-d)" fill-opacity=".035" stroke="var(--accent-d)" stroke-width="1.1" stroke-opacity=".55" stroke-linejoin="round"/><path d="M194,142 L222,78 L260,92 L292,142 Z" fill="var(--accent)" fill-opacity=".04" stroke="var(--accent)" stroke-width="1.1" stroke-opacity=".6" stroke-linejoin="round"/><path d="M110,250 L160,190 L210,250 M160,190 L160,230" fill="none" stroke="var(--hc3)" stroke-width="1.1" stroke-opacity=".55" stroke-linejoin="round"/><g class="mp-star" onclick="mpPick(0)"><circle cx="58" cy="84" r="13" fill="transparent"/><circle cx="58" cy="84" r="10" fill="var(--accent-d)" opacity=".16"/><circle class="mp-dot" data-i="0" cx="58" cy="84" r="5.6" fill="var(--accent-d)"/><text x="58" y="71" text-anchor="middle" font-size="9.5" fill="var(--ink2)">蛤蟆先生</text></g><g class="mp-star" onclick="mpPick(1)"><circle cx="46" cy="128" r="13" fill="transparent"/><circle class="mp-dot" data-i="1" cx="46" cy="128" r="4" fill="var(--accent-d)"/><text x="34" y="132" text-anchor="end" font-size="9.5" fill="var(--ink2)">英惠</text></g><g class="mp-star" onclick="mpPick(2)"><circle cx="104" cy="92" r="13" fill="transparent"/><circle class="mp-dot" data-i="2" cx="104" cy="92" r="4" fill="var(--accent-d)"/><text x="116" y="96" text-anchor="start" font-size="9.5" fill="var(--ink2)">姑姑</text></g><g class="mp-star" onclick="mpPick(3)"><circle cx="88" cy="140" r="13" fill="transparent"/><circle class="mp-dot" data-i="3" cx="88" cy="140" r="4" fill="var(--accent-d)"/><text x="100" y="152" text-anchor="start" font-size="9.5" fill="var(--ink2)">沟口</text></g><g class="mp-star" onclick="mpPick(4)"><circle cx="194" cy="142" r="13" fill="transparent"/><circle cx="194" cy="142" r="10" fill="var(--accent)" opacity=".16"/><circle class="mp-dot" data-i="4" cx="194" cy="142" r="5.6" fill="var(--accent)"/><text x="184" y="156" text-anchor="end" font-size="9.5" fill="var(--ink2)">玛丽雅姆</text></g><g class="mp-star" onclick="mpPick(5)"><circle cx="222" cy="78" r="13" fill="transparent"/><circle class="mp-dot" data-i="5" cx="222" cy="78" r="4" fill="var(--accent)"/><text x="222" y="65" text-anchor="middle" font-size="9.5" fill="var(--ink2)">上校</text></g><g class="mp-star" onclick="mpPick(6)"><circle cx="292" cy="142" r="13" fill="transparent"/><circle class="mp-dot" data-i="6" cx="292" cy="142" r="4" fill="var(--accent)"/><text x="292" y="130" text-anchor="middle" font-size="9.5" fill="var(--ink2)">珍妮特</text></g><g class="mp-star" onclick="mpPick(7)"><circle cx="260" cy="92" r="13" fill="transparent"/><circle class="mp-dot" data-i="7" cx="260" cy="92" r="4" fill="var(--accent)"/><text x="274" y="96" text-anchor="start" font-size="9.5" fill="var(--ink2)">阳子</text></g><g class="mp-star" onclick="mpPick(8)"><circle cx="110" cy="250" r="13" fill="transparent"/><circle cx="110" cy="250" r="10" fill="var(--hc3)" opacity=".16"/><circle class="mp-dot" data-i="8" cx="110" cy="250" r="5.6" fill="var(--hc3)"/><text x="100" y="264" text-anchor="end" font-size="9.5" fill="var(--ink2)">阿走</text></g><g class="mp-star" onclick="mpPick(9)"><circle cx="160" cy="190" r="13" fill="transparent"/><circle class="mp-dot" data-i="9" cx="160" cy="190" r="4" fill="var(--hc3)"/><text x="172" y="184" text-anchor="start" font-size="9.5" fill="var(--ink2)">三毛</text></g><g class="mp-star" onclick="mpPick(10)"><circle cx="210" cy="250" r="13" fill="transparent"/><circle class="mp-dot" data-i="10" cx="210" cy="250" r="4" fill="var(--hc3)"/><text x="220" y="264" text-anchor="start" font-size="9.5" fill="var(--ink2)">绿子</text></g><g class="mp-star" onclick="mpPick(11)"><circle cx="160" cy="230" r="13" fill="transparent"/><circle class="mp-dot" data-i="11" cx="160" cy="230" r="4" fill="var(--hc3)"/><text x="174" y="234" text-anchor="start" font-size="9.5" fill="var(--ink2)">奥德修斯</text></g><text x="75" y="172" text-anchor="middle" font-size="10" font-weight="600" fill="var(--accent-d)" letter-spacing="1">第一幕 · 跟自己较劲</text><text x="242" y="172" text-anchor="middle" font-size="10" font-weight="600" fill="var(--accent)" letter-spacing="1">第二幕 · 扛得住的人</text><text x="160" y="288" text-anchor="middle" font-size="10" font-weight="600" fill="var(--hc3)" letter-spacing="1">第三幕 · 往亮处走</text></svg>';
/* 星点在 SVG 里的固定顺序，按名字对齐数据（数据顺序与星位不同） */
const MP_ORDER=['蛤蟆先生','英惠','姑姑','沟口','玛丽雅姆','上校','珍妮特','阳子','阿走','三毛','绿子','奥德修斯'];
/* 剧本版「饰·XX」身份锚点：全部从各自真实注解 why 提炼，只做措辞包装，不编剧情 */
const MP_ROLE={'蛤蟆先生':'笑着下雨的人','英惠':'想长成一棵树的人','姑姑':'听见蛙声的人','沟口':'被美困住的人',
  '玛丽雅姆':'用半生学会抬头的人','上校':'只跟自己比的人','珍妮特':'把回答说成故事的人','阳子':'坠落时呐喊的人',
  '阿走':'被同伴拽着跑的人','三毛':'说走就走的人','绿子':'拉人往活处走的人','奥德修斯':'二十年回家的人'};
/* 「它想对你说」：每人一句，从各自真实原文的内核改写成第二人称；原文仍作出处小字保留，可回溯 */
const MP_SAY={'蛤蟆先生':'别总在心里审判自己——你对自己，比谁都狠。',
  '英惠':'你也在努力扮演别人要的角色吧？偶尔，可以不用那么用力。',
  '姑姑':'我这辈子吃亏在太听话。你啊，别学我。',
  '沟口':'太美的东西会烧到人。你盯着一样东西太久时，当心。',
  '玛丽雅姆':'记住，不该你背的怪罪，别背。',
  '上校':'别跟人比。你只管赢过昨天的自己。',
  '珍妮特':'要爱就爱得痛快，别将就那种温吞的喜欢。',
  '阳子':'往下掉的时候，也要喊出声。',
  '阿走':'别急着比快慢，跑下去本身就够了。',
  '三毛':'想去就去，不必等谁批准。',
  '绿子':'再难的时候，也想点荒唐的好事。',
  '奥德修斯':'路再绕，也回得去。'};
const ACT_NO=['第一折','第二折','第三折','第四折'];
let _mpStars=[], _mpView='script', _mpAct=0, _mpRole=0;
function renderMeetView(){
  const body=document.getElementById('mpBody'); if(!body||!_meetData) return;
  renderScript();
}
/* 剧本版：三折戏按真实 theme 分组；台词=q、背景=why 全部原样，只包剧名与饰角 */
function scriptActs(){
  const ths=_meetData.themes||[];
  return ths.map((th,ai)=>({key:th.key,name:th.name,no:ACT_NO[ai]||('第'+(ai+1)+'折'),
    people:(_meetData.people||[]).filter(p=>p.theme===th.key)})).filter(a=>a.people.length);
}
function renderScript(){
  const body=document.getElementById('mpBody'); if(!body) return;
  const acts=scriptActs(); if(!acts.length){ body.innerHTML=''; return; }
  if(_mpAct>=acts.length) _mpAct=0;
  const act=acts[_mpAct], arr=act.people;
  if(_mpRole>=arr.length) _mpRole=0;
  const p=arr[_mpRole];
  const actsHtml=acts.map((a,i)=>`<div class="sc-act${i===_mpAct?' on':''}" onclick="pickAct(${i})">
    <div class="sc-act-no">${esc(a.no)}</div><div class="sc-act-nm">${esc(a.name)}</div>
    <div class="sc-act-cast">${a.people.map(x=>esc(x.n)).join(' · ')}</div>
    <div class="sc-act-n">${a.people.length} 位参演</div></div>`).join('');
  const rolesHtml=arr.map((x,j)=>`<span class="sc-role-tab${j===_mpRole?' on':''}" data-j="${j}" onclick="pickRole(${j})">${esc(x.n)}</span>`).join('');
  body.innerHTML=`<div class="sc-acts">${actsHtml}</div>
    <div class="sc-card">
      <div class="sc-hd"><span class="sc-no">${esc(act.no)} · ${esc(act.name)}</span><span class="sc-mon">${Number(p.m)||'—'} 月登场</span></div>
      <div class="sc-name">${esc(p.n)} <span class="sc-as">饰 · ${esc(MP_ROLE[p.n]||'书页里的人')}</span></div>
      <div class="sc-book">《${esc(p.b)}》</div>
      <div class="sc-lbl">它想对你说</div>
      <div class="sc-say">「${esc(MP_SAY[p.n]||p.q)}」</div>
      <div class="sc-from">— 它在书里说：${esc(p.q)}</div>
      <div class="sc-roles">${rolesHtml}</div>
      <div class="sc-op" onclick="openBook('${esc(p.i)}')">翻开这本书 ›</div>
    </div>`;
}
function pickAct(i){ _mpAct=i; _mpRole=0; renderScript(); }
function pickRole(j){ _mpRole=j; renderScript(); }
function mpPick(i){
  const p=_mpStars[i]; const card=document.getElementById('mpCard'); if(!p||!card) return;
  const wall=document.getElementById('meetWall');
  if(wall) wall.querySelectorAll('.mp-star').forEach((g,j)=>g.classList.toggle('sel',j===i));
  const th=(_meetData.themes||[]).find(t=>t.key===p.theme);
  const tName=th?th.name:'';
  card.innerHTML=`<div class="hd"><span class="nm">${esc(p.n)}</span><span class="zod">${esc(tName)}</span><span class="tm">${Number(p.m)||'—'}月</span></div>
    <div class="q">${esc(p.q)}</div>
    <div class="bk">《${esc(p.b)}》· 你划下的原句</div>
    <div class="op" onclick="openBook('${esc(p.i)}')">翻开这本书 ›</div>`;
}

/* ============ 初始化 ============ */
/* 首屏数据合并为单个 bundle.json：20 个请求 → 1 个，内容不变；update_all.py 写入数据时会自动重建。 */
Promise.resolve(window.__BUNDLE__).then(B=>[
  B['books.json'], B['ratings.json'], B['dots.json'], B['monthly.json'], B['meta.json'],
  B['reading_path_v2.json'], B['reading_path.json'], B['daily_read.json'], B['cat_lines.json'], B['reading_appetite.json'],
  B['cat_fun_lines.json'], B['reading_rhythm.json'], B['read_time.json'], B['characters.json'], B['cover_dims.json'],
  B['reading_progress.json'], B['rec_words.json'], B['reading_now.json'], B['achieve.json'], B['book_finish_time.json'],
  B['book_month_real.json'], B['book_daily_full.json'], B['book_mark_count.json'], B['three_questions.json'], B['insight_extras.json']
]).then(([d,rat,dots,mon,meta,path2,path,daily,catLines,appetite,catfun,rhythm,readTime,chars,coverDims,readProg,recWords,readNow,ach,bookFinish,bookMonthReal,bookDailyFull,markCount,threeQ,insightExtras])=>{
  ALL=d.filter(b=>b.g!=='赠送');
  RATINGS=rat||{}; DOTS=dots; MONTHLY=mon||[]; PATH2=path2; READPATH=path||[]; DAILY=daily||{}; READ_TIME=readTime||{}; BOOK_FINISH=bookFinish||{}; COVER_DIMS=coverDims||{}; READ_PROGRESS=(readProg&&readProg.books)||{}; REC_WORDS=recWords||{}; READ_NOW=(readNow&&readNow.books)||[]; ACH=ach||{};
  /* 逐日真实阅读数据（微信读书 /book/readinfo）：书×年-月 真实秒数，供月时长四色分段按实际阅读月份归集 */
  BOOK_MONTH_REAL=bookMonthReal||{books:{}};
  window.__RC_DATA__=bookDailyFull||{books:{},dayBooks:{}};  /* 阅读日历：逐日真实明细（含在读） */
  /* 听书也算在读：books.json 里 audio 存在且未听完的书，并入在读清单（标注「听书」）。
     已听完的听书（finished=true）本就计入已读，不再塞进在读。 */
  AUDIO_NOW=ALL.filter(b=>b.audio && !b.audio.finished).map(b=>({
    t:b.t, i:b.i, a:b.a, c:b.c, audio:true,
    progress:Math.max(0,Math.min(100,Math.round(b.audio.progress||0))),
    listenSec:b.audio.listenTime||0
  }));
  try{ initCoverflow(); }catch(e){ console.warn('coverflow init failed',e); }
  CAT_QUOTES=(catLines&&catLines.quotes)||[];
  THREE_Q=threeQ||null;  /* 合上书的三个问题：年报归纳的三条主线，证据随划线现算 */
  INSIGHT_EXTRAS=insightExtras||null;  /* 四个读后发现模块：证据来自微信读书个人点评（35 条），存 data/insight_extras.json */
  MARK_COUNT=markCount||{};  /* 每本书真实划线条数（微信读书 bookmarklist），与猫的引用池分开 */
  APPETITE=appetite; CATFUN=catfun||{}; RHYTHM=rhythm;
  _meetData=chars;  /* 人物墙在洞察面板切换时绘制，此处只存数据 */
  loadSaved();
  /* 最近更新：以 meta.json.updated 为准（数据更新即联动），写死的 #dateSrc 仅兜底 */
  const latestChange=(()=>{
    const norm=s=>{const m=(s||'').trim().match(/^(\d{4})[.-](\d{1,2})[.-](\d{1,2})$/);return m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:'';};
    const fromMeta=norm(meta&&meta.updated);
    if(fromMeta) return fromMeta;
    const el=document.querySelector('.chg-date');
    if(!el) return (meta&&meta.updated)||'—';
    const t=(el.textContent||'').trim();
    return norm(t)||t;
  })();
  document.getElementById('updated').textContent=latestChange;
  document.getElementById('homeUpdated').textContent=latestChange;
  /* 12-17：总览条数字改为随 data.js 现算（原先写死 40/294/8.9，数据更新后对不上） */
  (function(){
    const gb=document.getElementById('glanceBar'); if(!gb) return;
    const read=readCount(), shelf=ALL.length, td=totalDur();
    gb.innerHTML='这一年，你读完 <b>'+read+'</b> 本 · 共 <b>'+td.h+'</b> 小时 · 书架完成 <b>'+(read/Math.max(1,shelf)*100).toFixed(1)+'%</b>';
  })();
  rollNum(document.getElementById('hsBooks'),ALL.length,'',0);
  rollNum(document.getElementById('hsRead'),readCount(),'',0);
  (function(){
    const td=totalDur();
    rollNum(document.getElementById('hsHours'),td.h,'',0);
    const u=document.getElementById('hsHoursUnit'); if(u) u.textContent='小时阅读';
  })();
  /* 完成率小字：已读 / 藏书 与百分比 */
  (function(){
    const read=readCount(), shelf=ALL.length;
    const el=document.getElementById('statNote');
    if(el) el.textContent='已读 '+read+' / 藏书 '+shelf+'（'+(read/Math.max(1,shelf)*100).toFixed(1)+'%）';
  })();
  /* 首页问候语：按访问者省份 + 本地时段生成，每个人打开都不一样 */
  renderGreeting();
  /* 题记：把累计阅读时长折算成「天 小时」，数字随 DAILY 实时更新，句子与数字同源 */
  (function(){
    const el=document.getElementById('statEpi'); if(!el) return;
    const td=totalDur();
    if(!td.h){ el.textContent=''; return; }
    const d=Math.floor(td.h/24), rh=td.h%24;
    /* 与全站数字写法统一：数字紧贴单位、不写 0 天 0 小时（如 11天9小时21分） */
    const span=(d?d+'天':'')+((rh||td.m)?((rh?rh+'小时':'')+(td.m?td.m+'分':'')):'');
    /* 对照物按真实阅读天数选档，随 DAILY 更新：数据涨了就换更大的参照，不写死「小猫睁眼」 */
    const ANALOGY=[[400,'一棵树苗长成一人高的小树'],[180,'一颗种子从发芽到开花'],[90,'一个季节从开始到走完'],[30,'月亮从新月绕回新月'],[14,'一只雏鸟从破壳到学会飞'],[7,'一只小猫从出生到睁开眼'],[2,'一场说走就走的短途旅行']];
    const ref=ANALOGY.find(x=>d>=x[0]);
    el.innerHTML=td.hm+' ≈ '+span+(ref?'<br>'+ref[1]+'，差不多刚好这么久。':'<br>差不多是这么长一段时间。');
  })();
  /* 首页在读进度：一次一本，自动轮播；点小圆点可切，悬停/触摸暂停 */
  (function(){
    const el=document.getElementById('homeNow'); if(!el) return;
    if(_hnTimer){ clearInterval(_hnTimer); _hnTimer=null; }
    // 以微信读书「在读」分组为准：分组里的书即使 progress=0（刚开始/未翻开）也算在读
    const nowTitles=(READ_NOW&&READ_NOW.length)?READ_NOW.map(n=>n.t):Object.keys(READ_PROGRESS).filter(t=>!READ_PROGRESS[t].finished);
    const arr=nowTitles.map(t=>[t,READ_PROGRESS[t]||{progress:0,readSec:0},false]).filter(([t,p])=>!p.finished);
    // 听书也算在读：并入未听完的听书，用章节/时长进度，标注「听书」，去重
    AUDIO_NOW.forEach(a=>{ if(!arr.some(x=>x[0]===a.t)) arr.push([a.t,{progress:a.progress,readSec:a.listenSec},true]); });
    if(!arr.length){ el.innerHTML=''; return; }
    arr.sort((a,b)=>b[1].progress-a[1].progress);
    const rows=arr.map(([title,p,isAudio],i)=>{
      const pct=Math.max(0,Math.min(100,Math.round(p.progress)));
      const hrs=(p.readSec||0)/3600;
      const htxt=isAudio
        ? (pct===0?'刚加入 · 还没开始听':(hrs<1?Math.round(hrs*60)+' 分钟':(hrs%1?hrs.toFixed(1):Math.round(hrs))+' 小时 · 听到 '+pct+'%'))
        : (pct===0?'刚加入书架 · 还没翻开':(hrs<1?Math.round(hrs*60)+' 分钟':(hrs%1?hrs.toFixed(1):Math.round(hrs))+' 小时'));
      return `<div class="hn-item${i===0?' on':''}">
        <div class="hn-top"><span class="hn-name">《${esc(title)}》</span><span class="hn-pct">${pct}%</span></div>
        <div class="hn-bar"><div class="hn-fill" style="width:${pct}%"></div></div>
        <div class="hn-meta">${htxt}</div>
      </div>`;
    }).join('');
    const dots=arr.map((_,i)=>`<button class="hn-dot${i===0?' on':''}" data-hn="${i}" aria-label="第 ${i+1} 本"></button>`).join('');
    el.innerHTML=`<div class="hn-hd"><span>正在读 · ${arr.length} 本</span><em id="hnIdx">1 / ${arr.length}</em></div><div class="hn-view">${rows}</div><div class="hn-dots">${dots}</div>`;
    const items=[...el.querySelectorAll('.hn-item')], ds=[...el.querySelectorAll('.hn-dot')], idx=el.querySelector('#hnIdx');
    let cur=0, paused=false;
    const show=i=>{ cur=(i+arr.length)%arr.length;
      items.forEach((x,k)=>x.classList.toggle('on',k===cur));
      ds.forEach((x,k)=>x.classList.toggle('on',k===cur));
      if(idx) idx.textContent=(cur+1)+' / '+arr.length;
    };
    ds.forEach((d,k)=>d.addEventListener('click',e=>{ e.stopPropagation(); show(k); }));
    el.addEventListener('mouseenter',()=>{ paused=true; });
    el.addEventListener('mouseleave',()=>{ paused=false; });
    el.addEventListener('touchstart',()=>{ paused=true; },{passive:true});
    el.addEventListener('touchend',()=>{ paused=false; });
    el.addEventListener('touchcancel',()=>{ paused=false; });
    /* 左右滑动 / 鼠标拖拽切换，纵向滑动仍交给页面滚动 */
    const view=el.querySelector('.hn-view');
    if(view){
      let sx=0,sy=0,drag=false;
      const begin=(x,y)=>{ sx=x; sy=y; drag=true; paused=true; };
      const finish=(x,y)=>{
        if(!drag) return; drag=false; paused=false;
        const dx=x-sx, dy=y-sy;
        if(Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.2) show(cur+(dx<0?1:-1));
      };
      view.addEventListener('touchstart',e=>begin(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
      view.addEventListener('touchend',e=>finish(e.changedTouches[0].clientX,e.changedTouches[0].clientY),{passive:true});
      view.addEventListener('touchcancel',()=>{ drag=false; paused=false; });
      view.addEventListener('mousedown',e=>begin(e.clientX,e.clientY));
      view.addEventListener('mouseup',e=>finish(e.clientX,e.clientY));
      view.addEventListener('mouseleave',()=>{ if(drag){ drag=false; paused=false; } });
    }
    _hnTimer=setInterval(()=>{ if(!paused && !document.hidden) show(cur+1); },4200);
  })();
  /* 12-14 双屏滑杆：初始全部屏 + 点外部关年份菜单 */
  ysApply((curYear==='all'||curYear==null)?0:1,false);
  /* 12-16 翻页改为按钮/圆点切换：不再绑定图上拖动。
     拖动预渲染要在手指按住时同步切年份+重绘，主线程会被堵住，松手必然「卡一下再跳」；
     按钮点击（全部/年份标签、圆点）走 ysGo/ysFlip，旧页快照与新页同帧相向平移，没有中途阻塞。 */
  document.addEventListener('click',e=>{
    if(!e.target.closest('.ysbar')) ysCloseMenus();
  });
  initDark();
  applyHand(handOn());
  /* 回顶按钮：滚过一屏才出现 */
  const tt=document.getElementById('toTop');
  if(tt){ const onScroll=()=>tt.classList.toggle('show',window.scrollY>120); window.addEventListener('scroll',onScroll,{passive:true}); onScroll(); }
  /* 默认 WiFi 有图；若系统开启省流量(navigator.connection.saveData)则自动降级无图。
     不再首屏弹窗拦截，切换入口在右上角菜单「图片」 */
  liteMode=false;
  try{ const c=navigator.connection||navigator.mozConnection||navigator.webkitConnection; if(c&&c.saveData) liteMode=true; }catch(e){}
  applyImgMode(); initCat();
  readUrl();  /* 从 URL 还原筛选状态（?gu=&season=&status=&q=） */
  try{ const bv=localStorage.getItem('bookView_v1'); if(bv==='list'||bv==='card') bookView=bv; }catch(e){}
  document.querySelectorAll('#viewToggle .vt').forEach(x=>x.classList.toggle('on',x.dataset.v===bookView));
  /* 键盘可遍历：role=button 的元素响应 Enter/空格 */
  document.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target?.matches?.('[role="button"][tabindex="0"]')){ e.preventDefault(); e.target.click(); }
  });
  /* 选书默认季节=当前季：仅当 URL 未显式指定 season 时才设（保留分享链接的筛选还原） */
  try{ if(!new URLSearchParams(location.search).get('season')) st.s=seasonOfMonth(); }catch(e){}
  renderChips(); renderGuide(); renderThemeMenu(); updateBadge(); apply();
  /* 先渲染一次洞察内容（当前隐藏）：既填好阅读页「读了些什么」下方的评分光谱/阅读速度槽位，
     也把性格坐标点选绑定好；切到洞察时 switchYrPane 会再渲染一次，幂等无副作用。 */
  /* 12-17 性能：分析页预热（足迹+洞察+同心圆）改到浏览器空闲时做，不再阻塞首屏。
     同心圆的 renderRingCloud 里有二分测字宽(_ringFitSz，几千次 measureText≈160ms)，
     同步塞在启动时会让每次「打开」首页都卡一下（真机放大 4~6 倍=1s+）。
     空闲调度期间若用户先点了「分析」页，renderMapPage 会自行同步渲染并清掉 _mapDirty，
     这里的回调检测到已渲染(_mapDirty=false)就跳过，不重复、不漏内容。 */
  _bootReady=true;
  /* 12-21 性能：手绘字体共 3.1MB（HandKuaiLe 2.3MB + 975Maru 0.8MB），常规用户根本用不到。
     原先首屏就 document.fonts.load 预热，等于所有访客都为手绘主题多下 3.1MB，首屏被拖慢。
     改成「用户表现出要切手绘的意图时才预热」：hover/触摸/聚焦画风开关时提前下载，
     等真正点击时字体已在缓存，一样不闪；从不下手的常规用户零成本。 */
  if(!handOn() && document.fonts && document.fonts.load){
    let _fontWarm=false;
    const warmHandFonts=()=>{
      if(_fontWarm) return; _fontWarm=true;
      try{ document.fonts.load('400 16px "HandKuaiLe"'); document.fonts.load('400 16px "975Maru"'); }catch(e){}
    };
    const ht=document.getElementById('handToggle');
    if(ht){
      ['mouseenter','touchstart','focus'].forEach(ev=>ht.addEventListener(ev,warmHandFonts,{once:true,passive:true}));
      window.__warmHandFonts=warmHandFonts;  /* applyHand 里点击时也可兜底调用 */
    }
  }
  /* 12-22 性能：原先这里用 requestIdleCallback 无条件把整个分析页（1.9 万 SVG 节点）
     预渲染出来，实测每次打开都稳定产生 ~500ms 长任务，即使用户停留在首页/日历页也白画。
     改成「用户表现出要看分析页的意图时才预热」：hover/touch/focus 足迹 tab 时提前渲染，
     真点击时 switchTab('map') 里 renderMapPage() 会同步兜底（缓存命中就不重复）。从不去分析页的用户零成本。 */
  let _mapWarm=false;
  const warmMap=()=>{
    if(_mapWarm) return; _mapWarm=true;
    if(!_mapDirty && _mapTheme===mapThemeKey()) return;
    try{ renderFootprint(); renderInsights(); renderRingCloud(curYear);
      _mapTheme=mapThemeKey(); _mapDirty=false; insRendered=true;
    }catch(e){ console.warn('warm insights fill failed',e); }
  };
  window.__warmMap=warmMap;  /* switchTab('map') 里点击兜底也可调用 */
  const mapTab=[...document.querySelectorAll('.tab')].find(t=>t.dataset.tab==='map');
  if(mapTab) ['mouseenter','touchstart','focus'].forEach(ev=>mapTab.addEventListener(ev,warmMap,{once:true,passive:true}));
  renderEarsCard();     /* 听书卡渲染到「阅读」板块（分析中 renderInsights 已调过一次，这里兜底） */
  let raw=(location.hash||'').replace('#','');
  /* 12-17 s：微信里不读改写 URL，改从 sessionStorage 恢复上次页签/年份，避免触发底部导航栏 */
  if(IS_WX){
    const sy=SS.get('__year');
    if(sy && sy!=='all' && /^\d{4}$/.test(sy)) raw='year-'+sy;
    else { const st=SS.get('__tab'); if(st) raw=st; }
  }
  const h=canonHash(raw);
  const yearHash=h.match(/^year-(\d{4})$/);
  if(yearHash){
    const y=Number(yearHash[1]);
    switchTab('map');
    setTimeout(()=>{ selectYear(y); const a=document.getElementById('yearBlock'); if(a) a.scrollIntoView({block:'start'}); },80);
  }else if(h && document.getElementById('sec-'+h)){
    switchTab(h,true);
    if(raw==='insight') switchYrPane('insight');  /* 旧 #insight 收藏落回洞察栏 */
    if(!IS_WX) try{ history.replaceState({tab:h},'',withSC('#'+h)); }catch(e){}
  }
  else {
    /* 12-11：默认进首页时 brand「今天读什么」要和点导航一样高亮。
       原来只有 switchTab() 才 toggle brand.on，而默认首页走 runStagger 分支从不调用它。 */
    const _brand=document.getElementById('brandHome'); if(_brand) _brand.classList.add('on');
    runStagger('home');  /* 默认首页也要有入场动效 */
  }
  const ld=document.getElementById('loading'); ld.classList.add('hide'); setTimeout(()=>ld.style.display='none',420);
}).catch(e=>{
  document.getElementById('loading').innerHTML='<span style="color:var(--accent-d)">书单加载失败，请刷新重试</span>';
  console.error(e);
});

/* ===== 12-09 字号固化：分区调档确认的结果 =====
   正文：只把「实际字号 < 13px」的手绘正文补到 13px——已经放大到 15/16px 的正文不动，
        避免通用标签(span/p/b…)的 !important 把之前放大的正文压回去。
   图表：SVG 文字按各自实际字号 ×1.2（用倍率而非固定 px，保留大小层级、不撑破坐标）。
   两者都只在 hand 主题生效，切回常规用 data 标记清理，绝不污染常规配色。 */
const HAND_FS_BODY=13, HAND_FS_CHART=1.2;
function handFontScale(root){
  if(!document.body.classList.contains('hand')) return;
  /* 12-14 性能：切屏/动态重绘只补套这一棱子树；不传才全页。
     全页 2.3 万节点 × getComputedStyle ≈ 55ms，是手绘切屏卡顿主因。 */
  const _local=!!(root&&root.nodeType===1);
  const _nodes=_local?[root,...root.querySelectorAll('*')]:document.querySelectorAll('body *');
  /* ① 正文：非 SVG、含直接文字、computed < 13px → 13px */
  _nodes.forEach(el=>{
    if(el.dataset.hfsB==='1') return;
    if(el.closest && el.closest('svg')) return;
    /* 书封面进度遮罩「读到/听到 X%」不随正文提档，单独按较小字号渲染。
       12-12：日历甘特书条 .rc-span 只有 18px 高且 overflow:hidden，13px 小奶泡字的上伸笔画会被切平，
       这里排除书条文字，交给 theme.css 的专用字号/行高处理。 */
    if(el.closest && el.closest('.cv-mask,.path-now-mask,.nr-mask,.pc-stamp,.rc-span,.hn-meta')) return;
    /* 12-22：07三问 / 08分析已用 --t2..--t6 token 与全站字号对齐，手绘不再强拉到 13px，否则层级被抹平 */
    if(el.closest && el.closest('#qMerge,#insightExtrasBento,.yr-deep-q,.yr-deep-x')) return;
    /* 12-16 年份/胶囊下拉弹层由 innerHTML 动态重建，放大任务排在弹出之后 →
       字号在 CSS 原值(10/12)与放大值(13)之间反复横跳。弹层交给 theme.css 固定字号，不参与放大。 */
    if(el.closest && el.closest('.ymenu,.ysb-menu')) return;
    if(/^(SCRIPT|STYLE|NOSCRIPT|HEAD|TITLE|META|LINK|OPTION)$/.test(el.tagName||'')) return;
    let direct=false;
    for(const n of el.childNodes){ if(n.nodeType===3 && n.textContent.trim()){direct=true;break;} }
    if(!direct) return;
    const cur=parseFloat(getComputedStyle(el).fontSize);
    if(cur && cur < HAND_FS_BODY-0.01){
      el.dataset.hfsB='1'; el.dataset.hfsBv=cur+'px';
      el.style.setProperty('font-size',HAND_FS_BODY+'px','important');
    }
  });
  /* ② 图表：SVG text/tspan，按各自实际字号 ×1.2。
     同心圆(#ringCloud)按固定坐标+原字号精确排布，字号一放大词就互相压住 → 排除并恢复原字号 */
  if(!_local) document.querySelectorAll('#ringCloud [data-hfs-c="1"]').forEach(el=>{
    el.style.fontSize=el.dataset.hfsCv||''; delete el.dataset.hfsC; delete el.dataset.hfsCv;
  });
  const _texts=_local?root.querySelectorAll('svg text, svg tspan'):document.querySelectorAll('svg text, svg tspan');
  _texts.forEach(el=>{
    if(el.dataset.hfsC==='1') return;
    if(el.closest && el.closest('#ringCloud')) return;
    const cur=parseFloat(getComputedStyle(el).fontSize);
    if(!cur) return;
    const target=+(cur*HAND_FS_CHART).toFixed(1);
    el.dataset.hfsC='1'; el.dataset.hfsCv=cur+'px';
    el.style.setProperty('font-size',target+'px','important');
  });
}
function clearHandFontScale(){
  document.querySelectorAll('[data-hfs-b="1"]').forEach(el=>{
    el.style.fontSize=el.dataset.hfsBv||''; delete el.dataset.hfsB; delete el.dataset.hfsBv;
  });
  /* 12-16：SVG 图表文字（尤其「这一年的刻度」首卡的 text.it）不再恢复原字号。
     旧版 clear 会把 ×1.2 放大还原成原始值（18→15），而手绘卡重绘/切换时又会再放大一次
     （15→18），两者交替就让字「又大又小」反复横跳。放大做成不可逆后，字号恒定；
     切回常规主题时手绘 SVG 会被 clearHandCharts() 整体移除，不存在残留放大。 */
}
/* 12-14 性能：观察器只把新插入的子树交给局部补套，
   不再每次坟全页扫描。切主题/切页仍走 scheduleHandFontScale() 全量。 */
let _hfsRaf=0,_hfsMode='full',_hfsInc=[];
function _hfsFlush(){
  _hfsRaf=0;
  if(document.body.classList.contains('ys-flipping')){ ysDefer(_hfsFlush); return; }  /* 翻页动画期间别重排全页字体 */
  const mode=_hfsMode, inc=_hfsInc; _hfsInc=[];
  if(mode==='inc') inc.forEach(r=>{ if(r.isConnected) handFontScale(r); });
  else handFontScale();
}
function scheduleHandFontScale(){
  if(!document.body.classList.contains('hand')) return;
  _hfsMode='full'; _hfsInc=[];
  if(_hfsRaf) return;
  _hfsRaf=requestAnimationFrame(_hfsFlush);
}
function scheduleHandFontScaleInc(roots){
  if(!document.body.classList.contains('hand')||!roots.length) return;
  /* 12-16 同步放大：MutationObserver 回调是微任务，在浏览器绘制前执行。
     在此同步放大新插入的子树，重建节点首帧即是最终字号，杜绝
     「先以 CSS 原字号(11/12)绘制、下一帧再放大到13」的忽大忽小。
     只处理新增局部子树(开销可控)，handFontScale 对已放大节点幂等，重复调用安全。 */
  roots.forEach(r=>{ if(r.isConnected) handFontScale(r); });
}
try{
  const _hfsMO=new MutationObserver(ms=>{
    if(!document.body.classList.contains('hand')) return;
    const add=[];
    for(const m of ms){
      if(m.type!=='childList'||!m.addedNodes.length) continue;
      for(const n of m.addedNodes){ if(n.nodeType===1) add.push(n); }
    }
    if(!add.length) return;
    /* 12-17 性能：切画风/切页会一次性插入几百上千个 SVG 节点（整页重绘），这批节点大多是
       handkit 自己画的手绘图，字号本就是手绘档、不需要再逐个补套放大。逐节点 getComputedStyle
       实测占切换耗时 46%。大批量插入直接跳过局部补套；只有小批量（用户点开单个卡片）才补。
       （旧写法 add.some(o=>o.contains(r)) 还是 O(n²)，一并改成 Set 查父链 O(n·深度)。） */
    if(add.length>120) return;
    const addSet=new Set(add);
    const top=add.filter(r=>{
      let p=r.parentNode;
      while(p){ if(addSet.has(p)) return false; p=p.parentNode; }
      return true;
    });
    scheduleHandFontScaleInc(top);
  });
  _hfsMO.observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
}catch(e){}

/* 12-16 章节标题吸顶：滚到某章，该章 .rpt-chap 标题（含 ysbar 的全部/年份）钉在顶栏下方，
   下一章标题顶上来时替换。.app 有 overflow:hidden，原生 sticky 失效，用 fixed + 等高占位条。
   移动的是原元素（不是克隆），ysbar 的点击/年份菜单/状态同步天然可用。 */
let _chapStuck=null, _chapSpacer=null;
/* 12-16 修「吸顶标题抽搐」：runStagger 给 .rpt-chap 打的 .stg-item 带 will-change:transform，
   它会创建包含块，令 position:fixed 相对该祖先定位而非视口——标题跟着页面滚、切章跳回顶部。
   入场动画(280ms)结束后这些 will-change 已无用，吸顶时就地清掉 target 及祖先的包含块。 */
function clearStickyContainingBlock(el){
  if(el&&el._cbCleared) return;
  let p=el&&el.parentElement;
  while(p&&p!==document.body){
    const cw=p.style.willChange||getComputedStyle(p).willChange;
    if(cw&&/transform|filter|perspective/.test(cw)) p.style.willChange='auto';
    const tf=p.style.transform||getComputedStyle(p).transform;
    if(tf&&tf!=='none') p.style.transform='none';
    p=p.parentElement;
  }
  if(el) el._cbCleared=true;
}
function chapStickyReset(){
  if(_chapStuck){
    _chapStuck.classList.remove('chap-stuck');
    _chapStuck.style.cssText=_chapStuck._csCss||'';
    if(_chapSpacer&&_chapSpacer.parentNode){
      _chapSpacer.parentNode.insertBefore(_chapStuck,_chapSpacer);
      _chapSpacer.parentNode.removeChild(_chapSpacer);
    }
  }
  _chapStuck=null; _chapSpacer=null;
}
function chapStickyUpdate(){
  /* 锚定补间/翻页补间期间不反复拔插 fixed 标题，落点再同步一次 */
  if(_ysAnchorActive||document.body.classList.contains('ys-flipping')) return;
  const sec=document.getElementById('sec-map');
  if(!sec||!sec.classList.contains('on')||document.body.classList.contains('acc-open')){ chapStickyReset(); return; }
  const y=window.scrollY||0;
  if(y<120){ chapStickyReset(); return; }
  /* 吸顶线与 .chap-stuck 的 top 保持一致（导航收起时 8px，展开时 70px） */
  const LINE=document.body.classList.contains('hide-top')?8:70;
  /* 若已吸顶：用占位条判断该章是否还在吸顶区。占位条顶边一旦落回吸顶线下方，说明用户滚回该章上方，先还原。 */
  if(_chapStuck&&(!_chapSpacer||_chapSpacer.getBoundingClientRect().top>LINE)) chapStickyReset();
  /* 按文档顺序取「最后一个顶边已越过吸顶线」的可见章标题作为吸顶目标。
     fixed 中的章已脱离流，用它的占位条代表其原始位置参与判断。 */
  /* fixed 元素的 offsetParent 为 null，不能因此把当前吸顶章排除（否则反复 reset/切章抖动） */
  const chaps=[...sec.querySelectorAll('.rpt-chap')].filter(e=>e===_chapStuck||e.offsetParent!==null);
  let target=null;
  for(const e of chaps){
    const probe=(e===_chapStuck&&_chapSpacer)?_chapSpacer:e;
    if(probe.getBoundingClientRect().top<=LINE) target=e;
    else break;
  }
  if(_chapStuck&&_chapStuck===target){
    /* 下一章标题顶上来时，用纯合成层 transform 把当前吸顶条平滑顶出，避免两章标题重叠或硬切 */
    const idx=chaps.indexOf(_chapStuck), next=idx>=0?chaps[idx+1]:null;
    const nt=next?next.getBoundingClientRect().top:1e9;
    const st=parseFloat(getComputedStyle(_chapStuck).top)||LINE;
    const sh=_chapStuck.getBoundingClientRect().height||44;
    const dy=nt-(st+sh);
    _chapStuck.style.transform=(dy<0)?'translate3d(0,'+Math.round(dy)+'px,0)':'';
    return;
  }
  if(!target){ chapStickyReset(); return; }
  chapStickyReset();
  /* 占位条高度须含元素原有上下 margin，否则 fixed 脱离流后文档高度突变 ~24px，画面会滚一下 */
  const tcs=getComputedStyle(target);
  const h=Math.round(target.getBoundingClientRect().height+(parseFloat(tcs.marginTop)||0)+(parseFloat(tcs.marginBottom)||0))||44;
  const sp=document.createElement('div'); sp.className='chap-stick-spacer'; sp.style.height=h+'px';
  target._csCss=target.style.cssText;
  /* 先清包含块，再把元素设为 fixed，否则 will-change:transform 祖先会令 fixed 错位跟着滚 */
  clearStickyContainingBlock(target);
  target.parentNode.insertBefore(sp,target);
  target.classList.add('chap-stuck');
  _chapStuck=target; _chapSpacer=sp;
}
/* 顶部导航：下滑收起，上滑浮现 */
(function(){
  /* 12-16 滚动锁用独立、不节流的监听：切屏锚定跳发生在同步布局阶段，
     挂在下面 rAF 节流的 onScroll 里会慢一帧，肉眼看到一闪。这里的回调幂等且开销极小。 */
  window.addEventListener('scroll',()=>{ if(typeof ysOnScrollLock==='function') ysOnScrollLock(); },{passive:true});
  /* 12-21 滚动流畅度：滚动期间暂停装饰性无限动画（波浪/涟漪/词云浮动/猫呼吸/季节飘落），
     它们不停会让浏览器每帧重绘整页；停滚 200ms 后恢复，肉眼无感。 */
  let _scrollIdleTimer=0;
  function markScrolling(){
    document.body.classList.add('scrolling');
    clearTimeout(_scrollIdleTimer);
    _scrollIdleTimer=setTimeout(()=>document.body.classList.remove('scrolling'),200);
  }
  window.addEventListener('scroll',markScrolling,{passive:true});
  /* 12-21 性能：onScroll 里的章节高亮/吸顶要反复 getBoundingClientRect + querySelectorAll，
     每帧跑会触发强制同步布局、下滑掉帧。用帧计数器分摊到隔帧执行，肉眼无感。 */
  let _scrollFrame=0;
  let lastY=window.scrollY||0, ticking=false;
  function onScroll(){
    const y=window.scrollY||0;
    const frame=++_scrollFrame;
    /* 锚定补间由自身逐帧驱动，期间跳过章节高亮/吸顶/进度线等重排，落点再补一次 */
    if(_ysAnchorActive){ lastY=y; ticking=false; return; }
    if(y<80||document.body.classList.contains('acc-open')){ document.body.classList.remove('hide-top'); }
    else if(y>lastY+6){ document.body.classList.add('hide-top'); }
    else if(y<lastY-6){ document.body.classList.remove('hide-top'); }
    /* 12-16 用户要求：先去掉分析页章节目录条的下滑吸顶悬浮栏。
       目录条保留在正文顶部、随页面滚走，不再浮在顶上；当前章高亮/进度线保留。
       想恢复吸顶：把 MAPNAV_STICKY 改回 true 即可。 */
    const MAPNAV_STICKY=false;
    /* 12-14 分析页章节导航：下滑吸顶 + 高亮当前章 + 进度线（合并后不再看 yrPane） */
    const msec=document.getElementById('sec-map'), mnav=document.getElementById('mapChapNav');
    if(msec&&mnav){
      if(msec.classList.contains('on')){
        const fixed=mnav.classList.contains('seg-fixed');
        if(MAPNAV_STICKY){
          const base=fixed?(mnav._base!=null?mnav._base:0):(mnav.getBoundingClientRect().top+y);
          if(!fixed) mnav._base=base;
          if(y>base-8){
            if(!fixed){ mnav.classList.add('seg-fixed'); if(!mnav._spacer){ mnav._spacer=document.createElement('div'); mnav._spacer.className='mcn-spacer'; } mnav.parentNode.insertBefore(mnav._spacer,mnav.nextSibling); }
          }else if(fixed){
            mnav.classList.remove('seg-fixed'); if(mnav._spacer&&mnav._spacer.parentNode) mnav._spacer.parentNode.removeChild(mnav._spacer);
          }
        }else if(fixed){
          /* 关掉吸顶后清掉可能残留的悬浮态与占位条，避免偶发从旧状态带过来 */
          mnav.classList.remove('seg-fixed'); if(mnav._spacer&&mnav._spacer.parentNode) mnav._spacer.parentNode.removeChild(mnav._spacer);
        }
        /* 当前章高亮：找到最后一个 top 已越过吸顶线的章节（隔帧执行，省强制布局） */
        if(_mnavChaps.length && frame%2===0){
          const line=(fixed?88:8)+((mnav.getBoundingClientRect().height)||40);
          let cur=0;
          for(let i=0;i<_mnavChaps.length;i++){ if(_mnavChaps[i].el.getBoundingClientRect().top<=line) cur=i; }
          /* 滚到页面底：锁定最后一章，避免末章太短没越过吸顶线而高亮停在倒数第二章 */
          if(window.innerHeight+y>=document.documentElement.scrollHeight-4) cur=_mnavChaps.length-1;
          document.querySelectorAll('#mcnIn .mcn-chip').forEach((b,i)=>b.classList.toggle('on',i===cur));
          /* 进度：分析页从 sec 顶到 sec 底 */
          const sr=msec.getBoundingClientRect();
          const total=sr.height-window.innerHeight;
          const done=Math.min(1,Math.max(0,(-sr.top)/(total>0?total:1)));
          const fill=document.getElementById('mapProgressFill'); if(fill) fill.style.width=(done*100).toFixed(1)+'%';
        }
      }else if(mnav.classList.contains('seg-fixed')){
        mnav.classList.remove('seg-fixed'); if(mnav._spacer&&mnav._spacer.parentNode) mnav._spacer.parentNode.removeChild(mnav._spacer);
      }
    }
    /* 12-16 章节标题吸顶（含章内全部/年份切换条）——隔 3 帧执行，避免每帧强制重排 */
    if(frame%3===0) chapStickyUpdate();
    lastY=y; ticking=false;
  }
  window.addEventListener('scroll',()=>{ if(!ticking){ requestAnimationFrame(onScroll); ticking=true; } },{passive:true});
  /* 滚动停止后补一次最终高亮/吸顶，避免隔帧节流把最后一次状态漏掉 */
  let _scrollEndTimer=0;
  window.addEventListener('scroll',()=>{ clearTimeout(_scrollEndTimer); _scrollEndTimer=setTimeout(()=>{ _scrollFrame++; onScroll(); },220); },{passive:true});
})();

/* 12-23：微信里全局禁止双击/双指缩放页面，双指缩放只在地图区域生效（缩放地图本身）。
   - html,body{touch-action:manipulation} + viewport user-scalable=no 禁双击与多数安卓缩放；
   - gesturestart/change 与双指 touchmove 一律 preventDefault，挡住 iOS WKWebView 原生页面缩放；
   - 地图容器内的双指手势改为对 svg 做 transform scale/pan，放大后单指可平移，双击或切视角复位。 */
(function(){
  const ZONE='.mc-map, .mc-map-cn, .mc-map-clean, .mc-map-cn-clean';
  const dist=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  const mid=(a,b)=>({x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2});
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const zoneOf=t=>t&&t.closest?t.closest(ZONE):null;
  const svgOf=z=>z?z.querySelector('svg.mc-svg'):null;
  const apply=(s,sc,tx,ty)=>{
    s.style.transformOrigin='50% 50%';
    s.style.transform='translate('+tx.toFixed(1)+'px,'+ty.toFixed(1)+'px) scale('+sc.toFixed(3)+')';
  };
  const reset=()=>{
    document.querySelectorAll(ZONE+' svg.mc-svg').forEach(s=>{ s._mz=null; s.style.transform=''; s.style.transformOrigin=''; });
    pinch=null; drag=null;
  };
  window.__mapZoomReset=reset;
  ['gesturestart','gesturechange','gestureend'].forEach(ev=>{
    document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
  });
  let pinch=null, drag=null;
  document.addEventListener('touchstart',e=>{
    if(e.touches.length===2){
      const z=zoneOf(e.target), svg=svgOf(z);
      if(svg){
        const m=mid(e.touches[0],e.touches[1]);
        const cur=svg._mz||{sc:1,tx:0,ty:0};
        pinch={svg,zone:z,d0:dist(e.touches[0],e.touches[1])||1,sc0:cur.sc,tx0:cur.tx,ty0:cur.ty,m0:m};
        drag=null;
        e.preventDefault();
      }
    }else if(e.touches.length===1){
      const z=zoneOf(e.target), svg=svgOf(z);
      if(svg&&svg._mz&&svg._mz.sc>1.01){
        drag={svg,zone:z,x:e.touches[0].clientX,y:e.touches[0].clientY,tx:svg._mz.tx,ty:svg._mz.ty};
        e.preventDefault();
      }
    }
  },{passive:false});
  document.addEventListener('touchmove',e=>{
    if(e.touches.length>1){
      /* 页面级双指缩放一律拦掉；只有在地图容器里才做地图自身缩放 */
      e.preventDefault();
      if(pinch&&pinch.svg&&pinch.svg.isConnected){
        const sc=clamp(pinch.sc0*dist(e.touches[0],e.touches[1])/pinch.d0,1,2.8);
        const m=mid(e.touches[0],e.touches[1]), r=pinch.zone.getBoundingClientRect();
        const cx=r.left+r.width/2, cy=r.top+r.height/2;
        /* 以初始两指中点下的地图点为锚，保证捏合时内容跟着手指 */
        const tx=m.x-cx-(pinch.m0.x-cx-pinch.tx0)*(sc/pinch.sc0);
        const ty=m.y-cy-(pinch.m0.y-cy-pinch.ty0)*(sc/pinch.sc0);
        const mx=r.width*(sc-1)/2, my=r.height*(sc-1)/2;
        const nx=clamp(tx,-mx,mx), ny=clamp(ty,-my,my);
        pinch.svg._mz={sc,tx:nx,ty:ny};
        apply(pinch.svg,sc,nx,ny);
      }
      return;
    }
    if(drag&&e.touches.length===1){
      e.preventDefault();
      const s=drag.svg, r=drag.zone.getBoundingClientRect(), sc=s._mz.sc;
      const mx=r.width*(sc-1)/2, my=r.height*(sc-1)/2;
      const nx=clamp(drag.tx+(e.touches[0].clientX-drag.x),-mx,mx);
      const ny=clamp(drag.ty+(e.touches[0].clientY-drag.y),-my,my);
      s._mz.tx=nx; s._mz.ty=ny;
      apply(s,sc,nx,ny);
    }
  },{passive:false});
  document.addEventListener('touchend',e=>{
    if(e.touches.length===0){
      if(pinch&&pinch.svg&&pinch.svg._mz&&pinch.svg._mz.sc<=1.02){
        pinch.svg._mz=null; apply(pinch.svg,1,0,0);
      }
      pinch=null; drag=null;
    }else if(e.touches.length===1){ drag=null; }
  });
  /* 切「世界 / 国内」或双击地图复位 */
  document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('.map-seg-btn')) reset(); },true);
  let _lastTap=0;
  document.addEventListener('touchend',e=>{
    if(!zoneOf(e.target)||e.touches.length) return;
    const now=Date.now();
    if(now-_lastTap<320){ reset(); _lastTap=0; } else _lastTap=now;
  });
})();
