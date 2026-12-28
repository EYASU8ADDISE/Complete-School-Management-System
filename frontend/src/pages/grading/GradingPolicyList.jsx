/* eslint-disable react/prop-types */
import { formatDateTime, formatMark, policyTitle } from './gradingHelpers';

export default function GradingPolicyList({
  policies,
  focusedPolicyId,
  onView,
  onEdit,
  onDelete,
  onCreate,
}) {
  return (
    <section className="gp-card" aria-labelledby="gp-policy-list-title">
      <div className="gp-card-header">
        <div>
          <h2 id="gp-policy-list-title">Grading Policies</h2>
          <p>
            One grading policy is allowed per school and academic year. Create, inspect, edit, or
            remove policies here.
          </p>
        </div>
        <button type="button" className="gp-btn gp-btn-primary gp-btn-small" onClick={onCreate}>
          + New Policy
        </button>
      </div>

      {policies.length === 0 ? (
        <div className="gp-empty">
          <div className="gp-empty-mark" aria-hidden="true">
            G
          </div>
          <h3>No grading policies yet</h3>
          <p>
            Create the first grading policy to define the passing mark, ranking rule, and grade
            scale for a school and academic year.
          </p>
          <button type="button" className="gp-btn gp-btn-primary" onClick={onCreate}>
            Create Grading Policy
          </button>
        </div>
      ) : (
        <div className="gp-table-wrap">
          <table className="gp-table">
            <caption className="gp-sr-only">Existing grading policies</caption>
            <thead>
              <tr>
                <th scope="col">School / Academic Year</th>
                <th scope="col" className="num">
                  Min Passing
                </th>
                <th scope="col">Ranking</th>
                <th scope="col">Grade Scales</th>
                <th scope="col">Last Updated</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {policies.map((policy) => {
                const isFocused = policy.id === focusedPolicyId;

                return (
                  <tr key={policy.id} className={isFocused ? 'gp-row-selected' : undefined}>
                    <td>
                      <div className="gp-cell-stack">
                        <strong>
                          {policy.school_name ?? `School #${policy.school_id}`}
                          {isFocused && <span className="gp-focus-pill">In focus</span>}
                        </strong>
                        <span>{policy.academic_year_name ?? `Year #${policy.academic_year_id}`}</span>
                      </div>
                    </td>
                    <td className="num">
                      <strong>{formatMark(policy.min_passing_mark)}%</strong>
                    </td>
                    <td>
                      <span
                        className={`gp-badge ${
                          policy.enable_ranking ? 'gp-badge-success' : 'gp-badge-muted'
                        }`}
                      >
                        {policy.enable_ranking ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      <div className="gp-cell-stack">
                        <strong>{policy.grade_scales.length} ranges</strong>
                        <div className="gp-chip-row">
                          {policy.grade_scales.map((scale) => (
                            <span key={scale.grade} className="gp-grade-chip">
                              {scale.grade}
                            </span>
                          ))}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="gp-date-text">{formatDateTime(policy.updated_at)}</span>
                    </td>
                    <td>
                      <div className="gp-table-actions">
                        <button
                          type="button"
                          className="gp-action-btn"
                          onClick={() => onView(policy)}
                          aria-label={`View policy for ${policyTitle(policy)}`}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="gp-action-btn"
                          onClick={() => onEdit(policy)}
                          aria-label={`Edit policy for ${policyTitle(policy)}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="gp-action-btn gp-action-btn-danger"
                          onClick={() => onDelete(policy)}
                          aria-label={`Delete policy for ${policyTitle(policy)}`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
