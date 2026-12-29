import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://' + '127.0.0.1:8000' + '/api/v1/group3';

// Module 10: Class Ranking (Henok)
// Shows students of one section ranked 1st, 2nd, 3rd ... by average.
export default function ClassRankingPage() {
  const [sections, setSections] = useState([]);
  const [terms, setTerms] = useState([]);
  const [sectionId, setSectionId] = useState('');
  const [termId, setTermId] = useState('');
  const [rankings, setRankings] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`${API_BASE}/class-ranking/options`)
      .then((res) => {
        setSections(res.data.sections);
        setTerms(res.data.terms);
        if (res.data.sections.length > 0) setSectionId(res.data.sections[0].id);
        const active = res.data.terms.find((t) => t.is_active);
        if (active) setTermId(active.id);
        else if (res.data.terms.length > 0) setTermId(res.data.terms[0].id);
      })
      .catch(() => setError('Could not load sections and terms. Is the backend running?'));
  }, []);

  const fetchRankings = () => {
    if (!sectionId || !termId) return;
    setError('');
    axios.get(`${API_BASE}/class-ranking`, { params: { section_id: sectionId, term_id: termId } })
      .then((res) => setRankings(res.data.rankings))
      .catch(() => setError('Could not load the ranking.'));
  };

  useEffect(() => { fetchRankings(); }, [sectionId, termId]);

  const calculate = () => {
    setMessage(''); setError('');
    axios.post(`${API_BASE}/class-ranking/calculate`, {
      section_id: Number(sectionId),
      term_id: Number(termId),
    })
      .then((res) => { setMessage(res.data.message); setRankings(res.data.rankings); })
      .catch((err) => setError(err.response?.data?.message || 'Ranking calculation failed.'));
  };

  const medal = (rank) => (rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '');

  return (
    <div>
      <div style={{ backgroundColor: '#DAF1DE', padding: '20px 24px', borderRadius: '10px', marginBottom: '20px' }}>
        <h1 style={{ margin: '0 0 6px 0', color: '#051F20', fontSize: '22px' }}>10. Class Ranking</h1>
        <p style={{ margin: 0, color: '#235347', fontSize: '14px' }}>
          Students ranked 1st, 2nd, 3rd by their average in the selected section and term
        </p>
      </div>

      {message && (
        <div style={{ padding: '12px 16px', backgroundColor: '#DAF1DE', color: '#051F20', marginBottom: '16px', borderRadius: '6px', fontWeight: '500' }}>
          ✓ {message}
        </div>
      )}
      {error && (
        <div style={{ padding: '12px 16px', backgroundColor: '#fde8e8', color: '#7b1e2b', marginBottom: '16px', borderRadius: '6px', fontWeight: '500' }}>
          {error}
        </div>
      )}

      <div style={{ backgroundColor: '#F5F5F5', padding: '24px', borderRadius: '10px', marginBottom: '24px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'end' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Section</label>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} style={{ padding: '8px', borderRadius: '6px' }}>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.grade_level} - {s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600' }}>Term</label>
          <select value={termId} onChange={(e) => setTermId(e.target.value)} style={{ padding: '8px', borderRadius: '6px' }}>
            {terms.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <button onClick={calculate} style={{ backgroundColor: '#235347', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' }}>
          Calculate &amp; Save Ranking
        </button>
      </div>

      <div style={{ backgroundColor: '#ffffff', padding: '24px', borderRadius: '10px' }}>
        {rankings.length === 0 ? (
          <p style={{ color: '#235347' }}>
            No report cards for this section and term yet. Report cards are created in Module 9 first, then ranking can be calculated here.
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#051F20', color: '#fff', textAlign: 'left' }}>
                <th style={{ padding: '10px' }}>Rank</th>
                <th style={{ padding: '10px' }}>Student</th>
                <th style={{ padding: '10px' }}>Admission No</th>
                <th style={{ padding: '10px' }}>Total Score</th>
                <th style={{ padding: '10px' }}>Average</th>
              </tr>
            </thead>
            <tbody>
              {rankings.map((r) => (
                <tr key={r.report_card_id} style={{ backgroundColor: r.rank <= 3 ? '#DAF1DE' : '#fff', borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '10px', fontWeight: '700' }}>{medal(r.rank)} {r.rank}</td>
                  <td style={{ padding: '10px' }}>{r.full_name}</td>
                  <td style={{ padding: '10px' }}>{r.admission_no}</td>
                  <td style={{ padding: '10px' }}>{r.total_score}</td>
                  <td style={{ padding: '10px', fontWeight: '600' }}>{r.average}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
