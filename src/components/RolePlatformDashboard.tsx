import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  ClipboardList,
  GraduationCap,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import type {
  AssignmentResourceType,
  ClassMembershipRecord,
  ClassRecord,
  DepartmentRecord,
  InstitutionRecord,
  TeacherAssignmentRecord,
  UserProfileRecord,
} from '../types/platform';
import {
  adminManageMemberRole,
  createAssignment,
  createClass,
  createDepartment,
  deleteAssignment,
  deleteDepartment,
  enrollStudentInClass,
  fetchAssignments,
  fetchClasses,
  fetchClassMemberships,
  fetchDepartments,
  fetchInstitutionMembers,
  fetchMyInstitution,
  fetchStudentProgressSummariesForTeacher,
  removeClassMembership,
  updateInstitutionName,
} from '../services/platformService';

interface RolePlatformDashboardProps {
  progress: AnatomyLearningProgress;
  onOpenModule: (target: 'curriculum' | 'assessments' | 'cases' | 'simulations' | 'dissection') => void;
  onClose: () => void;
}

export const RolePlatformDashboard: React.FC<RolePlatformDashboardProps> = React.memo(
  ({ progress, onOpenModule, onClose }) => {
    const { profile } = useAuth();
    const [institution, setInstitution] = useState<InstitutionRecord | null>(null);
    const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
    const [members, setMembers] = useState<UserProfileRecord[]>([]);
    const [classes, setClasses] = useState<ClassRecord[]>([]);
    const [memberships, setMemberships] = useState<ClassMembershipRecord[]>([]);
    const [assignments, setAssignments] = useState<TeacherAssignmentRecord[]>([]);
    const [studentProgress, setStudentProgress] = useState<
      Array<{ user_id: string; updated_at: string; payload: AnatomyLearningProgress }>
    >([]);
    const [loading, setLoading] = useState(true);
    const [feedback, setFeedback] = useState<string | null>(null);

    // Form states
    const [instNameEdit, setInstNameEdit] = useState('');
    const [newDeptName, setNewDeptName] = useState('');
    const [newClassTitle, setNewClassTitle] = useState('');
    const [enrollClassId, setEnrollClassId] = useState('');
    const [enrollStudentId, setEnrollStudentId] = useState('');
    const [asgnClassId, setAsgnClassId] = useState('');
    const [asgnTitle, setAsgnTitle] = useState('');
    const [asgnType, setAsgnType] = useState<AssignmentResourceType>('case');
    const [asgnResourceId, setAsgnResourceId] = useState('case_resp_airway');
    const [asgnDueAt, setAsgnDueAt] = useState('');

    const loadAll = useCallback(async () => {
      if (!profile) return;
      setLoading(true);
      const [inst, depts, mems, cls, cm, asgns] = await Promise.all([
        fetchMyInstitution(profile.institution_id),
        fetchDepartments(),
        profile.role !== 'student' ? fetchInstitutionMembers() : Promise.resolve([]),
        fetchClasses(),
        fetchClassMemberships(),
        fetchAssignments(),
      ]);
      setInstitution(inst);
      if (inst) setInstNameEdit(inst.name);
      setDepartments(depts);
      setMembers(mems);
      setClasses(cls);
      setMemberships(cm);
      setAssignments(asgns);
      if (profile.role === 'teacher') {
        const sp = await fetchStudentProgressSummariesForTeacher();
        setStudentProgress(sp);
      }
      setLoading(false);
    }, [profile]);

    useEffect(() => {
      void loadAll();
    }, [loadAll]);

    useEffect(() => {
      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    if (!profile) return null;

    const handleCreateDept = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!profile.institution_id || !newDeptName.trim()) return;
      const res = await createDepartment(profile.institution_id, newDeptName);
      setFeedback(res.ok ? 'Department created.' : res.error ?? 'Failed.');
      if (res.ok) {
        setNewDeptName('');
        void loadAll();
      }
    };

    const handleCreateClass = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!profile.institution_id || !newClassTitle.trim()) return;
      const teacherId = profile.user_id;
      const res = await createClass({
        institution_id: profile.institution_id,
        teacher_user_id: teacherId,
        title: newClassTitle,
      });
      setFeedback(res.ok ? 'Class created.' : res.error ?? 'Failed.');
      if (res.ok) {
        setNewClassTitle('');
        void loadAll();
      }
    };

    const handleEnrollStudent = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!profile.institution_id || !enrollClassId || !enrollStudentId) return;
      const res = await enrollStudentInClass({
        institution_id: profile.institution_id,
        class_id: enrollClassId,
        user_id: enrollStudentId,
      });
      setFeedback(res.ok ? 'Student enrolled.' : res.error ?? 'Enrollment denied.');
      if (res.ok) void loadAll();
    };

    const handleCreateAssignment = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!profile.institution_id || !asgnClassId || !asgnTitle.trim()) return;
      const res = await createAssignment({
        institution_id: profile.institution_id,
        class_id: asgnClassId,
        created_by_user_id: profile.user_id,
        resource_type: asgnType,
        resource_id: asgnResourceId,
        title: asgnTitle,
        due_at: asgnDueAt ? new Date(asgnDueAt).toISOString() : null,
      });
      setFeedback(res.ok ? 'Assignment created.' : res.error ?? 'Failed.');
      if (res.ok) {
        setAsgnTitle('');
        void loadAll();
      }
    };

    const roleTitle =
      profile.role === 'institution_admin'
        ? 'Institution Admin Dashboard'
        : profile.role === 'teacher'
          ? 'Teacher Dashboard'
          : 'Student Dashboard';

    const inputClass =
      'w-full min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-app)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]';

    return (
      <aside
        data-testid="role-platform-dashboard"
        data-role={profile.role}
        aria-label={roleTitle}
        className="w-full md:w-[460px] max-w-full bg-[var(--bg-app)] border-l border-[var(--border-default)] flex flex-col h-full overflow-hidden text-[var(--text-primary)] shrink-0 z-20 shadow-xl"
      >
        <div className="px-4 py-3 border-b border-[var(--border-default)] flex items-center justify-between gap-2 bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
              {profile.role === 'institution_admin' ? (
                <Building2 className="h-4 w-4" aria-hidden="true" />
              ) : profile.role === 'teacher' ? (
                <Users className="h-4 w-4" aria-hidden="true" />
              ) : (
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)] truncate">
                {roleTitle}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {profile.display_name} · {institution ? institution.name : 'Independent Learner'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-role-dashboard-btn"
            aria-label={`Close ${roleTitle}`}
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 pb-20 lg:pb-4 space-y-3.5 text-xs">
          {feedback && (
            <div
              role="status"
              data-testid="role-dashboard-feedback"
              className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-2.5 text-[11px] font-medium text-[var(--accent-text)]"
            >
              {feedback}
            </div>
          )}

          {loading ? (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
              Loading workspace…
            </div>
          ) : profile.role === 'student' ? (
            /* ================= STUDENT DASHBOARD ================= */
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 shadow-sm">
                  <div className="text-[11px] text-[var(--text-muted)]">Structures Explored</div>
                  <div className="text-lg font-bold text-[var(--accent-text)]">
                    {progress.exploredConceptIds.length}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 shadow-sm">
                  <div className="text-[11px] text-[var(--text-muted)]">Assessments Taken</div>
                  <div className="text-lg font-bold text-[var(--status-success-text)]">
                    {(progress.structuredAssessmentAttempts?.length ?? 0) +
                      (progress.examHistory?.length ?? 0)}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2.5 shadow-sm">
                <div className="font-semibold text-[var(--text-primary)]">Continue Learning</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onOpenModule('curriculum')}
                    className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-2 font-medium text-[var(--accent-text)] transition hover:border-[var(--accent-border)]"
                  >
                    Curriculum Lessons
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModule('assessments')}
                    className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-2 font-medium text-[var(--accent-text)] transition hover:border-[var(--accent-border)]"
                  >
                    Assessment Centre
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModule('cases')}
                    className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-2 font-medium text-[var(--accent-text)] transition hover:border-[var(--accent-border)]"
                  >
                    Educational Cases
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModule('simulations')}
                    className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-2 font-medium text-[var(--accent-text)] transition hover:border-[var(--accent-border)]"
                  >
                    Simulations
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2 shadow-sm">
                <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  Enrolled Classes ({classes.length})
                </div>
                {classes.length === 0 ? (
                  <p className="text-[11px] text-[var(--text-muted)] italic">
                    Not currently enrolled in an institutional class. Full self-study access remains
                    available.
                  </p>
                ) : (
                  classes.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2.5"
                    >
                      <div className="font-medium text-[var(--text-primary)]">{c.title}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Term: {c.academic_term}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2 shadow-sm">
                <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <ClipboardList className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  Assignments ({assignments.length})
                </div>
                {assignments.length === 0 ? (
                  <p className="text-[11px] text-[var(--text-muted)] italic">
                    No active class assignments.
                  </p>
                ) : (
                  assignments.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--text-primary)] truncate">
                          {a.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {a.resource_type} · {a.resource_id}
                          {a.due_at ? ` · Due ${a.due_at.slice(0, 10)}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenModule(
                            a.resource_type === 'assessment'
                              ? 'assessments'
                              : a.resource_type === 'case'
                                ? 'cases'
                                : a.resource_type === 'simulation'
                                  ? 'simulations'
                                  : a.resource_type === 'dissection'
                                    ? 'dissection'
                                    : 'curriculum'
                          )
                        }
                        className="min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)] shrink-0"
                      >
                        Open
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : profile.role === 'teacher' ? (
            /* ================= TEACHER DASHBOARD ================= */
            <>
              <form
                onSubmit={handleCreateClass}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2.5 shadow-sm"
              >
                <div className="font-semibold text-[var(--text-primary)]">
                  Create Class (Own Institution)
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    aria-label="Class title"
                    value={newClassTitle}
                    onChange={(e) => setNewClassTitle(e.target.value)}
                    placeholder="Class title (e.g. Gross Anatomy 101)"
                    className={`flex-1 min-w-0 ${inputClass}`}
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add
                  </button>
                </div>
              </form>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2 shadow-sm">
                <div className="font-semibold text-[var(--text-primary)]">
                  Assigned Classes ({classes.length})
                </div>
                {classes.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2.5"
                  >
                    <div className="font-medium text-[var(--text-primary)]">{c.title}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Enrolled: {memberships.filter((m) => m.class_id === c.id).length} student(s)
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleCreateAssignment}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2.5 shadow-sm"
              >
                <div className="font-semibold text-[var(--text-primary)]">Create Assignment</div>
                <select
                  aria-label="Select class for assignment"
                  value={asgnClassId}
                  onChange={(e) => setAsgnClassId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select class…</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  aria-label="Assignment title"
                  value={asgnTitle}
                  onChange={(e) => setAsgnTitle(e.target.value)}
                  placeholder="Assignment title"
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Assignment resource type"
                    value={asgnType}
                    onChange={(e) => setAsgnType(e.target.value as AssignmentResourceType)}
                    className={inputClass}
                  >
                    <option value="lesson">Lesson</option>
                    <option value="dissection">Dissection</option>
                    <option value="simulation">Simulation</option>
                    <option value="case">Case</option>
                    <option value="assessment">Assessment</option>
                  </select>
                  <input
                    type="text"
                    aria-label="Resource ID"
                    value={asgnResourceId}
                    onChange={(e) => setAsgnResourceId(e.target.value)}
                    placeholder="Resource ID"
                    className={inputClass}
                  />
                </div>
                <input
                  type="date"
                  aria-label="Assignment due date"
                  value={asgnDueAt}
                  onChange={(e) => setAsgnDueAt(e.target.value)}
                  className={inputClass}
                />
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
                >
                  Publish Assignment
                </button>
              </form>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2 shadow-sm">
                <div className="font-semibold text-[var(--text-primary)]">
                  Authorized Student Progress ({studentProgress.length})
                </div>
                {studentProgress.length === 0 ? (
                  <p className="text-[11px] text-[var(--text-muted)] italic">
                    No synced student records yet.
                  </p>
                ) : (
                  studentProgress.map((sp) => (
                    <div
                      key={sp.user_id}
                      className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2.5 text-[11px]"
                    >
                      <div className="font-medium text-[var(--text-primary)]">
                        {members.find((m) => m.user_id === sp.user_id)?.display_name ?? sp.user_id}
                      </div>
                      <div className="text-[var(--text-muted)]">
                        Explored: {sp.payload?.exploredConceptIds?.length ?? 0} · Assessments:{' '}
                        {sp.payload?.structuredAssessmentAttempts?.length ?? 0}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            /* ================= INSTITUTION ADMIN DASHBOARD ================= */
            <>
              {institution && (
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2.5 shadow-sm">
                  <div className="font-semibold text-[var(--text-primary)]">Institution Settings</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      aria-label="Institution name"
                      value={instNameEdit}
                      onChange={(e) => setInstNameEdit(e.target.value)}
                      className={`flex-1 min-w-0 ${inputClass}`}
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await updateInstitutionName(institution.id, instNameEdit);
                        setFeedback(res.ok ? 'Institution updated.' : res.error ?? 'Failed.');
                        if (res.ok) void loadAll();
                      }}
                      className="min-h-[44px] shrink-0 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)]"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={handleCreateDept}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2.5 shadow-sm"
              >
                <div className="font-semibold text-[var(--text-primary)]">
                  Departments ({departments.length})
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    aria-label="New department name"
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    placeholder="New department name"
                    className={`flex-1 min-w-0 ${inputClass}`}
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] shrink-0 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)]"
                  >
                    Add
                  </button>
                </div>
                {departments.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs"
                  >
                    <span className="text-[var(--text-primary)]">{d.name}</span>
                    <button
                      type="button"
                      aria-label={`Delete department ${d.name}`}
                      onClick={async () => {
                        await deleteDepartment(d.id);
                        void loadAll();
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </form>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2 shadow-sm">
                <div className="font-semibold text-[var(--text-primary)]">
                  Institution Members ({members.length})
                </div>
                {members.map((m) => (
                  <div
                    key={m.user_id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2.5 text-[11px]"
                  >
                    <div>
                      <div className="font-medium text-[var(--text-primary)]">{m.display_name}</div>
                      <div className="text-[var(--text-muted)]">
                        {m.role} · {m.membership_status}
                      </div>
                    </div>
                    {m.user_id !== profile.user_id && m.role !== 'institution_admin' && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            const nextRole = m.role === 'teacher' ? 'student' : 'teacher';
                            const res = await adminManageMemberRole(m.user_id, nextRole, 'active');
                            setFeedback(res.ok ? `Role updated to ${nextRole}.` : res.error ?? 'Failed.');
                            if (res.ok) void loadAll();
                          }}
                          className="min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-text)]"
                        >
                          Toggle Teacher
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const nextSt = m.membership_status === 'active' ? 'revoked' : 'active';
                            const roleArg = m.role === 'teacher' ? 'teacher' : 'student';
                            const res = await adminManageMemberRole(m.user_id, roleArg, nextSt);
                            setFeedback(res.ok ? `Status set to ${nextSt}.` : res.error ?? 'Failed.');
                            if (res.ok) void loadAll();
                          }}
                          className="min-h-[44px] rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--status-warning-text)]"
                        >
                          {m.membership_status === 'active' ? 'Revoke' : 'Activate'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleEnrollStudent}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2.5 shadow-sm"
              >
                <div className="font-semibold text-[var(--text-primary)]">
                  Enroll Student in Class
                </div>
                <select
                  aria-label="Select class for enrollment"
                  value={enrollClassId}
                  onChange={(e) => setEnrollClassId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select class…</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Select student for enrollment"
                  value={enrollStudentId}
                  onChange={(e) => setEnrollStudentId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select student…</option>
                  {members
                    .filter((m) => m.role === 'student')
                    .map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.display_name}
                      </option>
                    ))}
                </select>
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
                >
                  Enroll Student
                </button>
                {memberships.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {memberships.map((cm) => (
                      <div
                        key={cm.id}
                        className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]"
                      >
                        <span>
                          {members.find((m) => m.user_id === cm.user_id)?.display_name ?? cm.user_id}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await removeClassMembership(cm.id);
                            void loadAll();
                          }}
                          className="min-h-[44px] px-2 text-xs font-medium text-[var(--status-danger-text)] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              {assignments.length > 0 && (
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2 shadow-sm">
                  <div className="font-semibold text-[var(--text-primary)]">
                    Institution Assignments ({assignments.length})
                  </div>
                  {assignments.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between text-xs text-[var(--text-secondary)]"
                    >
                      <span>{a.title}</span>
                      <button
                        type="button"
                        aria-label={`Delete assignment ${a.title}`}
                        onClick={async () => {
                          await deleteAssignment(a.id);
                          void loadAll();
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    );
  }
);

RolePlatformDashboard.displayName = 'RolePlatformDashboard';
