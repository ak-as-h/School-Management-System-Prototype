-- ============================================================================
-- Oakridge SMS — Supabase QA Security, Integrity & Performance Hardening
-- Non-destructive migration (preserves all existing rows and data).
--
-- Fixes identified during live QA audit:
--   SEC-001: Ensure pending/inactive teachers, parents, and students are
--            blocked by helper functions (check current_user_role()).
--   SEC-002: Prevent students from self-grading assignment_submissions
--            (marks, max_marks, feedback, status = 'reviewed').
--   SEC-003: Prevent staff from spoofing actor_user_id/actor_role in
--            ai_agent_audit_logs INSERT.
--   INT-001: Validate attendance_records student belongs to the specified
--            class_section_id and academic_year_id.
--   MNT-001: Add missing updated_at triggers on 12 mutable tables.
--   PERF-001: Add leading indexes on all 32 unindexed foreign keys.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- SEC-001: Enforce active status + matching role inside private RLS helpers
-- ----------------------------------------------------------------------------
create or replace function private.parent_owns_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_user_role() = 'parent'
    and exists (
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
  select private.current_user_role() = 'student'
    and exists (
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
  select private.current_user_role() = 'teacher'
    and (
      exists (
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
      )
    );
$$;

-- ----------------------------------------------------------------------------
-- SEC-002: Prevent students from self-grading assignment_submissions
-- ----------------------------------------------------------------------------
drop policy if exists assignment_subs_insert_update_scoped on public.assignment_submissions;
create policy assignment_subs_insert_update_scoped on public.assignment_submissions
  for insert to authenticated
  with check (
    private.is_principal()
    or private.teacher_can_view_student(student_id)
    or (
      private.is_student_self(student_id)
      and status in ('pending', 'submitted')
      and marks is null
      and max_marks is null
      and feedback is null
    )
  );

drop policy if exists assignment_subs_update_scoped on public.assignment_submissions;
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
    or (
      private.is_student_self(student_id)
      and status in ('pending', 'submitted')
    )
  );

create or replace function private.prevent_student_self_grading()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and private.current_user_role() = 'student' then
    if new.marks is distinct from old.marks
       or new.max_marks is distinct from old.max_marks
       or new.feedback is distinct from old.feedback
       or new.status = 'reviewed' then
      raise exception 'Students cannot modify marks, feedback, or mark submissions as reviewed.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_assignment_subs_no_self_grade on public.assignment_submissions;
create trigger trg_assignment_subs_no_self_grade
  before update on public.assignment_submissions
  for each row execute function private.prevent_student_self_grading();

-- ----------------------------------------------------------------------------
-- SEC-003: Prevent spoofing actor_user_id / actor_role in ai_agent_audit_logs
-- ----------------------------------------------------------------------------
drop policy if exists ai_agent_audit_insert_staff on public.ai_agent_audit_logs;
create policy ai_agent_audit_insert_staff on public.ai_agent_audit_logs
  for insert to authenticated
  with check (
    private.is_staff()
    and actor_user_id = (select auth.uid())
    and actor_role = private.current_user_role()
  );

-- ----------------------------------------------------------------------------
-- INT-001: Ensure attendance_records matches student's class & academic year
-- ----------------------------------------------------------------------------
create or replace function private.validate_attendance_student_class()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.students s
    where s.id = new.student_id
      and s.class_section_id = new.class_section_id
      and s.academic_year_id = new.academic_year_id
  ) then
    raise exception 'Attendance rejected: student does not belong to the specified class section and academic year.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_attendance_validate_student_class on public.attendance_records;
create trigger trg_attendance_validate_student_class
  before insert or update on public.attendance_records
  for each row execute function private.validate_attendance_student_class();

-- ----------------------------------------------------------------------------
-- MNT-001: Add missing updated_at triggers on all remaining mutable tables
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'academic_years',
    'admission_documents',
    'ai_agents',
    'assignments',
    'attendance_policy_settings',
    'attendance_records',
    'class_sections',
    'exam_marks',
    'examinations',
    'lesson_plans',
    'school_information',
    'whatsapp_notification_events'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function private.set_updated_at();',
      tbl, tbl
    );
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- PERF-001: Add leading indexes for all 32 unindexed foreign keys
-- ----------------------------------------------------------------------------
create index if not exists idx_admission_apps_year on public.admission_applications(applying_academic_year_id);
create index if not exists idx_admission_apps_reviewed_by on public.admission_applications(reviewed_by);
create index if not exists idx_admission_enq_year on public.admission_enquiries(applying_academic_year_id);
create index if not exists idx_admission_enq_reg_student on public.admission_enquiries(registered_student_id);
create index if not exists idx_agent_audit_actor on public.ai_agent_audit_logs(actor_user_id);
create index if not exists idx_agent_audit_agent on public.ai_agent_audit_logs(agent_id);
create index if not exists idx_agent_exec_approved_by on public.ai_agent_executions(approved_by);
create index if not exists idx_app_history_actor on public.application_history(actor_id);
create index if not exists idx_assignments_year on public.assignments(academic_year_id);
create index if not exists idx_assignments_subject on public.assignments(subject_id);
create index if not exists idx_att_corr_class on public.attendance_corrections(class_section_id);
create index if not exists idx_att_corr_by on public.attendance_corrections(corrected_by_user_id);
create index if not exists idx_att_corr_student on public.attendance_corrections(student_id);
create index if not exists idx_att_policy_updated_by on public.attendance_policy_settings(updated_by);
create index if not exists idx_att_records_year on public.attendance_records(academic_year_id);
create index if not exists idx_att_records_marked_by on public.attendance_records(marked_by_user_id);
create index if not exists idx_enq_audit_actor on public.enquiry_audit_history(actor_id);
create index if not exists idx_exam_marks_subject on public.exam_marks(subject_id);
create index if not exists idx_exam_marks_updated_by on public.exam_marks(updated_by);
create index if not exists idx_exam_sched_class on public.exam_schedules(class_section_id);
create index if not exists idx_exam_sched_subject on public.exam_schedules(subject_id);
create index if not exists idx_exams_published_by on public.examinations(published_by);
create index if not exists idx_exams_term on public.examinations(term_id);
create index if not exists idx_follow_ups_staff on public.follow_ups(assigned_staff_id);
create index if not exists idx_lesson_plans_year on public.lesson_plans(academic_year_id);
create index if not exists idx_lesson_plans_subject on public.lesson_plans(subject_id);
create index if not exists idx_notif_reads_user on public.notification_reads(user_id);
create index if not exists idx_school_info_updated_by on public.school_information(updated_by);
create index if not exists idx_student_activity_actor on public.student_activity_logs(actor_id);
create index if not exists idx_student_docs_uploaded_by on public.student_documents(uploaded_by);
create index if not exists idx_timetable_subject on public.timetable_slots(subject_id);
create index if not exists idx_wa_events_student on public.whatsapp_notification_events(student_id);

-- Strict least-privilege: revoke direct EXECUTE on trigger functions
revoke execute on function private.prevent_student_self_grading() from public, anon, authenticated;
revoke execute on function private.validate_attendance_student_class() from public, anon, authenticated;

notify pgrst, 'reload schema';
