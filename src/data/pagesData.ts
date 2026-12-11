export type ServiceCategory =
  | 'all'
  | 'super-admin'
  | 'education-systems'
  | 'onboarding'

export interface ServiceItem {
  id: string
  category: Exclude<ServiceCategory, 'all'>
  badge: string
  title: string
  description: string
  deliverables: string[]
}

export interface ComparisonRow {
  feature: string
  campus: string
  district: string
  enterprise: string
}

export interface PrincipleItem {
  code: string
  title: string
  detail: string
}

export const ABOUT_PRINCIPLES: PrincipleItem[] = [
  {
    code: '01',
    title: 'Clear separation between operator and school',
    detail:
      'Platform owners need visibility across customer institutions, billing, and support queries, while schools need full autonomy over their classrooms. Keeping those layers distinct prevents accidental cross-tenant clutter.',
  },
  {
    code: '02',
    title: 'Multi-tenant isolation by default',
    detail:
      'Every student profile, faculty assignment, gradebook, and ticket is scoped strictly to a verified institution ID at the data and API boundary.',
  },
  {
    code: '03',
    title: 'Built for everyday academic speed',
    detail:
      'Registrars, department chairs, teachers, and students work in calm, predictable workflows rather than fighting slow spreadsheets or bloated admin menus.',
  },
]

export const SERVICES_CATALOG: ServiceItem[] = [
  {
    id: 'tenant-provisioning',
    category: 'super-admin',
    badge: 'Super Admin',
    title: 'Customer & Tenant Provisioning',
    description:
      'Launch new school, college, or academy workspaces from a central super-admin console with isolated domains, seat limits, and instant admin invitations.',
    deliverables: [
      'One-click tenant creation & subdomain assignment',
      'Active, onboarding, and suspended lifecycle controls',
      'Immutable audit logs for every administrative action',
    ],
  },
  {
    id: 'query-triage',
    category: 'super-admin',
    badge: 'Super Admin',
    title: 'Cross-Tenant Query & Support Desk',
    description:
      'Receive, prioritize, and resolve onboarding, billing, and configuration inquiries from customer education systems in a unified queue.',
    deliverables: [
      'Institution-tagged support tickets with SLA tracking',
      'Subscription quota override & upgrade workflows',
      'Customer health snapshots across active campuses',
    ],
  },
  {
    id: 'student-management',
    category: 'education-systems',
    badge: 'Education Systems',
    title: 'Student Admissions & Roster Management',
    description:
      'Manage student profiles, cohort enrollments, academic standing, attendance logs, and guardian contacts inside each school’s private workspace.',
    deliverables: [
      'Bulk CSV roster imports & term rollovers',
      'Section assignment & attendance percentage tracking',
      'Role-scoped student portal for schedules & submissions',
    ],
  },
  {
    id: 'teacher-operations',
    category: 'education-systems',
    badge: 'Education Systems',
    title: 'Faculty Directories & Course Delivery',
    description:
      'Assign teachers to departments and course sections while giving faculty structured tools for syllabi, assignments, rubrics, and grading.',
    deliverables: [
      'Teacher workload & section scheduling overview',
      'Structured lesson modules & assignment deadlines',
      'Rubric-backed grading with live student feedback',
    ],
  },
  {
    id: 'campus-queries',
    category: 'education-systems',
    badge: 'Education Systems',
    title: 'Internal Campus Query Resolution',
    description:
      'Route schedule changes, grade reviews, and enrollment questions from students or staff directly to the right school registrar or coordinator.',
    deliverables: [
      'Department-level ticket routing & status tracking',
      'Comment threads tied to student or course context',
      'Resolution metrics for institution administrators',
    ],
  },
  {
    id: 'migration-api',
    category: 'onboarding',
    badge: 'Onboarding & API',
    title: 'SIS Migration & API Integration',
    description:
      'Bring legacy student records onto Academe cleanly and connect existing finance, identity, or reporting tools through clean REST boundaries.',
    deliverables: [
      'Guided historical student & faculty data import',
      'Single sign-on & webhook event configuration',
      'Custom Python, Node.js, or ERP backend integration',
    ],
  },
]

export const PLAN_COMPARISON: ComparisonRow[] = [
  {
    feature: 'Active student capacity',
    campus: 'Up to 750',
    district: 'Up to 5,000',
    enterprise: 'Unlimited',
  },
  {
    feature: 'Faculty & staff accounts',
    campus: 'Up to 60',
    district: 'Up to 400',
    enterprise: 'Unlimited',
  },
  {
    feature: 'Isolated tenant workspace',
    campus: '1 campus',
    district: 'Multi-campus group',
    enterprise: 'Dedicated cluster option',
  },
  {
    feature: 'Super-admin query & quota console',
    campus: 'Included',
    district: 'Priority SLA queue',
    enterprise: 'Custom governance rules',
  },
  {
    feature: 'Custom domain & institution branding',
    campus: 'Subdomain',
    district: 'Custom domain + branding',
    enterprise: 'White-label multi-domain',
  },
  {
    feature: 'SIS / ERP REST API & webhooks',
    campus: 'Read-only exports',
    district: 'Full REST + webhooks',
    enterprise: 'Dedicated integration engineer',
  },
]
