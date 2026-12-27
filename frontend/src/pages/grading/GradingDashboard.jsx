/* eslint-disable react/prop-types */
import { formatMark, policyTitle } from './gradingHelpers';

export default function GradingDashboard({ policies, focusedPolicy }) {
  const scaleLetters = focusedPolicy
    ? focusedPolicy.grade_scales.map((scale) => scale.grade).join(', ')
    : '';

  return (
    <section aria-label="Grading dashboard">
      <div className="gp-section-heading">
        <h2>Grading Dashboard</h2>
        {focusedPolicy && (
          <span className="gp-focus-label">Policy in focus: {policyTitle(focusedPolicy)}</span>
        )}
      </div>

      <div className="gp-stat-grid">
        <article className="gp-stat-card">
          <span className="gp-stat-label">Total Grading Policies</span>
          <strong className="gp-stat-value">{policies.length}</strong>
          <span className="gp-stat-note">
            {policies.length === 1
              ? '1 grading policy is configured.'
              : `${policies.length} grading policies are configured.`}
          </span>
        </article>

        <article className="gp-stat-card">
          <span className="gp-stat-label">Minimum Passing Mark</span>
          <strong className="gp-stat-value gp-stat-text">
            {focusedPolicy ? `${formatMark(focusedPolicy.min_passing_mark)}%` : 'N/A'}
          </strong>
          <span className="gp-stat-note">
            {focusedPolicy
              ? 'Scores at or above this mark are considered passing.'
              : 'Create a policy to set the passing standard.'}
          </span>
        </article>

        <article className="gp-stat-card">
          <span className="gp-stat-label">Ranking Status</span>
          <strong className="gp-stat-value gp-stat-text">
            {focusedPolicy ? (focusedPolicy.enable_ranking ? 'Enabled' : 'Disabled') : 'N/A'}
          </strong>
          <span className="gp-stat-note">
            {focusedPolicy
              ? focusedPolicy.enable_ranking
                ? 'Students are ranked by average within each section.'
                : 'Ranks are not calculated or displayed for this policy.'
              : 'Ranking is configured on each grading policy.'}
          </span>
        </article>

        <article className="gp-stat-card">
          <span className="gp-stat-label">Available Grade Scales</span>
          <strong className="gp-stat-value">
            {focusedPolicy ? focusedPolicy.grade_scales.length : '0'}
          </strong>
          <span className="gp-stat-note">
            {focusedPolicy
              ? scaleLetters || 'No grade ranges configured.'
              : 'Grade letters and mark ranges appear here.'}
          </span>
        </article>
      </div>
    </section>
  );
}
