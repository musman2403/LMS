-- Script to create a test institute admin, teacher, and student in Academe LMS.
-- IMPORTANT: Run supabase/schema.sql FIRST in the Supabase Dashboard -> SQL Editor,
-- then run this script.

do $$
declare
  v_tenant_id uuid;
  v_admin_auth_id uuid;
  v_teacher_auth_id uuid;
  v_student_auth_id uuid;
  v_teacher_app_id uuid;
  v_student_app_id uuid;
  v_student_profile_id uuid;
  v_structure_id uuid;
  v_period_label text := to_char(current_date, 'FMMonth YYYY');
  v_head_tui_id uuid;
  v_head_tui_amt bigint;
  v_head_lab_id uuid;
  v_head_lab_amt bigint;
  v_admin_email text := 'admin@academe.test';
  v_teacher_email text := 'teacher@academe.test';
  v_student_email text := 'student@academe.test';
  v_password text := 'Password123!';
begin
  if to_regclass('public.tenants') is null then
    raise exception 'Schema tables do not exist yet. Run supabase/schema.sql first, then run supabase/seed_test_users.sql.';
  end if;

  -- 1. Create or reuse Tenant (triggers default permissions, fee_heads, and open fee_period)
  insert into public.tenants (name, slug, institution_type, plan_tier, status)
  values ('Academe Test Institute', 'academe-test', 'School / K-12', 'Single Campus', 'active')
  on conflict (slug) do update set name = excluded.name
  returning id into v_tenant_id;

  -- 2. Create Auth Users + Identities (idempotent)
  select id into v_admin_auth_id from auth.users where email = v_admin_email;
  if v_admin_auth_id is null then
    v_admin_auth_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, recovery_sent_at, confirmation_sent_at,
      last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    )
    values (
      '00000000-0000-0000-0000-000000000000', v_admin_auth_id, 'authenticated', 'authenticated',
      v_admin_email, crypt(v_password, gen_salt('bf')),
      now(), now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'full_name', 'Test Admin',
        'institution_name', 'Academe Test Institute',
        'workspace_slug', 'academe-test',
        'role', 'institution_admin'
      ),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    )
    values (
      gen_random_uuid(), v_admin_auth_id, v_admin_auth_id::text,
      jsonb_build_object('sub', v_admin_auth_id::text, 'email', v_admin_email, 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    );
  end if;

  select id into v_teacher_auth_id from auth.users where email = v_teacher_email;
  if v_teacher_auth_id is null then
    v_teacher_auth_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, recovery_sent_at, confirmation_sent_at,
      last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    )
    values (
      '00000000-0000-0000-0000-000000000000', v_teacher_auth_id, 'authenticated', 'authenticated',
      v_teacher_email, crypt(v_password, gen_salt('bf')),
      now(), now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'full_name', 'Test Teacher',
        'institution_name', 'Academe Test Institute',
        'workspace_slug', 'academe-test',
        'role', 'teacher'
      ),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    )
    values (
      gen_random_uuid(), v_teacher_auth_id, v_teacher_auth_id::text,
      jsonb_build_object('sub', v_teacher_auth_id::text, 'email', v_teacher_email, 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    );
  end if;

  select id into v_student_auth_id from auth.users where email = v_student_email;
  if v_student_auth_id is null then
    v_student_auth_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, recovery_sent_at, confirmation_sent_at,
      last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    )
    values (
      '00000000-0000-0000-0000-000000000000', v_student_auth_id, 'authenticated', 'authenticated',
      v_student_email, crypt(v_password, gen_salt('bf')),
      now(), now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'full_name', 'Test Student',
        'institution_name', 'Academe Test Institute',
        'workspace_slug', 'academe-test',
        'role', 'student'
      ),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    )
    values (
      gen_random_uuid(), v_student_auth_id, v_student_auth_id::text,
      jsonb_build_object('sub', v_student_auth_id::text, 'email', v_student_email, 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    );
  end if;

  -- 3. Ensure app_users IDs exist for teacher & student profiles
  select id into v_teacher_app_id from public.app_users where tenant_id = v_tenant_id and email = v_teacher_email;
  if v_teacher_app_id is null then
    insert into public.app_users (tenant_id, auth_user_id, full_name, email, role, status)
    values (v_tenant_id, v_teacher_auth_id, 'Test Teacher', v_teacher_email, 'teacher', 'active')
    returning id into v_teacher_app_id;
  end if;

  select id into v_student_app_id from public.app_users where tenant_id = v_tenant_id and email = v_student_email;
  if v_student_app_id is null then
    insert into public.app_users (tenant_id, auth_user_id, full_name, email, role, status)
    values (v_tenant_id, v_student_auth_id, 'Test Student', v_student_email, 'student', 'active')
    returning id into v_student_app_id;
  end if;

  -- 4. Seed Dashboard Profiles (used by Students, Teachers, Guardians, and Fees views)
  insert into public.teacher_profiles (
    tenant_id, user_id, employee_id, department, qualifications, subjects, assigned_sections, duty_status
  )
  values (
    v_tenant_id, v_teacher_app_id, 'TEST-FAC-001', 'Mathematics & Sciences',
    'M.Sc Mathematics', '["Algebra", "Calculus"]'::jsonb, '["Grade 10-A"]'::jsonb, 'on_duty'
  )
  on conflict (tenant_id, employee_id) do nothing;

  insert into public.student_profiles (
    tenant_id, user_id, admission_no, class_name, section_name,
    guardian_name, guardian_relation, guardian_phone, guardian_email, status_flag
  )
  values (
    v_tenant_id, v_student_app_id, 'TEST-001', 'Grade 10', 'A',
    'Test Guardian', 'Parent', '+92-300-1234567', 'guardian@academe.test', 'active'
  )
  on conflict (tenant_id, admission_no) do nothing;

  select id into v_student_profile_id
  from public.student_profiles
  where tenant_id = v_tenant_id and admission_no = 'TEST-001';

  -- 5. Seed Legacy/Summary Operational Tables
  insert into public.students (tenant_id, student_code, full_name, email, grade_level, program, status)
  select v_tenant_id, 'TEST-001', 'Test Student', v_student_email, 'Grade 10', 'Science', 'enrolled'
  where not exists (select 1 from public.students where tenant_id = v_tenant_id and student_code = 'TEST-001');

  insert into public.teachers (tenant_id, faculty_code, full_name, email, department, status)
  select v_tenant_id, 'TEST-FAC-001', 'Test Teacher', v_teacher_email, 'Math', 'on_duty'
  where not exists (select 1 from public.teachers where tenant_id = v_tenant_id and faculty_code = 'TEST-FAC-001');

  insert into public.courses (tenant_id, course_code, title, department, teacher_name, term, enrolled_count, status)
  select v_tenant_id, 'MATH-101', 'Applied Mathematics', 'Mathematics & Sciences', 'Test Teacher', 'Fall 2026', 24, 'active'
  where not exists (select 1 from public.courses where tenant_id = v_tenant_id and course_code = 'MATH-101');

  insert into public.campus_queries (tenant_id, query_code, title, submitted_by, category, priority, status, notes)
  select v_tenant_id, 'QRY-100', 'Lab schedule confirmation for Grade 10-A', 'Test Teacher', 'Academic', 'normal', 'open', 'Verify lab timing for next week.'
  where not exists (select 1 from public.campus_queries where tenant_id = v_tenant_id and query_code = 'QRY-100');

  insert into public.announcements (tenant_id, title, content, audience, created_by, created_at)
  select v_tenant_id, 'Welcome to Academe Test!', 'Use these credentials to explore the platform.', 'all', 'Super Admin', now()
  where not exists (select 1 from public.announcements where tenant_id = v_tenant_id);

  insert into public.attendance_daily (tenant_id, date, total_present, total_absent, total_leave)
  values (v_tenant_id, current_date, 10, 2, 1)
  on conflict (tenant_id, date) do nothing;

  -- 6. Seed Fee Structure, Student Fee Plan, and Sample Invoice if none exist
  select id, default_amount_minor into v_head_tui_id, v_head_tui_amt
  from public.fee_heads where tenant_id = v_tenant_id and code = 'TUI' limit 1;

  select id, default_amount_minor into v_head_lab_id, v_head_lab_amt
  from public.fee_heads where tenant_id = v_tenant_id and code = 'LAB' limit 1;

  if v_head_tui_id is not null and not exists (select 1 from public.fee_structures where tenant_id = v_tenant_id) then
    insert into public.fee_structures (tenant_id, name, class_name, term, frequency, lines)
    values (
      v_tenant_id,
      'Grade 10 Standard Plan',
      'Grade 10',
      '2026-27',
      'monthly',
      jsonb_build_array(
        jsonb_build_object('feeHeadId', v_head_tui_id, 'headName', 'Monthly Tuition Fee', 'amountMinor', v_head_tui_amt),
        jsonb_build_object('feeHeadId', v_head_lab_id, 'headName', 'Science & Robotics Lab', 'amountMinor', coalesce(v_head_lab_amt, 0))
      )
    )
    returning id into v_structure_id;

    if v_student_profile_id is not null then
      insert into public.student_fee_plans (
        tenant_id, student_profile_id, fee_structure_id, lines, override_reason, approved_by
      )
      values (
        v_tenant_id,
        v_student_profile_id,
        v_structure_id,
        jsonb_build_array(
          jsonb_build_object('feeHeadId', v_head_tui_id, 'headName', 'Monthly Tuition Fee', 'baseAmountMinor', v_head_tui_amt, 'customAmountMinor', v_head_tui_amt, 'discountType', 'none', 'discountValue', 0, 'discountTag', 'none'),
          jsonb_build_object('feeHeadId', v_head_lab_id, 'headName', 'Science & Robotics Lab', 'baseAmountMinor', coalesce(v_head_lab_amt, 0), 'customAmountMinor', coalesce(v_head_lab_amt, 0), 'discountType', 'none', 'discountValue', 0, 'discountTag', 'none')
        ),
        'Standard template assignment',
        'Test Admin'
      );

      perform public.issue_fee_invoice(
        v_tenant_id,
        v_student_profile_id,
        v_period_label,
        jsonb_build_array(
          jsonb_build_object('feeHeadId', v_head_tui_id, 'headName', 'Monthly Tuition Fee', 'grossMinor', v_head_tui_amt, 'discountMinor', 0, 'netMinor', v_head_tui_amt),
          jsonb_build_object('feeHeadId', v_head_lab_id, 'headName', 'Science & Robotics Lab', 'grossMinor', coalesce(v_head_lab_amt, 0), 'discountMinor', 0, 'netMinor', coalesce(v_head_lab_amt, 0))
        ),
        v_head_tui_amt + coalesce(v_head_lab_amt, 0),
        0,
        (current_date + interval '10 days')::date,
        'Test Admin'
      );
    end if;
  end if;

  raise notice 'Test environment ready for tenant: % (login: % / %)', v_tenant_id, v_admin_email, v_password;
end $$;
