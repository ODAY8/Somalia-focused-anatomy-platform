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

export type CloudErrorKind =
  | 'offline'
  | 'authentication'
  | 'authorization'
  | 'validation'
  | 'conflict'
  | 'server'
  | 'not_configured'
  | 'unknown';

export function classifyCloudError(
  errorMessage?: string,
  statusCode?: number,
  thrownError?: unknown
): CloudErrorKind {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'offline';
  }
  const rawMsg =
    errorMessage ||
    (thrownError instanceof Error ? thrownError.message : String(thrownError ?? ''));
  const msg = rawMsg.toLowerCase();

  if (
    statusCode === 401 ||
    msg.includes('jwt') ||
    msg.includes('expired') ||
    msg.includes('invalid claim') ||
    msg.includes('auth session') ||
    msg.includes('not authenticated')
  ) {
    return 'authentication';
  }
  if (statusCode === 403 || msg.includes('row-level security') || msg.includes('permission denied')) {
    return 'authorization';
  }
  if (statusCode === 409 || msg.includes('duplicate key') || msg.includes('conflict')) {
    return 'conflict';
  }
  if (
    statusCode === 400 ||
    statusCode === 422 ||
    msg.includes('invalid input syntax') ||
    msg.includes('violates check constraint') ||
    msg.includes('violates foreign key')
  ) {
    return 'validation';
  }
  if (
    (typeof statusCode === 'number' && statusCode >= 500) ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('econnrefused') ||
    msg.includes('timeout')
  ) {
    return 'server';
  }
  return 'unknown';
}

export interface CloudProgressFetchResult {
  ok: boolean;
  progress: AnatomyLearningProgress | null;
  error?: string;
  errorKind?: CloudErrorKind;
  statusCode?: number;
}

export interface CloudAttemptsFetchResult {
  ok: boolean;
  attempts: NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']>;
  invalidRowCount: number;
  error?: string;
  errorKind?: CloudErrorKind;
  statusCode?: number;
}

export interface CloudDownloadBundleResult {
  ok: boolean;
  progress: AnatomyLearningProgress | null;
  assessmentAttempts: NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']>;
  invalidAttemptRowCount?: number;
  error?: string;
  errorKind?: CloudErrorKind;
  statusCode?: number;
}

export interface RawCloudAssessmentRow {
  client_attempt_id?: unknown;
  assessment_id?: unknown;
  assessment_type?: unknown;
  total_questions?: unknown;
  correct_count?: unknown;
  accuracy_percent?: unknown;
  time_spent_seconds?: unknown;
  completed_at?: unknown;
  payload?: unknown;
}

