import React from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  BookMarked,
  Brain,
  Compass,
  FileText,
  Layers,
  Moon,
  Sun,
} from 'lucide-react';
import type { Gender } from '../types/anatomy';
import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import { useTheme } from '../contexts/ThemeContext';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';

interface HomeDashboardProps {
  gender: Gender;
  progress: AnatomyLearningProgress;
  userDisplayName: string | null;
  userRole: string | null;
  isOnline: boolean;
  onLaunchAtlas: (selectedGender: Gender) => void;
  onOpenLearnTab: (tab: 'curriculum' | 'dissection' | 'simulations' | 'revision') => void;
  onOpenAssessTab: (tab: 'assessments' | 'exam' | 'cases') => void;
  onOpenProfile: () => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = React.memo(
  ({
    gender,
    progress,
    userDisplayName,
    userRole,
    isOnline,
    onLaunchAtlas,
    onOpenLearnTab,
    onOpenAssessTab,
    onOpenProfile,
  }) => {
    const { resolvedTheme, toggleTheme } = useTheme();
    const exploredCount = progress.exploredConceptIds?.length ?? 0;
    const completedLessons = progress.completedLessonIds?.length ?? 0;
    const assessmentsCompleted =
      (progress.structuredAssessmentAttempts?.length ?? 0) +
      (progress.examHistory?.length ?? 0);

    return (
      <div
        data-testid="home-dashboard"
        className="h-full w-full overflow-y-auto bg-[var(--bg-app)] text-[var(--text-primary)] pb-20 lg:pb-8"
      >
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
          {/* Top Header */}
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge tone="info">Virtual Anatomy Lab</Badge>
                <Badge tone={isOnline ? 'success' : 'warning'}>
                  {isOnline ? 'Online' : 'Offline Ready'}
                </Badge>
                {userRole && <Badge tone="neutral">{userRole.replace('_', ' ')}</Badge>}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {userDisplayName
                  ? `Welcome back, ${userDisplayName}`
                  : '3D Human Anatomy Learning Platform'}
              </h1>
              <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
                Explore individually selectable male and female 3D anatomical structures, guided
                dissection pathways, physiological simulations, and evidence-backed assessments.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="md"
                onClick={toggleTheme}
                aria-label="Toggle Light or Dark theme"
                className="lg:hidden"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-sky-600" />
                )}
                <span>{resolvedTheme === 'dark' ? 'Light' : 'Dark'}</span>
              </Button>
              <Button variant="secondary" size="md" onClick={onOpenProfile}>
                {userDisplayName ? 'Account & Sync' : 'Sign In / Profile'}
              </Button>
            </div>
          </header>

          {/* Primary Action Hero Card */}
          <Card elevated className="p-5 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2 max-w-xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  <Compass className="h-4 w-4" />
                  Interactive 3D Clinical Atlas
                </div>
                <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
                  Launch the 3D Anatomy Explorer
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Inspect skeletal, muscular (659 structures), visceral, nervous, and vascular
                  systems with sectional clipping planes and anatomical relationship mapping.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <Button
                  variant={gender === 'male' ? 'primary' : 'secondary'}
                  size="touch"
                  data-testid="home-launch-male-btn"
                  onClick={() => onLaunchAtlas('male')}
                >
                  Explore Male Atlas
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  variant={gender === 'female' ? 'primary' : 'secondary'}
                  size="touch"
                  data-testid="home-launch-female-btn"
                  onClick={() => onLaunchAtlas('female')}
                >
                  Explore Female Atlas
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>

          {/* Honest Local Study Progress Summary */}
          <section aria-label="Study Progress Summary" className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <Card className="p-4">
              <div className="text-xs font-medium text-[var(--text-muted)]">Structures Explored</div>
              <div className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{exploredCount}</div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">Recorded locally in IndexedDB</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-medium text-[var(--text-muted)]">Lessons Completed</div>
              <div className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{completedLessons}</div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">Across structured pathways</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-medium text-[var(--text-muted)]">Assessments Taken</div>
              <div className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                {assessmentsCompleted}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">Educational self-assessment</div>
            </Card>
          </section>

          {/* Organized Learning & Assessment Pathways */}
          <section aria-label="Study Workspaces" className="space-y-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Learning &amp; Assessment Workspaces
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <Card className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <BookMarked className="h-4 w-4 text-[var(--accent-primary)]" />
                    Structured Curriculum
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Follow 9 anatomical pathways organised into courses, modules, and interactive
                    3D-linked lessons.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onOpenLearnTab('curriculum')}>
                  Open Curriculum
                </Button>
              </Card>

              <Card className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
                    Guided Dissection
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Explore 8 anatomical regions step-by-step with progressive layer controls and
                    structure identification.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onOpenLearnTab('dissection')}>
                  Start Dissection
                </Button>
              </Card>

              <Card className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
                    Body-System Simulations
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Interact with educational cardiovascular, respiratory, nervous, digestive,
                    urinary, and musculoskeletal models.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onOpenLearnTab('simulations')}>
                  Open Simulations
                </Button>
              </Card>

              <Card className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <Brain className="h-4 w-4 text-[var(--accent-primary)]" />
                    Spaced Repetition Revision
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Review previously studied anatomical structures on a deterministic local
                    spaced-repetition schedule.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onOpenLearnTab('revision')}>
                  Start Revision
                </Button>
              </Card>

              <Card className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <Award className="h-4 w-4 text-[var(--accent-primary)]" />
                    Assessments &amp; 3D Exams
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Test recall with blindfolded 3D identification exams, structured quizzes,
                    weak-topic insights, and study plans.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onOpenAssessTab('assessments')}>
                  Open Assessments
                </Button>
              </Card>

              <Card className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <FileText className="h-4 w-4 text-[var(--accent-primary)]" />
                    Clinical Case Scenarios
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Apply anatomical knowledge to 12 fictional educational scenarios linked to 3D
                    structures and simulations.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onOpenAssessTab('cases')}>
                  Explore Cases
                </Button>
              </Card>
            </div>
          </section>
        </div>
      </div>
    );
  }
);

HomeDashboard.displayName = 'HomeDashboard';
