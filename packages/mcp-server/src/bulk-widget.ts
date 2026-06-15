// يولّد ويدجة HTML مكتفية ذاتياً تعرض تقدّم الإرسال الجماعي بانميشن،
// تستطلع حالة المهمة من /job/:id وتُحدّث شريط التقدّم حتى الاكتمال أو الفشل.
export function bulkWidgetHtml(
  jobId: string,
  jobStatusUrl: string,
  total: number
): string {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,"Segoe UI",system-ui,sans-serif}
  body{background:#0a0a0b;color:#e6e6e9;padding:18px}
  .card{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:18px}
  .row{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
  .title{display:flex;align-items:center;gap:8px;font-weight:600}
  .dot{width:9px;height:9px;border-radius:50%;background:#22e3d3;box-shadow:0 0 10px #22e3d3;animation:pulse 1.4s infinite}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
  .count{font-family:ui-monospace,monospace;font-size:14px;color:#8af56a}
  .bar{height:10px;border-radius:99px;background:rgba(255,255,255,.06);overflow:hidden}
  .fill{height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,#22e3d3,#34d0ff,#8af56a);box-shadow:0 0 16px rgba(34,227,211,.5);transition:width .5s ease}
  .meta{margin-top:10px;font-size:12px;color:#8a8a92}
  .state{margin-top:12px;font-size:14px;font-weight:600;display:none;align-items:center;gap:8px}
  .ok{color:#8af56a}.err{color:#f87171}
  .spin{width:14px;height:14px;border:2px solid rgba(255,255,255,.2);border-top-color:#22e3d3;border-radius:50%;animation:spin .8s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
</style>
</head>
<body>
  <div class="card">
    <div class="row">
      <div class="title"><span class="dot" id="dot"></span><span>إرسال واتساب الجماعي</span></div>
      <span class="count" dir="ltr"><span id="sent">0</span> / ${total}</span>
    </div>
    <div class="bar"><div class="fill" id="fill"></div></div>
    <div class="meta" id="meta"><span class="spin" style="display:inline-block;vertical-align:middle"></span> جارٍ الإرسال بوتيرة بشرية آمنة…</div>
    <div class="state" id="state"></div>
  </div>
<script>
  var url=${JSON.stringify(jobStatusUrl)};
  var total=${total};
  function render(j){
    var sent=j.sent||0, failed=j.failed||0, skipped=j.skipped||0;
    document.getElementById('sent').textContent=sent;
    var pct=total?Math.round((sent+failed+skipped)/total*100):0;
    document.getElementById('fill').style.width=pct+'%';
    var state=document.getElementById('state');
    var meta=document.getElementById('meta');
    var dot=document.getElementById('dot');
    if(j.status==='done'){
      meta.style.display='none';
      state.style.display='flex';state.className='state ok';
      state.innerHTML='✓ اكتمل — أُرسلت '+sent+(skipped?(' · تخطّى '+skipped+' (أرضي/غير واتساب)'):'')+(failed?(' · '+failed+' فشلت'):'');
      dot.style.background='#8af56a';dot.style.boxShadow='0 0 10px #8af56a';dot.style.animation='none';
      return true;
    }
    if(j.status==='failed'){
      meta.style.display='none';
      state.style.display='flex';state.className='state err';
      state.innerHTML='✗ توقّف عند '+sent+' / '+total+' — '+(j.error||'فشل')+'. أعد ربط واتساب ثم تابع.';
      dot.style.background='#f87171';dot.style.boxShadow='0 0 10px #f87171';dot.style.animation='none';
      return true;
    }
    return false;
  }
  function poll(){
    fetch(url,{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){
      if(!render(j)) setTimeout(poll,1500);
    }).catch(function(){ setTimeout(poll,2500) });
  }
  poll();
</script>
</body>
</html>`;
}
