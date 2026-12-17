-- Academe Multi-Tenant LMS Schema for Supabase (PostgreSQL)
-- Run this script once in the Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  institution_type text not null default 'School / K-12',
  plan_tier text not null default 'Single Campus',
  status text not null default 'active' check (status in ('active', 'onboarding', 'suspended')),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  tenant_id uuid references public.tenants (id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null check (role in ('super_admin', 'institution_admin', 'teacher', 'student')),
  created_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'contact' check (source in ('home_demo', 'contact')),
  institution_name text,
  contact_name text not null,
  email text not null,
  role text,
  inquiry_type text,
  student_count text,
  plan_interest text,
  message text,
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved')),
  created_at timestamptz not null default now()
);

-- Security helper functions used by RLS policies
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.current_user_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from public.profiles where id = auth.uid() limit 1;
$$;

-- Automatically provision tenant + profile when a user signs up via Supabase Auth
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text := nullif(trim(coalesce(new.raw_user_meta_data->>'workspace_slug', '')), '');
  v_inst_name text := nullif(trim(coalesce(new.raw_user_meta_data->>'institution_name', '')), '');
  v_inst_type text := coalesce(nullif(trim(new.raw_user_meta_data->>'institution_type'), ''), 'School / K-12');
  v_plan_tier text := coalesce(nullif(trim(new.raw_user_meta_data->>'plan_tier'), ''), 'Single Campus');
  v_full_name text := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  v_role text := coalesce(nullif(trim(new.raw_user_meta_data->>'role'), ''), 'institution_admin');
  v_tenant_id uuid;
begin
  if v_slug is not null and v_inst_name is not null then
    insert into public.tenants (name, slug, institution_type, plan_tier, status)
    values (v_inst_name, lower(v_slug), v_inst_type, v_plan_tier, 'active')
    on conflict (slug) do update set name = excluded.name
    returning id into v_tenant_id;
  end if;

  if v_role not in ('super_admin', 'institution_admin', 'teacher', 'student') then
    v_role := 'institution_admin';
  end if;

  insert into public.profiles (id, tenant_id, full_name, email, role)
  values (new.id, v_tenant_id, v_full_name, new.email, v_role)
  on conflict (id) do nothing;

  if v_tenant_id is not null then
    insert into public.app_users (
      tenant_id, auth_user_id, full_name, email, role, staff_sub_role, status
    )
    values (
      v_tenant_id,
      new.id,
      v_full_name,
      new.email,
      case when v_role in ('institution_admin', 'teacher', 'student') then v_role else 'institution_admin' end,
      case when v_role = 'institution_admin' then 'Principal' else null end,
      'active'
    )
    on conflict (tenant_id, email) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

-- Enable Row Level Security
alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.inquiries enable row level security;

-- Tenants policies
drop policy if exists "Tenants readable by members and super admins" on public.tenants;
create policy "Tenants readable by members and super admins"
  on public.tenants for select
  to authenticated
  using (
    id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "Super admins can manage tenants" on public.tenants;
create policy "Super admins can manage tenants"
  on public.tenants for all
  to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

-- Profiles policies
drop policy if exists "Users can view own profile or tenant roster" on public.profiles;
create policy "Users can view own profile or tenant roster"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or public.current_user_role() = 'super_admin'
    or (
      public.current_user_role() = 'institution_admin'
      and tenant_id = public.current_user_tenant_id()
    )
  );

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Inquiries policies (public submissions allowed, super-admin read/update)
drop policy if exists "Anyone can submit inquiries" on public.inquiries;
create policy "Anyone can submit inquiries"
  on public.inquiries for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Super admins can view inquiries" on public.inquiries;
create policy "Super admins can view inquiries"
  on public.inquiries for select
  to authenticated
  using (public.current_user_role() = 'super_admin');

drop policy if exists "Super admins can update inquiries" on public.inquiries;
create policy "Super admins can update inquiries"
  on public.inquiries for update
  to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

