# Grading Management (Group 3 - Module 5)

Grading Management is implemented end to end for the Wachemo University Complete School Management System:

- Laravel REST API under `/api/v1/group3/grading-policies`
- MySQL persistence using the existing `grading_policies` table plus a new uniqueness migration
- React/Vite page integrated into the existing sidebar as **5. Grading Management**

The page supports policy CRUD, grade-scale management, pass-mark and ranking settings, and read-only grade/average/ranking calculation from marks already recorded in the database.

---

## 1. Delivered files

| Path | Purpose |
| --- | --- |
| `backend/app/Models/GradingPolicy.php` | Eloquent model for `grading_policies`; casts `grade_scales` to array, `enable_ranking` to boolean, `min_passing_mark` to decimal. |
| `backend/app/Services/GradingService.php` | Pure grade-scale validation/normalization, coverage warnings, grade resolution, weighted subject calculation, averages, pass/fail and section ranking. |
| `backend/app/Http/Controllers/Api/GradingController.php` | CRUD, lookup options, calculation endpoint, request validation, duplicate handling, JSON error responses. |
| `backend/database/migrations/2026_12_27_000000_add_unique_policy_per_school_year_to_grading_policies.php` | Adds unique index `grading_policies_school_academic_year_unique` on `(school_id, academic_year_id)`. Already applied to the local MySQL database. |
| `backend/routes/api.php` | Registers the seven Module 5 routes inside the existing `v1/group3` prefix. |
| `backend/tests/Unit/GradingServiceTest.php` | Unit tests for scale normalization, invalid ranges, overlaps, duplicate letters, coverage warnings and inclusive grade boundaries. |
| `backend/tests/Feature/GradingManagementTest.php` | Feature tests for CRUD, validation, options, calculation, filters, disabled ranking and empty results. |
| `frontend/src/pages/GradingPage.jsx` | Main page component: initial loading, refreshes, notifications, modal state, CRUD wiring and delete confirmation. |
| `frontend/src/pages/grading/GradingDashboard.jsx` | Summary cards for policy count, minimum passing mark, ranking status and grade scales. |
| `frontend/src/pages/grading/GradingPolicyList.jsx` | Policy table with View/Edit/Delete actions and empty state. |
| `frontend/src/pages/grading/GradingPolicyFormModal.jsx` | Create/edit modal with school/year selection, pass mark, ranking toggle, dynamic grade-scale rows, client validation, coverage warnings and API error mapping. |
| `frontend/src/pages/grading/GradingPolicyViewModal.jsx` | Read-only policy detail modal. |
| `frontend/src/pages/grading/GradingResultsPanel.jsx` | Policy selector, term/section/subject filters, calculate action, loading/error/empty/result states, summary cards and per-student/per-subject results table. |
| `frontend/src/pages/grading/gradingHelpers.js` | Shared API URL, default scales, formatters, payload helpers and client-side grade-scale analysis mirroring backend rules. |
| `frontend/src/pages/GradingPage.css` | Module-scoped professional styling using the existing brand variables in `frontend/src/index.css`. |
| `frontend/src/App.jsx` | Imports/renders `GradingPage`, marks module `grading` as ready and labels it `5. Grading Management`. Other modules were not changed. |
| `docs/grading-management/screenshots/` | Browser verification screenshots linked in section 10. |

No unrelated module files, base migration, seeder, or existing frontend subject/attendance pages were modified.

---

## 2. Database

The base `grading_policies` table already existed in `backend/database/migrations/2026_12_19_214113_create_group3_tables.php`. It was left untouched. The new migration only adds the unique constraint that enforces one policy per school and academic year.

Current MySQL structure (`SHOW CREATE TABLE grading_policies`):

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint unsigned AUTO_INCREMENT` | Primary key |
| `school_id` | `bigint unsigned` | FK to `schools.id`, cascade delete |
| `academic_year_id` | `bigint unsigned` | FK to `academic_years.id`, cascade delete |
| `min_passing_mark` | `decimal(5,2)` | Default `50.00` |
| `enable_ranking` | `tinyint(1)` | Default `1` |
| `grade_scales` | `json` | Array of `{grade, min_mark, max_mark}` objects, stored highest-to-lowest |
| `created_at`, `updated_at` | `timestamp NULL` | Eloquent timestamps |

Indexes/constraints:

- `PRIMARY KEY (id)`
- `UNIQUE KEY grading_policies_school_academic_year_unique (school_id, academic_year_id)`
- Foreign keys on `school_id` and `academic_year_id`

The migration is applied in the local `school` database.

---

## 3. API reference

Base URL: `http://127.0.0.1:8000/api/v1/group3/grading-policies`

