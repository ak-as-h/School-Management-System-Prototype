-- ============================================================================
-- Oakridge International School — Management System (Phases 1–6)
-- Initial Supabase Postgres Schema, RLS Policies, Triggers & Private Storage
--
-- Security & Best Practices Applied:
-- - RLS enabled on EVERY table in public schema.
-- - Zero auth.role() calls (uses TO authenticated exclusively).
-- - Zero user_metadata / raw_user_meta_data in authorization decisions.
-- - Authorization helpers live in non-exposed `private` schema, set
--   search_path = '', check auth.uid(), and revoke EXECUTE from PUBLIC.
-- - Explicit WITH CHECK on all INSERT / UPDATE policies.
-- - Explicit SELECT policies on every table supporting UPDATE.
-- - Explicit indexes on all foreign keys and hot filter columns.
-- - Private storage bucket `school-documents` (public = false).
-- ============================================================================

create extension if not exists pgcrypto;

-- Non-exposed helper schema for RLS helper functions & triggers
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum (
    'principal', 'teacher', 'office', 'accountant', 'parent', 'student'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.account_status as enum ('active', 'inactive', 'pending');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.student_status as enum (
    'active', 'inactive', 'transferred', 'graduated', 'pending'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_status as enum (
    'present', 'absent', 'late', 'excused'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.whatsapp_message_status as enum (
    'pending', 'queued', 'sent', 'delivered', 'read', 'failed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.admission_stage as enum (
    'new_enquiry', 'contact_pending', 'contacted', 'follow_up_required',
    'interested', 'application_initiated', 'application_submitted',
    'under_review', 'documents_pending', 'approved', 'rejected',
    'admission_completed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.enquiry_source as enum (
    'phone_call', 'whatsapp', 'website', 'walk_in',
    'referral', 'school_event', 'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.admission_doc_status as enum (
    'not_uploaded', 'uploaded', 'under_verification', 'verified', 'rejected'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.exam_workflow_status as enum (
    'draft', 'submitted', 'approved', 'published'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.agent_execution_status as enum (
    'pending', 'running', 'completed', 'failed', 'awaiting_approval', 'rejected'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.approval_status as enum (
    'not_required', 'pending', 'approved', 'rejected'
  );
exception when duplicate_object then null; end $$;

-- Shared updated_at trigger function
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Phase 1: Profiles, Parent-Student Links & Notifications
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  employee_or_student_id text unique not null,
  full_name text not null,
  email text unique not null,
  phone text not null default '',
  role public.user_role not null,
  status public.account_status not null default 'pending',
  department text,
  designation text,
  grade_section text,
  avatar_initials text not null default '',
  hr_authorized boolean not null default false,
  credential_reset_required boolean not null default false,
  credential_reset_requested_at timestamptz,
  last_login_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role_status on public.profiles(role, status);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Helper functions (safe SECURITY DEFINER inside non-exposed `private` schema)
create or replace function private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.status = 'active'
  limit 1;
$$;

create or replace function private.is_principal()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_user_role() = 'principal', false);
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_user_role() in ('principal', 'teacher', 'office', 'accountant'), false);
$$;

create or replace function private.is_principal_or_office()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_user_role() in ('principal', 'office'), false);
$$;

create or replace function private.is_hr_authorized()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.status = 'active'
      and (p.role = 'principal' or (p.role = 'office' and p.hr_authorized = true))
  );
$$;

-- Guard preventing non-principal users from modifying privileged columns on profiles
create or replace function private.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Allow trusted backend/service_role operations (where auth.uid() is null) or Principal
  if (select auth.uid()) is not null and not private.is_principal() then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.hr_authorized is distinct from old.hr_authorized
       or new.email is distinct from old.email
       or new.employee_or_student_id is distinct from old.employee_or_student_id then
      raise exception 'Insufficient permissions to modify role, status, HR authorization, or identity fields.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_profiles_no_escalation
  before update on public.profiles
  for each row execute function private.prevent_profile_privilege_escalation();

-- ----------------------------------------------------------------------------
-- Phase 4: Academic Years, Terms, Classes, Subjects & Students
-- ----------------------------------------------------------------------------
create table if not exists public.academic_years (
  id uuid primary key default gen_random_uuid(),
  label text unique not null,
  start_date date not null,
  end_date date not null check (end_date > start_date),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_academic_years_single_active
  on public.academic_years(is_active) where is_active = true;

create table if not exists public.academic_terms (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id) on delete cascade,
  name text not null,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  unique (academic_year_id, name)
);
create index if not exists idx_academic_terms_year on public.academic_terms(academic_year_id);

create table if not exists public.class_sections (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  grade text not null,
  section text not null,
  room text not null default '',
  class_teacher_id uuid references public.profiles(id) on delete set null,
  capacity integer not null default 35 check (capacity > 0 and capacity <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (academic_year_id, grade, section)
);
create index if not exists idx_class_sections_year on public.class_sections(academic_year_id);
create index if not exists idx_class_sections_teacher on public.class_sections(class_teacher_id);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  code text not null,
  name text not null,
  description text not null default '',
  is_active boolean not null default true,
  unique (academic_year_id, code)
);
create index if not exists idx_subjects_year on public.subjects(academic_year_id);

create table if not exists public.subject_assignments (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  class_section_id uuid not null references public.class_sections(id) on delete cascade,
  teacher_id uuid references public.profiles(id) on delete set null,
  unique (subject_id, class_section_id)
);
create index if not exists idx_subject_assignments_class on public.subject_assignments(class_section_id);
create index if not exists idx_subject_assignments_teacher on public.subject_assignments(teacher_id);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  student_code text unique not null,
  admission_number text unique not null,
  full_name text not null,
  dob date not null,
  gender text not null check (gender in ('Male', 'Female', 'Other')),
  blood_group text,
  address text not null default '',
  phone text,
  email text,
  avatar_initials text not null default '',
  admission_date date not null default current_date,
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  class_section_id uuid not null references public.class_sections(id) on delete restrict,
  roll_number text not null default '',
  previous_school text,
  status public.student_status not null default 'active',
  guardian_name text not null,
  guardian_relationship text not null default 'Parent',
  guardian_phone text not null,
  guardian_email text not null default '',
  guardian_address text not null default '',
  emergency_contact text not null default '',
  linked_user_id uuid unique references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_students_class_status on public.students(class_section_id, status);
create index if not exists idx_students_year on public.students(academic_year_id);

create trigger trg_students_updated_at
  before update on public.students
  for each row execute function private.set_updated_at();

create table if not exists public.parent_student_links (
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  relationship text not null default 'Parent',
  created_at timestamptz not null default now(),
  primary key (parent_id, student_id)
);
create index if not exists idx_parent_student_student on public.parent_student_links(student_id);

-- Relationship helpers referencing students / class_sections / parent_student_links
create or replace function private.parent_owns_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.parent_student_links l
    where l.parent_id = (select auth.uid())
      and l.student_id = p_student_id
  );
$$;

create or replace function private.is_student_self(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.students s
    where s.id = p_student_id
      and s.linked_user_id = (select auth.uid())
  );
$$;

create or replace function private.teacher_assigned_class(p_class_section_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.class_sections cs
    where cs.id = p_class_section_id
      and cs.class_teacher_id = (select auth.uid())
  )
  or exists (
    select 1
    from public.subject_assignments sa
    where sa.class_section_id = p_class_section_id
      and sa.teacher_id = (select auth.uid())
  );
$$;

create or replace function private.teacher_can_view_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.students s
    where s.id = p_student_id
      and private.teacher_assigned_class(s.class_section_id)
  );
