import { supabase } from './supabaseClient';
import type {
  AssignmentResourceType,
  ClassMembershipRecord,
  ClassRecord,
  DepartmentRecord,
  InstitutionRecord,
  TeacherAssignmentRecord,
  UserProfileRecord,
} from '../types/platform';
import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import { parseLearningProgressSafe } from '../utils/anatomyLearningProgress';

export async function fetchMyInstitution(
  institutionId: string | null
): Promise<InstitutionRecord | null> {
  if (!supabase || !institutionId) return null;
  const { data } = await supabase
    .from('institutions')
    .select('*')
    .eq('id', institutionId)
    .maybeSingle();
  return (data as InstitutionRecord | null) ?? null;
}

export async function updateInstitutionName(
  institutionId: string,
  name: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error } = await supabase
    .from('institutions')
    .update({ name: name.trim(), updated_at: new Date().toISOString() })
    .eq('id', institutionId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function fetchDepartments(): Promise<DepartmentRecord[]> {
  if (!supabase) return [];
  const { data } = await supabase.from('departments').select('*').order('name');
  return (data as DepartmentRecord[] | null) ?? [];
}

export async function createDepartment(
  institutionId: string,
  name: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error } = await supabase
    .from('departments')
    .insert({ institution_id: institutionId, name: name.trim() });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteDepartment(departmentId: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error } = await supabase.from('departments').delete().eq('id', departmentId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function fetchInstitutionMembers(): Promise<UserProfileRecord[]> {
  if (!supabase) return [];
  const { data } = await supabase.from('profiles').select('*').order('display_name');
  return (data as UserProfileRecord[] | null) ?? [];
}

export async function adminManageMemberRole(
  targetUserId: string,
  newRole: 'student' | 'teacher',
  newMembershipStatus: 'active' | 'invited' | 'revoked'
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error } = await supabase.rpc('admin_manage_institution_member', {
    target_user_id: targetUserId,
    new_role: newRole,
    new_membership_status: newMembershipStatus,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function fetchClasses(): Promise<ClassRecord[]> {
  if (!supabase) return [];
  const { data } = await supabase.from('classes').select('*').order('created_at', { ascending: false });
  return (data as ClassRecord[] | null) ?? [];
}

export async function createClass(input: {
  institution_id: string;
  department_id?: string | null;
  teacher_user_id: string;
  title: string;
  academic_term?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error } = await supabase.from('classes').insert({
    institution_id: input.institution_id,
    department_id: input.department_id ?? null,
    teacher_user_id: input.teacher_user_id,
    title: input.title.trim(),
    academic_term: input.academic_term?.trim() || 'current',
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function fetchClassMemberships(): Promise<ClassMembershipRecord[]> {
  if (!supabase) return [];
  const { data } = await supabase.from('class_memberships').select('*');
  return (data as ClassMembershipRecord[] | null) ?? [];
}

export async function enrollStudentInClass(input: {
  institution_id: string;
  class_id: string;
  user_id: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error } = await supabase.from('class_memberships').insert({
    institution_id: input.institution_id,
    class_id: input.class_id,
    user_id: input.user_id,
    member_role: 'student',
    status: 'active',
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function removeClassMembership(membershipId: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error } = await supabase.from('class_memberships').delete().eq('id', membershipId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function fetchAssignments(): Promise<TeacherAssignmentRecord[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('teacher_assignments')
    .select('*')
    .order('created_at', { ascending: false });
  return (data as TeacherAssignmentRecord[] | null) ?? [];
}

export async function createAssignment(input: {
  institution_id: string;
  class_id: string;
  created_by_user_id: string;
  resource_type: AssignmentResourceType;
  resource_id: string;
  title: string;
  due_at?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error } = await supabase.from('teacher_assignments').insert({
    institution_id: input.institution_id,
    class_id: input.class_id,
    created_by_user_id: input.created_by_user_id,
    resource_type: input.resource_type,
    resource_id: input.resource_id.trim(),
    title: input.title.trim(),
    due_at: input.due_at || null,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteAssignment(assignmentId: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error } = await supabase.from('teacher_assignments').delete().eq('id', assignmentId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export interface CloudDownloadBundleResult {
  ok: boolean;
  progress: AnatomyLearningProgress | null;
  assessmentAttempts: NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']>;
  error?: string;
  statusCode?: number;
}

export async function fetchCloudProgress(userId: string): Promise<AnatomyLearningProgress | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('learning_progress')
    .select('payload')
    .eq('user_id', userId)
    .eq('client_record_id', `primary:${userId}`)
    .maybeSingle();
  if (error || !data?.payload) return null;
  return parseLearningProgressSafe(JSON.stringify(data.payload));
}

export async function fetchCloudAssessmentAttempts(
  userId: string
): Promise<{
  ok: boolean;
  attempts: NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']>;
  error?: string;
  statusCode?: number;
}> {
  if (!supabase) return { ok: false, attempts: [], error: 'Not configured' };
  const { data, error, status } = await supabase
    .from('assessment_attempts')
    .select('payload')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false });
  if (error) {
    return { ok: false, attempts: [], error: error.message, statusCode: status };
  }
  const attempts: NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']> = [];
  for (const row of (data as Array<{ payload?: unknown }> | null) ?? []) {
    if (row?.payload && typeof row.payload === 'object' && 'attemptId' in row.payload) {
      attempts.push(
        row.payload as NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']>[number]
      );
    }
  }
  return { ok: true, attempts };
}

export async function fetchCloudLearningBundle(
  userId: string
): Promise<CloudDownloadBundleResult> {
  if (!supabase) {
    return { ok: false, progress: null, assessmentAttempts: [], error: 'Not configured' };
  }
  const { data: progRow, error: progErr, status: progStatus } = await supabase
    .from('learning_progress')
    .select('payload')
    .eq('user_id', userId)
    .eq('client_record_id', `primary:${userId}`)
    .maybeSingle();

  if (progErr) {
    return {
      ok: false,
      progress: null,
      assessmentAttempts: [],
      error: progErr.message,
      statusCode: progStatus,
    };
  }

  const attemptsRes = await fetchCloudAssessmentAttempts(userId);
  if (!attemptsRes.ok) {
    return {
      ok: false,
      progress: null,
      assessmentAttempts: [],
      error: attemptsRes.error,
      statusCode: attemptsRes.statusCode,
    };
  }

  const parsedProgress = progRow?.payload
    ? parseLearningProgressSafe(JSON.stringify(progRow.payload))
    : null;

  return {
    ok: true,
    progress: parsedProgress,
    assessmentAttempts: attemptsRes.attempts,
  };
}

export interface CloudWriteResult {
  ok: boolean;
  error?: string;
  statusCode?: number;
}

export async function upsertCloudProgress(
  userId: string,
  institutionId: string | null,
  progress: AnatomyLearningProgress
): Promise<CloudWriteResult> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error, status } = await supabase.from('learning_progress').upsert(
    {
      user_id: userId,
      institution_id: institutionId,
      client_record_id: `primary:${userId}`,
      schema_version: progress.version,
      payload: progress,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,client_record_id' }
  );
  if (error) return { ok: false, error: error.message, statusCode: status };

  // Also upsert structured assessment attempts with dedup key (user_id, client_attempt_id)
  const attempts = progress.structuredAssessmentAttempts ?? [];
  if (attempts.length > 0) {
    const rows = attempts.map((att) => ({
      user_id: userId,
      institution_id: institutionId,
      client_attempt_id: att.attemptId,
      assessment_id: att.assessmentId,
      assessment_type: att.assessmentType,
      total_questions: att.totalQuestions,
      correct_count: att.correctCount,
      accuracy_percent: att.accuracyPercent,
      time_spent_seconds: att.timeSpentSeconds,
      payload: att,
      completed_at: att.completedAt,
      updated_at: new Date().toISOString(),
    }));
    const { error: attErr, status: attStatus } = await supabase
      .from('assessment_attempts')
      .upsert(rows, { onConflict: 'user_id,client_attempt_id', ignoreDuplicates: true });
    if (attErr) return { ok: false, error: attErr.message, statusCode: attStatus };
  }

  return { ok: true };
}

export async function upsertSingleAssessmentAttempt(
  userId: string,
  institutionId: string | null,
  attempt: NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']>[number]
): Promise<CloudWriteResult> {
  if (!supabase) return { ok: false, error: 'Not configured' };
  const { error, status } = await supabase.from('assessment_attempts').upsert(
    {
      user_id: userId,
      institution_id: institutionId,
      client_attempt_id: attempt.attemptId,
      assessment_id: attempt.assessmentId,
      assessment_type: attempt.assessmentType,
      total_questions: attempt.totalQuestions,
      correct_count: attempt.correctCount,
      accuracy_percent: attempt.accuracyPercent,
      time_spent_seconds: attempt.timeSpentSeconds,
      payload: attempt,
      completed_at: attempt.completedAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,client_attempt_id', ignoreDuplicates: true }
  );
  if (error) return { ok: false, error: error.message, statusCode: status };
  return { ok: true };
}

export async function fetchStudentProgressSummariesForTeacher(): Promise<
  Array<{ user_id: string; schema_version: string; updated_at: string; payload: AnatomyLearningProgress }>
> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('learning_progress')
    .select('user_id, schema_version, updated_at, payload');
  return (
    (data as Array<{
      user_id: string;
      schema_version: string;
      updated_at: string;
      payload: AnatomyLearningProgress;
    }> | null) ?? []
  );
}