| Method | Endpoint | Description | Success |
| --- | --- | --- | --- |
| `GET` | `/grading-policies` | List all policies, newest first | `200` |
| `GET` | `/grading-policies/options` | Schools, academic years, terms, sections, subjects for selects/filters | `200` |
| `POST` | `/grading-policies` | Create a policy | `201` |
| `GET` | `/grading-policies/{id}` | Get one policy with coverage warnings | `200` |
| `PUT` | `/grading-policies/{id}` | Replace policy settings/scales | `200` |
| `DELETE` | `/grading-policies/{id}` | Delete a policy | `200` |
| `POST` | `/grading-policies/{id}/calculate` | Calculate grades/averages/ranks from recorded marks | `200` |

Standard errors:

- `404` `{ "success": false, "message": "Grading policy not found." }`
- `422` `{ "success": false, "message": "...", "errors": { "field": ["..."] } }`
- `409` duplicate policy, only if a unique-constraint race bypasses application validation
- `500` `{ "success": false, "message": "Unable to load|save|update|delete|calculate grading policy due to a database error." }`

### Policy payload

```json
{
  "school_id": 1,
  "academic_year_id": 1,
  "min_passing_mark": 50,
  "enable_ranking": true,
  "grade_scales": [
    { "grade": "A", "min_mark": 90, "max_mark": 100 },
    { "grade": "B", "min_mark": 80, "max_mark": 89.99 },
    { "grade": "C", "min_mark": 60, "max_mark": 79.99 },
    { "grade": "D", "min_mark": 50, "max_mark": 59.99 },
    { "grade": "F", "min_mark": 0, "max_mark": 49.99 }
  ]
}
```

`grade_scales` is returned/stored normalized: trimmed uppercase letters, numeric marks rounded to 2 decimals, sorted from highest to lowest range.

### Policy representation

```json
{
  "id": 1,
  "school_id": 1,
  "school_name": "Test School",
  "academic_year_id": 1,
  "academic_year_name": "2026/2027",
  "min_passing_mark": 50,
  "enable_ranking": true,
  "grade_scales": [
    { "grade": "A", "min_mark": 90, "max_mark": 100 }
  ],
  "created_at": "2026-12-27T14:02:00.000000Z",
  "updated_at": "2026-12-27T14:02:00.000000Z"
}
```

List response: `{ "success": true, "data": [...], "meta": { "total": 1 } }`.

Create/update responses include `message`, `data`, and non-blocking `warnings`. Show also includes `warnings`.

### Options response

`GET /grading-policies/options` returns:

```json
{
  "success": true,
  "data": {
    "schools": [{ "id": 1, "name": "Test School", "code": "TEST001" }],
    "academic_years": [{ "id": 1, "school_id": 1, "name": "2026/2027", "is_active": true }],
    "terms": [],
    "sections": [],
    "subjects": []
  }
}
```

It uses direct lookup queries on the shared tables and does not create new shared `School`/`AcademicYear` models.

### Calculation payload and response

`POST /grading-policies/{id}/calculate`

All filters are optional: `term_id`, `section_id`, `subject_id`.

- `term_id` must belong to the policy's academic year.
- `section_id` and `subject_id` must belong to the policy's school.
- Invalid filter combinations return `422`.

Response shape:

