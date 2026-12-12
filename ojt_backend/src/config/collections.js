export const DB_TARGETS = Object.freeze({
  STUDENTS: { db: 'Student', collection: 'student_info' },
  FACULTY: { db: 'Faculty', collection: 'faculty_info' },
  COMPANIES: { db: 'Companies', collection: 'company_info' },
  ADMIN: { db: 'Admin_collection', collection: 'admin_info' },
  DEPARTMENTS: { db: 'Department', collection: 'department_info' },
  COURSES: { db: 'Course', collection: 'course_info' },
  INTERNSHIPS: { db: 'Internships', collection: 'internship_info' },
  JOBS: { db: 'Jobs', collection: 'job_info' },
  APPLICATIONS: { db: 'Application', collection: 'application_info' },
  INTERVIEWS: { db: 'Interview', collection: 'interview_info' },
  NOTIFICATIONS: { db: 'Notification', collection: 'notification_info' },
  CERTIFICATES: { db: 'Certificate', collection: 'certificate_info' },
});

export const COLLECTIONS = Object.freeze({
  STUDENTS: 'STUDENTS',
  FACULTY: 'FACULTY',
  COMPANIES: 'COMPANIES',
  ADMIN: 'ADMIN',
  DEPARTMENTS: 'DEPARTMENTS',
  COURSES: 'COURSES',
  INTERNSHIPS: 'INTERNSHIPS',
  JOBS: 'JOBS',
  APPLICATIONS: 'APPLICATIONS',
  INTERVIEWS: 'INTERVIEWS',
  NOTIFICATIONS: 'NOTIFICATIONS',
  CERTIFICATES: 'CERTIFICATES',
});

export const COLLECTION_PURPOSES = Object.freeze({
  [COLLECTIONS.STUDENTS]: 'Student personal, contact, and academic details.',
  [COLLECTIONS.FACULTY]: 'Faculty profile, department, and access details.',
  [COLLECTIONS.COMPANIES]: 'Company registration and profile details.',
  [COLLECTIONS.ADMIN]: 'Administrator account and permissions.',
  [COLLECTIONS.DEPARTMENTS]: 'Arts, Commerce, and Science departments.',
  [COLLECTIONS.COURSES]: 'Courses such as B.A., B.Com., B.Sc., and other programs.',
  [COLLECTIONS.INTERNSHIPS]: 'Internship opportunity postings.',
  [COLLECTIONS.JOBS]: 'Job vacancy postings.',
  [COLLECTIONS.APPLICATIONS]: 'Student applications and their current status.',
  [COLLECTIONS.INTERVIEWS]: 'Interview schedules and related details.',
  [COLLECTIONS.NOTIFICATIONS]: 'Alerts and announcements.',
  [COLLECTIONS.CERTIFICATES]: 'Internship completion certificate records.',
});