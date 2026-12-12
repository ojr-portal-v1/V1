import React, { useEffect, useMemo, useRef, useState } from 'react';
import './student_login.css';
import { ACADEMIC_STREAMS } from '../Subject_data/Streamdata';
import {
    INITIAL_ANNOUNCEMENTS,
    INITIAL_APPLICATIONS,
    INITIAL_OPPORTUNITIES,
    INITIAL_STUDENTS,
    PORTAL_STAGES,
} from '../portalData';
import API_BASE_URL from '../api';

const DASHBOARD_SECTIONS = [
    { id: 'overview', label: 'Dashboard', number: '01' },
    { id: 'profile', label: 'My Profile', number: '02' },
    { id: 'resume', label: 'Upload Resume', number: '03' },
    { id: 'internships', label: 'Available Internships', number: '04' },
    { id: 'jobs', label: 'Available Jobs', number: '05' },
    { id: 'applications', label: 'My Applications', number: '06' },
    { id: 'interviews', label: 'Interview Schedule', number: '07' },
    { id: 'selected', label: 'Selected Opportunities', number: '08' },
    { id: 'certificates', label: 'Internship Certificates', number: '09' },
];

const ACADEMIC_YEARS = ['2026–27', '2025–26', '2024–25', '2023–24'];
const FACULTY_IDS = { Arts: 'arts', Commerce: 'commerce', Science: 'science' };
const LOCKED_PROFILE_FIELDS = ['fullName', 'prn', 'faculty', 'department', 'course'];

const normalizePrn = (prn) => String(prn || '').trim().toUpperCase();
const hasCompleteIdentity = (student) => (
    ['fullName', 'prn', 'faculty', 'department', 'course']
        .every((field) => String(student[field] || '').trim())
);

