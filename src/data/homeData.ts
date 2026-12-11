export interface TenantPreviewRow {
  id: string
  name: string
  domain: string
  plan: 'Enterprise' | 'District' | 'Campus'
  students: string
  openQueries: number
  status: 'Active' | 'Onboarding'
}

export interface SchoolRecordRow {
  id: string
  primary: string
  secondary: string
  meta: string
  status: string
}

export interface RoleWorkflow {
  id: 'super-admin' | 'school-admin' | 'teacher' | 'student'
  label: string
  scope: string
  headline: string
  description: string
  capabilities: string[]
  sampleAction: {
    code: string
    summary: string
    outcome: string
  }
}

export interface PlanTier {
  id: string
  name: string
  audience: string
  monthlyPrice: number | null
  annualPrice: number | null
  unitLabel: string
  highlighted?: boolean
  features: string[]
  ctaLabel: string
}

export interface FaqItem {
  id: string
  question: string
  answer: string
}

export const TENANT_ROWS: TenantPreviewRow[] = [
  {
    id: 'TEN-104',
    name: 'Northbridge Academy',
    domain: 'northbridge.academe.edu',
    plan: 'District',
    students: '1,420',
    openQueries: 2,
    status: 'Active',
  },
  {
    id: 'TEN-109',
    name: 'Crestview Polytechnic',
    domain: 'crestview.academe.edu',
    plan: 'Enterprise',
    students: '4,850',
    openQueries: 1,
    status: 'Active',
  },
  {
    id: 'TEN-112',
    name: 'Horizon STEM Network',
    domain: 'horizon.academe.edu',
    plan: 'Campus',
    students: '610',
    openQueries: 4,
    status: 'Onboarding',
  },
]

export const SCHOOL_RECORDS: Record<
  'students' | 'teachers' | 'queries',
  SchoolRecordRow[]
> = {
  students: [
    {
      id: 'STU-4821',
      primary: 'Amina Farooq',
      secondary: 'Grade 11 — Applied Sciences',
      meta: '6 enrolled courses · 96% attendance',
      status: 'Enrolled',
    },
    {
      id: 'STU-4839',
      primary: 'Daniel Okafor',
      secondary: 'Grade 10 — Computer Studies',
      meta: '5 enrolled courses · 92% attendance',
      status: 'Enrolled',
    },
    {
      id: 'STU-4850',
      primary: 'Sofia Lindqvist',
      secondary: 'Grade 12 — Mathematics Track',
      meta: '6 enrolled courses · Fee cleared',
      status: 'Honors',
    },
  ],
  teachers: [
    {
      id: 'FAC-204',
      primary: 'Dr. Tariq Mahmood',
      secondary: 'Department of Physics & Robotics',
      meta: '4 active sections · 128 students',
      status: 'On Duty',
    },
    {
      id: 'FAC-219',
      primary: 'Claire Beaumont',
      secondary: 'Literature & Academic Writing',
      meta: '5 active sections · 142 students',
      status: 'On Duty',
    },
    {
      id: 'FAC-231',
      primary: 'Kenji Takahashi',
      secondary: 'Algorithms & Data Systems',
      meta: '3 active sections · Grading due',
      status: 'Lab Hours',
    },
  ],
  queries: [
    {
      id: 'QRY-908',
      primary: 'Section transfer request — Grade 11B',
      secondary: 'Submitted by Registrar Office',
      meta: 'Assigned to Academic Coordinator',
      status: 'In Review',
    },
    {
      id: 'QRY-912',
      primary: 'Midterm lab rubric update approval',
      secondary: 'Submitted by Dr. Tariq Mahmood',
      meta: 'Physics Department · Due today',
      status: 'Pending',
    },
    {
      id: 'QRY-915',
      primary: 'Parent portal access sync for new batch',
      secondary: 'Submitted by Admissions Desk',
      meta: '42 guardians queued for invite',
      status: 'Ready',
    },
  ],
}

