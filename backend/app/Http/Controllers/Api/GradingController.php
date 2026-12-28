<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GradingPolicy;
use App\Services\GradingService;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Throwable;

class GradingController extends Controller
{
    public function __construct(private readonly GradingService $gradingService) {}

    /**
     * GET /api/v1/group3/grading-policies
     */
    public function index(): JsonResponse
    {
        try {
            $policies = GradingPolicy::query()->orderByDesc('id')->get();
            $lookups = $this->lookups();
        } catch (Throwable $exception) {
            return $this->databaseError($exception, 'load');
        }

        $data = $policies
            ->map(fn (GradingPolicy $policy): array => $this->serializePolicy($policy, $lookups))
            ->values()
            ->all();

        return response()->json([
            'success' => true,
            'data' => $data,
            'meta' => [
                'total' => count($data),
            ],
        ]);
    }

    /**
     * GET /api/v1/group3/grading-policies/options
     *
     * Lookup lists used by the frontend selects and result filters.
     */
    public function options(): JsonResponse
    {
        try {
            $schools = DB::table('schools')
                ->orderBy('name')
                ->get(['id', 'name', 'code'])
                ->map(fn ($school): array => [
                    'id' => (int) $school->id,
                    'name' => $school->name,
                    'code' => $school->code,
                ])
                ->values();

            $academicYears = DB::table('academic_years')
                ->orderByDesc('is_active')
                ->orderBy('name')
                ->get(['id', 'school_id', 'name', 'is_active'])
                ->map(fn ($year): array => [
                    'id' => (int) $year->id,
                    'school_id' => (int) $year->school_id,
                    'name' => $year->name,
                    'is_active' => (bool) $year->is_active,
                ])
                ->values();

            $terms = DB::table('terms')
                ->orderBy('name')
                ->get(['id', 'academic_year_id', 'name', 'is_active'])
                ->map(fn ($term): array => [
                    'id' => (int) $term->id,
                    'academic_year_id' => (int) $term->academic_year_id,
                    'name' => $term->name,
                    'is_active' => (bool) $term->is_active,
                ])
                ->values();

            $sections = DB::table('sections')
                ->orderBy('grade_level')
                ->orderBy('name')
                ->get(['id', 'school_id', 'grade_level', 'name'])
                ->map(fn ($section): array => [
                    'id' => (int) $section->id,
                    'school_id' => (int) $section->school_id,
                    'grade_level' => $section->grade_level,
                    'name' => $section->name,
                ])
                ->values();

            $subjects = DB::table('subjects')
                ->orderBy('name')
                ->get(['id', 'school_id', 'name', 'code', 'grade_level'])
                ->map(fn ($subject): array => [
                    'id' => (int) $subject->id,
                    'school_id' => (int) $subject->school_id,
                    'name' => $subject->name,
                    'code' => $subject->code,
                    'grade_level' => $subject->grade_level,
                ])
                ->values();
        } catch (Throwable $exception) {
            return $this->databaseError($exception, 'load lookup options for');
        }

        return response()->json([
            'success' => true,
            'data' => [
                'schools' => $schools,
                'academic_years' => $academicYears,
                'terms' => $terms,
                'sections' => $sections,
                'subjects' => $subjects,
            ],
        ]);
    }

    /**
     * POST /api/v1/group3/grading-policies
     */
    public function store(Request $request): JsonResponse
    {
        [$validated, $errorResponse] = $this->validatePayload($request);

        if ($errorResponse !== null) {
            return $errorResponse;
        }

        try {
            $policy = GradingPolicy::query()->create($this->policyAttributes($validated));
            $policy->refresh();
            $lookups = $this->lookups();
        } catch (QueryException $exception) {
            if ($this->isDuplicatePolicyException($exception)) {
                return $this->duplicatePolicyResponse();
            }

            return $this->databaseError($exception, 'save');
        } catch (Throwable $exception) {
            return $this->databaseError($exception, 'save');
        }

        return response()->json([
            'success' => true,
            'message' => 'Grading policy created successfully.',
            'data' => $this->serializePolicy($policy, $lookups),
            'warnings' => $this->gradingService->coverageWarnings($policy->grade_scales ?? []),
        ], 201);
    }

    /**
     * GET /api/v1/group3/grading-policies/{id}
     */
    public function show($id): JsonResponse
    {
        try {
            $policy = GradingPolicy::query()->find($id);
            $lookups = $this->lookups();
        } catch (Throwable $exception) {
            return $this->databaseError($exception, 'load');
        }

        if (! $policy) {
            return $this->notFoundResponse();
        }

        return response()->json([
            'success' => true,
            'data' => $this->serializePolicy($policy, $lookups),
            'warnings' => $this->gradingService->coverageWarnings($policy->grade_scales ?? []),
        ]);
    }