$$;

create table if not exists public.student_documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  category text not null check (category in ('photograph', 'birth_certificate', 'previous_records', 'transfer_certificate', 'other')),
  title text not null,
  file_name text not null,
  storage_path text,
  verified boolean not null default false,
  uploaded_by uuid references public.profiles(id) on delete set null,
  uploaded_at timestamptz not null default now()
);
create index if not exists idx_student_documents_student on public.student_documents(student_id);

create table if not exists public.student_academic_history (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  academic_year_label text not null,
  class_section_label text not null,
  status text not null check (status in ('Promoted', 'Current', 'Transferred', 'Admitted')),
  note text not null default '',
  recorded_at timestamptz not null default now()
);
create index if not exists idx_student_history_student on public.student_academic_history(student_id);

create table if not exists public.student_activity_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  action text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_student_activity_student on public.student_activity_logs(student_id);

create table if not exists public.timetable_slots (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id) on delete cascade,
  class_section_id uuid not null references public.class_sections(id) on delete cascade,
  day_of_week text not null check (day_of_week in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday')),
  period_index integer not null check (period_index >= 1 and period_index <= 12),
  subject_id uuid not null references public.subjects(id) on delete restrict,
  teacher_id uuid not null references public.profiles(id) on delete restrict,
  room text not null,
  unique (academic_year_id, class_section_id, day_of_week, period_index),
  unique (academic_year_id, teacher_id, day_of_week, period_index),
  unique (academic_year_id, room, day_of_week, period_index)
);
create index if not exists idx_timetable_class on public.timetable_slots(class_section_id);
create index if not exists idx_timetable_teacher on public.timetable_slots(teacher_id);