```json
{
  "success": true,
  "data": {
    "policy": { "...serialized policy..." },
    "filters": { "term_id": 1, "section_id": null, "subject_id": null },
    "summary": {
      "students_count": 3,
      "subjects_count": 2,
      "assessments_count": 3,
      "marks_count": 9,
      "class_average": 81.67,
      "highest_average": 91,
      "lowest_average": 72,
      "passed_students": 3,
      "failed_students": 0,
      "pass_rate": 100,
      "ranking_enabled": true
    },
    "students": [
      {
        "student_id": 1,
        "admission_no": "STU-001",
        "student_name": "Hana Tefera",
        "section_id": 1,
        "section_name": "10A",
        "grade_level": "Grade 10",
        "subjects": [
          {
            "subject_id": 1,
            "subject_code": "ENG-10",
            "subject_name": "English",
            "total_mark": 88,
            "letter_grade": "B",
            "pass_status": "Pass",
            "assessments_graded": 1
          }
        ],
        "subjects_count": 2,
        "subjects_passed": 2,
        "subjects_failed": 0,
        "total_score": 182,
        "average": 91,
        "letter_grade": "A",
        "pass_status": "Pass",
        "rank": 1
      }
    ],
    "warnings": [],
    "generated_at": "2026-12-27T14:02:00.000000Z"
  }
}
```

`warnings` on calculation are the policy's grade-scale coverage warnings. No student, mark, assessment or report-card rows are written by this endpoint.

---

## 4. Validation and grade-scale rules

Policy validation:

- `school_id`: required integer that exists in `schools`.
- `academic_year_id`: required integer that exists AND belongs to the selected school.
- One policy per `(school_id, academic_year_id)` via application validation plus DB unique index.
- `min_passing_mark`: required numeric, `0-100`, maximum 2 decimal places.
- `enable_ranking`: required boolean.
- `grade_scales`: required array with 1 to 20 rows.
- Per row: `grade` required string max 10 characters; `min_mark` and `max_mark` required numeric, `0-100`, maximum 2 decimal places.

Scale rules:

- Grade letters are trimmed and converted to uppercase before duplicate checks/storage.
- Duplicate grade letters are rejected case-insensitively.
- `min_mark` cannot be greater than `max_mark`.
- Ranges are inclusive (`min <= mark <= max`).
- Ranges may not overlap; touching boundaries are overlaps because ranges are inclusive.
- Coverage gaps are **allowed** but reported as non-blocking warnings, e.g. the A/B/C/F scale without D warns that marks `50-59.99` are uncovered.
- The default complete scale is `A 90-100`, `B 80-89.99`, `C 60-79.99`, `D 50-59.99`, `F 0-49.99`.

Both the React form and Laravel validate these rules. Backend 422 error keys (including `grade_scales`, `grade_scales.N.grade`, `grade_scales.N.min_mark`, `grade_scales.N.max_mark`, `academic_year_id`) are mapped back onto the form fields.

---

## 5. Calculation rules

Input data is read from existing `marks`, `assessments`, `teacher_assignments`, `terms`, `subjects`, `sections` and `students` rows only.

Scope of marks considered:

- Term belongs to the policy's academic year.
- Subject and section belong to the policy's school.
- `marks.score` is not null and `assessments.max_score > 0`.
- Optional `term_id`, `section_id`, `subject_id` filters narrow the query.
- If duplicate marks exist for the same student and assessment, the latest record (highest `marks.id`) is kept.
- Only assessments with a recorded mark count toward the student's subject total. Scores are clamped to `[0, max_score]` for percentage calculation.

### Subject total

Weight-normalized percentage, rounded to 2 decimals and clamped to `0-100`:

```text
subject_total = sum((score / max_score) * weight) / sum(weight) * 100
```

Only assessments with a recorded mark are included in the weight sum. Assessments without a mark do not penalize the student.

### Student average, grade and pass/fail

- `total_score` = sum of subject totals (rounded 2 decimals).
- `average` = mean of subject totals (rounded 2 decimals).
- `letter_grade` for a subject uses the policy scale applied to `total_mark`.
- Overall `letter_grade` uses the same scale applied to `average`.
- Subject `pass_status` = `Pass` when `total_mark >= min_passing_mark`, otherwise `Fail`.
- Overall `pass_status` = `Pass` when `average >= min_passing_mark`, otherwise `Fail`.
- A student can pass overall while failing an individual subject; the subject counts report this separately.

### Ranking

- Ranking is calculated only when `enable_ranking = true`; otherwise every `rank` is `null`.
- Students are grouped and ranked within each `section_id`.
- Ordering is by rounded `average` descending, then student name, then student ID for deterministic output.
- Standard competition ranking is used: tied averages share a rank and the next rank is skipped (e.g. `1, 2, 2, 4`).
- Returned students are ordered by section, then rank ordering.

