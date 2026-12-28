export type PlatformRole = 'student' | 'teacher' | 'institution_admin' | 'platform_admin';

export type MembershipStatus = 'active' | 'invited' | 'revoked';

export type SyncStatus =
  | 'local_only'
  | 'sync_pending'
  | 'syncing'
  | 'synced'
  | 'sync_failed'
  | 'auth_required'
  | 'offline';

export interface UserProfileRecord {
  user_id: string;
  institution_id: string | null;
  display_name: string;
  preferred_language: 'en' | 'en+so' | 'so';
  role: PlatformRole;
  membership_status: MembershipStatus;
  created_at: string;
  updated_at: string;
}

export interface InstitutionRecord {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface DepartmentRecord {
  id: string;
  institution_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface ClassRecord {
  id: string;
  institution_id: string;
  department_id: string | null;
  teacher_user_id: string;
  title: string;
  academic_term: string;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface ClassMembershipRecord {
  id: string;
  institution_id: string;
  class_id: string;
  user_id: string;
  member_role: 'student' | 'teacher';
  status: 'active' | 'removed';
  created_at: string;
}

export type AssignmentResourceType = 'lesson' | 'dissection' | 'simulation' | 'case' | 'assessment';

export interface TeacherAssignmentRecord {
  id: string;
  institution_id: string;
  class_id: string;
  created_by_user_id: string;
  resource_type: AssignmentResourceType;
  resource_id: string;
  title: string;
  due_at: string | null;
  created_at: string;
}
