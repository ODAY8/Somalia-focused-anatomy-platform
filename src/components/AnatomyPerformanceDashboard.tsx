import React from 'react';
import { BarChart3, BookOpen, TrendingUp } from 'lucide-react';
import type { StudentAnalyticsSummary } from '../utils/anatomyAdaptiveLearning';

interface AnatomyPerformanceDashboardProps {
  analytics: StudentAnalyticsSummary;
}

export const AnatomyPerformanceDashboard: React.FC<AnatomyPerformanceDashboardProps> = React.memo(
  ({ analytics }) => {
    return (
      <div
        data-testid="anatomy-performance-dashboard"
        className="space-y-3 text-xs text-slate-200"
      >
        <div className="rounded-md border border-slate-800 bg-slate-900/60 p-2 text-[10px] text-slate-400">
          Cumulative educational activity metrics based strictly on your recorded local sessions.
          Missing historical data is never fabricated.
        </div>

        {/* Cumulative KPIs */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
            <div className="text-[10px] text-slate-400">Assessments Completed</div>
            <div className="text-base font-bold text-cyan-300" data-testid="perf-assessments-count">
              {analytics.assessmentsCompletedCount}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
            <div className="text-[10px] text-slate-400">Cumulative Accuracy</div>
            <div className="text-base font-bold text-emerald-300">
              {analytics.cumulativeAccuracyPercent !== null
                ? `${analytics.cumulativeAccuracyPercent}%`
                : 'No data yet'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
            <div className="text-[10px] text-slate-400">Questions Attempted</div>
            <div className="text-base font-bold text-slate-100">
              {analytics.totalQuestionsAttempted}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
            <div className="text-[10px] text-slate-400">Study Sessions</div>
            <div className="text-base font-bold text-slate-100">{analytics.studySessionsCount}</div>
          </div>
        </div>

        {/* Activity Breakdown */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
            <BookOpen className="h-3 w-3 text-cyan-400" /> Cross-Platform Learning Activity
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <div className="flex justify-between rounded border border-slate-800 bg-slate-950/70 px-2 py-1">
              <span className="text-slate-400">Curriculum Lessons</span>
              <span className="font-semibold">{analytics.lessonsCompletedCount}</span>
            </div>
            <div className="flex justify-between rounded border border-slate-800 bg-slate-950/70 px-2 py-1">
              <span className="text-slate-400">Dissection Lessons</span>
              <span className="font-semibold">{analytics.dissectionLessonsCompletedCount}</span>
            </div>
            <div className="flex justify-between rounded border border-slate-800 bg-slate-950/70 px-2 py-1">
              <span className="text-slate-400">Simulations Done</span>
              <span className="font-semibold">{analytics.simulationsCompletedCount}</span>
            </div>
            <div className="flex justify-between rounded border border-slate-800 bg-slate-950/70 px-2 py-1">
              <span className="text-slate-400">Cases Explored</span>
              <span className="font-semibold">{analytics.casesExploredCount}</span>
            </div>
          </div>
        </div>

        {/* Historical Trend (Shown ONLY when real attempts exist!) */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
            <TrendingUp className="h-3 w-3 text-cyan-400" /> Accuracy Over Time (Recorded Attempts)
          </div>
          {analytics.historicalTrend.length === 0 ? (
            <div
              data-testid="perf-no-history-notice"
              className="text-[11px] italic text-slate-400"
            >
              No historical assessment attempts recorded yet. Complete an assessment to begin
              tracking accuracy trends.
            </div>
          ) : (
            <div className="flex items-end gap-2 h-24 pt-2">
              {analytics.historicalTrend.map((pt, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[9px] text-cyan-200">{pt.accuracyPercent}%</span>
                  <div
                    className="w-full max-w-[28px] rounded-t bg-cyan-500/70 border border-cyan-400/50"
                    style={{ height: `${Math.max(8, pt.accuracyPercent)}%` }}
                  />
                  <span className="text-[9px] text-slate-400">{pt.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* System-Level Performance */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
            <BarChart3 className="h-3 w-3 text-cyan-400" /> System-Level Performance
          </div>
          {analytics.systemPerformance.length === 0 ? (
            <div className="text-[11px] italic text-slate-400">
              Complete an assessment to view system-level accuracy breakdowns.
            </div>
          ) : (
            analytics.systemPerformance.map((sp) => (
              <div key={sp.system} className="space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="capitalize text-slate-200">{sp.system}</span>
                  <span className="text-slate-400">
                    {sp.correct}/{sp.attempts} ({sp.accuracyPercent}%)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-emerald-400" style={{ width: `${sp.accuracyPercent}%` }} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }
);

AnatomyPerformanceDashboard.displayName = 'AnatomyPerformanceDashboard';
