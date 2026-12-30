import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, Play, X } from 'lucide-react';
import type {
  AnatomyQuestionBankDatabase,
  StructuredAssessmentAttemptRecord,
  StructuredAssessmentDefinition,
  StructuredAssessmentType,
} from '../types/anatomyAssessment';
import type { AnatomyCasesDatabase } from '../types/anatomyCase';
import type { AnatomySimulationsDatabase } from '../types/anatomySimulation';
import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import {
  filterStructuredAssessments,
  resolveAssessmentQuestions,
} from '../utils/anatomyAssessmentEngine';
import {
  buildAdaptiveRecommendations,
  buildPersonalStudyPlan,
  computeStudentAnalytics,
  detectWeakTopics,
} from '../utils/anatomyAdaptiveLearning';
import { AnatomyAssessmentWorkspace } from './AnatomyAssessmentWorkspace';
import { AnatomyPerformanceDashboard } from './AnatomyPerformanceDashboard';
import { AnatomyWeakTopicsPanel } from './AnatomyWeakTopicsPanel';
import { AnatomyPersonalStudyPlan } from './AnatomyPersonalStudyPlan';

interface AnatomyAssessmentDashboardProps {
  assessments: StructuredAssessmentDefinition[];
  questionBank: AnatomyQuestionBankDatabase | null;
  casesDb: AnatomyCasesDatabase | null;
  simulationsDb: AnatomySimulationsDatabase | null;
  progress: AnatomyLearningProgress;
  onRecordAttempt: (attempt: StructuredAssessmentAttemptRecord) => void;
  onDismissRecommendation: (recommendationId: string) => void;
  onToggleStudyPlanTarget: (targetId: string) => void;
  onNavigateModule: (target: 'assessments' | 'cases' | 'simulations' | 'revision') => void;
  onClose: () => void;
}

type CentreTab = 'assessments' | 'analytics' | 'weak_topics' | 'study_plan';