function isFiniteNonNegative(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function isValidTimestampStr(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0 && !Number.isNaN(Date.parse(v));
}

const VALID_ASSESSMENT_TYPES = new Set([
  'practice',
  'topic_assessment',
  'regional_assessment',
  'system_assessment',
  'comprehensive_revision',
]);

/**
 * Validates a cloud `assessment_attempts` row and normalizes optional metadata safely.
 * Falls back to trusted SQL columns only when their semantics & numeric bounds are confirmed.
 * Returns null if the row lacks a valid attemptId, assessmentId, completedAt, or valid score bounds.
 */
export function validateAndNormalizeCloudAssessmentRow(
  row: RawCloudAssessmentRow | null | undefined
): NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']>[number] | null {
  if (!row || typeof row !== 'object') return null;
  const p =
    row.payload && typeof row.payload === 'object' && !Array.isArray(row.payload)
      ? (row.payload as Record<string, unknown>)
      : {};

  const attemptId =
    typeof p.attemptId === 'string' && p.attemptId.trim().length > 0
      ? p.attemptId.trim()
      : typeof row.client_attempt_id === 'string' && row.client_attempt_id.trim().length > 0
        ? row.client_attempt_id.trim()
        : null;
  if (!attemptId) return null;

  const assessmentId =
    typeof p.assessmentId === 'string' && p.assessmentId.trim().length > 0
      ? p.assessmentId.trim()
      : typeof row.assessment_id === 'string' && row.assessment_id.trim().length > 0
        ? row.assessment_id.trim()
        : null;
  if (!assessmentId) return null;

  const rawType =
    typeof p.assessmentType === 'string' && VALID_ASSESSMENT_TYPES.has(p.assessmentType)
      ? p.assessmentType
      : typeof row.assessment_type === 'string' && VALID_ASSESSMENT_TYPES.has(row.assessment_type)
        ? row.assessment_type
        : 'practice';

  const completedAt = isValidTimestampStr(p.completedAt)
    ? p.completedAt
    : isValidTimestampStr(row.completed_at)
      ? row.completed_at
      : null;
  if (!completedAt) return null;

  const totalQuestions = isFiniteNonNegative(p.totalQuestions)
    ? p.totalQuestions
    : isFiniteNonNegative(row.total_questions)
      ? row.total_questions
      : null;
  const correctCount = isFiniteNonNegative(p.correctCount)
    ? p.correctCount
    : isFiniteNonNegative(row.correct_count)
      ? row.correct_count
      : null;
  const accuracyPercent =
    isFiniteNonNegative(p.accuracyPercent) && p.accuracyPercent <= 100
      ? p.accuracyPercent
      : isFiniteNonNegative(row.accuracy_percent) && row.accuracy_percent <= 100
        ? row.accuracy_percent
        : null;

  if (totalQuestions === null || correctCount === null || accuracyPercent === null) return null;
  if (correctCount > totalQuestions) return null;

  const timeSpentSeconds = isFiniteNonNegative(p.timeSpentSeconds)
    ? p.timeSpentSeconds
    : isFiniteNonNegative(row.time_spent_seconds)
      ? row.time_spent_seconds
      : 0;

  const incorrectCount = isFiniteNonNegative(p.incorrectCount)
    ? p.incorrectCount
    : Math.max(0, totalQuestions - correctCount);
  const unansweredCount = isFiniteNonNegative(p.unansweredCount) ? p.unansweredCount : 0;

  const responses =
    p.responses && typeof p.responses === 'object' && !Array.isArray(p.responses)
      ? (p.responses as Record<string, string>)
      : {};
  const flaggedQuestionIds = Array.isArray(p.flaggedQuestionIds)
    ? p.flaggedQuestionIds.filter((x): x is string => typeof x === 'string')
    : [];
  const bySystem =
    p.bySystem && typeof p.bySystem === 'object' && !Array.isArray(p.bySystem)
      ? (p.bySystem as NonNullable<
          AnatomyLearningProgress['structuredAssessmentAttempts']
        >[number]['bySystem'])
      : {};
  const byQuestionType =
    p.byQuestionType && typeof p.byQuestionType === 'object' && !Array.isArray(p.byQuestionType)
      ? (p.byQuestionType as NonNullable<
          AnatomyLearningProgress['structuredAssessmentAttempts']
        >[number]['byQuestionType'])
      : {};

  return {
    attemptId,
    assessmentId,
    assessmentTitle:
      typeof p.assessmentTitle === 'string' && p.assessmentTitle.trim().length > 0
        ? p.assessmentTitle
        : assessmentId,
    assessmentType: rawType as NonNullable<
      AnatomyLearningProgress['structuredAssessmentAttempts']
    >[number]['assessmentType'],
    anatomicalSystem:
      typeof p.anatomicalSystem === 'string' && p.anatomicalSystem.trim().length > 0
        ? p.anatomicalSystem
        : 'general',
    completedAt,
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    accuracyPercent,
    timeSpentSeconds,
    responses,
    flaggedQuestionIds,
    bySystem,
    byQuestionType,
  };
}

export async function fetchCloudProgressResult(userId: string): Promise<CloudProgressFetchResult> {
  if (!supabase) {
    return { ok: false, progress: null, error: 'Not configured', errorKind: 'not_configured' };
  }
  try {
    const { data, error, status } = await supabase
      .from('learning_progress')
      .select('payload')
      .eq('user_id', userId)
      .eq('client_record_id', `primary:${userId}`)
      .maybeSingle();
    if (error) {
      return {
        ok: false,
        progress: null,
        error: error.message,
        errorKind: classifyCloudError(error.message, status),
        statusCode: status,
      };
    }
    const parsed = data?.payload ? parseLearningProgressSafe(JSON.stringify(data.payload)) : null;
    return { ok: true, progress: parsed };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error fetching cloud progress.';
    return {
      ok: false,
      progress: null,
      error: msg,
      errorKind: classifyCloudError(msg, undefined, err),
    };
  }
}

export async function fetchCloudProgress(userId: string): Promise<AnatomyLearningProgress | null> {
  const res = await fetchCloudProgressResult(userId);
  return res.ok ? res.progress : null;
}

