import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import GradingDashboard from './grading/GradingDashboard';
import GradingPolicyFormModal from './grading/GradingPolicyFormModal';
import GradingPolicyList from './grading/GradingPolicyList';
import GradingPolicyViewModal from './grading/GradingPolicyViewModal';
import GradingResultsPanel from './grading/GradingResultsPanel';
import {
  GRADING_API,
  getErrorMessage,
  policyTitle,
} from './grading/gradingHelpers';
import './GradingPage.css';

const EMPTY_OPTIONS = {
  schools: [],
  academic_years: [],
  terms: [],
  sections: [],
  subjects: [],
};

export default function GradingPage() {
  const [policies, setPolicies] = useState([]);
  const [options, setOptions] = useState(EMPTY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null);
  const [selectedPolicyId, setSelectedPolicyId] = useState('');
  const [dataVersion, setDataVersion] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [viewPolicy, setViewPolicy] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const focusedPolicy = useMemo(
    () =>
      policies.find((policy) => policy.id === selectedPolicyId) ?? policies[0] ?? null,
    [policies, selectedPolicyId],
  );

  const loadAll = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
      setLoadError('');
    }

    try {
      const [policiesResponse, optionsResponse] = await Promise.all([
        axios.get(GRADING_API),
        axios.get(`${GRADING_API}/options`),
      ]);

      const nextPolicies = policiesResponse.data?.data ?? [];
      const nextOptions = {
        ...EMPTY_OPTIONS,
        ...(optionsResponse.data?.data ?? {}),
      };

      setPolicies(nextPolicies);
      setOptions(nextOptions);
      setSelectedPolicyId((previous) =>
        nextPolicies.some((policy) => policy.id === previous)
          ? previous
          : nextPolicies[0]?.id ?? '',
      );

      return { ok: true, message: '' };
    } catch (error) {
      const message = getErrorMessage(
        error,
        'Unable to load grading policies. Make sure the Laravel API is running at http://127.0.0.1:8000.',
      );

      if (!silent) {
        setLoadError(message);
      }

      return { ok: false, message };
    } finally {
      if (silent) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timer = window.setTimeout(() => setNotice(null), 7000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const modalOpen = formOpen || Boolean(viewPolicy) || Boolean(deleteTarget);
    const previousOverflow = document.body.style.overflow;

    if (modalOpen) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [formOpen, viewPolicy, deleteTarget]);

  useEffect(() => {
    if (!viewPolicy && !deleteTarget) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') {
        return;
      }

      if (viewPolicy) {
        setViewPolicy(null);
        return;
      }

      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
        setDeleteError('');
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [viewPolicy, deleteTarget, deleting]);

  const openCreate = () => {
    setEditingPolicy(null);
    setViewPolicy(null);
    setFormOpen(true);
  };

  const openEdit = (policy) => {
    setViewPolicy(null);
    setDeleteTarget(null);
    setEditingPolicy(policy);
    setFormOpen(true);
  };

  const openDelete = (policy) => {
    setViewPolicy(null);
    setDeleteError('');
    setDeleteTarget(policy);
  };

  const handleFormClose = () => {
    setFormOpen(false);
    setEditingPolicy(null);
  };

  const handleRefresh = async () => {
    const result = await loadAll(true);

    if (result.ok) {
      setDataVersion((value) => value + 1);
      setNotice({ type: 'success', text: 'Grading data refreshed.' });
    } else {
      setNotice({ type: 'error', text: result.message });
    }
  };

  const handleFormSaved = async (savedPolicy, message, warnings) => {
    setFormOpen(false);
    setEditingPolicy(null);

    if (savedPolicy?.id) {
      setSelectedPolicyId(savedPolicy.id);
      setPolicies((previous) => {
        const exists = previous.some((policy) => policy.id === savedPolicy.id);
        if (exists) {
          return previous.map((policy) =>
            policy.id === savedPolicy.id ? savedPolicy : policy,
          );
        }
        return [savedPolicy, ...previous];
      });
    }

    setDataVersion((value) => value + 1);

    const refreshResult = await loadAll(true);
    const warningText = warnings?.length ? ` Coverage notice: ${warnings.join(' ')}` : '';
    const refreshText = refreshResult.ok
      ? ''
      : ` Background refresh failed: ${refreshResult.message}`;

    setNotice({
      type: warnings?.length ? 'warning' : 'success',
      text: `${message}${warningText}${refreshText}`,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) {
      return;
    }

    const target = deleteTarget;
    setDeleting(true);
    setDeleteError('');

    try {
      const response = await axios.delete(`${GRADING_API}/${target.id}`);
      const remaining = policies.filter((policy) => policy.id !== target.id);

      setPolicies(remaining);
      setSelectedPolicyId((previous) =>
        remaining.some((policy) => policy.id === previous)
          ? previous
          : remaining[0]?.id ?? '',
      );
      setDeleteTarget(null);
      setDataVersion((value) => value + 1);

      const refreshResult = await loadAll(true);
      const successMessage = response.data?.message || 'Grading policy deleted successfully.';

      setNotice(
        refreshResult.ok
          ? { type: 'success', text: successMessage }
          : {
              type: 'warning',
              text: `${successMessage} Background refresh failed: ${refreshResult.message}`,
            },
      );
    } catch (error) {
      if (error.response?.status === 404) {
        const remaining = policies.filter((policy) => policy.id !== target.id);

        setPolicies(remaining);
        setSelectedPolicyId((previous) =>
          remaining.some((policy) => policy.id === previous)
            ? previous
            : remaining[0]?.id ?? '',
        );
        setDeleteTarget(null);
        setDataVersion((value) => value + 1);
        await loadAll(true);
        setNotice({
          type: 'warning',
          text: 'That grading policy was already removed. The list has been refreshed.',
        });
      } else {
        setDeleteError(
          error.response?.data?.message ||
            getErrorMessage(
              error,
              'Unable to delete the grading policy. Check the API and try again.',
            ),
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  const hasSchools = options.schools.length > 0;

  return (
    <div className="grading-page">
      <header className="grading-hero">
        <div>
          <p className="grading-eyebrow">Group 3 - Teaching, Curriculum &amp; Assessment</p>
          <h1>5. Grading Management</h1>
          <p>
            Create grading policies, configure grade scales, set the passing standard, and
            calculate student grades, averages, and rankings from recorded marks.
          </p>
        </div>

        <div className="grading-hero-actions">
          <button
            type="button"
            className="gp-btn gp-btn-outline"
            onClick={handleRefresh}
            disabled={loading || refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button
            type="button"
            className="gp-btn gp-btn-primary"
            onClick={openCreate}
            disabled={loading || !hasSchools}
            title={
              !hasSchools && !loading
                ? 'Add a school before creating a grading policy'
                : undefined
            }
          >
            + New Policy
          </button>
        </div>
      </header>

      {notice && (
        <div className={`gp-alert gp-alert-${notice.type}`} role="status">
          <span>{notice.text}</span>
          <button
            type="button"
            className="gp-alert-close"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
          >
            x
          </button>
        </div>
      )}

      {loading && (
        <div className="gp-card gp-state-card" role="status">
          <span className="gp-spinner" aria-hidden="true" />
          <h2>Loading Grading Management</h2>
          <p>Fetching grading policies and school lookup data from the Laravel API...</p>
        </div>
      )}

      {!loading && loadError && (
        <div className="gp-card gp-state-card gp-state-error" role="alert">
          <h2>Unable to load Grading Management</h2>
          <p>{loadError}</p>
          <button type="button" className="gp-btn gp-btn-primary" onClick={() => loadAll()}>
            Try Again
          </button>
          <p className="gp-hint">
            Confirm the backend is running at http://127.0.0.1:8000 and then retry.
          </p>
        </div>
      )}

      {!loading && !loadError && (
        <>
          <GradingDashboard policies={policies} focusedPolicy={focusedPolicy} />

          <GradingPolicyList
            policies={policies}
            focusedPolicyId={focusedPolicy?.id ?? null}
            onView={(policy) => setViewPolicy(policy)}
            onEdit={openEdit}
            onDelete={openDelete}
            onCreate={openCreate}
          />

          <GradingResultsPanel
            policies={policies}
            options={options}
            selectedPolicyId={focusedPolicy?.id ?? ''}
            onSelectPolicy={setSelectedPolicyId}
            dataVersion={dataVersion}
          />
        </>
      )}

      {formOpen && (
        <GradingPolicyFormModal
          key={editingPolicy ? `edit-${editingPolicy.id}` : 'new-policy'}
          editingPolicy={editingPolicy}
          options={options}
          onClose={handleFormClose}
          onSaved={handleFormSaved}
        />
      )}

      {viewPolicy && !formOpen && (
        <GradingPolicyViewModal
          policy={viewPolicy}
          onClose={() => setViewPolicy(null)}
          onEdit={openEdit}
          onDelete={openDelete}
        />
      )}

      {deleteTarget && !formOpen && !viewPolicy && (
        <div
          className="gp-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setDeleteTarget(null);
              setDeleteError('');
            }
          }}
        >
          <div
            className="gp-modal gp-modal-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gp-delete-title"
          >
            <div className="gp-modal-header">
              <div>
                <h2 id="gp-delete-title">Delete Grading Policy?</h2>
                <p>{policyTitle(deleteTarget)}</p>
              </div>
              <button
                type="button"
                className="gp-icon-btn"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError('');
                }}
                disabled={deleting}
                aria-label="Close delete confirmation"
              >
                x
              </button>
            </div>

            <div className="gp-modal-body">
              {deleteError && (
                <div className="gp-alert gp-alert-error" role="alert">
                  <span>{deleteError}</span>
                </div>
              )}

              <p className="gp-delete-copy">
                Delete the grading policy for <strong>{policyTitle(deleteTarget)}</strong>? This
                removes its grade scale, minimum passing mark, and ranking setting. Recorded
                marks, assessments, students, and subjects are not deleted. This action cannot be
                undone.
              </p>
            </div>

            <div className="gp-modal-footer">
              <button
                type="button"
                className="gp-btn gp-btn-outline"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError('');
                }}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="gp-btn gp-btn-danger"
                onClick={handleDeleteConfirm}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Policy'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