export const AnatomyAssessmentDashboard: React.FC<AnatomyAssessmentDashboardProps> = React.memo(
  ({
    assessments,
    questionBank,
    casesDb,
    simulationsDb,
    progress,
    onRecordAttempt,
    onDismissRecommendation,
    onToggleStudyPlanTarget,
    onNavigateModule,
    onClose,
  }) => {
    const [tab, setTab] = useState<CentreTab>('assessments');
    const [activeAssessmentId, setActiveAssessmentId] = useState<string | null>(null);
    const [systemFilter, setSystemFilter] = useState<string>('all');
    const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
    const [typeFilter, setTypeFilter] = useState<StructuredAssessmentType | 'all'>('all');
    const [completionFilter, setCompletionFilter] = useState<'all' | 'completed' | 'not_started'>('all');

    const attempts = progress.structuredAssessmentAttempts ?? [];

    const filteredAssessments = useMemo(
      () =>
        filterStructuredAssessments(assessments, attempts, {
          system: systemFilter,
          difficulty: difficultyFilter,
          assessmentType: typeFilter,
          completion: completionFilter,
        }),
      [assessments, attempts, systemFilter, difficultyFilter, typeFilter, completionFilter]
    );

    const activeAssessment = useMemo(
      () => assessments.find((a) => a.assessmentId === activeAssessmentId) ?? null,
      [assessments, activeAssessmentId]
    );

    const activeQuestions = useMemo(
      () => resolveAssessmentQuestions(activeAssessment, questionBank),
      [activeAssessment, questionBank]
    );

    const analytics = useMemo(() => computeStudentAnalytics(progress), [progress]);
    const weakTopics = useMemo(() => detectWeakTopics(progress), [progress]);
    const recommendations = useMemo(
      () => buildAdaptiveRecommendations(progress, casesDb, simulationsDb),
      [progress, casesDb, simulationsDb]
    );
    const studyPlan = useMemo(
      () => buildPersonalStudyPlan(progress, recommendations),
      [progress, recommendations]
    );

    const handleModuleAction = (target: 'assessments' | 'cases' | 'simulations' | 'revision') => {
      if (target === 'assessments') {
        setTab('assessments');
      } else {
        onNavigateModule(target);
      }
    };

    return (
      <aside
        data-testid="anatomy-assessment-dashboard"
        aria-label="Assessment Centre & Performance Analytics"
        className="w-full md:w-[440px] max-w-full bg-slate-950/95 border-l border-slate-800 flex flex-col h-full overflow-hidden text-slate-100 shrink-0 z-20"
      >
        {/* Header */}
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/80">
          <div className="min-w-0 flex items-center gap-2">
            <Award className="h-4 w-4 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xs font-bold tracking-tight text-white truncate">
                Assessment Centre &amp; Analytics
              </h2>
              <p className="text-[10px] text-slate-400 truncate">
                {questionBank?.totalQuestions ?? 0} unified questions · Educational practice only
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-assessment-dashboard-btn"
            aria-label="Close Assessment Centre"
            onClick={onClose}
            className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        {!activeAssessment && (
          <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-900/50 text-[10px]">
            {[
              { id: 'assessments' as const, label: 'Assessments' },
              { id: 'analytics' as const, label: 'Analytics' },
              { id: 'weak_topics' as const, label: `Weak (${weakTopics.length})` },
              { id: 'study_plan' as const, label: 'Study Plan' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`asmt-centre-tab-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`py-2 font-medium transition ${
                  tab === t.id
                    ? 'text-cyan-300 border-b-2 border-cyan-400 bg-slate-900/70'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-3 space-y-3">
          {activeAssessment ? (
            <AnatomyAssessmentWorkspace
              assessment={activeAssessment}
              questions={activeQuestions}
              onCompleted={onRecordAttempt}
              onBackToCentre={() => setActiveAssessmentId(null)}
            />
          ) : tab === 'analytics' ? (
            <AnatomyPerformanceDashboard analytics={analytics} />
          ) : tab === 'weak_topics' ? (
            <AnatomyWeakTopicsPanel
              weakTopics={weakTopics}
              onNavigateAction={handleModuleAction}
            />
          ) : tab === 'study_plan' ? (
            <AnatomyPersonalStudyPlan
              plan={studyPlan}
              onDismissRecommendation={onDismissRecommendation}
              onToggleTargetCompleted={onToggleStudyPlanTarget}
              onNavigateAction={handleModuleAction}
            />
          ) : (
            <>
              <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-[10px] text-amber-100 leading-relaxed">
                <strong>Self-study practice assessments</strong> (pending clinical review). Local
                browser practice is separate from proctored formal examination and does not certify
                medical competency.
              </div>

              {/* Filter Bar */}
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  data-testid="asmt-filter-system"
                  aria-label="Filter assessments by system"
                  value={systemFilter}
                  onChange={(e) => setSystemFilter(e.target.value)}
                  className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
                >
                  <option value="all">All Systems</option>
                  <option value="multi_system">Multi-System</option>
                  <option value="cardiovascular">Cardiovascular</option>
                  <option value="respiratory">Respiratory</option>
                  <option value="musculoskeletal">Musculoskeletal</option>
                  <option value="nervous">Nervous</option>
                  <option value="digestive">Digestive</option>
                  <option value="urinary">Urinary</option>
                </select>
                <select
                  data-testid="asmt-filter-type"
                  aria-label="Filter assessments by type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as StructuredAssessmentType | 'all')}
                  className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
                >
                  <option value="all">All Types</option>
                  <option value="practice">Practice</option>
                  <option value="topic_assessment">Topic Assessment</option>
                  <option value="regional_assessment">Regional Assessment</option>
                  <option value="system_assessment">System Assessment</option>
                  <option value="comprehensive_revision">Comprehensive Revision</option>
                </select>
                <select
                  data-testid="asmt-filter-difficulty"
                  aria-label="Filter assessments by difficulty"
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value)}
                  className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
                >
                  <option value="all">All Levels</option>
                  <option value="foundational">Foundational</option>
                  <option value="intermediate">Intermediate</option>
                </select>
                <select
                  data-testid="asmt-filter-completion"
                  aria-label="Filter assessments by completion"
                  value={completionFilter}
                  onChange={(e) =>
                    setCompletionFilter(e.target.value as 'all' | 'completed' | 'not_started')
                  }
                  className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
                >
                  <option value="all">All Status</option>
                  <option value="not_started">Not Started</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {/* Assessment Cards */}
              {filteredAssessments.map((a) => {
                const lastAttempt = attempts.find((att) => att.assessmentId === a.assessmentId);
                return (
                  <div
                    key={a.assessmentId}
                    data-testid={`asmt-card-${a.assessmentId}`}
                    className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-white">{a.title}</div>
                        <div className="text-[10px] uppercase tracking-wider text-cyan-300 mt-0.5">
                          {a.assessmentType.replace('_', ' ')} · {a.difficulty}
                        </div>
                      </div>
                      {lastAttempt ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] text-emerald-200 shrink-0">
                          <CheckCircle2 className="h-2.5 w-2.5" /> {lastAttempt.accuracyPercent}%
                        </span>
                      ) : (
                        <span className="rounded-full border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[9px] text-slate-400 shrink-0">
                          Not Started
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">{a.description}</p>

                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{a.questionIds.length} questions</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> ~{a.estimatedDuration} min
                      </span>
                    </div>

                    <button
                      type="button"
                      data-testid={`start-asmt-${a.assessmentId}`}
                      onClick={() => setActiveAssessmentId(a.assessmentId)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {lastAttempt ? 'Restart Practice Assessment' : 'Start Assessment'}
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </aside>
    );
  }
);

AnatomyAssessmentDashboard.displayName = 'AnatomyAssessmentDashboard';
