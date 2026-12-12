import React, { useEffect, useState } from 'react';
import './admin_login.css';
import { ACADEMIC_STREAMS } from '../Subject_data/Streamdata';
import API_BASE_URL from '../api';
import {
    ALL_APPLICATION_STATUSES,
    INITIAL_ANNOUNCEMENTS,
    INITIAL_APPLICATIONS,
    INITIAL_COMPANIES,
    INITIAL_FACULTY,
    INITIAL_OPPORTUNITIES,
    INITIAL_PORTAL_SETTINGS,
    INITIAL_ROLE_ACCESS,
    INITIAL_STUDENTS,
    PORTAL_STAGES,
    downloadCsv,
} from '../portalData';

const DASHBOARD_SECTIONS = [
    { id: 'overview', label: 'Dashboard', number: '01' },
    { id: 'accounts', label: 'Student & Faculty Accounts', number: '02' },
    { id: 'companies', label: 'Company Approvals', number: '03' },
    { id: 'departments', label: 'Departments & Courses', number: '04' },
    { id: 'opportunities', label: 'Opportunity Review', number: '05' },
    { id: 'post-internship', label: 'Post Internship', number: '06' },
    { id: 'post-job', label: 'Post Job', number: '07' },
    { id: 'applications', label: 'Applications & Placements', number: '08' },
    { id: 'announcements', label: 'Announcements', number: '09' },
    { id: 'reports', label: 'Reports & Analytics', number: '10' },
    { id: 'settings', label: 'Portal Settings', number: '11' },
];

const ACCOUNT_STATUSES = ['Active', 'Suspended'];
const ACCESS_ROLES = ['Student', 'Faculty', 'Company', 'Admin'];
const ADMIN_POSTING_COMPANY_ID = 'COLLEGE-PLACEMENT-CELL';
const ADMIN_POSTING_COMPANY_NAME = 'PDEA Placement Cell';

const normalizeApprovalStatus = (status) => {
    const value = String(status || 'Pending review').trim();
    const normalized = value.toLowerCase();
    if (normalized.startsWith('pending')) return 'Pending review';
    if (normalized === 'approved') return 'Approved';
    if (normalized === 'rejected') return 'Rejected';
    return value;
};

const createInitialDepartments = () => ACADEMIC_STREAMS.flatMap((stream) => (
    stream.departments.map((department, index) => ({
        id: `${stream.id}-${index}`,
        faculty: stream.title,
        facultyGroup: stream.id,
        name: department.name,
        courses: department.courses.split(',').map((course) => course.trim()).filter(Boolean),
    }))
));

