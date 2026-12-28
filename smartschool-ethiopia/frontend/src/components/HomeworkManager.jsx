import React, { useEffect, useMemo, useState } from "react";
import "../styles/SmartSchool.css";

const API_BASE = "/api/v1/assignments";

const INITIAL_ITEMS = [
  {
    id: 1,
    title: "Mathematics Practice Problems",
    description: "Solve exercises 1 to 15 on quadratic equations and inequalities.",
    class_name: "Grade 10A",
    subject: "Mathematics",
    type: "Homework",
    assigned_date: "2026-12-25",
    due_date: "2026-12-28",
    status: "Active",
  },
  {
    id: 2,
    title: "Essay on Environmental Protection",
    description: "Write a 350-word essay on reforestation and clean water in Ethiopia.",
    class_name: "Grade 11B",
    subject: "English",
    type: "Assignment",
    assigned_date: "2026-12-24",
    due_date: "2026-12-30",
    status: "Active",
  },
  {
    id: 3,
    title: "Physics Quiz Questions",
    description: "Short quiz covering Newton's laws of motion and momentum.",
    class_name: "Grade 9A",
    subject: "Physics",
    type: "Quiz",
    assigned_date: "2026-12-23",
    due_date: "2026-12-26",
    status: "Active",
  },
  {
    id: 4,
    title: "History Research Work",
    description: "Prepare notes on late 19th-century diplomatic history.",
    class_name: "Grade 12A",
    subject: "History",
    type: "Assignment",
    assigned_date: "2026-12-22",
    due_date: "2026-12-29",
    status: "Active",
  },
];

const EMPTY_FORM = {
  title: "",
  description: "",
  class_name: "Grade 11A",
  subject: "Computer Science",
  type: "Assignment",
  due_date: "2026-12-30",
};

const NAV_ITEMS = [
  "Dashboard",
  "Students",
  "Subjects",
  "Attendance",
  "Marks",
  "Homework & Assignments",
  "Exam Management",
  "Settings",
];