-- ============================================================================
-- Institute (Tenant) Operational Tables
-- ============================================================================

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  student_code text not null,
  full_name text not null,
  email text not null,
  grade_level text not null,
  program text not null default 'General Studies',
  attendance_pct integer not null default 100 check (attendance_pct between 0 and 100),
  status text not null default 'enrolled' check (status in ('enrolled', 'honors', 'leave')),
  created_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  faculty_code text not null,
  full_name text not null,
  email text not null,
  department text not null,
  sections_count integer not null default 1 check (sections_count >= 0),
  status text not null default 'on_duty' check (status in ('on_duty', 'lab_hours', 'on_leave')),
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  course_code text not null,
  title text not null,
  department text not null,
  teacher_id uuid references public.teachers (id) on delete set null,
  teacher_name text not null default 'Unassigned',
  term text not null default 'Fall 2026',
  enrolled_count integer not null default 0 check (enrolled_count >= 0),
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.campus_queries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  query_code text not null,
  title text not null,
  submitted_by text not null,
  category text not null default 'Academic' check (category in ('Academic', 'Admissions', 'Faculty', 'Platform Support')),
  priority text not null default 'normal' check (priority in ('normal', 'high')),
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  title text not null,
  content text not null,
  audience text not null default 'all' check (audience in ('all', 'students', 'teachers', 'staff')),
  created_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance_daily (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  date date not null,
  total_present integer not null default 0 check (total_present >= 0),
  total_absent integer not null default 0 check (total_absent >= 0),
  total_leave integer not null default 0 check (total_leave >= 0),
  unique (tenant_id, date)
);

create index if not exists idx_students_tenant on public.students (tenant_id);
create index if not exists idx_teachers_tenant on public.teachers (tenant_id);
create index if not exists idx_courses_tenant on public.courses (tenant_id);
create index if not exists idx_campus_queries_tenant on public.campus_queries (tenant_id);
create index if not exists idx_announcements_tenant on public.announcements (tenant_id);
create index if not exists idx_attendance_daily_tenant on public.attendance_daily (tenant_id);

alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.courses enable row level security;
alter table public.campus_queries enable row level security;

drop policy if exists "Tenant members can manage own students" on public.students;
create policy "Tenant members can manage own students"
  on public.students for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "Tenant members can manage own teachers" on public.teachers;
create policy "Tenant members can manage own teachers"
  on public.teachers for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "Tenant members can manage own courses" on public.courses;
create policy "Tenant members can manage own courses"
  on public.courses for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "Tenant members can manage own campus queries" on public.campus_queries;
create policy "Tenant members can manage own campus queries"
  on public.campus_queries for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

-- Announcements policies
alter table public.announcements enable row level security;

drop policy if exists "Tenant members can manage own announcements" on public.announcements;
create policy "Tenant members can manage own announcements"
  on public.announcements for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

-- Attendance daily policies
alter table public.attendance_daily enable row level security;

drop policy if exists "Tenant members can manage own attendance daily" on public.attendance_daily;
create policy "Tenant members can manage own attendance daily"
  on public.attendance_daily for all
  to authenticated
  using (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    tenant_id = public.current_user_tenant_id()
    or public.current_user_role() = 'super_admin'
  );

-- ============================================================================
-- Phase 2: Identity + Separate Role Profiles, Permissions & Audit Trail
-- ============================================================================

alter table public.tenants
  add column if not exists currency_code text not null default 'PKR',
  add column if not exists minor_unit_name text not null default 'paisa',
  add column if not exists fee_module_enabled boolean not null default true;

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  auth_user_id uuid references auth.users (id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  role text not null check (role in ('super_admin', 'institution_admin', 'staff', 'teacher', 'student', 'guardian')),
  staff_sub_role text check (staff_sub_role in ('Principal', 'Accountant', 'Registrar', 'Front Desk')),
  status text not null default 'active' check (status in ('active', 'suspended', 'invited', 'graduated', 'left')),
  force_password_reset boolean not null default false,
  two_factor_enabled boolean not null default false,
  last_login_at timestamptz,
  profile_photo_url text,
  notification_prefs jsonb not null default '{"email": true, "sms": false, "whatsapp": true}'::jsonb,
  created_at timestamptz not null default now(),
  unique (tenant_id, email)
);

