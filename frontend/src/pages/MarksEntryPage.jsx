
import { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = 'http://127.0.0.1:8000/api/v1/group3';

const styles = {
  page: {
    minHeight: '100vh',
    background: '#F5F5F5',
    padding: '28px 16px',
    color: '#051F20',
  },
  container: { maxWidth: '1100px', margin: 'auto' },
  card: {
    background: '#fff',
    padding: '22px',
    borderRadius: '12px',
    border: '1px solid #ddd',
    marginBottom: '20px',
  },
  input: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ccc',
    borderRadius: '7px',
    marginTop: '6px',
    boxSizing: 'border-box',
  },
  button: {
    background: '#235347',
    color: '#fff',
    padding: '11px 20px',
    border: 0,
    borderRadius: '7px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  label: { fontWeight: 600, fontSize: '14px' },
};

export default function MarksEntryPage() {
  const [assignments, setAssignments] = useState([]);
  const [assignmentId, setAssignmentId] = useState('');
  const [assessments, setAssessments] = useState([]);
  const [assessmentId, setAssessmentId] = useState('');
  const [assessment, setAssessment] = useState(null);
  const [students, setStudents] = useState([]);
  const [scores, setScores] = useState({});
  const [statuses, setStatuses] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMarks, setLoadingMarks] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const [newAssessment, setNewAssessment] = useState({
    title: '',
    type: 'quiz',
    max_score: '100',
    weight: '10',
    due_date: '',
  });

  useEffect(() => {
    axios.get(`${API_BASE}/assignments`)
      .then((res) => setAssignments(res.data.assignments || []))
      .catch(() => setMessage('Could not load teacher assignments.'));
  }, []);

  const loadAssessments = async (id) => {
    setAssignmentId(id);
    setAssessmentId('');
    setAssessment(null);
    setStudents([]);
    setScores({});
    setStatuses({});
    setAssessments([]);
    setMessage('');

    if (!id) return;

    try {
      const res = await axios.get(`${API_BASE}/assessments`, {
        params: { assignment_id: id },
      });

      setAssessments(res.data.assessments || []);
    } catch {
      setMessage('Could not load assessments.');
    }
  };

  // Load students and previously saved marks.
  const loadStudents = async (id) => {
    setAssessmentId(id);
    setStudents([]);
    setScores({});
    setStatuses({});
    setAssessment(null);
    setMessage('');

    if (!id) return;

    setLoadingMarks(true);

    try {
      const res = await axios.get(
        `${API_BASE}/assessments/${id}/marks`
      );

      const loadedStudents = res.data.students || [];

      setAssessment(res.data.assessment);
      setStudents(loadedStudents);

      const initialScores = {};
      const initialStatuses = {};

      loadedStudents.forEach((student) => {
        initialScores[student.student_id] =
          student.score === null || student.score === undefined
            ? ''
            : String(student.score);

        initialStatuses[student.student_id] =
          student.status || 'draft';
      });

      setScores(initialScores);
      setStatuses(initialStatuses);

      setMessage(
        loadedStudents.some((student) => student.mark_id)
          ? 'Previously saved marks loaded successfully.'
          : 'Students loaded. No marks have been saved for this assessment yet.'
      );
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Could not load students and saved marks.'
      );
    } finally {
      setLoadingMarks(false);
    }
  };

  // Create a new assessment.
  const createAssessment = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE}/assessments`, {
        ...newAssessment,
        assignment_id: Number(assignmentId),
        max_score: Number(newAssessment.max_score),
        weight: Number(newAssessment.weight),
        due_date: newAssessment.due_date || null,
      });

      setMessage(res.data.message || 'Assessment created.');
      setShowCreate(false);

      setNewAssessment({
        title: '',
        type: 'quiz',
        max_score: '100',
        weight: '10',
        due_date: '',
      });

      await loadAssessments(assignmentId);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Could not create assessment. Check the entered details.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Save individual student marks and statuses.
  const saveMarks = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!assessment || students.length === 0) return;

    // Locked marks cannot be modified.
    const editableStudents = students.filter(
      (student) => student.status !== 'locked'
    );

    if (editableStudents.length === 0) {
      setMessage('All marks are locked. There are no editable marks.');
      return;
    }

    const records = editableStudents.map((student) => {
      const record = {
        student_id: student.student_id,
        score: Number(scores[student.student_id]),
      };

      const studentStatus = statuses[student.student_id] || 'draft';

      // The backend accepts draft/submitted.
      // Returned marks keep their existing status when status is omitted.
      if (studentStatus === 'draft' || studentStatus === 'submitted') {
        record.status = studentStatus;
      }

      return record;
    });

    if (records.some((record) =>
      scores[record.student_id] === '' ||
      scores[record.student_id] === undefined ||
      !Number.isFinite(record.score) ||
      record.score < 0 ||
      record.score > Number(assessment.max_score)
    )) {
      setMessage(
        `Enter valid scores between 0 and ${assessment.max_score} for every editable student.`
      );
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE}/marks`, {
        assessment_id: Number(assessmentId),
        records,
      });

      setMessage(res.data.message || 'Marks saved successfully.');

      // Reload saved marks from the database.
      await loadStudents(assessmentId);
    } catch (error) {
      const errors = error.response?.data?.errors;
      const firstError = errors
        ? Object.values(errors).flat()[0]
        : null;

      setMessage(
        firstError ||
        error.response?.data?.message ||
        'Could not save marks. Please check the scores.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <header style={{
          background: '#051F20',
          color: '#fff',
          padding: '22px',
          borderRadius: '12px',
          marginBottom: '22px',
        }}>
          <h1 style={{ margin: 0 }}>
            Assessment & Marks Management
          </h1>

          <p style={{ marginBottom: 0, color: '#DAF1DE' }}>
            SmartSchool Ethiopia — Teacher Workspace
          </p>
        </header>

        {message && (
          <div style={{
            background: '#DAF1DE',
            color: '#235347',
            padding: '13px',
            borderRadius: '8px',
            marginBottom: '18px',
          }}>
            {message}
          </div>
        )}

        {/* 1. Select Teaching Assignment */}
        <section style={styles.card}>
          <h2>1. Select Teaching Assignment</h2>

          <label style={styles.label}>
            Subject / Class / Term
          </label>

          <select
            style={styles.input}
            value={assignmentId}
            onChange={(e) => loadAssessments(e.target.value)}
          >
            <option value="">Choose an assignment</option>

            {assignments.map((item) => (
              <option
                key={item.assignment_id}
                value={item.assignment_id}
              >
                {item.subject_name} ({item.subject_code}) — Grade {item.grade_level}
                {' '} {item.section_name} — {item.term_name}
              </option>
            ))}
          </select>

          {assignmentId && (
            <p style={{ color: '#666', fontSize: '13px' }}>
              Academic year: {
                assignments.find(
                  (item) => String(item.assignment_id) === assignmentId
                )?.academic_year_name
              }
            </p>
          )}
        </section>

        {/* 2. Select or Create Assessment */}
        {assignmentId && (
          <section style={styles.card}>
            <h2>2. Select or Create Assessment</h2>

            <label style={styles.label}>
              Existing Assessments
            </label>

            <select
              style={styles.input}
              value={assessmentId}
              onChange={(e) => loadStudents(e.target.value)}
            >
              <option value="">Choose an assessment</option>

              {assessments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} — {item.type} — Max: {item.max_score}
                </option>
              ))}
            </select>

            <button
              type="button"
              style={{ ...styles.button, marginTop: '15px' }}
              onClick={() => setShowCreate(!showCreate)}
            >
              {showCreate ? 'Cancel' : '+ Create Assessment'}
            </button>

            {showCreate && (
              <form
                onSubmit={createAssessment}
                style={{ marginTop: '20px' }}
              >
                <h3>New Assessment</h3>

                <label style={styles.label}>
                  Assessment Title
                </label>

                <input
                  required
                  style={styles.input}
                  value={newAssessment.title}
                  onChange={(e) => setNewAssessment({
                    ...newAssessment,
                    title: e.target.value,
                  })}
                  placeholder="e.g. Mathematics Quiz 1"
                />

                <label style={styles.label}>
                  Assessment Type
                </label>

                <select
                  style={styles.input}
                  value={newAssessment.type}
                  onChange={(e) => setNewAssessment({
                    ...newAssessment,
                    type: e.target.value,
                  })}
                >
                  {[
                    'homework',
                    'quiz',
                    'assignment',
                    'midterm',
                    'final',
                  ].map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>

                <label style={styles.label}>
                  Maximum Score
                </label>

                <input
                  required
                  type="number"
                  min="0.01"
                  max="999.99"
                  step="0.01"
                  style={styles.input}
                  value={newAssessment.max_score}
                  onChange={(e) => setNewAssessment({
                    ...newAssessment,
                    max_score: e.target.value,
                  })}
                />

                <label style={styles.label}>
                  Weight
                </label>

                <input
                  required
                  type="number"
                  min="0"
                  max="999.99"
                  step="0.01"
                  style={styles.input}
                  value={newAssessment.weight}
                  onChange={(e) => setNewAssessment({
                    ...newAssessment,
                    weight: e.target.value,
                  })}
                />

                <label style={styles.label}>
                  Due Date (Optional)
                </label>

                <input
                  type="date"
                  style={styles.input}
                  value={newAssessment.due_date}
                  onChange={(e) => setNewAssessment({
                    ...newAssessment,
                    due_date: e.target.value,
                  })}
                />

                <button
                  type="submit"
                  disabled={loading}
                  style={{ ...styles.button, marginTop: '16px' }}
                >
                  {loading ? 'Creating...' : 'Create Assessment'}
                </button>
              </form>
            )}
          </section>
        )}

        {/* 3. Enter Student Marks */}
        {assessment && (
          <section style={styles.card}>
            <h2>3. Enter Student Marks</h2>

            <p>
              <strong>{assessment.title}</strong>
              {' '} | Maximum Score: {assessment.max_score}
              {' '} | Weight: {assessment.weight}
            </p>

            {loadingMarks ? (
              <p>Loading students and saved marks...</p>
            ) : students.length === 0 ? (
              <p>No students found in this section.</p>
            ) : (
              <form onSubmit={saveMarks}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    textAlign: 'left',
                  }}>
                    <thead>
                      <tr style={{
                        background: '#DAF1DE',
                        color: '#051F20',
                      }}>
                        <th style={{ padding: '12px' }}>
                          Admission No.
                        </th>

                        <th style={{ padding: '12px' }}>
                          Student Name
                        </th>

                        <th style={{ padding: '12px' }}>
                          Score
                        </th>

                        <th style={{ padding: '12px' }}>
                          Mark Status
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {students.map((student) => {
                        const isLocked = student.status === 'locked';
                        const studentStatus =
                          statuses[student.student_id] || 'draft';

                        return (
                          <tr key={student.student_id}>
                            <td style={{
                              padding: '12px',
                              borderBottom: '1px solid #eee',
                            }}>
                              {student.admission_no}
                            </td>

                            <td style={{
                              padding: '12px',
                              borderBottom: '1px solid #eee',
                            }}>
                              {student.full_name}
                            </td>

                            <td style={{
                              padding: '12px',
                              borderBottom: '1px solid #eee',
                            }}>
                              <input
                                required
                                type="number"
                                min="0"
                                max={assessment.max_score}
                                step="0.01"
                                readOnly={isLocked}
                                value={scores[student.student_id] ?? ''}
                                onChange={(e) => setScores({
                                  ...scores,
                                  [student.student_id]: e.target.value,
                                })}
                                style={{
                                  ...styles.input,
                                  maxWidth: '130px',
                                  marginTop: 0,
                                  background: isLocked ? '#eee' : '#fff',
                                }}
                              />
                            </td>

                            <td style={{
                              padding: '12px',
                              borderBottom: '1px solid #eee',
                            }}>
                              {isLocked ? (
                                <span style={{
                                  color: '#777',
                                  fontWeight: 600,
                                }}>
                                  Locked
                                </span>
                              ) : (
                                <select
                                  value={studentStatus}
                                  onChange={(e) => setStatuses({
                                    ...statuses,
                                    [student.student_id]: e.target.value,
                                  })}
                                  style={{
                                    ...styles.input,
                                    minWidth: '120px',
                                    marginTop: 0,
                                  }}
                                >
                                  <option value="draft">Draft</option>
                                  <option value="submitted">Submitted</option>

                                  {studentStatus === 'returned' && (
                                    <option value="returned">Returned</option>
                                  )}
                                </select>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <p style={{
                  fontSize: '13px',
                  color: '#666',
                  marginTop: '15px',
                }}>
                  Each student&apos;s status is saved independently.
                  Locked marks cannot be changed.
                </p>

                <button
                  type="submit"
                  disabled={
                    loading ||
                    loadingMarks ||
                    students.every((student) => student.status === 'locked')
                  }
                  style={{ ...styles.button, marginTop: '10px' }}
                >
                  {loading ? 'Saving...' : 'Save Student Marks'}
                </button>
              </form>
            )}
          </section>
        )}

      </div>
    </div>
  );
}
