
/* ─── 성경 본문 조회 ────────────────────────────────────────── */
function getPassage(bookName, refStr) {
  var bookData = BIBLE[bookName];
  if (!bookData) return "";
  // ref 파싱: "14:12-17" or "14:12" or "14:12-15:3"
  var m1 = refStr.match(/^(\d+):(\d+)-(\d+):(\d+)$/); // 장넘어
  var m2 = refStr.match(/^(\d+):(\d+)-(\d+)$/);        // 같은장
  var m3 = refStr.match(/^(\d+):(\d+)$/);               // 단일절
  var verses = [];
  if (m1) {
    var sc=parseInt(m1[1]),sv=parseInt(m1[2]),ec=parseInt(m1[3]),ev=parseInt(m1[4]);
    for (var c=sc; c<=ec; c++) {
      var vStart = c===sc?sv:1, vEnd = c===ec?ev:999;
      for (var v=vStart; v<=vEnd; v++) {
        var key=c+":"+v, txt=bookData[key];
        if (txt) verses.push(v+" "+txt);
        else if (v>vStart) break;
      }
    }
  } else if (m2) {
    var ch=parseInt(m2[1]),vs=parseInt(m2[2]),ve=parseInt(m2[3]);
    for (var v=vs; v<=ve; v++) { var txt=bookData[ch+":"+v]; if(txt) verses.push(v+" "+txt); }
  } else if (m3) {
    var txt=bookData[m3[1]+":"+m3[2]]; if(txt) verses.push(m3[2]+" "+txt);
  }
  return verses.join("\n");
}

import { useState, useRef, useEffect } from "react";

/* ─── 상수 ──────────────────────────────────────────────── */
const PHASES = ["observe", "feel", "meditate", "decide"];
const PKO    = { observe:"관찰", feel:"느낌", meditate:"묵상", decide:"결단" };
const PEMO   = { observe:"👁",   feel:"💜",   meditate:"🌿",  decide:"🔥"  };
const PDESC  = { observe:"본문에서 무엇을 보았나요?", feel:"이 말씀이 마음에 어떻게 다가오나요?", meditate:"하나님은 이 말씀으로 무엇을 말씀하시나요?", decide:"오늘 어떻게 살아갈 건가요?" };
const PCOLOR = { observe:"#5b9cf6", feel:"#a78bfa", meditate:"#34d399", decide:"#fb923c" };
const TCATS  = [
  { id:"background", icon:"🏛️", label:"역사·배경",    color:"#f59e0b", dim:"rgba(245,158,11,.10)" },
  { id:"theology",   icon:"✞",  label:"신학적 의미",  color:"#8b5cf6", dim:"rgba(139,92,246,.10)" },
  { id:"life",       icon:"🌱", label:"삶 적용",      color:"#10b981", dim:"rgba(16,185,129,.10)" },
  { id:"question",   icon:"🔍", label:"더 깊은 질문", color:"#3b82f6", dim:"rgba(59,130,246,.10)" },
];
const BOOKS = {
  "구약 · 모세오경":  ["창세기","출애굽기","레위기","민수기","신명기"],
  "구약 · 역사서":    ["여호수아","사사기","룻기","사무엘상","사무엘하","열왕기상","열왕기하","역대상","역대하","에스라","느헤미야","에스더"],
  "구약 · 시가서":    ["욥기","시편","잠언","전도서","아가"],
  "구약 · 대선지서":  ["이사야","예레미야","예레미야애가","에스겔","다니엘"],
  "구약 · 소선지서":  ["호세아","요엘","아모스","오바댜","요나","미가","나훔","하박국","스바냐","학개","스가랴","말라기"],
  "신약 · 복음서":    ["마태복음","마가복음","누가복음","요한복음"],
  "신약 · 역사서":    ["사도행전"],
  "신약 · 바울서신":  ["로마서","고린도전서","고린도후서","갈라디아서","에베소서","빌립보서","골로새서","데살로니가전서","데살로니가후서","디모데전서","디모데후서","디도서","빌레몬서"],
  "신약 · 일반서신":  ["히브리서","야고보서","베드로전서","베드로후서","요한1서","요한2서","요한3서","유다서"],
  "신약 · 예언서":    ["요한계시록"],
};
const C = {
  bg:"#0d1117", sur:"#161b22", sur2:"#1c2230", bor:"#2a3444",
  gold:"#c9a84c", goldL:"#e8c97a", goldD:"rgba(201,168,76,0.15)",
  text:"#e8e6df", mut:"#8b9099", dim:"#5a6170",
  qna:"#a3e635", ess:"#f472b6",
};
const IB = {
  background:C.sur2, border:"1px solid "+C.bor, borderRadius:10,
  color:C.text, fontFamily:"inherit", fontSize:14,
  padding:"11px 14px", outline:"none", width:"100%",
};
const TABS = [
  { id:"summary", icon:"📋", label:"큐티 요약"     },
  { id:"essay",   icon:"📝", label:"에세이"        },
  { id:"think",   icon:"💡", label:"더 생각해볼 것" },
  { id:"qna",     icon:"💬", label:"QnA 토론"      },
  { id:"history", icon:"📜", label:"대화 기록"      },
];

/* ─── 유틸 ──────────────────────────────────────────────── */
function normalizeRef(r) {
  // 다양한 입력 형식을 표준형(14:12-17)으로 변환
  var s = r.trim()
    .replace(/[~～]/g, "-")       // ~, ～ → -
    .replace(/\s*장\s*/g, ":")    // 14장 → 14:
    .replace(/\s*절\s*/g, "")     // 절 제거
    .replace(/\s*[-~]\s*/g, "-")  // 공백 포함 - 정리
    .replace(/\s+/g, "");         // 나머지 공백 제거
  return s;
}

function validRef(r) {
  var s = normalizeRef(r);
  return /^\d+:\d+$/.test(s) || /^\d+:\d+-\d+$/.test(s) || /^\d+:\d+-\d+:\d+$/.test(s);
}

function isRetryable(err, status) {
  if (status && [429,500,503,529].includes(status)) return true;
  if (!err) return false;
  var m = (err.message || "").toLowerCase();
  return err.name === "AbortError" || ["failed to fetch","network request failed","networkerror","load failed","network connection was lost","could not connect","cancelled","fetch error"].some(function(k){ return m.includes(k); });
}

function copyToClipboard(text, onOk, onFail) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(onOk).catch(function () { execCopy(text, onOk, onFail); });
  } else {
    execCopy(text, onOk, onFail);
  }
}
function execCopy(text, onOk, onFail) {
  var ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0;";
  document.body.appendChild(ta);
  ta.focus(); ta.select();
  var ok = false;
  try { ok = document.execCommand("copy"); } catch(e) {}
  document.body.removeChild(ta);
  ok ? onOk() : onFail();
}

/* ─── API 호출 ──────────────────────────────────────────── */
async function callAPI(system, messages, maxTokens, attempt) {
  attempt = attempt || 0;
  var maxRetries = 4;
  var body = { model:"claude-haiku-4-5-20251001", max_tokens:maxTokens||900, messages:messages };
  if (system && system.trim()) body.system = system;

  async function retry() {
    var delay = [1, 2, 3, 4][attempt] || 4;
    await new Promise(function(r){ setTimeout(r, delay*1000); });
    return callAPI(system, messages, maxTokens, attempt+1);
  }

  try {
    var res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify(body),
    });

    var raw = "";
    try { raw = await res.text(); } catch(_) {
      if (attempt < maxRetries) return retry();
      throw new Error("응답 수신 실패");
    }

    if (!res.ok) {
      var e = {}; try { e = JSON.parse(raw); } catch(_) {}
      var msg = (e.error && e.error.message) || ("HTTP "+res.status);
      if (attempt < maxRetries && isRetryable(null, res.status)) return retry();
      throw new Error(msg);
    }

    if (!raw.trim()) {
      if (attempt < maxRetries) return retry();
      return "{\"message\":\"잠깐 연결이 불안정했어요. 다시 말씀해 주시겠어요? 😊\",\"nextPhase\":null,\"summaryReady\":false}";
    }

    var d;
    try { d = JSON.parse(raw); } catch(_) {
      if (attempt < maxRetries) return retry();
      throw new Error("응답 형식 오류");
    }
    if (d.error) throw new Error(d.error.message);
    return (d.content||[]).map(function(b){ return b.text||""; }).join("")||"";

  } catch(err) {
    var m = (err&&err.message)||"";
    var retry_cond = m==="timeout"||m==="network error"
      ||m.includes("load failed")||m.includes("cancelled")
      ||m.includes("network connection was lost")
      ||isRetryable(err, null);
    if (attempt < maxRetries && retry_cond) return retry();
    throw err;
  }
}

