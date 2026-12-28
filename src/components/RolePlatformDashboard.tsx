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

    return (
      <aside
        data-testid="role-platform-dashboard"
        data-role={profile.role}
        className="w-full md:w-[460px] max-w-full bg-slate-950/95 border-l border-slate-800 flex flex-col h-full overflow-hidden text-slate-100 shrink-0 z-20"
      >
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/80">
          <div className="flex items-center gap-2 min-w-0">
            {profile.role === 'institution_admin' ? (
              <Building2 className="h-4 w-4 text-cyan-400 shrink-0" />
            ) : profile.role === 'teacher' ? (
              <Users className="h-4 w-4 text-cyan-400 shrink-0" />
            ) : (
              <GraduationCap className="h-4 w-4 text-cyan-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="text-xs font-bold tracking-tight text-white truncate">{roleTitle}</h2>
              <p className="text-[10px] text-slate-400 truncate">
                {profile.display_name} · {institution ? institution.name : 'Independent Learner'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-role-dashboard-btn"
            onClick={onClose}
            className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {feedback && (
            <div
              data-testid="role-dashboard-feedback"
              className="rounded border border-cyan-500/40 bg-cyan-500/10 p-2 text-[10px] text-cyan-100"
            >
              {feedback}
            </div>
          )}

          {loading ? (
            <div className="text-[11px] text-slate-400">Loading workspace…</div>
          ) : profile.role === 'student' ? (
            /* ================= STUDENT DASHBOARD ================= */
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <div className="text-[10px] text-slate-400">Structures Explored</div>
                  <div className="text-base font-bold text-cyan-300">
                    {progress.exploredConceptIds.length}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <div className="text-[10px] text-slate-400">Assessments Taken</div>
                  <div className="text-base font-bold text-emerald-300">
                    {(progress.structuredAssessmentAttempts?.length ?? 0) +
                      (progress.examHistory?.length ?? 0)}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-2">
                <div className="font-semibold text-white">Continue Learning</div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => onOpenModule('curriculum')}
                    className="rounded border border-slate-700 bg-slate-950 py-1.5 text-cyan-200 hover:border-cyan-500/40"
                  >
                    Curriculum Lessons
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModule('assessments')}
                    className="rounded border border-slate-700 bg-slate-950 py-1.5 text-cyan-200 hover:border-cyan-500/40"
                  >
                    Assessment Centre
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModule('cases')}
                    className="rounded border border-slate-700 bg-slate-950 py-1.5 text-cyan-200 hover:border-cyan-500/40"
                  >
                    Educational Cases
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModule('simulations')}
                    className="rounded border border-slate-700 bg-slate-950 py-1.5 text-cyan-200 hover:border-cyan-500/40"
                  >
                    Simulations
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1.5">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-cyan-400" /> Enrolled Classes ({classes.length})
                </div>
                {classes.length === 0 ? (
                  <p className="text-[10px] text-slate-400 italic">
                    Not currently enrolled in an institutional class. Full self-study access remains
                    available.
                  </p>
                ) : (
                  classes.map((c) => (
                    <div key={c.id} className="rounded border border-slate-800 bg-slate-950 p-2">
                      <div className="font-medium text-white">{c.title}</div>
                      <div className="text-[10px] text-slate-400">Term: {c.academic_term}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1.5">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <ClipboardList className="h-3.5 w-3.5 text-cyan-400" /> Assignments ({assignments.length})
                </div>
                {assignments.length === 0 ? (
                  <p className="text-[10px] text-slate-400 italic">No active class assignments.</p>
                ) : (
                  assignments.map((a) => (
                    <div
                      key={a.id}
                      className="rounded border border-slate-800 bg-slate-950 p-2 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-white">{a.title}</div>
                        <div className="text-[10px] text-slate-400">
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
                        className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-1 text-[10px] text-cyan-200 shrink-0"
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
                className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-2"
              >
                <div className="font-semibold text-white">Create Class (Own Institution)</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    value={newClassTitle}
                    onChange={(e) => setNewClassTitle(e.target.value)}
                    placeholder="Class title (e.g. Gross Anatomy 101)"
                    className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/20 px-2.5 py-1 text-[10px] text-cyan-100"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>
              </form>

              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1.5">
                <div className="font-semibold text-white">Assigned Classes ({classes.length})</div>
                {classes.map((c) => (
                  <div key={c.id} className="rounded border border-slate-800 bg-slate-950 p-2">
                    <div className="font-medium text-white">{c.title}</div>
                    <div className="text-[10px] text-slate-400">
                      Enrolled: {memberships.filter((m) => m.class_id === c.id).length} student(s)
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleCreateAssignment}
                className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-2"
              >
                <div className="font-semibold text-white">Create Assignment</div>
                <select
                  value={asgnClassId}
                  onChange={(e) => setAsgnClassId(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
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
                  value={asgnTitle}
                  onChange={(e) => setAsgnTitle(e.target.value)}
                  placeholder="Assignment title"
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={asgnType}
                    onChange={(e) => setAsgnType(e.target.value as AssignmentResourceType)}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px]"
                  >
                    <option value="lesson">Lesson</option>
                    <option value="dissection">Dissection</option>
                    <option value="simulation">Simulation</option>
                    <option value="case">Case</option>
                    <option value="assessment">Assessment</option>
                  </select>
                  <input
                    type="text"
                    value={asgnResourceId}
                    onChange={(e) => setAsgnResourceId(e.target.value)}
                    placeholder="Resource ID"
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px]"
                  />
                </div>
                <input
                  type="date"
                  value={asgnDueAt}
                  onChange={(e) => setAsgnDueAt(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px]"
                />
                <button
                  type="submit"
                  className="w-full rounded border border-cyan-500/40 bg-cyan-500/20 py-1 text-[11px] font-semibold text-cyan-100"
                >
                  Publish Assignment
                </button>
              </form>

              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1.5">
                <div className="font-semibold text-white">
                  Authorized Student Progress ({studentProgress.length})
                </div>
                {studentProgress.length === 0 ? (
                  <p className="text-[10px] text-slate-400 italic">No synced student records yet.</p>
                ) : (
                  studentProgress.map((sp) => (
                    <div key={sp.user_id} className="rounded border border-slate-800 bg-slate-950 p-2 text-[10px]">
                      <div className="font-medium text-white">
                        {members.find((m) => m.user_id === sp.user_id)?.display_name ?? sp.user_id}
                      </div>
                      <div className="text-slate-400">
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
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-2">
                  <div className="font-semibold text-white">Institution Settings</div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={instNameEdit}
                      onChange={(e) => setInstNameEdit(e.target.value)}
                      className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await updateInstitutionName(institution.id, instNameEdit);
                        setFeedback(res.ok ? 'Institution updated.' : res.error ?? 'Failed.');
                        if (res.ok) void loadAll();
                      }}
                      className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[10px] text-cyan-100"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={handleCreateDept}
                className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-2"
              >
                <div className="font-semibold text-white">Departments ({departments.length})</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    placeholder="New department name"
                    className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
                  />
                  <button
                    type="submit"
                    className="rounded border border-cyan-500/40 bg-cyan-500/20 px-2.5 py-1 text-[10px] text-cyan-100"
                  >
                    Add
                  </button>
                </div>
                {departments.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded border border-slate-800 bg-slate-950 px-2 py-1 text-[10px]"
                  >
                    <span>{d.name}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteDepartment(d.id);
                        void loadAll();
                      }}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </form>

              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1.5">
                <div className="font-semibold text-white">Institution Members ({members.length})</div>
                {members.map((m) => (
                  <div
                    key={m.user_id}
                    className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-slate-950 px-2 py-1.5 text-[10px]"
                  >
                    <div>
                      <div className="font-medium text-white">{m.display_name}</div>
                      <div className="text-slate-400">
                        {m.role} · {m.membership_status}
                      </div>
                    </div>
                    {m.user_id !== profile.user_id && m.role !== 'institution_admin' && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            const nextRole = m.role === 'teacher' ? 'student' : 'teacher';
                            const res = await adminManageMemberRole(m.user_id, nextRole, 'active');
                            setFeedback(res.ok ? `Role updated to ${nextRole}.` : res.error ?? 'Failed.');
                            if (res.ok) void loadAll();
                          }}
                          className="rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 text-cyan-200"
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
                          className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-amber-200"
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
                className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-2"
              >
                <div className="font-semibold text-white">Enroll Student in Class</div>
                <select
                  value={enrollClassId}
                  onChange={(e) => setEnrollClassId(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px]"
                >
                  <option value="">Select class…</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <select
                  value={enrollStudentId}
                  onChange={(e) => setEnrollStudentId(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px]"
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
                  className="w-full rounded border border-cyan-500/40 bg-cyan-500/20 py-1 text-[10px] font-semibold text-cyan-100"
                >
                  Enroll Student
                </button>
                {memberships.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {memberships.map((cm) => (
                      <div
                        key={cm.id}
                        className="flex items-center justify-between text-[10px] text-slate-400"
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
                          className="text-rose-400"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              {assignments.length > 0 && (
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1">
                  <div className="font-semibold text-white">Institution Assignments ({assignments.length})</div>
                  {assignments.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between text-[10px] text-slate-300"
                    >
                      <span>{a.title}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAssignment(a.id);
                          void loadAll();
                        }}
                        className="text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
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
