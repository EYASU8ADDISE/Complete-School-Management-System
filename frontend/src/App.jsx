
import { useState, useEffect } from 'react';
import axios from 'axios';
import MarksEntryPage from './pages/MarksEntryPage';

const API_BASE = 'http://' + '127.0.0.1:8000' + '/api/v1/group3';

export default function App() {
  const [activeTab, setActiveTab] = useState('attendance');

  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (activeTab !== 'attendance') return;

    axios.get(`${API_BASE}/students`)
      .then((res) => {
        setStudents(res.data.students);
        const initialStatus = {};
        res.data.students.forEach((s) => {
          initialStatus[s.id] = 'present';
        });
        setAttendance(initialStatus);
      })
      .catch((err) => console.error('API Error:', err));
  }, [activeTab]);

  const handleStatusChange = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const records = students.map((s) => ({
      student_id: s.id,
      status: attendance[s.id] || 'present',
    }));

    axios.post(`${API_BASE}/attendances`, { date, records })
      .then((res) => setMessage(res.data.message))
      .catch(() => setMessage('Error saving attendance!'));
  };

  const tabStyle = (tab) => ({
    padding: '12px 24px',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer',
    fontWeight: '600',
    backgroundColor: activeTab === tab ? '#235347' : '#DAF1DE',
    color: activeTab === tab ? '#FFFFFF' : '#051F20',
  });

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--neutral-smoke-white)',
    }}>

      {/* Workspace Navigation */}
      <nav style={{
        backgroundColor: '#051F20',
        padding: '14px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        flexWrap: 'wrap',
      }}>
        <strong style={{
          color: '#FFFFFF',
          fontSize: '18px',
          marginRight: 'auto',
        }}>
          SmartSchool Ethiopia — Group 3
        </strong>

        <button
          type="button"
          style={tabStyle('attendance')}
          onClick={() => {
            setMessage('');
            setActiveTab('attendance');
          }}
        >
          Attendance
        </button>

        <button
          type="button"
          style={tabStyle('marks')}
          onClick={() => {
            setMessage('');
            setActiveTab('marks');
          }}
        >
          Marks Entry
        </button>
      </nav>

      {/* Marks Entry */}
      {activeTab === 'marks' && <MarksEntryPage />}

      {/* Existing Attendance — Preserved */}
      {activeTab === 'attendance' && (
        <main style={{
          maxWidth: '880px',
          margin: '32px auto',
          padding: '0 16px',
        }}>

          <div style={{
            backgroundColor: 'var(--brand-pale-mint)',
            padding: '20px 24px',
            borderRadius: '10px',
            marginBottom: '20px',
            border: '1px solid var(--brand-sage-green)',
          }}>
            <h1 style={{
              margin: '0 0 6px 0',
              color: 'var(--brand-deep-green)',
              fontSize: '22px',
            }}>
              Daily Student Attendance
            </h1>

            <p style={{
              margin: 0,
              color: 'var(--text-secondary)',
              fontSize: '14px',
            }}>
              Subject: Mathematics (MATH-10) • Teacher: Abebe Kebede
            </p>
          </div>

          <div style={{
            backgroundColor: 'var(--neutral-pure-white)',
            padding: '24px',
            borderRadius: '10px',
            border: '1px solid var(--neutral-soft-gray)',
          }}>

            <div style={{ marginBottom: '20px' }}>
              <label style={{
                color: 'var(--text-primary)',
                fontWeight: '600',
              }}>
                Select Date:
              </label>

              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--neutral-soft-gray)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {message && (
              <div style={{
                padding: '12px 16px',
                backgroundColor: 'var(--alert-success-bg)',
                color: 'var(--alert-success-text)',
                marginBottom: '16px',
                borderRadius: '6px',
                fontWeight: '500',
              }}>
                ✓ {message}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'left',
              }}>
                <thead>
                  <tr style={{
                    backgroundColor: 'var(--brand-pale-mint)',
                    color: 'var(--brand-deep-green)',
                  }}>
                    <th style={{
                      padding: '12px',
                      borderBottom: '1px solid var(--neutral-soft-gray)',
                    }}>
                      Admission No
                    </th>

                    <th style={{
                      padding: '12px',
                      borderBottom: '1px solid var(--neutral-soft-gray)',
                    }}>
                      Student Name
                    </th>

                    <th style={{
                      padding: '12px',
                      borderBottom: '1px solid var(--neutral-soft-gray)',
                    }}>
                      Attendance Status
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {students.map((student) => (
                    <tr
                      key={student.id}
                      style={{
                        borderBottom: '1px solid var(--neutral-soft-gray)',
                      }}
                    >
                      <td style={{
                        padding: '12px',
                        color: 'var(--text-secondary)',
                        fontWeight: '500',
                      }}>
                        {student.admission_no}
                      </td>

                      <td style={{
                        padding: '12px',
                        color: 'var(--text-primary)',
                        fontWeight: '600',
                      }}>
                        {student.full_name}
                      </td>

                      <td style={{ padding: '12px' }}>
                        {['present', 'absent', 'late', 'excused'].map((status) => (
                          <label
                            key={status}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              marginRight: '14px',
                              textTransform: 'capitalize',
                              color: 'var(--text-primary)',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <input
                              type="radio"
                              name={`status-${student.id}`}
                              checked={attendance[student.id] === status}
                              onChange={() => handleStatusChange(student.id, status)}
                              style={{
                                accentColor: 'var(--brand-forest-green)',
                              }}
                            />
                            {' '}{status}
                          </label>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <button
                type="submit"
                style={{
                  marginTop: '20px',
                  padding: '10px 24px',
                  backgroundColor: 'var(--brand-forest-green)',
                  color: 'var(--text-on-dark)',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '15px',
                  fontWeight: '600',
                }}
              >
                Save Attendance
              </button>
            </form>
          </div>
        </main>
      )}
    </div>
  );
}
