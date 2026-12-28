/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  DEFAULT_GRADE_SCALES,
  GRADING_API,
  analyzeScalesForForm,
  buildEmptyForm,
  getErrorMessage,
  makeScaleRow,
} from './gradingHelpers';

export default function GradingPolicyFormModal({ editingPolicy, options, onClose, onSaved }) {
  const isEditMode = Boolean(editingPolicy);

  const [form, setForm] = useState(() => {
    if (!editingPolicy) {
      return buildEmptyForm(options);
    }

    return {
      school_id: editingPolicy.school_id,
      academic_year_id: editingPolicy.academic_year_id,
      min_passing_mark: String(editingPolicy.min_passing_mark),
      enable_ranking: Boolean(editingPolicy.enable_ranking),
      grade_scales: editingPolicy.grade_scales.map((scale) => makeScaleRow(scale)),
    };
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [saving, onClose]);

  const academicYearOptions = useMemo(
    () =>
      options.academic_years.filter(
        (year) => String(year.school_id) === String(form.school_id),
      ),
    [options.academic_years, form.school_id],
  );

  const scaleAnalysis = useMemo(
    () => analyzeScalesForForm(form.grade_scales),
    [form.grade_scales],
  );

  const getFieldError = (field) => fieldErrors[field]?.[0] ?? '';
  const generalScaleErrors = fieldErrors.grade_scales ?? [];

  const clearErrors = (fields) => {
    setFieldErrors((previous) => {
      const next = { ...previous };

      fields.forEach((field) => {
        Object.keys(next).forEach((key) => {
          if (key === field || key.startsWith(`${field}.`)) {
            delete next[key];
          }
        });
      });

      return next;
    });
    setFormError('');
  };

  const clearScaleErrors = () => {
    setFieldErrors((previous) => {
      const next = { ...previous };

      Object.keys(next).forEach((key) => {
        if (key === 'grade_scales' || key.startsWith('grade_scales.')) {
          delete next[key];
        }
      });

      return next;
    });
    setFormError('');
  };

  const handleSchoolChange = (event) => {
    const schoolId = event.target.value;
    const matchingYears = options.academic_years.filter(
      (year) => String(year.school_id) === String(schoolId),
    );

    setForm((previous) => {
      const yearStillValid = matchingYears.some(
        (year) => String(year.id) === String(previous.academic_year_id),
      );

      return {
        ...previous,
        school_id: schoolId,
        academic_year_id: yearStillValid
          ? previous.academic_year_id
          : matchingYears[0]?.id ?? '',
      };
    });
    clearErrors(['school_id', 'academic_year_id']);
  };

  const handleFieldChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    clearErrors([field]);
  };

  const updateScaleRow = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      grade_scales: previous.grade_scales.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    }));
    clearScaleErrors();
  };

  const addScaleRow = () => {
    if (form.grade_scales.length >= 20) {
      return;
    }

    setForm((previous) => ({
      ...previous,
      grade_scales: [...previous.grade_scales, makeScaleRow()],
    }));
    clearScaleErrors();
  };

  const removeScaleRow = (index) => {
    if (form.grade_scales.length <= 1) {
      return;
    }

    setForm((previous) => ({
      ...previous,
      grade_scales: previous.grade_scales.filter((_, rowIndex) => rowIndex !== index),
    }));
    clearScaleErrors();
  };

  const applyDefaultScales = () => {
    setForm((previous) => ({
      ...previous,
      grade_scales: DEFAULT_GRADE_SCALES.map((scale) => makeScaleRow(scale)),
    }));
    clearScaleErrors();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) {
      return;
    }

    const clientErrors = { ...scaleAnalysis.fieldErrors };
    const minPassing = Number(form.min_passing_mark);

    if (!form.school_id) {
      clientErrors.school_id = ['School is required.'];
    }

    if (!form.academic_year_id) {
      clientErrors.academic_year_id = ['Academic year is required.'];
    }

    if (
      form.min_passing_mark === '' ||
      Number.isNaN(minPassing) ||
      minPassing < 0 ||
      minPassing > 100
    ) {
      clientErrors.min_passing_mark = [
        'Enter a minimum passing mark between 0 and 100.',
      ];
    }

    if (form.grade_scales.length === 0) {
      clientErrors.grade_scales = ['Add at least one grade scale range.'];
    } else if (scaleAnalysis.generalErrors.length > 0) {
      clientErrors.grade_scales = scaleAnalysis.generalErrors;
    }

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setFormError(
        clientErrors.grade_scales?.[0] || 'Please correct the highlighted fields before saving.',
      );
      return;
    }

    const payload = {
      school_id: form.school_id === '' ? null : Number(form.school_id),
      academic_year_id:
        form.academic_year_id === '' ? null : Number(form.academic_year_id),
      min_passing_mark:
        form.min_passing_mark === '' ? null : Number(form.min_passing_mark),
      enable_ranking: Boolean(form.enable_ranking),
      grade_scales: form.grade_scales.map((row) => ({
        grade: row.grade.trim().toUpperCase(),
        min_mark: row.min_mark === '' ? null : Number(row.min_mark),
        max_mark: row.max_mark === '' ? null : Number(row.max_mark),
      })),
    };

    setSaving(true);
    setFormError('');

    try {
      const response = isEditMode
        ? await axios.put(`${GRADING_API}/${editingPolicy.id}`, payload)
        : await axios.post(GRADING_API, payload);

      setSaving(false);
      onSaved(
        response.data?.data,
        response.data?.message || 'Grading policy saved successfully.',
        response.data?.warnings ?? [],
      );
    } catch (error) {
      const status = error.response?.status;
      const data = error.response?.data;

      if ((status === 422 || status === 409) && data?.errors) {
        setFieldErrors(data.errors);
        setFormError(data.message || 'Please correct the highlighted fields before saving.');
      } else {
        setFormError(
          getErrorMessage(
            error,
            'Unable to save the grading policy. Check that the backend API is running and try again.',
          ),
        );
      }

      setSaving(false);
    }
  };

  const closeModal = () => {
    if (!saving) {
      onClose();
    }
  };

  const schoolError = getFieldError('school_id');
  const academicYearError = getFieldError('academic_year_id');
  const minPassingError = getFieldError('min_passing_mark');
  const noSchools = options.schools.length === 0;
  const noAcademicYears = options.academic_years.length === 0;

  return (
    <div
      className="gp-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          closeModal();
        }
      }}
    >
      <div
        className="gp-modal gp-modal-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-policy-form-title"
      >
        <div className="gp-modal-header">
          <div>
            <h2 id="gp-policy-form-title">
              {isEditMode ? 'Edit Grading Policy' : 'Create Grading Policy'}
            </h2>
            <p>
              Set the passing standard, student ranking rule, and grade scale ranges for a school
              and academic year.
            </p>
          </div>
          <button
            type="button"
            className="gp-icon-btn"
            onClick={closeModal}
            disabled={saving}
            aria-label="Close policy form"
          >
            x
          </button>
        </div>

        <form className="gp-form" onSubmit={handleSubmit} noValidate>
          <div className="gp-modal-body">
            {formError && (
              <div className="gp-alert gp-alert-error" role="alert">
                <span>{formError}</span>
              </div>
            )}

            {(noSchools || noAcademicYears) && (
              <div className="gp-alert gp-alert-warning" role="status">
                <span>
                  {noSchools
                    ? 'No schools are available. Add a school before creating a grading policy.'
                    : 'No academic years are available. Add an academic year before creating a grading policy.'}
                </span>
              </div>
            )}

            <div className="gp-form-grid">
              <div className="gp-field">
                <label htmlFor="gp-form-school">
                  School <span className="gp-required">*</span>
                </label>
                <select
                  id="gp-form-school"
                  value={String(form.school_id)}
                  onChange={handleSchoolChange}
                  disabled={saving || noSchools}
                  className={schoolError ? 'has-error' : undefined}
                  aria-invalid={Boolean(schoolError)}
                >
                  <option value="">Select school</option>
                  {options.schools.map((school) => (
                    <option key={school.id} value={school.id}>
                      {school.name} ({school.code})
                    </option>
                  ))}
                </select>
                {schoolError && <p className="gp-error-text">{schoolError}</p>}
              </div>

              <div className="gp-field">
                <label htmlFor="gp-form-year">
                  Academic Year <span className="gp-required">*</span>
                </label>
                <select
                  id="gp-form-year"
                  value={String(form.academic_year_id)}
                  onChange={(event) =>
                    handleFieldChange('academic_year_id', event.target.value)
                  }
                  disabled={saving || academicYearOptions.length === 0}
                  className={academicYearError ? 'has-error' : undefined}
                  aria-invalid={Boolean(academicYearError)}
                >
                  <option value="">
                    {academicYearOptions.length === 0
                      ? 'No academic years for this school'
                      : 'Select academic year'}
                  </option>
                  {academicYearOptions.map((year) => (
                    <option key={year.id} value={year.id}>
                      {year.name}
                      {year.is_active ? ' (Active)' : ''}
                    </option>
                  ))}
                </select>
                {academicYearError && <p className="gp-error-text">{academicYearError}</p>}
                {!saving && form.school_id !== '' && academicYearOptions.length === 0 && (
                  <small>No academic year belongs to the selected school yet.</small>
                )}
              </div>

              <div className="gp-field">
                <label htmlFor="gp-form-min-passing">
                  Minimum Passing Mark (%) <span className="gp-required">*</span>
                </label>
                <input
                  id="gp-form-min-passing"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.min_passing_mark}
                  onChange={(event) =>
                    handleFieldChange('min_passing_mark', event.target.value)
                  }
                  disabled={saving}
                  className={minPassingError ? 'has-error' : undefined}
                  aria-invalid={Boolean(minPassingError)}
                />
                {minPassingError ? (
                  <p className="gp-error-text">{minPassingError}</p>
                ) : (
                  <small>A subject total at or above this mark is passing.</small>
                )}
              </div>

              <div className="gp-field">
                <span className="gp-field-label">Student Ranking</span>
                <label className="gp-switch" htmlFor="gp-form-ranking">
                  <input
                    id="gp-form-ranking"
                    type="checkbox"
                    checked={form.enable_ranking}
                    onChange={(event) =>
                      handleFieldChange('enable_ranking', event.target.checked)
                    }
                    disabled={saving}
                  />
                  <span className="gp-switch-track" aria-hidden="true">
                    <span className="gp-switch-thumb" />
                  </span>
                  <span className="gp-switch-label">
                    {form.enable_ranking
                      ? 'Enabled - rank students by average within each section'
                      : 'Disabled - do not calculate or show ranks'}
                  </span>
                </label>
              </div>
            </div>

            <div className="gp-scales-section">
              <div className="gp-scales-header">
                <div>
                  <h3>Grade Scale Management</h3>
                  <p>
                    Configure each grade letter with its inclusive minimum and maximum mark
                    (0-100). Ranges cannot overlap.
                  </p>
                </div>
                <div className="gp-scales-actions">
                  <button
                    type="button"
                    className="gp-btn gp-btn-ghost gp-btn-small"
                    onClick={applyDefaultScales}
                    disabled={saving}
                  >
                    Use Default Scale
                  </button>
                  <button
                    type="button"
                    className="gp-btn gp-btn-outline gp-btn-small"
                    onClick={addScaleRow}
                    disabled={saving || form.grade_scales.length >= 20}
                  >
                    + Add Grade
                  </button>
                </div>
              </div>

              {generalScaleErrors.length > 0 && (
                <div className="gp-alert gp-alert-error" role="alert">
                  <div>
                    <ul className="gp-error-list">
                      {generalScaleErrors.map((error) => (
                        <li key={error}>{error}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="gp-scale-rows">
                <div className="gp-scale-row gp-scale-head" aria-hidden="true">
                  <span>#</span>
                  <span>Grade Letter</span>
                  <span>Minimum Mark</span>
                  <span>Maximum Mark</span>
                  <span />
                </div>

                {form.grade_scales.map((row, index) => {
                  const gradeError = getFieldError(`grade_scales.${index}.grade`);
                  const minError = getFieldError(`grade_scales.${index}.min_mark`);
                  const maxError = getFieldError(`grade_scales.${index}.max_mark`);

                  return (
                    <div className="gp-scale-row" key={row.key}>
                      <span className="gp-scale-index">{index + 1}</span>

                      <div className="gp-mini-field gp-scale-grade">
                        <input
                          type="text"
                          className={`gp-grade-input${gradeError ? ' has-error' : ''}`}
                          value={row.grade}
                          onChange={(event) =>
                            updateScaleRow(index, 'grade', event.target.value)
                          }
                          placeholder="A"
                          maxLength={10}
                          disabled={saving}
                          aria-label={`Grade letter for row ${index + 1}`}
                          aria-invalid={Boolean(gradeError)}
                        />
                        {gradeError && <span className="gp-error-text">{gradeError}</span>}
                      </div>

                      <div className="gp-mini-field gp-scale-min">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          className={minError ? 'has-error' : undefined}
                          value={row.min_mark}
                          onChange={(event) =>
                            updateScaleRow(index, 'min_mark', event.target.value)
                          }
                          disabled={saving}
                          aria-label={`Minimum mark for grade row ${index + 1}`}
                          aria-invalid={Boolean(minError)}
                        />
                        {minError && <span className="gp-error-text">{minError}</span>}
                      </div>

                      <div className="gp-mini-field gp-scale-max">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          className={maxError ? 'has-error' : undefined}
                          value={row.max_mark}
                          onChange={(event) =>
                            updateScaleRow(index, 'max_mark', event.target.value)
                          }
                          disabled={saving}
                          aria-label={`Maximum mark for grade row ${index + 1}`}
                          aria-invalid={Boolean(maxError)}
                        />
                        {maxError && <span className="gp-error-text">{maxError}</span>}
                      </div>

                      <button
                        type="button"
                        className="gp-remove-btn gp-scale-remove"
                        onClick={() => removeScaleRow(index)}
                        disabled={saving || form.grade_scales.length <= 1}
                        aria-label={`Remove grade row ${index + 1}`}
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>

              {scaleAnalysis.warnings.length > 0 && (
                <div className="gp-alert gp-alert-warning" role="status">
                  <div>
                    <strong>Coverage notice:</strong>
                    <ul className="gp-warning-list">
                      {scaleAnalysis.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                    <span>
                      You can still save, but marks in these gaps will have no letter grade.
                    </span>
                  </div>
                </div>
              )}

              <p className="gp-hint">
                Ranges are inclusive and support up to two decimal places. Saving is blocked when
                ranges overlap, are out of bounds, or use a duplicate grade letter.
              </p>
            </div>
          </div>

          <div className="gp-modal-footer">
            <button
              type="button"
              className="gp-btn gp-btn-outline"
              onClick={closeModal}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="gp-btn gp-btn-primary"
              disabled={saving || noSchools || noAcademicYears}
            >
              {saving
                ? 'Saving...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Create Grading Policy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
