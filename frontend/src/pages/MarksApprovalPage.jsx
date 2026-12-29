import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = 'http://127.0.0.1:8000/api/v1/group3';

const DEMO_MARKS = [
  {
    id: 101,
    student_name: 'Abel Kebede',
    subject_name: 'Mathematics',
    assessment_title: 'Midterm Exam',
    score: 28,
    max_score: 30,
    status: 'pending',
    moderator_note: 'Awaiting principal review',
  },
  {
    id: 102,
    student_name: 'Selamawit Tadesse',
    subject_name: 'Physics',
    assessment_title: 'Final Exam',
    score: 46,
    max_score: 50,
    status: 'pending',
    moderator_note: 'Verified by department',
  },
  {
    id: 103,
    student_name: 'Yohannes Mekonnen',
    subject_name: 'English',
    assessment_title: 'Continuous Assessment',
    score: 18,
    max_score: 20,
    status: 'locked',
    moderator_note: 'Approved and locked by Principal',
  },
  {
    id: 104,
    student_name: 'Mekdes Alemu',
    subject_name: 'Chemistry',
    assessment_title: 'Lab & Quiz',
    score: 22,
    max_score: 25,
    status: 'pending',
    moderator_note: 'Ready for lock',
  },
  {
    id: 105,
    student_name: 'Biniyam Girma',
    subject_name: 'Biology',
    assessment_title: 'Final Exam',
    score: 44,
    max_score: 50,
    status: 'locked',
    moderator_note: 'Approved and locked by Principal',
  },
];

