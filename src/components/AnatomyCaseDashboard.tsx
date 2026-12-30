import React, { useMemo, useState } from 'react';
import { BookOpenCheck, CheckCircle2, Clock, FileText, Search, X } from 'lucide-react';
import type {
  AnatomyCaseDefinition,
  AnatomyCasesDatabase,
  CaseDifficulty,
  CaseProgressRecord,
  CaseSystemId,
} from '../types/anatomyCase';
import {
  filterCases,
  getCaseCompletionState,
  type CaseCompletionFilter,
} from '../utils/anatomyCaseEngine';

interface AnatomyCaseDashboardProps {
  casesDb: AnatomyCasesDatabase | null;
  caseProgressById: Record<string, CaseProgressRecord>;
  onOpenCase: (caseDef: AnatomyCaseDefinition) => void;
  onClose: () => void;
}

export const AnatomyCaseDashboard: React.FC<AnatomyCaseDashboardProps> = React.memo(
  ({ casesDb, caseProgressById, onOpenCase, onClose }) => {
    const [systemFilter, setSystemFilter] = useState<CaseSystemId | 'all'>('all');
    const [difficultyFilter, setDifficultyFilter] = useState<CaseDifficulty | 'all'>('all');
    const [completionFilter, setCompletionFilter] = useState<CaseCompletionFilter>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');

    const filteredCases = useMemo(() => {
      if (!casesDb) return [];
      return filterCases(casesDb.cases, caseProgressById, {
        system: systemFilter,
        difficulty: difficultyFilter,
        completion: completionFilter,
        searchQuery,
      });
    }, [casesDb, caseProgressById, systemFilter, difficultyFilter, completionFilter, searchQuery]);

    if (!casesDb) return null;

    return (
      <aside
        data-testid="anatomy-case-dashboard"
        aria-label="Educational Case Library"
        className="w-full md:w-[420px] max-w-full bg-slate-950/95 border-l border-slate-800 flex flex-col h-full overflow-hidden text-slate-100 shrink-0 z-20"
      >
        {/* Header */}
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/80">
          <div className="min-w-0 flex items-center gap-2">
            <FileText className="h-4 w-4 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xs font-bold tracking-tight text-white truncate">
                Educational Case Library
              </h2>
              <p className="text-[10px] text-slate-400 truncate">
                {casesDb.totalCases} fictional scenarios · Educational activity only
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-case-dashboard-btn"
            aria-label="Close Case Library"
            onClick={onClose}
            className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Filters & Search */}
        <div className="p-3 border-b border-slate-800 space-y-2 bg-slate-900/40">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              data-testid="case-search-input"
              aria-label="Search educational cases"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cases by topic or objective…"
              className="w-full rounded-md border border-slate-700 bg-slate-950 pl-8 pr-2.5 py-1.5 text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <select
              data-testid="case-filter-system"
              aria-label="Filter by anatomical system"
              value={systemFilter}
              onChange={(e) => setSystemFilter(e.target.value as CaseSystemId | 'all')}
              className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
            >
              <option value="all">All Systems</option>
              <option value="respiratory">Respiratory</option>
              <option value="cardiovascular">Cardiovascular</option>
              <option value="nervous">Nervous</option>
              <option value="musculoskeletal">Musculoskeletal</option>
              <option value="digestive">Digestive</option>
              <option value="urinary">Urinary</option>
            </select>

            <select
              data-testid="case-filter-difficulty"
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as CaseDifficulty | 'all')}
              className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
            >
              <option value="all">All Levels</option>
              <option value="foundational">Foundational</option>
              <option value="intermediate">Intermediate</option>
              <option value="applied">Applied</option>
            </select>

            <select
              data-testid="case-filter-completion"
              aria-label="Filter by completion status"
              value={completionFilter}
              onChange={(e) => setCompletionFilter(e.target.value as CaseCompletionFilter)}
              className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
            >
              <option value="all">All Status</option>
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        {/* Case Cards */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-3 space-y-2.5">
          <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-[10px] text-amber-100 leading-relaxed">
            <strong>Fictional educational cases only</strong> (pending clinical review). Not a
            diagnostic, treatment, or clinical competency platform.
          </div>

          {filteredCases.length === 0 ? (
            <div
              data-testid="case-empty-filter-notice"
              className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-[11px] italic text-slate-400"
            >
              No educational cases match the current filters.
            </div>
          ) : (
            filteredCases.map((c) => {
              const prog = caseProgressById[c.caseId];
              const status = getCaseCompletionState(prog);
              const doneSections = prog?.completedSectionIds.length ?? 0;

              return (
                <div
                  key={c.caseId}
                  data-testid={`case-card-${c.caseId}`}
                  className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-white">{c.title}</div>
                      <div className="text-[10px] uppercase tracking-wider text-cyan-300 mt-0.5">
                        {c.anatomicalSystem} · {c.difficulty} · {c.genderAvailability} model
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[9px] text-slate-300 shrink-0">
                      {status === 'completed' && <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400" />}
                      {status === 'completed'
                        ? 'Completed'
                        : status === 'in_progress'
                          ? `${doneSections}/${c.caseSections.length}`
                          : 'Not Started'}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">{c.shortDescription}</p>

                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> ~{c.estimatedMinutes} min activity
                    </span>
                    <span>Pending clinical review</span>
                  </div>

                  <button
                    type="button"
                    data-testid={`open-case-${c.caseId}`}
                    onClick={() => onOpenCase(c)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
                  >
                    <BookOpenCheck className="h-3.5 w-3.5" />
                    {status === 'in_progress' ? 'Continue Case' : status === 'completed' ? 'Review Case' : 'Explore Case'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>
    );
  }
);

AnatomyCaseDashboard.displayName = 'AnatomyCaseDashboard';