### Worked example from the feature test

With quiz `18/20` (weight 20), final `76/80` (weight 80), and English `88/100` (weight 100):

- Mathematics = `((18/20)*20 + (76/80)*80) / (20+80) * 100 = 94`
- English = `88`
- Average = `(94 + 88) / 2 = 91` -> grade `A`, pass with minimum `50`

The test data produces Hana 91 (rank 1), Selamawit 82 (rank 2), Dawit 72 (rank 3), class average 81.67, pass rate 100%. An additional test sets minimum passing to 90 and disables ranking: only Hana passes overall, ranks are `null`, and Hana's English (88) is correctly recorded as a failed subject.

---

## 6. Frontend integration

The page is integrated into `frontend/src/App.jsx`:

- Sidebar label: `5. Grading Management`, `ready: true`.
- Renders when `activeTab === 'grading'`; the placeholder fallback excludes `grading`.
- API base URL is `http://127.0.0.1:8000/api/v1/group3/grading-policies` in `frontend/src/pages/grading/gradingHelpers.js` (matching the existing hardcoded API pattern in `App.jsx`).

Features:

1. **Dashboard** - four stat cards: total policies, minimum passing mark for focused policy, ranking status, grade-scale count/letters.
2. **Policy List** - school/year, minimum passing mark, ranking badge, grade chips, last updated time, View/Edit/Delete actions, empty state, focus highlight.
3. **Policy Form (create/edit)** - school and academic-year dropdowns filtered by school, minimum passing mark, ranking toggle, default scale button, add/remove grade rows, client validation, inline/server errors, coverage warnings, loading state and duplicate-policy handling.
4. **Grade Scale Management** - dynamic rows with letter/min/max inputs, client-side duplicate/range/overlap checks, non-blocking coverage warnings, default scale reset.
5. **View Details** - read-only policy details and grade scale table with Delete/Edit actions.
6. **Delete Confirmation** - explains that only the policy is removed; marks/assessments/students/subjects are untouched.
7. **Results / Calculator** - policy picker, term/section/subject filters driven by `/options`, weighted calculation request, loading/error/empty/result states, coverage warnings, summary cards, results table with student, subject, total, letter grade, status, average and conditional rank column. The rank column is hidden when ranking is disabled.
8. **Data refresh** - policy list, options and focused policy refresh after create/update/delete and on manual Refresh. Notifications auto-dismiss after 7 seconds.

Brand styling reuses the palette variables in `frontend/src/index.css` (`--brand-deep-green`, `--brand-forest-green`, `--brand-pale-mint`, `--brand-sage-green`, alert and neutral variables). Responsive rules cover desktop, tablet and narrow mobile layouts.

---

## 7. How to run

### Prerequisites

- PHP 8.4 binary. On this machine use `C:\wamp64\bin\php\php8.4.15\php.exe`; the default `php` on PATH is 8.3 and does not satisfy the Laravel/Composer PHP requirement.
- MySQL running with the local `school` database configured in `backend/.env`.
- Node.js/npm.

### Backend

```powershell
cd C:\wamp64\www\school\Complete-School-Management-System\backend
& 'C:\wamp64\bin\php\php8.4.15\php.exe' artisan migrate
& 'C:\wamp64\bin\php\php8.4.15\php.exe' artisan serve --host=127.0.0.1 --port=8000
```

The unique-policy migration has already been applied in this workspace. `artisan migrate` is idempotent and will report nothing to migrate.

### Frontend

```powershell
cd C:\wamp64\www\school\Complete-School-Management-System\frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173/` and select **5. Grading Management** in the sidebar.

---

## 8. Manual PowerShell API verification

Windows PowerShell 5.1 example flow. Use the 8.4 PHP binary for Artisan elsewhere; `Invoke-RestMethod` needs no change.