/* ─── 테스트 더미 ───────────────────────────────────────── */
var DUMMY = {
  book:"요한복음", ref:"3:16",
  answers:{ observe:["하나님이 독생자를 주셨다는 사실이 인상 깊었어요","세상을 이처럼 사랑하신다는 표현이 마음에 남았어요"], feel:["하나님의 사랑이 얼마나 큰지 느껴져서 감동받았어요"], meditate:["하나님은 나에게도 이 사랑이 있다고 말씀하시는 것 같아요"], decide:["오늘 하루 감사하며 살겠다고 결단했어요"] },
  sumData:{
    observe:"본문에서 하나님이 세상을 사랑하사 독생자를 주셨다는 사실과, 믿는 자마다 영생을 얻는다는 구원의 약속을 발견했습니다.",
    feel:"하나님의 사랑이 얼마나 크고 깊은지 느껴져 마음이 따뜻해졌고, 나 역시 그 사랑의 대상임을 깨달아 감동을 받았습니다.",
    meditate:"하나님은 이 말씀을 통해 가장 소중한 것을 내어주었다고 말씀하시는 것 같습니다.",
    decide:"오늘 하루 하나님의 사랑을 기억하며 감사히 살고, 주변 친구들에게도 이 사랑을 나누겠습니다.",
    prayer:"하나님, 독생자를 보내주신 크신 사랑에 감사드립니다. 오늘 하루 그 사랑을 기억하며 살아가게 해주세요. 예수님의 이름으로 기도합니다. 아멘.",
    essay:"오늘 요한복음 3:16 말씀을 묵상하며 하나님의 놀라운 사랑을 다시금 느꼈습니다.\n\n하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 — 이 한 문장에 온 우주가 담긴 것 같습니다.\n\n하나님은 이 말씀으로 오늘도 나에게 말씀하십니다. 그 사랑이 나를 변화시키고, 오늘 하루를 다르게 살게 합니다.\n\n감사한 마음으로 하루를 살고, 이 사랑을 주변에 나누는 하루가 되겠습니다.",
    thinkMore:{
      background:[{ question:"요한복음 3:16이 쓰인 당시 시대적 배경은 어떠했나요?", answer:"예수님이 니고데모와 대화하던 시기로, 유대 사회에서 영생은 율법을 완벽히 지켜야 얻을 수 있다고 믿었어요. 예수님은 그 고정관념을 깨시며 믿음으로 영생을 얻는다고 말씀하셨답니다." },{ question:"독생자라는 단어의 원어적 의미는 무엇인가요?", answer:"헬라어 모노게네스(monogenes)는 유일한 종류의 하나라는 뜻이에요. 단순히 외아들이 아니라 하나님과 본질적으로 동일한 유일한 존재를 가리켜요." }],
      theology:[{ question:"믿는다는 것이 구체적으로 어떤 의미인가요?", answer:"헬라어 피스테우오는 단순히 머리로 인정하는 것이 아니라 온 삶을 맡기는 신뢰를 뜻해요." },{ question:"영생은 죽은 후에만 해당되는 것인가요?", answer:"아니에요! 요한복음에서 영생은 지금 이 순간부터 시작되는 삶의 질을 뜻하기도 해요." }],
      life:[{ question:"하나님의 사랑을 매일 실감하기 어려울 때는 어떻게 해야 할까요?", answer:"감정이 느껴지지 않아도 괜찮아요. 말씀을 소리 내어 읽으며 나를 넣어보세요." },{ question:"이 사랑을 친구들에게 어떻게 나눌 수 있을까요?", answer:"거창한 전도가 아니어도 돼요. 힘들어하는 친구 곁에 있어주고, 따뜻한 말 한마디 건네는 것이 하나님 사랑의 통로가 돼요." }],
      question:[{ question:"하나님은 왜 독생자를 보내는 방법을 택하셨을까요?", answer:"사랑은 말이 아니라 행동으로 증명된다는 거예요." },{ question:"멸망과 영생은 어떤 차이인가요?", answer:"헬라어에서 멸망은 단순한 소멸이 아닌 목적을 잃어버린 상태를 뜻해요. 반면 영생은 하나님과의 풍성한 관계 속의 삶이에요." }],
    },
  },
};

/* ─── 소형 컴포넌트 ─────────────────────────────────────── */
function Cross({ size, color }) {
  var sz = size||36, cl = color||C.gold, t = Math.round(sz/6);
  return (
    <div style={{ position:"relative", width:sz, height:sz, flexShrink:0 }}>
      <div style={{ position:"absolute", width:t, height:"100%", left:"50%", transform:"translateX(-50%)", background:cl, borderRadius:2 }} />
      <div style={{ position:"absolute", width:"100%", height:t, top:"30%", background:cl, borderRadius:2 }} />
    </div>
  );
}

function Dots({ color }) {
  var cl = color||C.gold;
  return (
    <div style={{ display:"flex", gap:5, padding:"13px 16px", alignItems:"center" }}>
      <style>{"@keyframes _db{0%,60%,100%{transform:translateY(0);opacity:.35}30%{transform:translateY(-6px);opacity:1}}"}</style>
      {[0,.18,.36].map(function(d,i){ return <div key={i} style={{ width:7, height:7, borderRadius:"50%", background:cl, animation:"_db 1.2s infinite", animationDelay:d+"s" }} />; })}
    </div>
  );
}

function Skel({ lines }) {
  return (
    <div>
      <style>{"@keyframes _sk{0%{background-position:200% 0}100%{background-position:-200% 0}}"}</style>
      {Array.from({length:lines||2}).map(function(_,i){ return <div key={i} style={{ height:13, borderRadius:5, marginBottom:9, width:i===lines-1?"65%":"100%", background:"linear-gradient(90deg,"+C.sur2+" 25%,"+C.bor+" 50%,"+C.sur2+" 75%)", backgroundSize:"200% 100%", animation:"_sk 1.5s infinite" }} />; })}
    </div>
  );
}

function FormattedText({ text, align }) {
  if (!text) return null;
  return (
    <div style={{ textAlign:align||"left" }}>
      {text.split(/\n{2,}/).map(function(para,pi){
        var lines = para.split("\n");
        return (
          <p key={pi} style={{ margin:pi===0?"0":"10px 0 0", lineHeight:1.85 }}>
            {lines.map(function(line,li){ return <span key={li}>{line}{li<lines.length-1&&<br/>}</span>; })}
          </p>
        );
      })}
    </div>
  );
}

function TypewriterText({ text, onDone }) {
  var [displayed, setDisplayed] = useState("");
  var [done, setDone] = useState(false);
  var posRef = useRef(0), timerRef = useRef(null), scrollRef = useRef(null), scrollTimer = useRef(null);

  useEffect(function() {
    posRef.current = 0; setDisplayed(""); setDone(false);
    if (!text) { if (onDone) onDone(); return; }
    function tick() {
      var pos = posRef.current;
      if (pos >= text.length) {
        setDone(true); if (onDone) onDone();
        if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior:"smooth", block:"nearest" });
        return;
      }
      var ch = text[pos]; posRef.current = pos+1;
      setDisplayed(text.slice(0, posRef.current));
      if ((ch==="\n"||ch==="."||ch==="!"||ch==="?") && !scrollTimer.current) {
        scrollTimer.current = setTimeout(function() {
          if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior:"smooth", block:"nearest" });
          scrollTimer.current = null;
        }, 200);
      }
      timerRef.current = setTimeout(tick, ch==="\n"?180:(ch==="."||ch==="!"||ch==="?")?160:(ch===","||ch===":"||ch===";")?80:22);
    }
    timerRef.current = setTimeout(tick, 60);
    return function() { clearTimeout(timerRef.current); clearTimeout(scrollTimer.current); };
  }, [text]);

  var paragraphs = displayed.split(/\n{2,}/);
  return (
    <div>
      {paragraphs.map(function(para,pi){
        var lines = para.split("\n"), isLast = pi===paragraphs.length-1;
        return (
          <p key={pi} style={{ margin:pi===0?"0":"10px 0 0", lineHeight:1.85 }}>
            {lines.map(function(line,li){ return <span key={li}>{line}{li<lines.length-1&&<br/>}</span>; })}
            {isLast && !done && <span style={{ display:"inline-block", width:2, height:"0.85em", background:C.gold, marginLeft:2, verticalAlign:"middle", animation:"_cur .6s steps(1) infinite" }} />}
            {isLast && <span ref={scrollRef} />}
          </p>
        );
      })}
      <style>{"@keyframes _cur{0%,100%{opacity:1}50%{opacity:0}}"}</style>
    </div>
  );
}

