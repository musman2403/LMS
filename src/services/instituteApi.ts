import { supabase } from '../lib/supabase.ts'
import type {
  CampusQueryRecord,
  CourseRecord,
  CourseStatus,
  InstituteBundle,
  QueryCategory,
  QueryPriority,
  QueryStatus,
  StudentRecord,
  StudentStatus,
  TeacherRecord,
  TeacherStatus,
  AnnouncementRecord,
  AttendanceSummary,
} from '../types/dashboard.ts'

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.')
  }
  return supabase
}

export async function fetchInstituteBundle(
  tenantId: string,
): Promise<InstituteBundle> {
  const client = requireClient()

  const [
    studentsRes,
    teachersRes,
    coursesRes,
    queriesRes,
    announcementsRes,
    attendanceRes,
  ] = await Promise.all([
    client
      .from('students')
      .select(
        'id, student_code, full_name, email, grade_level, program, attendance_pct, status',
      )
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    client
      .from('teachers')
      .select(
        'id, faculty_code, full_name, email, department, sections_count, status',
      )
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    client
      .from('courses')
      .select(
        'id, course_code, title, department, teacher_id, teacher_name, term, enrolled_count, status',
      )
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    client
      .from('campus_queries')
      .select(
        'id, query_code, title, submitted_by, category, priority, status, notes, created_at',
      )
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    client
      .from('announcements')
      .select('id, title, content, audience, created_at, created_by')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    client
      .from('attendance_daily')
      .select('date, total_present, total_absent, total_leave')
      .eq('tenant_id', tenantId)
      .order('date', { ascending: false }),
  ])

  const firstError =
    studentsRes.error ??
    teachersRes.error ??
    coursesRes.error ??
    queriesRes.error ??
    announcementsRes.error ??
    attendanceRes.error

  if (firstError) {
    throw new Error(firstError.message)
  }

  return {
    students: (studentsRes.data ?? []) as StudentRecord[],
    teachers: (teachersRes.data ?? []) as TeacherRecord[],
    courses: (coursesRes.data ?? []) as CourseRecord[],
    queries: (queriesRes.data ?? []) as CampusQueryRecord[],
    announcements: (announcementsRes.data ?? []) as AnnouncementRecord[],
    attendance: (attendanceRes.data ?? []) as AttendanceSummary[],
  }
}

export async function insertAnnouncement(
  tenantId: string,
  payload: Omit<AnnouncementRecord, 'id' | 'created_at'>,
): Promise<AnnouncementRecord> {
  const client = requireClient()
  const { data, error } = await client
    .from('announcements')
    .insert({ tenant_id: tenantId, ...payload })
    .select('id, title, content, audience, created_at, created_by')
    .single()

  if (error) throw new Error(error.message)
  return data as AnnouncementRecord
}

export async function insertStudent(
  tenantId: string,
  payload: Omit<StudentRecord, 'id'>,
): Promise<StudentRecord> {
  const client = requireClient()
  const { data, error } = await client
    .from('students')
    .insert({ tenant_id: tenantId, ...payload })
    .select(
      'id, student_code, full_name, email, grade_level, program, attendance_pct, status',
    )
    .single()

  if (error) throw new Error(error.message)
  return data as StudentRecord
}

export async function updateStudentStatusInDb(
  id: string,
  status: StudentStatus,
): Promise<void> {
  const client = requireClient()
  const { error } = await client
    .from('students')
    .update({ status })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteStudentInDb(id: string): Promise<void> {
  const client = requireClient()
  const { error } = await client.from('students').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function insertTeacher(
  tenantId: string,
  payload: Omit<TeacherRecord, 'id'>,
): Promise<TeacherRecord> {
  const client = requireClient()
  const { data, error } = await client
    .from('teachers')
    .insert({ tenant_id: tenantId, ...payload })
    .select(
      'id, faculty_code, full_name, email, department, sections_count, status',
    )
    .single()

  if (error) throw new Error(error.message)
  return data as TeacherRecord
}

export async function updateTeacherStatusInDb(
  id: string,
  status: TeacherStatus,
): Promise<void> {
  const client = requireClient()
  const { error } = await client
    .from('teachers')
    .update({ status })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function insertCourse(
  tenantId: string,
  payload: Omit<CourseRecord, 'id'>,
): Promise<CourseRecord> {
  const client = requireClient()
  const { data, error } = await client
    .from('courses')
    .insert({ tenant_id: tenantId, ...payload })
    .select(
      'id, course_code, title, department, teacher_id, teacher_name, term, enrolled_count, status',
    )
    .single()

  if (error) throw new Error(error.message)
  return data as CourseRecord
}

export async function updateCourseStatusInDb(
  id: string,
  status: CourseStatus,
): Promise<void> {
  const client = requireClient()
  const { error } = await client
    .from('courses')
    .update({ status })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function insertCampusQuery(
  tenantId: string,
  payload: {
    query_code: string
    title: string
    submitted_by: string
    category: QueryCategory
    priority: QueryPriority
    status: QueryStatus
    notes: string | null
  },
): Promise<CampusQueryRecord> {
  const client = requireClient()
  const { data, error } = await client
    .from('campus_queries')
    .insert({ tenant_id: tenantId, ...payload })
    .select(
      'id, query_code, title, submitted_by, category, priority, status, notes, created_at',
    )
    .single()

  if (error) throw new Error(error.message)
  return data as CampusQueryRecord
}

export async function updateQueryStatusInDb(
  id: string,
  status: QueryStatus,
): Promise<void> {
  const client = requireClient()
  const { error } = await client
    .from('campus_queries')
    .update({ status })
    .eq('id', id)
  if (error) throw new Error(error.message)
}