```powershell
$base = 'http://127.0.0.1:8000/api/v1/group3/grading-policies'

# 1. Lookup data
$options = Invoke-RestMethod -Uri "$base/options" -Method Get
$schoolId = $options.data.schools[0].id
$yearId = $options.data.academic_years[0].id

# 2. Empty list
$list = Invoke-RestMethod -Uri $base -Method Get
"Total policies: $($list.meta.total)"

# 3. Create policy
$scales = @(
    @{ grade = 'A'; min_mark = 90; max_mark = 100 },
    @{ grade = 'B'; min_mark = 80; max_mark = 89.99 },
    @{ grade = 'C'; min_mark = 60; max_mark = 79.99 },
    @{ grade = 'D'; min_mark = 50; max_mark = 59.99 },
    @{ grade = 'F'; min_mark = 0; max_mark = 49.99 }
)
$payload = @{
    school_id = [int]$schoolId
    academic_year_id = [int]$yearId
    min_passing_mark = 50
    enable_ranking = $true
    grade_scales = $scales
} | ConvertTo-Json -Depth 5

$created = Invoke-RestMethod -Uri $base -Method Post -ContentType 'application/json' -Body $payload
$policyId = $created.data.id
"Created policy $policyId"

# 4. Read list and single policy
$list = Invoke-RestMethod -Uri $base -Method Get
$one = Invoke-RestMethod -Uri "$base/$policyId" -Method Get

# 5. Update policy
$updatePayload = @{
    school_id = [int]$schoolId
    academic_year_id = [int]$yearId
    min_passing_mark = 55
    enable_ranking = $true
    grade_scales = $scales
} | ConvertTo-Json -Depth 5
$updated = Invoke-RestMethod -Uri "$base/$policyId" -Method Put -ContentType 'application/json' -Body $updatePayload

# 6. Calculate (empty when no marks exist in the local database)
$calc = Invoke-RestMethod -Uri "$base/$policyId/calculate" -Method Post -ContentType 'application/json' -Body '{}'
"Students: $($calc.data.summary.students_count)"

# 7. Delete policy
$deleted = Invoke-RestMethod -Uri "$base/$policyId" -Method Delete
$after = Invoke-RestMethod -Uri $base -Method Get
"Total after delete: $($after.meta.total)"
```

Capturing a 422/404 response body in PowerShell 5.1:

```powershell
try {
    Invoke-RestMethod -Uri "$base/999999" -Method Get | Out-Null
} catch {
    $response = $_.Exception.Response
    $reader = New-Object System.IO.StreamReader($response.GetResponseStream())
    $body = $reader.ReadToEnd() | ConvertFrom-Json
    "HTTP $([int]$response.StatusCode): $($body.message)"
}
```

Verified during development:

- Empty list and options responses
- Empty/invalid payload `422`
- Overlap payload `422`
- Valid create `201`
- Duplicate create `422`
- Wrong-school academic year `422`
- List, single get and update `200`
- Invalid calculate filter `422`
- Empty calculate `200`
- Delete `200`, missing get/delete `404`
- Direct MySQL persistence checked via Tinker (`min_passing_mark`, `enable_ranking`, JSON scales stored, then test policy deleted)

---

## 9. Automated verification

Run from `backend`:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' artisan test --filter='GradingServiceTest|GradingManagementTest'
```

Result: **13 tests passed, 136 assertions**.

The grading tests use the isolated in-memory SQLite test database configured in `phpunit.xml`; they do not touch or seed the local MySQL database.

Full backend suite:

```powershell
# The existing phpunit.xml has no APP_KEY value, and the pre-existing
# ExampleTest hits a web route that needs encryption. Supplying a temporary
# test-only key lets the whole suite run without modifying project files.
$env:APP_KEY = 'base64:' + [Convert]::ToBase64String((1..32 | ForEach-Object { 1 }))
& 'C:\wamp64\bin\php\php8.4.15\php.exe' artisan test
```

Result with temporary key: **15 tests passed, 138 assertions** (includes the 13 grading tests and 2 pre-existing tests). Without `APP_KEY`, only the unrelated pre-existing `Tests\Feature\ExampleTest` errors with `No application encryption key has been specified.`; grading tests still pass independently.

Route check:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' artisan route:list --path=grading-policies
```

Result: exactly 7 routes, no duplicates.

