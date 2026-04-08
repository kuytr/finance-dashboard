import { useState, useMemo, useEffect, useRef } from "react";

const FONT = `@import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,400&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&display=swap');`;

const CATEGORIES = ["Food & Dining","Transport","Shopping","Health","Utilities","Entertainment","Travel","Freelance","Salary","Investment"];
const COLORS = {
  "Food & Dining":"#e06c4c",
  "Transport":"#5b8af0",
  "Shopping":"#b06be8",
  "Health":"#3dbf7e",
  "Utilities":"#f0a93b",
  "Entertainment":"#e85c8a",
  "Travel":"#34c2cc",
  "Freelance":"#7ecf5a",
  "Salary":"#4da6ff",
  "Investment":"#f5c842",
};

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function generateTransactions() {
  const txns = [];
  let id = 1;
  const now = new Date(2026,3,8);
  for (let i = 179; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const count = Math.floor(Math.random()*3)+1;
    for (let j = 0; j < count; j++) {
      const isIncome = Math.random() < 0.18;
      const cat = isIncome
        ? (Math.random()<0.6?"Salary":"Freelance")
        : CATEGORIES.filter(c=>!["Salary","Freelance","Investment"].includes(c))[Math.floor(Math.random()*7)];
      const amt = isIncome
        ? (cat==="Salary" ? (date.getDate()===1||date.getDate()===15?Math.round(2800+Math.random()*1200):null) : Math.round(300+Math.random()*1200))
        : Math.round(10+Math.random()*290);
      if (amt === null) continue;
      txns.push({
        id: id++,
        date: date.toISOString().split("T")[0],
        description: getDesc(cat, isIncome),
        category: cat,
        amount: isIncome ? amt : -amt,
        type: isIncome ? "income" : "expense",
        note: "",
      });
    }
  }
  return txns.sort((a,b) => b.date.localeCompare(a.date));
}

function getDesc(cat, income) {
  const map = {
    "Food & Dining":["Zomato","Swiggy","Cafe Coffee Day","Barbeque Nation","Paradise Biriyani"],
    "Transport":["Ola Cab","Uber","BMTC Pass","Namma Metro","Rapido"],
    "Shopping":["Amazon","Flipkart","Myntra","H&M","Westside"],
    "Health":["Pharmacy","Apollo Clinic","Gym Membership","Yoga Studio","Lenskart"],
    "Utilities":["BESCOM","Airtel Broadband","BWSSB","OTT Subscription","Gas Bill"],
    "Entertainment":["BookMyShow","Netflix","Spotify","Gaming","Weekend Event"],
    "Travel":["IndiGo","MakeMyTrip","Oyo Rooms","Cleartrip","KSRTC"],
    "Freelance":["Client Payment","Consulting Fee","Design Contract","Dev Project","Tutoring"],
    "Salary":["Monthly Salary","Performance Bonus","Salary Credit"],
    "Investment":["Mutual Fund","SIP","Stock Purchase","Dividend","FD Interest"],
  };
  const arr = map[cat]||["Transaction"];
  return arr[Math.floor(Math.random()*arr.length)];
}

const INIT_TXNS = generateTransactions();

function fmtCurrency(n, compact=false) {
  if (compact && Math.abs(n) >= 1000) return (n<0?"-":"")+"₹"+Math.abs((n/1000)).toFixed(1)+"k";
  return (n<0?"-":"")+"₹"+Math.abs(n).toLocaleString("en-IN",{minimumFractionDigits:0,maximumFractionDigits:0});
}

function fmtDate(d) {
  const dt = new Date(d+"T00:00:00");
  return dt.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
}

const ROLES = ["viewer","admin"];