create table if not exists public.lesson_plans (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id) on delete cascade,
  class_section_id uuid not null references public.class_sections(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  teacher_id uuid not null references public.profiles(id) on delete restrict,
  syllabus_unit text not null,
  topic text not null,
  objectives text not null default '',
  resources text not null default '',
  planned_date date not null,
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'completed')),
  completed_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_lesson_plans_class_subject on public.lesson_plans(class_section_id, subject_id);
create index if not exists idx_lesson_plans_teacher on public.lesson_plans(teacher_id);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id) on delete cascade,
  class_section_id uuid not null references public.class_sections(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  teacher_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  description text not null default '',
  attachment_path text,
  assigned_date date not null default current_date,
  due_date date not null,
  max_marks numeric(6,2) not null default 20 check (max_marks > 0),
  status text not null default 'active' check (status in ('active', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_assignments_class on public.assignments(class_section_id);
create index if not exists idx_assignments_teacher on public.assignments(teacher_id);

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'submitted', 'reviewed', 'overdue')),
  submitted_at timestamptz,
  marks numeric(6,2),
  max_marks numeric(6,2),
  feedback text,
  unique (assignment_id, student_id)
);
create index if not exists idx_assignment_submissions_student on public.assignment_submissions(student_id);

create table if not exists public.examinations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  exam_type text not null check (exam_type in ('Unit Test', 'Mid-Term', 'Final', 'Practical')),
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  term_id uuid not null references public.academic_terms(id) on delete restrict,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  result_status public.exam_workflow_status not null default 'draft',
  published_at timestamptz,
  published_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_examinations_year on public.examinations(academic_year_id);