create table if not exists public.role_permissions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  role_key text not null,
  module_key text not null,
  can_view boolean not null default false,
  can_create boolean not null default false,
  can_edit boolean not null default false,
  can_approve boolean not null default false,
  unique (tenant_id, role_key, module_key)
);

create table if not exists public.student_profiles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references public.app_users (id) on delete cascade unique,
  admission_no text not null,
  class_name text not null,
  section_name text not null default 'A',
  admission_date date not null default current_date,
  date_of_birth date,
  gender text,
  address text,
  guardian_user_id uuid references public.app_users (id) on delete set null,
  guardian_name text not null,
  guardian_relation text not null default 'Parent',
  guardian_phone text not null,
  guardian_email text,
  guardian_cnic text,
  emergency_contact text,
  previous_school text,
  documents jsonb not null default '[]'::jsonb,
  enrollment_history jsonb not null default '[]'::jsonb,
  status_flag text not null default 'active' check (status_flag in ('new', 'active', 'withdrawn')),
  cached_balance_minor bigint not null default 0,
  created_at timestamptz not null default now(),
  unique (tenant_id, admission_no)
);

create table if not exists public.teacher_profiles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references public.app_users (id) on delete cascade unique,
  employee_id text not null,
  department text not null,
  qualifications text,
  joining_date date not null default current_date,
  subjects jsonb not null default '[]'::jsonb,
  assigned_sections jsonb not null default '[]'::jsonb,
  documents jsonb not null default '[]'::jsonb,
  duty_status text not null default 'on_duty' check (duty_status in ('on_duty', 'lab_hours', 'on_leave')),
  created_at timestamptz not null default now(),
  unique (tenant_id, employee_id)
);

create table if not exists public.user_audit_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  actor_name text not null,
  target_user_id uuid references public.app_users (id) on delete set null,
  action text not null,
  before_state jsonb,
  after_state jsonb,
  note text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Phase 2: Fee Management & Append-Only Ledger (Amounts in integer minor units)
-- ============================================================================

create table if not exists public.fee_heads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  default_amount_minor bigint not null check (default_amount_minor >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, code)
);

create table if not exists public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  name text not null,
  class_name text not null,
  term text not null,
  frequency text not null check (frequency in ('one_time', 'monthly', 'per_term')),
  lines jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.student_fee_plans (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  student_profile_id uuid not null references public.student_profiles (id) on delete cascade,
  fee_structure_id uuid references public.fee_structures (id) on delete set null,
  lines jsonb not null default '[]'::jsonb,
  override_reason text,
  approved_by text,
  effective_from date not null default current_date,
  effective_to date,
  created_at timestamptz not null default now()
);

create table if not exists public.fee_periods (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  label text not null,
  start_date date not null,
  end_date date not null,
  is_locked boolean not null default false,
  locked_by text,
  locked_at timestamptz,
  unique (tenant_id, label)
);

create table if not exists public.fee_invoices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  student_profile_id uuid not null references public.student_profiles (id) on delete cascade,
  invoice_number text not null,
  period_label text not null,
  line_items jsonb not null default '[]'::jsonb,
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  late_fee_minor bigint not null default 0 check (late_fee_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  paid_minor bigint not null default 0 check (paid_minor >= 0),
  due_date date not null,
  status text not null default 'issued' check (status in ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'cancelled')),
  issued_by text not null,
  created_at timestamptz not null default now(),
  unique (tenant_id, invoice_number)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  student_profile_id uuid not null references public.student_profiles (id) on delete cascade,
  receipt_number text not null,
  idempotency_key text not null,
  amount_minor bigint not null check (amount_minor > 0),
  method text not null check (method in ('cash', 'bank_transfer', 'cheque', 'card', 'online')),
  reference_no text,
  received_by text not null,
  payment_date date not null default current_date,
  is_reversed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (tenant_id, receipt_number),
  unique (tenant_id, idempotency_key)
);