export async function fetchCloudAssessmentAttempts(
  userId: string
): Promise<CloudAttemptsFetchResult> {
  if (!supabase) {
    return {
      ok: false,
      attempts: [],
      invalidRowCount: 0,
      error: 'Not configured',
      errorKind: 'not_configured',
    };
  }
  try {
    const { data, error, status } = await supabase
      .from('assessment_attempts')
      .select(
        'client_attempt_id, assessment_id, assessment_type, total_questions, correct_count, accuracy_percent, time_spent_seconds, completed_at, payload'
      )
      .eq('user_id', userId)
      .order('completed_at', { ascending: false });
    if (error) {
      return {
        ok: false,
        attempts: [],
        invalidRowCount: 0,
        error: error.message,
        errorKind: classifyCloudError(error.message, status),
        statusCode: status,
      };
    }
    const attempts: NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']> = [];
    let invalidRowCount = 0;
    for (const row of (data as RawCloudAssessmentRow[] | null) ?? []) {
      const normalized = validateAndNormalizeCloudAssessmentRow(row);
      if (normalized) {
        attempts.push(normalized);
      } else {
        invalidRowCount += 1;
      }
    }
    return { ok: true, attempts, invalidRowCount };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error fetching assessment attempts.';
    return {
      ok: false,
      attempts: [],
      invalidRowCount: 0,
      error: msg,
      errorKind: classifyCloudError(msg, undefined, err),
    };
  }
}

export async function fetchCloudLearningBundle(
  userId: string
): Promise<CloudDownloadBundleResult> {
  if (!supabase) {
    return {
      ok: false,
      progress: null,
      assessmentAttempts: [],
      error: 'Not configured',
      errorKind: 'not_configured',
    };
  }

  const progRes = await fetchCloudProgressResult(userId);
  if (!progRes.ok) {
    return {
      ok: false,
      progress: null,
      assessmentAttempts: [],
      error: progRes.error,
      errorKind: progRes.errorKind,
      statusCode: progRes.statusCode,
    };
  }

  const attemptsRes = await fetchCloudAssessmentAttempts(userId);
  if (!attemptsRes.ok) {
    return {
      ok: false,
      progress: null,
      assessmentAttempts: [],
      error: attemptsRes.error,
      errorKind: attemptsRes.errorKind,
      statusCode: attemptsRes.statusCode,
    };
  }

  return {
    ok: true,
    progress: progRes.progress,
    assessmentAttempts: attemptsRes.attempts,
    invalidAttemptRowCount: attemptsRes.invalidRowCount,
  };
}

export interface CloudWriteResult {
  ok: boolean;
  error?: string;
  errorKind?: CloudErrorKind;
  statusCode?: number;
  partialFailure?: boolean;
  progressSaved?: boolean;
  attemptsSaved?: boolean;
}

export async function upsertCloudProgress(
  userId: string,
  institutionId: string | null,
  progress: AnatomyLearningProgress
): Promise<CloudWriteResult> {
  if (!supabase) return { ok: false, error: 'Not configured', errorKind: 'not_configured' };
  try {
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
    if (error) {
      return {
        ok: false,
        error: error.message,
        errorKind: classifyCloudError(error.message, status),
        statusCode: status,
        partialFailure: false,
        progressSaved: false,
        attemptsSaved: false,
      };
    }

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
      if (attErr) {
        return {
          ok: false,
          error: attErr.message,
          errorKind: classifyCloudError(attErr.message, attStatus),
          statusCode: attStatus,
          partialFailure: true,
          progressSaved: true,
          attemptsSaved: false,
        };
      }
    }

    return { ok: true, partialFailure: false, progressSaved: true, attemptsSaved: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error uploading cloud progress.';
    return {
      ok: false,
      error: msg,
      errorKind: classifyCloudError(msg, undefined, err),
      partialFailure: false,
      progressSaved: false,
      attemptsSaved: false,
    };
  }
}

export async function upsertSingleAssessmentAttempt(
  userId: string,
  institutionId: string | null,
  attempt: NonNullable<AnatomyLearningProgress['structuredAssessmentAttempts']>[number]
): Promise<CloudWriteResult> {
  if (!supabase) return { ok: false, error: 'Not configured', errorKind: 'not_configured' };
  try {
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
    if (error) {
      return {
        ok: false,
        error: error.message,
        errorKind: classifyCloudError(error.message, status),
        statusCode: status,
        attemptsSaved: false,
      };
    }
    return { ok: true, attemptsSaved: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error uploading assessment attempt.';
    return {
      ok: false,
      error: msg,
      errorKind: classifyCloudError(msg, undefined, err),
      attemptsSaved: false,
    };
  }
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