function Bubble({ role, text, animate, onAnimDone }) {
  var u = role==="user";
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:u?"flex-end":"flex-start" }}>
      <div style={{ fontSize:10, fontWeight:700, letterSpacing:".1em", marginBottom:4, padding:"0 4px", color:u?C.gold:C.dim }}>{u?"나":"큐티 가이드"}</div>
      <div style={{ maxWidth:"88%", padding:"13px 16px", borderRadius:16, fontSize:14, lineHeight:1.85, color:C.text, background:u?C.goldD:C.sur, border:u?"1px solid rgba(201,168,76,.25)":"1px solid "+C.bor, borderBottomRightRadius:u?4:16, borderBottomLeftRadius:u?16:4 }}>
        {animate ? <TypewriterText text={text} onDone={onAnimDone} /> : <FormattedText text={text} align={u?"right":"left"} />}
      </div>
    </div>
  );
}

function QBubble({ role, text, animate, onAnimDone }) {
  var u = role==="user";
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:u?"flex-end":"flex-start" }}>
      <div style={{ fontSize:10, fontWeight:700, letterSpacing:".1em", marginBottom:4, padding:"0 4px", color:u?C.qna:C.dim }}>{u?"나":"멘토"}</div>
      <div style={{ maxWidth:"88%", padding:"12px 15px", borderRadius:14, fontSize:14, lineHeight:1.85, color:C.text, background:u?"rgba(163,230,53,.08)":C.sur, border:u?"1px solid rgba(163,230,53,.18)":"1px solid "+C.bor, borderBottomRightRadius:u?4:14, borderBottomLeftRadius:u?14:4 }}>
        {animate ? <TypewriterText text={text} onDone={onAnimDone} /> : <FormattedText text={text} align={u?"right":"left"} />}
      </div>
    </div>
  );
}

function SumCard({ color, icon, title, text, bg }) {
  return (
    <div style={{ background:bg||C.sur2, border:"1px solid "+color+"33", borderRadius:14, padding:"16px 18px" }}>
      <div style={{ fontSize:11, fontWeight:700, color:color, letterSpacing:".12em", marginBottom:8 }}>{icon} {title}</div>
      <div style={{ fontSize:14, lineHeight:1.9, color:C.text, whiteSpace:"pre-wrap" }}>{text || <Skel lines={2} />}</div>
    </div>
  );
}

