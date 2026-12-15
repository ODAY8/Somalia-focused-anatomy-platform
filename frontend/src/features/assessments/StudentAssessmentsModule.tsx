import { ClipboardCheck } from 'lucide-react';
import { Badge, Card, EmptyState, SectionHeader } from '@/components/ui';

const PLANNED_MODES = [
  '3D Pin-Test / Practical Structure Identification',
  'System-Filtered Multiple Choice Questions',
  'Clinical Vignette Correlations',
  'Lecturer Rubric & Cohort Review Workflow (FastAPI + PostgreSQL)',
] as const;

export function StudentAssessmentsModule() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Evaluation Module"
        title="Student Assessments"
        description="Dedicated assessment boundary prepared for anatomy spotter exams, practical structure identification, and formative quizzes."
        badge={<Badge variant="info">Boundary Ready</Badge>}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EmptyState
            icon={<ClipboardCheck className="h-5 w-5" />}
            title="Assessment Bank Not Connected Yet"
            description="No sample exams or mock student scores are stored in the frontend foundation. Verified question banks will connect via FastAPI once authentication and curriculum storage are provisioned."
            meta="Feature boundary: src/features/assessments · Interface: AssessmentBlueprint"
          />
        </div>

        <div className="lg:col-span-5">
          <Card className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-ink-primary">
              Prepared Assessment Formats
            </h2>
            <ul className="space-y-2">
              {PLANNED_MODES.map((mode) => (
                <li
                  key={mode}
                  className="flex items-start gap-2 text-xs text-ink-secondary"
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-medical-blue"
                    aria-hidden="true"
                  />
                  <span>{mode}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
