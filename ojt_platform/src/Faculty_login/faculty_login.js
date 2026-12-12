import React, { useEffect, useState } from 'react';
import './faculty_login.css';
import {
    ALL_APPLICATION_STATUSES,
    INITIAL_ANNOUNCEMENTS,
    INITIAL_APPLICATIONS,
    INITIAL_FACULTY,
    INITIAL_OPPORTUNITIES,
    downloadCsv,
} from '../portalData';
import API_BASE_URL from '../api';


const DASHBOARD_SECTIONS = [
    { id: 'overview', label: 'Dashboard', number: '01' },
    { id: 'students', label: 'Student List & Verification', number: '02' },
    { id: 'selected', label: 'Selected Students', number: '03' },
    { id: 'monitoring', label: 'Internship Monitoring', number: '04' },
    { id: 'reports', label: 'Reports and Analytics', number: '05' },
];

const formatCgpaDisplay = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '—';
    return /cgpa|%/i.test(raw) ? raw : `${raw} CGPA`;
};

function FacultyLogin({
    initialProfile = {},
    portal,
    onUpdateStudent,
    onShareOpportunity,
    onUpdateApplication,
    onLogout,
}) {
    const [activeSection, setActiveSection] = useState('overview');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const [localStudents, setLocalStudents] = useState([]);
    const [localOpportunities, setLocalOpportunities] = useState(INITIAL_OPPORTUNITIES);
    const [localApplications, setLocalApplications] = useState(INITIAL_APPLICATIONS);
    const [localFaculty] = useState(INITIAL_FACULTY);
    const [localAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
    const [studentsLoadState, setStudentsLoadState] = useState(portal?.students ? 'ready' : 'loading');
    const [studentsLoadError, setStudentsLoadError] = useState('');

    const portalStudents = portal?.students;
    const students = portalStudents || localStudents;
    const opportunities = portal?.opportunities || localOpportunities;
    const applications = portal?.applications || localApplications;
    const facultyList = portal?.faculty || localFaculty;
    const announcements = portal?.announcements || localAnnouncements;

    const activeFacultyRecord = facultyList.find((item) => item.email === initialProfile.email)
        || facultyList[0];

    const assignedDepartment = initialProfile.department || activeFacultyRecord?.department;
    const hasCoordinatorAccess = initialProfile.isPlacementCoordinator ?? activeFacultyRecord?.isPlacementCoordinator ?? false;
    const canUpdateInternshipStatus = initialProfile.canUpdateInternshipStatus ?? activeFacultyRecord?.canUpdateInternshipStatus ?? true;

    const [selectedStudentId, setSelectedStudentId] = useState(null);
    const [selectedMonitorOppId, setSelectedMonitorOppId] = useState(null);
    const [studentSearch, setStudentSearch] = useState('');
    const [verificationFilter, setVerificationFilter] = useState('All');
    const [departmentFilter, setDepartmentFilter] = useState('All departments');
    const [stageFilter, setStageFilter] = useState('All');
    const [applicationSearch, setApplicationSearch] = useState('');
    const [remarkDrafts, setRemarkDrafts] = useState({});
    const [ojtDrafts, setOjtDrafts] = useState({});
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

    useEffect(() => {
        if (portalStudents) {
            setStudentsLoadState('ready');
            return undefined;
        }

        let isCancelled = false;
        const loadStudents = async () => {
            setStudentsLoadState('loading');
            setStudentsLoadError('');

            try {
                const response = await fetch(`${API_BASE_URL}/api/STUDENTS`);
                const records = await response.json();
                if (!response.ok) {
                    throw new Error(records.error || `Student records could not be loaded (HTTP ${response.status}).`);
                }
                if (!Array.isArray(records)) {
                    throw new Error('The student records returned by the server are invalid.');
                }

                const databaseStudents = records.map((student, index) => {
                    if (!student || typeof student !== 'object' || Array.isArray(student)) {
                        throw new Error(`Student record ${index + 1} is invalid.`);
                    }
                    const id = student.id || student._id || student.prn;
                    if (!id) {
                        throw new Error(`Student record ${index + 1} is missing an ID or PRN.`);
                    }
                    return { ...student, id: String(id) };
                });

                if (isCancelled) return;
                setLocalStudents(databaseStudents);
                setStudentsLoadState('ready');
            } catch (error) {
                if (isCancelled) return;
                setStudentsLoadError(error.message);
                setStudentsLoadState('error');
            }
        };

        loadStudents();
        return () => {
            isCancelled = true;
        };
    }, [portalStudents]);

    const emailName = (initialProfile.email || '').split('@')[0].replace(/[._-]+/g, ' ').trim();
    const facultyName = initialProfile.fullName || activeFacultyRecord?.name || emailName || 'Faculty Member';

    const visibleStudents = students.filter((student) => (
        hasCoordinatorAccess
        || student.department === assignedDepartment
        || (activeFacultyRecord?.faculty && student.faculty === activeFacultyRecord.faculty)
    ));
    const visibleStudentIds = new Set(visibleStudents.map((student) => student.id));

    const visibleApplications = applications
        .filter((application) => visibleStudentIds.has(application.studentId))
        .map((application) => ({
            ...application,
            studentObj: students.find((student) => student.id === application.studentId),
            opportunityObj: opportunities.find((opportunity) => opportunity.id === application.opportunityId),
        }));

    const scopedOpportunities = opportunities.filter((opportunity) => (
        opportunity.approvalStatus === 'Approved'
        && (
            hasCoordinatorAccess
            || opportunity.department === assignedDepartment
            || opportunity.department === 'All departments'
            || (opportunity.faculty || []).includes(activeFacultyRecord?.faculty)
        )
    ));

    const openApprovedOpportunities = scopedOpportunities.filter((opportunity) => opportunity.status === 'Open');
    const selectedOrCompletedCount = visibleApplications.filter((app) => (
        app.status === 'Selected' || app.status === 'Completed'
    )).length;
    const pendingVerificationCount = visibleStudents.filter((student) => !student.verified).length;
    const ojtCompletedCount = visibleApplications.filter((app) => app.status === 'Completed').length;
    const activeTitle = DASHBOARD_SECTIONS.find((section) => section.id === activeSection)?.label || 'Dashboard';

    const query = studentSearch.trim().toLowerCase();
    const filteredStudents = visibleStudents.filter((student) => {
        const matchesQuery = !query || [
            student.fullName,
            student.id,
            student.prn,
            student.course,
            student.department,
            student.academicYear,
            student.skills,
        ].join(' ').toLowerCase().includes(query);
        const matchesVerify = verificationFilter === 'All'
            || (verificationFilter === 'Verified' ? student.verified : !student.verified);
        const matchesDept = departmentFilter === 'All departments' || student.department === departmentFilter;
        return matchesQuery && matchesVerify && matchesDept;
    });

    const scopedDepartments = [...new Set(visibleStudents.map((student) => student.department))];
    const visibleAnnouncements = announcements.filter((item) => (
        item.audience === 'All users' || item.audience === 'Faculty'
    ));

    const setSection = (sectionId) => {
        setActiveSection(sectionId);
        setIsMobileMenuOpen(false);
        setNotice('');
        setSelectedStudentId(null);
        setSelectedMonitorOppId(null);
    };

    const persistStudentUpdate = (studentId, updates) => {
        if (onUpdateStudent) {
            onUpdateStudent(studentId, updates);
        } else {
            setLocalStudents((current) => current.map((student) => (
                student.id === studentId ? { ...student, ...updates } : student
            )));
        }
    };

    const persistAppUpdate = (applicationId, updates) => {
        if (onUpdateApplication) {
            onUpdateApplication(applicationId, updates);
        } else {
            setLocalApplications((current) => current.map((app) => (
                app.id === applicationId ? { ...app, ...updates } : app
            )));
        }
    };

    const handleVerifyStudent = async (student, nextVerified) => {
        if (!student.prn) {
            setNotice('Cannot save verification without the student PRN.');
            return;
        }
        const existingNote = student.verificationNote === 'Pending faculty review'
            ? ''
            : student.verificationNote;
        const note = (remarkDrafts[student.id] ?? existingNote ?? '').trim();
        const verificationNote = note || (nextVerified ? `Verified by ${facultyName}.` : 'Returned for profile correction.');

        try {
            const response = await fetch(`${API_BASE_URL}/api/students/profile`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prn: student.prn,
                    verified: nextVerified,
                    verificationNote,
                }),
            });
            const saved = await response.json();
            if (!response.ok) {
                throw new Error(saved.error || 'Failed to save student verification.');
            }

            persistStudentUpdate(student.id, {
                verified: saved.verified ?? nextVerified,
                verificationNote: saved.verificationNote || verificationNote,
            });
            setNotice(`${student.fullName}'s profile marked as ${nextVerified ? 'verified' : 'needs review'}.`);
        } catch (error) {
            setNotice(`Could not save verification: ${error.message}`);
        }
    };

    const handleShareOpportunity = (opportunity) => {
        const targetDept = assignedDepartment;
        if (onShareOpportunity) {
            onShareOpportunity(opportunity.id, targetDept);
        } else {
            setLocalOpportunities((current) => current.map((item) => {
                if (item.id !== opportunity.id) return item;
                const existing = item.sharedByDepartments || [];
                const updated = existing.includes(targetDept)
                    ? existing.filter((d) => d !== targetDept)
                    : [...existing, targetDept];
                return { ...item, sharedByDepartments: updated };
            }));
        }
        const alreadyShared = (opportunity.sharedByDepartments || []).includes(targetDept);
        setNotice(alreadyShared
            ? `Removed student highlight for ${opportunity.title}.`
            : `${opportunity.title} shared with students in ${targetDept}.`);
    };

    const saveOjtMonitoring = (app) => {
        if (!canUpdateInternshipStatus) {
            setNotice('OJT completion updates require coordinator or monitoring permission.');
            return;
        }
        const draft = ojtDrafts[app.id] || {};
        const nextStatus = draft.appStatus ?? app.status;
        const nextHours = Number(draft.ojtCompletedHours ?? app.ojtCompletedHours ?? 0);
        const nextAttendance = Number(draft.attendancePercent ?? app.attendancePercent ?? 0);
        const nextRemark = draft.evaluationRemark ?? app.evaluationRemark ?? '';
        const nextVerified = draft.facultyVerifiedCompletion ?? (nextStatus === 'Completed' ? true : app.facultyVerifiedCompletion);

        persistAppUpdate(app.id, {
            status: nextStatus,
            ojtCompletedHours: nextHours,
            attendancePercent: nextAttendance,
            evaluationRemark: nextRemark,
            facultyVerifiedCompletion: nextVerified,
        });
        setNotice(`OJT monitoring record updated for ${app.studentObj?.fullName || app.studentId}.`);
    };

    const exportDepartmentCsv = () => {
        const headers = ['Student ID', 'PRN', 'Name', 'Department', 'Course', 'CGPA', 'Verified', 'Applications', 'Selected/Completed'];
        const rows = visibleStudents.map((student) => {
            const apps = visibleApplications.filter((a) => a.studentId === student.id);
            const outcomes = apps.filter((a) => a.status === 'Selected' || a.status === 'Completed').length;
            return [
                student.id,
                student.prn || '',
                student.fullName,
                student.department,
                student.course,
                formatCgpaDisplay(student.cgpa),
                student.verified ? 'Verified' : 'Needs review',
                apps.length,
                outcomes,
            ];
        });
        downloadCsv('faculty-department-report.csv', headers, rows);
        setNotice('Department report exported as CSV.');
    };

    const statusPillClass = (status) => {
        if (status === 'Selected' || status === 'Completed') return 'verified';
        if (status === 'Rejected') return 'danger';
        if (status === 'Shortlisted') return 'pending';
        return '';
    };

    const renderStudentListAndVerification = () => {
        const selectedStudent = selectedStudentId
            ? visibleStudents.find((student) => student.id === selectedStudentId)
            : null;

        if (selectedStudent) {
            const studentApps = visibleApplications.filter((app) => app.studentId === selectedStudent.id);
            return (
                <section className="faculty-panel">
                    <div className="faculty-back-bar">
                        <button
                            type="button"
                            className="faculty-back-button"
                            onClick={() => setSelectedStudentId(null)}
                        >
                            ← Back to student list
                        </button>
                        <span className={`faculty-status-pill ${selectedStudent.verified ? 'verified' : 'pending'}`}>
                            {selectedStudent.verified ? 'Verified profile' : 'Needs verification'}
                        </span>
                    </div>

                    <div className="faculty-panel-heading">
                        <div>
                            <span className="faculty-eyebrow">STEP 02 · STUDENT DETAILS &amp; VERIFICATION</span>
                            <h3>{selectedStudent.fullName}</h3>
                            <p>{selectedStudent.course} · {selectedStudent.department} · Academic Year {selectedStudent.academicYear}</p>
                        </div>
                        <span className="faculty-count-badge">PRN: {selectedStudent.prn || selectedStudent.id}</span>
                    </div>

                    <div className="faculty-student-details">
                        <div className="faculty-facts-grid">
                            <span><strong>College email</strong>{selectedStudent.email}</span>
                            <span><strong>Phone number</strong>{selectedStudent.phone || 'Not provided'}</span>
                            <span><strong>Current aggregate</strong>{formatCgpaDisplay(selectedStudent.cgpa)}</span>
                            <span><strong>Faculty / stream</strong>{selectedStudent.faculty}</span>
                            <span><strong>Skills</strong>{selectedStudent.skills || 'Not specified'}</span>
                            <span>
                                <strong>Attached resume</strong>
                                {selectedStudent.resume
                                    ? `${selectedStudent.resume} (Updated ${selectedStudent.resumeUpdatedAt || 'Recently'})`
                                    : 'No resume uploaded'}
                            </span>
                        </div>

                        <div className="faculty-verify-controls">
                            <label className="faculty-inline-field">
                                <span>Verification remark</span>
                                <input
                                    value={remarkDrafts[selectedStudent.id] ?? selectedStudent.verificationNote ?? ''}
                                    onChange={(event) => setRemarkDrafts((prev) => ({
                                        ...prev,
                                        [selectedStudent.id]: event.target.value,
                                    }))}
                                    placeholder="Add verification note or correction request"
                                />
                            </label>
                            <button
                                type="button"
                                className="faculty-secondary-button"
                                onClick={() => handleVerifyStudent(selectedStudent, false)}
                            >
                                Flag for review
                            </button>
                            <button
                                type="button"
                                className="faculty-primary-button"
                                onClick={() => handleVerifyStudent(selectedStudent, true)}
                            >
                                Verify details
                            </button>
                        </div>
                    </div>

                    <div className="faculty-detail-section">
                        <h4>Applied internships &amp; jobs ({studentApps.length})</h4>
                        {studentApps.length ? (
                            <div className="faculty-table-wrap">
                                <table className="faculty-table">
                                    <thead>
                                        <tr>
                                            <th>Opportunity &amp; company</th>
                                            <th>Type</th>
                                            <th>Applied on</th>
                                            <th>Stage / OJT progress</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {studentApps.map((app) => (
                                            <tr key={app.id}>
                                                <td>
                                                    <strong>{app.opportunityObj?.title || app.opportunityId}</strong>
                                                    <span>{app.opportunityObj?.company}</span>
                                                </td>
                                                <td>{app.opportunityObj?.type || '—'}</td>
                                                <td>{app.appliedOn}</td>
                                                <td>
                                                    <span className={`faculty-status-pill ${statusPillClass(app.status)}`}>{app.status}</span>
                                                    {app.status === 'Completed' && (
                                                        <span>{app.ojtCompletedHours} hrs · {app.attendancePercent}% attendance</span>
                                                    )}
                                                </td>
                                                <td>
                                                    <button
                                                        type="button"
                                                        className="faculty-table-action"
                                                        onClick={() => {
                                                            setActiveSection('monitoring');
                                                            setSelectedMonitorOppId(app.opportunityId);
                                                        }}
                                                    >
                                                        View in monitoring →
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="faculty-empty-state">This student has not applied to any internships or jobs yet.</div>
                        )}
                    </div>
                </section>
            );
        }

        return (
            <section className="faculty-panel">
                <div className="faculty-panel-heading">
                    <div>
                        <h3>Student list &amp; verification</h3>
                    </div>
                    <span className="faculty-count-badge">{filteredStudents.length} student(s)</span>
                </div>
                <div className="faculty-toolbar">
                    <label className="faculty-search">
                        <span className="faculty-visually-hidden">Search students</span>
                        <span aria-hidden="true">⌕</span>
                        <input
                            value={studentSearch}
                            onChange={(event) => setStudentSearch(event.target.value)}
                            placeholder="Search name, PRN, course, skills, or ID"
                        />
                    </label>
                    <div className="faculty-filter-row">
                        {hasCoordinatorAccess && (
                            <select
                                className="faculty-filter-select"
                                aria-label="Filter by department"
                                value={departmentFilter}
                                onChange={(event) => setDepartmentFilter(event.target.value)}
                            >
                                <option>All departments</option>
                                {scopedDepartments.map((dept) => <option key={dept}>{dept}</option>)}
                            </select>
                        )}
                        <select
                            className="faculty-filter-select"
                            aria-label="Filter by verification status"
                            value={verificationFilter}
                            onChange={(event) => setVerificationFilter(event.target.value)}
                        >
                            <option value="All">All profiles</option>
                            <option value="Verified">Verified</option>
                            <option value="Needs review">Needs review</option>
                        </select>
                    </div>
                </div>
                <div className="faculty-table-wrap">
                    <table className="faculty-table">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>Course &amp; aggregate</th>
                                <th>Profile status</th>
                                <th>Resume</th>
                                <th>Applications</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredStudents.map((student) => {
                                const appCount = visibleApplications.filter((a) => a.studentId === student.id).length;
                                return (
                                    <tr key={student.id}>
                                        <td><strong>{student.fullName}</strong><span>{student.prn || student.id} · {student.email}</span></td>
                                        <td>{student.course}<span>{formatCgpaDisplay(student.cgpa)} · {student.academicYear}</span></td>
                                        <td>
                                            <span className={`faculty-status-pill ${student.verified ? 'verified' : 'pending'}`}>
                                                {student.verified ? 'Verified' : 'Needs review'}
                                            </span>
                                        </td>
                                        <td>{student.resume ? student.resume : 'Not uploaded'}</td>
                                        <td>{appCount} applied</td>
                                        <td>
                                            <button
                                                type="button"
                                                className="faculty-table-action"
                                                onClick={() => setSelectedStudentId(student.id)}
                                            >
                                                Verify &amp; view details →
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {!filteredStudents.length && <div className="faculty-empty-state">No students match the current filters.</div>}
                </div>
            </section>
        );
    };

    const renderOpportunities = (type) => {
        const typeLabel = type === 'internship' ? 'Internship opportunities' : 'Job opportunities';
        const list = openApprovedOpportunities.filter((opportunity) => opportunity.type === type);
        return (
            <section className="faculty-panel">
                <div className="faculty-panel-heading">
                    <div>
                        <span className="faculty-eyebrow">APPROVED LISTINGS</span>
                        <h3>{typeLabel}</h3>
                        <p>Review approved postings and share relevant opportunities directly with students in your department.</p>
                    </div>
                    <span className="faculty-count-badge">{list.length} listing(s)</span>
                </div>
                <div className="faculty-opportunity-grid">
                    {list.map((opportunity) => {
                        const isShared = (opportunity.sharedByDepartments || []).includes(assignedDepartment);
                        return (
                            <article className="faculty-opportunity-card" key={opportunity.id}>
                                <div className="faculty-opportunity-card-top">
                                    <span className={`faculty-type-tag ${opportunity.type}`}>{opportunity.type}</span>
                                    {isShared && <span className="faculty-shared-tag">Shared with students</span>}
                                </div>
                                <h4>{opportunity.title}</h4>
                                <p>{opportunity.company} · {opportunity.location}</p>
                                <span className="faculty-opportunity-department">
                                    {opportunity.department} · {opportunity.compensation} · {opportunity.duration}
                                </span>
                                <div className="faculty-skill-list">
                                    {(opportunity.skills || []).map((skill) => <span key={skill}>{skill}</span>)}
                                </div>
                                <div className="faculty-opportunity-footer">
                                    <span>Deadline: {opportunity.deadline}</span>
                                    <button
                                        type="button"
                                        className={isShared ? 'faculty-secondary-button' : 'faculty-primary-button'}
                                        aria-pressed={isShared}
                                        onClick={() => handleShareOpportunity(opportunity)}
                                    >
                                        {isShared ? 'Shared (click to unshare)' : 'Share with students'}
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                    {!list.length && <div className="faculty-empty-state">No approved listings are currently open for this scope.</div>}
                </div>
            </section>
        );
    };

    const renderApplications = (selectedOnly = false) => {
        const stages = ['All', ...ALL_APPLICATION_STATUSES];
        const appQuery = applicationSearch.trim().toLowerCase();
        const records = visibleApplications.filter((app) => {
            const matchesStage = selectedOnly
                ? ['Selected', 'Completed'].includes(app.status)
                : (stageFilter === 'All' || app.status === stageFilter);
            const searchable = [
                app.studentObj?.fullName,
                app.studentObj?.prn,
                app.studentId,
                app.opportunityObj?.title,
                app.opportunityObj?.company,
            ].join(' ').toLowerCase();
            return matchesStage && (!appQuery || searchable.includes(appQuery));
        });

        return (
            <section className="faculty-panel">
                <div className="faculty-panel-heading">
                    <div>
                        <span className="faculty-eyebrow">{selectedOnly ? 'PLACEMENT & OJT SELECTIONS' : 'APPLICATION PIPELINE'}</span>
                        <h3>{selectedOnly ? 'Selected students' : 'Application tracking'}</h3>
                    </div>
                    <span className="faculty-count-badge">{records.length} record(s)</span>
                </div>
                {!selectedOnly && (
                    <>
                        <div className="faculty-toolbar">
                            <label className="faculty-search">
                                <span className="faculty-visually-hidden">Search student applications</span>
                                <span aria-hidden="true">⌕</span>
                                <input
                                    value={applicationSearch}
                                    onChange={(event) => setApplicationSearch(event.target.value)}
                                    placeholder="Search student name, PRN, opportunity, or company"
                                />
                            </label>
                        </div>
                        <div className="faculty-stage-tabs" role="group" aria-label="Filter applications by stage">
                            {stages.map((stage) => (
                                <button
                                    key={stage}
                                    type="button"
                                    className={`faculty-stage-tab${stageFilter === stage ? ' active' : ''}`}
                                    onClick={() => setStageFilter(stage)}
                                >
                                    {stage}
                                </button>
                            ))}
                        </div>
                    </>
                )}
                {records.length ? (
                    <div className="faculty-table-wrap">
                        <table className="faculty-table">
                            <thead>
                                <tr>
                                    <th>Student</th>
                                    <th>Opportunity &amp; company</th>
                                    <th>{selectedOnly ? 'Joining & offer' : 'Interview / stage notes'}</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>{records.map((app) => (
                                <tr key={app.id}>
                                    <td><strong>{app.studentObj?.fullName || app.studentId}</strong><span>{app.studentObj?.prn || app.id} · {app.studentObj?.course}</span></td>
                                    <td>
                                        <strong>{app.opportunityObj?.title || app.opportunityId}</strong>
                                        <span>{app.opportunityObj?.company} · {app.opportunityObj?.type}</span>
                                    </td>
                                    <td>
                                        {selectedOnly
                                            ? (
                                                <>
                                                    <strong>{app.joiningDate ? `Joining: ${app.joiningDate}` : 'Offer issued'}</strong>
                                                    <span>{app.offerAccepted ? 'Offer accepted by student' : 'Awaiting student confirmation'}</span>
                                                </>
                                            )
                                            : (
                                                <>
                                                    <strong>{app.interviewAt ? new Date(app.interviewAt).toLocaleString() : `Applied ${app.appliedOn}`}</strong>
                                                    <span>{app.interviewDetails || app.coverNote || 'In pipeline'}</span>
                                                </>
                                            )}
                                    </td>
                                    <td>
                                        <span className={`faculty-status-pill ${statusPillClass(app.status)}`}>
                                            {app.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}</tbody>
                        </table>
                    </div>
                ) : (
                    <div className="faculty-empty-state">No application records match this search or filter.</div>
                )}
            </section>
        );
    };

    const renderInternshipMonitoring = () => {
        const selectedOpp = selectedMonitorOppId
            ? scopedOpportunities.find((opp) => opp.id === selectedMonitorOppId)
            : null;

        if (selectedOpp) {
            const oppApps = visibleApplications.filter((app) => app.opportunityId === selectedOpp.id);
            const ojtEligibleApps = oppApps.filter((app) => ['Selected', 'Completed'].includes(app.status));
            const completedApps = oppApps.filter((app) => app.status === 'Completed');

            return (
                <section className="faculty-panel">
                    <div className="faculty-back-bar">
                        <button
                            type="button"
                            className="faculty-back-button"
                            onClick={() => setSelectedMonitorOppId(null)}
                        >
                            ← Back to internships &amp; jobs
                        </button>
                        <span className="faculty-count-badge">
                            {oppApps.length} applied · {completedApps.length} completed
                        </span>
                    </div>

                    <div className="faculty-panel-heading">
                        <div>
                            <span className="faculty-eyebrow">OPPORTUNITY MONITORING DETAIL</span>
                            <h3>{selectedOpp.title}</h3>
                            <p>{selectedOpp.company} · {selectedOpp.type === 'internship' ? 'Internship (OJT)' : 'Job'} · {selectedOpp.duration} · {selectedOpp.compensation}</p>
                        </div>
                        <span className={`faculty-type-tag ${selectedOpp.type}`}>{selectedOpp.type}</span>
                    </div>

                    <div className="faculty-detail-section">
                        <h4>01. Students who applied ({oppApps.length})</h4>
                        {oppApps.length ? (
                            <div className="faculty-table-wrap">
                                <table className="faculty-table">
                                    <thead>
                                        <tr>
                                            <th>Student</th>
                                            <th>Course &amp; CGPA</th>
                                            <th>Applied on</th>
                                            <th>Current stage</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {oppApps.map((app) => (
                                            <tr key={app.id}>
                                                <td><strong>{app.studentObj?.fullName || app.studentId}</strong><span>{app.studentObj?.prn || app.id}</span></td>
                                                <td>{app.studentObj?.course}<span>{formatCgpaDisplay(app.studentObj?.cgpa)}</span></td>
                                                <td>{app.appliedOn}</td>
                                                <td>
                                                    <span className={`faculty-status-pill ${statusPillClass(app.status)}`}>
                                                        {app.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="faculty-empty-state">No students in your department have applied for this opportunity yet.</div>
                        )}
                    </div>

                    <div className="faculty-detail-section">
                        <h4>02. Selected &amp; completed OJT monitoring ({ojtEligibleApps.length})</h4>
                        {ojtEligibleApps.length ? (
                            <div className="faculty-ojt-list">
                                {ojtEligibleApps.map((app) => {
                                    const draft = ojtDrafts[app.id] || {};
                                    const currentStatus = draft.appStatus ?? app.status;
                                    const currentHours = draft.ojtCompletedHours ?? app.ojtCompletedHours ?? 0;
                                    const currentAttendance = draft.attendancePercent ?? app.attendancePercent ?? 0;
                                    const currentRemark = draft.evaluationRemark ?? app.evaluationRemark ?? '';
                                    const isCompleted = currentStatus === 'Completed';

                                    return (
                                        <article className="faculty-ojt-card" key={app.id}>
                                            <div className="faculty-ojt-header">
                                                <div>
                                                    <span className={`faculty-status-pill ${isCompleted ? 'verified' : 'pending'}`}>
                                                        {app.facultyVerifiedCompletion ? 'Completion verified' : currentStatus}
                                                    </span>
                                                    <h4>{app.studentObj?.fullName}</h4>
                                                    <p>{app.studentObj?.course} ({app.studentObj?.prn})</p>
                                                </div>
                                                <span className="faculty-count-badge">
                                                    {currentHours} / {app.ojtTargetHours || 240} hrs · {currentAttendance}% attendance
                                                </span>
                                            </div>
                                            <div className="faculty-facts-grid" style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #edf0f4' }}>
                                                <span><strong>Period</strong>{app.ojtStartDate || app.joiningDate || 'Started'} to {app.ojtEndDate || 'Ongoing'}</span>
                                                <span><strong>Company documents</strong>{app.certificateFile || 'Certificate pending'} · {app.attendanceFile || 'Attendance pending'}</span>
                                            </div>
                                            <div className="faculty-verify-controls">
                                                <label className="faculty-inline-field" style={{ flex: '0 1 160px' }}>
                                                    <span>Completion status</span>
                                                    <select
                                                        className="faculty-filter-select"
                                                        value={currentStatus}
                                                        disabled={!canUpdateInternshipStatus}
                                                        onChange={(event) => setOjtDrafts((prev) => ({
                                                            ...prev,
                                                            [app.id]: { ...prev[app.id], appStatus: event.target.value },
                                                        }))}
                                                    >
                                                        <option value="Selected">In progress (Selected)</option>
                                                        <option value="Completed">Completed</option>
                                                    </select>
                                                </label>
                                                <label className="faculty-inline-field" style={{ flex: '0 1 115px' }}>
                                                    <span>Completed hrs</span>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max="500"
                                                        value={currentHours}
                                                        disabled={!canUpdateInternshipStatus}
                                                        onChange={(event) => setOjtDrafts((prev) => ({
                                                            ...prev,
                                                            [app.id]: { ...prev[app.id], ojtCompletedHours: event.target.value },
                                                        }))}
                                                    />
                                                </label>
                                                <label className="faculty-inline-field" style={{ flex: '0 1 115px' }}>
                                                    <span>Attendance %</span>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max="100"
                                                        value={currentAttendance}
                                                        disabled={!canUpdateInternshipStatus}
                                                        onChange={(event) => setOjtDrafts((prev) => ({
                                                            ...prev,
                                                            [app.id]: { ...prev[app.id], attendancePercent: event.target.value },
                                                        }))}
                                                    />
                                                </label>
                                                <label className="faculty-inline-field">
                                                    <span>Faculty verification remark</span>
                                                    <input
                                                        value={currentRemark}
                                                        disabled={!canUpdateInternshipStatus}
                                                        onChange={(event) => setOjtDrafts((prev) => ({
                                                            ...prev,
                                                            [app.id]: { ...prev[app.id], evaluationRemark: event.target.value },
                                                        }))}
                                                        placeholder="Attendance & certificate verification notes"
                                                    />
                                                </label>
                                                <button
                                                    type="button"
                                                    className="faculty-primary-button"
                                                    disabled={!canUpdateInternshipStatus}
                                                    onClick={() => saveOjtMonitoring(app)}
                                                >
                                                    Save &amp; verify
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="faculty-empty-state">No students have reached Selected or Completed stage in this opportunity yet.</div>
                        )}
                        <p className="faculty-permission-note">
                            {canUpdateInternshipStatus
                                ? 'You are authorized to verify OJT attendance, completion certificates, and update completion status.'
                                : 'Monitoring controls are view-only for your account. Contact the placement administrator for update access.'}
                        </p>
                    </div>
                </section>
            );
        }

        return (
            <section className="faculty-panel">
                <div className="faculty-panel-heading">
                    <div>
                        <span className="faculty-eyebrow">INTERNSHIPS &amp; JOBS</span>
                        <h3>Internship monitoring</h3>
                    </div>
                    <span className="faculty-count-badge">{scopedOpportunities.length} opportunities</span>
                </div>
                <div className="faculty-monitor-grid">
                    {scopedOpportunities.map((opp) => {
                        const oppApps = visibleApplications.filter((a) => a.opportunityId === opp.id);
                        const ongoingCount = oppApps.filter((a) => a.status === 'Selected').length;
                        const doneCount = oppApps.filter((a) => a.status === 'Completed').length;
                        return (
                            <article className="faculty-monitor-card" key={opp.id}>
                                <div className="faculty-opportunity-card-top">
                                    <span className={`faculty-type-tag ${opp.type}`}>{opp.type}</span>
                                    <span className="faculty-count-badge">{opp.status}</span>
                                </div>
                                <h4>{opp.title}</h4>
                                <p>{opp.company} · {opp.department}</p>
                                <div className="faculty-monitor-counts">
                                    <span>{oppApps.length} Applied</span>
                                    <span>{ongoingCount} Selected</span>
                                    <span className={doneCount > 0 ? 'done' : ''}>{doneCount} Completed</span>
                                </div>
                                <div className="faculty-opportunity-footer">
                                    <span>{opp.duration} · {opp.compensation}</span>
                                    <button
                                        type="button"
                                        className="faculty-primary-button"
                                        onClick={() => setSelectedMonitorOppId(opp.id)}
                                    >
                                        View students →
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>
        );
    };

    const renderReports = () => {
        const verifiedCount = visibleStudents.length - pendingVerificationCount;
        const appTotal = visibleApplications.length;
        const shortlistedCount = visibleApplications.filter((app) => app.status === 'Shortlisted').length;
        const interviewCount = visibleApplications.filter((app) => app.status === 'Interview scheduled').length;
        const selectedCount = visibleApplications.filter((app) => app.status === 'Selected').length;
        const completedCount = visibleApplications.filter((app) => app.status === 'Completed').length;

        const reportBars = [
            { label: 'Profiles verified', count: verifiedCount, total: Math.max(visibleStudents.length, 1) },
            { label: 'Total applications', count: appTotal, total: Math.max(appTotal, visibleStudents.length, 1) },
            { label: 'Shortlisted', count: shortlistedCount, total: Math.max(appTotal, 1) },
            { label: 'Interview scheduled', count: interviewCount, total: Math.max(appTotal, 1) },
            { label: 'Selected', count: selectedCount, total: Math.max(appTotal, 1) },
            { label: 'OJT completed', count: completedCount, total: Math.max(appTotal, 1) },
        ];

        return (
            <section className="faculty-panel">
                <div className="faculty-panel-heading">
                    <div>
                        <span className="faculty-eyebrow">DEPARTMENT ANALYTICS</span>
                        <h3>Reports and analytics</h3>
                        <p>Department-wise verification, application funnel, placement outcomes, and OJT completion summary.</p>
                    </div>
                    <button type="button" className="faculty-primary-button" onClick={exportDepartmentCsv}>
                        Export CSV report
                    </button>
                </div>
                <div className="faculty-report-grid">
                    {reportBars.map((bar) => (
                        <div className="faculty-report-row" key={bar.label}>
                            <div><strong>{bar.label}</strong><span>{bar.count}</span></div>
                            <div className="faculty-report-track">
                                <span style={{ width: `${Math.min((bar.count / bar.total) * 100, 100)}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
                <div className="faculty-table-wrap">
                    <table className="faculty-table">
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
                            {scopedDepartments.map((dept) => {
                                const deptStudents = visibleStudents.filter((s) => s.department === dept);
                                const deptIds = new Set(deptStudents.map((s) => s.id));
                                const deptApps = visibleApplications.filter((a) => deptIds.has(a.studentId));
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

    let content;
    if (activeSection === 'overview') {
        content = (
            <>
                <section className="faculty-welcome">
                    <div>
                        <span className="faculty-eyebrow">FACULTY WORKSPACE</span>
                        <h2>Welcome, {facultyName}</h2>
                    </div>
                    
                </section>
                <section className="faculty-metrics" aria-label="Department activity summary">
                    <article><span>Students in scope</span><strong>{visibleStudents.length}</strong><small>{hasCoordinatorAccess ? 'Across departments' : assignedDepartment}</small></article>
                    <article><span>Pending verification</span><strong>{pendingVerificationCount}</strong><small>Profiles &amp; resumes to review</small></article>
                    <article><span>Active applications</span><strong>{visibleApplications.length}</strong><small>Tracked across pipeline stages</small></article>
                    <article><span>Selected &amp; OJT</span><strong>{selectedOrCompletedCount}</strong><small>{ojtCompletedCount} OJT completed</small></article>
                </section>
                <div className="faculty-overview-grid">
                    <section className="faculty-panel faculty-quick-panel">
                        <div className="faculty-panel-heading"><div><span className="faculty-eyebrow">QUICK ACCESS</span><h3>Faculty workflow</h3></div></div>
                        {[
                            ['students', 'Review & verify student details'],
                            ['monitoring', 'Monitor internships by opportunity'],
                            ['reports', 'Generate department report'],
                        ].map(([section, label]) => (
                            <button type="button" className="faculty-quick-link" key={section} onClick={() => setSection(section)}>
                                <span>{label}</span><span aria-hidden="true">→</span>
                            </button>
                        ))}
                    </section>
        
                </div>
                {visibleAnnouncements.length > 0 && (
                    <section className="faculty-panel">
                        <div className="faculty-panel-heading">
                            <div><span className="faculty-eyebrow">PORTAL UPDATES</span><h3>Placement cell announcements</h3></div>
                            <span className="faculty-count-badge">{visibleAnnouncements.length} notices</span>
                        </div>
                        <div className="faculty-announcement-list">
                            {visibleAnnouncements.map((item) => (
                                <article className="faculty-announcement-item" key={item.id}>
                                    <span>{item.priority || 'General'} · {item.date}</span>
                                    <h4>{item.title}</h4>
                                    <p>{item.message}</p>
                                </article>
                            ))}
                        </div>
                    </section>
                )}
            </>
        );
    } else if (activeSection === 'students') {
        content = renderStudentListAndVerification();
    } else if (activeSection === 'departments') {
        content = (
            <section className="faculty-panel">
                <div className="faculty-panel-heading">
                    <div>
                        <span className="faculty-eyebrow">ACADEMIC ORGANIZATION</span>
                        <h3>Department-wise students</h3>
                        <p>Breakdown of registered students, verification status, and placement progress by department.</p>
                    </div>
                    <span className="faculty-count-badge">{scopedDepartments.length} department(s)</span>
                </div>
                <div className="faculty-department-grid">
                    {scopedDepartments.map((department) => {
                        const deptStudents = visibleStudents.filter((student) => student.department === department);
                        const deptIds = new Set(deptStudents.map((s) => s.id));
                        const deptApps = visibleApplications.filter((a) => deptIds.has(a.studentId));
                        const verifiedInDept = deptStudents.filter((s) => s.verified).length;
                        const placedInDept = deptApps.filter((a) => a.status === 'Selected' || a.status === 'Completed').length;
                        return (
                            <article className="faculty-department-card" key={department}>
                                <span>{deptStudents.length} registered student(s)</span>
                                <h4>{department}</h4>
                                <p>{[...new Set(deptStudents.map((student) => student.course))].join(' · ')}</p>
                                <div className="faculty-dept-stats">
                                    <span>Verified: {verifiedInDept}/{deptStudents.length}</span>
                                    <span>Applications: {deptApps.length}</span>
                                    <span>Selected/OJT: {placedInDept}</span>
                                </div>
                                <button
                                    type="button"
                                    className="faculty-table-action"
                                    onClick={() => {
                                        setDepartmentFilter(department);
                                        setSelectedStudentId(null);
                                        setActiveSection('students');
                                    }}
                                >
                                    View students →
                                </button>
                            </article>
                        );
                    })}
                </div>
            </section>
        );
    } else if (activeSection === 'internships' || activeSection === 'jobs') {
        content = renderOpportunities(activeSection === 'internships' ? 'internship' : 'job');
    } else if (activeSection === 'applications') {
        content = renderApplications(false);
    } else if (activeSection === 'selected') {
        content = renderApplications(true);
    } else if (activeSection === 'monitoring') {
        content = renderInternshipMonitoring();
    } else {
        content = renderReports();
    }

    const navBadges = {
        students: pendingVerificationCount,
        applications: visibleApplications.length,
        monitoring: scopedOpportunities.length,
    };

    return (
        <div className="faculty-dashboard">
            <aside className="faculty-sidebar">
                <div className="faculty-sidebar-header">
                    <a className="faculty-brand" href="#faculty-dashboard" onClick={(event) => { event.preventDefault(); setSection('overview'); }}>
                        <span className="faculty-brand-mark">P</span>
                        <span><strong>OJT Portal</strong><small>Faculty workspace</small></span>
                    </a>
                    <button
                        type="button"
                        className="faculty-mobile-menu-toggle"
                        aria-label={isMobileMenuOpen ? 'Close faculty navigation' : 'Open faculty navigation'}
                        aria-controls="faculty-side-nav"
                        aria-expanded={isMobileMenuOpen}
                        onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
                    >
                        <span className="faculty-hamburger-line" />
                        <span className="faculty-hamburger-line" />
                        <span className="faculty-hamburger-line" />
                    </button>
                </div>
                <div className="faculty-sidebar-label">FACULTY MENU</div>
                <nav
                    className={`faculty-side-nav${isMobileMenuOpen ? ' is-open' : ''}`}
                    id="faculty-side-nav"
                    aria-label="Faculty dashboard"
                >
                    {DASHBOARD_SECTIONS.map((section) => (
                        <button
                            type="button"
                            key={section.id}
                            className={`faculty-nav-item${activeSection === section.id ? ' active' : ''}`}
                            aria-current={activeSection === section.id ? 'page' : undefined}
                            onClick={() => setSection(section.id)}
                        >
                            <span className="faculty-nav-number">{section.number}</span>
                            <span>{section.label}</span>
                            {navBadges[section.id] > 0 && (
                                <span className="faculty-nav-badge">{navBadges[section.id]}</span>
                            )}
                        </button>
                    ))}
                </nav>
            </aside>
            <div className="faculty-main">
                <header className="faculty-topbar">
                    <div><span>Prof. Ramkrishna More College, Akurdi</span><strong>{activeTitle}</strong></div>
                    <div className="faculty-account">
                        <span className="faculty-avatar" aria-hidden="true">{facultyName.slice(0, 1).toUpperCase()}</span>
                        <span className="faculty-account-name">{facultyName}</span>
                        <button type="button" className="faculty-logout-button" onClick={onLogout}>Log out</button>
                    </div>
                </header>
                <main className="faculty-content">
                    {notice && <div className="faculty-notice" role="status">{notice}</div>}
                    {studentsLoadState === 'loading' && (
                        <div className="faculty-notice" role="status">Loading student records from the database...</div>
                    )}
                    {studentsLoadState === 'error' && (
                        <div className="faculty-notice" role="alert">Could not load students from the database: {studentsLoadError}</div>
                    )}
                    {content}
                </main>
            </div>
        </div>
    );
}

export default FacultyLogin;
