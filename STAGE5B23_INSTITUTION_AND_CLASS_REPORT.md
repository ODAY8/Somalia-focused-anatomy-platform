# Stage 5B-23 — Institutions, Classes, Enrollment & Assignments Report

**Date:** 2026-12-28  
**Migration:** `supabase/migrations/202612280002_class_membership_assignment_policies.sql`  
**Service & UI:** `src/services/platformService.ts`, `src/components/RolePlatformDashboard.tsx`

---

## 1. Institution & Department Isolation
- Active Institution Administrators manage only their own `institution_id` (institution name, departments, members, classes, enrollments, assignments, and audit visibility).
- Cross-institution reads and writes are denied by PostgreSQL RLS (`is_active_institution_admin`, `user_belongs_to_institution`).

## 2. Classes & Student Enrollment
- Teachers and Institution Admins can create/manage classes and enroll students belonging strictly to the **same institution**.
- Students can view classes they are actively enrolled in and are **denied** creating classes or enrolling themselves into arbitrary classes (verified in Scenarios 6 & 14).
- Revoked teachers immediately lose class and student-progress visibility (verified in Scenario 10).

## 3. Teacher Assignments
- Supports all 5 database resource types (`lesson`, `dissection`, `simulation`, `case`, `assessment`) with optional due dates.
- Authorized teachers and institution admins can publish/delete assignments for their own classes; students view assignments for enrolled classes and launch the linked learning module directly from the Student Dashboard.
- Unauthorized and cross-institution teachers are denied creating or viewing assignments (verified in Scenario 15).
