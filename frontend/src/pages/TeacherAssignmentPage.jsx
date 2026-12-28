import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api/v1/group3/teacher-assignments";

export default function TeacherAssignmentPage() {
  const [items, setItems] = useState([]);
  const [teacherName, setTeacherName] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [className, setClassName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadItems = async () => {
    try {
      setError("");
      const res = await axios.get(API_URL);
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
          ? res.data.data
          : [];
      setItems(list);
    } catch {
      setError("Failed to load assignments. Make sure the Laravel server is running.");
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError("");
      setMessage("");
      await axios.post(API_URL, {
        teacher_name: teacherName,
        subject_name: subjectName,
        class_name: className,
      });
      setTeacherName("");
      setSubjectName("");
      setClassName("");
      setMessage("Assignment saved successfully.");
      loadItems();
    } catch {
      setError("Failed to save assignment. Check the controller field names.");
    }
  };

  const handleDelete = async (id) => {
    try {
      setError("");
      setMessage("");
      await axios.delete(`${API_URL}/${id}`);
      setMessage("Assignment deleted.");
      loadItems();
    } catch {
      setError("Failed to delete assignment.");
    }
  };

  return (
    <div
      style={{
        backgroundColor: "#F5F5F5",
        color: "#051F20",
        padding: "20px",
        borderRadius: "8px",
      }}
    >
      <h2 style={{ marginTop: 0, color: "#051F20" }}>2. Teacher Assignment</h2>

      {message && (
        <p style={{ color: "#235347", fontWeight: 600 }}>{message}</p>
      )}
      {error && (
        <p style={{ color: "#991b1b", fontWeight: 600 }}>{error}</p>
      )}

      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "16px",
        }}
      >
        <input
          placeholder="Teacher Name"
          value={teacherName}
          onChange={(e) => setTeacherName(e.target.value)}
          required
          style={{
            padding: "8px",
            borderRadius: "4px",
            border: "1px solid #cbd5e1",
          }}
        />
        <input
          placeholder="Subject"
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          required
          style={{
            padding: "8px",
            borderRadius: "4px",
            border: "1px solid #cbd5e1",
          }}
        />
        <input
          placeholder="Class / Grade"
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          required
          style={{
            padding: "8px",
            borderRadius: "4px",
            border: "1px solid #cbd5e1",
          }}
        />
        <button
          type="submit"
          style={{
            backgroundColor: "#235347",
            color: "#DAF1DE",
            border: "none",
            padding: "8px 14px",
            borderRadius: "4px",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          + Save Assignment
        </button>
      </form>

      <table
        width="100%"
        cellPadding="8"
        style={{ borderCollapse: "collapse", backgroundColor: "#ffffff" }}
      >
        <thead>
          <tr style={{ backgroundColor: "#DAF1DE", textAlign: "left" }}>
            <th>ID</th>
            <th>Details</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan="3">No teacher assignments found.</td>
            </tr>
          ) : (
            items.map((row, idx) => (
              <tr
                key={row.id ?? idx}
                style={{ borderBottom: "1px solid #e2e8f0" }}
              >
                <td>{row.id ?? idx + 1}</td>
                <td>{JSON.stringify(row)}</td>
                <td>
                  <button
                    onClick={() => handleDelete(row.id)}
                    style={{ cursor: "pointer", padding: "4px 10px" }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}