function AdminLogin({
    initialProfile = {},
    portal,
    onUpdateStudent,
    onUpdateFaculty,
    onUpdateCompany,
    onUpdateOpportunity,
    onUpdateApplication,
    onAddAnnouncement,
    onDeleteAnnouncement,
    onUpdateDepartments,
    onUpdateSettings,
    onUpdateRoleAccess,
    onLogout,
}) {
    const [activeSection, setActiveSection] = useState('overview');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const [localStudents, setLocalStudents] = useState(INITIAL_STUDENTS);
    const [localFaculty, setLocalFaculty] = useState(INITIAL_FACULTY);
    const [localCompanies, setLocalCompanies] = useState(INITIAL_COMPANIES);
    const [localOpportunities, setLocalOpportunities] = useState(INITIAL_OPPORTUNITIES);
    const [adminCreatedOpportunities, setAdminCreatedOpportunities] = useState([]);
    const [localApplications, setLocalApplications] = useState(INITIAL_APPLICATIONS);
    const [localDepartments, setLocalDepartments] = useState(createInitialDepartments);
    const [localAnnouncements, setLocalAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
    const [localSettings, setLocalSettings] = useState(INITIAL_PORTAL_SETTINGS);
    const [localRoleAccess, setLocalRoleAccess] = useState(INITIAL_ROLE_ACCESS);
    const [dbLoaded, setDbLoaded] = useState(false);

    const students = dbLoaded ? localStudents : (portal?.students || localStudents);
    const faculty = portal?.faculty || localFaculty;
    const companies = dbLoaded ? localCompanies : (portal?.companies || localCompanies);
    const opportunitySource = dbLoaded ? localOpportunities : (portal?.opportunities || localOpportunities);
    const opportunities = [
        ...adminCreatedOpportunities.filter((created) => (
            !opportunitySource.some((opportunity) => opportunity.id === created.id)
        )),
        ...opportunitySource,
    ];
    const applications = portal?.applications || localApplications;
    const departments = portal?.departments || localDepartments;
    const announcements = portal?.announcements || localAnnouncements;
    const portalSettings = portal?.settings || localSettings;
    const roleAccess = portal?.roleAccess || localRoleAccess;

    const [accountType, setAccountType] = useState('Students');
    const [accountSearch, setAccountSearch] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('All departments');
    const [facultyStreamFilter, setFacultyStreamFilter] = useState('All faculties');
    const [companyStatusFilter, setCompanyStatusFilter] = useState('All');
    const [oppStatusFilter, setOppStatusFilter] = useState('All');
    const [oppTypeFilter, setOppTypeFilter] = useState('All');
    const [appStageFilter, setAppStageFilter] = useState('All');
    const [departmentDraft, setDepartmentDraft] = useState({ facultyGroup: 'science', name: '' });
    const [courseDrafts, setCourseDrafts] = useState({});
    const [announcementDraft, setAnnouncementDraft] = useState({
        title: '',
        message: '',
        audience: 'All users',
        priority: 'General',
    });
    const [notice, setNotice] = useState('');

    useEffect(() => {
        const closeOnEscape = (event) => {
            if (event.key === 'Escape') {
                setIsMobileMenuOpen(false);
            }
        };
        document.addEventListener('keydown', closeOnEscape);
        return () => document.removeEventListener('keydown', closeOnEscape);
    }, []);

    // Load the live account and posting records for the admin review panels.
    useEffect(() => {
        let isMounted = true;

        async function loadDatabaseRecords() {
            try {
                const [studentsRes, compRes, oppRes] = await Promise.all([
                    fetch(`${API_BASE_URL}/api/students`),
                    fetch(`${API_BASE_URL}/api/companies`),
                    fetch(`${API_BASE_URL}/api/opportunities`),
                ]);
                const failedResponse = [
                    ['students', studentsRes],
                    ['companies', compRes],
                    ['opportunities', oppRes],
                ].find(([, response]) => !response.ok);
                if (failedResponse) {
                    throw new Error(
                        `Could not load ${failedResponse[0]} (HTTP ${failedResponse[1].status}).`
                    );
                }

                const [dbStudents, dbCompanies, dbOpportunities] = await Promise.all([
                    studentsRes.json(),
                    compRes.json(),
                    oppRes.json(),
                ]);
                if (![dbStudents, dbCompanies, dbOpportunities].every(Array.isArray)) {
                    throw new Error('The server returned an invalid admin records response.');
                }
                if (!isMounted) return;

                setLocalStudents(dbStudents.map((student) => {
                    const safeStudent = { ...student };
                    delete safeStudent.passwordHash;
                    return {
                        ...safeStudent,
                        id: safeStudent.id || safeStudent.prn || String(safeStudent._id),
                    };
                }));
                setLocalCompanies(dbCompanies.map((company) => ({
                    ...company,
                    id: company.id || String(company._id),
                    status: normalizeApprovalStatus(company.status),
                })));
                setLocalOpportunities(dbOpportunities.map((opportunity) => ({
                    ...opportunity,
                    id: opportunity.id || String(opportunity._id),
                    type: String(opportunity.type || 'internship').toLowerCase(),
                    approvalStatus: normalizeApprovalStatus(opportunity.approvalStatus),
                })));

                setDbLoaded(true);
                setNotice('');
            } catch (error) {
                if (isMounted) {
                    console.error('Failed to load admin records:', error);
                    setNotice(`Could not load live admin records: ${error.message}`);
                }
            }
        }

        loadDatabaseRecords();
        return () => {
            isMounted = false;
        };
    }, []);

    const emailName = (initialProfile.email || '').split('@')[0].replace(/[._-]+/g, ' ').trim();
    const adminName = initialProfile.fullName || emailName || 'Placement Administrator';
    const activeTitle = DASHBOARD_SECTIONS.find((section) => section.id === activeSection)?.label || 'Dashboard';

    const totalInternships = opportunities.filter((opportunity) => opportunity.type === 'internship').length;
    const totalJobs = opportunities.filter((opportunity) => opportunity.type === 'job').length;
    const placedStudentsCount = new Set(
        applications.filter((app) => app.status === 'Selected').map((app) => app.studentId)
    ).size;
    const completedInternshipsCount = applications.filter((app) => app.status === 'Completed').length;
    const pendingCompaniesCount = companies.filter((c) => normalizeApprovalStatus(c.status) === 'Pending review').length;
    const pendingOppsCount = opportunities.filter((o) => o.approvalStatus === 'Pending review').length;
    const departmentNames = [...new Set(departments.map((department) => department.name))];

    const setSection = (sectionId) => {
        setActiveSection(sectionId);
        setIsMobileMenuOpen(false);
        setNotice('');
    };

    const persistStudent = async (studentId, updates) => {
        const target = students.find((s) => s.id === studentId);
        setLocalStudents((current) => current.map((s) => (s.id === studentId ? { ...s, ...updates } : s)));
        if (onUpdateStudent) {
            onUpdateStudent(studentId, updates);
        }

        if (target?.prn) {
            try {
                await fetch(`${API_BASE_URL}/api/students/profile`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ prn: target.prn, ...updates }),
                });
            } catch (error) {
                setNotice(error.message);
            }
        }
    };

    const persistFaculty = (facultyId, updates) => {
        if (onUpdateFaculty) {
            onUpdateFaculty(facultyId, updates);
        } else {
            setLocalFaculty((current) => current.map((f) => (f.id === facultyId ? { ...f, ...updates } : f)));
        }
    };

    const persistCompany = async (companyId, updates) => {
        const target = companies.find((c) => c.id === companyId || String(c._id) === companyId);
        setLocalCompanies((current) => current.map((c) => (
            (c.id === companyId || String(c._id) === companyId) ? { ...c, ...updates } : c
        )));
        if (onUpdateCompany) {
            onUpdateCompany(companyId, updates);
        }

        if (target) {
            try {
                const response = await fetch(`${API_BASE_URL}/api/companies/profile`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        id: target.id || String(target._id),
                        name: target.name,
                        email: target.email,
                        contactPerson: target.contactPerson,
                        phone: target.phone,
                        website: target.website,
                        industry: target.industry,
                        description: target.description,
                        ...updates,
                    }),
                });
                const savedCompany = await response.json();
                if (!response.ok) {
                    throw new Error(savedCompany.error || 'Failed to update company status');
                }
                setLocalCompanies((current) => current.map((c) => (
                    (c.id === companyId || String(c._id) === companyId || c.email === savedCompany.email)
                        ? { ...c, ...savedCompany, id: savedCompany.id || String(savedCompany._id) }
                        : c
                )));
            } catch (error) {
                setNotice(error.message);
            }
        }
    };

    const persistOpportunity = async (oppId, updates) => {
        const mergedUpdates = updates.approvalStatus === 'Approved'
            ? { status: 'Open', ...updates }
            : updates;

        setLocalOpportunities((current) => current.map((o) => (o.id === oppId ? { ...o, ...mergedUpdates } : o)));
        if (onUpdateOpportunity) {
            onUpdateOpportunity(oppId, mergedUpdates);
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/opportunities/${oppId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(mergedUpdates),
            });
            const updatedOpp = await response.json();
            if (!response.ok) {
                throw new Error(updatedOpp.error || 'Failed to update opportunity status');
            }
        } catch (error) {
            setNotice(error.message);
        }
    };

    const persistApplication = (appId, updates) => {
        if (onUpdateApplication) {
            onUpdateApplication(appId, updates);
        } else {
            setLocalApplications((current) => current.map((a) => (a.id === appId ? { ...a, ...updates } : a)));
        }
    };

    const persistDepartments = (updater) => {
        if (onUpdateDepartments) {
            onUpdateDepartments(updater);
        } else {
            setLocalDepartments(updater);
        }
    };

    const addDepartment = (event) => {
        event.preventDefault();
        const name = departmentDraft.name.trim();
        if (!name || departments.some((department) => department.name.toLowerCase() === name.toLowerCase())) {
            setNotice(name ? 'That department already exists.' : 'Enter a department name.');
            return;
        }
        const stream = ACADEMIC_STREAMS.find((item) => item.id === departmentDraft.facultyGroup);
        persistDepartments((current) => [...current, {
            id: `dept-${Date.now()}`,
            faculty: stream?.title || 'Other',
            facultyGroup: departmentDraft.facultyGroup,
            name,
            courses: [],
        }]);
        setDepartmentDraft((current) => ({ ...current, name: '' }));
        setNotice(`${name} added to academic structure.`);
    };

    const addCourse = (departmentId) => {
        const course = (courseDrafts[departmentId] || '').trim();
        if (!course) {
            setNotice('Enter a course name before adding.');
            return;
        }
        persistDepartments((current) => current.map((department) => (
            department.id === departmentId && !department.courses.includes(course)
                ? { ...department, courses: [...department.courses, course] }
                : department
        )));
        setCourseDrafts((current) => ({ ...current, [departmentId]: '' }));
        setNotice(`${course} added to department courses.`);
    };

    const removeCourse = (departmentId, courseName) => {
        persistDepartments((current) => current.map((department) => (
            department.id === departmentId
                ? { ...department, courses: department.courses.filter((c) => c !== courseName) }
                : department
        )));
        setNotice(`${courseName} removed from department courses.`);
    };

    const publishAnnouncement = (event) => {
        event.preventDefault();
        const item = {
            id: `ANN-${Date.now().toString().slice(-4)}`,
            title: announcementDraft.title.trim(),
            message: announcementDraft.message.trim(),
            audience: announcementDraft.audience,
            priority: announcementDraft.priority,
            date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        };
        if (onAddAnnouncement) {
            onAddAnnouncement(item);
        } else {
            setLocalAnnouncements((current) => [item, ...current]);
        }
        setAnnouncementDraft({ title: '', message: '', audience: 'All users', priority: 'General' });
        setNotice(`Announcement "${item.title}" published to ${item.audience}.`);
    };

    const deleteAnnouncement = (announcementId) => {
        if (onDeleteAnnouncement) {
            onDeleteAnnouncement(announcementId);
        } else {
            setLocalAnnouncements((current) => current.filter((item) => item.id !== announcementId));
        }
        setNotice('Announcement removed.');
    };

    const updateSetting = (key, value) => {
        if (onUpdateSettings) {
            onUpdateSettings({ [key]: value });
        } else {
            setLocalSettings((current) => ({ ...current, [key]: value }));
        }
        setNotice('Portal settings updated.');
    };

    const toggleRoleAccess = (role) => {
        const nextVal = !roleAccess[role];
        if (onUpdateRoleAccess) {
            onUpdateRoleAccess(role, nextVal);
        } else {
            setLocalRoleAccess((current) => ({ ...current, [role]: nextVal }));
        }
        setNotice(`${role} portal access ${nextVal ? 'enabled' : 'disabled'}.`);
    };

    const exportCollegeReport = () => {
        const headers = ['Department', 'Registered Students', 'Verified Profiles', 'Applications', 'Interviews', 'Selected', 'OJT Completed'];
        const rows = departmentNames.map((dept) => {
            const deptStudents = students.filter((s) => s.department === dept);
            const deptIds = new Set(deptStudents.map((s) => s.id));
            const deptApps = applications.filter((a) => deptIds.has(a.studentId));
            return [
                dept,
                deptStudents.length,
                deptStudents.filter((s) => s.verified).length,
                deptApps.length,
                deptApps.filter((a) => a.status === 'Interview scheduled').length,
                deptApps.filter((a) => a.status === 'Selected').length,
                deptApps.filter((a) => a.status === 'Completed').length,
            ];
        });
        downloadCsv('college-ojr-placement-report.csv', headers, rows);
        setNotice('College-wide placement and OJT report exported as CSV.');
    };

    const statusPillClass = (status) => {
        if (status === 'Approved' || status === 'Selected' || status === 'Completed') return 'success';
        if (status === 'Rejected') return 'danger';
        if (status === 'Pending review' || status === 'Pending' || status === 'Shortlisted') return 'warning';
        return '';
    };

    const renderOverview = () => (
        <>
            <section className="admin-welcome">
                <div>
                    <span className="admin-eyebrow">PLACEMENT CELL ADMINISTRATION</span>
                    <h2>Welcome, {adminName}</h2>
                    <p>Centralized governance across student accounts, faculty coordinators, recruiters, and OJT workflows ({portalSettings.activeAcademicYear}).</p>
                </div>
                <span className="admin-role-badge">Placement Cell Admin</span>
            </section>
            <section className="admin-metrics" aria-label="College placement summary">
                <article><span>Total Students</span><strong>{students.length}</strong><small>{students.filter((s) => s.verified).length} profile(s) verified</small></article>
                <article><span>Total Faculty</span><strong>{faculty.length}</strong><small>{faculty.filter((f) => f.isPlacementCoordinator).length} coordinator(s)</small></article>
                <article><span>Registered Companies</span><strong>{companies.length}</strong><small>{pendingCompaniesCount} awaiting approval</small></article>
                <article><span>Total Internships</span><strong>{totalInternships}</strong><small>OJT opportunities</small></article>
                <article><span>Total Job Opportunities</span><strong>{totalJobs}</strong><small>Placement roles</small></article>
                <article><span>Total Applications</span><strong>{applications.length}</strong><small>Active &amp; completed records</small></article>
                <article><span>Students Placed</span><strong>{placedStudentsCount}</strong><small>Selected candidates</small></article>
                <article><span>Internships Completed</span><strong>{completedInternshipsCount}</strong><small>Verified OJT completions</small></article>
            </section>
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div><span className="admin-eyebrow">REQUIRES ATTENTION</span><h3>Placement cell review queue</h3></div>
                </div>
                <div className="admin-queue-grid">
                    <button type="button" onClick={() => setSection('companies')}>
                        <span className="admin-queue-count">{pendingCompaniesCount}</span>
                        <span><strong>Company registrations</strong><small>Verify organization credentials</small></span><span aria-hidden="true">→</span>
                    </button>
                    <button type="button" onClick={() => setSection('opportunities')}>
                        <span className="admin-queue-count">{pendingOppsCount}</span>
                        <span><strong>Opportunity moderation</strong><small>Approve or reject postings</small></span><span aria-hidden="true">→</span>
                    </button>
                    <button type="button" onClick={() => setSection('applications')}>
                        <span className="admin-queue-count">{applications.filter((a) => a.status === 'Interview scheduled').length}</span>
                        <span><strong>Active interviews</strong><small>Monitor college-wide outcomes</small></span><span aria-hidden="true">→</span>
                    </button>
                </div>
            </section>
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div><span className="admin-eyebrow">COLLEGE-WIDE SEQUENCE</span><h3>Application &amp; OJT pipeline</h3></div>
                    <button type="button" className="admin-text-button" onClick={() => setSection('applications')}>Open tracker →</button>
                </div>
                <div className="admin-pipeline-strip">
                    {PORTAL_STAGES.map((stage, index) => (
                        <div className="admin-pipeline-tile" key={stage}>
                            <span>Stage 0{index + 1}</span>
                            <strong>{applications.filter((app) => app.status === stage).length}</strong>
                            <small>{stage}</small>
                        </div>
                    ))}
                </div>
            </section>
        </>
    );

    const renderAccounts = () => {
        const query = accountSearch.trim().toLowerCase();
        const records = accountType === 'Students' ? students : faculty;
        const filteredRecords = records.filter((record) => {
            const matchesDept = departmentFilter === 'All departments' || record.department === departmentFilter;
            const text = accountType === 'Students'
                ? [record.fullName, record.id, record.prn, record.course, record.email]
                : [record.name, record.id, record.email, record.department];
            const matchesQuery = !query || text.join(' ').toLowerCase().includes(query);
            return matchesDept && matchesQuery;
        });

        return (
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <span className="admin-eyebrow">ACCOUNT DIRECTORY &amp; PERMISSIONS</span>
                        <h3>Manage student &amp; faculty accounts</h3>
                        <p>Control active/suspended account status and assign faculty coordinator or OJT monitoring permissions.</p>
                    </div>
                    <span className="admin-count-badge">{filteredRecords.length} {accountType.toLowerCase()}</span>
                </div>
                <div className="admin-toolbar">
                    <div className="admin-tabs" role="group" aria-label="Account type">
                        {['Students', 'Faculty'].map((type) => (
                            <button
                                type="button"
                                className={accountType === type ? 'active' : ''}
                                key={type}
                                aria-pressed={accountType === type}
                                onClick={() => setAccountType(type)}
                            >
                                {type}
                            </button>
                        ))}
                    </div>
                    <div className="admin-filter-group">
                        <input
                            className="admin-search-input"
                            value={accountSearch}
                            onChange={(event) => setAccountSearch(event.target.value)}
                            placeholder={`Search ${accountType.toLowerCase()}...`}
                        />
                        <label className="admin-filter">
                            <span className="admin-visually-hidden">Filter accounts by department</span>
                            <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}>
                                <option>All departments</option>
                                {departmentNames.map((name) => <option key={name}>{name}</option>)}
                            </select>
                        </label>
                    </div>
                </div>
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            {accountType === 'Students' ? (
                                <tr>
                                    <th>Student</th>
                                    <th>Department &amp; course</th>
                                    <th>Profile verification</th>
                                    <th>Account status</th>
                                </tr>
                            ) : (
                                <tr>
                                    <th>Faculty member</th>
                                    <th>Department &amp; email</th>
                                    <th>Coordinator scope</th>
                                    <th>OJT update rights</th>
                                    <th>Account status</th>
                                </tr>
                            )}
                        </thead>
                        <tbody>
                            {accountType === 'Students' ? filteredRecords.map((student) => (
                                <tr key={student.id}>
                                    <td><strong>{student.fullName}</strong><span>{student.prn || student.id} · {student.email}</span></td>
                                    <td><strong>{student.course}</strong><span>{student.department} · {student.academicYear}</span></td>
                                    <td>
                                        <span className={`admin-status-pill ${student.verified ? 'success' : 'warning'}`}>
                                            {student.verified ? 'Verified' : 'Needs review'}
                                        </span>
                                    </td>
                                    <td>
                                        <select
                                            aria-label={`Account status for ${student.fullName}`}
                                            className="admin-status-select"
                                            value={student.status || 'Active'}
                                            onChange={(event) => {
                                                persistStudent(student.id, { status: event.target.value });
                                                setNotice(`${student.fullName}'s account marked ${event.target.value}.`);
                                            }}
                                        >
                                            {ACCOUNT_STATUSES.map((status) => <option key={status}>{status}</option>)}
                                        </select>
                                    </td>
                                </tr>
                            )) : filteredRecords.map((member) => (
                                <tr key={member.id}>
                                    <td><strong>{member.name}</strong><span>{member.id}</span></td>
                                    <td><strong>{member.department}</strong><span>{member.email}</span></td>
                                    <td>
                                        <button
                                            type="button"
                                            className={`admin-perm-button${member.isPlacementCoordinator ? ' enabled' : ''}`}
                                            onClick={() => {
                                                const nextVal = !member.isPlacementCoordinator;
                                                persistFaculty(member.id, { isPlacementCoordinator: nextVal });
                                                setNotice(`${member.name} set to ${nextVal ? 'All departments (Coordinator)' : 'Assigned department only'}.`);
                                            }}
                                        >
                                            {member.isPlacementCoordinator ? 'All departments' : 'Department only'}
                                        </button>
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            className={`admin-perm-button${member.canUpdateInternshipStatus ? ' enabled' : ''}`}
                                            onClick={() => {
                                                const nextVal = !member.canUpdateInternshipStatus;
                                                persistFaculty(member.id, { canUpdateInternshipStatus: nextVal });
                                                setNotice(`OJT completion update permission ${nextVal ? 'enabled' : 'set to view-only'} for ${member.name}.`);
                                            }}
                                        >
                                            {member.canUpdateInternshipStatus ? 'Can update OJT' : 'View only'}
                                        </button>
                                    </td>
                                    <td>
                                        <select
                                            aria-label={`Account status for ${member.name}`}
                                            className="admin-status-select"
                                            value={member.status || 'Active'}
                                            onChange={(event) => {
                                                persistFaculty(member.id, { status: event.target.value });
                                                setNotice(`${member.name}'s account marked ${event.target.value}.`);
                                            }}
                                        >
                                            {ACCOUNT_STATUSES.map((status) => <option key={status}>{status}</option>)}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!filteredRecords.length && <div className="admin-empty-state">No accounts match this filter.</div>}
                </div>
            </section>
        );
    };

    const renderCompanies = () => {
        const filtered = companies.filter((c) => {
            if (companyStatusFilter === 'All') return true;
            return normalizeApprovalStatus(c.status) === companyStatusFilter;
        });

        return (
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <span className="admin-eyebrow">RECRUITER VERIFICATION</span>
                        <h3>Company approvals</h3>
                        <p>Verify organization details before enabling vacancy publishing and campus recruitment access.</p>
                    </div>
                    <span className="admin-count-badge">{pendingCompaniesCount} pending</span>
                </div>
                <div className="admin-toolbar">
                    <div className="admin-tabs" role="group" aria-label="Filter companies by status">
                        {['All', 'Pending review', 'Approved', 'Rejected'].map((status) => (
                            <button
                                key={status}
                                type="button"
                                className={companyStatusFilter === status ? 'active' : ''}
                                onClick={() => setCompanyStatusFilter(status)}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="admin-review-list">
                    {filtered.map((company) => (
                        <article className="admin-review-card" key={company.id}>
                            <div className="admin-review-main">
                                <span className={`admin-status-pill ${statusPillClass(normalizeApprovalStatus(company.status))}`}>
                                    {normalizeApprovalStatus(company.status)}
                                </span>
                                <h4>{company.name}</h4>
                                <p>{company.industry} · {company.email} · Contact: {company.contactPerson || 'HR'} ({company.phone || 'N/A'})</p>
                                {company.description && <p>{company.description}</p>}
                            </div>
                            <div className="admin-review-actions">
                                {normalizeApprovalStatus(company.status) !== 'Rejected' && (
                                    <button
                                        type="button"
                                        className="admin-secondary-button"
                                        onClick={() => {
                                            persistCompany(company.id, { status: 'Rejected' });
                                            setNotice(`${company.name} registration rejected.`);
                                        }}
                                    >
                                        Reject
                                    </button>
                                )}
                                {normalizeApprovalStatus(company.status) !== 'Approved' && (
                                    <button
                                        type="button"
                                        className="admin-primary-button"
                                        onClick={() => {
                                            persistCompany(company.id, { status: 'Approved' });
                                            setNotice(`${company.name} approved for campus recruitment.`);
                                        }}
                                    >
                                        Approve company
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                    {!filtered.length && <div className="admin-empty-state">No companies match this status filter.</div>}
                </div>
            </section>
        );
    };

    const renderDepartments = () => {
        const filteredDepts = departments.filter((dept) => {
            if (facultyStreamFilter === 'All faculties') return true;
            return dept.facultyGroup === facultyStreamFilter.toLowerCase();
        });
        return (
            <>
                <section className="admin-panel">
                    <div className="admin-panel-heading">
                        <div>
                            <span className="admin-eyebrow">ACADEMIC STRUCTURE</span>
                            <h3>Departments and courses</h3>
                            <p>Manage Arts, Commerce, and Science departments and maintain approved course offerings.</p>
                        </div>
                        <span className="admin-count-badge">{departments.length} departments</span>
                    </div>
                    <form className="admin-add-department" onSubmit={addDepartment}>
                        <label className="admin-field">
                            <span>Faculty</span>
                            <select
                                value={departmentDraft.facultyGroup}
                                onChange={(event) => setDepartmentDraft((current) => ({ ...current, facultyGroup: event.target.value }))}
                            >
                                {ACADEMIC_STREAMS.map((stream) => <option key={stream.id} value={stream.id}>{stream.title}</option>)}
                            </select>
                        </label>
                        <label className="admin-field">
                            <span>New department name</span>
                            <input
                                value={departmentDraft.name}
                                onChange={(event) => setDepartmentDraft((current) => ({ ...current, name: event.target.value }))}
                                placeholder="e.g. Department of Statistics"
                                required
                            />
                        </label>
                        <button type="submit" className="admin-primary-button">Add department</button>
                    </form>
                </section>
                <div className="admin-toolbar">
                    <div className="admin-tabs" role="group" aria-label="Filter departments by faculty">
                        {['All faculties', 'Arts', 'Commerce', 'Science'].map((stream) => (
                            <button
                                key={stream}
                                type="button"
                                className={facultyStreamFilter === stream ? 'active' : ''}
                                onClick={() => setFacultyStreamFilter(stream)}
                            >
                                {stream}
                            </button>
                        ))}
                    </div>
                </div>
                <section className="admin-department-grid">
                    {filteredDepts.map((department) => (
                        <article className="admin-department-card" key={department.id}>
                            <span>{department.faculty}</span>
                            <h4>{department.name}</h4>
                            <ul className="admin-course-list">
                                {department.courses.map((course) => (
                                    <li key={course}>
                                        <span>{course}</span>
                                        <button
                                            type="button"
                                            className="admin-course-remove"
                                            aria-label={`Remove ${course}`}
                                            onClick={() => removeCourse(department.id, course)}
                                        >
                                            ×
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            <div className="admin-add-course">
                                <label className="admin-visually-hidden" htmlFor={`course-${department.id}`}>Add course to {department.name}</label>
                                <input
                                    id={`course-${department.id}`}
                                    value={courseDrafts[department.id] || ''}
                                    onChange={(event) => setCourseDrafts((current) => ({ ...current, [department.id]: event.target.value }))}
                                    placeholder="Add course name"
                                />
                                <button type="button" className="admin-text-button" onClick={() => addCourse(department.id)}>Add</button>
                            </div>
                        </article>
                    ))}
                </section>
            </>
        );
    };

    const createAdminOpportunity = async (event, type) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const facultyRaw = String(formData.get('faculty') || 'Science');
        const skills = String(formData.get('skills') || '')
            .split(',')
            .map((skill) => skill.trim())
            .filter(Boolean);
        const newOpportunity = {
            id: `ADM-${Date.now()}`,
            companyId: ADMIN_POSTING_COMPANY_ID,
            company: ADMIN_POSTING_COMPANY_NAME,
            companyEmail: '',
            title: String(formData.get('title') || '').trim(),
            type,
            faculty: facultyRaw === 'All faculties' ? ['Arts', 'Commerce', 'Science'] : [facultyRaw],
            department: String(formData.get('department') || ''),
            qualification: String(formData.get('qualification') || '').trim(),
            skills,
            minimumMarks: String(formData.get('minimumMarks') || 'N/A').trim(),
            tenthMarks: String(formData.get('tenthMarks') || '').trim(),
            twelfthMarks: String(formData.get('twelfthMarks') || '').trim(),
            requiredDocs: String(formData.get('requiredDocs') || '').trim(),
            duration: String(formData.get('duration') || '').trim(),
            compensation: String(formData.get('compensation') || '').trim(),
            location: String(formData.get('location') || '').trim(),
            deadline: String(formData.get('deadline') || '').trim(),
            openings: Number(formData.get('openings') || 1),
            approvalStatus: 'Approved',
            status: 'Open',
            sharedByDepartments: [],
        };

        try {
            const response = await fetch(`${API_BASE_URL}/api/opportunities`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newOpportunity),
            });
            const savedOpportunity = await response.json();
            if (!response.ok) {
                throw new Error(savedOpportunity.error || 'Failed to publish opportunity');
            }

            const normalizedOpportunity = {
                ...newOpportunity,
                ...savedOpportunity,
                id: String(savedOpportunity.id || savedOpportunity._id || newOpportunity.id),
                type,
                approvalStatus: normalizeApprovalStatus(savedOpportunity.approvalStatus || 'Approved'),
            };
            setLocalOpportunities((current) => [normalizedOpportunity, ...current]);
            setAdminCreatedOpportunities((current) => [
                normalizedOpportunity,
                ...current.filter((opportunity) => opportunity.id !== normalizedOpportunity.id),
            ]);
            setSection('opportunities');
            setNotice(`${normalizedOpportunity.title} published by ${ADMIN_POSTING_COMPANY_NAME}.`);
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Failed to publish opportunity');
        }
    };

    const renderAdminOpportunityForm = (type) => {
        const isInternship = type === 'internship';
        const title = isInternship ? 'Post an internship (OJT)' : 'Post a job vacancy';

        return (
            <form className="admin-panel" onSubmit={(event) => createAdminOpportunity(event, type)}>
                <div className="admin-panel-heading">
                    <div>
                        <span className="admin-eyebrow">COLLEGE OPPORTUNITY</span>
                        <h3>{title}</h3>
                        <p>
                            This posting will appear under {ADMIN_POSTING_COMPANY_NAME} and be published immediately.
                        </p>
                    </div>
                </div>
                <div className="admin-opportunity-fields">
                    <label className="admin-field admin-opportunity-field-wide">
                        <span>Position title</span>
                        <input
                            name="title"
                            placeholder={isInternship ? 'e.g. Software Development Intern' : 'e.g. Graduate Analyst'}
                            required
                        />
                    </label>
                    <label className="admin-field">
                        <span>Eligible faculty / stream</span>
                        <select name="faculty" defaultValue="Science" required>
                            <option value="All faculties">All faculties (Arts, Commerce &amp; Science)</option>
                            <option value="Science">Science</option>
                            <option value="Commerce">Commerce</option>
                            <option value="Arts">Arts</option>
                        </select>
                    </label>
                    <label className="admin-field">
                        <span>Eligible department</span>
                        <select name="department" defaultValue="" required>
                            <option value="" disabled>Select department</option>
                            <option value="All departments">All departments (Open to all)</option>
                            {departmentNames.map((department) => <option key={department}>{department}</option>)}
                        </select>
                    </label>
                    <label className="admin-field">
                        <span>Qualification / degree</span>
                        <input name="qualification" placeholder="e.g. B.Sc. Computer Science or B.C.A." required />
                    </label>
                    <label className="admin-field">
                        <span>Minimum aggregate / CGPA</span>
                        <input name="minimumMarks" placeholder="e.g. 60% or 6.5 CGPA" />
                    </label>
                    <label className="admin-field">
                        <span>10th (SSC) minimum % (Optional)</span>
                        <input name="tenthMarks" placeholder="e.g. 60% (optional)" />
                    </label>
                    <label className="admin-field">
                        <span>12th (HSC) minimum % (Optional)</span>
                        <input name="twelfthMarks" placeholder="e.g. 60% (optional)" />
                    </label>
                    <label className="admin-field admin-opportunity-field-wide">
                        <span>Required marksheets / documents (Optional)</span>
                        <input name="requiredDocs" placeholder="e.g. 10th, 12th, and latest semester marksheets" />
                    </label>
                    <label className="admin-field admin-opportunity-field-wide">
                        <span>Required skills</span>
                        <input name="skills" placeholder="Separate skills with commas (e.g. React, SQL, Excel)" required />
                    </label>
                    <label className="admin-field">
                        <span>{isInternship ? 'Duration & OJT hours' : 'Employment type'}</span>
                        <input
                            name="duration"
                            placeholder={isInternship ? 'e.g. 3 months (240 hrs OJT)' : 'e.g. Full time'}
                            required
                        />
                    </label>
                    <label className="admin-field">
                        <span>{isInternship ? 'Monthly stipend' : 'Annual CTC / salary'}</span>
                        <input
                            name="compensation"
                            placeholder={isInternship ? 'e.g. ₹12,000 / month' : 'e.g. ₹3.6 LPA'}
                            required
                        />
                    </label>
                    <label className="admin-field">
                        <span>Work location &amp; mode</span>
                        <input name="location" placeholder="e.g. Pune · Hybrid" required />
                    </label>
                    <label className="admin-field">
                        <span>Application deadline</span>
                        <input name="deadline" placeholder="e.g. 25 Mar 2027" required />
                    </label>
                    <label className="admin-field">
                        <span>Number of openings</span>
                        <input name="openings" type="number" min="1" defaultValue="2" required />
                    </label>
                </div>
                <div className="admin-opportunity-footer">
                    <p>As an admin posting, this opportunity is approved and visible to students immediately.</p>
                    <button type="submit" className="admin-primary-button">Publish {isInternship ? 'internship' : 'job'}</button>
                </div>
            </form>
        );
    };

    const renderOpportunities = () => {
        const filtered = opportunities.filter((opp) => {
            const matchesStatus = oppStatusFilter === 'All' || opp.approvalStatus === oppStatusFilter;
            const matchesType = oppTypeFilter === 'All' || opp.type === oppTypeFilter;
            return matchesStatus && matchesType;
        });

        return (
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <span className="admin-eyebrow">POSTING MODERATION</span>
                        <h3>Opportunity review</h3>
                        <p>Verify eligibility, compensation, and compliance before making internship and job postings live to students.</p>
                    </div>
                    <span className="admin-count-badge">{pendingOppsCount} pending review</span>
                </div>
                <div className="admin-toolbar">
                    <div className="admin-tabs" role="group" aria-label="Filter by approval status">
                        {['All', 'Pending review', 'Approved', 'Rejected'].map((status) => (
                            <button
                                key={status}
                                type="button"
                                className={oppStatusFilter === status ? 'active' : ''}
                                onClick={() => setOppStatusFilter(status)}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                    <label className="admin-filter">
                        <span className="admin-visually-hidden">Filter by opportunity type</span>
                        <select value={oppTypeFilter} onChange={(event) => setOppTypeFilter(event.target.value)}>
                            <option value="All">All types</option>
                            <option value="internship">Internships only</option>
                            <option value="job">Jobs only</option>
                        </select>
                    </label>
                </div>
                <div className="admin-review-list">
                    {filtered.map((opportunity) => (
                        <article className="admin-review-card" key={opportunity.id}>
                            <div className="admin-review-main">
                                <span className={`admin-status-pill ${statusPillClass(opportunity.approvalStatus)}`}>
                                    {opportunity.approvalStatus}
                                </span>
                                <h4>{opportunity.title} · {opportunity.company}</h4>
                                <p>
                                    {opportunity.type === 'internship' ? 'Internship' : 'Job'} · {opportunity.department} · {opportunity.compensation} · {opportunity.duration}
                                </p>
                                <p>
                                    Eligibility: {opportunity.qualification} (Min {opportunity.minimumMarks || 'N/A'}) · Skills: {(opportunity.skills || []).join(', ')}
                                </p>
                            </div>
                            <div className="admin-review-actions">
                                {opportunity.approvalStatus !== 'Rejected' && (
                                    <button
                                        type="button"
                                        className="admin-secondary-button"
                                        onClick={() => {
                                            persistOpportunity(opportunity.id, { approvalStatus: 'Rejected' });
                                            setNotice(`${opportunity.title} rejected.`);
                                        }}
                                    >
                                        Reject
                                    </button>
                                )}
                                {opportunity.approvalStatus !== 'Approved' && (
                                    <button
                                        type="button"
                                        className="admin-primary-button"
                                        onClick={() => {
                                            persistOpportunity(opportunity.id, { approvalStatus: 'Approved', status: 'Open' });
                                            setNotice(`${opportunity.title} approved and published.`);
                                        }}
                                    >
                                        Approve posting
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                    {!filtered.length && <div className="admin-empty-state">No postings match the current filters.</div>}
                </div>
            </section>
        );
    };

    const renderApplications = () => {
        const filtered = applications.filter((app) => {
            const student = students.find((s) => s.id === app.studentId || s.prn === app.studentPrn);
            const matchesStage = appStageFilter === 'All' || app.status === appStageFilter;
            const matchesDept = departmentFilter === 'All departments' || student?.department === departmentFilter;
            return matchesStage && matchesDept;
        });

        return (
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <span className="admin-eyebrow">COLLEGE-WIDE OUTCOMES</span>
                        <h3>Applications and placements</h3>
                        <p>Track sequential application progress, interviews, selections, and OJT completions across all departments.</p>
                    </div>
                    <span className="admin-count-badge">{filtered.length} records</span>
                </div>
                <div className="admin-toolbar">
                    <div className="admin-tabs" role="group" aria-label="Filter applications by stage">
                        {['All', ...ALL_APPLICATION_STATUSES].map((stage) => (
                            <button
                                key={stage}
                                type="button"
                                className={appStageFilter === stage ? 'active' : ''}
                                onClick={() => setAppStageFilter(stage)}
                            >
                                {stage}
                            </button>
                        ))}
                    </div>
                    <label className="admin-filter">
                        <span className="admin-visually-hidden">Filter by department</span>
                        <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}>
                            <option>All departments</option>
                            {departmentNames.map((name) => <option key={name}>{name}</option>)}
                        </select>
                    </label>
                </div>
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>Department</th>
                                <th>Opportunity &amp; company</th>
                                <th>OJT / interview info</th>
                                <th>Stage</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((app) => {
                                const student = students.find((s) => s.id === app.studentId || s.prn === app.studentPrn);
                                const opp = opportunities.find((o) => o.id === app.opportunityId);
                                return (
                                    <tr key={app.id}>
                                        <td><strong>{student?.fullName || app.studentName || app.studentId}</strong><span>{student?.prn || app.studentPrn || app.id}</span></td>
                                        <td>{student?.department || '—'}</td>
                                        <td><strong>{opp?.title || app.title || app.opportunityId}</strong><span>{opp?.company || app.organization} · {opp?.type || app.type}</span></td>
                                        <td>
                                            {app.status === 'Completed'
                                                ? <span>{app.ojtCompletedHours} hrs · {app.attendancePercent}% attendance · {app.certificateFile ? 'Cert issued' : 'Pending cert'}</span>
                                                : app.interviewAt
                                                    ? <span>Interview: {new Date(app.interviewAt).toLocaleDateString()}</span>
                                                    : <span>Applied {app.appliedOn}</span>}
                                        </td>
                                        <td>
                                            <select
                                                aria-label={`Application status for ${student?.fullName || app.studentId}`}
                                                className="admin-status-select"
                                                value={app.status}
                                                onChange={(event) => {
                                                    persistApplication(app.id, { status: event.target.value });
                                                    setNotice(`${student?.fullName || app.studentId}'s application updated to ${event.target.value}.`);
                                                }}
                                            >
                                                {ALL_APPLICATION_STATUSES.map((status) => <option key={status}>{status}</option>)}
                                            </select>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {!filtered.length && <div className="admin-empty-state">No application records match these filters.</div>}
                </div>
            </section>
        );
    };

    const renderAnnouncements = () => (
        <>
            <form className="admin-panel admin-announcement-form" onSubmit={publishAnnouncement}>
                <div className="admin-panel-heading">
                    <div>
                        <span className="admin-eyebrow">PORTAL COMMUNICATIONS</span>
                        <h3>Publish announcement</h3>
                        <p>Broadcast placement schedules, OJT deadlines, and instructions directly to Student, Faculty, and Company dashboards.</p>
                    </div>
                </div>
                <label className="admin-field">
                    <span>Announcement title</span>
                    <input
                        value={announcementDraft.title}
                        onChange={(event) => setAnnouncementDraft((current) => ({ ...current, title: event.target.value }))}
                        placeholder="Enter a clear announcement title"
                        required
                    />
                </label>
                <label className="admin-field">
                    <span>Message</span>
                    <textarea
                        rows="4"
                        value={announcementDraft.message}
                        onChange={(event) => setAnnouncementDraft((current) => ({ ...current, message: event.target.value }))}
                        placeholder="Write the notification details"
                        required
                    />
                </label>
                <div className="admin-announcement-footer">
                    <label className="admin-field">
                        <span>Target audience</span>
                        <select
                            value={announcementDraft.audience}
                            onChange={(event) => setAnnouncementDraft((current) => ({ ...current, audience: event.target.value }))}
                        >
                            <option>All users</option><option>Students</option><option>Faculty</option><option>Companies</option>
                        </select>
                    </label>
                    <label className="admin-field">
                        <span>Priority</span>
                        <select
                            value={announcementDraft.priority}
                            onChange={(event) => setAnnouncementDraft((current) => ({ ...current, priority: event.target.value }))}
                        >
                            <option>General</option><option>Important</option><option>Urgent</option>
                        </select>
                    </label>
                    <button type="submit" className="admin-primary-button">Publish announcement</button>
                </div>
            </form>
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div><span className="admin-eyebrow">PUBLISHED NOTICES</span><h3>Active announcements</h3></div>
                    <span className="admin-count-badge">{announcements.length} published</span>
                </div>
                <div className="admin-announcement-list">
                    {announcements.map((announcement) => (
                        <article key={announcement.id} className="admin-announcement-card">
                            <div>
                                <span>{announcement.priority || 'General'} · {announcement.audience} · {announcement.date}</span>
                                <h4>{announcement.title}</h4>
                                <p>{announcement.message}</p>
                            </div>
                            <button
                                type="button"
                                className="admin-text-button"
                                onClick={() => deleteAnnouncement(announcement.id)}
                            >
                                Delete
                            </button>
                        </article>
                    ))}
                </div>
            </section>
        </>
    );

    const renderReports = () => {
        const reportStudents = departmentFilter === 'All departments'
            ? students
            : students.filter((student) => student.department === departmentFilter);
        const reportStudentIds = new Set(reportStudents.map((student) => student.id));
        const reportApplications = applications.filter((application) => reportStudentIds.has(application.studentId));
        const reportPlaced = new Set(reportApplications.filter((a) => a.status === 'Selected').map((a) => a.studentId)).size;
        const reportCompleted = reportApplications.filter((a) => a.status === 'Completed').length;

        const metrics = [
            { label: 'Students', count: reportStudents.length },
            { label: 'Applications', count: reportApplications.length },
            { label: 'Students placed', count: reportPlaced },
            { label: 'OJT completed', count: reportCompleted },
        ];

        const funnel = PORTAL_STAGES.map((stage) => ({
            label: stage,
            count: reportApplications.filter((a) => a.status === stage).length,
        }));
        const maxFunnel = Math.max(reportApplications.length, 1);

        return (
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <span className="admin-eyebrow">COLLEGE-WIDE &amp; DEPARTMENT REPORTING</span>
                        <h3>Reports and analytics</h3>
                        <p>Analyze college-wide and department-wise placement conversion and OJT completion metrics.</p>
                    </div>
                    <div className="admin-filter-group">
                        <label className="admin-filter">
                            <span className="admin-visually-hidden">Report department</span>
                            <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}>
                                <option>All departments</option>
                                {departmentNames.map((name) => <option key={name}>{name}</option>)}
                            </select>
                        </label>
                        <button type="button" className="admin-primary-button" onClick={exportCollegeReport}>
                            Export CSV report
                        </button>
                    </div>
                </div>
                <div className="admin-report-cards">
                    {metrics.map((metric) => (
                        <article key={metric.label}><span>{metric.label}</span><strong>{metric.count}</strong></article>
                    ))}
                </div>
                <div className="admin-report-bars">
                    {funnel.map((item) => (
                        <div className="admin-report-row" key={item.label}>
                            <div><strong>{item.label}</strong><span>{item.count}</span></div>
                            <div className="admin-report-track">
                                <span style={{ width: `${Math.min((item.count / maxFunnel) * 100, 100)}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Department</th>
                                <th>Students</th>
                                <th>Verified</th>
                                <th>Applications</th>
                                <th>Selected</th>
                                <th>OJT completed</th>
                            </tr>
                        </thead>
                        <tbody>
                            {departmentNames.map((dept) => {
                                const deptStudents = students.filter((s) => s.department === dept);
                                const deptIds = new Set(deptStudents.map((s) => s.id));
                                const deptApps = applications.filter((a) => deptIds.has(a.studentId));
                                return (
                                    <tr key={dept}>
                                        <td><strong>{dept}</strong></td>
                                        <td>{deptStudents.length}</td>
                                        <td>{deptStudents.filter((s) => s.verified).length}</td>
                                        <td>{deptApps.length}</td>
                                        <td>{deptApps.filter((a) => a.status === 'Selected').length}</td>
                                        <td>{deptApps.filter((a) => a.status === 'Completed').length}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>
        );
    };

    const renderSettings = () => {
        const settings = [
            ['studentRegistration', 'Allow student registration', 'Enable new Arts, Commerce, and Science student sign-ups.'],
            ['companyRegistration', 'Allow company registration', 'Allow recruiters to submit organization profiles for verification.'],
            ['approvalRequired', 'Require admin approval for companies', 'Companies must be approved by the placement cell before posting.'],
            ['vacancyModeration', 'Moderate internship & job postings', 'New postings remain pending until approved by an administrator.'],
            ['resumeUpdates', 'Allow student resume updates', 'Students can upload or replace their CV/resume files.'],
            ['ojtCertificateTracking', 'Enable OJT attendance & certificate workflow', 'Track OJT hours, attendance sheets, and completion certificates.'],
        ];
        return (
            <>
                <section className="admin-panel">
                    <div className="admin-panel-heading">
                        <div>
                            <span className="admin-eyebrow">PORTAL CONFIGURATION</span>
                            <h3>Portal settings</h3>
                            <p>Configure registration policies, posting moderation, and OJT workflow controls.</p>
                        </div>
                        <label className="admin-filter">
                            <span className="admin-visually-hidden">Active academic year</span>
                            <select
                                value={portalSettings.activeAcademicYear}
                                onChange={(event) => updateSetting('activeAcademicYear', event.target.value)}
                            >
                                <option value="2025–26">Academic Year 2025–26</option>
                                <option value="2026–27">Academic Year 2026–27</option>
                                <option value="2027–28">Academic Year 2027–28</option>
                            </select>
                        </label>
                    </div>
                    <div className="admin-setting-list">
                        {settings.map(([key, title, description]) => (
                            <div className="admin-setting-row" key={key}>
                                <div><strong>{title}</strong><span>{description}</span></div>
                                <button
                                    type="button"
                                    className={`admin-toggle${portalSettings[key] ? ' enabled' : ''}`}
                                    role="switch"
                                    aria-checked={Boolean(portalSettings[key])}
                                    aria-label={title}
                                    onClick={() => updateSetting(key, !portalSettings[key])}
                                >
                                    <span />
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
                <section className="admin-panel">
                    <div className="admin-panel-heading">
                        <div>
                            <span className="admin-eyebrow">ROLE ACCESS</span>
                            <h3>User access permissions</h3>
                            <p>Enable or restrict login access per portal module.</p>
                        </div>
                    </div>
                    <div className="admin-setting-list">
                        {ACCESS_ROLES.map((role) => (
                            <div className="admin-setting-row" key={role}>
                                <div><strong>{role} portal</strong><span>{roleAccess[role] ? 'Access enabled' : 'Access disabled'}</span></div>
                                <button
                                    type="button"
                                    className={`admin-toggle${roleAccess[role] ? ' enabled' : ''}`}
                                    role="switch"
                                    aria-checked={Boolean(roleAccess[role])}
                                    aria-label={`${role} portal access`}
                                    onClick={() => toggleRoleAccess(role)}
                                >
                                    <span />
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            </>
        );
    };

    let content;
    if (activeSection === 'overview') {
        content = renderOverview();
    } else if (activeSection === 'accounts') {
        content = renderAccounts();
    } else if (activeSection === 'companies') {
        content = renderCompanies();
    } else if (activeSection === 'departments') {
        content = renderDepartments();
    } else if (activeSection === 'opportunities') {
        content = renderOpportunities();
    } else if (activeSection === 'post-internship') {
        content = renderAdminOpportunityForm('internship');
    } else if (activeSection === 'post-job') {
        content = renderAdminOpportunityForm('job');
    } else if (activeSection === 'applications') {
        content = renderApplications();
    } else if (activeSection === 'announcements') {
        content = renderAnnouncements();
    } else if (activeSection === 'reports') {
        content = renderReports();
    } else {
        content = renderSettings();
    }

    const navBadges = {
        companies: pendingCompaniesCount,
        opportunities: pendingOppsCount,
        applications: applications.length,
    };

    return (
        <div className="admin-dashboard">
            <aside className="admin-sidebar">
                <div className="admin-sidebar-header">
                    <a className="admin-brand" href="#admin-dashboard" onClick={(event) => { event.preventDefault(); setSection('overview'); }}>
                        <span className="admin-brand-mark">P</span>
                        <span><strong>OJT Portal</strong><small>Admin workspace</small></span>
                    </a>
                    <button
                        type="button"
                        className="admin-mobile-menu-toggle"
                        aria-label={isMobileMenuOpen ? 'Close admin navigation' : 'Open admin navigation'}
                        aria-controls="admin-side-nav"
                        aria-expanded={isMobileMenuOpen}
                        onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
                    >
                        <span className="admin-hamburger-line" />
                        <span className="admin-hamburger-line" />
                        <span className="admin-hamburger-line" />
                    </button>
                </div>
                <div className="admin-sidebar-label">ADMIN MENU</div>
                <nav className={`admin-side-nav${isMobileMenuOpen ? ' is-open' : ''}`} id="admin-side-nav" aria-label="Admin dashboard">
                    {DASHBOARD_SECTIONS.map((section) => (
                        <button
                            type="button"
                            key={section.id}
                            className={`admin-nav-item${activeSection === section.id ? ' active' : ''}`}
                            aria-current={activeSection === section.id ? 'page' : undefined}
                            onClick={() => setSection(section.id)}
                        >
                            <span className="admin-nav-number">{section.number}</span>
                            <span>{section.label}</span>
                            {navBadges[section.id] > 0 && (
                                <span className="admin-nav-badge">{navBadges[section.id]}</span>
                            )}
                        </button>
                    ))}
                </nav>
                <div className="admin-sidebar-footer"><strong>Placement Cell</strong><span>College-wide administration</span></div>
            </aside>
            <div className="admin-main">
                <header className="admin-topbar">
                    <div><span>Prof. Ramkrishna More College, Akurdi</span><strong>{activeTitle}</strong></div>
                    <div className="admin-account">
                        <span className="admin-avatar" aria-hidden="true">{adminName.slice(0, 1).toUpperCase()}</span>
                        <span className="admin-account-name">{adminName}</span>
                        <button type="button" className="admin-logout-button" onClick={onLogout}>Log out</button>
                    </div>
                </header>
                <main className="admin-content">
                    {notice && <div className="admin-notice" role="status">{notice}</div>}
                    {content}
                </main>
            </div>
        </div>
    );
}

export default AdminLogin;