create table if not exists public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  payment_id uuid not null references public.payments (id) on delete cascade,
  invoice_id uuid not null references public.fee_invoices (id) on delete cascade,
  amount_minor bigint not null check (amount_minor > 0)
);

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  student_profile_id uuid not null references public.student_profiles (id) on delete cascade,
  account text not null default 'Student Receivable',
  entry_type text not null check (entry_type in ('debit', 'credit')),
  amount_minor bigint not null check (amount_minor > 0),
  entry_date date not null default current_date,
  reference_type text not null check (reference_type in ('invoice', 'payment', 'adjustment', 'reversal', 'discount', 'late_fine', 'refund')),
  reference_id uuid,
  reference_code text not null,
  description text not null,
  approval_status text not null default 'approved' check (approval_status in ('approved', 'pending_second_approval')),
  approved_by text,
  created_by text not null,
  created_at timestamptz not null default now()
);

-- Enforce strict append-only immutability on ledger_entries and user_audit_logs
create or replace function public.prevent_append_only_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception '% is append-only; post a reversing or adjusting entry instead.', tg_table_name;
end;
$$;

drop trigger if exists trg_ledger_append_only on public.ledger_entries;
create trigger trg_ledger_append_only
  before update or delete on public.ledger_entries
  for each row execute procedure public.prevent_append_only_mutation();

drop trigger if exists trg_audit_append_only on public.user_audit_logs;
create trigger trg_audit_append_only
  before update or delete on public.user_audit_logs
  for each row execute procedure public.prevent_append_only_mutation();

-- Atomic invoice issuing RPC (sequential number + invoice + debit ledger + cached balance)
create or replace function public.issue_fee_invoice(
  p_tenant_id uuid,
  p_student_profile_id uuid,
  p_period_label text,
  p_line_items jsonb,
  p_subtotal_minor bigint,
  p_discount_minor bigint,
  p_due_date date,
  p_issued_by text
)
returns public.fee_invoices
language plpgsql
security definer
set search_path = public
as $$
declare
  v_seq integer;
  v_invoice_no text;
  v_total_minor bigint := greatest(0, p_subtotal_minor - p_discount_minor);
  v_invoice public.fee_invoices;
begin
  if exists (
    select 1 from public.fee_periods
    where tenant_id = p_tenant_id and label = p_period_label and is_locked = true
  ) then
    raise exception 'Billing period % is locked.', p_period_label;
  end if;

  select count(*) + 1 into v_seq
  from public.fee_invoices
  where tenant_id = p_tenant_id;

  v_invoice_no := 'INV-' || to_char(current_date, 'YYYY') || '-' || lpad(v_seq::text, 4, '0');

  insert into public.fee_invoices (
    tenant_id, student_profile_id, invoice_number, period_label,
    line_items, subtotal_minor, discount_minor, late_fee_minor,
    total_minor, paid_minor, due_date, status, issued_by
  )
  values (
    p_tenant_id, p_student_profile_id, v_invoice_no, p_period_label,
    p_line_items, p_subtotal_minor, p_discount_minor, 0,
    v_total_minor, 0, p_due_date, 'issued', p_issued_by
  )
  returning * into v_invoice;

  if v_total_minor > 0 then
    insert into public.ledger_entries (
      tenant_id, student_profile_id, account, entry_type, amount_minor,
      entry_date, reference_type, reference_id, reference_code,
      description, created_by
    )
    values (
      p_tenant_id, p_student_profile_id, 'Student Receivable', 'debit', v_total_minor,
      current_date, 'invoice', v_invoice.id, v_invoice_no,
      'Fee voucher issued for ' || p_period_label, p_issued_by
    );

    update public.student_profiles
    set cached_balance_minor = cached_balance_minor + v_total_minor
    where id = p_student_profile_id;
  end if;

  return v_invoice;