export default function App() {
  const [dark, setDark] = useState(true);
  const [role, setRole] = useState("admin");
  const [txns, setTxns] = useState(INIT_TXNS);
  const [tab, setTab] = useState("dashboard");
  const [filterType, setFilterType] = useState("all");
  const [filterCat, setFilterCat] = useState("all");
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [showModal, setShowModal] = useState(false);
  const [editTxn, setEditTxn] = useState(null);
  const [form, setForm] = useState({date:"",description:"",category:"Food & Dining",amount:"",type:"expense",note:""});
  const [chartMode, setChartMode] = useState("area");
  const [monthRange, setMonthRange] = useState(6);

  const bg = dark ? "#0d0f14" : "#f4f3ef";
  const surface = dark ? "#161a22" : "#ffffff";
  const surface2 = dark ? "#1e2330" : "#f0ede8";
  const surface3 = dark ? "#252b3b" : "#e8e4de";
  const border = dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
  const border2 = dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.15)";
  const txt = dark ? "#e8e9ed" : "#1a1a1a";
  const txt2 = dark ? "#8891a8" : "#6b6b6b";
  const txt3 = dark ? "#545f7a" : "#9b9b9b";
  const accent = "#5b8af0";
  const green = "#3dbf7e";
  const red = "#e06c4c";

  const now = new Date(2026,3,8);
  const curMonth = now.getMonth();
  const curYear = now.getFullYear();

  const summary = useMemo(() => {
    let income=0, expense=0;
    txns.forEach(t => {
      if (t.amount>0) income+=t.amount;
      else expense+=Math.abs(t.amount);
    });
    return { balance: income-expense, income, expense };
  }, [txns]);

  const monthlyData = useMemo(() => {
    const map = {};
    for (let i=monthRange-1; i>=0; i--) {
      const d = new Date(curYear, curMonth-i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
      map[key] = { label: MONTHS[d.getMonth()], income:0, expense:0 };
    }
    txns.forEach(t => {
      const key = t.date.slice(0,7);
      if (map[key]) {
        if (t.amount>0) map[key].income+=t.amount;
        else map[key].expense+=Math.abs(t.amount);
      }
    });
    return Object.values(map);
  }, [txns, monthRange, curMonth, curYear]);

  const catBreakdown = useMemo(() => {
    const map = {};
    txns.filter(t=>t.amount<0).forEach(t => {
      if (!map[t.category]) map[t.category]=0;
      map[t.category]+=Math.abs(t.amount);
    });
    const total = Object.values(map).reduce((a,b)=>a+b,0);
    return Object.entries(map)
      .sort((a,b)=>b[1]-a[1])
      .map(([cat,amt]) => ({ cat, amt, pct: total?Math.round(amt/total*100):0 }));
  }, [txns]);

  const filteredTxns = useMemo(() => {
    let res = [...txns];
    if (filterType!=="all") res = res.filter(t=>t.type===filterType);
    if (filterCat!=="all") res = res.filter(t=>t.category===filterCat);
    if (search) res = res.filter(t=>
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase())
    );
    res.sort((a,b) => {
      let av = a[sortField], bv = b[sortField];
      if (sortField==="amount") { av=a.amount; bv=b.amount; }
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir==="asc" ? cmp : -cmp;
    });
    return res;
  }, [txns, filterType, filterCat, search, sortField, sortDir]);

  const thisMonth = useMemo(() => {
    const key = `${curYear}-${String(curMonth+1).padStart(2,"0")}`;
    const lastKey = `${curMonth===0?curYear-1:curYear}-${String(curMonth===0?12:curMonth).padStart(2,"0")}`;
    let inc=0, exp=0, linc=0, lexp=0;
    txns.forEach(t => {
      const k = t.date.slice(0,7);
      if (k===key) { if(t.amount>0) inc+=t.amount; else exp+=Math.abs(t.amount); }
      if (k===lastKey) { if(t.amount>0) linc+=t.amount; else lexp+=Math.abs(t.amount); }
    });
    return { inc, exp, linc, lexp, saved: inc-exp, lsaved: linc-lexp };
  }, [txns, curMonth, curYear]);

  const insights = useMemo(() => {
    const top = catBreakdown[0];
    const avgMonthly = monthlyData.reduce((a,b)=>a+b.expense,0)/Math.max(monthlyData.length,1);
    const savingsRate = thisMonth.inc > 0 ? Math.round((thisMonth.saved/thisMonth.inc)*100) : 0;
    return { top, avgMonthly, savingsRate };
  }, [catBreakdown, monthlyData, thisMonth]);

  function openAdd() {
    setEditTxn(null);
    setForm({date:new Date().toISOString().split("T")[0],description:"",category:"Food & Dining",amount:"",type:"expense",note:""});
    setShowModal(true);
  }
  function openEdit(t) {
    setEditTxn(t);
    setForm({date:t.date,description:t.description,category:t.category,amount:String(Math.abs(t.amount)),type:t.type,note:t.note||""});
    setShowModal(true);
  }
  function saveForm() {
    if (!form.date||!form.description||!form.amount) return;
    const amt = parseFloat(form.amount);
    if (isNaN(amt)||amt<=0) return;
    const signed = form.type==="income" ? amt : -amt;
    if (editTxn) {
      setTxns(prev => prev.map(t => t.id===editTxn.id ? {...t,...form,amount:signed} : t));
    } else {
      setTxns(prev => [{id:Date.now(),description:form.description,date:form.date,category:form.category,amount:signed,type:form.type,note:form.note}, ...prev]);
    }
    setShowModal(false);
  }
  function deleteTxn(id) { setTxns(prev=>prev.filter(t=>t.id!==id)); }

  const colStyle = s => ({...s});

  const s = {
    app: { fontFamily:"'DM Sans', sans-serif", background:bg, color:txt, minHeight:"100vh", display:"flex", flexDirection:"column" },
    nav: { background:surface, borderBottom:`1px solid ${border}`, padding:"0 1.5rem", display:"flex", alignItems:"center", gap:"1rem", height:56, position:"sticky", top:0, zIndex:100 },
    logo: { fontFamily:"'DM Mono', monospace", fontSize:15, fontWeight:500, color:accent, letterSpacing:"-0.02em", marginRight:"auto" },
    navBtn: (active) => ({ background:"none", border:"none", cursor:"pointer", fontFamily:"'DM Sans', sans-serif", fontSize:13, fontWeight:500, color: active ? txt : txt3, padding:"6px 12px", borderRadius:8, transition:"all 0.15s", borderBottom: active ? `2px solid ${accent}` : "2px solid transparent" }),
    pill: (active, col) => ({ background: active ? (col||accent) : "transparent", color: active ? "#fff" : txt2, border:`1px solid ${active?(col||accent):border}`, borderRadius:20, padding:"4px 12px", fontSize:12, cursor:"pointer", fontFamily:"'DM Sans', sans-serif", fontWeight:500, transition:"all 0.15s" }),
    card: { background:surface, border:`1px solid ${border}`, borderRadius:14, padding:"1.25rem" },
    grid4: { display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:12 },
    label: { fontSize:11, fontWeight:500, color:txt3, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:4 },
    bigNum: { fontFamily:"'DM Mono', monospace", fontSize:26, fontWeight:400, letterSpacing:"-0.03em" },
    smallChange: (up) => ({ fontSize:12, color: up ? green : red, fontWeight:500 }),
    btn: (col) => ({ background:col||accent, color:"#fff", border:"none", borderRadius:8, padding:"8px 16px", fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"'DM Sans', sans-serif", transition:"opacity 0.15s" }),
    input: { background:surface2, border:`1px solid ${border2}`, borderRadius:8, padding:"8px 12px", color:txt, fontSize:13, fontFamily:"'DM Sans', sans-serif", width:"100%", boxSizing:"border-box", outline:"none" },
    select: { background:surface2, border:`1px solid ${border2}`, borderRadius:8, padding:"8px 12px", color:txt, fontSize:13, fontFamily:"'DM Sans', sans-serif", outline:"none", cursor:"pointer" },
    tag: (cat) => ({ display:"inline-flex", alignItems:"center", gap:4, background:COLORS[cat]+"22", color:COLORS[cat], borderRadius:6, padding:"2px 8px", fontSize:11, fontWeight:500 }),
    dot: (cat) => ({ width:8, height:8, borderRadius:"50%", background:COLORS[cat], flexShrink:0 }),
  };

  return (
    <div style={s.app}>
      <style>{FONT}</style>
      {/* NAV */}
      <nav style={s.nav}>
        <span style={s.logo}>₹ finlens</span>
        {["dashboard","transactions","insights"].map(t => (
          <button key={t} style={s.navBtn(tab===t)} onClick={()=>setTab(t)}>{t}</button>
        ))}
        <div style={{display:"flex",alignItems:"center",gap:8,marginLeft:"auto"}}>
          <select value={role} onChange={e=>setRole(e.target.value)} style={{...s.select,padding:"5px 10px",fontSize:12}}>
            {ROLES.map(r=><option key={r} value={r}>{r==="admin"?"👤 Admin":"👁 Viewer"}</option>)}
          </select>
          <button onClick={()=>setDark(d=>!d)} style={{...s.btn(surface2),color:txt2,fontSize:16,padding:"6px 10px"}}>{dark?"☀":"🌙"}</button>
        </div>
      </nav>

      <div style={{flex:1,padding:"1.5rem",maxWidth:1200,margin:"0 auto",width:"100%",boxSizing:"border-box"}}>
        {/* ROLE BANNER */}
        {role==="viewer" && (
          <div style={{background:dark?"#1a2040":"#e8efff",border:`1px solid ${accent}44`,borderRadius:10,padding:"8px 14px",marginBottom:14,fontSize:12,color:accent,fontWeight:500,display:"flex",alignItems:"center",gap:8}}>
            <span>👁</span> Viewer mode — read only. Switch to Admin to add or edit transactions.
          </div>
        )}

        {/* DASHBOARD TAB */}
        {tab==="dashboard" && <Dashboard {...{s,summary,monthlyData,catBreakdown,thisMonth,insights,dark,txt,txt2,txt3,surface,surface2,surface3,border,border2,accent,green,red,chartMode,setChartMode,monthRange,setMonthRange,fmtCurrency,role,openAdd}} />}

        {/* TRANSACTIONS TAB */}
        {tab==="transactions" && <Transactions {...{s,filteredTxns,filterType,setFilterType,filterCat,setFilterCat,search,setSearch,sortField,setSortField,sortDir,setSortDir,fmtDate,fmtCurrency,dark,txt,txt2,txt3,surface,surface2,border,border2,accent,green,red,role,openAdd,openEdit,deleteTxn}} />}

        {/* INSIGHTS TAB */}
        {tab==="insights" && <Insights {...{s,catBreakdown,monthlyData,thisMonth,insights,fmtCurrency,dark,txt,txt2,txt3,surface,surface2,surface3,border,accent,green,red}} />}
      </div>

      {/* MODAL */}
      {showModal && role==="admin" && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:999,backdropFilter:"blur(4px)"}}>
          <div style={{background:surface,border:`1px solid ${border2}`,borderRadius:16,padding:"1.5rem",width:"100%",maxWidth:420,boxShadow:"0 24px 60px rgba(0,0,0,0.4)"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.25rem"}}>
              <h2 style={{margin:0,fontSize:16,fontWeight:600,color:txt}}>{editTxn?"Edit Transaction":"New Transaction"}</h2>
              <button onClick={()=>setShowModal(false)} style={{background:"none",border:"none",color:txt2,fontSize:20,cursor:"pointer"}}>✕</button>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              <div>
                <div style={s.label}>Type</div>
                <div style={{display:"flex",gap:8}}>
                  {["expense","income"].map(tp=>(
                    <button key={tp} onClick={()=>setForm(f=>({...f,type:tp}))} style={s.pill(form.type===tp, tp==="income"?green:red)}>{tp}</button>
                  ))}
                </div>
              </div>
              {[["date","Date","date"],["description","Description","text"],["amount","Amount","number"]].map(([field,lbl,type])=>(
                <div key={field}>
                  <div style={s.label}>{lbl}</div>
                  <input type={type} value={form[field]} onChange={e=>setForm(f=>({...f,[field]:e.target.value}))} style={s.input} placeholder={lbl} min={type==="number"?"0":undefined} step={type==="number"?"0.01":undefined} />
                </div>
              ))}
              <div>
                <div style={s.label}>Category</div>
                <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} style={{...s.input}}>
                  {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <div style={s.label}>Note (optional)</div>
                <input value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} style={s.input} placeholder="Add a note..." />
              </div>
              <div style={{display:"flex",gap:8,marginTop:4}}>
                <button onClick={()=>setShowModal(false)} style={{...s.btn(surface2),color:txt2,flex:1}}>Cancel</button>
                <button onClick={saveForm} style={{...s.btn(accent),flex:2}}>Save Transaction</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Dashboard({s,summary,monthlyData,catBreakdown,thisMonth,insights,dark,txt,txt2,txt3,surface,surface2,surface3,border,border2,accent,green,red,chartMode,setChartMode,monthRange,setMonthRange,fmtCurrency,role,openAdd}) {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {/* Summary Cards */}
      <div style={s.grid4}>
        {[
          {label:"Total Balance",val:summary.balance,color:summary.balance>=0?green:red,sub:`Savings this month: ${fmtCurrency(thisMonth.saved,true)}`},
          {label:"Total Income",val:summary.income,color:green,sub:`This month: ${fmtCurrency(thisMonth.inc,true)}`},
          {label:"Total Expenses",val:summary.expense,color:red,sub:`This month: ${fmtCurrency(thisMonth.exp,true)}`},
          {label:"Savings Rate",val:`${insights.savingsRate}%`,color:insights.savingsRate>=20?green:insights.savingsRate>=10?accent:red,sub:"of income this month",isStr:true},
        ].map(({label,val,color,sub,isStr})=>(
          <div key={label} style={{...s.card,borderTop:`3px solid ${color}`}}>
            <div style={s.label}>{label}</div>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:22,fontWeight:400,color,letterSpacing:"-0.03em",margin:"4px 0"}}>{isStr?val:fmtCurrency(val,true)}</div>
            <div style={{fontSize:11,color:txt3}}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{display:"grid",gridTemplateColumns:"1fr minmax(0,320px)",gap:16,alignItems:"start"}}>
        {/* Line/Area Chart */}
        <div style={s.card}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:8}}>
            <div>
              <div style={{fontSize:14,fontWeight:600,color:txt}}>Balance Trend</div>
              <div style={{fontSize:11,color:txt3}}>Income vs Expenses over time</div>
            </div>
            <div style={{display:"flex",gap:6}}>
              {[3,6,12].map(m=>(
                <button key={m} onClick={()=>setMonthRange(m)} style={{...s.pill(monthRange===m),padding:"3px 10px",fontSize:11}}>{m}M</button>
              ))}
            </div>
          </div>
          <BarChart data={monthlyData} dark={dark} green={green} red={red} txt2={txt2} txt3={txt3} surface2={surface2} />
        </div>

        {/* Donut Chart */}
        <div style={s.card}>
          <div style={{fontSize:14,fontWeight:600,color:txt,marginBottom:4}}>Spending Breakdown</div>
          <div style={{fontSize:11,color:txt3,marginBottom:14}}>By category</div>
          <DonutChart data={catBreakdown.slice(0,7)} txt={txt} txt2={txt2} txt3={txt3} dark={dark} fmtCurrency={fmtCurrency} />
        </div>
      </div>

      {/* Monthly Comparison + Quick Insights */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <div style={s.card}>
          <div style={{fontSize:14,fontWeight:600,color:txt,marginBottom:12}}>Month Comparison</div>
          <MonthCompare thisMonth={thisMonth} txt={txt} txt2={txt2} txt3={txt3} green={green} red={red} accent={accent} surface2={surface2} border={border} fmtCurrency={fmtCurrency} />
        </div>
        <div style={s.card}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:14,fontWeight:600,color:txt}}>Quick Insights</div>
          </div>
          <QuickInsights insights={insights} thisMonth={thisMonth} catBreakdown={catBreakdown} txt={txt} txt2={txt2} txt3={txt3} green={green} red={red} accent={accent} surface2={surface2} border={border} fmtCurrency={fmtCurrency} />
          {role==="admin" && <button onClick={openAdd} style={{...s.btn(accent),width:"100%",marginTop:14,fontSize:13}}>+ Add Transaction</button>}
        </div>
      </div>
    </div>
  );
}