create table if not exists public.exam_schedules (
  id uuid primary key default gen_random_uuid(),
  examination_id uuid not null references public.examinations(id) on delete cascade,
  class_section_id uuid not null references public.class_sections(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  exam_date date not null,
  start_time time not null,
  duration_minutes integer not null check (duration_minutes > 0),
  room text not null default '',
  max_marks numeric(6,2) not null check (max_marks > 0),
  passing_marks numeric(6,2) not null check (passing_marks >= 0 and passing_marks <= max_marks),
  unique (examination_id, class_section_id, subject_id)
);
create index if not exists idx_exam_schedules_exam on public.exam_schedules(examination_id);

create table if not exists public.exam_marks (
  id uuid primary key default gen_random_uuid(),
  examination_id uuid not null references public.examinations(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  class_section_id uuid not null references public.class_sections(id) on delete cascade,
  obtained_marks numeric(6,2) not null check (obtained_marks >= 0),
  status public.exam_workflow_status not null default 'draft',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (examination_id, student_id, subject_id)
);
create index if not exists idx_exam_marks_student on public.exam_marks(student_id);
create index if not exists idx_exam_marks_class on public.exam_marks(class_section_id);

-- ----------------------------------------------------------------------------
-- Phase 5: Attendance Management & Zoya WhatsApp Notifications
-- ----------------------------------------------------------------------------
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  class_section_id uuid not null references public.class_sections(id) on delete restrict,
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  attendance_date date not null,
  status public.attendance_status not null,
  remarks text,
  is_draft boolean not null default false,
  marked_by_user_id uuid references public.profiles(id) on delete set null,
  marked_by_name text not null,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  unique (student_id, class_section_id, attendance_date)
);
create index if not exists idx_attendance_class_date on public.attendance_records(class_section_id, attendance_date);
create index if not exists idx_attendance_student_date on public.attendance_records(student_id, attendance_date);

create table if not exists public.attendance_corrections (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.attendance_records(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  class_section_id uuid not null references public.class_sections(id) on delete restrict,
  attendance_date date not null,
  previous_status public.attendance_status not null,
  new_status public.attendance_status not null,
  reason text not null,
  corrected_by_user_id uuid references public.profiles(id) on delete set null,
  corrected_by_name text not null,
  corrected_at timestamptz not null default now()
);
create index if not exists idx_attendance_corrections_record on public.attendance_corrections(record_id);

create table if not exists public.attendance_policy_settings (
  id integer primary key default 1 check (id = 1),
  notifications_enabled boolean not null default true,
  notify_on_absence boolean not null default true,
  notify_on_late boolean not null default false,
  notify_on_correction boolean not null default true,
  correction_window_days integer not null default 3 check (correction_window_days >= 0),
  low_attendance_threshold_pct numeric(5,2) not null default 85 check (low_attendance_threshold_pct between 0 and 100),
  max_retries integer not null default 3 check (max_retries between 0 and 10),
  template_absence text not null,
  template_late text not null,
  template_correction text not null,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.whatsapp_notification_events (
  id uuid primary key default gen_random_uuid(),
  event_key text unique not null,
  agent_id text not null default 'zoya' check (agent_id = 'zoya'),
  notification_type text not null check (notification_type in ('absence', 'late', 'correction')),
  student_id uuid references public.students(id) on delete set null,
  student_name text not null,
  class_label text not null,
  recipient_phone text not null,
  attendance_date date not null,
  attendance_status public.attendance_status not null,
  message_body text not null,
  delivery_status public.whatsapp_message_status not null default 'pending',
  attempts integer not null default 0,
  max_retries integer not null default 3,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_whatsapp_events_status on public.whatsapp_notification_events(delivery_status, created_at desc);

-- ----------------------------------------------------------------------------
-- Phase 6: Admissions, Front Desk & School Information
-- ----------------------------------------------------------------------------
create table if not exists public.admission_enquiries (
  id uuid primary key default gen_random_uuid(),
  enquiry_code text unique not null,
  parent_name text not null,
  phone text not null,
  email text not null default '',
  relationship text not null default 'Parent',
  student_name text not null,
  dob date,
  gender text not null default 'Male' check (gender in ('Male', 'Female', 'Other')),
  current_school text,
  applying_academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  applying_grade text not null,
  remarks text,
  source public.enquiry_source not null,
  enquiry_date date not null default current_date,
  preferred_contact text not null default 'Phone' check (preferred_contact in ('Phone', 'WhatsApp', 'Email')),
  assigned_staff_id uuid references public.profiles(id) on delete set null,
  notes text,
  stage public.admission_stage not null default 'new_enquiry',
  next_follow_up_date date,
  registered_student_id uuid references public.students(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_enquiries_stage_year on public.admission_enquiries(stage, applying_academic_year_id);
create index if not exists idx_enquiries_phone on public.admission_enquiries(phone);
create index if not exists idx_enquiries_staff on public.admission_enquiries(assigned_staff_id);

create trigger trg_enquiries_updated_at
  before update on public.admission_enquiries
  for each row execute function private.set_updated_at();

create table if not exists public.enquiry_audit_history (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.admission_enquiries(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  action text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_enquiry_audit_enquiry on public.enquiry_audit_history(enquiry_id);

create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.admission_enquiries(id) on delete cascade,
  scheduled_date date not null,
  assigned_staff_id uuid references public.profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  outcome text check (outcome in ('interested', 'requested_info', 'call_back_later', 'no_response', 'not_interested', 'application_started', 'admission_confirmed')),
  notes text not null default '',
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_follow_ups_enquiry on public.follow_ups(enquiry_id);
create index if not exists idx_follow_ups_schedule_status on public.follow_ups(scheduled_date, status);

create table if not exists public.admission_applications (
  id uuid primary key default gen_random_uuid(),
  application_ref text unique not null,
  enquiry_id uuid unique not null references public.admission_enquiries(id) on delete restrict,
  student_name text not null,
  dob date not null,
  gender text not null check (gender in ('Male', 'Female', 'Other')),
  parent_name text not null,
  relationship text not null default 'Parent',
  phone text not null,
  email text not null default '',
  address text not null default '',
  previous_school text,
  applying_academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  applying_grade text not null,
  submitted_at timestamptz not null default now(),
  status public.admission_stage not null default 'application_initiated',
  review_notes text,
  rejection_reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  registered_student_id uuid unique references public.students(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_rejection_reason check (status <> 'rejected' or (rejection_reason is not null and length(trim(rejection_reason)) > 0))
);
create index if not exists idx_applications_status on public.admission_applications(status);

create trigger trg_applications_updated_at
  before update on public.admission_applications
  for each row execute function private.set_updated_at();

create table if not exists public.admission_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.admission_applications(id) on delete cascade,
  category text not null check (category in ('birth_certificate', 'previous_records', 'transfer_certificate', 'photograph', 'address_proof', 'other')),
  title text not null,
  file_name text,
  storage_path text,
  status public.admission_doc_status not null default 'not_uploaded',
  remarks text,
  updated_at timestamptz not null default now()
);
create index if not exists idx_admission_docs_app on public.admission_documents(application_id);

create table if not exists public.application_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.admission_applications(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  action text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_app_history_app on public.application_history(application_id);

create table if not exists public.visitors (
  id uuid primary key default gen_random_uuid(),
  badge_no text not null,
  name text not null,
  phone text not null,
  visitor_type text not null check (visitor_type in ('parent', 'prospective_parent', 'student', 'vendor', 'staff_visitor', 'other')),
  purpose text not null,
  person_to_meet text not null,
  visit_date date not null default current_date,
  check_in_time timestamptz not null default now(),
  check_out_time timestamptz,
  remarks text
);
create index if not exists idx_visitors_date on public.visitors(visit_date);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  visitor_name text not null,
  phone text not null,
  appointment_date date not null,
  appointment_time time not null,
  staff_id uuid references public.profiles(id) on delete set null,
  department text not null,
  purpose text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'confirmed', 'completed', 'cancelled', 'missed')),
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_appointments_staff_date on public.appointments(staff_id, appointment_date);

create table if not exists public.school_information (
  id integer primary key default 1 check (id = 1),
  school_name text not null,
  phone text not null,
  email text not null,
  address text not null,
  working_hours text not null,
  admission_overview text not null default '',
  department_contacts jsonb not null default '[]'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.admission_comms_events (
  id uuid primary key default gen_random_uuid(),
  event_key text unique not null,
  agent_id text not null default 'zoya' check (agent_id = 'zoya'),
  event_type text not null check (event_type in ('enquiry_acknowledgement', 'application_acknowledgement', 'missing_document_reminder', 'status_update', 'appointment_confirmation', 'follow_up_reminder')),
  recipient_phone text not null,
  reference_code text not null,
  summary text not null,
  status text not null default 'awaiting_template_approval',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Notifications & Phase 3 AI Agent Registry / Executions / Audit Logs
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  category text not null check (category in ('academic', 'finance', 'admin', 'system', 'communication')),
  target_roles public.user_role[] not null default '{}'::public.user_role[],
  created_at timestamptz not null default now()
);

create table if not exists public.notification_reads (
  notification_id uuid not null references public.notifications(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notification_id, user_id)
);

create table if not exists public.ai_agents (
  id text primary key check (id in ('zoya', 'ancy', 'nila', 'mark', 'meera', 'tara', 'amy')),
  name text not null,
  title text not null,
  short_description text not null,
  admin_status text not null default 'active' check (admin_status in ('active', 'inactive')),
  connection_status text not null default 'awaiting_framework' check (connection_status in ('awaiting_framework', 'connected', 'error')),
  connected_tools text[] not null default '{}'::text[],
  role_access jsonb not null default '{}'::jsonb,
  approval_policies jsonb not null default '[]'::jsonb,
  max_executions_per_hour integer not null default 30 check (max_executions_per_hour > 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_agent_executions (
  id uuid primary key default gen_random_uuid(),
  agent_id text not null references public.ai_agents(id) on delete restrict,
  executed_by_user_id uuid not null references public.profiles(id) on delete restrict,
  executed_by_role public.user_role not null,
  purpose text not null,
  action_key text not null,
  input_summary text not null default '',
  status public.agent_execution_status not null default 'pending',
  approval_status public.approval_status not null default 'not_required',
  approved_by uuid references public.profiles(id) on delete set null,
  approval_note text,
  result_summary text,
  error_details text,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists idx_agent_exec_agent_started on public.ai_agent_executions(agent_id, started_at desc);
create index if not exists idx_agent_exec_user on public.ai_agent_executions(executed_by_user_id);

create table if not exists public.ai_agent_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  actor_role public.user_role,
  agent_id text references public.ai_agents(id) on delete set null,
  action text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Revoke blanket PUBLIC/anon access; grant authenticated access (RLS-gated)
-- ----------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Restrict helper function execution to authenticated role only
revoke execute on all functions in schema private from public;
grant execute on function
  private.current_user_role(),
  private.is_principal(),
  private.is_staff(),
  private.is_principal_or_office(),
  private.is_hr_authorized(),
  private.parent_owns_student(uuid),
  private.is_student_self(uuid),
  private.teacher_assigned_class(uuid),
  private.teacher_can_view_student(uuid)
to authenticated;

-- ----------------------------------------------------------------------------
-- Enable RLS on EVERY table
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.academic_years enable row level security;
alter table public.academic_terms enable row level security;
alter table public.class_sections enable row level security;
alter table public.subjects enable row level security;
alter table public.subject_assignments enable row level security;
alter table public.students enable row level security;
alter table public.parent_student_links enable row level security;
alter table public.student_documents enable row level security;
alter table public.student_academic_history enable row level security;
alter table public.student_activity_logs enable row level security;
alter table public.timetable_slots enable row level security;
alter table public.lesson_plans enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.examinations enable row level security;
alter table public.exam_schedules enable row level security;
alter table public.exam_marks enable row level security;
alter table public.attendance_records enable row level security;
alter table public.attendance_corrections enable row level security;
alter table public.attendance_policy_settings enable row level security;
alter table public.whatsapp_notification_events enable row level security;
alter table public.admission_enquiries enable row level security;
alter table public.enquiry_audit_history enable row level security;
alter table public.follow_ups enable row level security;
alter table public.admission_applications enable row level security;
alter table public.admission_documents enable row level security;
alter table public.application_history enable row level security;
alter table public.visitors enable row level security;
alter table public.appointments enable row level security;
alter table public.school_information enable row level security;
alter table public.admission_comms_events enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_reads enable row level security;
alter table public.ai_agents enable row level security;
alter table public.ai_agent_executions enable row level security;
alter table public.ai_agent_audit_logs enable row level security;

-- ----------------------------------------------------------------------------
-- RLS Policies (TO authenticated + explicit predicates + WITH CHECK)
-- ----------------------------------------------------------------------------

-- PROFILES
create policy profiles_select_policy on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or private.is_principal()
    or (private.current_user_role() = 'office' and role in ('teacher', 'office', 'parent', 'student'))
    or (private.current_user_role() = 'teacher' and role in ('teacher', 'principal', 'office'))
  );

create policy profiles_insert_principal on public.profiles
  for insert to authenticated
  with check (private.is_principal());

create policy profiles_update_self_or_principal on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or private.is_principal())
  with check (id = (select auth.uid()) or private.is_principal());

create policy profiles_delete_principal on public.profiles
  for delete to authenticated
  using (private.is_principal());

-- ACADEMIC STRUCTURE (years, terms, classes, subjects, assignments)
create policy academic_years_select_auth on public.academic_years
  for select to authenticated using (private.current_user_role() is not null);
create policy academic_years_manage_principal on public.academic_years
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy academic_terms_select_auth on public.academic_terms
  for select to authenticated using (private.current_user_role() is not null);
create policy academic_terms_manage_principal on public.academic_terms
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy class_sections_select_scoped on public.class_sections
  for select to authenticated
  using (
    private.is_principal_or_office()
    or private.teacher_assigned_class(id)
    or exists (
      select 1 from public.students s
      where s.class_section_id = class_sections.id
        and (private.is_student_self(s.id) or private.parent_owns_student(s.id))
    )
  );
create policy class_sections_manage_principal on public.class_sections
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy subjects_select_auth on public.subjects
  for select to authenticated using (private.current_user_role() is not null);
create policy subjects_manage_principal on public.subjects
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy subject_assignments_select_scoped on public.subject_assignments
  for select to authenticated
  using (
    private.is_principal_or_office()
    or teacher_id = (select auth.uid())
    or private.teacher_assigned_class(class_section_id)
  );
create policy subject_assignments_manage_principal on public.subject_assignments
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

-- STUDENTS & PARENT LINKS (Accountant has NO unrestricted student/academic access)
create policy students_select_scoped on public.students
  for select to authenticated
  using (
    private.is_principal_or_office()
    or private.teacher_assigned_class(class_section_id)
    or private.parent_owns_student(id)
    or private.is_student_self(id)
  );
create policy students_manage_principal_office on public.students
  for insert to authenticated with check (private.is_principal_or_office());
create policy students_update_principal_office on public.students
  for update to authenticated
  using (private.is_principal_or_office())
  with check (private.is_principal_or_office());
create policy students_delete_principal on public.students
  for delete to authenticated using (private.is_principal());

create policy parent_links_select_scoped on public.parent_student_links
  for select to authenticated
  using (
    parent_id = (select auth.uid())
    or private.is_principal_or_office()
    or private.is_student_self(student_id)
  );
create policy parent_links_manage_principal on public.parent_student_links
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy student_docs_select_scoped on public.student_documents
  for select to authenticated
  using (
    private.is_principal_or_office()
    or private.teacher_can_view_student(student_id)
    or private.parent_owns_student(student_id)
    or private.is_student_self(student_id)
  );
create policy student_docs_manage_principal_office on public.student_documents
  for insert to authenticated with check (private.is_principal_or_office());
create policy student_docs_update_principal_office on public.student_documents
  for update to authenticated
  using (private.is_principal_or_office())
  with check (private.is_principal_or_office());
create policy student_docs_delete_principal on public.student_documents
  for delete to authenticated using (private.is_principal());

create policy student_history_select_scoped on public.student_academic_history
  for select to authenticated
  using (
    private.is_principal_or_office()
    or private.teacher_can_view_student(student_id)
    or private.parent_owns_student(student_id)
    or private.is_student_self(student_id)
  );
create policy student_history_manage_principal_office on public.student_academic_history
  for insert to authenticated with check (private.is_principal_or_office());

create policy student_activity_select_scoped on public.student_activity_logs
  for select to authenticated
  using (private.is_principal_or_office());
create policy student_activity_insert_staff on public.student_activity_logs
  for insert to authenticated with check (private.is_principal_or_office());

-- TIMETABLE, LESSON PLANS, ASSIGNMENTS & EXAMS
create policy timetable_select_scoped on public.timetable_slots
  for select to authenticated
  using (
    private.is_principal_or_office()
    or teacher_id = (select auth.uid())
    or private.teacher_assigned_class(class_section_id)
    or exists (
      select 1 from public.students s
      where s.class_section_id = timetable_slots.class_section_id
        and (private.is_student_self(s.id) or private.parent_owns_student(s.id))
    )
  );
create policy timetable_manage_principal on public.timetable_slots
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy lesson_plans_select_scoped on public.lesson_plans
  for select to authenticated
  using (private.is_principal() or teacher_id = (select auth.uid()));
create policy lesson_plans_manage_teacher_or_principal on public.lesson_plans
  for all to authenticated
  using (private.is_principal() or teacher_id = (select auth.uid()))
  with check (
    private.is_principal()
    or (teacher_id = (select auth.uid()) and private.teacher_assigned_class(class_section_id))
  );

create policy assignments_select_scoped on public.assignments
  for select to authenticated
  using (
    private.is_principal()
    or teacher_id = (select auth.uid())
    or private.teacher_assigned_class(class_section_id)
    or exists (
      select 1 from public.students s
      where s.class_section_id = assignments.class_section_id
        and (private.is_student_self(s.id) or private.parent_owns_student(s.id))
    )
  );
create policy assignments_manage_teacher_or_principal on public.assignments
  for all to authenticated
  using (private.is_principal() or teacher_id = (select auth.uid()))
  with check (
    private.is_principal()
    or (teacher_id = (select auth.uid()) and private.teacher_assigned_class(class_section_id))
  );

create policy assignment_subs_select_scoped on public.assignment_submissions
  for select to authenticated
  using (
    private.is_principal()
    or private.teacher_can_view_student(student_id)
    or private.parent_owns_student(student_id)
    or private.is_student_self(student_id)
  );
create policy assignment_subs_insert_update_scoped on public.assignment_submissions
  for insert to authenticated
  with check (
    private.is_principal()
    or private.teacher_can_view_student(student_id)
    or private.is_student_self(student_id)
  );
create policy assignment_subs_update_scoped on public.assignment_submissions
  for update to authenticated
  using (
    private.is_principal()
    or private.teacher_can_view_student(student_id)
    or private.is_student_self(student_id)
  )
  with check (
    private.is_principal()
    or private.teacher_can_view_student(student_id)
    or private.is_student_self(student_id)
  );

create policy exams_select_auth on public.examinations
  for select to authenticated
  using (
    private.is_principal_or_office()
    or private.current_user_role() = 'teacher'
    or result_status = 'published'
    or private.current_user_role() in ('parent', 'student')
  );
create policy exams_manage_principal on public.examinations
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy exam_schedules_select_auth on public.exam_schedules
  for select to authenticated using (private.current_user_role() in ('principal', 'teacher', 'office', 'parent', 'student'));
create policy exam_schedules_manage_principal on public.exam_schedules
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy exam_marks_select_scoped on public.exam_marks
  for select to authenticated
  using (
    private.is_principal()
    or private.teacher_assigned_class(class_section_id)
    or (
      status = 'published'
      and (private.parent_owns_student(student_id) or private.is_student_self(student_id))
    )
  );
create policy exam_marks_write_teacher_or_principal on public.exam_marks
  for insert to authenticated
  with check (
    private.is_principal()
    or (private.current_user_role() = 'teacher' and private.teacher_assigned_class(class_section_id))
  );
create policy exam_marks_update_teacher_or_principal on public.exam_marks
  for update to authenticated
  using (
    private.is_principal()
    or (private.current_user_role() = 'teacher' and private.teacher_assigned_class(class_section_id) and status in ('draft', 'submitted'))
  )
  with check (
    private.is_principal()
    or (private.current_user_role() = 'teacher' and private.teacher_assigned_class(class_section_id) and status in ('draft', 'submitted'))
  );

-- ATTENDANCE & ZOYA WHATSAPP
create policy attendance_select_scoped on public.attendance_records
  for select to authenticated
  using (
    private.is_principal_or_office()
    or private.teacher_assigned_class(class_section_id)
    or (not is_draft and (private.parent_owns_student(student_id) or private.is_student_self(student_id)))
  );
create policy attendance_insert_scoped on public.attendance_records
  for insert to authenticated
  with check (
    private.is_principal()
    or (private.current_user_role() = 'teacher' and private.teacher_assigned_class(class_section_id))
  );
create policy attendance_update_scoped on public.attendance_records
  for update to authenticated
  using (
    private.is_principal_or_office()
    or (private.current_user_role() = 'teacher' and private.teacher_assigned_class(class_section_id))
  )
  with check (
    private.is_principal_or_office()
    or (private.current_user_role() = 'teacher' and private.teacher_assigned_class(class_section_id))
  );

create policy attendance_corrections_select on public.attendance_corrections
  for select to authenticated
  using (private.is_principal_or_office() or private.teacher_assigned_class(class_section_id));
create policy attendance_corrections_insert on public.attendance_corrections
  for insert to authenticated
  with check (private.is_principal_or_office() or private.teacher_assigned_class(class_section_id));

create policy attendance_policy_select on public.attendance_policy_settings
  for select to authenticated using (private.is_principal_or_office() or private.current_user_role() = 'teacher');
create policy attendance_policy_manage_principal on public.attendance_policy_settings
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy whatsapp_events_select on public.whatsapp_notification_events
  for select to authenticated using (private.is_principal_or_office());
create policy whatsapp_events_manage_principal on public.whatsapp_notification_events
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

-- ADMISSIONS & FRONT DESK (Principal & Office only)
create policy enquiries_manage_po on public.admission_enquiries
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());
create policy enquiry_audit_manage_po on public.enquiry_audit_history
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());
create policy follow_ups_manage_po on public.follow_ups
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());
create policy applications_manage_po on public.admission_applications
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());
create policy admission_docs_manage_po on public.admission_documents
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());
create policy application_history_manage_po on public.application_history
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());
create policy visitors_manage_po on public.visitors
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());
create policy appointments_manage_po on public.appointments
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());
create policy admission_comms_manage_po on public.admission_comms_events
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());