    /**
     * PUT /api/v1/group3/grading-policies/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        try {
            $policy = GradingPolicy::query()->find($id);
        } catch (Throwable $exception) {
            return $this->databaseError($exception, 'load');
        }

        if (! $policy) {
            return $this->notFoundResponse();
        }

        [$validated, $errorResponse] = $this->validatePayload($request, $policy);

        if ($errorResponse !== null) {
            return $errorResponse;
        }

        try {
            $policy->fill($this->policyAttributes($validated));
            $policy->save();
            $policy->refresh();
            $lookups = $this->lookups();
        } catch (QueryException $exception) {
            if ($this->isDuplicatePolicyException($exception)) {
                return $this->duplicatePolicyResponse();
            }

            return $this->databaseError($exception, 'update');
        } catch (Throwable $exception) {
            return $this->databaseError($exception, 'update');
        }

        return response()->json([
            'success' => true,
            'message' => 'Grading policy updated successfully.',
            'data' => $this->serializePolicy($policy, $lookups),
            'warnings' => $this->gradingService->coverageWarnings($policy->grade_scales ?? []),
        ]);
    }

    /**
     * DELETE /api/v1/group3/grading-policies/{id}
     */
    public function destroy($id): JsonResponse
    {
        try {
            $policy = GradingPolicy::query()->find($id);

            if (! $policy) {
                return $this->notFoundResponse();
            }

            $policy->delete();
        } catch (Throwable $exception) {
            return $this->databaseError($exception, 'delete');
        }

        return response()->json([
            'success' => true,
            'message' => 'Grading policy deleted successfully.',
        ]);
    }

    /**
     * POST /api/v1/group3/grading-policies/{id}/calculate
     *
     * Optional filters: term_id, section_id, subject_id.
     */
    public function calculate(Request $request, $id): JsonResponse
    {
        try {
            $policy = GradingPolicy::query()->find($id);
        } catch (Throwable $exception) {
            return $this->databaseError($exception, 'load');
        }

        if (! $policy) {
            return $this->notFoundResponse();
        }

        $validator = Validator::make($request->all(), [
            'term_id' => [
                'nullable',
                'integer',
                Rule::exists('terms', 'id')->where(
                    fn ($query) => $query->where('academic_year_id', $policy->academic_year_id)
                ),
            ],
            'section_id' => [
                'nullable',
                'integer',
                Rule::exists('sections', 'id')->where(
                    fn ($query) => $query->where('school_id', $policy->school_id)
                ),
            ],
            'subject_id' => [
                'nullable',
                'integer',
                Rule::exists('subjects', 'id')->where(
                    fn ($query) => $query->where('school_id', $policy->school_id)
                ),
            ],
        ]);

        if ($validator->fails()) {
            return $this->validationErrorResponse($validator);
        }

        try {
            $result = $this->gradingService->calculate($policy, $validator->validated());
            $lookups = $this->lookups();
        } catch (Throwable $exception) {
            return $this->databaseError($exception, 'calculate');
        }

        return response()->json([
            'success' => true,
            'data' => array_merge(
                ['policy' => $this->serializePolicy($policy, $lookups)],
                $result
            ),
        ]);
    }

