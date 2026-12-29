import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const API_BASE = 'http://127.0.0.1:8000/api/v1/group3';

function messageFrom(error) {
  return error?.response?.data?.message ?? 'The request failed. Check that the API is running and try again.';
}

export default function ReportCardPage() {
  const [terms, setTerms] = useState([]);
  const [termId, setTermId] = useState('');
  const [cards, setCards] = useState([]);
  const [selectedCard, setSelectedCard] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const selectedTerm = useMemo(() => terms.find((term) => String(term.id) === String(termId)), [terms, termId]);

  const loadCards = useCallback(async (nextTermId = termId) => {
    const response = await axios.get(`${API_BASE}/report-cards`, {
      params: nextTermId ? { term_id: nextTermId } : {},
    });
    setCards(response.data.report_cards ?? []);
  }, [termId]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [optionsResponse, cardsResponse] = await Promise.all([
          axios.get(`${API_BASE}/grading-policies/options`),
          axios.get(`${API_BASE}/report-cards`),
        ]);
        const availableTerms = optionsResponse.data.data?.terms ?? [];
        setTerms(availableTerms);
        setCards(cardsResponse.data.report_cards ?? []);
        const activeTerm = availableTerms.find((term) => term.is_active) ?? availableTerms[0];
        if (activeTerm) setTermId(String(activeTerm.id));
      } catch (requestError) {
        setError(messageFrom(requestError));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (!termId) return;
    loadCards(termId).catch((requestError) => setError(messageFrom(requestError)));
  }, [loadCards, termId]);

  async function generateReportCards() {
    if (!termId) return;
    setWorking(true);
    setError('');
    setNotice('');
    try {
      const response = await axios.post(`${API_BASE}/report-cards/generate`, { term_id: Number(termId) });
      setNotice(`${response.data.count} report card(s) generated and published.`);
      await loadCards(termId);
      setSelectedCard(null);
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setWorking(false);
    }
  }

  async function openCard(card) {
    setError('');
    setTranscript(null);
    try {
      const [cardResponse, transcriptResponse] = await Promise.all([
        axios.get(`${API_BASE}/report-cards/${card.id}`),
        axios.get(`${API_BASE}/students/${card.student_id}/transcript`),
      ]);
      setSelectedCard(cardResponse.data.report_card);
      setTranscript(transcriptResponse.data.transcript ?? []);
    } catch (requestError) {
      setError(messageFrom(requestError));
    }
  }

  const panel = { background: 'var(--neutral-pure-white)', border: '1px solid var(--neutral-soft-gray)', borderRadius: 12, padding: 22, marginBottom: 18 };
  const field = { padding: '10px 12px', border: '1px solid var(--neutral-soft-gray)', borderRadius: 8, background: 'white', color: 'var(--text-primary)' };
  const button = { padding: '10px 16px', border: 0, borderRadius: 8, background: 'var(--brand-forest-green)', color: 'var(--text-on-dark)', fontWeight: 700, cursor: 'pointer' };
  const table = { width: '100%', borderCollapse: 'collapse', textAlign: 'left' };
  const cell = { padding: '11px 10px', borderBottom: '1px solid var(--neutral-soft-gray)' };

  return (
    <section>
      <header style={{ marginBottom: 20 }}>
        <div style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 800, letterSpacing: 1.3 }}>TEACHING, CURRICULUM & ASSESSMENT</div>
        <h1 style={{ color: 'var(--brand-deep-green)', margin: '8px 0 4px' }}>Report Cards & Transcripts</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Review published results or generate report cards from approved and locked marks.</p>
      </header>

      {error && <div role="alert" style={{ ...panel, color: 'var(--alert-error-text, #9b1c1c)', background: 'var(--alert-error-bg, #fff1f0)' }}>{error}</div>}
      {notice && <div role="status" style={{ ...panel, color: 'var(--alert-success-text)', background: 'var(--alert-success-bg)' }}>{notice}</div>}

      <div style={panel}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
          <label style={{ display: 'grid', gap: 6, color: 'var(--text-primary)', fontWeight: 600 }}>
            Academic term
            <select value={termId} onChange={(event) => setTermId(event.target.value)} style={field}>
              <option value="">Choose a term</option>
              {terms.map((term) => <option key={term.id} value={term.id}>{term.name}</option>)}
            </select>
          </label>
          <button type="button" onClick={generateReportCards} disabled={!termId || working} style={{ ...button, opacity: !termId || working ? 0.65 : 1 }}>
            {working ? 'Generating…' : 'Generate / refresh report cards'}
          </button>
          {selectedTerm && <span style={{ color: 'var(--text-secondary)', paddingBottom: 10 }}>{selectedTerm.name}</span>}
        </div>
        <p style={{ color: 'var(--text-secondary)', margin: '14px 0 0', fontSize: 13 }}>Generation is allowed only after every assessment mark for the term has been approved and locked.</p>
      </div>

      <div style={panel}>
        <h2 style={{ color: 'var(--brand-deep-green)', marginTop: 0 }}>Published report cards</h2>
        {loading ? <p>Loading report cards…</p> : cards.length === 0 ? <p style={{ color: 'var(--text-secondary)' }}>No published report cards for this term yet.</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table style={table}>
              <thead><tr style={{ background: 'var(--brand-pale-mint)', color: 'var(--brand-deep-green)' }}>
                {['Admission no.', 'Student', 'Term', 'Average', 'Rank', 'Actions'].map((heading) => <th key={heading} style={cell}>{heading}</th>)}
              </tr></thead>
              <tbody>{cards.map((card) => <tr key={card.id}>
                <td style={cell}>{card.admission_no}</td><td style={cell}>{card.full_name}</td><td style={cell}>{card.term_name}</td>
                <td style={cell}>{Number(card.average).toFixed(2)}%</td><td style={cell}>{card.rank ?? '—'}</td>
                <td style={cell}><button type="button" onClick={() => openCard(card)} style={{ ...button, padding: '7px 12px' }}>View card & transcript</button></td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
      </div>

      {selectedCard && <div style={panel}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'start' }}>
          <div><h2 style={{ color: 'var(--brand-deep-green)', margin: '0 0 4px' }}>{selectedCard.full_name}</h2><div style={{ color: 'var(--text-secondary)' }}>{selectedCard.admission_no} · {selectedCard.term_name}</div></div>
          <button type="button" onClick={() => setSelectedCard(null)} style={{ ...field, cursor: 'pointer' }}>Close</button>
        </div>
        <p><strong>Total:</strong> {Number(selectedCard.total_score).toFixed(2)} &nbsp; <strong>Average:</strong> {Number(selectedCard.average).toFixed(2)}% &nbsp; <strong>Rank:</strong> {selectedCard.rank ?? '—'} &nbsp; <strong>Promotion:</strong> {selectedCard.promotion_decision ?? 'Pending promotion decision'}</p>
        <h3>Subject results</h3>
        <div style={{ overflowX: 'auto' }}><table style={table}><thead><tr style={{ background: 'var(--brand-pale-mint)' }}>{['Subject', 'Code', 'Score', 'Grade', 'Points', 'Status'].map((heading) => <th key={heading} style={cell}>{heading}</th>)}</tr></thead>
          <tbody>{(selectedCard.subjects ?? []).map((subject) => <tr key={subject.code}><td style={cell}>{subject.name}</td><td style={cell}>{subject.code}</td><td style={cell}>{Number(subject.total_score).toFixed(2)} / {Number(subject.maximum_score).toFixed(0)}</td><td style={cell}>{subject.letter_grade ?? '—'}</td><td style={cell}>{subject.grade_points ?? '—'}</td><td style={cell}>{subject.grade_status}</td></tr>)}</tbody>
        </table></div>
        <h3 style={{ marginTop: 24 }}>Transcript history</h3>
        {(transcript ?? []).length === 0 ? <p style={{ color: 'var(--text-secondary)' }}>No earlier published terms.</p> : <div style={{ overflowX: 'auto' }}><table style={table}><thead><tr style={{ background: 'var(--brand-pale-mint)' }}>{['Academic year', 'Term', 'Average', 'Rank', 'Promotion decision'].map((heading) => <th key={heading} style={cell}>{heading}</th>)}</tr></thead><tbody>{transcript.map((term) => <tr key={term.id}><td style={cell}>{term.academic_year}</td><td style={cell}>{term.term_name}</td><td style={cell}>{Number(term.average).toFixed(2)}%</td><td style={cell}>{term.rank ?? '—'}</td><td style={cell}>{term.promotion_decision ?? 'Pending'}</td></tr>)}</tbody></table></div>}
      </div>}
    </section>
  );
}
