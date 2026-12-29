<?php

namespace Tests\Unit;

use App\Services\GradingService;
use PHPUnit\Framework\TestCase;

class GradingServiceTest extends TestCase
{
    private GradingService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new GradingService;
    }

    public function test_valid_scales_are_sorted_and_normalized(): void
    {
        $result = $this->service->validateGradeScales([
            ['grade' => 'f', 'min_mark' => 0, 'max_mark' => 49.99],
            ['grade' => 'a', 'min_mark' => 90, 'max_mark' => 100],
            ['grade' => 'c', 'min_mark' => 60, 'max_mark' => 79.99],
            ['grade' => 'b', 'min_mark' => 80, 'max_mark' => 89.99],
            ['grade' => 'd', 'min_mark' => 50, 'max_mark' => 59.99],
        ]);

        $this->assertTrue($result['valid']);
        $this->assertSame([], $result['errors']);
        $this->assertSame(['A', 'B', 'C', 'D', 'F'], array_column($result['scales'], 'grade'));
    }

    public function test_overlapping_ranges_are_rejected(): void
    {
        $result = $this->service->validateGradeScales([
            ['grade' => 'A', 'min_mark' => 85, 'max_mark' => 100],
            ['grade' => 'B', 'min_mark' => 80, 'max_mark' => 90],
        ]);

        $this->assertFalse($result['valid']);
        $this->assertStringContainsString('overlap', $result['errors'][0]);
    }

    public function test_duplicate_grade_letters_are_rejected_case_insensitively(): void
    {
        $result = $this->service->validateGradeScales([
            ['grade' => 'A', 'min_mark' => 90, 'max_mark' => 100],
            ['grade' => 'a', 'min_mark' => 0, 'max_mark' => 89.99],
        ]);

        $this->assertFalse($result['valid']);
        $this->assertStringContainsString('duplicated', implode(' ', $result['errors']));
    }

    public function test_invalid_ranges_are_rejected(): void
    {
        $result = $this->service->validateGradeScales([
            ['grade' => 'A', 'min_mark' => 90, 'max_mark' => 80],
            ['grade' => 'B', 'min_mark' => -5, 'max_mark' => 105],
        ]);

        $this->assertFalse($result['valid']);
        $this->assertStringContainsString('minimum mark cannot be greater', implode(' ', $result['errors']));
        $this->assertStringContainsString('between 0 and 100', implode(' ', $result['errors']));
    }

    public function test_coverage_warnings_report_missing_ranges(): void
    {
        $warnings = $this->service->coverageWarnings([
            ['grade' => 'A', 'min_mark' => 90, 'max_mark' => 100],
            ['grade' => 'F', 'min_mark' => 0, 'max_mark' => 49],
        ]);

        $this->assertStringContainsString('49.01-89.99', implode(' ', $warnings));
    }

    public function test_complete_scales_have_no_coverage_warnings(): void
    {
        $warnings = $this->service->coverageWarnings([
            ['grade' => 'A', 'min_mark' => 90, 'max_mark' => 100],
            ['grade' => 'B', 'min_mark' => 80, 'max_mark' => 89.99],
            ['grade' => 'C', 'min_mark' => 60, 'max_mark' => 79.99],
            ['grade' => 'D', 'min_mark' => 50, 'max_mark' => 59.99],
            ['grade' => 'F', 'min_mark' => 0, 'max_mark' => 49.99],
        ]);

        $this->assertSame([], $warnings);
    }

    public function test_resolve_grade_uses_inclusive_boundaries(): void
    {
        $scales = [
            ['grade' => 'A', 'min_mark' => 90, 'max_mark' => 100],
            ['grade' => 'B', 'min_mark' => 80, 'max_mark' => 89.99],
            ['grade' => 'C', 'min_mark' => 60, 'max_mark' => 79.99],
            ['grade' => 'D', 'min_mark' => 50, 'max_mark' => 59.99],
            ['grade' => 'F', 'min_mark' => 0, 'max_mark' => 49.99],
        ];

        $this->assertSame('A', $this->service->resolveGrade(90, $scales));
        $this->assertSame('B', $this->service->resolveGrade(89.99, $scales));
        $this->assertSame('D', $this->service->resolveGrade(50, $scales));
        $this->assertSame('F', $this->service->resolveGrade(0, $scales));
        $this->assertSame('F', $this->service->resolveGrade(49.99, $scales));
        $this->assertNull($this->service->resolveGrade(100.01, $scales));
    }
}
