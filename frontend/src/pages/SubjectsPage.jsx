import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://' + '127.0.0.1:8000' + '/api/v1/group3';

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 10');
  const [weeklyPeriods, setWeeklyPeriods] = useState(4);
  const [message, setMessage] = useState('');

  const fetchSubjects = () => {
    axios.get(`${API_BASE}/subjects`)
      .then((res) => setSubjects(res.data.subjects))
      .catch((err) => console.error('Error fetching subjects:', err));
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    axios.post(`${API_BASE}/subjects`, {
      name,
      code,
      grade_level: gradeLevel,
      weekly_periods: Number(weeklyPeriods),
    })
      .then((res) => {
        setMessage(res.data.message);
        setName('');
        setCode('');
        fetchSubjects();
      })
      .catch(() => setMessage('Error adding subject!'));
  };

  const handleDelete = (id) => {
    axios.delete(`${API_BASE}/subjects/${id}`)
      .then((res) => {
        setMessage(res.data.message);
        fetchSubjects();
      });
  };

  return (
    <div>
      <div style={{ backgroundColor: 'var(--brand-pale-mint)', padding: '20px 24px', borderRadius: '10px', marginBottom: '20px', border: '1px solid var(--brand-sage-green)' }}>
        <h1 style={{ margin: '0 0 6px 0', color: 'var(--brand-deep-green)', fontSize: '22px' }}>1. Curriculum & Subject Management</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>Register, view, and manage school subjects per grade level</p>
      </div>

      {message && (
        <div style={{ padding: '12px 16px', backgroundColor: 'var(--alert-success-bg)', color: 'var(--alert-success-text)', marginBottom: '16px', borderRadius: '6px', fontWeight: '500' }}>
          ✓ {message}
        </div>
      )}

      <div style={{ backgroundColor: 'var(--neutral-pure-white)', padding: '24px', borderRadius: '10px', border: '1px solid var(--neutral-soft-gray)', marginBottom: '24px' }}>
        <h3 style={{ marginTop: 0, color: 'var(--brand-deep-green)' }}>Add New Subject</h3>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Subject Name</label>
            <input type="text" placeholder="e.g. Physics" value={name} onChange={(e) => setName(e.target.value)} required style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)', boxSizing: 'border-box' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Subject Code</label>
            <input type="text" placeholder="e.g. PHYS-10" value={code} onChange={(e) => setCode(e.target.value)} required style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)', boxSizing: 'border-box' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Grade Level</label>
            <select value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)' }}>
              <option value="Grade 9">Grade 9</option>
              <option value="Grade 10">Grade 10</option>
              <option value="Grade 11">Grade 11</option>
              <option value="Grade 12">Grade 12</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Weekly Periods</label>
            <input type="number" min="1" max="20" value={weeklyPeriods} onChange={(e) => setWeeklyPeriods(e.target.value)} required style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)', boxSizing: 'border-box' }} />
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <button type="submit" style={{ padding: '10px 24px', backgroundColor: 'var(--brand-forest-green)', color: 'var(--text-on-dark)', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}>
              + Save Subject
            </button>
          </div>
        </form>
      </div>

      <div style={{ backgroundColor: 'var(--neutral-pure-white)', padding: '24px', borderRadius: '10px', border: '1px solid var(--neutral-soft-gray)' }}>
        <h3 style={{ marginTop: 0, color: 'var(--brand-deep-green)' }}>Registered Subjects ({subjects.length})</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: 'var(--brand-pale-mint)', color: 'var(--brand-deep-green)' }}>
              <th style={{ padding: '12px' }}>Code</th>
              <th style={{ padding: '12px' }}>Subject Name</th>
              <th style={{ padding: '12px' }}>Grade Level</th>
              <th style={{ padding: '12px' }}>Periods/Week</th>
              <th style={{ padding: '12px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((sub) => (
              <tr key={sub.id} style={{ borderBottom: '1px solid var(--neutral-soft-gray)' }}>
                <td style={{ padding: '12px', fontWeight: '600' }}>{sub.code}</td>
                <td style={{ padding: '12px' }}>{sub.name}</td>
                <td style={{ padding: '12px' }}>{sub.grade_level}</td>
                <td style={{ padding: '12px' }}>{sub.weekly_periods}</td>
                <td style={{ padding: '12px' }}>
                  <button onClick={() => handleDelete(sub.id)} style={{ padding: '4px 10px', backgroundColor: 'var(--alert-error-bg)', color: 'var(--alert-error-text)', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: '600' }}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
