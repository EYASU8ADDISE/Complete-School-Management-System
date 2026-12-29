/* eslint-disable react/prop-types */
import {
  analyzeScalesForForm,
  formatDateTime,
  formatMark,
  policyTitle,
} from './gradingHelpers';

export default function GradingPolicyViewModal({ policy, onClose, onEdit, onDelete }) {
  const warnings = analyzeScalesForForm(policy.grade_scales).warnings;

  return (
    <div
      className="gp-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="gp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-view-policy-title"
      >
        <div className="gp-modal-header">
          <div>
            <h2 id="gp-view-policy-title">Grading Policy Details</h2>
            <p>{policyTitle(policy)}</p>
          </div>
          <button
            type="button"
            className="gp-icon-btn"
            onClick={onClose}
            aria-label="Close policy details"
          >
            x
          </button>
        </div>

        <div className="gp-modal-body">
          <div className="gp-detail-grid">
            <div className="gp-detail-item">
              <span>School</span>
              <strong>{policy.school_name ?? `School #${policy.school_id}`}</strong>
            </div>
            <div className="gp-detail-item">
              <span>Academic Year</span>
              <strong>{policy.academic_year_name ?? `Year #${policy.academic_year_id}`}</strong>
            </div>
            <div className="gp-detail-item">
              <span>Minimum Passing Mark</span>
              <strong>{formatMark(policy.min_passing_mark)}%</strong>
            </div>
            <div className="gp-detail-item">
              <span>Student Ranking</span>
              <strong>{policy.enable_ranking ? 'Enabled' : 'Disabled'}</strong>
            </div>
            <div className="gp-detail-item">
              <span>Created</span>
              <strong>{formatDateTime(policy.created_at)}</strong>
            </div>
            <div className="gp-detail-item">
              <span>Last Updated</span>
              <strong>{formatDateTime(policy.updated_at)}</strong>
            </div>
          </div>

          <div>
            <h3 className="gp-detail-section-title">Grade Scale Configuration</h3>
            <div className="gp-table-wrap gp-view-scale-wrap">
              <table className="gp-table gp-view-scale-table">
                <caption className="gp-sr-only">Grade scale ranges for this policy</caption>
                <thead>
                  <tr>
                    <th scope="col">Grade Letter</th>
                    <th scope="col" className="num">
                      Minimum Mark
                    </th>
                    <th scope="col" className="num">
                      Maximum Mark
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {policy.grade_scales.map((scale) => (
                    <tr key={scale.grade}>
                      <td>
                        <span className="gp-grade-badge">{scale.grade}</span>
                      </td>
                      <td className="num">{formatMark(scale.min_mark)}</td>
                      <td className="num">{formatMark(scale.max_mark)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {warnings.length > 0 && (
            <div className="gp-alert gp-alert-warning" role="status">
              <div>
                <strong>Coverage notice:</strong>
                <ul className="gp-warning-list">
                  {warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        <div className="gp-modal-footer gp-modal-footer-split">
          <button
            type="button"
            className="gp-btn gp-btn-danger-outline"
            onClick={() => onDelete(policy)}
          >
            Delete Policy
          </button>
          <div className="gp-modal-footer-group">
            <button type="button" className="gp-btn gp-btn-outline" onClick={onClose}>
              Close
            </button>
            <button type="button" className="gp-btn gp-btn-primary" onClick={() => onEdit(policy)}>
              Edit Policy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
