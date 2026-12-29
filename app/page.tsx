"use client";

import { FormEvent, useMemo, useState } from "react";

type Purchase = { id: number; student: string; item: string; amount: number; date: string; status: "Due" | "Paid" };

const startingPurchases: Purchase[] = [
  { id: 1, student: "Amina Yusuf", item: "Chicken sandwich + juice", amount: 8.5, date: "Today, 10:42 AM", status: "Due" },
  { id: 2, student: "Daniel Okoro", item: "Notebook & blue pen", amount: 4.25, date: "Today, 9:18 AM", status: "Due" },
  { id: 3, student: "Maya Singh", item: "Granola bar", amount: 2.75, date: "Yesterday, 3:06 PM", status: "Paid" },
  { id: 4, student: "Leo Martins", item: "Iced coffee", amount: 3.5, date: "Yesterday, 1:24 PM", status: "Due" },
];

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function Home() {
  const [purchases, setPurchases] = useState(startingPurchases);
  const [student, setStudent] = useState("");
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const [filter, setFilter] = useState("All activity");
  const dueTotal = purchases.filter((purchase) => purchase.status === "Due").reduce((total, purchase) => total + purchase.amount, 0);
  const paidTotal = purchases.filter((purchase) => purchase.status === "Paid").reduce((total, purchase) => total + purchase.amount, 0);
  const studentsOwing = new Set(purchases.filter((purchase) => purchase.status === "Due").map((purchase) => purchase.student)).size;
  const visiblePurchases = filter === "Outstanding" ? purchases.filter((purchase) => purchase.status === "Due") : purchases;
  const studentBalances = useMemo(() => {
    const balances = new Map<string, number>();
    purchases.forEach((purchase) => balances.set(purchase.student, (balances.get(purchase.student) ?? 0) + (purchase.status === "Due" ? purchase.amount : 0)));
    return Array.from(balances.entries()).filter(([, balance]) => balance > 0).sort((a, b) => b[1] - a[1]);
  }, [purchases]);

  function addPurchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedAmount = Number(amount);
    if (!student.trim() || !item.trim() || !parsedAmount) return;
    setPurchases((current) => [{ id: Date.now(), student: student.trim(), item: item.trim(), amount: parsedAmount, date: "Just now", status: "Due" }, ...current]);
    setStudent(""); setItem(""); setAmount("");
  }

  function togglePayment(id: number) {
    setPurchases((current) => current.map((purchase) => purchase.id === id ? { ...purchase, status: purchase.status === "Due" ? "Paid" : "Due" } : purchase));
  }

  return (
    <main className="app-shell">
      <aside className="sidebar"><div className="brand"><span className="brand-mark">L</span>LoungeLedger</div><div className="sidebar-label">Workspace</div><nav className="nav-list"><a className="nav-item active" href="#overview"><span>⌂</span>Overview</a><a className="nav-item" href="#transactions"><span>≡</span>Transactions</a><a className="nav-item" href="#students"><span>♧</span>Students</a></nav><div className="sidebar-bottom"><div className="sidebar-label">This month</div><div className="mini-progress"><span /></div><p><strong>{currency.format(paidTotal + dueTotal)}</strong> tracked so far</p></div><div className="profile"><span className="avatar">JR</span><span><strong>Jordan Reed</strong><small>Store manager</small></span><span className="more">···</span></div></aside>
      <section className="content"><header className="topbar"><div><p className="eyebrow">MONDAY, 14 OCTOBER 2024</p><h1>Good morning, Jordan <span>✦</span></h1></div><button className="icon-button" aria-label="Notifications">♢<i /></button></header><div className="content-inner" id="overview"><div className="intro-row"><div><p className="eyebrow accent">STORE OVERVIEW</p><h2>Keep every purchase accounted for.</h2><p className="subcopy">A clear view of what students bought and what is still outstanding.</p></div><button className="primary-button" onClick={() => document.getElementById("add-purchase")?.focus()}><span>＋</span>Record purchase</button></div>
        <div className="stats-grid"><div className="stat-card dark-card"><span className="stat-icon">$</span><p>Total outstanding</p><strong>{currency.format(dueTotal)}</strong><small><b>+12.4%</b> vs last month</small><div className="sparkline"><i /><i /><i /><i /><i /><i /><i /></div></div><div className="stat-card"><span className="stat-icon green">◷</span><p>Students owing</p><strong>{studentsOwing}</strong><small><b className="neutral">2 new</b> this week</small><div className="bar-chart"><i /><i /><i /><i /><i /><i /><i /></div></div><div className="stat-card"><span className="stat-icon orange">↗</span><p>Collected this month</p><strong>{currency.format(paidTotal)}</strong><small><b>+8.1%</b> vs last month</small><div className="ring">68%</div></div></div>
        <div className="main-grid"><section className="panel ledger-panel" id="transactions"><div className="panel-header"><div><h3>Recent activity</h3><p>Every purchase, in one place.</p></div><div className="filter-tabs"><button className={filter === "All activity" ? "selected" : ""} onClick={() => setFilter("All activity")}>All activity</button><button className={filter === "Outstanding" ? "selected" : ""} onClick={() => setFilter("Outstanding")}>Outstanding</button></div></div><div className="table-wrap"><table><thead><tr><th>Student</th><th>Purchase</th><th>Date</th><th>Amount</th><th>Status</th><th /></tr></thead><tbody>{visiblePurchases.map((purchase) => <tr key={purchase.id}><td><span className="student-avatar">{purchase.student.split(" ").map((part) => part[0]).join("")}</span><strong>{purchase.student}</strong></td><td>{purchase.item}</td><td className="muted">{purchase.date}</td><td><strong>{currency.format(purchase.amount)}</strong></td><td><button className={`status ${purchase.status.toLowerCase()}`} onClick={() => togglePayment(purchase.id)}>{purchase.status}</button></td><td><button className="row-more" aria-label={`More options for ${purchase.student}`}>···</button></td></tr>)}</tbody></table></div><button className="load-more" onClick={() => setFilter("All activity")}>View all transactions <span>→</span></button></section>
          <section className="panel balance-panel" id="students"><div className="panel-header"><div><h3>Who owes what</h3><p>Prioritize follow-ups.</p></div><button className="small-icon" aria-label="More balance options">···</button></div><div className="balance-list">{studentBalances.map(([name, balance], index) => <div className="balance-row" key={name}><span className={`student-avatar tone-${index + 1}`}>{name.split(" ").map((part) => part[0]).join("")}</span><span className="balance-name"><strong>{name}</strong><small>{index === 0 ? "Most outstanding" : "Needs a reminder"}</small></span><strong className="balance-amount">{currency.format(balance)}</strong></div>)}</div><button className="outline-button">Manage students <span>→</span></button></section></div>
        <section className="add-section"><div><p className="eyebrow accent">QUICK ENTRY</p><h3>Record a new purchase</h3><p>Add it now, keep the conversation easy later.</p></div><form className="purchase-form" onSubmit={addPurchase}><label>Student<input id="add-purchase" value={student} onChange={(event) => setStudent(event.target.value)} placeholder="e.g. Samira Cole" /></label><label>What did they buy?<input value={item} onChange={(event) => setItem(event.target.value)} placeholder="e.g. Fruit cup" /></label><label>Amount<input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="$ 0.00" /></label><button className="primary-button" type="submit">Add to ledger <span>→</span></button></form></section>
      </div></section>
    </main>
  );
}
