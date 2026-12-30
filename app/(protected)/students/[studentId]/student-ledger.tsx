"use client";

import Link from "next/link";
import { type FormEvent, useMemo, useRef, useState } from "react";
import { formatAddisDate, formatBirrCents, type LedgerTransaction } from "../../../../lib/ledger-format";
import { recordTransaction, voidTransaction } from "../../transaction-actions";

type Student = {
  id: string;
  name: string;
  phone: string | null;
};

type StudentLedgerProps = {
  initialDate: string;
  initialError: string | null;
  initialFormType: "debt" | "payment" | null;
  initialTransactions: LedgerTransaction[];
  student: Student;
};

function sortTransactions(transactions: LedgerTransaction[]) {
  return [...transactions].sort(
    (first, second) =>
      second.date.localeCompare(first.date) ||
      second.createdAt.localeCompare(first.createdAt),
  );
}

export default function StudentLedger({
  initialDate,
  initialError,
  initialFormType,
  initialTransactions,
  student,
}: StudentLedgerProps) {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [activeForm, setActiveForm] = useState<"debt" | "payment" | null>(
    initialFormType,
  );
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(initialDate);
  const [error, setError] = useState(initialError ?? "");
  const [notice, setNotice] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [voidingId, setVoidingId] = useState<string | null>(null);
  const mutationInProgress = useRef(false);

  const balanceCents = useMemo(
    () =>
      transactions.reduce((balance, transaction) => {
        if (transaction.voided) return balance;
        return balance + (transaction.type === "debt" ? transaction.amountCents : -transaction.amountCents);
      }, 0),
    [transactions],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutationInProgress.current) return;

    mutationInProgress.current = true;
    setIsSaving(true);
    setError("");
    setNotice("");

    try {
      const formData = new FormData(event.currentTarget);
      const result = await recordTransaction(formData);
      if (!result.ok) {
        setError(result.message);
        return;
      }

      setTransactions((current) => sortTransactions([result.transaction, ...current]));
      setAmount("");
      setNote("");
      setNotice("Transaction recorded.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not record this transaction. Please try again.",
      );
    } finally {
      mutationInProgress.current = false;
      setIsSaving(false);
    }
  }

  async function handleVoid(transaction: LedgerTransaction) {
    if (mutationInProgress.current) return;
    const confirmed = window.confirm(
      "Void this transaction? It will stay visible but no longer affect the balance.",
    );
    if (!confirmed) return;

    mutationInProgress.current = true;
    setVoidingId(transaction.id);
    setError("");
    setNotice("");

    try {
      const result = await voidTransaction(transaction.id);
      if (!result.ok) {
        setError(result.message);
        return;
      }

      setTransactions((current) =>
        current.map((entry) =>
          entry.id === transaction.id ? { ...entry, voided: true } : entry,
        ),
      );
      setNotice("Transaction voided. It remains in the history.");
    } catch (voidError) {
      setError(
        voidError instanceof Error
          ? voidError.message
          : "Could not void this transaction. Please try again.",
      );
    } finally {
      mutationInProgress.current = false;
      setVoidingId(null);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">L</span>
          LoungeLedger
        </div>
        <div className="sidebar-label">Workspace</div>
        <nav className="nav-list" aria-label="Workspace">
          <Link className="nav-item" href="/">
            <span aria-hidden="true">♧</span>
            Students
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-label">Student</div>
          <p>{student.name}</p>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">STUDENT LEDGER</p>
            <h1>{student.name}</h1>
          </div>
          <Link className="student-back-link" href="/">Back to students</Link>
        </header>

        <div className="content-inner">
          <section className="student-balance-card">
            <div>
              <p className="eyebrow accent">CURRENT BALANCE</p>
              <strong>
                {initialError ? "Balance unavailable" : formatBirrCents(balanceCents)}
              </strong>
            </div>
            <p>Debts add to the balance. Payments subtract. Voided entries do not count.</p>
          </section>

          <div className="student-ledger-grid">
            <section className="panel transaction-form-panel">
              <div className="panel-header">
                <div>
                  <h3>Transactions</h3>
                  <p>Choose what you need to record. Amounts are in birr.</p>
                </div>
              </div>
              <div className="student-transaction-actions">
                <button
                  className="primary-button"
                  onClick={() => {
                    setActiveForm("debt");
                    setError("");
                    setNotice("");
                  }}
                  type="button"
                >
                  Add debt
                </button>
                <button
                  className="outline-button"
                  onClick={() => {
                    setActiveForm("payment");
                    setError("");
                    setNotice("");
                  }}
                  type="button"
                >
                  Add payment
                </button>
              </div>
              {initialError && (
                <p className="student-message error" role="alert">
                  Transactions are unavailable because the history could not be loaded: {initialError}
                </p>
              )}
              {activeForm && (
                <form className="transaction-form" onSubmit={handleSubmit}>
                  <input name="student_id" type="hidden" value={student.id} />
                  <input name="transaction_type" type="hidden" value={activeForm} />
                  <h4>{activeForm === "debt" ? "Add debt" : "Add payment"}</h4>
                  <label>
                    Amount (Birr)
                    <input
                      autoFocus
                      inputMode="decimal"
                      min="0.01"
                      name="amount"
                      onChange={(event) => setAmount(event.target.value)}
                      required
                      step="0.01"
                      type="number"
                      value={amount}
                    />
                  </label>
                  <label>
                    Date
                    <input
                      name="transaction_date"
                      onChange={(event) => setDate(event.target.value)}
                      required
                      type="date"
                      value={date}
                    />
                  </label>
                  <label>
                    Note <span>(optional)</span>
                    <textarea
                      name="note"
                      onChange={(event) => setNote(event.target.value)}
                      rows={3}
                      value={note}
                    />
                  </label>
                  <div className="student-form-actions">
                    <button
                      className="primary-button"
                      disabled={isSaving || voidingId !== null || Boolean(initialError)}
                      type="submit"
                    >
                      {initialError
                        ? "Transactions unavailable"
                        : isSaving
                          ? "Saving…"
                          : activeForm === "debt"
                            ? "Save debt"
                            : "Save payment"}
                    </button>
                    <button
                      className="student-cancel"
                      disabled={isSaving || voidingId !== null}
                      onClick={() => setActiveForm(null)}
                      type="button"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              {error && <p className="student-message error" role="alert">{error}</p>}
              {notice && <p className="student-message success" role="status">{notice}</p>}
            </section>

            <section className="panel transaction-history">
              <div className="panel-header">
                <div>
                  <h3>Transaction history</h3>
                  <p>{transactions.length} entr{transactions.length === 1 ? "y" : "ies"}</p>
                </div>
              </div>
              {initialError ? (
                <p className="student-message error" role="alert">
                  Could not load transaction history: {initialError}
                </p>
              ) : transactions.length === 0 ? (
                <p className="student-empty">No transactions yet.</p>
              ) : (
                <div className="transaction-list">
                  {transactions.map((transaction) => (
                    <article
                      className={`transaction-entry${transaction.voided ? " voided" : ""}`}
                      key={transaction.id}
                    >
                      <div className="transaction-entry-main">
                        <div>
                          <strong className="transaction-type">
                            {transaction.type === "debt" ? "Debt" : "Payment"}
                          </strong>
                          {transaction.voided && <span className="voided-label">Voided</span>}
                          <p>{transaction.note || "No note"}</p>
                        </div>
                        <strong className="transaction-amount">
                          {transaction.type === "payment" ? "−" : "+"}
                          {formatBirrCents(transaction.amountCents)}
                        </strong>
                      </div>
                      <div className="transaction-entry-meta">
                        <span>{formatAddisDate(transaction.date)}</span>
                        <span>Recorded by {transaction.createdByEmail ?? `staff ${transaction.createdBy.slice(0, 8)}`}</span>
                        {!transaction.voided && (
                          <button
                            disabled={voidingId !== null}
                            onClick={() => handleVoid(transaction)}
                            type="button"
                          >
                            {voidingId === transaction.id ? "Voiding…" : "Void"}
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