Backend formatting:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' vendor\bin\pint --test `
  app/Http/Controllers/Api/GradingController.php `
  app/Models/GradingPolicy.php `
  app/Services/GradingService.php `
  database/migrations/2026_12_27_000000_add_unique_policy_per_school_year_to_grading_policies.php `
  routes/api.php `
  tests/Feature/GradingManagementTest.php `
  tests/Unit/GradingServiceTest.php
```

Result: passed.

Frontend checks from `frontend`:

```powershell
npm run lint
npm run build
```

Result: both passed; Vite production build succeeded.

### Browser (UI) verification performed against the live API

- Loaded `http://127.0.0.1:5173/`, opened **5. Grading Management**
- Empty state rendered with stats `0 / N/A / N/A / 0` and no console errors
- Opened create form; default scale populated
- Entered overlapping B range `80-90`; client validation blocked save with `Grade ranges overlap: "B" (80-90) and "A" (90-100).`
- Restored default scale; changed F maximum to `40`; coverage warning appeared for `40.01-49.99` and save was not blocked
- Created policy with complete default scale; success notification shown and list/dashboard refreshed
- Attempted duplicate create for same school/year; backend `422` shown as form alert plus `academic_year_id` field error (the only expected console network error in testing was this deliberate `422`)
- Opened View modal; details and grade scale table matched API
- Edited minimum passing mark from 50 to 55; success notification shown and dashboard/list refreshed
- Ran Calculate Grades with no marks present; summary returned zero students and UI displayed the empty-result message
- Opened delete confirmation and deleted policy; success notification shown; list returned to empty state
- Final cleanup verified: API `meta.total = 0`, MySQL `grading_policies` count = 0 (no test/student/exam records were left behind)

---

## 10. Screenshots

1. Empty dashboard (initial clean state)

![Empty Grading Management dashboard](screenshots/01-empty-dashboard.jpeg)

2. Policy form with default grade scales

![Policy form with default grade scales](screenshots/02-policy-form.jpeg)

3. Overlap validation blocking save

![Overlapping range validation](screenshots/03-overlap-validation.jpeg)

4. Non-blocking coverage warning for uncovered marks

![Coverage warning](screenshots/04-coverage-warning.jpeg)

5. Policy created/updated and calculation run against empty marks data

![Policy created updated and calculated](screenshots/05-policy-created-updated-calculated.jpeg)

6. Policy details modal

![Policy details modal](screenshots/06-policy-view.jpeg)

7. Duplicate policy error returned by the API and mapped into the form

![Duplicate policy validation error](screenshots/07-duplicate-policy-error.jpeg)

8. Delete confirmation

![Delete confirmation](screenshots/08-delete-confirmation.jpeg)

9. Clean state after deleting the temporary UI test policy

![Clean state after deletion](screenshots/09-deleted-clean-state.jpeg)

The temporary policy used during UI verification was deleted afterwards; the local database contains no leftover grading policy, student, assessment or mark fixtures from this work.

---

## 11. Design notes and limitations

- **No fake data**: the Results panel only reads existing tables. With the current empty local `students`/`assessments`/`marks` tables it correctly returns an empty result rather than inserting sample records.
- **Read-only calculation**: calculation never updates `marks`, `assessments`, `report_cards` or other modules' data. Report card generation remains Module 10.
- **Shared models untouched**: `School`/`AcademicYear` Eloquent models were not added; lookups use query builder and the policy model keeps only fillable/casts, avoiding merge conflicts with other groups' files.
- **Warnings vs errors**: coverage gaps are warnings. Overlaps, duplicate grade letters, out-of-range marks, invalid min/max and missing/invalid policy fields are blocking validation errors.
- **One policy per school/year**: unique index also protects against concurrent duplicate requests; duplicate response is `422` normally and `409` as a database-race fallback.
- **Ranking scope**: rank is per section for the selected filters. If a subject filter is applied, ranking reflects performance in that filtered subject set.
- **API URL**: the frontend uses the same hardcoded local API pattern as the existing app. If the backend host/port changes, update `GRADING_API` in `frontend/src/pages/grading/gradingHelpers.js`.
- **Existing test bootstrap**: full `artisan test` needs an `APP_KEY` because of the pre-existing `ExampleTest` and `phpunit.xml`; this was not changed to avoid modifying unrelated test configuration. The grading tests run independently and pass.
