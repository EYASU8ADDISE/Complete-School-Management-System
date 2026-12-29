export const GRADING_API = 'http://127.0.0.1:8000/api/v1/group3/grading-policies';

export const DEFAULT_GRADE_SCALES = [
  { grade: 'A', min_mark: 90, max_mark: 100 },
  { grade: 'B', min_mark: 80, max_mark: 89.99 },
  { grade: 'C', min_mark: 60, max_mark: 79.99 },
  { grade: 'D', min_mark: 50, max_mark: 59.99 },
  { grade: 'F', min_mark: 0, max_mark: 49.99 },
];

let gradeRowSequence = 0;

export function makeScaleRow(scale = {}) {
  gradeRowSequence += 1;

  return {
    key: gradeRowSequence,
    grade: scale.grade ?? '',
    min_mark:
      scale.min_mark === undefined || scale.min_mark === null ? '' : String(scale.min_mark),
    max_mark:
      scale.max_mark === undefined || scale.max_mark === null ? '' : String(scale.max_mark),
  };
}

export function buildEmptyForm(options) {
  const firstSchoolId = options.schools[0]?.id ?? '';
  const matchingYear = options.academic_years.find(
    (year) => String(year.school_id) === String(firstSchoolId),
  );

  return {
    school_id: firstSchoolId,
    academic_year_id: matchingYear?.id ?? '',
    min_passing_mark: '50',
    enable_ranking: true,
    grade_scales: DEFAULT_GRADE_SCALES.map((scale) => makeScaleRow(scale)),
  };
}

export function formatMark(value) {
  if (value === null || value === undefined || value === '') {
    return 'N/A';
  }

  const numeric = Number(value);
  if (Number.isNaN(numeric)) {
    return 'N/A';
  }

  return numeric.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}

export function formatAverage(value) {
  if (value === null || value === undefined || value === '') {
    return 'N/A';
  }

  const numeric = Number(value);
  return Number.isNaN(numeric) ? 'N/A' : numeric.toFixed(2);
}

export function formatDateTime(value) {
  if (!value) {
    return 'N/A';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }

  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function policyTitle(policy) {
  if (!policy) {
    return '';
  }

  const school = policy.school_name ?? `School #${policy.school_id}`;
  const year = policy.academic_year_name ?? `Academic year #${policy.academic_year_id}`;
  return `${school} - ${year}`;
}

export function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

/**
 * Client-side mirror of the backend grade-scale rules.
 * Returns row-level errors, general overlap errors, and non-blocking coverage warnings.
 */
export function analyzeScalesForForm(scales) {
  const fieldErrors = {};
  const generalErrors = [];
  const parsed = [];
  const seenGrades = new Map();

  (scales || []).forEach((row, index) => {
    const base = `grade_scales.${index}`;
    const grade = String(row.grade ?? '').trim().toUpperCase();
    const minRaw = row.min_mark;
    const maxRaw = row.max_mark;
    const min = Number(minRaw);
    const max = Number(maxRaw);
    const hasMin = minRaw !== '' && minRaw !== null && minRaw !== undefined && !Number.isNaN(min);
    const hasMax = maxRaw !== '' && maxRaw !== null && maxRaw !== undefined && !Number.isNaN(max);

    let rowIsValid = true;

    if (!grade) {
      fieldErrors[`${base}.grade`] = ['Grade letter is required.'];
      rowIsValid = false;
    } else {
      const gradeKey = grade.toLowerCase();
      if (seenGrades.has(gradeKey)) {
        fieldErrors[`${base}.grade`] = [`Grade "${grade}" is duplicated.`];
        rowIsValid = false;
      } else {
        seenGrades.set(gradeKey, index);
      }
    }

    if (!hasMin) {
      fieldErrors[`${base}.min_mark`] = ['Minimum mark is required.'];
      rowIsValid = false;
    } else if (min < 0 || min > 100) {
      fieldErrors[`${base}.min_mark`] = ['Minimum mark must be between 0 and 100.'];
      rowIsValid = false;
    }

    if (!hasMax) {
      fieldErrors[`${base}.max_mark`] = ['Maximum mark is required.'];
      rowIsValid = false;
    } else if (max < 0 || max > 100) {
      fieldErrors[`${base}.max_mark`] = ['Maximum mark must be between 0 and 100.'];
      rowIsValid = false;
    }

    if (hasMin && hasMax && min > max) {
      fieldErrors[`${base}.min_mark`] = [
        'Minimum mark cannot be greater than maximum mark.',
      ];
      rowIsValid = false;
    }

    if (rowIsValid && grade) {
      parsed.push({ grade, min_mark: min, max_mark: max });
    }
  });

  const ascending = [...parsed].sort(
    (a, b) => a.min_mark - b.min_mark || a.max_mark - b.max_mark,
  );

  for (let index = 1; index < ascending.length; index += 1) {
    const previous = ascending[index - 1];
    const current = ascending[index];

    if (current.min_mark <= previous.max_mark) {
      generalErrors.push(
        `Grade ranges overlap: "${previous.grade}" (${formatMark(previous.min_mark)}-${formatMark(previous.max_mark)}) and "${current.grade}" (${formatMark(current.min_mark)}-${formatMark(current.max_mark)}).`,
      );
    }
  }

  let warnings = [];

  if (Object.keys(fieldErrors).length === 0 && generalErrors.length === 0 && ascending.length > 0) {
    let coveredUntil = -0.01;
    const epsilon = 0.00001;

    ascending.forEach((scale) => {
      const gapStart = Math.max(0, Math.round((coveredUntil + 0.01) * 100) / 100);
      const gapEnd = Math.round((scale.min_mark - 0.01) * 100) / 100;

      if (scale.min_mark > coveredUntil + 0.01 + epsilon) {
        warnings.push(
          `No grade scale covers marks ${formatMark(gapStart)}-${formatMark(gapEnd)}.`,
        );
      }

      coveredUntil = Math.max(coveredUntil, scale.max_mark);
    });

    const finalGapStart = Math.round((coveredUntil + 0.01) * 100) / 100;

    if (finalGapStart <= 100 + epsilon) {
      warnings.push(`No grade scale covers marks ${formatMark(Math.max(0, finalGapStart))}-100.`);
    }
  }

  return {
    fieldErrors,
    generalErrors: [...new Set(generalErrors)],
    warnings,
  };
}
