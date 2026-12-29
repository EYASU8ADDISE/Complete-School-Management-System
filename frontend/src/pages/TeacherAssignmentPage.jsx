import { useEffect, useState } from "react";
import axios from "axios";

const API_BASE = "http://" + "127.0.0.1:8000" + "/api/v1/group3";

export default function TeacherAssignmentPage() {
  const [items, setItems] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [staffId, setStaffId] = useState("1");
  const [subjectId, setSubjectId] = useState("");
  const [sectionId, setSectionId] = useState("1");
  const [termId, setTermId] = useState("1");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setError("");
      const [assignRes, subRes] = await Promise.all([
        axios.get(`${API_BASE}/teacher-assignments`),
        axios.get(`${API_BASE}/subjects`),
      ]);
      setItems(Array.isArray(assignRes.data) ? assignRes.data : []);
      const subList = Array.isArray(subRes.data) ? subRes.data : subRes.data?.subjects || [];
      setSubjects(subList);
    } catch {
      setError("Failed to load assignments. Check Laravel server.");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError("");
      setMessage("");
      await axios.post(`${API_BASE}/teacher-assignments`, {
        staff_id: Number(staffId),
        subject_id: Number(subjectId),
        section_id: Number(sectionId),
        term_id: Number(termId),
      });
      setSubjectId("");
      setMessage("✓ Teacher assignment saved successfully!");
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save assignment.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE}/teacher-assignments/${id}`);
      setMessage("Assignment removed.");
      loadData();
    } catch {
      setError("Failed to delete assignment.");
    }
  };

  return (
    <div>
      <div style={{ backgroundColor: "var(--brand-pale-mint)", padding: "20px 24px", borderRadius: "10px", marginBottom: "20px", border: "1px solid var(--brand-sage-green)" }}>
        <h1 style={{ margin: "0 0 6px 0", color: "var(--brand-deep-green)", fontSize: "22px" }}>2. Teacher Assignment Management</h1>
        <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "14px" }}>Assign teachers to subjects, sections, and academic terms with duplicate prevention.</p>
      </div>

      {message && <div style={{ padding: "12px 16px", backgroundColor: "var(--alert-success-bg)", color: "var(--alert-success-text)", marginBottom: "16px", borderRadius: "6px", fontWeight: "600" }}>{message}</div>}
      {error && <div style={{ padding: "12px 16px", backgroundColor: "#fee2e2", color: "#991b1b", marginBottom: "16px", borderRadius: "6px", fontWeight: "600" }}>⚠ {error}</div>}

      <form onSubmit={handleSubmit} style={{ backgroundColor: "#ffffff", padding: "20px", borderRadius: "10px", border: "1px solid var(--neutral-soft-gray)", marginBottom: "24px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", alignItems: "end" }}>
        <div>
          <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>Teacher</label>
          <select value={staffId} onChange={(e) => setStaffId(e.target.value)} style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid var(--neutral-soft-gray)" }}>
            <option value="1">Abebe Kebede (Senior Math)</option>
            <option value="2">Tigist Alemu (Science)</option>
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>Subject</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} required style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid var(--neutral-soft-gray)" }}>
            <option value="">-- Select Subject --</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>Class / Section</label>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid var(--neutral-soft-gray)" }}>
            <option value="1">Grade 10 - Section A</option>
            <option value="2">Grade 10 - Section B</option>
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>Academic Term</label>
          <select value={termId} onChange={(e) => setTermId(e.target.value)} style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid var(--neutral-soft-gray)" }}>
            <option value="1">2018 E.C - Term 1</option>
            <option value="2">2018 E.C - Term 2</option>
          </select>
        </div>

        <button type="submit" style={{ backgroundColor: "var(--brand-forest-green)", color: "#ffffff", border: "none", padding: "9px 16px", borderRadius: "6px", cursor: "pointer", fontWeight: "600" }}>
          + Assign Teacher
        </button>
      </form>

      <div style={{ backgroundColor: "#ffffff", padding: "20px", borderRadius: "10px", border: "1px solid var(--neutral-soft-gray)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ backgroundColor: "var(--brand-pale-mint)", color: "var(--brand-deep-green)" }}>
              <th style={{ padding: "10px" }}>ID</th>
              <th style={{ padding: "10px" }}>Teacher</th>
              <th style={{ padding: "10px" }}>Subject</th>
              <th style={{ padding: "10px" }}>Section</th>
              <th style={{ padding: "10px" }}>Term</th>
              <th style={{ padding: "10px" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan="6" style={{ padding: "14px", color: "var(--text-secondary)" }}>No teacher assignments yet.</td></tr>
            ) : (
              items.map((row) => (
                <tr key={row.id} style={{ borderBottom: "1px solid var(--neutral-soft-gray)" }}>
                  <td style={{ padding: "10px" }}>{row.id}</td>
                  <td style={{ padding: "10px" }}>{row.staff_id === 1 ? "Abebe Kebede" : `Staff #${row.staff_id}`}</td>
                  <td style={{ padding: "10px" }}>{subjects.find((s) => s.id === row.subject_id)?.name || `Subject #${row.subject_id}`}</td>
                  <td style={{ padding: "10px" }}>{row.section_id === 1 ? "Grade 10A" : `Section #${row.section_id}`}</td>
                  <td style={{ padding: "10px" }}>Term {row.term_id}</td>
                  <td style={{ padding: "10px" }}>
                    <button onClick={() => handleDelete(row.id)} style={{ backgroundColor: "#b91c1c", color: "#fff", border: "none", padding: "5px 10px", borderRadius: "4px", cursor: "pointer" }}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
