import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://' + '127.0.0.1:8000' + '/api/v1/group3';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function ClassTimetablePage() {
  const [timetables, setTimetables] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [assignmentId, setAssignmentId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('Monday');
  const [periodNo, setPeriodNo] = useState(1);
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('09:15');
  const [room, setRoom] = useState('Room 101');
  const [selectedDayFilter, setSelectedDayFilter] = useState('All');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchTimetables = () => {
    axios.get(`${API_BASE}/timetables`)
      .then((res) => {
        setTimetables(res.data.timetables);
        setAssignments(res.data.assignments);
        if (res.data.assignments.length > 0 && !assignmentId) {
          setAssignmentId(res.data.assignments[0].id);
        }
      })
      .catch((err) => console.error('Error fetching timetables:', err));
  };

  useEffect(() => {
    fetchTimetables();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setMessage('');
    setErrorMsg('');

    axios.post(`${API_BASE}/timetables`, {
      assignment_id: Number(assignmentId),
      day_of_week: dayOfWeek,
      period_no: Number(periodNo),
      start_time: startTime,
      end_time: endTime,
      room,
    })
      .then((res) => {
        setMessage(res.data.message);
        fetchTimetables();
      })
      .catch((err) => {
        setErrorMsg(err.response?.data?.message || 'Error saving timetable slot!');
      });
  };

  const handleDelete = (id) => {
    setMessage('');
    setErrorMsg('');
    axios.delete(`${API_BASE}/timetables/${id}`)
      .then((res) => {
        setMessage(res.data.message);
        fetchTimetables();
      });
  };

  const filteredTimetables = selectedDayFilter === 'All'
    ? timetables
    : timetables.filter((item) => item.day_of_week === selectedDayFilter);

  return (
    <div>
      <div style={{ backgroundColor: 'var(--brand-pale-mint)', padding: '20px 24px', borderRadius: '10px', marginBottom: '20px', border: '1px solid var(--brand-sage-green)' }}>
        <h1 style={{ margin: '0 0 6px 0', color: 'var(--brand-deep-green)', fontSize: '22px' }}>3. Class Timetable</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>Schedule weekly class periods, classrooms, and teacher assignments</p>
      </div>

      {message && (
        <div style={{ padding: '12px 16px', backgroundColor: 'var(--alert-success-bg)', color: 'var(--alert-success-text)', marginBottom: '16px', borderRadius: '6px', fontWeight: '500' }}>
          ✓ {message}
        </div>
      )}

      {errorMsg && (
        <div style={{ padding: '12px 16px', backgroundColor: 'var(--alert-error-bg)', color: 'var(--alert-error-text)', marginBottom: '16px', borderRadius: '6px', fontWeight: '500' }}>
          ⚠ {errorMsg}
        </div>
      )}

      <div style={{ backgroundColor: 'var(--neutral-pure-white)', padding: '24px', borderRadius: '10px', border: '1px solid var(--neutral-soft-gray)', marginBottom: '24px' }}>
        <h3 style={{ marginTop: 0, color: 'var(--brand-deep-green)' }}>Assign Class Period</h3>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div style={{ gridColumn: 'span 2' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Subject, Class & Teacher</label>
            <select value={assignmentId} onChange={(e) => setAssignmentId(e.target.value)} required style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)' }}>
              {assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.grade_level} {a.section_name} — {a.subject_name} ({a.subject_code}) • Teacher: {a.teacher_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Day of Week</label>
            <select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)' }}>
              {DAYS.map((day) => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Period Number</label>
            <select value={periodNo} onChange={(e) => setPeriodNo(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                <option key={p} value={p}>Period {p}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Start Time</label>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)', boxSizing: 'border-box' }} />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>End Time</label>
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)', boxSizing: 'border-box' }} />
          </div>

          <div style={{ gridColumn: 'span 2' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Classroom / Room No</label>
            <input type="text" placeholder="e.g. Room 101 or Lab 2" value={room} onChange={(e) => setRoom(e.target.value)} required style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)', boxSizing: 'border-box' }} />
          </div>

          <div style={{ gridColumn: 'span 2' }}>
            <button type="submit" style={{ padding: '10px 24px', backgroundColor: 'var(--brand-forest-green)', color: 'var(--text-on-dark)', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}>
              + Add to Timetable
            </button>
          </div>
        </form>
      </div>

      <div style={{ backgroundColor: 'var(--neutral-pure-white)', padding: '24px', borderRadius: '10px', border: '1px solid var(--neutral-soft-gray)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, color: 'var(--brand-deep-green)' }}>Weekly Schedule ({filteredTimetables.length})</h3>
          <div>
            <label style={{ marginRight: '8px', fontWeight: '600', color: 'var(--text-secondary)' }}>Filter Day:</label>
            <select value={selectedDayFilter} onChange={(e) => setSelectedDayFilter(e.target.value)} style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--neutral-soft-gray)' }}>
              <option value="All">All Days</option>
              {DAYS.map((day) => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: 'var(--brand-pale-mint)', color: 'var(--brand-deep-green)' }}>
              <th style={{ padding: '12px' }}>Day</th>
              <th style={{ padding: '12px' }}>Period</th>
              <th style={{ padding: '12px' }}>Time</th>
              <th style={{ padding: '12px' }}>Class</th>
              <th style={{ padding: '12px' }}>Subject</th>
              <th style={{ padding: '12px' }}>Teacher</th>
              <th style={{ padding: '12px' }}>Room</th>
              <th style={{ padding: '12px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredTimetables.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ padding: '16px', textAlign: 'center', color: 'var(--text-secondary)' }}>No class periods scheduled yet.</td>
              </tr>
            ) : (
              filteredTimetables.map((slot) => (
                <tr key={slot.id} style={{ borderBottom: '1px solid var(--neutral-soft-gray)' }}>
                  <td style={{ padding: '12px', fontWeight: '600' }}>{slot.day_of_week}</td>
                  <td style={{ padding: '12px' }}>Period {slot.period_no}</td>
                  <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}</td>
                  <td style={{ padding: '12px' }}>{slot.grade_level} {slot.section_name}</td>
                  <td style={{ padding: '12px', fontWeight: '600' }}>{slot.subject_name} ({slot.subject_code})</td>
                  <td style={{ padding: '12px' }}>{slot.teacher_name}</td>
                  <td style={{ padding: '12px' }}>{slot.room}</td>
                  <td style={{ padding: '12px' }}>
                    <button onClick={() => handleDelete(slot.id)} style={{ padding: '4px 10px', backgroundColor: 'var(--alert-error-bg)', color: 'var(--alert-error-text)', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: '600' }}>
                      Delete
                    </button>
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