function BarChart({data, dark, green, red, txt2, txt3, surface2}) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(()=>{
    if (!canvasRef.current) return;
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";
    script.onload = () => buildChart();
    if (window.Chart) buildChart();
    else document.head.appendChild(script);

    function buildChart() {
      if (chartRef.current) chartRef.current.destroy();
      chartRef.current = new window.Chart(canvasRef.current, {
        type:"bar",
        data:{
          labels: data.map(d=>d.label),
          datasets:[
            {label:"Income",data:data.map(d=>d.income),backgroundColor:green+"99",borderRadius:4,borderSkipped:false},
            {label:"Expense",data:data.map(d=>d.expense),backgroundColor:red+"99",borderRadius:4,borderSkipped:false},
          ]
        },
        options:{
          responsive:true,maintainAspectRatio:false,
          plugins:{legend:{display:false},tooltip:{backgroundColor:dark?"#252b3b":"#fff",titleColor:dark?"#e8e9ed":"#1a1a1a",bodyColor:dark?"#8891a8":"#6b6b6b",borderColor:dark?"rgba(255,255,255,0.1)":"rgba(0,0,0,0.1)",borderWidth:1,callbacks:{label:(ctx)=>`${ctx.dataset.label}: ₹${ctx.parsed.y.toLocaleString("en-IN")}`}}},
          scales:{
            x:{grid:{color:dark?"rgba(255,255,255,0.04)":"rgba(0,0,0,0.04)"},ticks:{color:txt3,font:{family:"'DM Mono',monospace",size:11},autoSkip:false,maxRotation:45}},
            y:{grid:{color:dark?"rgba(255,255,255,0.04)":"rgba(0,0,0,0.04)"},ticks:{color:txt3,font:{family:"'DM Mono',monospace",size:11},callback:v=>"₹"+Math.round(v/1000)+"k"}},
          }
        }
      });
    }
    return ()=>{ if(chartRef.current){chartRef.current.destroy();chartRef.current=null;} };
  },[data,dark]);

  return (
    <div>
      <div style={{display:"flex",gap:16,marginBottom:10}}>
        {[["Income",green],["Expense",red]].map(([lbl,col])=>(
          <span key={lbl} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,color:txt2}}>
            <span style={{width:10,height:10,borderRadius:2,background:col}}></span>{lbl}
          </span>
        ))}
      </div>
      <div style={{position:"relative",height:220}}>
        <canvas ref={canvasRef} role="img" aria-label="Bar chart showing income and expense by month" />
      </div>
    </div>
  );
}