const syncStudentToMongo = async (payload) => {
    const response = await fetch(`${API_BASE_URL}/api/students/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || 'Failed to save student record');
    }
    return data;
};

const formatCgpaNumber = (raw) => {
    const num = String(raw || '').replace(/[^\d.]/g, '');
    return num;
};

const getFileBadge = (filename) => {
    const ext = String(filename || '').split('.').pop().toUpperCase();
    return ext && ext.length <= 4 ? ext : 'PDF';
};

function StudentLogin({ initialProfile = {}, portal, onUpdateStudent, onApplyOpportunity, onAcceptOffer, onLogout }) {
    const defaultStudent = INITIAL_STUDENTS[0];
    const requestedPrn = String(initialProfile.prn || '').trim();
    const [activeSection, setActiveSection] = useState('overview');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const [localStudents, setLocalStudents] = useState(INITIAL_STUDENTS);
    const [localOpportunities, setLocalOpportunities] = useState(INITIAL_OPPORTUNITIES);
    const [localApplications, setLocalApplications] = useState(INITIAL_APPLICATIONS);
    const [localAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
    const [oppsLoaded, setOppsLoaded] = useState(false);
    const [appsLoaded, setAppsLoaded] = useState(false);

    const students = portal?.students || localStudents;
    const opportunities = oppsLoaded ? localOpportunities : (portal?.opportunities || localOpportunities);
    const applications = appsLoaded ? localApplications : (portal?.applications || localApplications);
    const announcements = portal?.announcements || localAnnouncements;
    const allowResumeUpdates = portal?.settings ? portal.settings.resumeUpdates : true;

    const activeStudent = students.find((student) => (
        requestedPrn
            ? normalizePrn(student.prn) === normalizePrn(requestedPrn)
            : student.id === initialProfile.studentId
    )) || (requestedPrn ? {
        id: `PRN-${normalizePrn(requestedPrn)}`,
        fullName: initialProfile.fullName || '',
        email: initialProfile.email || '',
        prn: requestedPrn,
    } : defaultStudent);

    const [profileForm, setProfileForm] = useState({
        fullName: initialProfile.fullName || activeStudent.fullName,
        email: initialProfile.email || activeStudent.email,
        prn: initialProfile.prn || activeStudent.prn || '',
        phone: activeStudent.phone || '',
        faculty: activeStudent.faculty || '',
        department: activeStudent.department || '',
        course: activeStudent.course || '',
        academicYear: activeStudent.academicYear || '',
        cgpa: formatCgpaNumber(activeStudent.cgpa),
        skills: activeStudent.skills || '',
    });

    const [searchText, setSearchText] = useState('');
    const [stageFilter, setStageFilter] = useState('All');
    const [applyingOpportunity, setApplyingOpportunity] = useState(null);
    const [applicationDraft, setApplicationDraft] = useState({
        marks: formatCgpaNumber(activeStudent.cgpa),
        availability: 'Immediate',
        coverNote: '',
    });
    const [documentPreview, setDocumentPreview] = useState(null);
    const [focusedCertificateId, setFocusedCertificateId] = useState(null);
    const [showUploadDropzone, setShowUploadDropzone] = useState(!activeStudent.resume);
    const [uploadingFile, setUploadingFile] = useState(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [isIdentityLocked, setIsIdentityLocked] = useState(false);
    const [studentLoadState, setStudentLoadState] = useState(requestedPrn ? 'loading' : 'missing-prn');
    const [studentLoadError, setStudentLoadError] = useState('');
    const [notice, setNotice] = useState('');
    const uploadTimerRef = useRef(null);

    useEffect(() => {
        const closeOnEscape = (event) => {
            if (event.key === 'Escape') {
                setIsMobileMenuOpen(false);
            }
        };
        document.addEventListener('keydown', closeOnEscape);
        return () => {
            document.removeEventListener('keydown', closeOnEscape);
            if (uploadTimerRef.current) {
                clearInterval(uploadTimerRef.current);
            }
        };
    }, []);

    const persistStudentUpdate = (updates) => {
        if (onUpdateStudent) {
            onUpdateStudent(activeStudent.id, updates);
        } else {
            setLocalStudents((current) => {
                const hasStudent = current.some((student) => (
                    student.id === activeStudent.id
                    || normalizePrn(student.prn) === normalizePrn(activeStudent.prn)
                ));
                if (!hasStudent) {
                    return [...current, { ...activeStudent, ...updates }];
                }
                return current.map((student) => (
                    student.id === activeStudent.id
                        || normalizePrn(student.prn) === normalizePrn(activeStudent.prn)
                        ? { ...student, ...updates }
                        : student
                ));
            });
        }
    };

    useEffect(() => {
        const prnToLoad = String(initialProfile.prn || '').trim();
        if (!prnToLoad) {
            setStudentLoadState('missing-prn');
            return undefined;
        }

        let isCancelled = false;
        setStudentLoadState('loading');
        setStudentLoadError('');

        const loadStudent = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/students/${encodeURIComponent(prnToLoad)}`);
                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(response.status === 404
                        ? `No student record was found for PRN ${prnToLoad}.`
                        : error.error || `Student records could not be loaded (HTTP ${response.status}).`);
                }
                const saved = await response.json();
                if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
                    throw new Error('The student record returned by the server is invalid.');
                }
                if (saved.prn && normalizePrn(saved.prn) !== normalizePrn(prnToLoad)) {
                    throw new Error('The server returned a record for a different PRN.');
                }
                if (isCancelled) return;

                const savedStudent = {
                    ...saved,
                    id: saved.id || saved._id || `PRN-${normalizePrn(prnToLoad)}`,
                    prn: saved.prn || prnToLoad,
                };
                setIsIdentityLocked(hasCompleteIdentity(savedStudent));
                setProfileForm((current) => ({
                    ...current,
                    fullName: savedStudent.fullName ?? current.fullName,
                    email: savedStudent.email ?? current.email,
                    prn: savedStudent.prn,
                    phone: savedStudent.phone ?? current.phone,
                    faculty: savedStudent.faculty ?? current.faculty,
                    department: savedStudent.department ?? current.department,
                    course: savedStudent.course ?? current.course,
                    academicYear: savedStudent.academicYear ?? current.academicYear,
                    cgpa: savedStudent.cgpa !== undefined ? formatCgpaNumber(savedStudent.cgpa) : current.cgpa,
                    skills: savedStudent.skills ?? current.skills,
                }));
                setShowUploadDropzone(!savedStudent.resume);
                setLocalStudents((current) => {
                    const hasStudent = current.some((student) => (
                        student.id === savedStudent.id
                        || normalizePrn(student.prn) === normalizePrn(prnToLoad)
                    ));
                    return hasStudent
                        ? current.map((student) => (
                            student.id === savedStudent.id
                                || normalizePrn(student.prn) === normalizePrn(prnToLoad)
                                ? { ...student, ...savedStudent }
                                : student
                        ))
                        : [...current, savedStudent];
                });
                setStudentLoadState('ready');
            } catch (error) {
                if (isCancelled) return;
                setStudentLoadError(error.message);
                setStudentLoadState('error');
            }
        };
        loadStudent();

        return () => {
            isCancelled = true;
        };
    }, [initialProfile.prn]);

    // Fetch live admin-approved opportunities & student applications from MongoDB
    useEffect(() => {
        let isCancelled = false;
        let isLoading = false;

        const loadOpportunitiesAndApplications = async () => {
            if (isLoading) return;
            isLoading = true;
            try {
                const requests = [fetch(`${API_BASE_URL}/api/opportunities`)];
                if (requestedPrn) {
                    requests.push(
                        fetch(`${API_BASE_URL}/api/applications/student/${encodeURIComponent(requestedPrn)}`)
                    );
                }

                const [oppRes, appRes] = await Promise.all(requests);

                if (!oppRes.ok) {
                    throw new Error(`Opportunities API failed with HTTP ${oppRes.status}`);
                }

                const dbOpps = await oppRes.json();
                if (!isCancelled && Array.isArray(dbOpps)) {
                    const normalizedOpps = dbOpps.map((item) => ({
                        ...item,
                        id: item.id || String(item._id),
                        type: String(item.type || 'internship').trim().toLowerCase(),
                        approvalStatus: item.approvalStatus || 'Approved',
                        status: item.status || 'Open',
                        department: item.department || 'All departments',
                        skills: Array.isArray(item.skills) ? item.skills : [],
                    }));
                    setLocalOpportunities(normalizedOpps);
                    setOppsLoaded(true);
                }

                if (appRes && appRes.ok && !isCancelled) {
                    const dbApps = await appRes.json();
                    if (Array.isArray(dbApps)) {
                        const normalizedApps = dbApps.map((item) => ({
                            ...item,
                            id: item.id || String(item._id),
                        }));
                        setLocalApplications(normalizedApps);
                        setAppsLoaded(true);
                    }
                }
                if (!isCancelled) {
                    setNotice('');
                }
            } catch (error) {
                if (!isCancelled) {
                    console.error('Failed to load opportunities from database:', error);
                    setNotice(`Could not load live jobs/internships from server: ${error.message}`);
                }
            } finally {
                isLoading = false;
            }
        };

        loadOpportunitiesAndApplications();
        window.addEventListener('focus', loadOpportunitiesAndApplications);
        return () => {
            isCancelled = true;
            window.removeEventListener('focus', loadOpportunitiesAndApplications);
        };
    }, [requestedPrn]);

    const firstName = profileForm.fullName.trim().split(/\s+/)[0]
        || profileForm.prn
        || profileForm.email.split('@')[0]
        || 'Student';

    const studentDepartment = profileForm.department || activeStudent.department;
    const selectedStream = ACADEMIC_STREAMS.find((stream) => stream.id === FACULTY_IDS[profileForm.faculty]);
    const departments = selectedStream?.departments || [];
    const courseOptions = [...new Set(departments.flatMap((department) => (
        department.courses.split(',').map((course) => course.trim()).filter(Boolean)
    )))];

    const resumeName = activeStudent.resume || '';
    const profileFields = [
        profileForm.fullName,
        profileForm.email,
        profileForm.prn,
        profileForm.phone,
        profileForm.faculty,
        profileForm.department,
        profileForm.course,
        profileForm.academicYear,
        profileForm.cgpa,
        profileForm.skills,
        resumeName,
    ];
    const profileCompletion = Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100);
    const isProfileReady = profileCompletion === 100;

    const studentApplications = useMemo(() => (
        applications
            .filter((application) => normalizePrn(application.studentPrn) === normalizePrn(requestedPrn))
            .map((application) => ({
                ...application,
                opportunityObj: opportunities.find((item) => item.id === application.opportunityId),
            }))
    ), [applications, opportunities, requestedPrn]);

    // Case-insensitive filtering for admin-approved, open roles in the student's department or "All departments"
    const eligibleOpenOpportunities = useMemo(() => {
        const normalizedStudentDept = String(studentDepartment || '').trim().toLowerCase();

        return opportunities.filter((item) => {
            const approval = String(item.approvalStatus || '').trim().toLowerCase();
            const status = String(item.status || '').trim().toLowerCase();
            const itemDept = String(item.department || '').trim().toLowerCase();

            const isApproved = approval === 'approved';
            const isOpen = status === 'open';
            const isDeptMatch = !normalizedStudentDept
                || !itemDept
                || itemDept === normalizedStudentDept
                || itemDept === 'all departments';

            return isApproved && isOpen && isDeptMatch;
        });
    }, [opportunities, studentDepartment]);

    const visibleOpportunities = useMemo(() => {
        const query = searchText.trim().toLowerCase();
        return eligibleOpenOpportunities.filter((opportunity) => {
            const normalizedType = String(opportunity.type || '').trim().toLowerCase();
            const matchesSection = activeSection === 'internships'
                ? normalizedType === 'internship'
                : activeSection === 'jobs'
                    ? normalizedType === 'job'
                    : true;
            const searchableDetails = [
                opportunity.title,
                opportunity.company,
                opportunity.department,
                opportunity.qualification,
                opportunity.location,
                (opportunity.skills || []).join(' '),
            ].join(' ').toLowerCase();
            return matchesSection && (!query || searchableDetails.includes(query));
        });
    }, [activeSection, eligibleOpenOpportunities, searchText]);

    const scheduledInterviews = studentApplications.filter((app) => app.status === 'Interview scheduled');
    const selectedOffers = studentApplications.filter((app) => app.status === 'Selected');
    const completedInternships = studentApplications.filter((app) => (
        app.status === 'Completed' || (app.opportunityObj?.type === 'internship' && app.status === 'Selected' && app.ojtStartDate)
    ));
    const visibleAnnouncements = announcements.filter((item) => (
        item.audience === 'All users' || item.audience === 'Students'
    ));

    const setSection = (sectionId) => {
        setActiveSection(sectionId);
        setIsMobileMenuOpen(false);
        setApplyingOpportunity(null);
        setDocumentPreview(null);
        if (sectionId !== 'certificates') {
            setFocusedCertificateId(null);
        }
        setNotice('');
    };

    const updateProfileField = (event) => {
        const { name, value } = event.target;
        if (isIdentityLocked && LOCKED_PROFILE_FIELDS.includes(name)) {
            return;
        }
        if (name === 'faculty') {
            setProfileForm((current) => ({ ...current, faculty: value, department: '', course: '' }));
        } else if (name === 'department') {
            setProfileForm((current) => ({ ...current, department: value, course: '' }));
        } else if (name === 'cgpa') {
            if (value === '') {
                setProfileForm((current) => ({ ...current, cgpa: '' }));
                return;
            }
            const parsed = Number(value);
            if (!Number.isNaN(parsed)) {
                const clamped = Math.min(Math.max(parsed, 0), 10);
                setProfileForm((current) => ({
                    ...current,
                    cgpa: value.includes('.') && parsed <= 10 && parsed >= 0 ? value : String(clamped),
                }));
            }
        } else {
            setProfileForm((current) => ({ ...current, [name]: value }));
        }
    };

    const saveProfile = async (event) => {
        event.preventDefault();
        const numericCgpa = Math.min(Math.max(Number(profileForm.cgpa || 0), 0), 10);
        const normalized = { ...profileForm, cgpa: String(numericCgpa) };
        setProfileForm(normalized);
        persistStudentUpdate(normalized);
        setNotice('');
        setIsSaving(true);

        try {
            await syncStudentToMongo({
                ...normalized,
                resume: activeStudent.resume || '',
                resumeUpdatedAt: activeStudent.resumeUpdatedAt || '',
                verified: Boolean(activeStudent.verified),
                verificationNote: activeStudent.verificationNote || 'Pending faculty review',
            });
            setIsIdentityLocked(true);
            window.alert('Profile saved successfully!');
        } catch (error) {
            setNotice(`Error saving profile: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const startResumeUpload = (file) => {
        if (!allowResumeUpdates) {
            setNotice('Resume updates are currently disabled by portal administration.');
            return;
        }
        if (!file) return;
        if (uploadTimerRef.current) {
            clearInterval(uploadTimerRef.current);
        }
        setUploadingFile({ name: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)) });
        setUploadProgress(8);
        setNotice('');

        let progress = 8;
        uploadTimerRef.current = setInterval(() => {
            progress += Math.floor(Math.random() * 18) + 14;
            if (progress >= 100) {
                clearInterval(uploadTimerRef.current);
                uploadTimerRef.current = null;
                setUploadProgress(100);
                const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                setTimeout(async () => {
                    persistStudentUpdate({
                        resume: file.name,
                        resumeUpdatedAt: today,
                    });
                    setUploadingFile(null);
                    setUploadProgress(0);
                    setShowUploadDropzone(false);

                    try {
                        if (profileForm.prn?.trim()) {
                            await syncStudentToMongo({
                                ...profileForm,
                                resume: file.name,
                                resumeUpdatedAt: today,
                                verified: Boolean(activeStudent.verified),
                                verificationNote: activeStudent.verificationNote || 'Pending faculty review',
                            });
                        }
                        setNotice(`Resume "${file.name}" uploaded and saved to MongoDB.`);
                    } catch (error) {
                        setNotice(`Resume "${file.name}" attached locally, but MongoDB sync failed: ${error.message}`);
                    }
                }, 260);
            } else {
                setUploadProgress(progress);
            }
        }, 160);
    };

    const handleRemoveResume = async () => {
        if (!allowResumeUpdates) {
            setNotice('Resume updates are currently disabled by portal administration.');
            return;
        }
        persistStudentUpdate({ resume: '', resumeUpdatedAt: '' });
        setShowUploadDropzone(true);

        try {
            if (profileForm.prn?.trim()) {
                await syncStudentToMongo({
                    ...profileForm,
                    resume: '',
                    resumeUpdatedAt: '',
                    verified: Boolean(activeStudent.verified),
                    verificationNote: activeStudent.verificationNote || 'Pending faculty review',
                });
            }
            setNotice('Resume removed from profile and MongoDB. Please upload a new resume file.');
        } catch (error) {
            setNotice(`Resume removed locally, but MongoDB sync failed: ${error.message}`);
        }
    };

    const openApplyForm = (opportunity) => {
        if (!isProfileReady) {
            setNotice('Please complete your personal/academic profile and upload your resume before applying.');
            setActiveSection('profile');
            return;
        }
        if (studentApplications.some((app) => app.opportunityId === opportunity.id)) {
            setNotice('You have already submitted an application for this opportunity.');
            return;
        }
        setApplyingOpportunity(opportunity);
        setApplicationDraft({
            marks: profileForm.cgpa || '',
            availability: 'Immediate',
            coverNote: '',
        });
        setNotice('');
    };

    const submitApplication = async (event) => {
        event.preventDefault();
        if (!applyingOpportunity) return;

        const appliedOnFormatted = new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
        const coverNoteText = `${applicationDraft.coverNote.trim()} (Score: ${applicationDraft.marks} CGPA, Availability: ${applicationDraft.availability})`;

        const newApp = {
            id: `APP-${Date.now().toString().slice(-4)}`,
            opportunityId: applyingOpportunity.id,
            studentId: activeStudent.id,
            studentPrn: profileForm.prn,
            studentName: profileForm.fullName,
            studentEmail: profileForm.email,
            title: applyingOpportunity.title,
            organization: applyingOpportunity.company,
            type: applyingOpportunity.type,
            appliedOn: appliedOnFormatted,
            coverNote: coverNoteText,
            status: 'Applied',
            interviewAt: '',
            interviewMode: '',
            interviewDetails: '',
            interviewNotes: '',
            offerDetails: '',
            offerFile: '',
            joiningDate: '',
            offerAccepted: false,
            ojtStartDate: '',
            ojtEndDate: '',
            ojtTargetHours: applyingOpportunity.type === 'internship' ? 240 : 0,
            ojtCompletedHours: 0,
            attendancePercent: 0,
            attendanceFile: '',
            certificateFile: '',
            evaluationRemark: '',
            facultyVerifiedCompletion: false,
        };

        try {
            const response = await fetch(`${API_BASE_URL}/api/applications`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newApp),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Failed to save application');
            }

            setLocalApplications((current) => [newApp, ...current]);
            if (onApplyOpportunity) {
                onApplyOpportunity(newApp);
            }
            setNotice(`Application submitted and saved to MongoDB for ${applyingOpportunity.title} at ${applyingOpportunity.company}.`);
            setApplyingOpportunity(null);
        } catch (error) {
            setNotice(`Could not submit application: ${error.message}`);
        }
    };

    const handleAcceptOffer = (applicationId) => {
        setLocalApplications((current) => current.map((app) => (
            app.id === applicationId ? { ...app, offerAccepted: true } : app
        )));
        if (onAcceptOffer) {
            onAcceptOffer(applicationId);
        }
        setNotice('Offer acceptance confirmed and recorded.');
    };

    const statusPillClass = (status) => {
        if (status === 'Selected' || status === 'Completed') return 'success';
        if (status === 'Rejected') return 'danger';
        if (status === 'Shortlisted') return 'warning';
        return '';
    };

    const renderPipeline = (app) => {
        if (app.status === 'Rejected') {
            return <div className="student-pipeline-rejected">Application status: Not selected for this position.</div>;
        }
        const activeIndex = PORTAL_STAGES.indexOf(app.status);
        return (
            <div className="student-pipeline" aria-label="Application progress stages">
                {PORTAL_STAGES.map((stage, index) => {
                    const isCompleted = index < activeIndex
                        || (index === activeIndex && (app.status === 'Completed' || (app.status === 'Selected' && app.offerAccepted)));
                    const isCurrent = !isCompleted && index === activeIndex;
                    const stateClass = isCompleted ? 'done' : isCurrent ? 'current' : '';
                    const symbol = isCompleted ? '✓' : isCurrent ? '●' : '○';

                    return (
                        <div key={stage} className={`student-pipeline-step ${stateClass}`}>
                            <div className="student-pipeline-head">
                                <span>Stage 0{index + 1}</span>
                                <span className="student-stage-icon" aria-hidden="true">{symbol}</span>
                            </div>
                            <strong>{stage}</strong>
                        </div>
                    );
                })}
            </div>
        );
    };

    const renderOpportunityCards = (list) => (
        <div className="student-opportunity-grid">
            {list.length ? list.map((opportunity) => {
                const existingApp = studentApplications.find((app) => app.opportunityId === opportunity.id);
                const isShared = (opportunity.sharedByDepartments || []).includes(studentDepartment);
                return (
                    <article className="student-opportunity-card" key={opportunity.id}>
                        <div className="student-opportunity-card-top">
                            <span className={`student-opportunity-type ${opportunity.type}`}>
                                {opportunity.type}
                            </span>
                            {isShared && <span className="student-recommended-tag">Shared by faculty</span>}
                        </div>
                        <h3>{opportunity.title}</h3>
                        <p className="student-opportunity-org">{opportunity.company}</p>
                        <div className="student-opportunity-facts">
                            <span>{opportunity.location}</span>
                            <span>{opportunity.duration}</span>
                            <span>{opportunity.compensation}</span>
                        </div>
                        <p className="student-opportunity-qualification">{opportunity.qualification} · Min {opportunity.minimumMarks || 'N/A'}</p>
                        <p className="student-opportunity-department">
                            {opportunity.department === 'All departments' ? 'Open to all departments' : opportunity.department}
                        </p>
                        <div className="student-skill-list">
                            {(opportunity.skills || []).map((skill) => <span key={skill}>{skill}</span>)}
                        </div>
                        <div className="student-card-footer">
                            <span className="student-card-deadline">Apply by {opportunity.deadline}</span>
                            <button
                                type="button"
                                className="student-primary-button"
                                disabled={Boolean(existingApp)}
                                onClick={() => openApplyForm(opportunity)}
                            >
                                {existingApp ? existingApp.status : 'Apply now'}
                            </button>
                        </div>
                    </article>
                );
            }) : (
                <div className="student-empty-state">
                    <span className="student-empty-icon" aria-hidden="true">⌕</span>
                    <h3>No matching opportunities</h3>
                    <p>No active postings match your search in {studentDepartment || 'your department'} or open-to-all listings.</p>
                </div>
            )}
        </div>
    );

    const renderProfileForm = () => (
        <form className="student-panel student-profile-form" onSubmit={saveProfile}>
            <div className="student-panel-heading">
                <div>
                    <span className="student-eyebrow">STUDENT INFORMATION</span>
                    <h3>My personal &amp; academic profile</h3>
                    <p>Maintain accurate faculty, department, course, and skill details for campus OJT and placement drives.</p>
                </div>
                <div className="student-badge-group">
                    <span className={`student-verify-badge ${activeStudent.verified ? 'verified' : 'pending'}`}>
                        {activeStudent.verified ? 'Faculty verified' : 'Pending verification'}
                    </span>
                    <span className="student-completion-badge">{profileCompletion}% complete</span>
                </div>
            </div>
            <div className="student-profile-fields">
                <label className="student-field">
                    <span>Full name</span>
                    <input name="fullName" value={profileForm.fullName} onChange={updateProfileField} autoComplete="name" readOnly={isIdentityLocked} required />
                </label>
                <label className="student-field">
                    <span>PRN / Roll number</span>
                    <input name="prn" value={profileForm.prn} readOnly required />
                </label>
                <label className="student-field">
                    <span>College email</span>
                    <input name="email" type="email" value={profileForm.email} onChange={updateProfileField} autoComplete="email" required />
                </label>
                <label className="student-field">
                    <span>Mobile number</span>
                    <input name="phone" type="tel" value={profileForm.phone} onChange={updateProfileField} autoComplete="tel" required />
                </label>
                <label className="student-field">
                    <span>Faculty</span>
                    <select name="faculty" value={profileForm.faculty} onChange={updateProfileField} required disabled={isIdentityLocked}>
                        <option value="">Select faculty</option>
                        <option value="Arts">Arts</option>
                        <option value="Commerce">Commerce</option>
                        <option value="Science">Science</option>
                    </select>
                </label>
                <label className="student-field">
                    <span>Department</span>
                    <select name="department" value={profileForm.department} onChange={updateProfileField} required disabled={isIdentityLocked || !departments.length}>
                        <option value="">Select department</option>
                        {departments.map((department) => (
                            <option key={department.name} value={department.name}>{department.name}</option>
                        ))}
                    </select>
                </label>
                <label className="student-field">
                    <span>Course / programme</span>
                    <select name="course" value={profileForm.course} onChange={updateProfileField} required disabled={isIdentityLocked || !courseOptions.length}>
                        <option value="">Select course</option>
                        {courseOptions.map((course) => <option key={course} value={course}>{course}</option>)}
                    </select>
                </label>
                <label className="student-field">
                    <span>Academic year</span>
                    <select name="academicYear" value={profileForm.academicYear} onChange={updateProfileField} required>
                        <option value="">Select academic year</option>
                        {ACADEMIC_YEARS.map((year) => <option key={year} value={year}>{year}</option>)}
                    </select>
                </label>
                <label className="student-field">
                    <span>Current aggregate (0 – 10 scale)</span>
                    <div className="student-input-suffix">
                        <input
                            name="cgpa"
                            type="number"
                            min="0"
                            max="10"
                            step="0.01"
                            value={profileForm.cgpa}
                            onChange={updateProfileField}
                            placeholder="e.g. 8.7"
                            required
                        />
                        <span>CGPA</span>
                    </div>
                </label>
                <label className="student-field">
                    <span>Faculty verification remarks</span>
                    <input value={activeStudent.verificationNote || 'Pending faculty review'} readOnly />
                </label>
                <label className="student-field student-field-wide">
                    <span>Technical &amp; soft skills</span>
                    <textarea
                        name="skills"
                        value={profileForm.skills}
                        onChange={updateProfileField}
                        placeholder="List skills separated by commas (e.g. JavaScript, React, Python)"
                        rows="3"
                        required
                    />
                </label>
                <div className="student-field student-field-wide">
                    <span>Attached resume / CV</span>
                    <div className="student-profile-resume-box">
                        {resumeName ? (
                            <div className="student-resume-file-info">
                                <span className="student-pdf-badge">{getFileBadge(resumeName)}</span>
                                <div className="student-resume-meta">
                                    <strong>{resumeName}</strong>
                                    <span className="student-upload-success">✓ Successfully uploaded · Updated {activeStudent.resumeUpdatedAt || 'Recently'}</span>
                                </div>
                            </div>
                        ) : (
                            <div className="student-resume-meta">
                                <strong>No resume attached yet</strong>
                                <small>Upload a PDF, DOC, or DOCX resume to apply for opportunities.</small>
                            </div>
                        )}
                        <button
                            type="button"
                            className="student-secondary-button"
                            onClick={() => {
                                setShowUploadDropzone(!resumeName);
                                setSection('resume');
                            }}
                        >
                            {resumeName ? 'Manage resume' : 'Upload resume'}
                        </button>
                    </div>
                </div>
            </div>
            <div className="student-form-footer">
                <p>Profile completion: {profileCompletion}%</p>
                <button className="student-primary-button" type="submit" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save profile'}
                </button>
            </div>
        </form>
    );

    const renderResumePanel = () => {
        const shouldShowUploader = !resumeName || showUploadDropzone;

        return (
            <section className="student-panel">
                <div className="student-panel-heading">
                    <div>
                        <span className="student-eyebrow">CAREER DOCUMENTS</span>
                        <h3>Resume / CV</h3>
                        <p>Upload your latest CV for faculty verification and recruiter applications.</p>
                    </div>
                    <span className="student-count-badge">{resumeName ? 'Uploaded' : 'Not uploaded'}</span>
                </div>

                {uploadingFile ? (
                    <div className="student-upload-progress-card" role="status" aria-live="polite">
                        <div className="student-upload-progress-top">
                            <strong>Uploading {uploadingFile.name} ({uploadingFile.sizeKb} KB)</strong>
                            <span>{uploadProgress}%</span>
                        </div>
                        <div className="student-progress-track">
                            <div className="student-progress-fill" style={{ width: `${uploadProgress}%` }} />
                        </div>
                        <small>Please wait while your resume is being processed and attached to your profile...</small>
                    </div>
                ) : (
                    <>
                        {resumeName && !showUploadDropzone && (
                            <div className="student-resume-card">
                                <div className="student-resume-file-info">
                                    <span className="student-pdf-badge">{getFileBadge(resumeName)}</span>
                                    <div className="student-resume-meta">
                                        <strong>{resumeName}</strong>
                                        <span className="student-upload-success">✓ Successfully uploaded</span>
                                        <small>Last updated: {activeStudent.resumeUpdatedAt || 'Today'}</small>
                                    </div>
                                </div>
                                {allowResumeUpdates && (
                                    <div className="student-resume-actions">
                                        <button
                                            type="button"
                                            className="student-secondary-button"
                                            onClick={() => setShowUploadDropzone(true)}
                                        >
                                            Replace
                                        </button>
                                        <button
                                            type="button"
                                            className="student-danger-button"
                                            onClick={handleRemoveResume}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {shouldShowUploader && (
                            <>
                                <label
                                    className="student-resume-dropzone"
                                    onDragOver={(event) => event.preventDefault()}
                                    onDrop={(event) => {
                                        event.preventDefault();
                                        const file = event.dataTransfer?.files?.[0];
                                        if (file) {
                                            startResumeUpload(file);
                                        }
                                    }}
                                >
                                    <input
                                        type="file"
                                        accept=".pdf,.doc,.docx"
                                        disabled={!allowResumeUpdates}
                                        onChange={(event) => {
                                            const file = event.currentTarget.files?.[0];
                                            if (file) {
                                                startResumeUpload(file);
                                            }
                                            event.currentTarget.value = '';
                                        }}
                                    />
                                    <span className="student-resume-icon" aria-hidden="true">↑</span>
                                    <strong>Drag and drop your resume here, or click to browse</strong>
                                    <span>Accepted formats: PDF, DOC, DOCX</span>
                                </label>
                                {resumeName && showUploadDropzone && (
                                    <div className="student-form-footer">
                                        <p>Current file: {resumeName}</p>
                                        <button
                                            type="button"
                                            className="student-secondary-button"
                                            onClick={() => setShowUploadDropzone(false)}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )}
            </section>
        );
    };

    const renderApplications = () => {
        const stages = ['All', ...PORTAL_STAGES, 'Rejected'];
        const filtered = studentApplications.filter((app) => stageFilter === 'All' || app.status === stageFilter);
        return (
            <section className="student-panel">
                <div className="student-panel-heading">
                    <div>
                        <span className="student-eyebrow">APPLICATION PIPELINE</span>
                        <h3>My applications</h3>
                        <p>Track each stage sequentially with completed steps marked by a check mark.</p>
                    </div>
                    <span className="student-count-badge">{filtered.length} records</span>
                </div>
                <div className="student-stage-tabs" role="group" aria-label="Filter by stage">
                    {stages.map((stage) => (
                        <button
                            key={stage}
                            type="button"
                            className={`student-stage-tab${stageFilter === stage ? ' active' : ''}`}
                            onClick={() => setStageFilter(stage)}
                        >
                            {stage}
                        </button>
                    ))}
                </div>
                {filtered.length ? (
                    <div className="student-application-list">
                        {filtered.map((app) => (
                            <article className="student-application-card" key={app.id}>
                                <div className="student-application-header">
                                    <div>
                                        <span className={`student-opportunity-type ${app.opportunityObj?.type || 'internship'}`}>
                                            {app.opportunityObj?.type || 'Opportunity'}
                                        </span>
                                        <h4>{app.opportunityObj?.title || app.title || app.opportunityId}</h4>
                                        <p>{app.opportunityObj?.company || app.organization || 'Partner organization'} · Applied on {app.appliedOn} · Ref {app.id}</p>
                                    </div>
                                    <span className={`student-status-pill ${statusPillClass(app.status)}`}>{app.status}</span>
                                </div>
                                {renderPipeline(app)}
                                {app.status === 'Completed' && (
                                    <div className="student-app-completion-bar">
                                        <span>✓ OJT Completed · {app.ojtCompletedHours} hrs · {app.attendancePercent}% attendance</span>
                                        <button
                                            type="button"
                                            className="student-text-button"
                                            onClick={() => {
                                                setFocusedCertificateId(app.id);
                                                setActiveSection('certificates');
                                            }}
                                        >
                                            View certificate →
                                        </button>
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="student-empty-state">
                        <span className="student-empty-icon" aria-hidden="true">↗</span>
                        <h3>No applications in this stage</h3>
                        <p>Explore available internships and jobs for your department to submit a new application.</p>
                        <button type="button" className="student-secondary-button" onClick={() => setSection('internships')}>
                            Explore opportunities
                        </button>
                    </div>
                )}
            </section>
        );
    };

    const renderInterviews = () => (
        <section className="student-panel">
            <div className="student-panel-heading">
                <div>
                    <span className="student-eyebrow">INTERVIEW NOTIFICATIONS</span>
                    <h3>Interview schedule</h3>
                    <p>View scheduled interview dates, venues, online meeting links, and recruiter instructions.</p>
                </div>
                <span className="student-count-badge">{scheduledInterviews.length} scheduled</span>
            </div>
            {scheduledInterviews.length ? (
                <div className="student-card-stack">
                    {scheduledInterviews.map((app) => (
                        <article className="student-detail-card" key={app.id}>
                            <div className="student-application-header">
                                <div>
                                    <span className="student-status-pill">Interview scheduled</span>
                                    <h4>{app.opportunityObj?.title || app.title || app.opportunityId}</h4>
                                    <p>{app.opportunityObj?.company || app.organization}</p>
                                </div>
                                <span className="student-count-badge">{app.interviewMode || 'Scheduled'}</span>
                            </div>
                            <div className="student-facts-grid">
                                <span><strong>Date &amp; time</strong>{app.interviewAt ? new Date(app.interviewAt).toLocaleString() : 'To be confirmed'}</span>
                                <span><strong>Venue / meeting link</strong>{app.interviewDetails || 'Details shared by recruiter'}</span>
                                <span><strong>Role type</strong>{app.opportunityObj?.type || app.type || 'OJT'} · {app.opportunityObj?.location || 'On-site / Online'}</span>
                                <span><strong>Instructions</strong>{app.interviewNotes || 'Keep your resume and college ID card ready.'}</span>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="student-empty-state">
                    <span className="student-empty-icon" aria-hidden="true">◎</span>
                    <h3>No upcoming interviews</h3>
                    <p>When a recruiter schedules your interview, date and meeting details will appear here.</p>
                </div>
            )}
        </section>
    );

    const renderSelected = () => (
        <section className="student-panel">
            <div className="student-panel-heading">
                <div>
                    <span className="student-eyebrow">SELECTION RESULTS &amp; OFFERS</span>
                    <h3>Selected opportunities</h3>
                    <p>Review offer letters, compensation, joining instructions, and confirm offer acceptance.</p>
                </div>
                <span className="student-count-badge">{selectedOffers.length} offer(s)</span>
            </div>
            {selectedOffers.length ? (
                <div className="student-card-stack">
                    {selectedOffers.map((app) => (
                        <article className="student-detail-card" key={app.id}>
                            <div className="student-application-header">
                                <div>
                                    <span className="student-status-pill success">
                                        {app.offerAccepted ? 'Offer accepted' : 'Selected · Action required'}
                                    </span>
                                    <h4>{app.opportunityObj?.title || app.title || app.opportunityId}</h4>
                                    <p>{app.opportunityObj?.company || app.organization} · {app.opportunityObj?.location || ''}</p>
                                </div>
                                <span className="student-count-badge">{app.opportunityObj?.compensation}</span>
                            </div>
                            <div className="student-facts-grid">
                                <span><strong>Joining date</strong>{app.joiningDate || 'To be confirmed'}</span>
                                <span><strong>Offer document</strong>{app.offerFile || 'Offer summary issued'}</span>
                                <span><strong>Offer &amp; joining details</strong>{app.offerDetails || 'Refer to recruiter communication.'}</span>
                                <span><strong>Duration</strong>{app.opportunityObj?.duration}</span>
                            </div>
                            <div className="student-doc-actions">
                                {app.offerFile && (
                                    <button
                                        type="button"
                                        className="student-secondary-button"
                                        onClick={() => setDocumentPreview({
                                            title: 'Offer Letter Summary',
                                            file: app.offerFile,
                                            role: app.opportunityObj?.title || app.title,
                                            company: app.opportunityObj?.company || app.organization,
                                            details: app.offerDetails,
                                            date: app.joiningDate,
                                        })}
                                    >
                                        View offer letter
                                    </button>
                                )}
                                {!app.offerAccepted && (
                                    <button
                                        type="button"
                                        className="student-primary-button"
                                        onClick={() => handleAcceptOffer(app.id)}
                                    >
                                        Accept offer
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="student-empty-state">
                    <span className="student-empty-icon" aria-hidden="true">◎</span>
                    <h3>No selected offers yet</h3>
                    <p>Selection updates and offer letters from recruiters will appear here once issued.</p>
                </div>
            )}
        </section>
    );

    const renderCertificates = () => {
        const visibleCerts = focusedCertificateId
            ? completedInternships.filter((app) => app.id === focusedCertificateId)
            : completedInternships;

        return (
            <section className="student-panel">
                <div className="student-panel-heading">
                    <div>
                        <span className="student-eyebrow">OJT COMPLETION &amp; DOCUMENTS</span>
                        <h3>Internship certificates &amp; attendance</h3>
                        <p>Access company-issued completion certificates, OJT hour logs, attendance sheets, and faculty verification status.</p>
                    </div>
                    <div className="student-badge-group">
                        {focusedCertificateId && (
                            <button
                                type="button"
                                className="student-text-button"
                                onClick={() => setFocusedCertificateId(null)}
                            >
                                Show all ({completedInternships.length})
                            </button>
                        )}
                        <span className="student-count-badge">{visibleCerts.length} record(s)</span>
                    </div>
                </div>
                {documentPreview && (
                    <div className="student-apply-drawer" role="region" aria-label="Document preview">
                        <div className="student-apply-drawer-header">
                            <div>
                                <span className="student-eyebrow">DOCUMENT RECORD</span>
                                <h4>{documentPreview.title} — {documentPreview.file}</h4>
                                <p>{documentPreview.role} at {documentPreview.company}</p>
                            </div>
                            <button type="button" className="student-text-button" onClick={() => setDocumentPreview(null)}>Close</button>
                        </div>
                        <div className="student-facts-grid">
                            <span><strong>Student</strong>{profileForm.fullName} ({profileForm.prn})</span>
                            <span><strong>Department</strong>{profileForm.department}</span>
                            <span><strong>Details</strong>{documentPreview.details || 'Verified OJT record'}</span>
                            <span><strong>Record date</strong>{documentPreview.date || 'Issued'}</span>
                        </div>
                    </div>
                )}
                {visibleCerts.length ? (
                    <div className="student-card-stack">
                        {visibleCerts.map((app) => (
                            <article className="student-detail-card" key={app.id}>
                                <div className="student-application-header">
                                    <div>
                                        <span className={`student-status-pill ${app.status === 'Completed' ? 'success' : 'warning'}`}>
                                            {app.status === 'Completed' ? 'OJT Completed' : 'OJT In Progress'}
                                        </span>
                                        <h4>{app.opportunityObj?.title || app.title || app.opportunityId}</h4>
                                        <p>{app.opportunityObj?.company || app.organization} · {app.ojtStartDate || 'Start'} to {app.ojtEndDate || 'Ongoing'}</p>
                                    </div>
                                    <span className={`student-verify-badge ${app.facultyVerifiedCompletion ? 'verified' : 'pending'}`}>
                                        {app.facultyVerifiedCompletion ? 'Faculty verified' : 'Pending faculty check'}
                                    </span>
                                </div>
                                <div className="student-facts-grid">
                                    <span><strong>OJT hours completed</strong>{app.ojtCompletedHours} / {app.ojtTargetHours || 240} hours</span>
                                    <span><strong>Attendance</strong>{app.attendancePercent}%</span>
                                    <span><strong>Supervisor evaluation</strong>{app.evaluationRemark || 'Evaluation pending'}</span>
                                    <span><strong>Issued documents</strong>{app.certificateFile || 'Pending'} · {app.attendanceFile || 'Pending'}</span>
                                </div>
                                <div className="student-doc-actions">
                                    {app.certificateFile && (
                                        <button
                                            type="button"
                                            className="student-primary-button"
                                            onClick={() => setDocumentPreview({
                                                title: 'OJT Completion Certificate',
                                                file: app.certificateFile,
                                                role: app.opportunityObj?.title || app.title,
                                                company: app.opportunityObj?.company || app.organization,
                                                details: `${app.ojtCompletedHours} OJT hours completed (${app.attendancePercent}% attendance). ${app.evaluationRemark}`,
                                                date: app.ojtEndDate,
                                            })}
                                        >
                                            View completion certificate
                                        </button>
                                    )}
                                    {app.attendanceFile && (
                                        <button
                                            type="button"
                                            className="student-secondary-button"
                                            onClick={() => setDocumentPreview({
                                                title: 'OJT Attendance Sheet',
                                                file: app.attendanceFile,
                                                role: app.opportunityObj?.title || app.title,
                                                company: app.opportunityObj?.company || app.organization,
                                                details: `Recorded attendance: ${app.attendancePercent}% (${app.ojtCompletedHours} / ${app.ojtTargetHours} hrs)`,
                                                date: app.ojtEndDate,
                                            })}
                                        >
                                            View attendance sheet
                                        </button>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="student-empty-state">
                        <span className="student-empty-icon" aria-hidden="true">◎</span>
                        <h3>No OJT completion records yet</h3>
                        <p>Certificates and attendance records uploaded after your internship completion will appear here.</p>
                    </div>
                )}
            </section>
        );
    };

    const renderOverview = () => (
        <>
            <section className="student-welcome">
                <div>
                    <span className="student-eyebrow">STUDENT CAREER PORTAL</span>
                    <h2>Welcome back, {firstName}</h2>
                    <p>{profileForm.course} · {profileForm.department} · Academic Year {profileForm.academicYear}</p>
                </div>
                <div className="student-welcome-actions">
                    <button type="button" className="student-secondary-button" onClick={() => setSection('profile')}>
                        My profile
                    </button>
                    <button type="button" className="student-primary-button" onClick={() => setSection('internships')}>
                        Browse internships
                    </button>
                </div>
            </section>
            <section className="student-metrics" aria-label="Student activity summary">
                <article><span>Profile completion</span><strong>{profileCompletion}%</strong><small>{activeStudent.verified ? 'Verified by faculty' : 'Awaiting verification'}</small></article>
                <article><span>Open opportunities</span><strong>{eligibleOpenOpportunities.length}</strong><small>{studentDepartment || 'All'} &amp; All</small></article>
                <article><span>My applications</span><strong>{studentApplications.length}</strong><small>{scheduledInterviews.length} interview(s) scheduled</small></article>
                <article><span>Selected &amp; OJT</span><strong>{selectedOffers.length + completedInternships.length}</strong><small>{completedInternships.length} OJT record(s)</small></article>
            </section>
            {visibleAnnouncements.length > 0 && (
                <section className="student-panel">
                    <div className="student-panel-heading">
                        <div><span className="student-eyebrow">PLACEMENT CELL NOTICES</span><h3>Announcements</h3></div>
                        <span className="student-count-badge">{visibleAnnouncements.length} updates</span>
                    </div>
                    <div className="student-announcement-list">
                        {visibleAnnouncements.map((item) => (
                            <article className="student-announcement-item" key={item.id}>
                                <span>{item.priority || 'General'} · {item.date}</span>
                                <h4>{item.title}</h4>
                                <p>{item.message}</p>
                            </article>
                        ))}
                    </div>
                </section>
            )}
            <section className="student-panel">
                <div className="student-panel-heading">
                    <div><span className="student-eyebrow">RECOMMENDED OPPORTUNITIES</span><h3>Explore open roles</h3></div>
                    <button type="button" className="student-text-button" onClick={() => setSection('internships')}>View all</button>
                </div>
                {renderOpportunityCards(eligibleOpenOpportunities.slice(0, 2))}
            </section>
        </>
    );

    const activeTitle = DASHBOARD_SECTIONS.find((section) => section.id === activeSection)?.label || 'Dashboard';
    let content;
    if (activeSection === 'overview') {
        content = renderOverview();
    } else if (activeSection === 'profile') {
        content = renderProfileForm();
    } else if (activeSection === 'resume') {
        content = renderResumePanel();
    } else if (activeSection === 'internships' || activeSection === 'jobs') {
        content = (
            <section className="student-panel">
                <div className="student-panel-heading">
                    <div>
                        <span className="student-eyebrow">ELIGIBLE OPPORTUNITIES</span>
                        <h3>{activeTitle}</h3>
                        <p>Showing postings for {studentDepartment || 'your department'} and roles open to all departments.</p>
                    </div>
                    <span className="student-count-badge">{visibleOpportunities.length} open</span>
                </div>
                {applyingOpportunity && (
                    <form className="student-apply-drawer" onSubmit={submitApplication}>
                        <div className="student-apply-drawer-header">
                            <div>
                                <span className="student-eyebrow">APPLICATION SUBMISSION</span>
                                <h4>Apply for {applyingOpportunity.title}</h4>
                                <p>{applyingOpportunity.company} · {applyingOpportunity.duration} · {applyingOpportunity.compensation}</p>
                            </div>
                            <button type="button" className="student-text-button" onClick={() => setApplyingOpportunity(null)}>Cancel</button>
                        </div>
                        <div className="student-profile-fields">
                            <label className="student-field">
                                <span>Attached resume</span>
                                <input value={resumeName} readOnly />
                            </label>
                            <label className="student-field">
                                <span>Current aggregate (0 – 10)</span>
                                <div className="student-input-suffix">
                                    <input
                                        type="number"
                                        min="0"
                                        max="10"
                                        step="0.01"
                                        value={applicationDraft.marks}
                                        onChange={(event) => setApplicationDraft((prev) => ({ ...prev, marks: event.target.value }))}
                                        required
                                    />
                                    <span>CGPA</span>
                                </div>
                            </label>
                            <label className="student-field">
                                <span>Availability to join</span>
                                <select
                                    value={applicationDraft.availability}
                                    onChange={(event) => setApplicationDraft((prev) => ({ ...prev, availability: event.target.value }))}
                                >
                                    <option>Immediate</option>
                                    <option>Within 2 weeks</option>
                                    <option>After semester exams</option>
                                </select>
                            </label>
                            <label className="student-field">
                                <span>Contact phone</span>
                                <input value={profileForm.phone} readOnly />
                            </label>
                            <label className="student-field student-field-wide">
                                <span>Statement of interest / relevant coursework</span>
                                <textarea
                                    rows="3"
                                    value={applicationDraft.coverNote}
                                    onChange={(event) => setApplicationDraft((prev) => ({ ...prev, coverNote: event.target.value }))}
                                    placeholder="Briefly mention relevant skills, projects, or OJT readiness."
                                    required
                                />
                            </label>
                        </div>
                        <div className="student-form-footer">
                            <p>Your verified profile and resume will be shared with {applyingOpportunity.company}.</p>
                            <button type="submit" className="student-primary-button">Submit application</button>
                        </div>
                    </form>
                )}
                <div className="student-opportunity-filters">
                    <label className="student-search-field">
                        <span className="student-visually-hidden">Search opportunities</span>
                        <span aria-hidden="true">⌕</span>
                        <input
                            value={searchText}
                            onChange={(event) => setSearchText(event.target.value)}
                            placeholder="Search title, skills, qualification, location..."
                        />
                    </label>
                    <span className="student-scope-pill">{studentDepartment || 'All'} &amp; All departments</span>
                </div>
                {renderOpportunityCards(visibleOpportunities)}
            </section>
        );
    } else if (activeSection === 'applications') {
        content = renderApplications();
    } else if (activeSection === 'interviews') {
        content = renderInterviews();
    } else if (activeSection === 'selected') {
        content = renderSelected();
    } else {
        content = renderCertificates();
    }

    const navCounts = {
        applications: studentApplications.length,
        interviews: scheduledInterviews.length,
        selected: selectedOffers.length,
        certificates: completedInternships.length,
    };

    if (studentLoadState !== 'ready') {
        const loading = studentLoadState === 'loading';
        const missingPrn = studentLoadState === 'missing-prn';
        return (
            <div className="student-dashboard student-record-state">
                <section className="student-panel" role={loading ? 'status' : 'alert'}>
                    <h1>{loading ? 'Loading your student dashboard' : 'Student dashboard unavailable'}</h1>
                    <p>
                        {loading
                            ? `Loading the stored record for PRN ${requestedPrn}…`
                            : missingPrn
                                ? 'Sign in with your student PRN to open your dashboard.'
                                : studentLoadError}
                    </p>
                    {!loading && (
                        <button type="button" className="student-secondary-button" onClick={onLogout}>
                            Back to login
                        </button>
                    )}
                </section>
            </div>
        );
    }

    return (
        <div className="student-dashboard">
            <aside className="student-sidebar">
                <div className="student-sidebar-header">
                    <a className="student-brand" href="#student-dashboard" onClick={(event) => { event.preventDefault(); setSection('overview'); }}>
                        <span className="student-brand-mark">P</span>
                        <span><strong>OJR Portal</strong><small>Student workspace</small></span>
                    </a>
                    <button
                        type="button"
                        className="student-mobile-menu-toggle"
                        aria-label={isMobileMenuOpen ? 'Close student navigation' : 'Open student navigation'}
                        aria-controls="student-side-nav"
                        aria-expanded={isMobileMenuOpen}
                        onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
                    >
                        <span className="student-hamburger-line" />
                        <span className="student-hamburger-line" />
                        <span className="student-hamburger-line" />
                    </button>
                </div>
                <div className="student-sidebar-label">STUDENT MENU</div>
                <nav
                    className={`student-side-nav${isMobileMenuOpen ? ' is-open' : ''}`}
                    id="student-side-nav"
                    aria-label="Student dashboard"
                >
                    {DASHBOARD_SECTIONS.map((section) => (
                        <button
                            type="button"
                            key={section.id}
                            className={`student-nav-item${activeSection === section.id ? ' active' : ''}`}
                            aria-current={activeSection === section.id ? 'page' : undefined}
                            onClick={() => setSection(section.id)}
                        >
                            <span className="student-nav-number">{section.number}</span>
                            <span>{section.label}</span>
                            {navCounts[section.id] > 0 && (
                                <span className="student-nav-badge">{navCounts[section.id]}</span>
                            )}
                        </button>
                    ))}
                </nav>
                <div className="student-sidebar-footer">
                    <strong>Placement &amp; OJT Support</strong>
                    <span>Prof. Ramkrishna More College, Akurdi</span>
                </div>
            </aside>

            <div className="student-main">
                <header className="student-topbar">
                    <div><span>Prof. Ramkrishna More College, Akurdi</span><strong>{activeTitle}</strong></div>
                    <div className="student-account">
                        <span className="student-avatar" aria-hidden="true">{firstName.slice(0, 1).toUpperCase()}</span>
                        <span className="student-account-name">{profileForm.fullName || firstName}</span>
                        <button type="button" className="student-logout-button" onClick={onLogout}>Log out</button>
                    </div>
                </header>
                <main className="student-content">
                    {notice && <div className="student-notice" role="status">{notice}</div>}
                    {activeSection === 'selected' && documentPreview && (
                        <div className="student-apply-drawer" role="region" aria-label="Offer document preview">
                            <div className="student-apply-drawer-header">
                                <div>
                                    <span className="student-eyebrow">OFFER DOCUMENT</span>
                                    <h4>{documentPreview.title} — {documentPreview.file}</h4>
                                    <p>{documentPreview.role} at {documentPreview.company}</p>
                                </div>
                                <button type="button" className="student-text-button" onClick={() => setDocumentPreview(null)}>Close</button>
                            </div>
                            <div className="student-facts-grid">
                                <span><strong>Candidate</strong>{profileForm.fullName} ({profileForm.prn})</span>
                                <span><strong>Joining date</strong>{documentPreview.date || 'To be confirmed'}</span>
                                <span><strong>Offer terms</strong>{documentPreview.details}</span>
                            </div>
                        </div>
                    )}
                    {content}
                </main>
            </div>
        </div>
    );
}

export default StudentLogin;