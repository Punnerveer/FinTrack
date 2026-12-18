import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dateDays, getRange, isoToday, RANGE_OPTIONS, shiftDate } from "./dateRanges.js";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";
async function api(path, signal) {
  const response = await fetch(API + path, { credentials: "include", signal });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Unable to load analytics.");
  return data;
}
const money = (value, currency, locale = "en-IN") => value == null ? "—" : new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(value / 100);
const query = (range, extras = "") => `from=${range.from}&to=${range.to}${extras ? `&${extras}` : ""}`;

export default function AnalyticsPage({ user }) {
  const today = isoToday(user.timezone);
  const params = new URLSearchParams(window.location.search);
  const validPreset = RANGE_OPTIONS.some(([key]) => key === params.get("range"));
  const initialPreset = validPreset ? params.get("range") : "90d";
  const [preset, setPreset] = useState(initialPreset);
  const [custom, setCustom] = useState({ from: params.get("from") || getRange("90d", today).from, to: params.get("to") || today });
  const [granularity, setGranularity] = useState("day");
  const [sort, setSort] = useState("amount");
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const range = preset === "custom" ? custom : getRange(preset, today);
  const days = useMemo(() => dateDays(range.from, range.to), [range.from, range.to]);

  useEffect(() => {
    if (!range.from || !range.to || range.from > range.to) return;
    const url = new URL(window.location.href);
    url.searchParams.set("range", preset);
    url.searchParams.set("from", range.from);
    url.searchParams.set("to", range.to);
    window.history.replaceState(null, "", url);
    const controller = new AbortController();
    setLoading(true); setError("");
    Promise.all([
      api(`/api/analytics/overview?${query(range, `comparisonMode=${preset === "month" ? "monthToDate" : preset === "lastMonth" ? "calendarMonth" : "equalDays"}`)}`, controller.signal),
      api(`/api/analytics/cashflow?${query(range, `granularity=${granularity}`)}`, controller.signal),
      api(`/api/analytics/by-category?${query(range, "type=expense")}`, controller.signal),
      api(`/api/transactions?${query(range, "type=expense&sortBy=highest&limit=1")}`, controller.signal),
      api(`/api/analytics/calendar?${query(range)}`, controller.signal)
    ]).then(([overview, cashflow, categories, highest, calendar]) => setData({ overview, cashflow, categories, highest: highest.items[0] || null, calendar }))
      .catch((e) => { if (e.name !== "AbortError") setError(e.message); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [range.from, range.to, preset, granularity, refreshKey]);

  useEffect(() => {
    const refresh = () => setRefreshKey((value) => value + 1);
    window.addEventListener("fintrack:refresh", refresh);
    return () => window.removeEventListener("fintrack:refresh", refresh);
  }, []);

  const periodLabel = `${range.from} – ${range.to} · ${days} ${days === 1 ? "day" : "days"}`;
  const noActivity = data && data.overview.transactionCount === 0;
  const categories = [...(data?.categories.items || [])].sort((a, b) => sort === "count" ? b.count - a.count : sort === "low" ? a.amountMinor - b.amountMinor : b.amountMinor - a.amountMinor);
  const calendar = data?.calendar.items || [];

  return <>
    <header className="page-head"><div><p className="eyebrow">FINANCIAL ANALYSIS</p><h1>Where the pattern leads.</h1></div></header>
    <section className="range-panel"><div className="range-top"><div><p className="eyebrow">REPORTING PERIOD</p><strong>{periodLabel}</strong></div><label>Period<select value={preset} onChange={(e) => setPreset(e.target.value)}>{RANGE_OPTIONS.map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label></div>
      {preset === "custom" && <div className="range-custom"><label>From<input type="date" max={custom.to || today} value={custom.from} onChange={(e) => setCustom((v) => ({ ...v, from: e.target.value }))}/></label><span>to</span><label>Through<input type="date" max={today} min={custom.from} value={custom.to} onChange={(e) => setCustom((v) => ({ ...v, to: e.target.value }))}/></label><button className="secondary" onClick={() => setCustom({ from: getRange("90d", today).from, to: today })}>Reset</button></div>}
    </section>
    {error && <div className="error-state"><p>{error}</p><button className="secondary" onClick={() => setPreset((v) => v)}>Try again</button></div>}
    {loading && !data ? <div className="skeleton-grid"><div/><div/><div/></div> : data && <>
      {noActivity && <div className="empty analytics-empty"><p>No transactions were recorded during this period.</p><div><button className="secondary" onClick={() => setPreset("90d")}>Try another date range</button><Link className="primary" to="/transactions">Add a transaction</Link></div></div>}
      <div className="kpi-grid analytics-kpis">
        <Metric label="Expenses" value={noActivity ? null : money(data.overview.expenseMinor, user.currency, user.locale)} detail={`${data.overview.transactionCount} transactions`}/>
        <Metric label="Income" value={noActivity ? null : money(data.overview.incomeMinor, user.currency, user.locale)}/>
        <Metric label="Net cash flow" value={noActivity ? null : money(data.overview.netCashFlowMinor, user.currency, user.locale)} detail="Income less expenses"/>
        <Metric label="Average daily spending" value={noActivity ? null : money(data.overview.averageDailyExpenseMinor, user.currency, user.locale)} detail="Includes days with no activity"/>
        <Metric label="Average expense" value={money(data.overview.expenseCount ? Math.round(data.overview.expenseMinor / data.overview.expenseCount) : null, user.currency, user.locale)} detail={`${data.overview.expenseCount} expenses`}/>
        <Metric label="Savings rate" value={data.overview.savingsRate == null || noActivity ? "—" : `${data.overview.savingsRate.toFixed(1)}%`} detail="Transaction-derived estimate"/>
        <Metric label="Highest expense" value={money(data.highest?.amountMinor, user.currency, user.locale)} detail={data.highest ? `${data.highest.date} · ${data.highest.categoryId?.name || data.highest.description}` : "No expense transactions"}/>
        <Metric label="Transaction count" value={noActivity ? "—" : data.overview.transactionCount}/>
      </div>
      {!noActivity && <>
        <section className="comparison panel"><div><p className="eyebrow">PERIOD COMPARISON</p><h2>Expenses versus previous period</h2><small>{data.overview.comparison.from} – {data.overview.comparison.to} compared with {range.from} – {range.to}</small></div><div className="comparison-amounts"><strong>{money(data.overview.expenseMinor, user.currency, user.locale)}</strong><span>vs</span><strong>{money(data.overview.comparison.expenseMinor, user.currency, user.locale)}</strong><b className={data.overview.expenseMinor > data.overview.comparison.expenseMinor ? "expense" : "income"}>{changeLabel(data.overview.expenseMinor, data.overview.comparison.expenseMinor, user.currency, user.locale)}</b></div></section>
        <div className="analytics-grid redesigned-analytics"><article className="panel wide"><div className="range-top"><SectionHead eyebrow="CASH FLOW" title="Activity over time"/><label>Group by<select value={granularity} onChange={(e) => setGranularity(e.target.value)}><option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option></select></label></div><p className="chart-description">Income and expenses for each {granularity === "day" ? "day" : granularity === "week" ? "week" : "month"}, including periods with no transactions.</p><div className="chart"><ResponsiveContainer width="100%" height={320}><BarChart data={data.cashflow.items.map((item) => ({ ...item, income: item.incomeMinor / 100, expense: item.expenseMinor / 100 }))}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="period" minTickGap={24}/><YAxis/><Tooltip formatter={(value) => new Intl.NumberFormat(user.locale || "en-IN", { style: "currency", currency: user.currency }).format(value)}/><Bar dataKey="income" name="Income" fill="#2F7658" radius={[3,3,0,0]}/><Bar dataKey="expense" name="Expenses" fill="#B44D35" radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div></article>
          <article className="panel"><div className="range-top"><SectionHead eyebrow="SPENDING MIX" title="By category"/><label>Sort<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="amount">Highest spend</option><option value="low">Lowest spend</option><option value="count">Most transactions</option></select></label></div><div className="category-breakdown">{categories.length ? categories.map((item) => <Link key={item.categoryId} to={`/transactions?type=expense&categoryId=${item.categoryId}&from=${range.from}&to=${range.to}&sortBy=newest`} className="breakdown-row"><span><i/><b>{item.name}</b><small>{item.count} transactions · {item.percentage.toFixed(1)}%</small></span><strong>{money(item.amountMinor, user.currency, user.locale)}</strong></Link>) : <div className="empty">No category spending in this period.</div>}</div></article>
          <article className="panel wide"><div className="range-top"><SectionHead eyebrow="DAILY SPENDING" title="Activity calendar"/><small>{calendar.length} dates shown</small></div><div className="activity-calendar">{calendar.map((item) => <Link key={item.date} title={`${item.date}: ${money(item.amountMinor, user.currency, user.locale)}`} aria-label={`${item.date}, ${money(item.amountMinor, user.currency, user.locale)} spent`} to={`/transactions?type=expense&from=${item.date}&to=${item.date}`} className={`activity-day ${item.amountMinor ? "has-spend" : ""}`} style={{ opacity: item.amountMinor ? 0.3 + Math.min(item.amountMinor / Math.max(data.overview.expenseMinor / Math.max(calendar.filter((d) => d.amountMinor).length, 1), 1), 0.7) : 0.18 }}>{Number(item.date.slice(-2))}</Link>)}</div><p className="chart-description">Each square is one calendar day. Select a date to inspect its expenses.</p></article>
        </div>
      </>}
    </>}
  </>;
}

function Metric({ label, value, detail }) { return <article className="kpi"><div><span>{label}</span></div><strong>{value ?? "—"}</strong>{detail && <small>{detail}</small>}</article>; }
function SectionHead({ eyebrow, title }) { return <header className="section-head"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></header>; }
function changeLabel(current, previous, currency, locale) { if (!previous) return current === 0 ? "No change" : "No prior-period baseline"; const delta = current - previous; const pct = Math.abs(delta / previous * 100).toFixed(1); return `${delta > 0 ? "↑" : delta < 0 ? "↓" : "—"} ${money(Math.abs(delta), currency, locale)} (${pct}%)`; }
