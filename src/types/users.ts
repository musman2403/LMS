export type DirectoryRole =
  | 'institution_admin'
  | 'staff'
  | 'teacher'
  | 'student'
  | 'guardian'

export type StaffSubRole =
  | 'Principal'
  | 'Accountant'
  | 'Registrar'
  | 'Front Desk'

export type UserAccountStatus =
  | 'active'
  | 'suspended'
  | 'invited'
  | 'graduated'
  | 'left'

export interface NotificationPrefs {
  email: boolean
  sms: boolean
  whatsapp: boolean
}

export interface AppUserRecord {
  id: string
  fullName: string
  email: string
  phone: string
  role: DirectoryRole
  staffSubRole?: StaffSubRole
  status: UserAccountStatus
  forcePasswordReset: boolean
  twoFactorEnabled: boolean
  lastLoginAt: string | null
  activeSessions: number
  notificationPrefs: NotificationPrefs
  notes?: string
}

export interface StudentProfileRecord {
  id: string
  userId: string
  admissionNo: string
  className: string
  sectionName: string
  admissionDate: string
  dateOfBirth: string
  gender: 'Female' | 'Male' | 'Other'
  address: string
  guardianUserId?: string
  guardianName: string
  guardianRelation: string
  guardianPhone: string
  guardianEmail: string
  guardianCnic: string
  emergencyContact: string
  previousSchool: string
  documents: string[]
  enrollmentHistory: string[]
  statusFlag: 'new' | 'active' | 'withdrawn'
  attendancePct: number
  averageGrade: string
}

export interface TeacherProfileRecord {
  id: string
  userId: string
  employeeId: string
  department: string
  qualifications: string
  joiningDate: string
  subjects: string[]
  assignedSections: string[]
  documents: string[]
  dutyStatus: 'on_duty' | 'lab_hours' | 'on_leave'
}

export interface RolePermissionEntry {
  roleKey: string
  roleLabel: string
  usersView: boolean
  usersEdit: boolean
  feesIssue: boolean
  feesApproveWaiver: boolean
  academicsEdit: boolean
}

export interface UserAuditEntry {
  id: string
  actor: string
  targetName: string
  action: string
  detail: string
  createdAt: string
}

export interface CsvImportRowError {
  rowNumber: number
  rawLine: string
  reason: string
}

export interface CsvImportReport {
  totalRows: number
  importedCount: number
  errors: CsvImportRowError[]
}
