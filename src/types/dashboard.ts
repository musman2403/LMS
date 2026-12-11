export type DashboardSection =
  | 'overview'
  | 'students'
  | 'teachers'
  | 'courses'
  | 'queries'
  | 'settings'

export type StudentStatus = 'enrolled' | 'honors' | 'leave'
export type TeacherStatus = 'on_duty' | 'lab_hours' | 'on_leave'
export type CourseStatus = 'active' | 'draft' | 'archived'
export type QueryCategory =
  | 'Academic'
  | 'Admissions'
  | 'Faculty'
  | 'Platform Support'
export type QueryPriority = 'normal' | 'high'
export type QueryStatus = 'open' | 'in_review' | 'resolved'

export interface StudentRecord {
  id: string
  student_code: string
  full_name: string
  email: string
  grade_level: string
  program: string
  attendance_pct: number
  status: StudentStatus
}

export interface TeacherRecord {
  id: string
  faculty_code: string
  full_name: string
  email: string
  department: string
  sections_count: number
  status: TeacherStatus
}

export interface CourseRecord {
  id: string
  course_code: string
  title: string
  department: string
  teacher_id: string | null
  teacher_name: string
  term: string
  enrolled_count: number
  status: CourseStatus
}

export interface CampusQueryRecord {
  id: string
  query_code: string
  title: string
  submitted_by: string
  category: QueryCategory
  priority: QueryPriority
  status: QueryStatus
  notes: string | null
  created_at: string
}

export interface InstituteBundle {
  students: StudentRecord[]
  teachers: TeacherRecord[]
  courses: CourseRecord[]
  queries: CampusQueryRecord[]
}
