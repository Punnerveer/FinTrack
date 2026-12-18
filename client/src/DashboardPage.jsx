import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { isoToday, getRange, RANGE_OPTIONS } from "./dateRanges.js";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";
async function api(path, signal) {
  const response = await fetch(API + path, { credentials: "include", signal });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Unable to load your dashboard.");
  return data;
}
const money = (value, currency, locale = "en-IN") => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format((value || 0) / 100);

export default function DashboardPage({ user }) {
  const navigate = useNavigate();
  const today = isoToday(user.timezone);
  const [preset, setPreset] = useState("month");
  const [custom, setCustom] = useState(getRange("month", today));
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const range = preset === "custom" ? custom : getRange(preset, today);
  const monthKey = today.slice(0, 7);
  const query = useMemo(() => `from=${range.from}&to=${range.to}`, [range.from, range.to]);

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true); setError("");
    Promise.all([
      api(`/api/analytics/overview?${query}`, controller.signal),
      api(`/api/analytics/cashflow?${query}&granularity=${range.from.slice(0, 7) === range.to.slice(0, 7) ? "day" : "week"}`, controller.signal),
      api(`/api/analytics/by-category?${query}&type=expense`, controller.signal),
      api("/api/transactions?limit=6&sortBy=newest", controller.signal),
      api(`/api/budgets?monthKey=${monthKey}`, controller.signal)
    ]).then(([overview, cashflow, categories, recent, budgets]) => setData({ overview, cashflow, categories, recent, budgets }))
      .catch((e) => { if (e.name !== "AbortError") setError(e.message); })
      .finally(() => setBusy(false));
    return () => controller.abort();
  }, [query, monthKey, preset, refreshKey]);
  useEffect(() => { const refresh = () => setRefreshKey((value) => value + 1); window.addEventListener("fintrack:refresh", refresh); return () => window.removeEventListener("fintrack:refresh", refresh); }, []);

  const activity = data?.overview.transactionCount > 0;
  const spendTotal = data?.overview.expenseMinor || 0;
  return <>
    <header className="page-head"><div><p className="eyebrow">YOUR FINANCIAL OVERVIEW</p><h1>Money, in perspective.</h1></div></header>
    <section className="range-panel dashboard-range"><div className="range-top"><div><p className="eyebrow">PERIOD</p><strong>{range.from} – {range.to}</strong></div><label>View<select value={preset} onChange={(e) => setPreset(e.target.value)}>{RANGE_OPTIONS.filter(([key]) => ["month", "lastMonth", "30d", "90d", "custom"].includes(key)).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label></div>{preset === "custom" && <div className="range-custom"><label>From<input type="date" max={custom.to || today} value={custom.from} onChange={(e) => setCustom((v) => ({ ...v, from: e.target.value }))}/></label><span>to</span><label>Through<input type="date" max={today} min={custom.from} value={custom.to} onChange={(e) => setCustom((v) => ({ ...v, to: e.target.value }))}/></label></div>}</section>
    {error && <div className="error-state"><p>{error}</p><button className="secondary" onClick={() => setPreset((v) => v)}>Try again</button></div>}
    {busy && !data ? <div className="skeleton-grid"><div/><div/><div/></div> : data && <>
      {!activity && <div className="empty dashboard-empty"><span>No transactions for this period yet. Add one to start your ledger.</span><button className="primary" onClick={() => window.dispatchEvent(new CustomEvent("fintrack:open-quick-add", { detail: { type: "expense" } }))}>Add an expense</button></div>}
      <div className="kpi-grid dashboard-kpis"><Metric label="Income" value={money(data.overview.incomeMinor, user.currency, user.locale)}/><Metric label="Expenses" value={money(data.overview.expenseMinor, user.currency, user.locale)}/><Metric label="Net cash flow" value={money(data.overview.netCashFlowMinor, user.currency, user.locale)} detail="Income less expenses"/><Metric label="Savings rate" value={data.overview.savingsRate == null ? "—" : `${data.overview.savingsRate.toFixed(1)}%`} detail="Transaction-derived estimate"/></div>
      <div className="dashboard-actions"><button className="secondary" onClick={() => window.dispatchEvent(new CustomEvent("fintrack:open-quick-add", { detail: { type: "expense" } }))}>＋ Add expense</button><button className="secondary" onClick={() => window.dispatchEvent(new CustomEvent("fintrack:open-quick-add", { detail: { type: "income" } }))}>＋ Add income</button><Link className="secondary" to="/analytics">View analytics</Link><button className="secondary" onClick={() => navigate("/transactions?import=1")}>Import CSV</button></div>
      <section className="ledger-grid dashboard-grid"><article className="panel"><header className="section-head"><p className="eyebrow">CASH FLOW</p><h2>Activity over time</h2></header><div className="chart"><ResponsiveContainer width="100%" height={280}><AreaChart data={data.cashflow.items.map((item) => ({ ...item, income: item.incomeMinor / 100, expense: item.expenseMinor / 100 }))}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="period" minTickGap={20}/><YAxis/><Tooltip/><Area type="monotone" dataKey="income" name="Income" stroke="#2F7658" fill="#E7EFEA"/><Area type="monotone" dataKey="expense" name="Expenses" stroke="#B44D35" fill="#F1E7E1"/></AreaChart></ResponsiveContainer></div></article>
        <article className="panel"><div className="range-top"><header className="section-head"><p className="eyebrow">SPENDING MIX</p><h2>Top categories</h2></header><Link to="/analytics">Details</Link></div><div className="category-breakdown">{data.categories.items.slice(0, 6).map((item) => <Link key={item.categoryId} className="breakdown-row" to={`/transactions?type=expense&categoryId=${item.categoryId}&from=${range.from}&to=${range.to}`}><span><i/><b>{item.name}</b><small>{item.percentage.toFixed(1)}% of expenses</small></span><strong>{money(item.amountMinor, user.currency, user.locale)}</strong></Link>)}{!data.categories.items.length && <p className="empty">No category spending in this period.</p>}</div></article>
        <article className="panel"><div className="range-top"><header className="section-head"><p className="eyebrow">RECENT ACTIVITY</p><h2>Latest transactions</h2></header><Link to="/transactions">View all</Link></div><div className="recent-list">{data.recent.items.map((item) => <Link key={item._id} to={`/transactions?search=${encodeURIComponent(item.description)}`}><span><b>{item.description}</b><small>{item.date} · {item.categoryId?.name}</small></span><strong className={item.type}>{item.type === "income" ? "+" : "−"}{money(item.amountMinor, user.currency, user.locale)}</strong></Link>)}{!data.recent.items.length && <p className="empty">Your ledger is empty. Add your first transaction.</p>}</div></article>
        <article className="panel"><header className="section-head"><p className="eyebrow">CURRENT MONTH · {monthKey}</p><h2>Budget monitoring</h2></header>{data.budgets.items.length ? <div className="budget-mini">{data.budgets.items.slice(0, 5).map((budget) => <Link className="dashboard-budget" to={`/transactions?type=expense&categoryId=${budget.categoryId?._id}&from=${monthKey}-01&to=${today}`} key={budget._id}><div className="row-label"><span><i style={{ background: budget.categoryId?.color || "#536A68" }}/>{budget.categoryId?.name}</span><b>{Math.round(budget.percentUsed)}%</b></div><div className="progress"><span className={budget.status} style={{ width: `${Math.min(budget.percentUsed, 100)}%` }}/></div><small>{money(budget.remainingMinor, user.currency, user.locale)} {budget.remainingMinor >= 0 ? "remaining" : "over limit"} · {budget.status === "exceeded" ? "Exceeded" : budget.status === "warning" ? "Approaching limit" : "On track"}</small></Link>)}</div> : <div className="empty">No current month budgets. <Link to="/budgets">Create a budget</Link></div>}</article>
      </section>
      <p className="disclaimer">Cash flow is calculated from transactions recorded in FinTrack. It is not a bank balance.</p>
    </>}
  </>;
}

function Metric({ label, value, detail }) { return <article className="kpi"><div><span>{label}</span></div><strong>{value}</strong>{detail && <small>{detail}</small>}</article>; }
