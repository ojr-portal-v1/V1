export const PORTAL_STAGES = [
    'Applied',
    'Under review',
    'Shortlisted',
    'Interview scheduled',
    'Selected',
    'Completed',
];

export const ALL_APPLICATION_STATUSES = [...PORTAL_STAGES, 'Rejected'];

export const INITIAL_PORTAL_SETTINGS = {
    activeAcademicYear: '2026–27',
    studentRegistration: true,
    companyRegistration: true,
    approvalRequired: true,
    vacancyModeration: true,
    resumeUpdates: true,
    ojtCertificateTracking: true,
};

export const INITIAL_ROLE_ACCESS = {
    Student: true,
    Faculty: true,
    Company: true,
    Admin: true,
};

export const INITIAL_COMPANIES = [
    { id: 'COM-001', name: 'Northstar Technologies', email: 'hr@northstar.example', industry: 'Information Technology', status: 'Pending review' },
    { id: 'COM-002', name: 'Westbridge Finance', email: 'careers@westbridge.example', industry: 'Finance', status: 'Pending review' },
    { id: 'COM-003', name: 'BrightPath Media', email: 'jobs@brightpath.example', industry: 'Media & Communications', status: 'Approved' },
];

export const INITIAL_FACULTY = [
    {
        id: 'FAC-001',
        name: 'Dr. S. T. Jagtap',
        faculty: 'Science',
        department: 'Department of Computer Science',
        email: 'faculty.science@example.edu',
        status: 'Active',
        isPlacementCoordinator: false,
        canUpdateInternshipStatus: false,
    },
    {
        id: 'FAC-002',
        name: 'Prof. A. R. Kulkarni',
        faculty: 'Commerce',
        department: 'Department of Commerce',
        email: 'faculty.commerce@example.edu',
        status: 'Active',
        isPlacementCoordinator: false,
        canUpdateInternshipStatus: false,
    },
    {
        id: 'FAC-003',
        name: 'Prof. M. P. Desai',
        faculty: 'Arts',
        department: 'Department of English',
        email: 'faculty.arts@example.edu',
        status: 'Active',
        isPlacementCoordinator: false,
        canUpdateInternshipStatus: false,
    },
];

export const downloadCsv = (filename, headers, rows) => {
    const escapeCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csvRows = [headers, ...rows].map((row) => row.map(escapeCell).join(','));
    const csv = `\uFEFF${csvRows.join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
};

export const INITIAL_STUDENTS = [
    {
        id: 'STU-001',
        fullName: 'Ananya Kulkarni',
        email: 'ananya.kulkarni@example.edu',
        prn: '202600000001',
        phone: '9876543210',
        faculty: 'Science',
        department: 'Department of Computer Science',
        course: 'B.Sc. Computer Science',
        academicYear: '2026–27',
        cgpa: '8.7',
        skills: 'JavaScript, React, Python',
        resume: 'Ananya_Kulkarni_Resume.pdf',
        resumeUpdatedAt: 'Recently',
        verified: true,
        verificationNote: 'Verified by faculty',
    },
];

export const INITIAL_OPPORTUNITIES = [
    {
        id: 'OPP-001',
        title: 'Software Engineering Intern',
        company: 'Northstar Technologies',
        type: 'internship',
        department: 'Department of Computer Science',
        qualification: 'B.Sc. Computer Science or equivalent',
        minimumMarks: '7.0 CGPA',
        location: 'Pune',
        duration: '6 months',
        compensation: '₹15,000 / month',
        deadline: 'December 20, 2026',
        skills: ['JavaScript', 'React', 'Git'],
        sharedByDepartments: [],
        approvalStatus: 'Approved',
        status: 'Open',
    },
    {
        id: 'OPP-002',
        title: 'Junior Data Analyst',
        company: 'BrightPath Media',
        type: 'job',
        department: 'All departments',
        qualification: 'Bachelor’s degree',
        minimumMarks: '6.5 CGPA',
        location: 'Mumbai',
        duration: 'Full time',
        compensation: '₹4.2 LPA',
        deadline: 'December 31, 2026',
        skills: ['Excel', 'SQL', 'Data visualization'],
        sharedByDepartments: [],
        approvalStatus: 'Approved',
        status: 'Open',
    },
    {
        id: 'OPP-003',
        title: 'Content & Research Intern',
        company: 'BrightPath Media',
        type: 'internship',
        department: 'Department of English',
        qualification: 'B.A. English or equivalent',
        minimumMarks: '6.5 CGPA',
        location: 'Pune',
        duration: '3 months',
        compensation: '₹8,000 / month',
        deadline: 'December 31, 2026',
        skills: ['Writing', 'Research', 'Editing'],
        sharedByDepartments: [],
        approvalStatus: 'Approved',
        status: 'Open',
    },
];

export const INITIAL_APPLICATIONS = [
    {
        id: 'APP-101',
        studentId: 'STU-001',
        studentPrn: '202600000001',
        opportunityId: 'OPP-001',
        appliedOn: 'December 1, 2026',
        status: 'Under review',
        interviewAt: '',
        interviewMode: '',
        interviewDetails: '',
        interviewNotes: '',
        offerAccepted: false,
        ojtCompletedHours: 0,
        attendancePercent: 0,
        facultyVerifiedCompletion: false,
    },
];

export const INITIAL_ANNOUNCEMENTS = [
    {
        id: 'ANN-001',
        title: 'Placement portal preview',
        message: 'Explore approved internships and job opportunities available to students.',
        audience: 'Students',
        date: 'Today',
    },
];