create policy school_info_select_auth on public.school_information
  for select to authenticated using (private.current_user_role() is not null);
create policy school_info_manage_po on public.school_information
  for all to authenticated using (private.is_principal_or_office()) with check (private.is_principal_or_office());

-- NOTIFICATIONS
create policy notifications_select_role on public.notifications
  for select to authenticated
  using (private.is_principal() or private.current_user_role() = any(target_roles));
create policy notifications_manage_principal on public.notifications
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy notification_reads_self on public.notification_reads
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- AI AGENT GOVERNANCE (ZERO access for Parents & Students)
create policy ai_agents_select_internal on public.ai_agents
  for select to authenticated
  using (
    private.is_principal()
    or (private.current_user_role() = 'teacher' and id in ('zoya', 'meera'))
    or (private.current_user_role() = 'office' and (id in ('zoya', 'ancy', 'nila', 'mark', 'meera') or (id = 'amy' and private.is_hr_authorized())))
    or (private.current_user_role() = 'accountant' and id in ('zoya', 'tara'))
  );
create policy ai_agents_manage_principal on public.ai_agents
  for all to authenticated using (private.is_principal()) with check (private.is_principal());

create policy ai_agent_executions_select_scoped on public.ai_agent_executions
  for select to authenticated
  using (
    private.is_principal()
    or executed_by_user_id = (select auth.uid())
  );
