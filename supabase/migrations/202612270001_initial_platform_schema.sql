-- =============================================================================
-- Migration 0001: Virtual Anatomy Lab — Initial Multi-User Platform Schema
-- Phase: 5B-22
-- PostgreSQL Target: Standard PostgreSQL 15+ (with documented Supabase Auth notes)
--
-- PORTABILITY NOTE:
-- All 9 tables below use standard PostgreSQL DDL. In a Supabase deployment,
-- profiles.user_id references auth.users(id). On standalone PostgreSQL without
-- Supabase GoTrue, create an application-managed auth.users table or remove
-- the cross-schema FK while keeping user_id UUID PRIMARY KEY.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Institutions (Medical colleges, universities, academic organizations)
CREATE TABLE IF NOT EXISTS public.institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Profiles (Minimal user metadata; no sensitive PII or clinical records)
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id uuid PRIMARY KEY,
  institution_id uuid NULL REFERENCES public.institutions(id) ON DELETE SET NULL,
  display_name text NOT NULL DEFAULT 'Student' CHECK (char_length(trim(display_name)) >= 1),
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'en+so', 'so')),
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'institution_admin', 'platform_admin')),
  membership_status text NOT NULL DEFAULT 'active' CHECK (membership_status IN ('active', 'invited', 'revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_profiles_institution ON public.profiles(institution_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- 3. Departments (Scoped to an institution)
CREATE TABLE IF NOT EXISTS public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, name)
);
CREATE INDEX IF NOT EXISTS idx_departments_institution ON public.departments(institution_id);

-- 4. Classes (Academic cohorts taught by an authorized teacher within an institution)
CREATE TABLE IF NOT EXISTS public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  department_id uuid NULL REFERENCES public.departments(id) ON DELETE SET NULL,
  teacher_user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  academic_term text NOT NULL DEFAULT 'current',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_classes_institution ON public.classes(institution_id);
CREATE INDEX IF NOT EXISTS idx_classes_teacher ON public.classes(teacher_user_id);

-- 5. Class Memberships (Links students/teachers to classes inside the same institution)
CREATE TABLE IF NOT EXISTS public.class_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  member_role text NOT NULL DEFAULT 'student' CHECK (member_role IN ('student', 'teacher')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_class_memberships_user ON public.class_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_class_memberships_class ON public.class_memberships(class_id);
CREATE INDEX IF NOT EXISTS idx_class_memberships_institution ON public.class_memberships(institution_id);

-- 6. Teacher Assignments (References existing canonical lessons, cases, simulations, or assessments)
CREATE TABLE IF NOT EXISTS public.teacher_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  created_by_user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  resource_type text NOT NULL CHECK (resource_type IN ('lesson', 'dissection', 'simulation', 'case', 'assessment')),
  resource_id text NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  due_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_assignments_class ON public.teacher_assignments(class_id);
CREATE INDEX IF NOT EXISTS idx_assignments_institution ON public.teacher_assignments(institution_id);

-- 7. Learning Progress (Idempotent, deduplicated student progress records)
CREATE TABLE IF NOT EXISTS public.learning_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  institution_id uuid NULL REFERENCES public.institutions(id) ON DELETE SET NULL,
  client_record_id text NOT NULL,
  schema_version text NOT NULL DEFAULT '1.7.0-stage5b20',
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, client_record_id)
);
CREATE INDEX IF NOT EXISTS idx_learning_progress_user ON public.learning_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_progress_institution ON public.learning_progress(institution_id);

-- 8. Assessment Attempts (Educational self-assessment & class attempt history — never clinical competency)
CREATE TABLE IF NOT EXISTS public.assessment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  institution_id uuid NULL REFERENCES public.institutions(id) ON DELETE SET NULL,
  class_id uuid NULL REFERENCES public.classes(id) ON DELETE SET NULL,
  client_attempt_id text NOT NULL,
  assessment_id text NOT NULL,
  assessment_type text NOT NULL,
  total_questions integer NOT NULL CHECK (total_questions >= 0),
  correct_count integer NOT NULL CHECK (correct_count >= 0),
  accuracy_percent integer NOT NULL CHECK (accuracy_percent BETWEEN 0 AND 100),
  time_spent_seconds integer NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, client_attempt_id)
);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user ON public.assessment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_institution ON public.assessment_attempts(institution_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_class ON public.assessment_attempts(class_id);

-- 9. Audit Events (Append-only security & administrative audit trail)
CREATE TABLE IF NOT EXISTS public.audit_events (
  id bigserial PRIMARY KEY,
  actor_user_id uuid NULL,
  institution_id uuid NULL REFERENCES public.institutions(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_table text NOT NULL,
  target_id text NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_events_institution ON public.audit_events(institution_id);
CREATE INDEX IF NOT EXISTS idx_audit_events_actor ON public.audit_events(actor_user_id);