const MarksApprovalPage = () => {
  const [marks, setMarks] = useState(DEMO_MARKS);
  const [useDemoMode, setUseDemoMode] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchMarks = async () => {
    if (useDemoMode) {
      return;
    }

    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/marks-approval`, {
        params: { status: statusFilter },
      });
      setMarks(res.data.data || []);
    } catch (err) {
      setUseDemoMode(true);
      setMarks(DEMO_MARKS);
      showToast('Backend unreachable. Switched to Demo Data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarks();
  }, [statusFilter, useDemoMode]);

  const handleLock = async (id) => {
    if (useDemoMode) {
      setMarks((prev) =>
        prev.map((m) =>
          m.id === id
            ? { ...m, status: 'locked', moderator_note: 'Approved and locked by Principal' }
            : m
        )
      );
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      showToast(`Mark #${id} approved and locked.`);
      return;
    }

    try {
      const res = await axios.post(`${API_BASE}/marks-approval/${id}/lock`);
      showToast(res.data.message);
      fetchMarks();
    } catch (err) {
      showToast('Failed to lock mark.');
    }
  };

  const handleReject = async (id) => {
    if (useDemoMode) {
      setMarks((prev) =>
        prev.map((m) =>
          m.id === id && m.status !== 'locked'
            ? { ...m, status: 'pending', moderator_note: 'Returned to teacher for moderation' }
            : m
        )
      );
      showToast(`Mark #${id} returned for moderation.`);
      return;
    }

    try {
      const res = await axios.post(`${API_BASE}/marks-approval/${id}/reject`);
      showToast(res.data.message);
      fetchMarks();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to return mark.');
    }
  };

  const handleBulkLock = async () => {
    if (selectedIds.length === 0) return;

    if (useDemoMode) {
      setMarks((prev) =>
        prev.map((m) =>
          selectedIds.includes(m.id)
            ? { ...m, status: 'locked', moderator_note: 'Approved and locked by Principal' }
            : m
        )
      );
      showToast(`${selectedIds.length} marks approved and locked.`);
      setSelectedIds([]);
      return;
    }

    try {
      const res = await axios.post(`${API_BASE}/marks-approval/bulk-lock`, {
        ids: selectedIds,
      });
      showToast(res.data.message);
      setSelectedIds([]);
      fetchMarks();
    } catch (err) {
      showToast('Bulk lock failed.');
    }
  };

  const handleResetDemo = () => {
    setUseDemoMode(true);
    setMarks(DEMO_MARKS);
    setSelectedIds([]);
    setStatusFilter('all');
    setSearchTerm('');
    showToast('Demo data reset.');
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredMarks = marks.filter((m) => {
    const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !query ||
      (m.student_name && m.student_name.toLowerCase().includes(query)) ||
      (m.subject_name && m.subject_name.toLowerCase().includes(query)) ||
      (m.assessment_title && m.assessment_title.toLowerCase().includes(query));
    return matchesStatus && matchesSearch;
  });

  const totalCount = marks.length;
  const lockedCount = marks.filter((m) => m.status === 'locked').length;
  const pendingCount = marks.filter((m) => m.status !== 'locked').length;

  return (
    <div style={{ backgroundColor: '#F5F5F5', minHeight: '100vh', padding: '24px' }}>
      <div
        style={{
          backgroundColor: '#051F20',
          color: '#DAF1DE',
          padding: '22px 24px',
          borderRadius: '10px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '24px' }}>Marks Moderation & Approval</h1>
          <p style={{ margin: '6px 0 0', fontSize: '14px', opacity: 0.9 }}>
            Review, moderate, approve, and lock student assessment marks
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => setUseDemoMode((prev) => !prev)}
            style={{
              backgroundColor: '#235347',
              color: '#DAF1DE',
              border: '1px solid #DAF1DE',
              padding: '8px 14px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '600',
            }}
          >
            {useDemoMode ? 'Mode: Demo Data' : 'Mode: Live API'}
          </button>
          {useDemoMode && (
            <button
              onClick={handleResetDemo}
              style={{
                backgroundColor: '#DAF1DE',
                color: '#051F20',
                border: 'none',
                padding: '8px 14px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '600',
              }}
            >
              Reset Demo
            </button>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div style={{ backgroundColor: '#FFFFFF', padding: '16px', borderRadius: '8px', borderLeft: '5px solid #235347' }}>
          <div style={{ fontSize: '13px', color: '#4B5563' }}>Total Records</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#051F20', marginTop: '4px' }}>{totalCount}</div>
        </div>
        <div style={{ backgroundColor: '#FFFFFF', padding: '16px', borderRadius: '8px', borderLeft: '5px solid #051F20' }}>
          <div style={{ fontSize: '13px', color: '#4B5563' }}>Pending Moderation</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#051F20', marginTop: '4px' }}>{pendingCount}</div>
        </div>
        <div style={{ backgroundColor: '#FFFFFF', padding: '16px', borderRadius: '8px', borderLeft: '5px solid #235347' }}>
          <div style={{ fontSize: '13px', color: '#4B5563' }}>Approved & Locked</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#235347', marginTop: '4px' }}>{lockedCount}</div>
        </div>
      </div>

      {toast && (
        <div
          style={{
            backgroundColor: '#DAF1DE',
            color: '#051F20',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontWeight: '600',
            border: '1px solid #235347',
          }}
        >
          {toast}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Search student, subject, exam..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '6px',
              border: '1px solid #235347',
              backgroundColor: '#FFFFFF',
              minWidth: '220px',
            }}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '6px',
              border: '1px solid #235347',
              backgroundColor: '#FFFFFF',
              fontWeight: '600',
              color: '#051F20',
            }}
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="locked">Locked</option>
          </select>
        </div>

        <button
          onClick={handleBulkLock}
          disabled={selectedIds.length === 0}
          style={{
            backgroundColor: selectedIds.length === 0 ? '#9CA3AF' : '#235347',
            color: '#FFFFFF',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '6px',
            cursor: selectedIds.length === 0 ? 'not-allowed' : 'pointer',
            fontWeight: '600',
          }}
        >
          Approve & Lock Selected ({selectedIds.length})
        </button>
      </div>

      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', overflowX: 'auto', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ backgroundColor: '#235347', color: '#FFFFFF', textAlign: 'left' }}>
              <th style={{ padding: '12px' }}>Select</th>
              <th style={{ padding: '12px' }}>Student</th>
              <th style={{ padding: '12px' }}>Subject</th>
              <th style={{ padding: '12px' }}>Assessment</th>
              <th style={{ padding: '12px' }}>Score</th>
              <th style={{ padding: '12px' }}>Status</th>
              <th style={{ padding: '12px' }}>Note</th>
              <th style={{ padding: '12px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" style={{ padding: '24px', textAlign: 'center' }}>
                  Loading...
                </td>
              </tr>
            ) : filteredMarks.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ padding: '24px', textAlign: 'center' }}>
                  No matching marks found.
                </td>
              </tr>
            ) : (
              filteredMarks.map((mark) => {
                const isLocked = mark.status === 'locked';
                return (
                  <tr key={mark.id} style={{ borderBottom: '1px solid #E5E7EB' }}>
                    <td style={{ padding: '12px' }}>
                      <input
                        type="checkbox"
                        disabled={isLocked}
                        checked={selectedIds.includes(mark.id)}
                        onChange={() => toggleSelect(mark.id)}
                      />
                    </td>
                    <td style={{ padding: '12px', fontWeight: '600', color: '#051F20' }}>
                      {mark.student_name || `Student #${mark.student_id}`}
                    </td>
                    <td style={{ padding: '12px' }}>{mark.subject_name || '-'}</td>
                    <td style={{ padding: '12px' }}>
                      {mark.assessment_title || `Assessment #${mark.assessment_id}`}
                    </td>
                    <td style={{ padding: '12px', fontWeight: '700', color: '#051F20' }}>
                      {mark.score}
                      {mark.max_score ? ` / ${mark.max_score}` : ''}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: '700',
                          backgroundColor: isLocked ? '#051F20' : '#DAF1DE',
                          color: isLocked ? '#DAF1DE' : '#051F20',
                          textTransform: 'uppercase',
                        }}
                      >
                        {mark.status || 'pending'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontSize: '13px', color: '#4B5563' }}>
                      {mark.moderator_note || '-'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {!isLocked ? (
                          <>
                            <button
                              onClick={() => handleLock(mark.id)}
                              style={{
                                backgroundColor: '#235347',
                                color: '#FFFFFF',
                                border: 'none',
                                padding: '6px 12px',
                                borderRadius: '5px',
                                cursor: 'pointer',
                                fontWeight: '600',
                              }}
                            >
                              Lock
                            </button>
                            <button
                              onClick={() => handleReject(mark.id)}
                              style={{
                                backgroundColor: '#051F20',
                                color: '#DAF1DE',
                                border: 'none',
                                padding: '6px 12px',
                                borderRadius: '5px',
                                cursor: 'pointer',
                                fontWeight: '600',
                              }}
                            >
                              Return
                            </button>
                          </>
                        ) : (
                          <span style={{ color: '#235347', fontWeight: '700', fontSize: '13px' }}>
                            Locked
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default MarksApprovalPage;

