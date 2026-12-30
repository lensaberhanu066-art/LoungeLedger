"use client";

import { type FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { saveStudent } from "./student-actions";
import { formatBirrCents } from "../../lib/ledger-format";

type Student = {
  id: string;
  name: string;
  phone: string | null;
  balanceCents: number;
};

type StudentsDashboardProps = {
  initialError: string | null;
  initialStudents: Student[];
};

export default function StudentsDashboard({
  initialError,
  initialStudents,
}: StudentsDashboardProps) {
  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState(initialError ?? "");
  const [notice, setNotice] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const submissionInProgress = useRef(false);

  const visibleStudents = students.filter((student) => {
    const searchText = search.trim().toLowerCase();
    return (
      student.name.toLowerCase().includes(searchText) ||
      (student.phone ?? "").toLowerCase().includes(searchText)
    );
  });
  const totalOutstandingCents = students.reduce(
    (total, student) => total + Math.max(student.balanceCents, 0),
    0,
  );
  const studentsOwing = students.filter((student) => student.balanceCents > 0).length;

  function startEditing(student: Student) {
    setEditingId(student.id);
    setName(student.name);
    setPhone(student.phone ?? "");
    setError("");
    setNotice("");
  }

  function cancelEditing() {
    setEditingId(null);
    setName("");
    setPhone("");
    setError("");
    setNotice("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionInProgress.current) return;

    submissionInProgress.current = true;
    setIsSaving(true);
    setError("");
    setNotice("");

    try {
      const result = await saveStudent(new FormData(event.currentTarget));
      if (!result.ok) {
        setError(result.message);
        return;
      }

      setStudents((current) => {
        const existingStudent = current.find(
          (student) => student.id === result.student.id,
        );
        const savedStudent = {
          ...result.student,
          balanceCents: existingStudent?.balanceCents ?? 0,
        };
        const updated = existingStudent
          ? current.map((student) =>
              student.id === savedStudent.id ? savedStudent : student,
            )
          : [...current, savedStudent];
        return updated.sort((first, second) =>
          first.name.localeCompare(second.name),
        );
      });

      setNotice(editingId ? "Student updated." : "Student added.");
      setEditingId(null);
      setName("");
      setPhone("");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save this student. Please try again.",
      );
    } finally {
      submissionInProgress.current = false;
      setIsSaving(false);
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
          <a className="nav-item active" href="#students">
            <span aria-hidden="true">♧</span>
            Students
          </a>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-label">Shared lounge</div>
          <p>Student records are shared with your lounge staff.</p>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">STUDENT RECORDS</p>
            <h1>Student directory</h1>
          </div>
        </header>

        <div className="content-inner" id="students">
          <div className="intro-row">
            <div>
              <p className="eyebrow accent">YOUR LOUNGE</p>
              <h2>Manage students.</h2>
              <p className="subcopy">
                Add and update student contact details shared by your staff.
              </p>
            </div>
          </div>

          {!initialError && (
            <div className="stats-grid">
              <div className="stat-card dark-card">
                <span className="stat-icon">Br</span>
                <p>Total outstanding</p>
                <strong>{formatBirrCents(totalOutstandingCents)}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-icon green">◷</span>
                <p>Students with a balance</p>
                <strong>{studentsOwing}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-icon orange">♧</span>
                <p>Total students</p>
                <strong>{students.length}</strong>
              </div>
            </div>
          )}

          <section className="panel student-panel" aria-labelledby="student-list-heading">
            <div className="panel-header student-panel-header">
              <div>
                <h3 id="student-list-heading">Students</h3>
                <p>{students.length} student{students.length === 1 ? "" : "s"}</p>
              </div>
              <label className="student-search">
                Search students
                <input
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Name or phone"
                  type="search"
                  value={search}
                />
              </label>
            </div>

            <div className="student-editor">
              <h3>{editingId ? "Edit student" : "Add a student"}</h3>
              <form className="student-form" onSubmit={handleSubmit}>
                <input name="id" type="hidden" value={editingId ?? ""} />
                <label>
                  Name
                  <input
                    autoComplete="name"
                    maxLength={200}
                    name="name"
                    onChange={(event) => setName(event.target.value)}
                    required
                    value={name}
                  />
                </label>
                <label>
                  Phone <span>(optional)</span>
                  <input
                    autoComplete="tel"
                    name="phone"
                    onChange={(event) => setPhone(event.target.value)}
                    value={phone}
                  />
                </label>
                <div className="student-form-actions">
                  <button className="primary-button" disabled={isSaving} type="submit">
                    {isSaving
                      ? "Saving…"
                      : editingId
                        ? "Save changes"
                        : "Add student"}
                  </button>
                  {editingId && (
                    <button
                      className="student-cancel"
                      disabled={isSaving}
                      onClick={cancelEditing}
                      type="button"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            {(error || initialError) && (
              <p className="student-message error" role="alert">
                {error || `Could not load students: ${initialError}`}
              </p>
            )}
            {notice && (
              <p className="student-message success" role="status">
                {notice}
              </p>
            )}

            {initialError ? null : students.length === 0 ? (
              <p className="student-empty">No students yet. Add the first student above.</p>
            ) : visibleStudents.length === 0 ? (
              <p className="student-empty">No students match your search.</p>
            ) : (
              <div className="table-wrap">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Balance (Birr)</th>
                      <th><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleStudents.map((student) => (
                      <tr key={student.id}>
                        <td>
                          <span className="student-avatar" aria-hidden="true">
                            {student.name.slice(0, 1).toUpperCase()}
                          </span>
                          <Link
                            className="student-link"
                            href={`/students/${student.id}`}
                          >
                            <strong>{student.name}</strong>
                          </Link>
                        </td>
                        <td>{student.phone || "—"}</td>
                        <td><strong>{formatBirrCents(student.balanceCents)}</strong></td>
                        <td>
                          <div className="student-row-actions">
                            <Link
                              className="student-debt-shortcut"
                              href={`/students/${student.id}?action=debt`}
                            >
                              Add debt
                            </Link>
                            <button
                              aria-label={`Edit ${student.name}`}
                              className="student-edit"
                              disabled={isSaving}
                              onClick={() => startEditing(student)}
                              type="button"
                            >
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
