// 📝 위임장 온라인으로 받기 (관리) — 🏛 총회 자료 화면의 「📝 위임장 받기」
//   설정  /main/PubCfg/Proxy = {vid, org, title, date, place, dlg, agenda, open, items:[{art,cur,nw}]}  (누구나 읽기 — 회원 제출 화면이 읽음)
//   제출  /main/Mod_Proxy/{key} = {_id, vid, nm, tel, dlg, v:{a0:"찬"|"반"}, sig, at, n}  (회원은 새로 쓰기만, 읽기·지우기는 로그인한 관리자)
//   회원용 화면 = proxy.html
var PX_CFG=null, PX_ROWS=[];
function _pxAll(c){ return !c||c.mode!=="item"; }   // 기본 = 일체 위임 (찬반 없이 서명만) · "item" = 안건별 찬반
var PX_DEF_ITEMS=[
  {art:"제1호 의안 : 회장 선출 및 감사·집행부 구성의 건", cur:"", nw:"회장 후보 **강기삼** 선출\n감사·집행부는 총회에서 정함"},
  {art:"제2호 의안 : 2026년도 사업실적 및 결산보고", cur:"", nw:"2026년도 사업실적 및 결산(정산) 보고를 승인합니다."},
  {art:"제3호 의안 ① 제12조 (임원)", cur:"**3. 부회장, 9. 전통문화부장, 10. 환경협력부장, 11. 체육청소년부장**", nw:"**삭제** (남은 호는 번호를 다시 매김)"},
  {art:"제3호 의안 ② 제14조 (임원임기)", cur:"단, 정회원의 3분의2 참석과 과반수 이상 찬성이 있을 시 **1회에 한하여 1년 연임**할 수 있다.", nw:"단, 정회원의 3분의2 참석과 과반수 이상 찬성이 있을 시 **1년씩 연임**할 수 있다."},
  {art:"제3호 의안 ③ 제16조 제3호 (월례회의)", cur:"월례회의 : **매월 둘째주 수요일**로 한다.", nw:"월례회의 : **매월 1회**로 한다."}
];
function _pxEsc(s){ return (typeof esc==="function")?esc(s):String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function _pxMark(s,cls){ return _pxEsc(s).replace(/\*\*(.+?)\*\*/g,'<span class="'+cls+'">$1</span>').replace(/\n/g,"<br>"); }
function _pxCmTxt(r){ var c=r.cm||{}; return Object.keys(c).sort().map(function(k){ return (Number(k.slice(1))+1)+'번: '+_pxEsc(c[k]); }).join('<br>'); }
function _pxVw(x){ return x==="찬"?"찬성":x==="반"?"반대":x==="맡"?"맡김":"-"; }
function _pxCount(its){ var c=its.map(function(){ return {y:0,n:0,d:0}; }); PX_ROWS.forEach(function(r){ its.forEach(function(_,i){ var x=(r.v||{})["a"+i]; if(x==="찬") c[i].y++; else if(x==="반") c[i].n++; else if(x==="맡") c[i].d++; }); }); return c; }
function _pxFillDef(){ if(document.querySelectorAll("#pxItems .pxIt").length&&!confirm("안건 줄을 기본 안건(제1호~제3호, 5줄)으로 바꿀까요?")) return; document.getElementById("pxItems").innerHTML=PX_DEF_ITEMS.map(_pxItemRow).join(""); var ag=document.getElementById("pxAgenda"); if(ag) ag.value="부의 안건 (제1호 ~ 제3호)"; }
function _pxUrl(){ return location.href.split("?")[0].split("#")[0].replace(/[^\/]*$/,"")+"proxy.html"; }
function _pxItems(c){ var it=(c&&c.items)||[]; if(!Array.isArray(it)) it=Object.keys(it).sort(function(a,b){return a-b;}).map(function(k){return it[k];}); return it; }
function _pxLoad(){
  return Promise.all([fbDb.ref('/main/PubCfg/Proxy').once('value'), fbDb.ref('/main/Mod_Proxy').once('value')]).then(function(r){
    PX_CFG=r[0].val(); var v=r[1].val()||{};
    PX_ROWS=Object.keys(v).map(function(k){ return Object.assign({_k:k},v[k]); }).filter(function(x){ return PX_CFG&&x.vid===PX_CFG.vid; }).sort(function(a,b){ return (a.at||0)-(b.at||0); });
  });
}
function bkProxyOpen(){
  if(typeof showLoading==="function") showLoading("위임장 불러오는 중…");
  _pxLoad().then(function(){ if(typeof hideLoading==="function") hideLoading(); _pxDraw(); })
    .catch(function(e){ if(typeof hideLoading==="function") hideLoading(); toast("불러오기 실패: "+(e.message||e),true); });
}
function _pxDraw(){
  var C=PX_CFG||{}, its=_pxItems(C); if(!its.length) its=PX_DEF_ITEMS;
  var Y=(typeof BK_PY!=="undefined"?BK_PY+1:new Date().getFullYear());
  var I='width:100%;padding:7px;border:1px solid #94a3b8;border-radius:6px;box-sizing:border-box;font-size:14px';
  var h='<h3>📝 위임장 온라인으로 받기 <button class="close-x" onclick="closePopup()">&times;</button></h3>';
  // ① 받는 중 상태·링크
  if(C.vid){
    h+='<div style="background:'+(C.open?'#ecfdf5;border:1px solid #6ee7b7':'#f1f5f9;border:1px solid #cbd5e1')+';border-radius:10px;padding:10px 12px;margin-bottom:10px">'
      +'<div style="font-weight:900;font-size:15px">'+(C.open?'🟢 받는 중':'⏸ 마감됨')+' — '+_pxEsc(C.title||"")+'</div>'
      +'<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><input readonly value="'+_pxEsc(_pxUrl())+'" style="flex:1;min-width:200px;'+I+'" onclick="this.select()">'
      +'<button class="btn" style="background:#1d4ed8;color:#fff;font-weight:800" onclick="_pxCopy()">🔗 링크 복사 (카톡에 붙여넣기)</button>'
      +'<button class="btn" style="background:'+(C.open?'#b45309':'#15803d')+';color:#fff;font-weight:800" onclick="_pxOpenSet('+(C.open?0:1)+')">'+(C.open?'⏸ 마감하기':'▶ 다시 받기')+'</button></div></div>';
  }
  // ② 받은 위임장
  if(C.vid){
    var cnt=_pxCount(its), AM=_pxAll(C), its0=its; if(AM) its=[];
    h+='<div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;margin-bottom:10px"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><b style="font-size:16px;flex:1">📥 받은 위임장 '+PX_ROWS.length+'장</b>'
      +'<button class="btn" style="background:#334155;color:#fff;font-weight:800" onclick="bkProxyOpen()">🔄 새로고침</button>'
      +(PX_ROWS.length?'<button class="btn" style="background:#b45309;color:#fff;font-weight:800" onclick="_pxPrint()">🖨 위임장 전부 뽑기 (집계표 포함)</button>':'')+'</div>';
    if(AM) h+='<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:13.5px;margin-bottom:8px">🤝 <b>일체 위임</b> 방식 — 찬반 없이 수임인에게 모두 맡김 · 위임장 <b style="font-size:16px">'+PX_ROWS.length+'</b>장 = 수임인이 대신 의결할 표 '+PX_ROWS.length+'표</div>';
    else h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin-bottom:8px">'+its.map(function(it,i){ return '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:6px 8px;font-size:13px"><b>'+(i+1)+'. '+_pxEsc(it.art)+'</b><div>찬성 <b style="color:#1d4ed8;font-size:16px">'+cnt[i].y+'</b> · 반대 <b style="color:#dc2626;font-size:16px">'+cnt[i].n+'</b>'+(cnt[i].d?' · 맡김 <b style="color:#7c3aed;font-size:16px">'+cnt[i].d+'</b>':'')+'</div></div>'; }).join('')+'</div>';
    if(PX_ROWS.length){
      h+='<div style="overflow:auto;max-height:340px"><table style="border-collapse:collapse;width:100%;font-size:13px"><tr style="background:#f1f5f9"><th style="padding:5px;border:1px solid #cbd5e1">#</th><th style="padding:5px;border:1px solid #cbd5e1">위임인</th><th style="padding:5px;border:1px solid #cbd5e1">연락처</th><th style="padding:5px;border:1px solid #cbd5e1">수임인</th>'
        +its.map(function(_,i){ return '<th style="padding:5px;border:1px solid #cbd5e1">'+(i+1)+'번</th>'; }).join('')+(AM?'':'<th style="padding:5px;border:1px solid #cbd5e1">반대 이유·수정 의견</th>')+'<th style="padding:5px;border:1px solid #cbd5e1">서명</th><th style="padding:5px;border:1px solid #cbd5e1">낸 시각</th><th style="padding:5px;border:1px solid #cbd5e1"></th></tr>';
      var seen={};
      PX_ROWS.forEach(function(r,n){
        var dup=seen[r.nm]; seen[r.nm]=1;
        h+='<tr'+(dup?' style="background:#fef3c7" title="같은 이름으로 또 냈어요"':'')+'><td style="padding:4px;border:1px solid #e2e8f0;text-align:center">'+(n+1)+'</td><td style="padding:4px;border:1px solid #e2e8f0;font-weight:800">'+_pxEsc(r.nm)+(dup?' ⚠':'')+'</td><td style="padding:4px;border:1px solid #e2e8f0">'+_pxEsc(r.tel)+'</td><td style="padding:4px;border:1px solid #e2e8f0">'+_pxEsc(r.dlg)+'</td>'
          +its.map(function(_,i){ var x=(r.v||{})["a"+i]; return '<td style="padding:4px;border:1px solid #e2e8f0;text-align:center;font-weight:900;color:'+(x==="찬"?'#1d4ed8':x==="반"?'#dc2626':'#7c3aed')+'">'+_pxVw(x)+'</td>'; }).join('')
          +(AM?'':'<td style="padding:4px;border:1px solid #e2e8f0;font-size:12px;max-width:220px;white-space:pre-wrap">'+_pxCmTxt(r)+'</td>')
          +'<td style="padding:2px;border:1px solid #e2e8f0"><img src="'+_pxEsc(r.sig||"")+'" style="height:34px;display:block;margin:auto"></td><td style="padding:4px;border:1px solid #e2e8f0;font-size:11.5px;white-space:nowrap">'+(r.at?new Date(r.at).toLocaleString("ko-KR"):"")+'</td>'
          +'<td style="padding:4px;border:1px solid #e2e8f0"><button class="btn btn-s" style="background:#dc2626;color:#fff" onclick="_pxDel(\''+_pxEsc(r._k)+'\')">삭제</button></td></tr>';
      });
      h+='</table></div><div style="font-size:12px;color:#64748b;margin-top:4px">노란 줄 = 같은 이름으로 두 번 이상 낸 것 (잘못 낸 건 삭제)</div>';
    } else h+='<div style="color:#64748b;font-size:13.5px">아직 낸 사람이 없어요 — 위 링크를 단톡방에 올려 주세요</div>';
    h+='</div>'; its=its0;
  }
  // ③ 설정
  h+='<details'+(C.vid?'':' open')+' style="border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px"><summary style="cursor:pointer;font-weight:900;font-size:15px">⚙ 위임장 내용 '+(C.vid?'고치기':'정하기 (처음 한 번)')+'</summary>';
  h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">'
    +'<label style="font-size:13px;font-weight:800">총회 이름<input id="pxTitle" style="'+I+'" value="'+_pxEsc(C.title||(Y+"년 정기총회"))+'"></label>'
    +'<label style="font-size:13px;font-weight:800">단체 이름<input id="pxOrg" style="'+I+'" value="'+_pxEsc(C.org||(typeof SYS_NAME!=="undefined"?SYS_NAME:""))+'"></label>'
    +'<label style="font-size:13px;font-weight:800">총회 일시<input id="pxDate" style="'+I+'" value="'+_pxEsc(C.date||"")+'" placeholder="예: '+Y+'. 1. 10.(토) 18:00"></label>'
    +'<label style="font-size:13px;font-weight:800">장소<input id="pxPlace" style="'+I+'" value="'+_pxEsc(C.place||"")+'"></label>'
    +'<label style="font-size:13px;font-weight:800">수임인 기본값 (회원이 바꿀 수 있음)<input id="pxDlg" style="'+I+'" value="'+_pxEsc(C.dlg||"회장")+'"></label>'
    +'<label style="font-size:13px;font-weight:800">안건 이름<input id="pxAgenda" style="'+I+'" value="'+_pxEsc(C.agenda||"부의 안건 (제1호 ~ 제3호)")+'"></label>'
    +'<label style="font-size:13px;font-weight:800;grid-column:1/-1">위임 방식<select id="pxMode" style="'+I+'"><option value="all"'+(_pxAll(C)?' selected':'')+'>🤝 일체 위임 — 찬반 없이 수임인에게 모두 맡김 (반대는 총회에 직접 나와서)</option><option value="item"'+(_pxAll(C)?'':' selected')+'>☑ 안건별 찬성·반대·맡김 고르기</option></select></label></div>';
  h+='<div style="font-size:12.5px;color:#475569;margin:10px 0 4px">안건 세부 — 일체 위임 방식이면 회원 화면에 「참고 — 이번 총회 안건」으로 제목만 보여요 · 현행이 없는 안건(선출·결산 등)은 현행 칸을 비우고 내용만 적어요 · 회원은 찬성/반대/🤝맡김(수임인 판단) 중 고름 · 바뀌는 글자는 <b>**글자**</b> 처럼 별 두 개로 감싸면 현행은 밑줄, 개정안은 <b style="color:#b91c1c">빨간 글씨</b>로 나와요</div><div id="pxItems">';
  its.forEach(function(it){ h+=_pxItemRow(it); });
  h+='</div><button class="btn btn-s" style="background:#334155;color:#fff;margin-top:4px" onclick="document.getElementById(\'pxItems\').insertAdjacentHTML(\'beforeend\',_pxItemRow({}))">＋ 안건 줄 추가</button> <button class="btn btn-s" style="background:#0f766e;color:#fff;margin-top:4px" onclick="_pxFillDef()">↺ 기본 안건(제1호~제3호)으로 채우기</button>';
  h+='<div style="display:flex;gap:6px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap">'
    +(C.vid?'<button class="btn" style="background:#7c3aed;color:#fff;font-weight:800" onclick="_pxSave(1)" title="받은 위임장은 그대로 두고, 새 총회용으로 처음부터 받아요">🆕 새 총회로 새로 받기</button>':'')
    +'<button class="btn" style="background:#15803d;color:#fff;font-weight:900" onclick="_pxSave(0)">💾 '+(C.vid?'고친 내용 저장':'저장하고 받기 시작')+'</button></div>';
  h+='<div style="font-size:12px;color:#b45309;margin-top:6px">⚠ 이미 받기 시작한 뒤에 안건 순서를 바꾸면 받은 찬반이 다른 안건에 붙어요 — 글자 고치기만 하세요</div></details>';
  openPopup(h,860);
}
function _pxItemRow(it){
  var T='width:100%;padding:6px;border:1px solid #94a3b8;border-radius:6px;box-sizing:border-box;font-size:13px;font-family:inherit';
  return '<div class="pxIt" style="display:grid;grid-template-columns:150px 1fr 1fr 34px;gap:6px;margin-bottom:6px;align-items:start">'
    +'<input class="pxArt" style="'+T+'" placeholder="조항" value="'+_pxEsc(it.art||"")+'">'
    +'<textarea class="pxCur" rows="2" style="'+T+'" placeholder="현행 (없으면 비워 두기)">'+_pxEsc(it.cur||"")+'</textarea>'
    +'<textarea class="pxNw" rows="2" style="'+T+'" placeholder="개정안 / 내용">'+_pxEsc(it.nw||"")+'</textarea>'
    +'<button class="btn btn-s" style="background:#dc2626;color:#fff;padding:6px" onclick="this.parentNode.remove()" title="이 줄 빼기">✕</button></div>';
}
function _pxSave(fresh){
  var g=function(id){ return String((document.getElementById(id)||{}).value||"").trim(); };
  var items=[]; document.querySelectorAll("#pxItems .pxIt").forEach(function(r){ var o={art:r.querySelector(".pxArt").value.trim(), cur:r.querySelector(".pxCur").value.trim(), nw:r.querySelector(".pxNw").value.trim()}; if(o.art||o.cur||o.nw) items.push(o); });
  var md=g("pxMode")||"all";
  if(!items.length&&md==="item") return toast("안건을 하나 이상 넣어 주세요",true);
  if(fresh&&!confirm("새 총회용으로 처음부터 받아요.\n지금까지 받은 위임장 "+PX_ROWS.length+"장은 지워지지 않지만 이 화면 목록에서는 빠져요. 계속할까요?")) return;
  var C=PX_CFG||{};
  var o={vid:(fresh||!C.vid)?("P"+Date.now()):C.vid, org:g("pxOrg"), title:g("pxTitle"), date:g("pxDate"), place:g("pxPlace"), dlg:g("pxDlg"), agenda:g("pxAgenda"), items:items, mode:md, open:(fresh||!C.vid)?true:!!C.open, by:(typeof CID!=="undefined"?CID:""), at:Date.now()};
  fbDb.ref('/main/PubCfg/Proxy').set(o).then(function(){ toast("💾 저장했어요"+(!C.vid||fresh?" — 이제 링크를 단톡방에 올려 주세요":"")); bkProxyOpen(); })
    .catch(function(e){ toast("저장 실패: "+(e.message||e),true); });
}
function _pxOpenSet(on){ fbDb.ref('/main/PubCfg/Proxy/open').set(!!on).then(function(){ toast(on?"▶ 다시 받아요":"⏸ 마감했어요 — 링크를 열면 「마감」이라고 나와요"); bkProxyOpen(); }).catch(function(e){ toast("실패: "+(e.message||e),true); }); }
function _pxCopy(){ var u=_pxUrl(), t=(PX_CFG&&PX_CFG.org?PX_CFG.org+" ":"")+((PX_CFG&&PX_CFG.title)||"총회")+" 위임장입니다.\n참석이 어려우신 분은 아래 링크에서 "+(_pxAll(PX_CFG)?"이름 쓰고 서명해 주세요.":"찬성·반대 고르고 서명해 주세요.")+"\n"+u;
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){ toast("🔗 안내 문구+링크 복사했어요 — 카톡에 붙여넣기"); }).catch(function(){ prompt("복사해서 쓰세요",t); }); }
function _pxDel(k){
  var r=PX_ROWS.filter(function(x){ return x._k===k; })[0]; if(!r) return;
  if(!confirm("「"+r.nm+"」 님 위임장을 지울까요? (되살릴 수 없어요)")) return;
  fbDb.ref('/main/Mod_Proxy/'+k).remove().then(function(){ toast("삭제했어요"); bkProxyOpen(); }).catch(function(e){ toast("삭제 실패: "+(e.message||e),true); });
}
// 🖨 위임장 한 장씩 (서명 그림 포함) + 맨 앞 집계표
function _pxPrint(){
  var C=PX_CFG||{}, its=_pxItems(C), E=_pxEsc, AM=_pxAll(C);
  var cnt=_pxCount(its);
  var dt=function(t){ var d=new Date(t); return d.getFullYear()+"년 "+(d.getMonth()+1)+"월 "+d.getDate()+"일"; };
  var sum='<div class="pg"><h1 style="letter-spacing:2px">위임장 집계표</h1><div class="c">'+E(C.org)+' '+E(C.title)+(C.date?' · '+E(C.date):'')+' · 위임장 '+PX_ROWS.length+'장</div>'
    +(AM?'<div class="c" style="margin:6px 0 10px">🤝 일체 위임 — 수임인이 대신 의결할 표 <b>'+PX_ROWS.length+'</b>표</div><table style="margin-top:6px"><tr><th style="width:7%">#</th><th>위임인</th><th>연락처</th><th>수임인</th><th style="width:24%">서명</th></tr>'+PX_ROWS.map(function(r,n){ return '<tr><td class="c">'+(n+1)+'</td><td>'+E(r.nm)+'</td><td>'+E(r.tel)+'</td><td>'+E(r.dlg)+'</td><td class="c"><img src="'+E(r.sig||"")+'" style="height:26px"></td></tr>'; }).join('')+'</table></div>':'')
    +(AM?'':'<table><tr><th style="width:8%">번호</th><th>안건</th><th style="width:12%">찬성</th><th style="width:12%">반대</th><th style="width:12%">맡김</th></tr>'+its.map(function(it,i){ return '<tr><td class="c">'+(i+1)+'</td><td>'+E(it.art)+'</td><td class="c"><b>'+cnt[i].y+'</b></td><td class="c"><b>'+cnt[i].n+'</b></td><td class="c"><b>'+cnt[i].d+'</b></td></tr>'; }).join('')+'</table>'
    +'<table style="margin-top:14px"><tr><th style="width:7%">#</th><th>위임인</th><th>수임인</th>'+its.map(function(_,i){ return '<th style="width:9%">'+(i+1)+'번</th>'; }).join('')+'<th style="width:22%">서명</th></tr>'
    +PX_ROWS.map(function(r,n){ return '<tr><td class="c">'+(n+1)+'</td><td>'+E(r.nm)+'</td><td>'+E(r.dlg)+'</td>'+its.map(function(_,i){ var x=(r.v||{})["a"+i]; return '<td class="c">'+_pxVw(x)+'</td>'; }).join('')+'<td class="c"><img src="'+E(r.sig||"")+'" style="height:26px"></td></tr>'; }).join('')+'</table>'
    +(function(){ var L=[]; PX_ROWS.forEach(function(r){ var c=r.cm||{}; Object.keys(c).forEach(function(k){ L.push({i:Number(k.slice(1)),nm:r.nm,v:(r.v||{})[k],t:c[k]}); }); }); L.sort(function(a,b){ return a.i-b.i; }); return L.length?'<div class="ag" style="margin-top:16px">■ 안건별 반대 이유 · 수정 의견 ('+L.length+'건)</div><table><tr><th style="width:9%">안건</th><th style="width:14%">회원</th><th style="width:9%">의사</th><th>내용</th></tr>'+L.map(function(x){ return '<tr><td class="c">'+(x.i+1)+'번</td><td class="c">'+E(x.nm)+'</td><td class="c">'+_pxVw(x.v)+'</td><td style="white-space:pre-wrap">'+E(x.t)+'</td></tr>'; }).join('')+'</table>':''; })()+'</div>');
  var pages=PX_ROWS.map(function(r){
    return '<div class="pg"><h1>위 임 장</h1>'
      +'<table><tr><th rowspan="2" style="width:16%">수임인<br>(대리인)</th><th style="width:12%">성 명</th><td colspan="3">'+E(r.dlg)+'</td></tr><tr><th>연락처</th><td colspan="3"></td></tr>'
      +'<tr><th rowspan="2">위임인<br>(회 원)</th><th>성 명</th><td colspan="3"><b>'+E(r.nm)+'</b></td></tr><tr><th>연락처</th><td colspan="3">'+E(r.tel)+'</td></tr></table>'
      +(AM?'<p class="tx" style="margin:30px 0 20px;font-size:15px;line-height:2.1">본인은 '+E(C.org)+' '+E(C.title)+(C.date?'('+E(C.date)+')':'')+'에 부득이한 사정으로 참석할 수 없어, 위 수임인에게 <b>'+E(C.title||"총회")+'에 상정되는 안건 일체에 관한 의결권 행사를 위임</b>합니다.</p><p style="font-size:12px;line-height:1.7">※ 수임인은 위임인을 대신하여 총회 안건에 대한 의결권을 행사하며, 그 결과는 위임인이 직접 의결한 것과 같은 효력을 가집니다.</p>':'<p class="tx">본인은 '+E(C.org)+' '+E(C.title)+(C.date?'('+E(C.date)+')':'')+'에 부득이한 사정으로 참석할 수 없어, 위 수임인에게 의결권 행사를 위임하며, 아래 안건에 대한 본인의 찬성·반대 의사는 아래 표시한 바와 같습니다. (「맡김」은 수임인이 판단하여 의결)</p>'
      +'<div class="ag">■ 위임 안건 : '+E(C.agenda)+'</div>'
      +'<table><tr><th style="width:6%">번호</th><th style="width:15%">조 항</th><th>현 행</th><th>개 정 안</th><th style="width:7%">찬성</th><th style="width:7%">반대</th><th style="width:7%">맡김</th></tr>'
      +its.map(function(it,i){ var x=(r.v||{})["a"+i]; return '<tr><td class="c">'+(i+1)+'</td><td class="c">'+E(it.art)+'</td>'+(it.cur?'<td>'+_pxMark(it.cur,"ud")+'</td><td>'+_pxMark(it.nw,"red")+'</td>':'<td colspan="2">'+_pxMark(it.nw,"red")+'</td>')+'<td class="c ck">'+(x==="찬"?"✔":"")+'</td><td class="c ck">'+(x==="반"?"✔":"")+'</td><td class="c ck">'+(x==="맡"?"✔":"")+'</td></tr>'+((r.cm||{})["a"+i]?'<tr><td></td><td colspan="6" style="font-size:12px">💬 의견: '+E(r.cm["a"+i])+'</td></tr>':''); }).join('')+'</table>')
      +'<div class="dt">'+(r.at?dt(r.at):"")+'</div>'
      +'<div class="sg">위 임 인 : <b>'+E(r.nm)+'</b> <img src="'+E(r.sig||"")+'"> (서명)</div>'
      +'<div class="to">'+E(C.org)+'장 귀하</div>'
      +'<div class="ft">온라인 제출 · '+(r.at?new Date(r.at).toLocaleString("ko-KR"):"")+' · 연락처 '+E(r.tel)+'</div></div>';
  }).join('');
  var css='@page{size:A4;margin:14mm 16mm}body{font-family:"맑은 고딕","Malgun Gothic",sans-serif;margin:0;color:#000}'
    +'.bar{position:sticky;top:0;background:#1e293b;color:#fff;padding:10px 16px;display:flex;gap:10px;align-items:center}.bar button{background:#2563eb;color:#fff;border:none;border-radius:6px;padding:9px 18px;font-size:15px;font-weight:700;cursor:pointer}'
    +'.pg{page-break-after:always;max-width:178mm;margin:14px auto}.pg:last-child{page-break-after:auto}'
    +'h1{text-align:center;font-size:28px;letter-spacing:14px;margin:4px 0 16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #000;padding:6px 7px;font-size:13px;vertical-align:middle}th{background:#e8e8e8}.c{text-align:center}'
    +'.tx{font-size:14px;line-height:1.9;margin:14px 0}.ag{font-weight:800;font-size:15px;margin:10px 0 6px}.ck{font-size:20px;font-weight:900}.red{color:#c00000;font-weight:800}.ud{text-decoration:underline}'
    +'.dt{text-align:center;font-size:16px;margin:28px 0 14px}.sg{text-align:right;font-size:16px}.sg img{height:56px;vertical-align:middle;margin:0 6px}.to{text-align:center;font-size:22px;font-weight:800;margin-top:26px}.ft{margin-top:24px;font-size:10.5px;color:#64748b;text-align:right}'
    +'@media print{.bar{display:none}.pg{margin:0 auto}}';
  var html='<!doctype html><html><head><meta charset="utf-8"><title>위임장</title><style>'+css+'</style></head><body><div class="bar"><button onclick="window.print()">🖨️ 인쇄 / PDF 저장</button><span>집계표 1쪽 + 위임장 '+PX_ROWS.length+'장</span></div>'+sum+pages+'</body></html>';
  var w=window.open("","_blank","width=900,height=1100"); if(!w){ toast("팝업이 막혔어요 — 팝업 허용 후 다시",true); return; }
  w.document.open(); w.document.write(html); w.document.close();
}