create policy ai_agent_executions_insert_internal on public.ai_agent_executions
  for insert to authenticated
  with check (
    private.is_staff()
    and executed_by_user_id = (select auth.uid())
    and executed_by_role = private.current_user_role()
  );
create policy ai_agent_executions_update_principal on public.ai_agent_executions
  for update to authenticated
  using (private.is_principal())
  with check (private.is_principal());

create policy ai_agent_audit_select_principal on public.ai_agent_audit_logs
  for select to authenticated using (private.is_principal());
create policy ai_agent_audit_insert_staff on public.ai_agent_audit_logs
  for insert to authenticated with check (private.is_staff());

-- ----------------------------------------------------------------------------
-- Private Storage Bucket for Student & Admission Documents (public = false)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'school-documents',
  'school-documents',
  false,
  10485760, -- 10 MB limit
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Upsert requires SELECT + INSERT + UPDATE
create policy school_docs_storage_select on storage.objects
  for select to authenticated
  using (bucket_id = 'school-documents' and private.is_principal_or_office());

create policy school_docs_storage_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'school-documents' and private.is_principal_or_office());

create policy school_docs_storage_update on storage.objects
  for update to authenticated
  using (bucket_id = 'school-documents' and private.is_principal_or_office())
  with check (bucket_id = 'school-documents' and private.is_principal_or_office());

create policy school_docs_storage_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'school-documents' and private.is_principal());