end;
$$;

-- Atomic idempotent payment posting RPC
create or replace function public.record_fee_payment(
  p_tenant_id uuid,
  p_student_profile_id uuid,
  p_idempotency_key text,
  p_amount_minor bigint,
  p_method text,
  p_reference_no text,
  p_received_by text,
  p_allocations jsonb
)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.payments;
  v_payment public.payments;
  v_seq integer;
  v_receipt_no text;
  v_alloc jsonb;
  v_inv_id uuid;
  v_alloc_amt bigint;
begin
  select * into v_existing
  from public.payments
  where tenant_id = p_tenant_id and idempotency_key = p_idempotency_key;

  if found then
    return v_existing;
  end if;

  select count(*) + 1 into v_seq
  from public.payments
  where tenant_id = p_tenant_id;

  v_receipt_no := 'RCP-' || to_char(current_date, 'YYYY') || '-' || lpad(v_seq::text, 4, '0');

  insert into public.payments (
    tenant_id, student_profile_id, receipt_number, idempotency_key,
    amount_minor, method, reference_no, received_by, payment_date
  )
  values (
    p_tenant_id, p_student_profile_id, v_receipt_no, p_idempotency_key,
    p_amount_minor, p_method, p_reference_no, p_received_by, current_date
  )
  returning * into v_payment;

  for v_alloc in select * from jsonb_array_elements(p_allocations)
  loop
    v_inv_id := (v_alloc->>'invoice_id')::uuid;
    v_alloc_amt := (v_alloc->>'amount_minor')::bigint;

    insert into public.payment_allocations (tenant_id, payment_id, invoice_id, amount_minor)
    values (p_tenant_id, v_payment.id, v_inv_id, v_alloc_amt);

    update public.fee_invoices
    set
      paid_minor = paid_minor + v_alloc_amt,
      status = case
        when paid_minor + v_alloc_amt >= total_minor then 'paid'
        else 'partially_paid'
      end
    where id = v_inv_id and tenant_id = p_tenant_id;
  end loop;

  insert into public.ledger_entries (
    tenant_id, student_profile_id, account, entry_type, amount_minor,
    entry_date, reference_type, reference_id, reference_code,
    description, created_by
  )
  values (
    p_tenant_id, p_student_profile_id, 'Student Receivable', 'credit', p_amount_minor,
    current_date, 'payment', v_payment.id, v_receipt_no,
    'Payment received via ' || p_method, p_received_by
  );

  update public.student_profiles
  set cached_balance_minor = cached_balance_minor - p_amount_minor
  where id = p_student_profile_id;

  return v_payment;
end;
$$;

-- Indexes & RLS for Phase 2 tables
create index if not exists idx_app_users_tenant on public.app_users (tenant_id);
create index if not exists idx_student_profiles_tenant on public.student_profiles (tenant_id);
create index if not exists idx_teacher_profiles_tenant on public.teacher_profiles (tenant_id);
create index if not exists idx_fee_invoices_tenant on public.fee_invoices (tenant_id, student_profile_id);
create index if not exists idx_ledger_entries_student on public.ledger_entries (tenant_id, student_profile_id, entry_date);

alter table public.app_users enable row level security;
alter table public.role_permissions enable row level security;
alter table public.student_profiles enable row level security;
alter table public.teacher_profiles enable row level security;
alter table public.user_audit_logs enable row level security;
alter table public.fee_heads enable row level security;
alter table public.fee_structures enable row level security;
alter table public.student_fee_plans enable row level security;
alter table public.fee_periods enable row level security;
alter table public.fee_invoices enable row level security;
alter table public.payments enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.ledger_entries enable row level security;

