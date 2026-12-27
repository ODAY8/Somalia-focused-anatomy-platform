import React from 'react';
import { Calendar, CheckSquare, Sparkles, Square, X } from 'lucide-react';
import type { PersonalStudyPlan } from '../utils/anatomyAdaptiveLearning';

interface AnatomyPersonalStudyPlanProps {
  plan: PersonalStudyPlan;
  onDismissRecommendation: (recommendationId: string) => void;
  onToggleTargetCompleted: (targetId: string) => void;
  onNavigateAction: (target: 'assessments' | 'cases' | 'simulations' | 'revision') => void;
}

export const AnatomyPersonalStudyPlan: React.FC<AnatomyPersonalStudyPlanProps> = React.memo(
  ({ plan, onDismissRecommendation, onToggleTargetCompleted, onNavigateAction }) => {
    return (
      <div
        data-testid="anatomy-personal-study-plan"
        className="space-y-3 text-xs text-slate-200"
      >
        <div className="rounded-md border border-slate-800 bg-slate-900/60 p-2 text-[10px] text-slate-400 leading-relaxed">
          Personalized self-study suggestions generated transparently from your local learning
          history. Dismiss any suggestion at any time; spaced-repetition schedules remain untouched.
        </div>

        {/* Daily Study Suggestions */}
        <div className="space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-cyan-400" /> Today&apos;s Study Suggestions (Max 3)
          </div>
          {plan.dailySuggestions.length === 0 ? (
            <div
              data-testid="study-plan-no-suggestions"
              className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-[11px] italic text-slate-400"
            >
              No active recommendations right now. Explore any assessment, case, or simulation to
              continue studying.
            </div>
          ) : (
            plan.dailySuggestions.map((rec) => (
              <div
                key={rec.recommendationId}
                data-testid={`study-rec-${rec.recommendationId}`}
                className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-white">{rec.title}</div>
                  <button
                    type="button"
                    data-testid={`dismiss-rec-${rec.recommendationId}`}
                    aria-label={`Dismiss recommendation: ${rec.title}`}
                    onClick={() => onDismissRecommendation(rec.recommendationId)}
                    className="rounded border border-slate-700 bg-slate-950 p-0.5 text-slate-400 hover:text-white shrink-0"
                    title="Dismiss recommendation"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  <strong>Why:</strong> {rec.reason}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateAction(rec.actionTarget)}
                  className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-medium text-cyan-100 hover:bg-cyan-500/25"
                >
                  {rec.actionLabel}
                </button>
              </div>
            ))
          )}
        </div>

        {/* Weekly Learning Targets */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
            <Calendar className="h-3 w-3 text-cyan-400" /> Weekly Learning Targets
          </div>
          <div className="space-y-1.5">
            {plan.weeklyTargets.map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`weekly-target-${t.id}`}
                onClick={() => onToggleTargetCompleted(t.id)}
                className="w-full flex items-center gap-2 rounded border border-slate-800 bg-slate-950/70 px-2 py-1.5 text-left text-[11px] hover:border-slate-700"
              >
                {t.completed ? (
                  <CheckSquare className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Square className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                )}
                <span className={t.completed ? 'line-through text-slate-400' : 'text-slate-200'}>
                  {t.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }
);

AnatomyPersonalStudyPlan.displayName = 'AnatomyPersonalStudyPlan';
