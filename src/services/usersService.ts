import type {
  AppUserRecord,
  CsvImportReport,
  CsvImportRowError,
  StudentProfileRecord,
} from '../types/users.ts'

export const SAMPLE_STUDENT_CSV = `full_name,email,phone,admission_no,class_name,section_name,guardian_name,guardian_phone,guardian_cnic
Zoya Tariq,zoya.tariq@northbridge.edu,+92-300-8812340,ADM-2026-5201,Grade 10,A,Tariq Jameel,+92-300-8812300,35201-7712340-5
invalid-row-missing-email,,+92-301-0001112,ADM-2026-5202,Grade 10,B,Nadia Ali,+92-301-0001113,35201-1112223-4
Bilal Mansoor,bilal.mansoor@northbridge.edu,+92-321-4455667,ADM-2026-5203,Grade 11,B,Mansoor Ahmed,+92-321-4455600,35202-9988776-1`

export function parseStudentCsvImport(
  csvText: string,
  existingUsers: AppUserRecord[],
  existingStudents: StudentProfileRecord[],
): {
  newUsers: AppUserRecord[]
  newProfiles: StudentProfileRecord[]
  report: CsvImportReport
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length <= 1) {
    return {
      newUsers: [],
      newProfiles: [],
      report: {
        totalRows: 0,
        importedCount: 0,
        errors: [
          {
            rowNumber: 1,
            rawLine: lines[0] ?? '',
            reason: 'CSV must contain a header row and at least one data row.',
          },
        ],
      },
    }
  }

  const existingEmails = new Set(existingUsers.map((u) => u.email.toLowerCase()))
  const existingAdmissions = new Set(
    existingStudents.map((s) => s.admissionNo.toLowerCase()),
  )

  const newUsers: AppUserRecord[] = []
  const newProfiles: StudentProfileRecord[] = []
  const errors: CsvImportRowError[] = []
  const dataLines = lines.slice(1)

  dataLines.forEach((rawLine, index) => {
    const rowNumber = index + 2
    const cols = rawLine.split(',').map((c) => c.trim())
    const [
      fullName,
      email,
      phone,
      admissionNo,
      className,
      sectionName,
      guardianName,
      guardianPhone,
      guardianCnic,
    ] = cols

    if (!fullName || !email || !email.includes('@')) {
      errors.push({
        rowNumber,
        rawLine,
        reason: 'Missing student name or valid email address.',
      })
      return
    }
    if (!admissionNo || !className || !guardianName || !guardianPhone) {
      errors.push({
        rowNumber,
        rawLine,
        reason:
          'Admission number, class, guardian name, and guardian phone are required.',
      })
      return
    }
    if (existingEmails.has(email.toLowerCase())) {
      errors.push({
        rowNumber,
        rawLine,
        reason: `Duplicate email: ${email} already exists.`,
      })
      return
    }
    if (existingAdmissions.has(admissionNo.toLowerCase())) {
      errors.push({
        rowNumber,
        rawLine,
        reason: `Duplicate admission number: ${admissionNo}.`,
      })
      return
    }

    existingEmails.add(email.toLowerCase())
    existingAdmissions.add(admissionNo.toLowerCase())

    const userId = `usr-csv-${Date.now()}-${index}`
    const profileId = `sp-csv-${Date.now()}-${index}`

    newUsers.push({
      id: userId,
      fullName,
      email,
      phone: phone || '+92-300-0000000',
      role: 'student',
      status: 'invited',
      forcePasswordReset: true,
      twoFactorEnabled: false,
      lastLoginAt: null,
      activeSessions: 0,
      notificationPrefs: { email: true, sms: false, whatsapp: true },
    })

    newProfiles.push({
      id: profileId,
      userId,
      admissionNo,
      className,
      sectionName: sectionName || 'A',
      admissionDate: new Date().toISOString().slice(0, 10),
      dateOfBirth: '2010-01-01',
      gender: 'Other',
      address: 'Imported via CSV',
      guardianName,
      guardianRelation: 'Parent',
      guardianPhone,
      guardianEmail: '',
      guardianCnic: guardianCnic || '',
      emergencyContact: guardianPhone,
      previousSchool: 'CSV Import',
      documents: [],
      enrollmentHistory: [`2026-27: ${className}-${sectionName || 'A'} (CSV)`],
      statusFlag: 'new',
      attendancePct: 100,
      averageGrade: 'N/A',
    })
  })

  return {
    newUsers,
    newProfiles,
    report: {
      totalRows: dataLines.length,
      importedCount: newUsers.length,
      errors,
    },
  }
}
