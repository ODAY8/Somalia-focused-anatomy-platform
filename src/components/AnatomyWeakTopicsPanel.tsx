import React from 'react';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { WeakTopicFinding } from '../utils/anatomyAdaptiveLearning';

interface AnatomyWeakTopicsPanelProps {
  weakTopics: WeakTopicFinding[];
  onNavigateAction: (target: 'assessments' | 'cases' | 'simulations' | 'revision') => void;
}

export const AnatomyWeakTopicsPanel: React.FC<AnatomyWeakTopicsPanelProps> = React.memo(
  ({ weakTopics, onNavigateAction }) => {
    return (
      <div
        data-testid="anatomy-weak-topics-panel"
        className="space-y-2.5 text-xs text-slate-200"
      >
        <div className="rounded-md border border-slate-800 bg-slate-900/60 p-2 text-[10px] text-slate-400 leading-relaxed">
          Weak-topic detection uses transparent educational rules (at least 2 attempts with
          repeated errors or accuracy below 65%). A single missed question never flags a topic as
          weak, and results do not imply any medical or cognitive condition.
        </div>

        {weakTopics.length === 0 ? (
          <div
            data-testid="weak-topics-empty-notice"
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2 text-emerald-100 text-[11px]"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              No weak topics currently detected from your recorded attempts. Complete more practice
              assessments to refine targeted recommendations.
            </span>
          </div>
        ) : (
          weakTopics.map((wt) => (
            <div
              key={wt.topicId}
              data-testid={`weak-topic-card-${wt.anatomicalSystem}`}
              className="rounded-lg border border-amber-500/30 bg-slate-900/80 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white inline-flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-400" />
                  {wt.topicLabel}
                </span>
                <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-200">
                  {wt.accuracyPercent}% ({wt.attemptsCount} attempts)
                </span>
              </div>
              <p className="text-[11px] text-slate-300">{wt.evidenceReason}</p>
              <p className="text-[10px] text-slate-400">{wt.suggestedActivity}</p>
              <button
                type="button"
                onClick={() => onNavigateAction('assessments')}
                className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-medium text-cyan-100 hover:bg-cyan-500/25"
              >
                Practice {wt.topicLabel} <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ))
        )}
      </div>
    );
  }
);

AnatomyWeakTopicsPanel.displayName = 'AnatomyWeakTopicsPanel';
