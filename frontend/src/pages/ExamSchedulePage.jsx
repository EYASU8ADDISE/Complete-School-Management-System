import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://127.0.0';




export default function ExamSchedulePage() {
  const [schedules, setSchedules] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    subject_id: '',
    exam_title: '',
    exam_date: '',
    start_time: '',
    end_time: '',
    room: '',
  });

  useEffect(() => {
    fetchSubjects();
    fetchSchedules();
  }, []);

  const fetchSubjects = async () => {
    try {
      const res = await axios.get(`${API_BASE}/subjects`);
      const data = Array.isArray(res.data) ? res.data : res.data.data || [];
      setSubjects(data);
    } catch (err) {
      console.error('Failed to load subjects:', err);
    }
  };

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/exam-schedules`);
      const data = Array.isArray(res.data) ? res.data : res.data.data || [];
      setSchedules(data);
    } catch (err) {
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      await axios.post(`${API_BASE}/exam-schedules`, form);
      setMessage('Exam schedule added successfully!');
      setForm({
        subject_id: '',
        exam_title: '',
        exam_date: '',
        start_time: '',
        end_time: '',
        room: '',
      });
      fetchSchedules();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not save exam schedule. Ensure the backend endpoint is ready.'
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this exam schedule?')) return;
    try {
      await axios.delete(`${API_BASE}/exam-schedules/${id}`);
      setSchedules(schedules.filter((item) => item.id !== id));
      setMessage('Exam schedule deleted.');
    } catch (err) {
      setError('Failed to delete exam schedule.');
    }
  };

  return (
    <div>
      <div
        style={{
          backgroundColor: 'var(--brand-pale-mint, #eef7f2)',
          padding: '20px 24px',
          borderRadius: '10px',
          marginBottom: '24px',
        }}
      >
        <h1 style={{ margin: '0 0 6px 0', color: 'var(--brand-deep-green, #1b4332)', fontSize: '22px' }}>
          4. Exam Schedule Management
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary, #4a5568)', fontSize: '14px' }}>
          Create, view, and manage examination timetables, dates, times, and assigned rooms.
        </p>
      </div>

      {message && (
        <div style={{ padding: '12px', backgroundColor: '#d4edda', color: '#155724', borderRadius: '6px', marginBottom: '16px' }}>
          {message}
        </div>
      )}
      {error && (
        <div style={{ padding: '12px', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '6px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{
          backgroundColor: '#ffffff',
          padding: '20px',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          marginBottom: '24px',
        }}
      >
        <h3 style={{ marginTop: 0, marginBottom: '16px', fontSize: '16px', color: '#1b4332' }}>
          Schedule New Exam
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px', fontWeight: '500' }}>Subject</label>
            <select
              name="subject_id"
              value={form.subject_id}
              onChange={handleChange}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e0' }}
            >
              <option value="">-- Select Subject --</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name || sub.subject_name} {sub.code ? `(${sub.code})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px', fontWeight: '500' }}>Exam Title</label>
            <input
              type="text"
              name="exam_title"
              placeholder="e.g., Mid-Term Exam"
              value={form.exam_title}
              onChange={handleChange}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e0', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px', fontWeight: '500' }}>Exam Date</label>
            <input
              type="date"
              name="exam_date"
              value={form.exam_date}
              onChange={handleChange}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e0', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px', fontWeight: '500' }}>Start Time</label>
            <input
              type="time"
              name="start_time"
              value={form.start_time}
              onChange={handleChange}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e0', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px', fontWeight: '500' }}>End Time</label>
            <input
              type="time"
              name="end_time"
              value={form.end_time}
              onChange={handleChange}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e0', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px', fontWeight: '500' }}>Room / Hall</label>
            <input
              type="text"
              name="room"
              placeholder="e.g., Block B - Room 204"
              value={form.room}
              onChange={handleChange}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e0', boxSizing: 'border-box' }}
            />
          </div>
        </div>

        <button
          type="submit"
          style={{
            marginTop: '16px',
            backgroundColor: '#1b4332',
            color: '#ffffff',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600',
          }}
        >
          + Save Exam Schedule
        </button>
      </form>

      <div
        style={{
          backgroundColor: '#ffffff',
          padding: '20px',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          overflowX: 'auto',
        }}
      >
        <h3 style={{ marginTop: 0, marginBottom: '16px', fontSize: '16px', color: '#1b4332' }}>
          Scheduled Exams
        </h3>

        {loading ? (
          <p>Loading schedules...</p>
        ) : schedules.length === 0 ? (
          <p style={{ color: '#718096', fontSize: '14px' }}>No exam schedules found yet.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f7fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '10px' }}>Subject</th>
                <th style={{ padding: '10px' }}>Exam Title</th>
                <th style={{ padding: '10px' }}>Date</th>
                <th style={{ padding: '10px' }}>Time</th>
                <th style={{ padding: '10px' }}>Room</th>
                <th style={{ padding: '10px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #edf2f7' }}>
                  <td style={{ padding: '10px' }}>{item.subject?.name || item.subject_name || item.subject_id}</td>
                  <td style={{ padding: '10px' }}>{item.exam_title}</td>
                  <td style={{ padding: '10px' }}>{item.exam_date}</td>
                  <td style={{ padding: '10px' }}>{item.start_time} - {item.end_time}</td>
                  <td style={{ padding: '10px' }}>{item.room}</td>
                  <td style={{ padding: '10px' }}>
                    <button
                      onClick={() => handleDelete(item.id)}
                      style={{
                        backgroundColor: '#e53e3e',
                        color: '#fff',
                        border: 'none',
                        padding: '5px 10px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
