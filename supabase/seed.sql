-- ============================================================================
-- Oakridge International School — Idempotent Base Seed Data
-- Run AFTER 20261223000001_initial_schema.sql.
-- Does NOT create hardcoded auth user passwords.
-- ============================================================================

-- 1. Existing 7 AI Agents ONLY (Phase 3 Registry)
insert into public.ai_agents (id, name, title, short_description, admin_status, connection_status)
values
  ('zoya', 'Zoya', 'WhatsApp Automation Agent', 'Handles school WhatsApp communication: absence, late, and correction alerts, fee reminders, and announcements.', 'active', 'awaiting_framework'),
  ('ancy', 'Ancy', 'Frontline Voice Agent', 'AI voice enquiry assistant for general school enquiries, admissions info, and routing.', 'active', 'awaiting_framework'),
  ('nila', 'Nila', 'Front Desk Agent', 'Supports front desk operations, visitor workflows, appointments, and enquiry lookup.', 'active', 'awaiting_framework'),
  ('mark', 'Mark', 'Business Lead Agent', 'Tracks prospective student enquiries, follow-up prioritisation, and admission pipeline analytics.', 'active', 'awaiting_framework'),
  ('meera', 'Meera', 'Member Lifecycle Agent', 'Monitors admission progress, incomplete documents, and student lifecycle records.', 'active', 'awaiting_framework'),
  ('tara', 'Tara', 'Finance Agent', 'Tracks student fees, outstanding balances, discrepancies, and financial report summaries.', 'active', 'awaiting_framework'),
  ('amy', 'Amy', 'HR Agent', 'Assists Principal and HR-authorized office staff with recruitment, onboarding, and leave tracking.', 'active', 'awaiting_framework')
on conflict (id) do nothing;

-- 2. Default Attendance Policy & Approved Template Placeholders (Phase 5)
insert into public.attendance_policy_settings (
  id, notifications_enabled, notify_on_absence, notify_on_late, notify_on_correction,
  correction_window_days, low_attendance_threshold_pct, max_retries,
  template_absence, template_late, template_correction
)
values (
  1, true, true, false, true, 3, 85, 3,
  'Dear Parent/Guardian, your child [Student Name] of [Class/Section] has been marked absent on [Date]. Please contact the school if you require clarification.',
  'Dear Parent/Guardian, your child [Student Name] of [Class/Section] has been marked late on [Date].',
  'Dear Parent/Guardian, the attendance record for [Student Name] on [Date] has been updated. The corrected status is [Status].'
)
on conflict (id) do nothing;

-- 3. Default School Information (Phase 6)
insert into public.school_information (
  id, school_name, phone, email, address, working_hours, admission_overview, department_contacts, faqs
)
values (
  1,
  'Oakridge International School',
  '+91 80 4123 7800',
  'admissions@oakridge.edu',
  '42 Knowledge Park Road, Indiranagar, Bengaluru 560038',
  'Monday–Saturday, 8:00 AM – 4:00 PM',
  'Admissions are open for Grades 1–12 across Term 1 and Term 2 based on seat availability and document verification.',
  '[{"department":"Admissions","contact":"admissions@oakridge.edu"},{"department":"Front Desk","contact":"+91 80 4123 7801"},{"department":"Accounts","contact":"finance@oakridge.edu"}]'::jsonb,
  '[{"question":"What documents are required?","answer":"Birth certificate, previous academic records, transfer certificate, student photograph, and address proof."}]'::jsonb
)
on conflict (id) do nothing;

-- 4. Active Academic Year & Terms (Phase 4)
insert into public.academic_years (label, start_date, end_date, is_active)
values ('2025-26', '2025-06-01', '2026-04-30', true)
on conflict (label) do nothing;

insert into public.academic_terms (academic_year_id, name, start_date, end_date)
select id, 'Term 1', '2025-06-01', '2025-10-31' from public.academic_years where label = '2025-26'
on conflict (academic_year_id, name) do nothing;

insert into public.academic_terms (academic_year_id, name, start_date, end_date)
select id, 'Term 2', '2025-11-01', '2026-04-30' from public.academic_years where label = '2025-26'
on conflict (academic_year_id, name) do nothing;