export const ROLE_WORKFLOWS: RoleWorkflow[] = [
  {
    id: 'super-admin',
    label: 'Super Admin',
    scope: 'Global Platform Plane',
    headline: 'Provision, govern, and support every education system from one desk.',
    description:
      'Your internal operations team controls customer onboarding, subscription limits, domain routing, and escalated institutional queries without ever mixing tenant databases.',
    capabilities: [
      'Create and activate new education-system workspaces in under two minutes',
      'Set student, faculty, and storage quotas per customer subscription tier',
      'Triage billing, onboarding, and technical support queries across institutions',
      'Inspect platform health and immutable audit trails across every tenant',
    ],
    sampleAction: {
      code: 'POST /admin/tenants/provision',
      summary: 'Provision Crestview Polytechnic with District quota (5,000 seats)',
      outcome: 'Isolated workspace, admin invite, and custom subdomain issued.',
    },
  },
  {
    id: 'school-admin',
    label: 'Institution Admin',
    scope: 'Education System Workspace',
    headline: 'Run admissions, faculty rosters, and daily academic operations.',
    description:
      'Each customer education system gets an autonomous workspace to organize departments, enroll students, assign teachers, and resolve campus queries cleanly.',
    capabilities: [
      'Bulk-import student cohorts and map academic terms, grades, and sections',
      'Manage teacher profiles, department assignments, and teaching workloads',
      'Route student, guardian, and staff queries to the right coordinator',
      'Configure institution branding, term calendars, and grading scales',
    ],
    sampleAction: {
      code: 'PATCH /workspace/cohorts/2026-fall',
      summary: 'Assign 36 newly admitted Grade 10 students to Section A & B',
      outcome: 'Timetables synced and teacher rosters updated automatically.',
    },
  },
  {
    id: 'teacher',
    label: 'Teachers & Faculty',
    scope: 'Classroom & Course Layer',
    headline: 'Teach, track attendance, and grade without administrative clutter.',
    description:
      'Faculty work inside focused course workspaces where lesson modules, assignment submissions, attendance logs, and student queries stay connected.',
    capabilities: [
      'Publish structured modules, reading packets, and lab schedules',
      'Record daily section attendance and flag early intervention alerts',
      'Grade coursework with reusable rubrics and return structured feedback',
      'Respond directly to student coursework questions within each section',
    ],
    sampleAction: {
      code: 'POST /courses/PHYS-201/grades/batch',
      summary: 'Publish Lab 04 scores and feedback for 32 Physics students',
      outcome: 'Student gradebooks updated and completion metrics recalculated.',
    },
  },
  {
    id: 'student',
    label: 'Students',
    scope: 'Learner Portal',
    headline: 'A calm, predictable portal for courses, deadlines, and progress.',
    description:
      'Learners see only their active classes, upcoming due dates, submitted work, and direct academic support channels—no visual noise.',
    capabilities: [
      'Follow weekly course syllabi, resources, and live class schedules',
      'Submit assignments with clear status tracking and teacher remarks',
      'Monitor attendance percentage, term grades, and academic standing',
      'Submit administrative or course queries with live status updates',
    ],
    sampleAction: {
      code: 'POST /portal/submissions',
      summary: 'Upload Term Paper Draft for Literature 102 before 11:59 PM',
      outcome: 'Timestamped receipt logged and instructor notified.',
    },
  },
]

export const PLAN_TIERS: PlanTier[] = [
  {
    id: 'campus',
    name: 'Single Campus',
    audience: 'For independent schools and training academies launching digital operations.',
    monthlyPrice: 149,
    annualPrice: 119,
    unitLabel: 'per institution / month',
    features: [
      'Up to 750 active students & 60 faculty seats',
      'Isolated tenant workspace with custom subdomain',
      'Student, teacher, course & query management',
      'Role-based access & automated attendance logs',
    ],
    ctaLabel: 'Start campus rollout',
  },
  {
    id: 'district',
    name: 'Multi-Campus Network',
    audience: 'For growing school groups managing multiple branches under unified oversight.',
    monthlyPrice: 399,
    annualPrice: 329,
    unitLabel: 'per network / month',
    highlighted: true,
    features: [
      'Up to 5,000 active students across campuses',
      'Super-admin customer health & query triage console',
      'Cross-campus reporting, custom branding & SSO',
      'Priority onboarding & data migration support',
    ],
    ctaLabel: 'Request network demo',
  },
  {
    id: 'enterprise',
    name: 'Enterprise SaaS',
    audience: 'For large education providers and regional ministries operating at scale.',
    monthlyPrice: null,
    annualPrice: null,
    unitLabel: 'custom annual licensing',
    features: [
      'Unlimited campuses, student seats & faculty accounts',
      'Dedicated tenant isolation policies & SLA guarantees',
      'Full REST/webhook integration with SIS & ERP tools',
      'Dedicated implementation engineer & audit exports',
    ],
    ctaLabel: 'Talk to architecture team',
  },
]

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'isolation',
    question: 'How is data separated between different education systems?',
    answer:
      'Every institution operates inside a strictly scoped tenant boundary. Student profiles, teacher rosters, grades, files, and internal queries carry a verified tenant identifier enforced at the API and database query layer, so one school can never view or modify another school’s records.',
  },
  {
    id: 'super-admin-role',
    question: 'What does the Super Admin actually control vs. each school?',
    answer:
      'The Super Admin governs the software business itself: onboarding new customer institutions, managing subscription plans and seat limits, activating or suspending tenant access, and resolving escalated platform queries. Each education system’s own admins handle their day-to-day students, teachers, courses, and campus queries.',
  },
  {
    id: 'onboarding-speed',
    question: 'How quickly can a new school or academy go live?',
    answer:
      'Once a Super Admin provisions a tenant workspace, the institution receives an isolated portal immediately. Schools can import student and teacher rosters via CSV, configure academic terms, and invite staff in a single afternoon.',
  },
  {
    id: 'api-ready',
    question: 'Can this connect to our existing backend or student information system?',
    answer:
      'Yes. The frontend architecture separates data contracts from interface components so you can connect REST or GraphQL endpoints in Python, Node.js, or Go without rewriting your dashboard screens.',
  },
]
