
import { useState, useEffect } from 'react';
import axios from 'axios';
import MarksEntryPage from './pages/MarksEntryPage';
import SubjectsPage from './pages/SubjectsPage';
import ExamSchedulePage from './pages/Examschedulepage.jsx';
import TeacherAssignmentPage from './pages/TeacherAssignmentPage';
import ClassTimetablePage from './pages/ClassTimetablePage';

const API_BASE = 'http://' + '127.0.0.1:8000' + '/api/v1/group3';

const MODULES = [
  { id: 'subjects', label: '1. Subjects & Curriculum', ready: true },
  { id: 'assignments', label: '2. Teacher Assignment', ready: false },
  { id: 'timetable', label: '3. Class Timetable', ready: true },
  { id: 'exams', label: '4. Exam Schedule', ready: false },
  { id: 'grading', label: '5. Grading Policies', ready: false },
  { id: 'attendance', label: '6. Daily Attendance', ready: true },
  { id: 'homework', label: '7. Homework & Tasks', ready: false },
  { id: 'marks', label: '8. Assessments & Marks', ready: true },
  { id: 'approval', label: '9. Marks Moderation/Lock', ready: false },
  { id: 'reports', label: '10. Report Cards', ready: false },
  { id: 'ranking', label: '11. Class Ranking', ready: false },
  { id: 'analytics', label: '12. Promotion & Analytics', ready: false },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('timetable');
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
    setAttendance((prev) => ({
      ...prev,
      [studentId]: status,
    }));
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

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: 'var(--neutral-smoke-white)',
    }}>

      {/* Shared Dashboard Sidebar */}
      <aside style={{
        width: '260px',
        backgroundColor: 'var(--brand-dark-forest)',
        color: 'var(--text-on-dark)',
        padding: '20px 14px',
        flexShrink: 0,
      }}>
        <div style={{
          fontWeight: 'bold',
          fontSize: '18px',
          padding: '0 10px 16px',
          borderBottom: '1px solid var(--brand-deep-green)',
        }}>
          SmartSchool Ethiopia

          <div style={{
            fontSize: '12px',
            color: 'var(--brand-sage-green)',
            fontWeight: 'normal',
            marginTop: '4px',
          }}>
            Group 3 • Academic Module
          </div>
        </div>

        <nav style={{
          marginTop: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}>
          {MODULES.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => {
                setMessage('');
                setActiveTab(mod.id);
              }}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: activeTab === mod.id ? '600' : '400',
                backgroundColor: activeTab === mod.id
                  ? 'var(--brand-forest-green)'
                  : 'transparent',
                color: mod.ready
                  ? 'var(--text-on-dark)'
                  : 'var(--brand-sage-green)',
              }}
            >
              {mod.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Dashboard Content */}
      <main style={{
        flex: 1,
        padding: '28px 36px',
        maxWidth: '960px',
      }}>

        {/* Module 1: Subjects & Curriculum */}
        {activeTab === 'subjects' && <SubjectsPage />}
        {activeTab === 'timetable' && <ClassTimetablePage />}

        {/* Module 6: Daily Student Attendance */}
        {activeTab === 'attendance' && (
          <div>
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
                6. Daily Student Attendance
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
          </div>
        )}

        {/* Member 7: Assessment & Marks Management */}
        {activeTab === 'marks' && <MarksEntryPage />}

        {/* Other Team Modules */}
        {activeTab !== 'subjects' &&
          activeTab !== 'attendance' &&
          activeTab !== 'marks' && (
            <div style={{
              backgroundColor: 'var(--neutral-pure-white)',
              padding: '32px',
              borderRadius: '10px',
              border: '1px solid var(--neutral-soft-gray)',
            }}>
              <h2 style={{
                marginTop: 0,
                color: 'var(--brand-deep-green)',
              }}>
                {MODULES.find((m) => m.id === activeTab)?.label}
              </h2>

              <p style={{ color: 'var(--text-secondary)' }}>
                Assigned team member module — connect its React page component
                when that module is integrated.
              </p>
            </div>
          )}

      </main>
    </div>
  );
}