function DonutChart({data, txt, txt2, txt3, dark, fmtCurrency}) {
  const total = data.reduce((a,b)=>a+b.amt,0);
  const r = 64, cx = 80, cy = 80, stroke = 28;
  const circumference = 2*Math.PI*r;
  let offset = 0;
  const slices = data.map(({cat,amt,pct}) => {
    const dashLen = (amt/total)*circumference;
    const s = {cat,amt,pct,dashLen,offset};
    offset += dashLen;
    return s;
  });
  const [hovered, setHovered] = useState(null);
  const top = hovered ? data.find(d=>d.cat===hovered) : data[0];
  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{display:"flex",alignItems:"center",gap:16}}>
        <svg width={160} height={160} style={{flexShrink:0}}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={dark?"rgba(255,255,255,0.05)":"rgba(0,0,0,0.05)"} strokeWidth={stroke} />
          {slices.map(({cat,dashLen,offset:off})=>(
            <circle key={cat} cx={cx} cy={cy} r={r} fill="none" stroke={COLORS[cat]} strokeWidth={stroke} strokeDasharray={`${dashLen} ${circumference}`} strokeDashoffset={-off+circumference/4} style={{transition:"opacity 0.2s",opacity:hovered&&hovered!==cat?0.3:1,cursor:"pointer"}} onMouseEnter={()=>setHovered(cat)} onMouseLeave={()=>setHovered(null)} />
          ))}
          <text x={cx} y={cy-8} textAnchor="middle" fontSize={11} fill={txt3} fontFamily="'DM Sans',sans-serif">{top?.cat?.split(" ")[0]}</text>
          <text x={cx} y={cy+10} textAnchor="middle" fontSize={16} fill={top?COLORS[top.cat]:txt} fontFamily="'DM Mono',monospace" fontWeight={400}>{top?.pct}%</text>
        </svg>
        <div style={{flex:1,display:"flex",flexDirection:"column",gap:6}}>
          {data.slice(0,6).map(({cat,amt,pct})=>(
            <div key={cat} style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",opacity:hovered&&hovered!==cat?0.4:1,transition:"opacity 0.2s"}} onMouseEnter={()=>setHovered(cat)} onMouseLeave={()=>setHovered(null)}>
              <span style={{width:8,height:8,borderRadius:"50%",background:COLORS[cat],flexShrink:0}}></span>
              <span style={{fontSize:11,color:txt2,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{cat}</span>
              <span style={{fontSize:11,fontFamily:"'DM Mono',monospace",color:txt,fontWeight:400}}>{fmtCurrency(amt,true)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MonthCompare({thisMonth,txt,txt2,txt3,green,red,accent,surface2,border,fmtCurrency}) {
  const rows = [
    {label:"Income",cur:thisMonth.inc,prev:thisMonth.linc,col:green},
    {label:"Expenses",cur:thisMonth.exp,prev:thisMonth.lexp,col:red},
    {label:"Saved",cur:thisMonth.saved,prev:thisMonth.lsaved,col:accent},
  ];
  return (
    <div style={{display:"flex",flexDirection:"column",gap:10}}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 80px 80px 60px",gap:4,fontSize:10,color:txt3,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.06em",padding:"0 0 6px",borderBottom:`1px solid ${border}`}}>
        <span></span><span style={{textAlign:"right"}}>This Month</span><span style={{textAlign:"right"}}>Last Month</span><span style={{textAlign:"right"}}>Δ</span>
      </div>
      {rows.map(({label,cur,prev,col})=>{
        const delta = cur - prev;
        const isPos = delta >= 0;
        const isGood = label==="Expenses" ? delta<=0 : delta>=0;
        return (
          <div key={label} style={{display:"grid",gridTemplateColumns:"1fr 80px 80px 60px",gap:4,alignItems:"center",padding:"6px 0",borderBottom:`1px solid ${border}`}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <span style={{width:8,height:8,borderRadius:"50%",background:col,flexShrink:0}}></span>
              <span style={{fontSize:12,color:txt2}}>{label}</span>
            </div>
            <div style={{textAlign:"right",fontFamily:"'DM Mono',monospace",fontSize:12,color:txt}}>{fmtCurrency(cur,true)}</div>
            <div style={{textAlign:"right",fontFamily:"'DM Mono',monospace",fontSize:12,color:txt3}}>{fmtCurrency(prev,true)}</div>
            <div style={{textAlign:"right",fontFamily:"'DM Mono',monospace",fontSize:11,color:isGood?green:red}}>{isPos?"+":""}{fmtCurrency(delta,true)}</div>
          </div>
        );
      })}
    </div>
  );
}

function QuickInsights({insights,thisMonth,catBreakdown,txt,txt2,txt3,green,red,accent,surface2,border,fmtCurrency}) {
  const items = [
    {icon:"🏆",label:"Top category",val:insights.top?.cat||"—",sub:`${fmtCurrency(insights.top?.amt||0,true)} (${insights.top?.pct||0}% of spend)`},
    {icon:"📊",label:"Avg monthly spend",val:fmtCurrency(Math.round(insights.avgMonthly),true),sub:"over selected period"},
    {icon:"💰",label:"Savings rate",val:`${insights.savingsRate}%`,sub:insights.savingsRate>=20?"On track!":insights.savingsRate>=10?"Room to improve":"Try to save more"},
  ];
  return (
    <div style={{display:"flex",flexDirection:"column",gap:8}}>
      {items.map(({icon,label,val,sub})=>(
        <div key={label} style={{display:"flex",gap:10,alignItems:"flex-start",padding:"8px 10px",background:surface2,borderRadius:8}}>
          <span style={{fontSize:16}}>{icon}</span>
          <div>
            <div style={{fontSize:11,color:txt3}}>{label}</div>
            <div style={{fontSize:14,fontWeight:600,color:txt}}>{val}</div>
            <div style={{fontSize:11,color:txt2}}>{sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Transactions({s,filteredTxns,filterType,setFilterType,filterCat,setFilterCat,search,setSearch,sortField,setSortField,sortDir,setSortDir,fmtDate,fmtCurrency,dark,txt,txt2,txt3,surface,surface2,border,border2,accent,green,red,role,openAdd,openEdit,deleteTxn}) {
  const [page, setPage] = useState(0);
  const PER_PAGE = 20;
  const paged = filteredTxns.slice(page*PER_PAGE, (page+1)*PER_PAGE);
  const totalPages = Math.ceil(filteredTxns.length/PER_PAGE);

  function toggleSort(field) {
    if (sortField===field) setSortDir(d=>d==="asc"?"desc":"asc");
    else { setSortField(field); setSortDir("desc"); }
    setPage(0);
  }
  const SortIcon = ({field}) => (
    <span style={{color:sortField===field?accent:txt3,fontSize:10,marginLeft:2}}>
      {sortField===field?(sortDir==="asc"?"↑":"↓"):"↕"}
    </span>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      {/* Toolbar */}
      <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
        <input value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} placeholder="Search transactions…" style={{...s.input,maxWidth:240,flex:1}} />
        <select value={filterType} onChange={e=>{setFilterType(e.target.value);setPage(0);}} style={s.select}>
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select value={filterCat} onChange={e=>{setFilterCat(e.target.value);setPage(0);}} style={s.select}>
          <option value="all">All categories</option>
          {CATEGORIES.map(c=><option key={c}>{c}</option>)}
        </select>
        {role==="admin" && <button onClick={openAdd} style={s.btn()}>+ Add</button>}
      </div>

      <div style={{fontSize:12,color:txt3}}>{filteredTxns.length} transactions</div>

      {/* Table */}
      <div style={{...s.card,padding:0,overflow:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${border2}`,background:surface2}}>
              {[["date","Date"],["description","Description"],["category","Category"],["amount","Amount"],["",""]].map(([field,label])=>(
                <th key={field||"action"} onClick={field?()=>toggleSort(field):undefined} style={{padding:"10px 14px",textAlign:"left",color:txt3,fontWeight:500,fontSize:11,textTransform:"uppercase",letterSpacing:"0.06em",cursor:field?"pointer":"default",whiteSpace:"nowrap",userSelect:"none"}}>
                  {label}{field&&<SortIcon field={field}/>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.length===0 && (
              <tr><td colSpan={5} style={{padding:"2rem",textAlign:"center",color:txt3}}>No transactions found</td></tr>
            )}
            {paged.map((t,i)=>(
              <tr key={t.id} style={{borderBottom:`1px solid ${border}`,background:i%2===0?"transparent":dark?"rgba(255,255,255,0.01)":"rgba(0,0,0,0.01)",transition:"background 0.1s"}} onMouseEnter={e=>e.currentTarget.style.background=dark?"rgba(255,255,255,0.03)":"rgba(0,0,0,0.03)"} onMouseLeave={e=>e.currentTarget.style.background=i%2===0?"transparent":dark?"rgba(255,255,255,0.01)":"rgba(0,0,0,0.01)"}>
                <td style={{padding:"10px 14px",color:txt3,whiteSpace:"nowrap",fontFamily:"'DM Mono',monospace",fontSize:12}}>{fmtDate(t.date)}</td>
                <td style={{padding:"10px 14px",color:txt,maxWidth:200}}>
                  <div style={{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.description}</div>
                  {t.note&&<div style={{fontSize:11,color:txt3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.note}</div>}
                </td>
                <td style={{padding:"10px 14px"}}>
                  <span style={s.tag(t.category)}><span style={s.dot(t.category)}></span>{t.category}</span>
                </td>
                <td style={{padding:"10px 14px",textAlign:"right",fontFamily:"'DM Mono',monospace",fontWeight:400,color:t.amount>0?green:red,whiteSpace:"nowrap"}}>
                  {t.amount>0?"+":""}{fmtCurrency(t.amount)}
                </td>
                <td style={{padding:"10px 14px",textAlign:"right",whiteSpace:"nowrap"}}>
                  {role==="admin"&&(
                    <span style={{display:"flex",gap:6,justifyContent:"flex-end"}}>
                      <button onClick={()=>openEdit(t)} style={{background:"none",border:`1px solid ${border2}`,borderRadius:6,padding:"3px 8px",color:txt2,cursor:"pointer",fontSize:11,fontFamily:"'DM Sans',sans-serif"}}>Edit</button>
                      <button onClick={()=>deleteTxn(t.id)} style={{background:"none",border:`1px solid ${red}44`,borderRadius:6,padding:"3px 8px",color:red,cursor:"pointer",fontSize:11,fontFamily:"'DM Sans',sans-serif"}}>Del</button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{display:"flex",gap:8,alignItems:"center",justifyContent:"center"}}>
          <button disabled={page===0} onClick={()=>setPage(p=>p-1)} style={{...s.btn(surface2),color:txt2,opacity:page===0?0.4:1}}>← Prev</button>
          <span style={{fontSize:12,color:txt2}}>Page {page+1} of {totalPages}</span>
          <button disabled={page===totalPages-1} onClick={()=>setPage(p=>p+1)} style={{...s.btn(surface2),color:txt2,opacity:page===totalPages-1?0.4:1}}>Next →</button>
        </div>
      )}
    </div>
  );
}

function Insights({s,catBreakdown,monthlyData,thisMonth,insights,fmtCurrency,dark,txt,txt2,txt3,surface,surface2,surface3,border,accent,green,red}) {
  const savingsHistory = monthlyData.map(m=>({label:m.label,saved:m.income-m.expense,rate:m.income>0?Math.round((m.income-m.expense)/m.income*100):0}));
  const maxSpend = catBreakdown[0]?.amt||1;

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {/* KPI Row */}
      <div style={s.grid4}>
        {[
          {label:"Top Spend Category",val:insights.top?.cat||"—",sub:`${insights.top?.pct||0}% of all expenses`,col:COLORS[insights.top?.cat]||accent},
          {label:"Best Savings Month",val:(()=>{const best=savingsHistory.reduce((a,b)=>b.saved>a.saved?b:a,savingsHistory[0]);return best?.label||"—";})(),sub:`${fmtCurrency((()=>{const best=savingsHistory.reduce((a,b)=>b.saved>a.saved?b:a,savingsHistory[0]);return best?.saved||0;})(),true)} saved`,col:green},
          {label:"Avg Monthly Expense",val:fmtCurrency(Math.round(insights.avgMonthly),true),sub:"over selected period",col:accent},
          {label:"Savings Rate",val:`${insights.savingsRate}%`,sub:insights.savingsRate>=20?"Excellent":"Needs attention",col:insights.savingsRate>=20?green:red},
        ].map(({label,val,col,sub})=>(
          <div key={label} style={{...s.card,borderLeft:`3px solid ${col}`}}>
            <div style={s.label}>{label}</div>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:20,fontWeight:400,color:col,margin:"4px 0"}}>{val}</div>
            <div style={{fontSize:11,color:txt3}}>{sub}</div>
          </div>
        ))}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        {/* Category breakdown bars */}
        <div style={s.card}>
          <div style={{fontSize:14,fontWeight:600,color:txt,marginBottom:14}}>Spending by Category</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {catBreakdown.slice(0,8).map(({cat,amt,pct})=>(
              <div key={cat}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{fontSize:12,color:txt2,display:"flex",alignItems:"center",gap:5}}>
                    <span style={{width:8,height:8,borderRadius:"50%",background:COLORS[cat]}}></span>{cat}
                  </span>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:txt}}>{fmtCurrency(amt,true)} <span style={{color:txt3}}>({pct}%)</span></span>
                </div>
                <div style={{height:6,borderRadius:3,background:dark?"rgba(255,255,255,0.06)":"rgba(0,0,0,0.06)"}}>
                  <div style={{height:"100%",borderRadius:3,background:COLORS[cat],width:`${(amt/maxSpend)*100}%`,transition:"width 0.6s ease"}}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Savings over months */}
        <div style={s.card}>
          <div style={{fontSize:14,fontWeight:600,color:txt,marginBottom:4}}>Monthly Savings</div>
          <div style={{fontSize:11,color:txt3,marginBottom:14}}>Income minus expenses</div>
          <SavingsChart data={savingsHistory} dark={dark} green={green} red={red} txt3={txt3} />
          <div style={{marginTop:12,display:"flex",flexDirection:"column",gap:6}}>
            {[
              {label:"This month vs last month spend",val:(()=>{const d=thisMonth.exp-thisMonth.lexp;return{txt:(d>0?"+":"")+fmtCurrency(d,true),col:d>0?red:green};})()},
              {label:"This month vs last month income",val:(()=>{const d=thisMonth.inc-thisMonth.linc;return{txt:(d>0?"+":"")+fmtCurrency(d,true),col:d>0?green:red};})()},
            ].map(({label,val})=>(
              <div key={label} style={{display:"flex",justifyContent:"space-between",fontSize:12,color:txt2,padding:"4px 0",borderTop:`1px solid ${border}`}}>
                <span>{label}</span>
                <span style={{fontFamily:"'DM Mono',monospace",color:val.col,fontWeight:500}}>{val.txt}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Observations */}
      <div style={s.card}>
        <div style={{fontSize:14,fontWeight:600,color:txt,marginBottom:12}}>Observations</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:10}}>
          {[
            {icon:"💡",title:"Biggest drain",body:`${catBreakdown[0]?.cat||"N/A"} accounts for ${catBreakdown[0]?.pct||0}% of your total spending — ${fmtCurrency(catBreakdown[0]?.amt||0)} overall.`},
            {icon:"📈",title:"Savings health",body:insights.savingsRate>=20?`Great job! You're saving ${insights.savingsRate}% of your income this month.`:insights.savingsRate>=0?`You're saving ${insights.savingsRate}% this month. Try targeting 20%+.`:`You're spending more than you earn this month. Review expenses.`},
            {icon:"🔄",title:"Monthly pattern",body:`Your average monthly expense is ${fmtCurrency(Math.round(insights.avgMonthly))}. ${thisMonth.exp>insights.avgMonthly?"This month is above average.":"This month is below average — well done!"}`},
            {icon:"⚡",title:"Quick win",body:`Reducing ${catBreakdown[0]?.cat||"top"} spending by 10% would save you ${fmtCurrency(Math.round((catBreakdown[0]?.amt||0)*0.1),true)} per cycle.`},
          ].map(({icon,title,body})=>(
            <div key={title} style={{background:surface2,borderRadius:10,padding:"12px 14px",display:"flex",gap:10}}>
              <span style={{fontSize:20}}>{icon}</span>
              <div>
                <div style={{fontSize:13,fontWeight:600,color:txt,marginBottom:3}}>{title}</div>
                <div style={{fontSize:12,color:txt2,lineHeight:1.5}}>{body}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SavingsChart({data,dark,green,red,txt3}) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  useEffect(()=>{
    if(!canvasRef.current) return;
    function build(){
      if(chartRef.current)chartRef.current.destroy();
      chartRef.current = new window.Chart(canvasRef.current,{
        type:"bar",
        data:{labels:data.map(d=>d.label),datasets:[{label:"Saved",data:data.map(d=>d.saved),backgroundColor:data.map(d=>d.saved>=0?green+"aa":red+"aa"),borderRadius:4}]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>`₹${ctx.parsed.y.toLocaleString("en-IN")}`}}},scales:{x:{grid:{display:false},ticks:{color:txt3,font:{size:10},autoSkip:false,maxRotation:45}},y:{grid:{color:dark?"rgba(255,255,255,0.04)":"rgba(0,0,0,0.04)"},ticks:{color:txt3,font:{size:10},callback:v=>"₹"+Math.round(v/1000)+"k"}}}}
      });
    }
    if(window.Chart)build();
    else{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";s.onload=build;document.head.appendChild(s);}
    return()=>{if(chartRef.current){chartRef.current.destroy();chartRef.current=null;}};
  },[data,dark]);
  return <div style={{position:"relative",height:160}}><canvas ref={canvasRef} role="img" aria-label="Monthly savings bar chart" /></div>;
}