    /**
     * Validate create/update payloads and return [validatedData, errorResponse].
     *
     * @return array{0: array<string, mixed>|null, 1: JsonResponse|null}
     */
    private function validatePayload(Request $request, ?GradingPolicy $existingPolicy = null): array
    {
        $schoolId = $request->input('school_id');

        $validator = Validator::make($request->all(), [
            'school_id' => ['required', 'integer', 'exists:schools,id'],
            'academic_year_id' => [
                'required',
                'integer',
                Rule::exists('academic_years', 'id')->where(
                    fn ($query) => $query->where('school_id', $schoolId)
                ),
            ],
            'min_passing_mark' => ['required', 'numeric', 'between:0,100', 'decimal:0,2'],
            'enable_ranking' => ['required', 'boolean'],
            'grade_scales' => ['required', 'array', 'min:1', 'max:20'],
            'grade_scales.*' => ['required', 'array'],
            'grade_scales.*.grade' => ['required', 'string', 'max:10'],
            'grade_scales.*.min_mark' => ['required', 'numeric', 'between:0,100', 'decimal:0,2'],
            'grade_scales.*.max_mark' => ['required', 'numeric', 'between:0,100', 'decimal:0,2'],
        ], [
            'academic_year_id.exists' => 'The selected academic year does not belong to the selected school.',
        ]);

        $validator->after(function ($validator) use ($request, $existingPolicy): void {
            $errorKeys = array_keys($validator->errors()->messages());

            $hasGradeScaleFieldError = collect($errorKeys)->contains(
                fn (string $key): bool => $key === 'grade_scales' || str_starts_with($key, 'grade_scales.')
            );

            if (! $hasGradeScaleFieldError) {
                $scaleResult = $this->gradingService->validateGradeScales(
                    (array) $request->input('grade_scales', [])
                );

                foreach ($scaleResult['errors'] as $error) {
                    $validator->errors()->add('grade_scales', $error);
                }
            }

            if (
                ! $validator->errors()->has('school_id')
                && ! $validator->errors()->has('academic_year_id')
                && $request->filled('school_id')
                && $request->filled('academic_year_id')
            ) {
                $duplicateQuery = GradingPolicy::query()
                    ->where('school_id', (int) $request->input('school_id'))
                    ->where('academic_year_id', (int) $request->input('academic_year_id'));

                if ($existingPolicy !== null) {
                    $duplicateQuery->whereKeyNot($existingPolicy->getKey());
                }

                if ($duplicateQuery->exists()) {
                    $validator->errors()->add(
                        'academic_year_id',
                        'A grading policy already exists for the selected school and academic year.'
                    );
                }
            }
        });

        if ($validator->fails()) {
            return [null, $this->validationErrorResponse($validator)];
        }

        return [$validator->validated(), null];
    }

    /**
     * Convert validated request data into model attributes.
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function policyAttributes(array $validated): array
    {
        $scaleResult = $this->gradingService->validateGradeScales($validated['grade_scales']);

        return [
            'school_id' => (int) $validated['school_id'],
            'academic_year_id' => (int) $validated['academic_year_id'],
            'min_passing_mark' => round((float) $validated['min_passing_mark'], 2),
            'enable_ranking' => filter_var($validated['enable_ranking'], FILTER_VALIDATE_BOOLEAN),
            'grade_scales' => $scaleResult['scales'],
        ];
    }

    /**
     * Build the API representation of a grading policy.
     *
     * @param  array{schools: array<int, string>, years: array<int, string>}|null  $lookups
     * @return array<string, mixed>
     */
    private function serializePolicy(GradingPolicy $policy, ?array $lookups = null): array
    {
        $lookups ??= $this->lookups();

        return [
            'id' => (int) $policy->id,
            'school_id' => (int) $policy->school_id,
            'school_name' => $lookups['schools'][$policy->school_id] ?? null,
            'academic_year_id' => (int) $policy->academic_year_id,
            'academic_year_name' => $lookups['years'][$policy->academic_year_id] ?? null,
            'min_passing_mark' => (float) $policy->min_passing_mark,
            'enable_ranking' => (bool) $policy->enable_ranking,
            'grade_scales' => $this->gradingService->normalizeScales($policy->grade_scales ?? []),
            'created_at' => $policy->created_at?->toISOString(),
            'updated_at' => $policy->updated_at?->toISOString(),
        ];
    }

    /**
     * Load school and academic-year names used in policy responses.
     *
     * @return array{schools: array<int, string>, years: array<int, string>}
     */
    private function lookups(): array
    {
        return [
            'schools' => DB::table('schools')->pluck('name', 'id')->all(),
            'years' => DB::table('academic_years')->pluck('name', 'id')->all(),
        ];
    }

    private function validationErrorResponse($validator): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $validator->errors()->first() ?: 'Validation failed.',
            'errors' => $validator->errors(),
        ], 422);
    }

    private function notFoundResponse(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Grading policy not found.',
        ], 404);
    }

    private function duplicatePolicyResponse(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'A grading policy already exists for the selected school and academic year.',
            'errors' => [
                'academic_year_id' => [
                    'A grading policy already exists for the selected school and academic year.',
                ],
            ],
        ], 409);
    }

    private function isDuplicatePolicyException(QueryException $exception): bool
    {
        return (string) $exception->getCode() === '23000'
            && str_contains($exception->getMessage(), 'grading_policies_school_academic_year_unique');
    }

    private function databaseError(Throwable $exception, string $action): JsonResponse
    {
        Log::error("Grading policy {$action} failed.", [
            'exception' => $exception,
        ]);

        return response()->json([
            'success' => false,
            'message' => "Unable to {$action} grading policy due to a database error.",
        ], 500);
    }
}