-- Tenant isolation policies
drop policy if exists "Tenant access app_users" on public.app_users;
create policy "Tenant access app_users" on public.app_users for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access role_permissions" on public.role_permissions;
create policy "Tenant access role_permissions" on public.role_permissions for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access student_profiles" on public.student_profiles;
create policy "Tenant access student_profiles" on public.student_profiles for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access teacher_profiles" on public.teacher_profiles;
create policy "Tenant access teacher_profiles" on public.teacher_profiles for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access user_audit_logs" on public.user_audit_logs;
create policy "Tenant access user_audit_logs" on public.user_audit_logs for select to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant insert user_audit_logs" on public.user_audit_logs;
create policy "Tenant insert user_audit_logs" on public.user_audit_logs for insert to authenticated
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access fee_heads" on public.fee_heads;
create policy "Tenant access fee_heads" on public.fee_heads for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access fee_structures" on public.fee_structures;
create policy "Tenant access fee_structures" on public.fee_structures for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access student_fee_plans" on public.student_fee_plans;
create policy "Tenant access student_fee_plans" on public.student_fee_plans for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access fee_periods" on public.fee_periods;
create policy "Tenant access fee_periods" on public.fee_periods for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access fee_invoices" on public.fee_invoices;
create policy "Tenant access fee_invoices" on public.fee_invoices for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access payments" on public.payments;
create policy "Tenant access payments" on public.payments for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant access payment_allocations" on public.payment_allocations;
create policy "Tenant access payment_allocations" on public.payment_allocations for all to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin')
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant read ledger_entries" on public.ledger_entries;
create policy "Tenant read ledger_entries" on public.ledger_entries for select to authenticated
  using (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

drop policy if exists "Tenant append ledger_entries" on public.ledger_entries;
create policy "Tenant append ledger_entries" on public.ledger_entries for insert to authenticated
  with check (tenant_id = public.current_user_tenant_id() or public.current_user_role() = 'super_admin');

-- Allow institution admins to update their own tenant currency/settings
drop policy if exists "Institution admins can update own tenant settings" on public.tenants;
create policy "Institution admins can update own tenant settings"
  on public.tenants for update
  to authenticated
  using (
    id = public.current_user_tenant_id()
    and public.current_user_role() = 'institution_admin'
  )
  with check (
    id = public.current_user_tenant_id()
    and public.current_user_role() = 'institution_admin'
  );

-- Auto-seed default permissions, fee heads, and open billing period when a tenant is created
create or replace function public.seed_new_tenant_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_month_start date := date_trunc('month', current_date)::date;
  v_month_end date := (date_trunc('month', current_date) + interval '1 month - 1 day')::date;
  v_month_label text := to_char(current_date, 'FMMonth YYYY');
begin
  insert into public.role_permissions (tenant_id, role_key, module_key, can_view, can_create, can_edit, can_approve)
  values
    (new.id, 'Principal', 'core', true, true, true, true),
    (new.id, 'Accountant', 'core', true, true, true, false),
    (new.id, 'Registrar', 'core', true, true, true, false),
    (new.id, 'Front Desk', 'core', true, false, false, false),
    (new.id, 'teacher', 'core', true, false, true, false),
    (new.id, 'guardian', 'core', false, false, false, false)
  on conflict (tenant_id, role_key, module_key) do nothing;

  insert into public.fee_heads (tenant_id, code, name, description, default_amount_minor)
  values
    (new.id, 'TUI', 'Monthly Tuition Fee', 'Core classroom instruction & academic access', 1500000),
    (new.id, 'LAB', 'Science & Robotics Lab', 'Laboratory consumables and robotics equipment', 250000),
    (new.id, 'TRN', 'Campus Transport', 'Monthly shuttle route service', 400000),
    (new.id, 'EXM', 'Term Examination Fee', 'Assessment printing & grading administration', 300000),
    (new.id, 'ADM', 'Admission Processing', 'One-time enrollment & ID card setup', 1000000)
  on conflict (tenant_id, code) do nothing;

  insert into public.fee_periods (tenant_id, label, start_date, end_date, is_locked)
  values (new.id, v_month_label, v_month_start, v_month_end, false)
  on conflict (tenant_id, label) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_seed_new_tenant_defaults on public.tenants;
create trigger trg_seed_new_tenant_defaults
  after insert on public.tenants
  for each row execute procedure public.seed_new_tenant_defaults();

-- Atomic payment reversal RPC (marks receipt reversed & appends reversing debit entry)
create or replace function public.reverse_fee_payment(
  p_tenant_id uuid,
  p_payment_id uuid,
  p_actor text,
  p_reason text
)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pay public.payments;
  v_alloc record;
begin
  select * into v_pay
  from public.payments
  where id = p_payment_id and tenant_id = p_tenant_id;

  if not found then
    raise exception 'Payment not found.';
  end if;
  if v_pay.is_reversed then
    raise exception 'Payment % is already reversed.', v_pay.receipt_number;
  end if;

  update public.payments
  set is_reversed = true
  where id = p_payment_id and tenant_id = p_tenant_id
  returning * into v_pay;

  for v_alloc in
    select invoice_id, amount_minor
    from public.payment_allocations
    where payment_id = p_payment_id and tenant_id = p_tenant_id
  loop
    update public.fee_invoices
    set
      paid_minor = greatest(0, paid_minor - v_alloc.amount_minor),
      status = case
        when greatest(0, paid_minor - v_alloc.amount_minor) = 0 then 'issued'
        else 'partially_paid'
      end
    where id = v_alloc.invoice_id and tenant_id = p_tenant_id;
  end loop;

  insert into public.ledger_entries (
    tenant_id, student_profile_id, account, entry_type, amount_minor,
    entry_date, reference_type, reference_id, reference_code,
    description, approval_status, approved_by, created_by
  )
  values (
    p_tenant_id, v_pay.student_profile_id, 'Student Receivable', 'debit', v_pay.amount_minor,
    current_date, 'reversal', v_pay.id, 'REV-' || v_pay.receipt_number,
    'Reversal of ' || v_pay.receipt_number || ': ' || coalesce(nullif(trim(p_reason), ''), 'Voided receipt'),
    'approved', p_actor, p_actor
  );

  update public.student_profiles
  set cached_balance_minor = cached_balance_minor + v_pay.amount_minor
  where id = v_pay.student_profile_id;

  return v_pay;
end;
$$;

-- Atomic adjustment / discount / late fine / refund ledger posting RPC
create or replace function public.post_ledger_adjustment(
  p_tenant_id uuid,
  p_student_profile_id uuid,
  p_reference_type text,
  p_amount_minor bigint,
  p_description text,
  p_created_by text,
  p_threshold_minor bigint default 500000
)
returns public.ledger_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_credit boolean := p_reference_type in ('discount', 'adjustment');
  v_needs_approval boolean := v_is_credit and p_amount_minor > p_threshold_minor;
  v_seq integer;
  v_ref_code text;
  v_entry public.ledger_entries;
begin
  select count(*) + 1 into v_seq
  from public.ledger_entries
  where tenant_id = p_tenant_id;

  v_ref_code := 'ADJ-' || lpad(v_seq::text, 4, '0');

  insert into public.ledger_entries (
    tenant_id, student_profile_id, account, entry_type, amount_minor,
    entry_date, reference_type, reference_code, description,
    approval_status, approved_by, created_by
  )
  values (
    p_tenant_id,
    p_student_profile_id,
    'Student Receivable',
    case when v_is_credit then 'credit' else 'debit' end,
    p_amount_minor,
    current_date,
    p_reference_type,
    v_ref_code,
    p_description,
    case when v_needs_approval then 'pending_second_approval' else 'approved' end,
    case when v_needs_approval then 'Pending Principal Approval' else p_created_by end,
    p_created_by
  )
  returning * into v_entry;

  update public.student_profiles
  set cached_balance_minor = cached_balance_minor + (case when v_is_credit then -p_amount_minor else p_amount_minor end)
  where id = p_student_profile_id;

  return v_entry;
end;
$$;