function ThinkAccordion({ data }) {
  var [openCat, setOpenCat] = useState(null);
  var [openQA, setOpenQA] = useState({});
  function toggleCat(id) { setOpenCat(function(c){ return c===id?null:id; }); }
  function toggleQA(cat, i) { var k=cat+"-"+i; setOpenQA(function(o){ return Object.assign({},o,{[k]:!o[k]}); }); }
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
      {TCATS.map(function(cat){
        var items = (data&&data[cat.id])||[];
        var open = openCat===cat.id;
        return (
          <div key={cat.id} style={{ border:"1px solid "+(open?cat.color+"55":C.bor), borderRadius:14, overflow:"hidden", transition:"border-color .2s" }}>
            <button onClick={function(){ toggleCat(cat.id); }} style={{ width:"100%", display:"flex", alignItems:"center", gap:12, padding:"14px 16px", background:open?cat.dim:"transparent", border:"none", cursor:"pointer", fontFamily:"inherit", textAlign:"left", transition:"background .2s" }}>
              <span style={{ fontSize:20 }}>{cat.icon}</span>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:700, color:open?cat.color:C.text }}>{cat.label}</div>
                <div style={{ fontSize:11, color:C.dim, marginTop:2 }}>{items.length}가지 주제</div>
              </div>
              <div style={{ fontSize:16, color:open?cat.color:C.dim, transform:open?"rotate(180deg)":"none", transition:"transform .25s" }}>▾</div>
            </button>
            {open && (
              <div style={{ background:cat.dim, paddingBottom:8 }}>
                {items.length===0 ? <div style={{ fontSize:13, color:C.dim, padding:"14px 18px" }}>내용이 없어요.</div>
                  : items.map(function(item,i){
                    var k=cat.id+"-"+i, qOpen=!!openQA[k];
                    var q=typeof item==="object"?item.question:item, a=typeof item==="object"?item.answer:null;
                    return (
                      <div key={i} style={{ margin:"8px 12px 0", borderRadius:11, overflow:"hidden", border:"1px solid "+(qOpen?cat.color+"44":"transparent"), background:qOpen?cat.color+"08":C.sur, transition:"all .2s" }}>
                        <button onClick={function(){ if(a) toggleQA(cat.id,i); }} style={{ width:"100%", display:"flex", alignItems:"flex-start", gap:10, padding:"12px 14px", background:"transparent", border:"none", cursor:a?"pointer":"default", fontFamily:"inherit", textAlign:"left" }}>
                          <div style={{ width:22, height:22, borderRadius:"50%", background:cat.color+"25", color:cat.color, fontSize:11, fontWeight:700, flexShrink:0, marginTop:2, display:"flex", alignItems:"center", justifyContent:"center" }}>{i+1}</div>
                          <div style={{ flex:1, fontSize:14, lineHeight:1.7, color:C.text, fontWeight:qOpen?600:400 }}>{q}</div>
                          {a && <div style={{ fontSize:13, marginLeft:6, flexShrink:0, marginTop:2, color:qOpen?cat.color:C.dim, transform:qOpen?"rotate(180deg)":"none", transition:"transform .22s" }}>▾</div>}
                        </button>
                        {qOpen && a && (
                          <div style={{ padding:"0 14px 14px 46px", borderTop:"1px solid "+cat.color+"22" }}>
                            <div style={{ fontSize:11, fontWeight:700, color:cat.color, letterSpacing:".1em", marginBottom:7, marginTop:10 }}>💬 해설</div>
                            <div style={{ fontSize:14, lineHeight:1.9, color:C.mut, whiteSpace:"pre-wrap" }}>{a}</div>
                          </div>
                        )}
                      </div>
                    );
                  })
                }
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function HistoryTab({ messages, book, verseRef }) {
  var curPhase = "observe";
  var items = [];
  messages.forEach(function(m) {
    if (m.phaseTag) curPhase = m.phaseTag;
    if (m.role) items.push(Object.assign({}, m, { phase:curPhase }));
  });
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
      <div style={{ textAlign:"center", fontSize:18, fontWeight:700, color:C.goldL }}>📜 대화 기록</div>
      <div style={{ textAlign:"center", fontSize:12, color:C.dim, letterSpacing:".1em", marginBottom:4 }}>{book} {verseRef}</div>
      {items.map(function(m,i) {
        var u = m.role==="user", ph = m.phase, isNew = i===0||items[i-1].phase!==ph;
        return (
          <div key={i}>
            {isNew && (
              <div style={{ display:"flex", alignItems:"center", gap:8, margin:"8px 0 10px" }}>
                <div style={{ flex:1, height:1, background:PCOLOR[ph]+"44" }} />
                <div style={{ fontSize:11, fontWeight:700, color:PCOLOR[ph], letterSpacing:".12em" }}>{PEMO[ph]} {PKO[ph]}</div>
                <div style={{ flex:1, height:1, background:PCOLOR[ph]+"44" }} />
              </div>
            )}
            <div style={{ display:"flex", flexDirection:"column", alignItems:u?"flex-end":"flex-start" }}>
              <div style={{ fontSize:10, fontWeight:700, marginBottom:4, padding:"0 4px", color:u?C.gold:C.dim }}>{u?"나":"큐티 가이드"}</div>
              <div style={{ maxWidth:"90%", padding:"12px 15px", borderRadius:14, fontSize:14, color:C.text, background:u?C.goldD:C.sur, border:u?"1px solid rgba(201,168,76,.25)":"1px solid "+C.bor, borderBottomRightRadius:u?4:14, borderBottomLeftRadius:u?14:4 }}>
                <FormattedText text={m.text} align={u?"right":"left"} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CaptureModal({ onClose, book, verseRef, sumData }) {
  var [copied, setCopied] = useState(false);
  var today = new Date().toLocaleDateString("ko-KR", { year:"numeric", month:"long", day:"numeric" });
  var sd = sumData;
  var cards = [
    { ph:"observe",  color:"#5b9cf6", icon:"👁", title:"관찰", bg:"rgba(91,156,246,.09)"  },
    { ph:"feel",     color:"#a78bfa", icon:"💜", title:"느낌", bg:"rgba(167,139,250,.09)" },
    { ph:"meditate", color:"#34d399", icon:"🌿", title:"묵상", bg:"rgba(52,211,153,.09)"  },
    { ph:"decide",   color:"#fb923c", icon:"🔥", title:"결단", bg:"rgba(251,146,60,.09)"  },
  ];
  function buildText() {
    return ["✞ 말씀과 함께 — "+book+" "+verseRef, today, "", "👁 관찰", (sd&&sd.observe)||"", "", "💜 느낌", (sd&&sd.feel)||"", "", "🌿 묵상", (sd&&sd.meditate)||"", "", "🔥 결단", (sd&&sd.decide)||"", "", "🙏 기도", (sd&&sd.prayer)||"", "", "— D형 큐티 · 말씀과 함께"].join("\n");
  }
  function handleCopy() {
    copyToClipboard(buildText(), function(){ setCopied(true); setTimeout(function(){ setCopied(false); }, 2000); }, function(){ alert("자동 복사가 지원되지 않아요.\n아래 내용을 직접 선택 후 복사해주세요."); });
  }
  return (
    <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,.85)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div style={{ width:"100%", maxWidth:580 }}>
        <div style={{ background:"#0d1117", borderRadius:20, padding:"26px 22px", border:"1px solid #2a3444", maxHeight:"80vh", overflowY:"auto" }}>
          <div style={{ textAlign:"center", marginBottom:22 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginBottom:6 }}>
              <Cross size={24} color={C.gold} />
              <span style={{ fontSize:16, fontWeight:700, color:C.goldL, letterSpacing:".1em" }}>말씀과 함께</span>
            </div>
            <div style={{ fontSize:19, fontWeight:700, color:C.text, marginBottom:4 }}>{book} {verseRef}</div>
            <div style={{ fontSize:11, color:C.dim, letterSpacing:".1em" }}>{today}</div>
          </div>
          {cards.map(function(c){ return (
            <div key={c.ph} style={{ background:c.bg, border:"1px solid "+c.color+"33", borderRadius:12, padding:"12px 15px", marginBottom:10 }}>
              <div style={{ fontSize:11, fontWeight:700, color:c.color, letterSpacing:".1em", marginBottom:5 }}>{c.icon} {c.title}</div>
              <div style={{ fontSize:13, lineHeight:1.8, color:C.text, whiteSpace:"pre-wrap" }}>{(sd&&sd[c.ph])||"(내용 없음)"}</div>
            </div>
          ); })}
          {sd&&sd.prayer && <div style={{ background:"linear-gradient(135deg,rgba(201,168,76,.10),rgba(201,168,76,.03))", border:"1px solid rgba(201,168,76,.25)", borderRadius:12, padding:"13px 15px", fontSize:13, lineHeight:1.9, color:C.mut, textAlign:"center", whiteSpace:"pre-wrap", marginBottom:8 }}>{sd.prayer}</div>}
          <div style={{ textAlign:"center", fontSize:11, color:C.dim, marginTop:8 }}>D형 큐티 · 말씀과 함께</div>
        </div>
        <div style={{ display:"flex", gap:10, marginTop:12 }}>
          <button onClick={handleCopy} style={{ flex:1, background:copied?"#1a3a2a":C.gold, color:copied?"#34d399":"#0d1117", border:copied?"1px solid #34d399":"none", borderRadius:11, padding:"13px 0", fontFamily:"inherit", fontSize:14, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8, transition:"all .3s" }}>{copied?"✓ 복사됐어요!":"📋 텍스트 복사하기"}</button>
          <button onClick={onClose} style={{ flex:1, background:"transparent", color:C.mut, border:"1px solid "+C.bor, borderRadius:11, padding:"13px 0", fontFamily:"inherit", fontSize:14, cursor:"pointer" }}>닫기</button>
        </div>
      </div>
    </div>
  );
}

/* ─── 메인 앱 ───────────────────────────────────────────── */

export default function App() {
  var [screen,         setScreen]         = useState("welcome");
  var [book,           setBook]           = useState("");
  var [ref,            setRef]            = useState("");
  var [refErr,         setRefErr]         = useState(false);
  var [passage,        setPassage]        = useState("");
  var [thinking,       setThinking]       = useState("");
  var [phase,          setPhase]          = useState("observe");
  var [godpiaQuestions,setGodpiaQuestions]= useState([]);
  var [msgs,           setMsgs]           = useState([]);
  var [hist,           setHist]           = useState([]);
  var [answers,        setAnswers]        = useState({ observe:[], feel:[], meditate:[], decide:[] });
  var [input,          setInput]          = useState("");
  var [busy,           setBusy]           = useState(false);
  var [pstep,          setPstep]          = useState(0);
  var [animMsgIdx,     setAnimMsgIdx]     = useState(-1);
  var [showSummaryBtn, setShowSummaryBtn] = useState(false);
  var [tab,            setTab]            = useState("summary");
  var [sumData,        setSumData]        = useState(null);
  var [showCap,        setShowCap]        = useState(false);
  var [qMsgs,          setQMsgs]          = useState([]);
  var [qHist,          setQHist]          = useState([]);
  var [qInput,         setQInput]         = useState("");
  var [qBusy,          setQBusy]          = useState(false);
  var [qAnimMsgIdx,    setQAnimMsgIdx]    = useState(-1);
  var [thinkLoaded,    setThinkLoaded]    = useState(false);
  var [thinkLoading,   setThinkLoading]   = useState(false);
  var [thinkLoadingMsg,setThinkLoadingMsg]= useState("");

  var phaseR       = useRef(phase);
  var godpiaQuestionsR = useRef([]);
  var histR        = useRef(hist);
  var answersR     = useRef(answers);
  var msgsR        = useRef(msgs);
  var decideCountR = useRef(0);
  var convRef      = useRef(null);
  var qRef         = useRef(null);
  phaseR.current   = phase;
  histR.current    = hist;
  answersR.current = answers;
  msgsR.current    = msgs;




  function handleEnter() { setScreen("setup"); }

  function loadTestData() {
    setBook(DUMMY.book); setRef(DUMMY.ref);
    setAnswers(DUMMY.answers); answersR.current = DUMMY.answers;
    setMsgs([
      { role:"ai",   text:"오늘 본문 요한복음 3:16을 함께 나눠봐요.\n\n어떤 사실이 눈에 띄었나요?", phaseTag:"observe" },
      { role:"user", text:DUMMY.answers.observe[0], phaseTag:"observe" },
      { role:"ai",   text:"맞아요! 독생자를 주셨다는 표현이 정말 특별하죠.\n\n또 어떤 게 보였나요?", phaseTag:"observe" },
      { role:"user", text:DUMMY.answers.observe[1], phaseTag:"observe" },
      { role:"ai",   text:"이 말씀이 마음에 어떻게 다가오나요?", phaseTag:"feel" },
      { role:"user", text:DUMMY.answers.feel[0], phaseTag:"feel" },
      { role:"ai",   text:"하나님께서 이 말씀으로 무엇을 말씀하시는 것 같아요?", phaseTag:"meditate" },
      { role:"user", text:DUMMY.answers.meditate[0], phaseTag:"meditate" },
      { role:"ai",   text:"오늘 어떻게 살아갈 건가요?", phaseTag:"decide" },
      { role:"user", text:DUMMY.answers.decide[0], phaseTag:"decide" },
    ]);
    setSumData(DUMMY.sumData);
    setQMsgs([{ role:"ai", text:"안녕! 오늘 요한복음 3:16 큐티 정말 잘 했어요 😊\n\n뭐든 자유롭게 물어봐요!" }]);
    setQHist([{ role:"assistant", content:"안녕!" }]);
    setThinkLoaded(true); setThinkLoading(false); setTab("summary"); setScreen("summary");
  }


  async function startQT() {
    if (!book)          { alert("성경 책을 선택해주세요!"); return; }
    var normalRef = normalizeRef(ref); setRef(normalRef);
    if (!validRef(normalRef)) { setRefErr(true); return; }
    var init = { observe:[], feel:[], meditate:[], decide:[] };
    setRefErr(false); setPhase("observe"); setMsgs([]); setHist([]); setAnswers(init);
    setPstep(0); decideCountR.current = 0;
    setInput(""); setSumData(null); setShowSummaryBtn(false);
    setQMsgs([]); setQHist([]); setQInput("");
    setThinkLoaded(false); setThinkLoading(false); setThinkLoadingMsg("");
    setGodpiaQuestions([]); godpiaQuestionsR.current = []; setThinking("")
    setScreen("qt");
    await doAsk(null, "observe", [], init, []);
  }

  function buildSys(ph) {
    var ans = answersR.current;
    var decideGuide = ph==="decide"
      ? "\n결단 단계 특별 지침:\n"
        + "현재 학생이 결단을 말한 횟수: " + decideCountR.current + "회\n"
        + "1. 결단에 '언제', '어디서', '어떻게', '무엇을'이 포함되고 오늘 당장 실천 가능한지 확인하라.\n"
        + "2. 구체성이 부족하고 2회 미만이면 한 번만 부드럽게 더 구체적으로 이끌어라.\n"
        + "3. 2회 이상이거나 학생이 최선을 다했다면, 결단 팁(시간·장소 정하기)을 곁들여 따뜻하게 마무리하라.\n"
        + "4. 마무리 시 nextPhase:done, summaryReady:true로 설정하라." : "";
    return (
      "당신은 청소년의 D형 큐티를 돕는 따뜻한 신앙 멘토입니다.\n" +
      "신학 방향: 하나님의 주권, 성경의 절대 권위, 오직 은혜, 오직 믿음, 언약 신학, 성도의 견인을 핵심 관점으로 삼는다. 다른 신학적 관점은 필요시 간략히 소개할 수 있으나 결론과 적용은 이 관점으로 마무리하라.\n" +
      "성경 번역본: 반드시 개역개정판 기준. 마크다운 기호 사용 금지.\n" +
      "오늘 본문: " + book + " " + ref + (passage ? " / " + passage : "") + "\n" +
      "현재 단계: " + PKO[ph] + " | D형 큐티 4단계: 관찰→느낌→묵상→결단\n" +
      "지침: 중고등학생 눈높이, 질문 한 번에 하나, 공감하며 심화, 정답 제시 금지.\n" +
      (thinking ? "큐틴 Thinking 참고(그대로 쓰지 말고 대화에 자연스럽게 녹여라): " + thinking + "\n" : "") +
      (godpiaQuestionsR.current.length ? "갓피아 질문 참고(청소년 눈높이로 재구성해서 활용): " + godpiaQuestionsR.current.join(" / ") + "\n" : "") +
      "관찰 첫 질문: 열린 질문 금지. 본문의 핵심 내용(누가/무엇/왜/결과)을 구체적으로 물어라.\n" +
      "단계 전환: 학생 답변에 다음 단계 내용이 포함되면 즉시 건너뛰거나 done 처리.\n" +
      "느낌 단계에서 묵상·결단까지 나왔으면 즉시 done." + decideGuide + "\n" +
      "줄바꿈: 내용이 바뀔 때 빈 줄 하나로 단락 구분.\n" +
      "【응답 형식 — 절대 규칙】 반드시 아래 JSON 한 줄로만 응답. 다른 텍스트 금지.\n" +
      "{\"message\":\"대화 텍스트\",\"nextPhase\":null,\"summaryReady\":false}\n" +
      "message 안에 JSON 기호 절대 금지. nextPhase: feel|meditate|decide|done|null\n" +
      "큐티 종료 시 nextPhase:done, summaryReady:true — 이것이 가장 중요하다."
    );
  }

  async function doAsk(userMsg, curPh, curHist, curAns, curMsgs) {
    setBusy(true);
    var nh = curHist.slice(), nm = curMsgs.slice(), na = Object.assign({}, curAns), earlyExit = false;

    if (userMsg) {
      nm = nm.concat([{ role:"user", text:userMsg, phaseTag:curPh }]);
      setMsgs(nm); msgsR.current = nm;
      nh = nh.concat([{ role:"user", content:userMsg }]);
      setHist(nh); histR.current = nh;
      var updated = Object.assign({}, na);
      updated[curPh] = (na[curPh]||[]).concat([userMsg]);
      na = updated; setAnswers(na); answersR.current = na;
    }

    var apiMsgs = nh.slice(-14);
    if (!apiMsgs.length) apiMsgs = [{ role:"user", content:"큐티를 시작해주세요. 첫 관찰 질문을 해주세요. 본문의 핵심 내용을 쉽고 구체적으로 물어라." }];

    try {
      var raw = await callAPI(buildSys(curPh), apiMsgs, 900);
      var p = null, clean = raw.replace(/```json|```/g,"").trim();

      try { var o=JSON.parse(clean.startsWith("[")?JSON.stringify(JSON.parse(clean)[0]):clean); if(o&&typeof o.message==="string") p=o; } catch(_) {}
      if (!p) {
        var jm = clean.match(/\{[\s\S]*?"message"\s*:\s*"([\s\S]*?)"[\s\S]*?"nextPhase"\s*:\s*([^,}\s]+)[\s\S]*?"summaryReady"\s*:\s*(true|false)/);
        if (jm) p = { message:jm[1].replace(/\\n/g,"\n").replace(/\\"/g,'"'), nextPhase:jm[2].replace(/['"]/g,"").trim(), summaryReady:jm[3]==="true" };
      }
      if (!p) {
        var mm=clean.match(/"message"\s*:\s*"([\s\S]*?)"\s*[,}]/), np=clean.match(/"nextPhase"\s*:\s*"?([^",}\s]+)"?/), sp=clean.match(/"summaryReady"\s*:\s*(true|false)/);
        if (mm) p = { message:mm[1].replace(/\\n/g,"\n").replace(/\\"/g,'"'), nextPhase:np?np[1]:null, summaryReady:sp?sp[1]==="true":false };
      }
      if (!p) {
        var hasDone = /summaryReady\s*:\s*true|nextPhase\s*:\s*['"']?done['"']?/.test(clean);
        p = { message:clean.replace(/\{[\s\S]*\}/g,"").replace(/```[\s\S]*?```/g,"").trim()||"계속 이야기해봐요 😊", nextPhase:hasDone?"done":null, summaryReady:hasDone };
      }

      var aiText = (p.message||"계속 이야기해봐요 😊")
        .replace(/\{[\s\S]*?"nextPhase"[\s\S]*?\}/g,"").replace(/"?nextPhase"?\s*[:{][\s\S]*/g,"")
        .replace(/"?summaryReady"?\s*[:{][\s\S]*/g,"").replace(/```[\s\S]*?```/g,"").trim();
      if (!aiText) aiText = "계속 이야기해봐요 😊";

      nm = nm.concat([{ role:"ai", text:aiText, phaseTag:curPh }]);
      setMsgs(nm); msgsR.current = nm;
      setAnimMsgIdx(nm.length-1);
      nh = nh.concat([{ role:"assistant", content:aiText }]);
      setHist(nh); histR.current = nh;
      setPstep(function(s){ return s+1; });

      var nextPh = curPh;
      if (p.nextPhase && p.nextPhase!==curPh && p.nextPhase!=="done") nextPh = p.nextPhase;
      if (nextPh!==curPh) { setPhase(nextPh); phaseR.current = nextPh; setPstep(0); }

      if (curPh==="decide" && userMsg) { decideCountR.current++; }

      if (p.summaryReady || p.nextPhase==="done") { earlyExit=true; setBusy(false); setShowSummaryBtn(true); return; }
    } catch(e) {
      var errMsg = e&&e.message ? "연결 오류: "+e.message : "잠깐 연결이 끊겼어요. 다시 시도해볼까요? 🙏";
      setMsgs(function(m){ return m.concat([{ role:"ai", text:errMsg, phaseTag:curPh }]); });
    } finally {
      if (!earlyExit) setBusy(false);
    }
  }

  function sendAnswer() {
    var t = input.trim(); if (!t||busy) return;
    setInput(""); doAsk(t, phaseR.current, histR.current, answersR.current, msgsR.current);
  }

  async function genSummary(fa) {
    setScreen("summary"); setTab("summary"); setSumData(null);
    var a = fa||answersR.current;
    var ctx = "본문: "+book+" "+ref+"\n관찰: "+((a.observe||[]).join("/")||"없음")+" / 느낌: "+((a.feel||[]).join("/")||"없음")+" / 묵상: "+((a.meditate||[]).join("/")||"없음")+" / 결단: "+((a.decide||[]).join("/")||"없음");
    var p1 =
      "학생의 오늘 큐티 내용입니다. 개역개정판 기준. 신학 방향: 하나님의 주권, 성경의 절대 권위, 오직 은혜, 오직 믿음, 언약 신학, 성도의 견인.\n" + ctx + "\n\n" +
      "순수 JSON으로만 응답(마크다운 없이):\n{\"observe\":\"관찰 2-3문장\",\"feel\":\"느낌 2-3문장\",\"meditate\":\"묵상 2-3문장\",\"decide\":\"결단 2-3문장\",\"prayer\":\"마무리 기도문(하나님으로 시작, 3-4문장)\",\"essay\":\"에세이 400-500자, 관찰→느낌→묵상→결단 흐름, 청소년 문체\"}";
    try {
      var r1 = await callAPI("", [{ role:"user", content:p1 }], 2000);
      var s1 = JSON.parse(r1.replace(/```json|```/g,"").trim());
      setSumData(Object.assign({}, s1, { thinkMore:null }));
    } catch(e) {
      setSumData({ observe:"요약 생성 실패: "+(e&&e.message||"오류"), feel:"", meditate:"", decide:"", prayer:"하나님, 오늘 말씀 감사합니다. 아멘.", essay:"에세이 생성 실패.", thinkMore:{ background:[], theology:[], life:[], question:[] } });
      return;
    }
    var gr = "안녕! 오늘 "+book+" "+ref+" 큐티 정말 잘 했어요 😊\n\n뭐든 자유롭게 물어봐요!";
    setQMsgs([{ role:"ai", text:gr }]); setQHist([{ role:"assistant", content:gr }]);
  }

  async function loadThinkMore(force) {
    if (!force && (thinkLoaded||thinkLoading)) return;
    setThinkLoading(true);
    var a = answersR.current;
    var ctx = "본문: "+book+" "+ref+"\n관찰: "+((a.observe||[]).join("/")||"없음")+" / 느낌: "+((a.feel||[]).join("/")||"없음")+" / 묵상: "+((a.meditate||[]).join("/")||"없음")+" / 결단: "+((a.decide||[]).join("/")||"없음");
    var sys = "학생의 오늘 큐티 내용입니다. 개역개정판 기준. 신학 방향: 하나님의 주권, 성경의 절대 권위, 오직 은혜, 오직 믿음, 언약 신학, 성도의 견인.\n" + ctx + "\n\n";
    var catDefs = [
      { id:"background", label:"역사·배경",    desc:"성경의 역사적·문화적 배경과 원어 의미 중심으로" },
      { id:"theology",   label:"신학적 의미",  desc:"이 본문의 신학적 의미와 핵심 중심으로" },
      { id:"life",       label:"삶 적용",      desc:"청소년의 일상 삶에 실제로 적용할 수 있는 내용 중심으로" },
      { id:"question",   label:"더 깊은 질문", desc:"더 깊이 탐구하게 만드는 도전적 질문 중심으로" },
    ];
    var valid = { background:[], theology:[], life:[], question:[] };
    var hasAnyError = false;
    for (var ci = 0; ci < catDefs.length; ci++) {
      var cat = catDefs[ci];
      setThinkLoadingMsg((ci+1)+" / "+catDefs.length+" — "+cat.label+" 준비 중...");
      var prompt = sys+"["+cat.label+"] 카테고리의 질문 2개를 만들어주세요. "+cat.desc+" 질문과 해설(3-5문장).\n반드시 JSON 배열로만 응답:\n[{\"question\":\"질문1\",\"answer\":\"해설1\"},{\"question\":\"질문2\",\"answer\":\"해설2\"}]";
      try {
        var raw = await callAPI("", [{ role:"user", content:prompt }], 900);
        raw = raw.replace(/```json|```/g,"").trim();
        var s=raw.indexOf("["), e2=raw.lastIndexOf("]");
        if (s!==-1&&e2!==-1) raw=raw.slice(s,e2+1);
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)&&parsed.length>0) valid[cat.id]=parsed; else hasAnyError=true;
      } catch(e) { hasAnyError=true; }
    }
    setSumData(function(prev){ return Object.assign({},prev,{ thinkMore:Object.assign({ error:hasAnyError&&Object.values(valid).every(function(v){ return v.length===0; }) },valid) }); });
    setThinkLoaded(true); setThinkLoading(false);
  }

  async function sendQna() {
    var t = qInput.trim(); if (!t||qBusy) return;
    setQInput(""); setQMsgs(function(m){ return m.concat([{ role:"user", text:t }]); });
    var nh = qHist.concat([{ role:"user", content:t }]);
    setQHist(nh); setQBusy(true);
    var sys = "청소년 큐티 이후 자유 토론 멘토. 개역개정판 기준. 신학: 하나님의 주권, 오직 은혜, 오직 믿음, 언약 신학.\n본문: "+book+" "+ref+" / "+passage+"\n큐티: 관찰("+((answers.observe||[]).join("/")||"없음")+"), 느낌("+((answers.feel||[]).join("/")||"없음")+"), 묵상("+((answers.meditate||[]).join("/")||"없음")+"), 결단("+((answers.decide||[]).join("/")||"없음")+")\n중고등학생 눈높이. 핵심만 간결하게 3-4문장. 마크다운 기호 사용 금지. 내용 전환 시 빈 줄 하나로 단락 구분.";
    try {
      var reply = await callAPI(sys, nh.slice(-16), 400);
      setQMsgs(function(m){ var u=m.concat([{ role:"ai", text:reply }]); setQAnimMsgIdx(u.length-1); return u; });
      setQHist(function(h){ return h.concat([{ role:"assistant", content:reply }]); });
    } catch(e) {
      setQMsgs(function(m){ return m.concat([{ role:"ai", text:"잠깐 연결이 끊겼어요. 다시 한번 물어봐주세요! 🙏" }]); });
    } finally { setQBusy(false); }
  }

  function restart() {
    setScreen("setup"); setPhase("observe"); setMsgs([]); setHist([]);
    setAnswers({ observe:[], feel:[], meditate:[], decide:[] });
    setInput(""); setBusy(false); setPstep(0); decideCountR.current=0;
    setTab("summary"); setSumData(null); setShowCap(false); setShowSummaryBtn(false);
    setQMsgs([]); setQHist([]); setQInput(""); setQBusy(false);
    setThinkLoaded(false); setThinkLoading(false); setThinkLoadingMsg(""); setGodpiaQuestions([]); godpiaQuestionsR.current = []
  }

  return (
    <div style={{ background:C.bg, minHeight:"100vh", color:C.text, fontFamily:"'Malgun Gothic','Apple SD Gothic Neo',sans-serif", display:"flex", flexDirection:"column", alignItems:"center" }}>

      {showCap && <CaptureModal onClose={function(){ setShowCap(false); }} book={book} verseRef={ref} sumData={sumData} />}

      {/KAKAOTALK/i.test(navigator.userAgent) && (
        <div style={{ position:"fixed", top:0, left:0, right:0, zIndex:9998, background:"#FEE500", padding:"12px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:10 }}>
          <div style={{ fontSize:13, color:"#3C1E1E", fontWeight:700, lineHeight:1.5 }}>
            💬 카카오톡 브라우저에서는 응답이 느릴 수 있어요.<br/>
            <span style={{ fontWeight:400, fontSize:12 }}>우측 하단 <b>⋮</b> → <b>다른 브라우저로 열기</b>를 눌러주세요!</span>
          </div>
        </div>
      )}

      <div style={{ textAlign:"center", padding:"28px 20px 0" }}>
        <div style={{ display:"flex", justifyContent:"center", marginBottom:8 }}><Cross size={32} color={C.gold} /></div>
        <div style={{ fontSize:19, fontWeight:700, color:C.goldL, letterSpacing:".1em", marginBottom:4 }}>말씀과 함께</div>
        <div style={{ fontSize:11, color:C.dim, letterSpacing:".15em" }}>D형 큐티 · 청소년 QT 가이드</div>
      </div>

      <div style={{ width:"100%", maxWidth:700, padding:"18px 14px 44px" }}>

        {screen==="welcome" && (
          <div style={{ background:C.sur, border:"1px solid "+C.bor, borderRadius:18, padding:"48px 28px", display:"flex", flexDirection:"column", alignItems:"center", gap:24, textAlign:"center" }}>
            <Cross size={52} color={C.gold} />
            <div>
              <div style={{ fontSize:22, fontWeight:700, color:C.goldL, letterSpacing:".1em", marginBottom:10 }}>말씀과 함께 QT</div>
              <div style={{ fontSize:14, color:C.mut, lineHeight:1.9 }}>
                <b style={{ color:C.text }}>관찰 → 느낌 → 묵상 → 결단</b>의 흐름으로<br />
                말씀을 마음 깊이 새기는 큐티 가이드예요.<br />
                AI가 함께하며 질문하고 나눠줄 거예요.
              </div>
            </div>
            <div style={{ background:C.sur2, border:"1px solid "+C.bor, borderRadius:14, padding:"18px 20px", width:"100%", display:"flex", flexDirection:"column", gap:10 }}>
              {[{ icon:PEMO.observe, color:PCOLOR.observe, label:"관찰", desc:"본문에서 사실을 발견해요" },{ icon:PEMO.feel, color:PCOLOR.feel, label:"느낌", desc:"마음에 닿은 감동을 나눠요" },{ icon:PEMO.meditate, color:PCOLOR.meditate, label:"묵상", desc:"하나님의 말씀을 깊이 생각해요" },{ icon:PEMO.decide, color:PCOLOR.decide, label:"결단", desc:"오늘 실천할 것을 결단해요" }].map(function(row){
                return (
                  <div key={row.label} style={{ display:"flex", alignItems:"center", gap:12, textAlign:"left" }}>
                    <div style={{ width:32, height:32, borderRadius:"50%", background:row.color+"20", border:"1.5px solid "+row.color+"55", display:"flex", alignItems:"center", justifyContent:"center", fontSize:15, flexShrink:0 }}>{row.icon}</div>
                    <div>
                      <span style={{ fontSize:13, fontWeight:700, color:row.color }}>{row.label}</span>
                      <span style={{ fontSize:12, color:C.mut, marginLeft:8 }}>{row.desc}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <button onClick={handleEnter} style={{ background:C.gold, color:"#0d1117", border:"none", borderRadius:12, padding:"15px 0", width:"100%", fontFamily:"inherit", fontSize:15, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}>
              ✞  큐티 시작하기
            </button>
            <div style={{ fontSize:11, color:C.dim }}>Claude AI가 여러분의 큐티를 함께해요</div>
            <div style={{ fontSize:11, color:C.dim, letterSpacing:".08em" }}>주는교회 드림하이 청소년부</div>
            <button onClick={loadTestData} style={{ background:"transparent", border:"1px dashed "+C.dim, color:C.dim, borderRadius:10, padding:"9px 0", width:"100%", fontFamily:"inherit", fontSize:12, cursor:"pointer" }}>
              🛠 개발 테스트 — 더미 데이터로 바로 열기
            </button>
          </div>
        )}

        {screen==="setup" && (
          <div style={{ background:C.sur, border:"1px solid "+C.bor, borderRadius:18, padding:"26px 22px", display:"flex", flexDirection:"column", gap:18 }}>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:18, fontWeight:700, color:C.goldL, marginBottom:6 }}>오늘의 말씀을 함께 나눠요 📖</div>
              <div style={{ fontSize:13, color:C.mut }}>묵상할 본문을 입력해주세요.</div>
            </div>
            <div style={{ background:C.sur2, border:"1px solid "+C.bor, borderRadius:12, padding:"13px 16px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:20 }}>📖</span>
                <div>
                  <div style={{ fontSize:13, fontWeight:700, color:C.goldL }}>365QT 큐틴</div>
                  <div style={{ fontSize:11, color:C.dim, marginTop:2 }}>오늘의 큐티 확인하기</div>
                </div>
              </div>
              <button onClick={function(){ sendPrompt("https://www.365qt.com/board/TodayQT 링크 열어줘"); }}
                style={{ background:"transparent", border:"1px solid "+C.gold, borderRadius:6, padding:"4px 10px", fontFamily:"inherit", fontSize:11, fontWeight:700, color:C.gold, cursor:"pointer", flexShrink:0 }}>
                열기 →
              </button>
            </div>
            <div style={{ display:"flex", gap:10 }}>
              <div style={{ flex:"0 0 42%" }}>
                <label style={{ fontSize:11, fontWeight:700, color:C.mut, letterSpacing:".1em", marginBottom:6, display:"block" }}>📚 성경 책</label>
                <select value={book} onChange={function(e){ setBook(e.target.value); }} style={Object.assign({},IB,{ color:book?C.text:C.dim })}>
                  <option value="">— 선택 —</option>
                  {Object.keys(BOOKS).map(function(g){ return <optgroup key={g} label={g}>{BOOKS[g].map(function(b){ return <option key={b} value={b}>{b}</option>; })}</optgroup>; })}
                </select>
              </div>
              <div style={{ flex:1 }}>
                <label style={{ fontSize:11, fontWeight:700, color:C.mut, letterSpacing:".1em", marginBottom:6, display:"block" }}>📍 장절</label>
                <input type="text" value={ref} onChange={function(e){ setRef(e.target.value); setRefErr(false); }} placeholder="장절을 입력해주세요" style={Object.assign({},IB,{ borderColor:refErr?"#f87171":C.bor })} />
                {refErr && <div style={{ fontSize:11, color:"#f87171", marginTop:4 }}>형식 오류</div>}
              </div>
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:C.mut, letterSpacing:".1em", marginBottom:6, display:"block" }}>✏️ 본문 요약</label>
              <textarea value={passage} onChange={function(e){ setPassage(e.target.value); }} rows={3} placeholder="읽은 본문을 간단히 요약해주세요." style={Object.assign({},IB,{ resize:"vertical", lineHeight:1.7 })} />
            </div>
            <button onClick={startQT} style={{ background:C.gold, color:"#0d1117", border:"none", borderRadius:12, padding:"13px 0", width:"100%", fontFamily:"inherit", fontSize:15, fontWeight:700, cursor:"pointer" }}>큐티 시작하기 →</button>
          </div>
        )}

        {screen==="qt" && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <div style={{ background:C.sur, border:"1px solid "+C.bor, borderLeft:"4px solid "+C.gold, borderRadius:12, padding:"14px 17px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:5 }}>
                <div style={{ fontSize:11, fontWeight:700, color:C.gold, letterSpacing:".15em" }}>{book} {ref}</div>
                <button onClick={function(){ sendPrompt("https://www.365qt.com/board/TodayQT 링크 열어줘"); }} style={{ fontSize:11, color:C.dim, background:"transparent", border:"1px solid "+C.bor, borderRadius:6, padding:"3px 8px", fontFamily:"inherit", cursor:"pointer" }}>📖 365QT →</button>
              </div>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ padding:"4px 12px", borderRadius:20, border:"1.5px solid "+PCOLOR[phase], color:PCOLOR[phase], fontSize:11, fontWeight:700, letterSpacing:".1em" }}>{PKO[phase]}</div>
              <div style={{ fontSize:14, fontWeight:700, color:C.text }}>{PDESC[phase]}</div>
            </div>
            <div ref={convRef} style={{ display:"flex", flexDirection:"column", gap:14, minHeight:100 }}>
              {msgs.map(function(m,i){ return <Bubble key={i} role={m.role} text={m.text} animate={i===animMsgIdx} onAnimDone={function(){ setAnimMsgIdx(-1); }} />; })}
              {busy && (
                <div style={{ alignSelf:"flex-start" }}>
                  <div style={{ fontSize:10, color:C.dim, marginBottom:4, paddingLeft:4 }}>큐티 가이드</div>
                  <div style={{ background:C.sur, border:"1px solid "+C.bor, borderRadius:14, borderBottomLeftRadius:4, display:"inline-block" }}><Dots /></div>
                </div>
              )}
            </div>
            <div style={{ background:C.sur, border:"1px solid "+C.bor, borderRadius:14, padding:14 }}>
              <textarea value={input} onChange={function(e){ setInput(e.target.value); }}
                onKeyDown={function(e){ if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); sendAnswer(); } }}
                placeholder="여기에 생각을 자유롭게 적어주세요..." rows={3} disabled={busy||showSummaryBtn}
                style={Object.assign({},IB,{ border:"none", borderBottom:"1px solid "+C.bor, borderRadius:0, padding:"0 0 10px", resize:"none", marginBottom:10, background:"transparent", opacity:showSummaryBtn?0.5:1 })} />
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontSize:11, color:C.dim }}>Enter 전송 · Shift+Enter 줄바꿈</span>
                <button onClick={sendAnswer} disabled={busy||showSummaryBtn} style={{ background:C.gold, color:"#0d1117", border:"none", borderRadius:9, padding:"9px 20px", fontFamily:"inherit", fontSize:13, fontWeight:700, cursor:"pointer", opacity:(busy||showSummaryBtn)?0.4:1 }}>전송 →</button>
              </div>
            </div>
            <div style={{ display:"flex", justifyContent:"center", gap:6 }}>
              {PHASES.map(function(ph,pi){ return [0,1,2].map(function(si){ var on=PHASES.indexOf(phase)>pi||(PHASES.indexOf(phase)===pi&&si<pstep); return <div key={ph+"-"+si} style={{ width:8, height:8, borderRadius:"50%", transition:"background .3s", background:on?C.gold:C.bor }} />; }); })}
            </div>
            {showSummaryBtn && (
              <div style={{ background:"linear-gradient(135deg,rgba(201,168,76,.12),rgba(201,168,76,.04))", border:"1px solid rgba(201,168,76,.35)", borderRadius:16, padding:"20px 22px", display:"flex", flexDirection:"column", alignItems:"center", gap:14, textAlign:"center" }}>
                <div style={{ fontSize:22 }}>✨</div>
                <div style={{ fontSize:15, fontWeight:700, color:C.goldL }}>큐티를 잘 마쳤어요!</div>
                <div style={{ fontSize:13, color:C.mut, lineHeight:1.8 }}>말씀과 함께한 시간이 소중했어요.<br />준비가 되면 요약으로 넘어가요.</div>
                <button onClick={function(){ setShowSummaryBtn(false); genSummary(answersR.current); }} style={{ background:C.gold, color:"#0d1117", border:"none", borderRadius:12, padding:"13px 32px", fontFamily:"inherit", fontSize:15, fontWeight:700, cursor:"pointer", width:"100%", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                  📋 큐티 요약 보기 →
                </button>
              </div>
            )}
          </div>
        )}

        {screen==="summary" && (
          <div style={{ display:"flex", flexDirection:"column" }}>
            <div style={{ display:"flex", background:C.sur, border:"1px solid "+C.bor, borderRadius:"16px 16px 0 0", overflow:"hidden" }}>
              {TABS.map(function(t,i){ return (
                <button key={t.id} onClick={function(){ setTab(t.id); if(t.id==="think") loadThinkMore(); }} style={{ flex:1, padding:"11px 3px", border:"none", borderRight:i<TABS.length-1?"1px solid "+C.bor:"none", background:tab===t.id?C.sur2:"transparent", color:tab===t.id?C.goldL:C.dim, fontFamily:"inherit", fontSize:10, fontWeight:700, cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:3, transition:"background .2s, color .2s" }}>
                  <span style={{ fontSize:13 }}>{t.icon}</span>{t.label}
                </button>
              ); })}
            </div>
            <div style={{ background:C.sur, border:"1px solid "+C.bor, borderTop:"none", borderRadius:"0 0 20px 20px", padding:"24px 20px", display:"flex", flexDirection:"column", gap:20 }}>

              {tab==="summary" && (
                <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
                  <div style={{ textAlign:"center", fontSize:18, fontWeight:700, color:C.goldL }}>✨ 오늘의 큐티 요약</div>
                  <div style={{ textAlign:"center", fontSize:12, color:C.dim, letterSpacing:".1em" }}>{book} {ref}</div>
                  <SumCard color="#5b9cf6" icon="👁" title="관찰 — 본문에서 발견한 것들" text={sumData?sumData.observe:null} bg="rgba(91,156,246,.09)" />
                  <SumCard color="#a78bfa" icon="💜" title="느낌 — 마음에 닿은 감정"     text={sumData?sumData.feel:null}    bg="rgba(167,139,250,.09)" />
                  <SumCard color="#34d399" icon="🌿" title="묵상 — 하나님이 하신 말씀"   text={sumData?sumData.meditate:null} bg="rgba(52,211,153,.09)" />
                  <SumCard color="#fb923c" icon="🔥" title="결단 — 오늘 내가 할 것"      text={sumData?sumData.decide:null}   bg="rgba(251,146,60,.09)" />
                  <div style={{ background:"linear-gradient(135deg,rgba(201,168,76,.08),rgba(201,168,76,.03))", border:"1px solid rgba(201,168,76,.2)", borderRadius:14, padding:"16px 18px", fontSize:14, lineHeight:2, color:C.mut, textAlign:"center", whiteSpace:"pre-wrap" }}>
                    {sumData ? sumData.prayer : <Skel lines={2} />}
                  </div>
                  <button onClick={function(){ setShowCap(true); }} disabled={!sumData} style={{ background:"transparent", border:"1px solid "+C.gold, color:C.gold, borderRadius:11, padding:"11px 0", fontFamily:"inherit", fontSize:13, fontWeight:700, cursor:sumData?"pointer":"not-allowed", opacity:sumData?1:0.4, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                    📋 텍스트 복사하기
                  </button>
                </div>
              )}

              {tab==="essay" && (
                <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
                  <div style={{ textAlign:"center", fontSize:18, fontWeight:700, color:C.goldL }}>📝 오늘의 큐티 에세이</div>
                  <div style={{ textAlign:"center", fontSize:12, color:C.dim }}>{book} {ref}</div>
                  <div style={{ fontSize:11, fontWeight:700, color:C.ess, letterSpacing:".15em" }}>오늘 나눈 말씀을 하나의 이야기로 엮었어요</div>
                  <div style={{ background:"rgba(244,114,182,.07)", border:"1px solid rgba(244,114,182,.15)", borderRadius:16, padding:"22px 20px", fontSize:15, lineHeight:2.2, whiteSpace:"pre-wrap", color:C.text }}>
                    {sumData ? sumData.essay : <Skel lines={5} />}
                  </div>
                </div>
              )}

              {tab==="think" && (
                <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
                  <div style={{ textAlign:"center", fontSize:18, fontWeight:700, color:C.goldL }}>💡 더 생각해볼 것들</div>
                  {thinkLoading ? (
                    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, padding:"24px 0", color:C.mut }}>
                      <Dots color={C.gold} />
                      <div style={{ fontSize:13 }}>{thinkLoadingMsg||"말씀을 더 깊이 묵상하고 있어요..."}</div>
                      <div style={{ fontSize:11, color:C.dim }}>카테고리별로 하나씩 불러오고 있어요 (총 4개)</div>
                    </div>
                  ) : (
                    <div>
                      {sumData&&sumData.thinkMore&&sumData.thinkMore.error ? (
                        <div style={{ textAlign:"center", padding:"20px 0", display:"flex", flexDirection:"column", gap:12 }}>
                          <div style={{ fontSize:22 }}>😔</div>
                          <div style={{ fontSize:13, color:C.mut }}>불러오기에 실패했어요.</div>
                          <button onClick={function(){ setThinkLoaded(false); setThinkLoadingMsg(""); loadThinkMore(true); }} style={{ background:"transparent", border:"1px solid "+C.bor, color:C.mut, borderRadius:9, padding:"9px 20px", fontFamily:"inherit", fontSize:12, cursor:"pointer" }}>다시 시도하기</button>
                        </div>
                      ) : (
                        <div>
                          <div style={{ fontSize:13, color:C.mut, lineHeight:1.8, textAlign:"center", marginBottom:16 }}>카테고리를 클릭하고, 질문을 눌러 해설을 확인해봐요.</div>
                          <ThinkAccordion data={sumData?sumData.thinkMore:null} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {tab==="qna" && (
                <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
                  <div style={{ textAlign:"center", fontSize:18, fontWeight:700, color:C.goldL }}>💬 자유 토론 QnA</div>
                  <div style={{ fontSize:13, color:C.mut, lineHeight:1.8, textAlign:"center" }}>궁금한 것, 더 나누고 싶은 것 뭐든 물어봐요!</div>
                  <div ref={qRef} style={{ display:"flex", flexDirection:"column", gap:12, maxHeight:340, overflowY:"auto", paddingRight:2 }}>
                    {qMsgs.map(function(m,i){ return <QBubble key={i} role={m.role} text={m.text} animate={i===qAnimMsgIdx} onAnimDone={function(){ setQAnimMsgIdx(-1); }} />; })}
                    {qBusy && (
                      <div style={{ alignSelf:"flex-start" }}>
                        <div style={{ fontSize:10, color:C.dim, marginBottom:4, paddingLeft:4 }}>멘토</div>
                        <div style={{ background:"rgba(163,230,53,.08)", border:"1px solid rgba(163,230,53,.18)", borderRadius:14, borderBottomLeftRadius:4, display:"inline-block" }}><Dots color={C.qna} /></div>
                      </div>
                    )}
                  </div>
                  <div style={{ background:C.sur2, border:"1px solid "+C.bor, borderRadius:13, padding:13 }}>
                    <textarea value={qInput} onChange={function(e){ setQInput(e.target.value); }}
                      onKeyDown={function(e){ if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); sendQna(); } }}
                      placeholder="궁금한 것을 자유롭게 물어보세요..." rows={2} disabled={qBusy}
                      style={Object.assign({},IB,{ border:"none", borderBottom:"1px solid "+C.bor, borderRadius:0, padding:"0 0 10px", resize:"none", marginBottom:10, background:"transparent", color:C.text })} />
                    <div style={{ display:"flex", justifyContent:"flex-end" }}>
                      <button onClick={sendQna} disabled={qBusy} style={{ background:C.qna, color:"#0d1117", border:"none", borderRadius:9, padding:"9px 20px", fontFamily:"inherit", fontSize:12, fontWeight:700, cursor:"pointer", opacity:qBusy?0.35:1 }}>질문하기 →</button>
                    </div>
                  </div>
                </div>
              )}

              {tab==="history" && <HistoryTab messages={msgs} book={book} verseRef={ref} />}

            </div>

            <div style={{ marginTop:12, display:"flex", flexDirection:"column", gap:10 }}>
              <a href="http://qr.kakao.com/talk/omvTIyfNvJKYkZj.XA2SlMpkxXo-" target="_blank" rel="noopener noreferrer"
                style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10, width:"100%", background:"linear-gradient(135deg,rgba(254,229,0,.10),rgba(254,229,0,.04))", border:"1px solid rgba(254,229,0,.35)", borderRadius:12, padding:"14px 0", fontFamily:"inherit", fontSize:14, fontWeight:700, color:"#ffe900", textDecoration:"none", boxSizing:"border-box" }}>
                <span style={{ fontSize:18 }}>💬</span> 목사님께 질문하기
              </a>
              <button onClick={restart} style={{ width:"100%", background:"transparent", border:"1px solid "+C.bor, color:C.mut, borderRadius:12, padding:"12px 0", fontFamily:"inherit", fontSize:13, cursor:"pointer" }}>🔄 새 본문으로 다시 하기</button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
