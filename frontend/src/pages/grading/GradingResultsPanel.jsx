/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  GRADING_API,
  formatAverage,
  formatDateTime,
  formatMark,
  getErrorMessage,
  policyTitle,
} from './gradingHelpers';

export default function GradingResultsPanel({
  policies,
  options,
  selectedPolicyId,
  onSelectPolicy,
  dataVersion,
}) {
  const [filters, setFilters] = useState({ term_id: '', section_id: '', subject_id: '' });
  const [calcResult, setCalcResult] = useState(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState('');

  const focusedPolicy =
    policies.find((policy) => policy.id === selectedPolicyId) ?? policies[0] ?? null;

  useEffect(() => {
    setFilters({ term_id: '', section_id: '', subject_id: '' });
    setCalcResult(null);
    setCalcError('');
  }, [selectedPolicyId, dataVersion]);

  const policyTerms = useMemo(
    () =>
      focusedPolicy
        ? options.terms.filter(
            (term) => term.academic_year_id === focusedPolicy.academic_year_id,
          )
        : [],
    [focusedPolicy, options.terms],
  );

  const policySections = useMemo(
    () =>
      focusedPolicy
        ? options.sections.filter((section) => section.school_id === focusedPolicy.school_id)
        : [],
    [focusedPolicy, options.sections],
  );

  const policySubjects = useMemo(
    () =>
      focusedPolicy
        ? options.subjects.filter((subject) => subject.school_id === focusedPolicy.school_id)
        : [],
    [focusedPolicy, options.subjects],
  );

  const handleFilterChange = (key, value) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setCalcResult(null);
    setCalcError('');
  };

  const handleCalculate = async (event) => {
    event.preventDefault();

    if (!focusedPolicy || calcLoading) {
      return;
    }

    const payload = {};

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '') {
        payload[key] = Number(value);
      }
    });

    setCalcLoading(true);
    setCalcError('');
    setCalcResult(null);

    try {
      const response = await axios.post(
        `${GRADING_API}/${focusedPolicy.id}/calculate`,
        payload,
      );
      setCalcResult(response.data?.data ?? null);
    } catch (error) {
      const data = error.response?.data;
      const firstError = data?.errors ? Object.values(data.errors)[0] : null;

      setCalcError(
        (Array.isArray(firstError) ? firstError[0] : null) ||
          getErrorMessage(
            error,
            'Unable to calculate grades. Check that the backend API is running and try again.',
          ),
      );
    } finally {
      setCalcLoading(false);
    }
  };

  const summary = calcResult?.summary ?? null;
  const rankingEnabled = Boolean(summary?.ranking_enabled);
  const students = calcResult?.students ?? [];

  return (
    <section className="gp-card" aria-labelledby="gp-results-title" aria-busy={calcLoading}>
      <div className="gp-card-header">
        <div>
          <h2 id="gp-results-title">Grade Calculation &amp; Results</h2>
          <p>
            Grades are calculated from marks already recorded through assessments and teacher
            assignments. Choose a policy and optional filters, then calculate.
          </p>
        </div>

        {policies.length > 0 && (
          <div className="gp-policy-picker">
            <label htmlFor="gp-result-policy">Grading Policy</label>
            <select
              id="gp-result-policy"
              value={focusedPolicy?.id ?? ''}
              onChange={(event) => onSelectPolicy(Number(event.target.value))}
              disabled={calcLoading}
            >
              {policies.map((policy) => (
                <option key={policy.id} value={policy.id}>
                  {policyTitle(policy)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {policies.length === 0 ? (
        <div className="gp-inline-empty">
          Create a grading policy first. After a policy exists, results can be calculated from
          recorded marks.
        </div>
      ) : (
        <>
          <form className="gp-filter-grid" onSubmit={handleCalculate}>
            <div className="gp-field">
              <label htmlFor="gp-filter-term">Term</label>
              <select
                id="gp-filter-term"
                value={filters.term_id}
                onChange={(event) => handleFilterChange('term_id', event.target.value)}
                disabled={calcLoading}
              >
                <option value="">All terms</option>
                {policyTerms.map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="gp-field">
              <label htmlFor="gp-filter-section">Section</label>
              <select
                id="gp-filter-section"
                value={filters.section_id}
                onChange={(event) => handleFilterChange('section_id', event.target.value)}
                disabled={calcLoading}
              >
                <option value="">All sections</option>
                {policySections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.grade_level} - {section.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="gp-field">
              <label htmlFor="gp-filter-subject">Subject</label>
              <select
                id="gp-filter-subject"
                value={filters.subject_id}
                onChange={(event) => handleFilterChange('subject_id', event.target.value)}
                disabled={calcLoading}
              >
                <option value="">All subjects</option>
                {policySubjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name} ({subject.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="gp-filter-action">
              <button type="submit" className="gp-btn gp-btn-primary" disabled={calcLoading}>
                {calcLoading ? 'Calculating...' : 'Calculate Grades'}
              </button>
            </div>
          </form>

          {calcError && (
            <div className="gp-alert gp-alert-error" role="alert">
              <span>{calcError}</span>
            </div>
          )}

          {calcLoading && (
            <div className="gp-inline-empty gp-loading-inline" role="status">
              <span className="gp-spinner gp-spinner-small" aria-hidden="true" />
              <span>Calculating grades from recorded marks...</span>
            </div>
          )}

          {!calcLoading && !calcResult && !calcError && (
            <div className="gp-inline-empty">
              Select optional filters and click <strong>Calculate Grades</strong>. The calculation
              uses weighted assessment marks and the grade scale in the selected policy.
            </div>
          )}

          {!calcLoading && calcResult && (
            <>
              {calcResult.warnings?.length > 0 && (
                <div className="gp-alert gp-alert-warning" role="status">
                  <div>
                    <strong>Grade scale coverage notice:</strong>
                    <ul className="gp-warning-list">
                      {calcResult.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="gp-summary-grid">
                <div className="gp-mini-stat">
                  <span>Students</span>
                  <strong>{summary.students_count}</strong>
                </div>
                <div className="gp-mini-stat">
                  <span>Class Average</span>
                  <strong>{formatAverage(summary.class_average)}</strong>
                </div>
                <div className="gp-mini-stat">
                  <span>Highest Average</span>
                  <strong>{formatAverage(summary.highest_average)}</strong>
                </div>
                <div className="gp-mini-stat">
                  <span>Lowest Average</span>
                  <strong>{formatAverage(summary.lowest_average)}</strong>
                </div>
                <div className="gp-mini-stat">
                  <span>Pass Rate</span>
                  <strong>
                    {summary.pass_rate === null || summary.pass_rate === undefined
                      ? 'N/A'
                      : `${summary.pass_rate}%`}
                  </strong>
                  <small>
                    {summary.passed_students} passed, {summary.failed_students} failed
                  </small>
                </div>
              </div>

              <div className="gp-result-meta">
                <span>
                  Subjects: <strong>{summary.subjects_count}</strong> | Assessments:{' '}
                  <strong>{summary.assessments_count}</strong> | Marks:{' '}
                  <strong>{summary.marks_count}</strong>
                </span>
                <div className="gp-result-meta-right">
                  <span>Generated {formatDateTime(calcResult.generated_at)}</span>
                  <span
                    className={`gp-badge ${
                      rankingEnabled ? 'gp-badge-success' : 'gp-badge-muted'
                    }`}
                  >
                    Ranking {rankingEnabled ? 'enabled' : 'disabled'}
                  </span>
                </div>
              </div>

              {students.length === 0 ? (
                <div className="gp-empty gp-empty-compact">
                  <h3>No marks found for this selection</h3>
                  <p>
                    There are no recorded marks matching this policy and filter combination. Marks
                    are read from existing assessments; no sample students or exams are created.
                  </p>
                </div>
              ) : (
                <div className="gp-table-wrap">
                  <table className="gp-table gp-results-table">
                    <caption className="gp-sr-only">
                      Calculated student grades for the selected grading policy
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Student</th>
                        <th scope="col">Subject</th>
                        <th scope="col" className="num">
                          Total Mark
                        </th>
                        <th scope="col">Letter Grade</th>
                        <th scope="col">Status</th>
                        <th scope="col" className="num">
                          Average
                        </th>
                        {rankingEnabled && (
                          <th scope="col" className="num">
                            Rank
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) =>
                        student.subjects.map((subject, subjectIndex) => (
                          <tr
                            key={`${student.student_id}-${subject.subject_id}`}
                            className={subjectIndex === 0 ? 'gp-student-start' : undefined}
                          >
                            {subjectIndex === 0 && (
                              <td
                                rowSpan={student.subjects.length}
                                className="gp-student-cell"
                              >
                                <strong>{student.student_name}</strong>
                                <span>{student.admission_no}</span>
                                <span>
                                  {student.grade_level} - {student.section_name}
                                </span>
                              </td>
                            )}

                            <td>
                              <div className="gp-cell-stack">
                                <strong>{subject.subject_name}</strong>
                                <span>
                                  {subject.subject_code} | {subject.assessments_graded}{' '}
                                  assessment
                                  {subject.assessments_graded === 1 ? '' : 's'} graded
                                </span>
                              </div>
                            </td>

                            <td className="num">
                              <strong>{formatMark(subject.total_mark)}</strong>
                              <span className="gp-cell-sub"> / 100</span>
                            </td>

                            <td>
                              <span
                                className={`gp-grade-badge${
                                  subject.letter_grade ? '' : ' gp-grade-empty'
                                }`}
                              >
                                {subject.letter_grade ?? 'N/A'}
                              </span>
                            </td>

                            <td>
                              <span
                                className={`gp-status ${
                                  subject.pass_status === 'Pass'
                                    ? 'gp-status-pass'
                                    : 'gp-status-fail'
                                }`}
                              >
                                {subject.pass_status}
                              </span>
                            </td>

                            {subjectIndex === 0 && (
                              <>
                                <td rowSpan={student.subjects.length} className="num gp-average-cell">
                                  <strong>{formatAverage(student.average)}</strong>
                                  <span>{student.letter_grade ?? 'N/A'} overall</span>
                                </td>
                                {rankingEnabled && (
                                  <td rowSpan={student.subjects.length} className="num gp-rank-cell">
                                    <strong>
                                      {student.rank === null || student.rank === undefined
                                        ? 'N/A'
                                        : `#${student.rank}`}
                                    </strong>
                                    <span>{student.pass_status} overall</span>
                                  </td>
                                )}
                              </>
                            )}
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="gp-hint gp-result-footnote">
                Subject total = weighted percentage of recorded assessments, normalized to 100.
                Average = mean of subject totals. Subject pass/fail uses the minimum passing mark;
                overall pass/fail uses the average. Tied averages share the same rank.
              </p>
            </>
          )}
        </>
      )}
    </section>
  );
}