function formatDisplayDate(isoDate) {
  if (!isoDate) return "";
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function HomeworkManager() {
  const [role, setRole] = useState("Teacher");
  const [activeNav, setActiveNav] = useState("Homework & Assignments");
  const [assignments, setAssignments] = useState(INITIAL_ITEMS);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [selectedAssignment, setSelectedAssignment] = useState(null);

  const [classFilter, setClassFilter] = useState("All Classes");
  const [subjectFilter, setSubjectFilter] = useState("All Subjects");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;
    fetch(API_BASE)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((payload) => {
        if (active && Array.isArray(payload.data) && payload.data.length > 0) {
          setAssignments(payload.data);
        }
      })
      .catch(() => {
        // Keeps fallback sample data when running standalone without a live backend
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = assignments.length;
    const activeCount = assignments.filter((a) => a.status === "Active").length;
    const completedCount = assignments.filter((a) => a.status === "Completed").length;
    const dueSoonCount = assignments.filter((a) => {
      if (a.status !== "Active") return false;
      const diffDays = (new Date(`${a.due_date}T00:00:00`) - new Date("2026-12-27T00:00:00")) / 86400000;
      return diffDays >= 0 && diffDays <= 3;
    }).length;

    return { total, activeCount, dueSoonCount, completedCount };
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((item) => {
      const matchesClass = classFilter === "All Classes" || item.class_name === classFilter;
      const matchesSubject = subjectFilter === "All Subjects" || item.subject === subjectFilter;
      const matchesStatus = statusFilter === "All Statuses" || item.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.class_name.toLowerCase().includes(q);

      return matchesClass && matchesSubject && matchesStatus && matchesSearch;
    });
  }, [assignments, classFilter, subjectFilter, statusFilter, searchQuery]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) return;

    const optimisticItem = {
      id: Date.now(),
      ...formData,
      assigned_date: "2026-12-27",
      status: "Active",
    };

    try {
      const res = await fetch(API_BASE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        const created = await res.json();
        setAssignments((prev) => [created.data, ...prev]);
      } else {
        setAssignments((prev) => [optimisticItem, ...prev]);
      }
    } catch {
      setAssignments((prev) => [optimisticItem, ...prev]);
    }

    setFormData(EMPTY_FORM);
    setShowCreateForm(false);
  };

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === "Active" ? "Completed" : "Active";
    setAssignments((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row))
    );

    try {
      await fetch(`${API_BASE}/${item.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch {
      // Optimistic update retained
    }
  };

  const handleDelete = async (id) => {
    setAssignments((prev) => prev.filter((row) => row.id !== id));
    if (selectedAssignment?.id === id) setSelectedAssignment(null);

    try {
      await fetch(`${API_BASE}/${id}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
      });
    } catch {
      // Optimistic delete retained
    }
  };

  return (
    <div className="layout-shell">
      <aside className="sidebar">
        <div>
          <div className="brand-box">
            <div className="brand-badge">SS</div>
            <div className="brand-title">SmartSchool Ethiopia</div>
          </div>

          <ul className="nav-list">
            {NAV_ITEMS.map((label) => (
              <li key={label}>
                <button
                  type="button"
                  className={`nav-btn ${activeNav === label ? "active" : ""}`}
                  onClick={() => setActiveNav(label)}
                >
                  <span>{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          className="nav-btn"
          onClick={() => alert("Logged out")}
        >
          <span>Logout</span>
        </button>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="school-meta">
            Wachemo Model Secondary School (WMSS-01)
          </div>
          <div className="topbar-right">
            <span>2018 E.C. (2025/2026)</span>
            <span>|</span>
            <span>Semester 1</span>
            <button
              type="button"
              className="role-pill"
              onClick={() => setRole((prev) => (prev === "Teacher" ? "Student" : "Teacher"))}
            >
              {role} ▾
            </button>
          </div>
        </header>

        <main className="content-container">
          {role === "Teacher" ? (
            <>
              <div className="page-header">
                <div>
                  <h1>Homework &amp; Assignment Management</h1>
                  <p>Create and manage homework and assignments for your students</p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setShowCreateForm((prev) => !prev)}
                >
                  + New Homework
                </button>
              </div>

              <section className="stats-grid" aria-label="Homework Statistics">
                <div className="stat-card">
                  <div className="stat-icon badge-homework">12</div>
                  <div>
                    <div className="stat-value">{stats.total}</div>
                    <div className="stat-label">Total Homework</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon badge-active">✓</div>
                  <div>
                    <div className="stat-value">{stats.activeCount}</div>
                    <div className="stat-label">Active</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon badge-assignment">⏱</div>
                  <div>
                    <div className="stat-value">{stats.dueSoonCount}</div>
                    <div className="stat-label">Due Soon (within 3 days)</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon badge-quiz">✔</div>
                  <div>
                    <div className="stat-value">{stats.completedCount}</div>
                    <div className="stat-label">Completed</div>
                  </div>
                </div>
              </section>

              {showCreateForm && (
                <section className="panel" aria-label="Create New Homework">
                  <div className="panel-toolbar">
                    <h2 className="panel-title">+ Create New Homework / Assignment</h2>
                  </div>

                  <form onSubmit={handleCreateSubmit}>
                    <div className="form-grid">
                      <div className="form-field">
                        <label htmlFor="title">Title *</label>
                        <input
                          id="title"
                          name="title"
                          type="text"
                          className="input-control"
                          placeholder="Computer Science Project"
                          value={formData.title}
                          onChange={handleFormChange}
                          required
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="class_name">Class *</label>
                        <select
                          id="class_name"
                          name="class_name"
                          className="select-control"
                          value={formData.class_name}
                          onChange={handleFormChange}
                        >
                          <option value="Grade 9A">Grade 9A</option>
                          <option value="Grade 10A">Grade 10A</option>
                          <option value="Grade 11A">Grade 11A</option>
                          <option value="Grade 11B">Grade 11B</option>
                          <option value="Grade 12A">Grade 12A</option>
                        </select>
                      </div>

                      <div className="form-field full-span">
                        <label htmlFor="description">Description / Instructions *</label>
                        <textarea
                          id="description"
                          name="description"
                          rows={3}
                          className="textarea-control"
                          placeholder="Write a short program to calculate the area of a circle using Python."
                          value={formData.description}
                          onChange={handleFormChange}
                          required
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="subject">Subject *</label>
                        <select
                          id="subject"
                          name="subject"
                          className="select-control"
                          value={formData.subject}
                          onChange={handleFormChange}
                        >
                          <option value="Computer Science">Computer Science</option>
                          <option value="Mathematics">Mathematics</option>
                          <option value="English">English</option>
                          <option value="Physics">Physics</option>
                          <option value="History">History</option>
                        </select>
                      </div>

                      <div className="form-field">
                        <label htmlFor="type">Type *</label>
                        <select
                          id="type"
                          name="type"
                          className="select-control"
                          value={formData.type}
                          onChange={handleFormChange}
                        >
                          <option value="Homework">Homework</option>
                          <option value="Assignment">Assignment</option>
                          <option value="Quiz">Quiz</option>
                        </select>
                      </div>

                      <div className="form-field">
                        <label htmlFor="due_date">Due Date *</label>
                        <input
                          id="due_date"
                          name="due_date"
                          type="date"
                          className="input-control"
                          value={formData.due_date}
                          onChange={handleFormChange}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setShowCreateForm(false)}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn-primary">
                        Create Homework
                      </button>
                    </div>
                  </form>
                </section>
              )}

              <section className="panel" aria-label="Recent Homework and Assignments">
                <div className="panel-toolbar">
                  <h2 className="panel-title">Recent Homework &amp; Assignments</h2>

                  <div className="filters-row">
                    <select
                      className="select-control"
                      value={classFilter}
                      onChange={(e) => setClassFilter(e.target.value)}
                    >
                      <option value="All Classes">All Classes</option>
                      <option value="Grade 9A">Grade 9A</option>
                      <option value="Grade 10A">Grade 10A</option>
                      <option value="Grade 11A">Grade 11A</option>
                      <option value="Grade 11B">Grade 11B</option>
                      <option value="Grade 12A">Grade 12A</option>
                    </select>

                    <select
                      className="select-control"
                      value={subjectFilter}
                      onChange={(e) => setSubjectFilter(e.target.value)}
                    >
                      <option value="All Subjects">All Subjects</option>
                      <option value="Mathematics">Mathematics</option>
                      <option value="English">English</option>
                      <option value="Physics">Physics</option>
                      <option value="History">History</option>
                      <option value="Computer Science">Computer Science</option>
                    </select>

                    <select
                      className="select-control"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="All Statuses">All Statuses</option>
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                    </select>

                    <input
                      type="search"
                      className="input-control"
                      placeholder="Search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Title</th>
                        <th>Class</th>
                        <th>Subject</th>
                        <th>Type</th>
                        <th>Assigned Date</th>
                        <th>Due Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAssignments.map((item, index) => (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td>{item.title}</td>
                          <td>{item.class_name}</td>
                          <td>{item.subject}</td>
                          <td>
                            <span
                              className={`badge ${
                                item.type === "Homework"
                                  ? "badge-homework"
                                  : item.type === "Assignment"
                                  ? "badge-assignment"
                                  : "badge-quiz"
                              }`}
                            >
                              {item.type}
                            </span>
                          </td>
                          <td>{formatDisplayDate(item.assigned_date)}</td>
                          <td>{formatDisplayDate(item.due_date)}</td>
                          <td>
                            <span
                              className={`badge ${
                                item.status === "Active" ? "badge-active" : "badge-completed"
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td>
                            <div className="action-group">
                              <button
                                type="button"
                                className="icon-btn"
                                title="View Details"
                                onClick={() => setSelectedAssignment(item)}
                              >
                                View
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                title="Toggle Status"
                                onClick={() => handleToggleStatus(item)}
                              >
                                Toggle
                              </button>
                              <button
                                type="button"
                                className="icon-btn danger"
                                title="Delete"
                                onClick={() => handleDelete(item.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {selectedAssignment && (
                <section className="panel" aria-label="Assignment Details">
                  <div className="panel-toolbar">
                    <h3 className="panel-title">{selectedAssignment.title}</h3>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setSelectedAssignment(null)}
                    >
                      Close
                    </button>
                  </div>
                  <p style={{ marginBottom: "10px", color: "var(--text-muted)" }}>
                    {selectedAssignment.class_name} • {selectedAssignment.subject} • Due{" "}
                    {formatDisplayDate(selectedAssignment.due_date)}
                  </p>
                  <p>{selectedAssignment.description}</p>
                </section>
              )}
            </>
          ) : (
            <section className="panel" aria-label="My Homework and Assignments">
              <div className="page-header">
                <div>
                  <h1>My Homework &amp; Assignments</h1>
                  <p>View your assigned tasks and due dates</p>
                </div>
              </div>

              <div className="student-list">
                {assignments.slice(0, 3).map((item) => (
                  <div key={item.id} className="student-card">
                    <div>
                      <div style={{ fontWeight: 700 }}>{item.title}</div>
                      <div style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                        {item.class_name} • {item.subject}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                        Due {formatDisplayDate(item.due_date)}
                      </span>
                      <span className="badge badge-active">{item.status}</span>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => alert(`${item.title}\n\n${item.description}`)}
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
