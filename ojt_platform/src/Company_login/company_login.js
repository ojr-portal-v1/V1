import React, { useEffect, useRef, useState } from 'react';
import './company_login.css';
import { ACADEMIC_STREAMS } from '../Subject_data/Streamdata';
import API_BASE_URL from '../api';
import {
    INITIAL_ANNOUNCEMENTS,
    INITIAL_APPLICATIONS,
    INITIAL_COMPANIES,
    INITIAL_OPPORTUNITIES,
    INITIAL_STUDENTS,
} from '../portalData';

const DASHBOARD_SECTIONS = [
    { id: 'overview', label: 'Dashboard', number: '01' },
    { id: 'profile', label: 'Company Profile', number: '02' },
    { id: 'post-internship', label: 'Post Internship', number: '03' },
    { id: 'post-job', label: 'Post Job', number: '04' },
    { id: 'vacancies', label: 'Manage Vacancies', number: '05' },
    { id: 'applicants', label: 'View Applicants', number: '06' },
    { id: 'shortlisted', label: 'Shortlisted Students', number: '07' },
    { id: 'interviews', label: 'Interview Schedule', number: '08' },
    { id: 'selected', label: 'Selected Candidates', number: '09' },
    { id: 'completed', label: 'Completed & OJT Docs', number: '10' },
];

const VACANCY_STATUSES = ['Open', 'Paused', 'Closed'];
const ALL_DEPARTMENTS = ACADEMIC_STREAMS.flatMap((stream) => stream.departments.map((department) => department.name));

const formatScheduleDisplay = (raw) => {
    if (!raw) return 'Scheduled';
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime()) && raw.includes('T')) {
        return parsed.toLocaleString();
    }
    return raw;
};

function CompanyLogin({
    initialProfile = {},
    portal,
    onUpdateCompany,
    onCreateOpportunity,
    onUpdateOpportunity,
    onUpdateApplication,
    onLogout,
}) {
    const defaultCompany = INITIAL_COMPANIES[0];
    const [activeSection, setActiveSection] = useState('overview');
    const [returnSection, setReturnSection] = useState(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const [localCompanies, setLocalCompanies] = useState(INITIAL_COMPANIES);
    const [localOpportunities, setLocalOpportunities] = useState(INITIAL_OPPORTUNITIES);
    const [localApplications, setLocalApplications] = useState(INITIAL_APPLICATIONS);
    const [localStudents] = useState(INITIAL_STUDENTS);
    const [localAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
    const [dbLoaded, setDbLoaded] = useState(false);

    // Prefer fetched MongoDB records once loaded so stale portalData defaults do not hide saved status
    const companies = dbLoaded ? localCompanies : (portal?.companies || localCompanies);
    const opportunities = dbLoaded ? localOpportunities : (portal?.opportunities || localOpportunities);
    const applications = portal?.applications || localApplications;
    const students = portal?.students || localStudents;
    const announcements = portal?.announcements || localAnnouncements;
    const moderationRequired = portal?.settings ? portal.settings.vacancyModeration : true;

    const normalizedLoginEmail = String(initialProfile.email || '').toLowerCase().trim();
    const normalizedLoginName = String(initialProfile.companyName || '').toLowerCase().trim();
    const currentCompanyId = String(initialProfile.companyId || '').trim();
    const fallbackCompanyId = useRef(`CMP-${Date.now().toString().slice(-4)}`).current;

    const activeCompany = companies.find((item) => (
        (currentCompanyId && (String(item.id || '') === currentCompanyId || String(item._id || '') === currentCompanyId))
        || (normalizedLoginEmail && String(item.email || '').toLowerCase().trim() === normalizedLoginEmail)
        || (normalizedLoginName && String(item.name || '').toLowerCase().trim() === normalizedLoginName)
    )) || {
        ...defaultCompany,
        id: currentCompanyId || fallbackCompanyId,
        name: initialProfile.companyName || defaultCompany.name,
        email: initialProfile.email || defaultCompany.email,
        status: initialProfile.approvalStatus || 'Pending review',
    };

    const [companyForm, setCompanyForm] = useState({
        name: activeCompany.name || initialProfile.companyName || '',
        email: activeCompany.email || initialProfile.email || '',
        contactPerson: activeCompany.contactPerson || initialProfile.contactPerson || '',
        phone: activeCompany.phone || initialProfile.phone || '',
        website: activeCompany.website || initialProfile.website || '',
        industry: activeCompany.industry || initialProfile.industry || '',
        description: activeCompany.description || initialProfile.description || '',
    });

    // Keep form inputs synced when activeCompany loads from MongoDB after login
    useEffect(() => {
        setCompanyForm((prev) => ({
            name: activeCompany.name || prev.name,
            email: activeCompany.email || prev.email,
            contactPerson: activeCompany.contactPerson || prev.contactPerson,
            phone: activeCompany.phone || prev.phone,
            website: activeCompany.website || prev.website,
            industry: activeCompany.industry || prev.industry,
            description: activeCompany.description || prev.description,
        }));
    }, [
        activeCompany.id,
        activeCompany.name,
        activeCompany.email,
        activeCompany.contactPerson,
        activeCompany.phone,
        activeCompany.website,
        activeCompany.industry,
        activeCompany.description,
    ]);

    const [selectedApplicantId, setSelectedApplicantId] = useState(null);
    const [selectedRoleByStage, setSelectedRoleByStage] = useState({
        shortlisted: null,
        interviews: null,
        selected: null,
        completed: null,
    });
    const [vacancyFilter, setVacancyFilter] = useState('All vacancies');
    const [applicantStageFilter, setApplicantStageFilter] = useState('All');

    // Batch interview scheduling state
    const [selectedShortlistedIds, setSelectedShortlistedIds] = useState([]);
    const [batchInterview, setBatchInterview] = useState({
        date: '',
        time: '',
        mode: 'Online',
        venue: '',
        notes: '',
    });

    const [offerDrafts, setOfferDrafts] = useState({});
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

    // Always load saved companies & opportunities from MongoDB when logging in
    useEffect(() => {
        let isMounted = true;
        let isLoading = false;

        async function loadDatabaseRecords() {
            if (isLoading) return;
            isLoading = true;
            try {
                const [compRes, oppRes] = await Promise.all([
                    fetch(`${API_BASE_URL}/api/companies`),
                    fetch(`${API_BASE_URL}/api/opportunities`),
                ]);
                if (!compRes.ok || !oppRes.ok) {
                    const failedResponse = !compRes.ok ? compRes : oppRes;
                    throw new Error(`Could not refresh company data (HTTP ${failedResponse.status}).`);
                }

                const [dbCompanies, dbOpportunities] = await Promise.all([
                    compRes.json(),
                    oppRes.json(),
                ]);
                if (!Array.isArray(dbCompanies) || !Array.isArray(dbOpportunities)) {
                    throw new Error('The server returned invalid company dashboard data.');
                }
                if (!isMounted) return;

                setLocalCompanies(dbCompanies.map((company) => ({
                    ...company,
                    id: company.id || String(company._id),
                })));
                setLocalOpportunities(dbOpportunities.map((opportunity) => ({
                    ...opportunity,
                    id: opportunity.id || String(opportunity._id),
                })));

                setDbLoaded(true);
                setNotice('');
            } catch (error) {
                if (isMounted) {
                    console.error('Failed to fetch company records:', error);
                    setNotice(`Could not sync live company records: ${error.message}`);
                }
            } finally {
                isLoading = false;
            }
        }

        loadDatabaseRecords();
        const refreshInterval = window.setInterval(loadDatabaseRecords, 15000);
        window.addEventListener('focus', loadDatabaseRecords);
        return () => {
            isMounted = false;
            window.clearInterval(refreshInterval);
            window.removeEventListener('focus', loadDatabaseRecords);
        };
    }, []);

    const approvalStatus = String(activeCompany.status || initialProfile.approvalStatus || 'Pending review').trim();
    const isApproved = approvalStatus.toLowerCase() === 'approved';
    const companyName = companyForm.name || 'Company Account';
    const isProfileComplete = [
        companyForm.name,
        companyForm.email,
        companyForm.contactPerson,
        companyForm.phone,
        companyForm.industry,
        companyForm.description,
    ].every((value) => String(value || '').trim());

    const activeEmail = String(companyForm.email || activeCompany.email || '').toLowerCase().trim();
    const activeName = String(companyForm.name || activeCompany.name || '').toLowerCase().trim();

    const companyVacancies = opportunities.filter((vacancy) => (
        vacancy.companyId === activeCompany.id
        || (activeEmail && String(vacancy.companyEmail || '').toLowerCase().trim() === activeEmail)
        || (activeName && String(vacancy.company || '').toLowerCase().trim() === activeName)
    ));
    const vacanciesById = new Map(companyVacancies.map((vacancy) => [vacancy.id, vacancy]));

    const companyApplications = applications
        .filter((app) => vacanciesById.has(app.opportunityId))
        .map((app) => ({
            ...app,
            studentObj: students.find((student) => student.id === app.studentId),
            vacancyObj: vacanciesById.get(app.opportunityId),
        }));

    const openVacancyCount = companyVacancies.filter((v) => v.status === 'Open' && v.approvalStatus === 'Approved').length;
    const appliedCount = companyApplications.filter((a) => a.status === 'Applied').length;
    const shortlistedCount = companyApplications.filter((a) => a.status === 'Shortlisted').length;
    const interviewCount = companyApplications.filter((a) => a.status === 'Interview scheduled').length;
    const selectedCount = companyApplications.filter((a) => a.status === 'Selected').length;
    const completedCount = companyApplications.filter((a) => a.status === 'Completed').length;

    const visibleAnnouncements = announcements.filter((item) => (
        item.audience === 'All users' || item.audience === 'Companies'
    ));
    const activeTitle = DASHBOARD_SECTIONS.find((section) => section.id === activeSection)?.label || 'Company Dashboard';

    const setSection = (sectionId, fromSection = null) => {
        setActiveSection(sectionId);
        setReturnSection(fromSection);
        setIsMobileMenuOpen(false);
        setSelectedApplicantId(null);
        setSelectedShortlistedIds([]);
        setNotice('');
    };

    const persistCompanyUpdate = async (updates) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/companies/profile`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: activeCompany.id,
                    ...companyForm,
                    status: activeCompany.status,
                    ...updates,
                }),
            });
            const savedCompany = await response.json();
            if (!response.ok) {
                throw new Error(savedCompany.error || 'Failed to save company profile');
            }

            setLocalCompanies((current) => {
                const exists = current.some((item) => (
                    item.id === savedCompany.id
                    || String(item.email || '').toLowerCase() === String(savedCompany.email || '').toLowerCase()
                ));
                if (exists) {
                    return current.map((item) => (
                        item.id === savedCompany.id
                            || String(item.email || '').toLowerCase() === String(savedCompany.email || '').toLowerCase()
                            ? { ...item, ...savedCompany }
                            : item
                    ));
                }
                return [savedCompany, ...current];
            });

            if (onUpdateCompany) {
                onUpdateCompany(savedCompany.id || activeCompany.id, savedCompany);
            }
            return true;
        } catch (error) {
            setNotice(error.message);
            return false;
        }
    };

    const persistOpportunityUpdate = async (vacancyId, updates) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/opportunities/${vacancyId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates),
            });
            const updatedVacancy = await response.json();
            if (!response.ok) {
                throw new Error(updatedVacancy.error || 'Failed to update vacancy');
            }

            setLocalOpportunities((current) => current.map((item) => (
                item.id === vacancyId ? { ...item, ...updatedVacancy } : item
            )));

            if (onUpdateOpportunity) {
                onUpdateOpportunity(vacancyId, updatedVacancy);
            }
        } catch (error) {
            setNotice(error.message);
        }
    };

    const persistApplicationUpdate = (applicationId, updates) => {
        if (onUpdateApplication) {
            onUpdateApplication(applicationId, updates);
        } else {
            setLocalApplications((current) => current.map((item) => (
                item.id === applicationId ? { ...item, ...updates } : item
            )));
        }
    };

    const updateProfileInput = (event) => {
        const { name, value } = event.target;
        setCompanyForm((current) => ({ ...current, [name]: value }));
    };

    const saveCompanyProfile = async (event) => {
        event.preventDefault();
        const saved = await persistCompanyUpdate({ ...companyForm });
        if (saved) {
            setNotice('Company profile saved.');
        }
    };

    const createVacancy = async (event, type) => {
        event.preventDefault();
        if (!isApproved) {
            setNotice('Vacancy publishing becomes available once the placement cell approves your company account.');
            return;
        }
        if (!isProfileComplete) {
            setNotice('Complete your company profile before publishing this opportunity.');
            return;
        }
        const formData = new FormData(event.currentTarget);
        const skillsRaw = String(formData.get('skills') || '');
        const facultyRaw = String(formData.get('faculty') || 'Science');
        const newVacancy = {
            id: `VAC-${Date.now().toString().slice(-4)}`,
            companyId: activeCompany.id,
            companyEmail: String(companyForm.email || '').toLowerCase().trim(),
            company: companyForm.name,
            title: String(formData.get('title') || ''),
            type,
            faculty: facultyRaw === 'All faculties' ? ['Arts', 'Commerce', 'Science'] : [facultyRaw],
            department: String(formData.get('department') || ''),
            qualification: String(formData.get('qualification') || ''),
            skills: skillsRaw.split(',').map((s) => s.trim()).filter(Boolean),
            minimumMarks: String(formData.get('minimumMarks') || 'N/A'),
            tenthMarks: String(formData.get('tenthMarks') || '').trim(),
            twelfthMarks: String(formData.get('twelfthMarks') || '').trim(),
            requiredDocs: String(formData.get('requiredDocs') || '').trim(),
            duration: String(formData.get('duration') || ''),
            compensation: String(formData.get('compensation') || ''),
            location: String(formData.get('location') || ''),
            deadline: String(formData.get('deadline') || ''),
            openings: Number(formData.get('openings') || 1),
            approvalStatus: moderationRequired ? 'Pending review' : 'Approved',
            status: 'Open',
            sharedByDepartments: [],
        };

        try {
            const response = await fetch(`${API_BASE_URL}/api/opportunities`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newVacancy),
            });
            const savedVacancy = await response.json();
            if (!response.ok) {
                throw new Error(savedVacancy.error || 'Failed to publish vacancy');
            }

            setLocalOpportunities((current) => [savedVacancy, ...current]);
            if (onCreateOpportunity) {
                onCreateOpportunity(savedVacancy);
            }

            setSection('vacancies');
            setNotice(
                moderationRequired
                    ? `${savedVacancy.title} submitted for placement cell review.`
                    : `${savedVacancy.title} published to eligible students.`
            );
        } catch (error) {
            setNotice(error.message);
        }
    };

    const handleBatchSchedule = (event) => {
        event.preventDefault();
        if (!selectedShortlistedIds.length) {
            setNotice('Select at least one shortlisted student to schedule the interview.');
            return;
        }
        if (!batchInterview.date.trim() || !batchInterview.time.trim() || !batchInterview.venue.trim()) {
            setNotice('Enter interview date, time, and meeting venue or link.');
            return;
        }
        const scheduleString = `${batchInterview.date.trim()} · ${batchInterview.time.trim()}`;
        selectedShortlistedIds.forEach((appId) => {
            persistApplicationUpdate(appId, {
                status: 'Interview scheduled',
                interviewAt: scheduleString,
                interviewMode: batchInterview.mode,
                interviewDetails: batchInterview.venue.trim(),
                interviewNotes: batchInterview.notes.trim(),
            });
        });
        const count = selectedShortlistedIds.length;
        setSelectedShortlistedIds([]);
        setBatchInterview({ date: '', time: '', mode: 'Online', venue: '', notes: '' });
        setNotice(`Interview scheduled for ${count} student(s).`);
    };

    const saveOfferDetails = (app) => {
        const draft = offerDrafts[app.id] || {};
        const offerDetails = draft.offerDetails ?? app.offerDetails ?? '';
        const joiningDate = draft.joiningDate ?? app.joiningDate ?? '';
        const offerFile = draft.offerFile ?? app.offerFile ?? '';

        if (!offerDetails.trim()) {
            setNotice('Enter offer terms and joining instructions before saving.');
            return;
        }
        persistApplicationUpdate(app.id, {
            offerDetails,
            joiningDate,
            offerFile,
        });
        setNotice(`Offer letter and joining details saved for ${app.studentObj?.fullName || app.studentId}.`);
    };

    const saveOjtCompletion = (app, markCompleted) => {
        const draft = ojtDrafts[app.id] || {};
        const ojtStartDate = draft.ojtStartDate ?? app.ojtStartDate ?? app.joiningDate ?? '';
        const ojtEndDate = draft.ojtEndDate ?? app.ojtEndDate ?? '';
        const ojtCompletedHours = Number(draft.ojtCompletedHours ?? app.ojtCompletedHours ?? app.ojtTargetHours ?? 240);
        const attendancePercent = Number(draft.attendancePercent ?? app.attendancePercent ?? 90);
        const evaluationRemark = draft.evaluationRemark ?? app.evaluationRemark ?? '';
        const certificateFile = draft.certificateFile ?? app.certificateFile ?? '';
        const attendanceFile = draft.attendanceFile ?? app.attendanceFile ?? '';

        if (markCompleted && (!certificateFile || !attendanceFile)) {
            setNotice('Attach both the OJT Completion Certificate and Attendance Sheet before marking Completed.');
            return;
        }

        persistApplicationUpdate(app.id, {
            status: markCompleted ? 'Completed' : app.status,
            ojtStartDate,
            ojtEndDate,
            ojtCompletedHours,
            attendancePercent,
            evaluationRemark,
            certificateFile,
            attendanceFile,
        });
        setNotice(
            markCompleted
                ? `OJT marked Completed and documents issued for ${app.studentObj?.fullName || app.studentId}.`
                : `OJT progress updated for ${app.studentObj?.fullName || app.studentId}.`
        );
    };

    const statusPillClass = (status) => {
        if (status === 'Selected' || status === 'Completed') return 'success';
        if (status === 'Rejected') return 'danger';
        if (status === 'Shortlisted') return 'warning';
        return '';
    };

    const renderApprovalNotice = () => (
        <div className="company-approval-notice" role="status">
            <span className="company-approval-mark" aria-hidden="true">!</span>
            <div>
                <strong>Awaiting placement cell verification</strong>
                <p>Complete your organization profile while the placement cell reviews your registration. Posting internships and jobs unlocks upon approval.</p>
            </div>
        </div>
    );

    const renderCompanyProfile = () => (
        <form className="company-panel" onSubmit={saveCompanyProfile}>
            <div className="company-panel-heading">
                <div>
                    <span className="company-eyebrow">ORGANIZATION DETAILS</span>
                    <h3>Company profile</h3>
                    <p>Maintain accurate contact, industry, and overview details for students and the placement cell.</p>
                </div>
                <span className={`company-verification-badge ${isApproved ? 'approved' : approvalStatus.toLowerCase() === 'rejected' ? 'rejected' : 'pending'}`}>
                    {isApproved ? 'Verified partner' : approvalStatus}
                </span>
            </div>
            {!isApproved && renderApprovalNotice()}
            <div className="company-profile-fields">
                <label className="company-field">
                    <span>Company / organization name</span>
                    <input name="name" value={companyForm.name} onChange={updateProfileInput} required />
                </label>
                <label className="company-field">
                    <span>Official email</span>
                    <input name="email" type="email" value={companyForm.email} onChange={updateProfileInput} autoComplete="email" required />
                </label>
                <label className="company-field">
                    <span>Contact person</span>
                    <input name="contactPerson" value={companyForm.contactPerson} onChange={updateProfileInput} autoComplete="name" placeholder="HR or Campus Recruiter" required />
                </label>
                <label className="company-field">
                    <span>Contact number</span>
                    <input name="phone" type="tel" value={companyForm.phone} onChange={updateProfileInput} autoComplete="tel" required />
                </label>
                <label className="company-field">
                    <span>Company website</span>
                    <input name="website" type="url" value={companyForm.website} onChange={updateProfileInput} placeholder="https://company.com" />
                </label>
                <label className="company-field">
                    <span>Industry sector</span>
                    <input name="industry" value={companyForm.industry} onChange={updateProfileInput} placeholder="e.g. Information Technology" required />
                </label>
                <label className="company-field company-field-wide">
                    <span>Organization overview</span>
                    <textarea name="description" value={companyForm.description} onChange={updateProfileInput} rows="4" required />
                </label>
            </div>
            <div className="company-form-footer">
                <p>Account verification status: {approvalStatus}</p>
                <button type="submit" className="company-primary-button">Save company profile</button>
            </div>
        </form>
    );

    const renderVacancyForm = (type) => {
        const title = type === 'internship' ? 'Post an internship (OJT)' : 'Post a job vacancy';
        if (!isApproved) {
            return (
                <section className="company-panel">
                    <div className="company-panel-heading">
                        <div><span className="company-eyebrow">VERIFICATION REQUIRED</span><h3>{title}</h3><p>Vacancies can be published after the placement cell approves your company account.</p></div>
                    </div>
                    {renderApprovalNotice()}
                    <button type="button" className="company-secondary-button" onClick={() => setSection('profile')}>Review company profile</button>
                </section>
            );
        }
        return (
            <form className="company-panel" onSubmit={(event) => createVacancy(event, type)}>
                <div className="company-panel-heading">
                    <div>
                        <span className="company-eyebrow">NEW OPPORTUNITY</span>
                        <h3>{title}</h3>
                    
                    </div>
                    <span className="company-verification-badge approved">Verified partner</span>
                </div>
                <div className="company-vacancy-fields">
                    <label className="company-field company-field-wide">
                        <span>Position title</span>
                        <input name="title" placeholder={type === 'internship' ? 'e.g. Software Development Intern' : 'e.g. Graduate Analyst'} required />
                    </label>
                    <label className="company-field">
                        <span>Eligible faculty / stream</span>
                        <select name="faculty" defaultValue="Science" required>
                            <option value="All faculties">All faculties (Arts, Commerce &amp; Science)</option>
                            <option value="Science">Science</option>
                            <option value="Commerce">Commerce</option>
                            <option value="Arts">Arts</option>
                        </select>
                    </label>
                    <label className="company-field">
                        <span>Eligible department</span>
                        <select name="department" defaultValue="" required>
                            <option value="" disabled>Select department</option>
                            <option value="All departments">All departments (Open to all)</option>
                            {ALL_DEPARTMENTS.map((department) => <option key={department}>{department}</option>)}
                        </select>
                    </label>
                    <label className="company-field">
                        <span>Qualification / degree</span>
                        <input name="qualification" placeholder="e.g. B.Sc. Computer Science or B.C.A." required />
                    </label>
                    <label className="company-field">
                        <span>Minimum aggregate / CGPA</span>
                        <input name="minimumMarks" placeholder="e.g. 60% or 6.5 CGPA" />
                    </label>
                    <label className="company-field">
                        <span>10th (SSC) minimum % (Optional)</span>
                        <input name="tenthMarks" placeholder="e.g. 60% (optional)" />
                    </label>
                    <label className="company-field">
                        <span>12th (HSC) minimum % (Optional)</span>
                        <input name="twelfthMarks" placeholder="e.g. 60% (optional)" />
                    </label>
                    <label className="company-field company-field-wide">
                        <span>Required marksheets / documents (Optional)</span>
                        <input name="requiredDocs" placeholder="e.g. 10th, 12th, and latest semester marksheets (optional)" />
                    </label>
                    <label className="company-field company-field-wide">
                        <span>Required skills</span>
                        <input name="skills" placeholder="Separate skills with commas (e.g. React, SQL, Excel)" required />
                    </label>
                    <label className="company-field">
                        <span>{type === 'internship' ? 'Duration & OJT hours' : 'Employment type'}</span>
                        <input name="duration" placeholder={type === 'internship' ? 'e.g. 3 months (240 hrs OJT)' : 'e.g. Full time'} required />
                    </label>
                    <label className="company-field">
                        <span>{type === 'internship' ? 'Monthly stipend' : 'Annual CTC / salary'}</span>
                        <input name="compensation" placeholder={type === 'internship' ? 'e.g. ₹12,000 / month' : 'e.g. ₹3.6 LPA'} required />
                    </label>
                    <label className="company-field">
                        <span>Work location &amp; mode</span>
                        <input name="location" placeholder="e.g. Pune · Hybrid" required />
                    </label>
                    <label className="company-field">
                        <span>Application deadline</span>
                        <input name="deadline" placeholder="e.g. 25 Mar 2027" required />
                    </label>
                    <label className="company-field">
                        <span>Number of openings</span>
                        <input name="openings" type="number" min="1" defaultValue="2" required />
                    </label>
                </div>
                <div className="company-form-footer">
                    <p>{moderationRequired ? 'Postings undergo placement cell review before becoming visible to students.' : 'Postings are published immediately.'}</p>
                    <button type="submit" className="company-primary-button">Publish {type}</button>
                </div>
            </form>
        );
    };

    const renderVacancies = () => (
        <section className="company-panel">
            <div className="company-panel-heading">
                <div><span className="company-eyebrow">OPPORTUNITY MANAGEMENT</span><h3>Manage vacancies</h3><p>Monitor moderation status, update hiring status, and inspect incoming applications per role.</p></div>
                <span className="company-count-badge">{openVacancyCount} open &amp; live</span>
            </div>
            <div className="company-vacancy-list">
                {companyVacancies.map((vacancy) => (
                    <article className="company-vacancy-card" key={vacancy.id}>
                        <div className="company-vacancy-card-heading">
                            <div>
                                <div className="company-badge-row">
                                    <span className={`company-type-badge ${vacancy.type}`}>{vacancy.type}</span>
                                    <span className={`company-type-badge ${vacancy.approvalStatus === 'Approved' ? 'approved' : vacancy.approvalStatus === 'Rejected' ? 'rejected' : 'pending'}`}>
                                        Admin: {vacancy.approvalStatus}
                                    </span>
                                </div>
                                <h4>{vacancy.title}</h4>
                                <p>{vacancy.department} · {vacancy.location}</p>
                            </div>
                            <label className="company-field company-vacancy-status">
                                <span>Hiring status</span>
                                <select
                                    value={vacancy.status}
                                    aria-label={`Status for ${vacancy.title}`}
                                    onChange={(event) => persistOpportunityUpdate(vacancy.id, { status: event.target.value })}
                                >
                                    {VACANCY_STATUSES.map((status) => <option key={status}>{status}</option>)}
                                </select>
                            </label>
                        </div>
                        <div className="company-vacancy-facts">
                            <span>
                                <strong>Eligibility</strong>
                                {vacancy.qualification} (Min {vacancy.minimumMarks || 'N/A'})
                                {vacancy.tenthMarks ? ` · 10th: ${vacancy.tenthMarks}` : ''}
                                {vacancy.twelfthMarks ? ` · 12th: ${vacancy.twelfthMarks}` : ''}
                            </span>
                            <span><strong>Skills</strong>{(vacancy.skills || []).join(', ')}</span>
                            <span><strong>Compensation</strong>{vacancy.compensation} · {vacancy.duration}</span>
                            <span>
                                <strong>Deadline &amp; docs</strong>
                                {vacancy.deadline || 'Not set'} · {vacancy.openings} opening(s)
                                {vacancy.requiredDocs ? ` · Docs: ${vacancy.requiredDocs}` : ''}
                            </span>
                        </div>
                        <div className="company-vacancy-card-footer">
                            <span>{companyApplications.filter((app) => app.opportunityId === vacancy.id).length} applicant(s)</span>
                            <button
                                type="button"
                                className="company-text-button"
                                onClick={() => {
                                    setVacancyFilter(vacancy.id);
                                    setApplicantStageFilter('All');
                                    setSection('applicants', 'vacancies');
                                }}
                            >
                                View applicants →
                            </button>
                        </div>
                    </article>
                ))}
                {!companyVacancies.length && <div className="company-empty-state">No vacancies posted yet. Create an internship or job listing to begin recruiting.</div>}
            </div>
        </section>
    );

    const renderApplicantsStage = () => {
        const selectedApplicant = selectedApplicantId
            ? companyApplications.find((app) => app.id === selectedApplicantId)
            : null;

        if (selectedApplicant) {
            const student = selectedApplicant.studentObj;
            return (
                <section className="company-panel">
                    <div className="company-back-bar">
                        <button
                            type="button"
                            className="company-back-button"
                            onClick={() => setSelectedApplicantId(null)}
                        >
                            ← Back to applicants
                        </button>
                        <span className={`company-status-pill ${statusPillClass(selectedApplicant.status)}`}>
                            {selectedApplicant.status}
                        </span>
                    </div>
                    <div className="company-panel-heading">
                        <div>
                            <span className="company-eyebrow">APPLICANT PROFILE &amp; DOCUMENTS</span>
                            <h3>{student?.fullName || selectedApplicant.studentId}</h3>
                            <p>Applied for {selectedApplicant.vacancyObj?.title} · Applied on {selectedApplicant.appliedOn}</p>
                        </div>
                        <span className="company-count-badge">PRN: {student?.prn || selectedApplicant.studentId}</span>
                    </div>

                    <div className="company-applicant-detail">
                        <div className="company-candidate-facts">
                            <span><strong>Course &amp; year</strong>{student?.course} ({student?.academicYear})</span>
                            <span><strong>Department</strong>{student?.department} ({student?.faculty})</span>
                            <span><strong>Current aggregate</strong>{student?.cgpa ? `${student.cgpa} CGPA` : '—'}</span>
                            <span><strong>Contact</strong>{student?.email} · {student?.phone}</span>
                            <span style={{ gridColumn: '1 / -1' }}><strong>Skills</strong>{student?.skills || '—'}</span>
                            <span style={{ gridColumn: '1 / -1' }}><strong>Statement of interest</strong>{selectedApplicant.coverNote || 'No statement provided.'}</span>
                        </div>

                        <div>
                            <strong style={{ display: 'block', fontSize: '0.68rem', color: '#7c899a', textTransform: 'uppercase', marginBottom: 8 }}>
                                Submitted Documents &amp; Verification
                            </strong>
                            <div className="company-doc-strip">
                                <span className="company-doc-chip">
                                    Resume: {student?.resume || 'Not attached'}
                                    {student?.resumeUpdatedAt ? ` (${student.resumeUpdatedAt})` : ''}
                                </span>
                                <span className={`company-doc-chip ${student?.verified ? 'verified' : ''}`}>
                                    {student?.verified ? '✓ Faculty verified academic record & marksheets' : 'Pending faculty verification'}
                                </span>
                            </div>
                        </div>

                        <div className="company-action-row">
                            {selectedApplicant.status === 'Applied' && (
                                <>
                                    <button
                                        type="button"
                                        className="company-primary-button"
                                        onClick={() => {
                                            persistApplicationUpdate(selectedApplicant.id, { status: 'Shortlisted' });
                                            setNotice(`${student?.fullName} shortlisted. You can schedule interviews in Shortlisted Students.`);
                                        }}
                                    >
                                        Shortlist candidate
                                    </button>
                                    <button
                                        type="button"
                                        className="company-danger-button"
                                        onClick={() => {
                                            persistApplicationUpdate(selectedApplicant.id, { status: 'Rejected' });
                                            setNotice(`${student?.fullName} marked as Rejected.`);
                                        }}
                                    >
                                        Reject
                                    </button>
                                </>
                            )}
                            {selectedApplicant.status === 'Shortlisted' && (
                                <button
                                    type="button"
                                    className="company-primary-button"
                                    onClick={() => {
                                        setSelectedRoleByStage((prev) => ({ ...prev, shortlisted: selectedApplicant.opportunityId }));
                                        setSection('shortlisted');
                                    }}
                                >
                                    Schedule interview →
                                </button>
                            )}
                        </div>
                    </div>
                </section>
            );
        }

        const records = companyApplications.filter((app) => {
            const matchesVacancy = vacancyFilter === 'All vacancies' || app.opportunityId === vacancyFilter;
            const matchesStage = applicantStageFilter === 'All' || app.status === applicantStageFilter;
            return matchesVacancy && matchesStage;
        });

        return (
            <section className="company-panel">
                {returnSection && (
                    <div className="company-back-bar">
                        <button
                            type="button"
                            className="company-back-button"
                            onClick={() => {
                                setVacancyFilter('All vacancies');
                                setSection(returnSection);
                            }}
                        >
                            ← Back to Manage Vacancies
                        </button>
                    </div>
                )}
                <div className="company-panel-heading">
                    <div>
                        <h3>View applicants</h3>
                    </div>
                    <span className="company-count-badge">{records.length} applicant(s)</span>
                </div>
                <div className="company-toolbar">
                    <select
                        className="company-filter-select"
                        aria-label="Filter by vacancy"
                        value={vacancyFilter}
                        onChange={(event) => setVacancyFilter(event.target.value)}
                    >
                        <option>All vacancies</option>
                        {companyVacancies.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}
                    </select>
                    <select
                        className="company-filter-select"
                        aria-label="Filter by pipeline stage"
                        value={applicantStageFilter}
                        onChange={(event) => setApplicantStageFilter(event.target.value)}
                    >
                        <option value="All">All stages</option>
                        <option value="Applied">Applied (New)</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Interview scheduled">Interview scheduled</option>
                        <option value="Selected">Selected</option>
                        <option value="Completed">Completed</option>
                        <option value="Rejected">Rejected</option>
                    </select>
                </div>
                {records.length ? (
                    <div className="company-table-wrap">
                        <table className="company-table">
                            <thead><tr><th>Candidate</th><th>Applied role</th><th>Resume &amp; score</th><th>Stage</th><th>Actions</th></tr></thead>
                            <tbody>{records.map((app) => (
                                <tr key={app.id}>
                                    <td><strong>{app.studentObj?.fullName || app.studentId}</strong><span>{app.studentObj?.prn || app.id} · {app.studentObj?.course}</span></td>
                                    <td><strong>{app.vacancyObj?.title}</strong><span>Applied {app.appliedOn}</span></td>
                                    <td>
                                        <strong>{app.studentObj?.cgpa ? `${app.studentObj.cgpa} CGPA` : '—'}</strong>
                                        <span>{app.studentObj?.resume || 'No resume'}</span>
                                    </td>
                                    <td><span className={`company-status-pill ${statusPillClass(app.status)}`}>{app.status}</span></td>
                                    <td>
                                        <div className="company-action-row">
                                            <button
                                                type="button"
                                                className="company-table-action"
                                                onClick={() => setSelectedApplicantId(app.id)}
                                            >
                                                View profile →
                                            </button>
                                            {app.status === 'Applied' && (
                                                <button
                                                    type="button"
                                                    className="company-primary-button"
                                                    onClick={() => {
                                                        persistApplicationUpdate(app.id, { status: 'Shortlisted' });
                                                        setNotice(`${app.studentObj?.fullName} shortlisted.`);
                                                    }}
                                                >
                                                    Shortlist
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}</tbody>
                        </table>
                    </div>
                ) : (
                    <div className="company-empty-state">No applications match the selected filters.</div>
                )}
            </section>
        );
    };

    const renderRoleSelector = (stageKey, eyebrow, title, subtitle, filterFn, countLabelFn, onlyInternships = false) => {
        const list = onlyInternships
            ? companyVacancies.filter((v) => v.type === 'internship')
            : companyVacancies;

        return (
            <section className="company-panel">
                <div className="company-panel-heading">
                    <div>
                        <span className="company-eyebrow">{eyebrow}</span>
                        <h3>{title}</h3>
                        <p>{subtitle}</p>
                    </div>
                    <span className="company-count-badge">{list.length} posting(s)</span>
                </div>
                {list.length ? (
                    <div className="company-role-grid">
                        {list.map((vacancy) => {
                            const roleApps = companyApplications.filter((a) => a.opportunityId === vacancy.id && filterFn(a));
                            return (
                                <article className="company-role-card" key={vacancy.id}>
                                    <div className="company-badge-row">
                                        <span className={`company-type-badge ${vacancy.type}`}>{vacancy.type}</span>
                                        <span className="company-count-badge">{vacancy.status}</span>
                                    </div>
                                    <h4>{vacancy.title}</h4>
                                    <p>{vacancy.department} · {vacancy.location}</p>
                                    <div className="company-role-card-footer">
                                        <span>{countLabelFn(roleApps)}</span>
                                        <button
                                            type="button"
                                            className="company-primary-button"
                                            onClick={() => {
                                                setSelectedRoleByStage((prev) => ({ ...prev, [stageKey]: vacancy.id }));
                                                setSelectedShortlistedIds([]);
                                            }}
                                        >
                                            Open →
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="company-empty-state">No postings available yet.</div>
                )}
            </section>
        );
    };

    const renderShortlistedStage = () => {
        const roleId = selectedRoleByStage.shortlisted;
        if (!roleId) {
            return renderRoleSelector(
                'shortlisted',
                'SHORTLISTED STUDENTS',
                'Select an internship or job',
                'Choose a posting to review shortlisted students and schedule interviews.',
                (a) => a.status === 'Shortlisted',
                (apps) => `${apps.length} shortlisted`
            );
        }

        const vacancy = vacanciesById.get(roleId);
        const records = companyApplications.filter((a) => a.opportunityId === roleId && a.status === 'Shortlisted');
        const allSelected = records.length > 0 && records.every((a) => selectedShortlistedIds.includes(a.id));

        return (
            <section className="company-panel">
                <div className="company-back-bar">
                    <button
                        type="button"
                        className="company-back-button"
                        onClick={() => {
                            setSelectedRoleByStage((prev) => ({ ...prev, shortlisted: null }));
                            setSelectedShortlistedIds([]);
                        }}
                    >
                        ← Back to postings
                    </button>
                    <span className="company-count-badge">{records.length} shortlisted</span>
                </div>
                <div className="company-panel-heading">
                    <div>
                        <span className="company-eyebrow">SHORTLISTED &amp; BATCH INTERVIEW SCHEDULING</span>
                        <h3>{vacancy?.title}</h3>
                        <p>Select one or more shortlisted candidates below and schedule their interview together.</p>
                    </div>
                </div>

                {records.length > 0 && (
                    <form className="company-batch-scheduler" onSubmit={handleBatchSchedule}>
                        <div className="company-batch-header">
                            <div>
                                <span className="company-eyebrow">BATCH INTERVIEW SCHEDULER</span>
                                <h4>Schedule interview for selected candidates ({selectedShortlistedIds.length})</h4>
                            </div>
                            <label className="company-checkbox-label">
                                <input
                                    type="checkbox"
                                    checked={allSelected}
                                    onChange={(event) => {
                                        if (event.target.checked) {
                                            setSelectedShortlistedIds(records.map((a) => a.id));
                                        } else {
                                            setSelectedShortlistedIds([]);
                                        }
                                    }}
                                />
                                Select all ({records.length})
                            </label>
                        </div>
                        <div className="company-interview-fields" style={{ borderTop: 0, paddingTop: 0 }}>
                            <label className="company-field">
                                <span>Interview date</span>
                                <input
                                    value={batchInterview.date}
                                    onChange={(e) => setBatchInterview((p) => ({ ...p, date: e.target.value }))}
                                    placeholder="e.g. 25 Jan 2027"
                                    required
                                />
                            </label>
                            <label className="company-field">
                                <span>Interview time</span>
                                <input
                                    value={batchInterview.time}
                                    onChange={(e) => setBatchInterview((p) => ({ ...p, time: e.target.value }))}
                                    placeholder="e.g. 11:00 AM"
                                    required
                                />
                            </label>
                            <label className="company-field">
                                <span>Interview mode</span>
                                <select
                                    value={batchInterview.mode}
                                    onChange={(e) => setBatchInterview((p) => ({ ...p, mode: e.target.value }))}
                                >
                                    <option value="Online">Online (Video Call)</option>
                                    <option value="On-site">On-site (Office)</option>
                                    <option value="Campus">On-Campus</option>
                                </select>
                            </label>
                            <label className="company-field">
                                <span>Meeting link / venue</span>
                                <input
                                    value={batchInterview.venue}
                                    onChange={(e) => setBatchInterview((p) => ({ ...p, venue: e.target.value }))}
                                    placeholder="Meeting link or room/office address"
                                    required
                                />
                            </label>
                            <label className="company-field company-field-wide">
                                <span>Instructions (Optional)</span>
                                <input
                                    value={batchInterview.notes}
                                    onChange={(e) => setBatchInterview((p) => ({ ...p, notes: e.target.value }))}
                                    placeholder="e.g. Keep resume and college ID ready"
                                />
                            </label>
                        </div>
                        <div className="company-action-row">
                            <button type="submit" className="company-primary-button">
                                Schedule interview for selected ({selectedShortlistedIds.length})
                            </button>
                        </div>
                    </form>
                )}

                {records.length ? (
                    <div className="company-table-wrap">
                        <table className="company-table">
                            <thead><tr><th>Select</th><th>Student</th><th>Course &amp; CGPA</th><th>Resume</th><th>Action</th></tr></thead>
                            <tbody>{records.map((app) => {
                                const checked = selectedShortlistedIds.includes(app.id);
                                return (
                                    <tr key={app.id}>
                                        <td>
                                            <input
                                                type="checkbox"
                                                aria-label={`Select ${app.studentObj?.fullName}`}
                                                checked={checked}
                                                onChange={(e) => {
                                                    setSelectedShortlistedIds((prev) => (
                                                        e.target.checked ? [...prev, app.id] : prev.filter((id) => id !== app.id)
                                                    ));
                                                }}
                                            />
                                        </td>
                                        <td><strong>{app.studentObj?.fullName}</strong><span>{app.studentObj?.prn || app.id} · {app.studentObj?.email}</span></td>
                                        <td>{app.studentObj?.course}<span>{app.studentObj?.cgpa ? `${app.studentObj.cgpa} CGPA` : '—'}</span></td>
                                        <td>{app.studentObj?.resume || 'Not uploaded'}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className="company-danger-button"
                                                onClick={() => {
                                                    persistApplicationUpdate(app.id, { status: 'Rejected' });
                                                    setNotice(`${app.studentObj?.fullName} removed from shortlist.`);
                                                }}
                                            >
                                                Reject
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}</tbody>
                        </table>
                    </div>
                ) : (
                    <div className="company-empty-state">No shortlisted students remaining for this posting.</div>
                )}
            </section>
        );
    };

    const renderInterviewsStage = () => {
        const roleId = selectedRoleByStage.interviews;
        if (!roleId) {
            return renderRoleSelector(
                'interviews',
                'INTERVIEW SCHEDULE',
                'Select an internship or job',
                'Choose a posting to view scheduled interviews and record selection results.',
                (a) => a.status === 'Interview scheduled',
                (apps) => `${apps.length} interview(s) scheduled`
            );
        }

        const vacancy = vacanciesById.get(roleId);
        const records = companyApplications.filter((a) => a.opportunityId === roleId && a.status === 'Interview scheduled');

        return (
            <section className="company-panel">
                <div className="company-back-bar">
                    <button
                        type="button"
                        className="company-back-button"
                        onClick={() => setSelectedRoleByStage((prev) => ({ ...prev, interviews: null }))}
                    >
                        ← Back to postings
                    </button>
                    <span className="company-count-badge">{records.length} scheduled</span>
                </div>
                <div className="company-panel-heading">
                    <div>
                        <span className="company-eyebrow">INTERVIEW EVALUATION</span>
                        <h3>{vacancy?.title}</h3>
                        <p>Review scheduled interviews and mark candidates as Selected or Rejected.</p>
                    </div>
                </div>
                {records.length ? (
                    <div className="company-table-wrap">
                        <table className="company-table">
                            <thead><tr><th>Candidate</th><th>Course &amp; resume</th><th>Date &amp; time</th><th>Mode &amp; venue</th><th>Decision</th></tr></thead>
                            <tbody>{records.map((app) => (
                                <tr key={app.id}>
                                    <td><strong>{app.studentObj?.fullName}</strong><span>{app.studentObj?.prn || app.id} · {app.studentObj?.email}</span></td>
                                    <td>{app.studentObj?.course}<span>{app.studentObj?.resume || 'Resume attached'}</span></td>
                                    <td><strong>{formatScheduleDisplay(app.interviewAt)}</strong></td>
                                    <td><strong>{app.interviewMode || 'Online'}</strong><span>{app.interviewDetails}</span></td>
                                    <td>
                                        <div className="company-action-row">
                                            <button
                                                type="button"
                                                className="company-primary-button"
                                                onClick={() => {
                                                    persistApplicationUpdate(app.id, { status: 'Selected' });
                                                    setNotice(`${app.studentObj?.fullName} selected. Proceed to Selected Candidates to attach offer details.`);
                                                }}
                                            >
                                                Select
                                            </button>
                                            <button
                                                type="button"
                                                className="company-danger-button"
                                                onClick={() => {
                                                    persistApplicationUpdate(app.id, { status: 'Rejected' });
                                                    setNotice(`${app.studentObj?.fullName} marked as Rejected.`);
                                                }}
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}</tbody>
                        </table>
                    </div>
                ) : (
                    <div className="company-empty-state">No interviews currently scheduled for this posting.</div>
                )}
            </section>
        );
    };

    const renderSelectedStage = () => {
        const roleId = selectedRoleByStage.selected;
        if (!roleId) {
            return renderRoleSelector(
                'selected',
                'SELECTED CANDIDATES',
                'Select an internship or job',
                'Choose a posting to view selected students and attach offer letters and joining dates.',
                (a) => a.status === 'Selected',
                (apps) => `${apps.length} selected`
            );
        }

        const vacancy = vacanciesById.get(roleId);
        const records = companyApplications.filter((a) => a.opportunityId === roleId && a.status === 'Selected');

        return (
            <section className="company-panel">
                <div className="company-back-bar">
                    <button
                        type="button"
                        className="company-back-button"
                        onClick={() => setSelectedRoleByStage((prev) => ({ ...prev, selected: null }))}
                    >
                        ← Back to postings
                    </button>
                    <span className="company-count-badge">{records.length} selected</span>
                </div>
                <div className="company-panel-heading">
                    <div>
                        <span className="company-eyebrow">OFFERS &amp; JOINING DETAILS</span>
                        <h3>{vacancy?.title}</h3>
                        <p>Attach the offer letter, joining date, and reporting notes for each selected student.</p>
                    </div>
                </div>
                {records.length ? (
                    <div className="company-offer-list">
                        {records.map((app) => {
                            const draft = offerDrafts[app.id] || {};
                            const currentOfferFile = draft.offerFile ?? app.offerFile ?? '';
                            return (
                                <article className="company-offer-card" key={app.id}>
                                    <div className="company-offer-card-top">
                                        <div>
                                            <span className="company-status-pill success">
                                                {app.offerAccepted ? 'Offer accepted' : 'Selected'}
                                            </span>
                                            <h4 style={{ marginTop: 6, color: '#1c3049' }}>{app.studentObj?.fullName}</h4>
                                            <p>{app.studentObj?.course} ({app.studentObj?.prn}) · {app.studentObj?.email}</p>
                                        </div>
                                        <span className="company-count-badge">{vacancy?.compensation}</span>
                                    </div>
                                    <div className="company-interview-fields">
                                        <label className="company-field">
                                            <span>Joining / start date</span>
                                            <input
                                                value={draft.joiningDate ?? app.joiningDate ?? ''}
                                                onChange={(event) => setOfferDrafts((prev) => ({
                                                    ...prev,
                                                    [app.id]: { ...prev[app.id], joiningDate: event.target.value },
                                                }))}
                                                placeholder="e.g. 01 Feb 2027"
                                            />
                                        </label>
                                        <label className="company-offer-file">
                                            <span>Attach offer letter (PDF / DOCX)</span>
                                            <input
                                                type="file"
                                                accept=".pdf,.doc,.docx"
                                                onChange={(event) => {
                                                    const file = event.currentTarget.files?.[0];
                                                    if (file) {
                                                        setOfferDrafts((prev) => ({
                                                            ...prev,
                                                            [app.id]: { ...prev[app.id], offerFile: file.name },
                                                        }));
                                                    }
                                                }}
                                            />
                                            {currentOfferFile && <small>Attached: {currentOfferFile}</small>}
                                        </label>
                                        <label className="company-field company-field-wide">
                                            <span>Offer &amp; joining instructions</span>
                                            <textarea
                                                rows="2"
                                                value={draft.offerDetails ?? app.offerDetails ?? ''}
                                                onChange={(event) => setOfferDrafts((prev) => ({
                                                    ...prev,
                                                    [app.id]: { ...prev[app.id], offerDetails: event.target.value },
                                                }))}
                                                placeholder="Reporting time, location, mentor, or required documents"
                                            />
                                        </label>
                                    </div>
                                    <div className="company-action-row">
                                        <button type="button" className="company-primary-button" onClick={() => saveOfferDetails(app)}>
                                            Save offer details
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="company-empty-state">No selected candidates for this posting yet.</div>
                )}
            </section>
        );
    };

    const renderCompletedOjtStage = () => {
        const roleId = selectedRoleByStage.completed;
        if (!roleId) {
            return renderRoleSelector(
                'completed',
                'OJT COMPLETION & DOCUMENTS',
                'Select an internship',
                'Choose an internship to view trainees, record hours and attendance, and upload completion certificates.',
                (a) => ['Selected', 'Completed'].includes(a.status),
                (apps) => `${apps.filter((a) => a.status === 'Completed').length} completed · ${apps.filter((a) => a.status === 'Selected').length} ongoing`,
                true
            );
        }

        const vacancy = vacanciesById.get(roleId);
        const records = companyApplications.filter((app) => (
            app.opportunityId === roleId && ['Selected', 'Completed'].includes(app.status)
        ));

        return (
            <section className="company-panel">
                <div className="company-back-bar">
                    <button
                        type="button"
                        className="company-back-button"
                        onClick={() => setSelectedRoleByStage((prev) => ({ ...prev, completed: null }))}
                    >
                        ← Back to internships
                    </button>
                    <span className="company-count-badge">{records.filter((r) => r.status === 'Completed').length} completed</span>
                </div>
                <div className="company-panel-heading">
                    <div>
                        <span className="company-eyebrow">OJT COMPLETION &amp; CERTIFICATES</span>
                        <h3>{vacancy?.title}</h3>
                        <p>Record OJT hours, attendance %, and attach completion certificates and attendance sheets.</p>
                    </div>
                </div>
                {records.length ? (
                    <div className="company-offer-list">
                        {records.map((app) => {
                            const draft = ojtDrafts[app.id] || {};
                            const currentCert = draft.certificateFile ?? app.certificateFile ?? '';
                            const currentAtt = draft.attendanceFile ?? app.attendanceFile ?? '';
                            const isDone = app.status === 'Completed';
                            return (
                                <article className="company-offer-card" key={app.id}>
                                    <div className="company-offer-card-top">
                                        <div>
                                            <span className={`company-status-pill ${isDone ? 'success' : 'warning'}`}>
                                                {isDone ? 'OJT Completed' : 'Ongoing OJT'}
                                            </span>
                                            <h4 style={{ marginTop: 6, color: '#1c3049' }}>{app.studentObj?.fullName}</h4>
                                            <p>{app.studentObj?.course} ({app.studentObj?.prn})</p>
                                        </div>
                                        <span className="company-count-badge">Target: {app.ojtTargetHours || 240} hrs</span>
                                    </div>
                                    <div className="company-interview-fields">
                                        <label className="company-field">
                                            <span>OJT start date</span>
                                            <input
                                                value={draft.ojtStartDate ?? app.ojtStartDate ?? app.joiningDate ?? ''}
                                                onChange={(event) => setOjtDrafts((prev) => ({
                                                    ...prev,
                                                    [app.id]: { ...prev[app.id], ojtStartDate: event.target.value },
                                                }))}
                                                placeholder="e.g. 15 Nov 2026"
                                            />
                                        </label>
                                        <label className="company-field">
                                            <span>OJT completion date</span>
                                            <input
                                                value={draft.ojtEndDate ?? app.ojtEndDate ?? ''}
                                                onChange={(event) => setOjtDrafts((prev) => ({
                                                    ...prev,
                                                    [app.id]: { ...prev[app.id], ojtEndDate: event.target.value },
                                                }))}
                                                placeholder="e.g. 15 Feb 2027"
                                            />
                                        </label>
                                        <label className="company-field">
                                            <span>Completed OJT hours</span>
                                            <input
                                                type="number"
                                                min="0"
                                                max="500"
                                                value={draft.ojtCompletedHours ?? app.ojtCompletedHours ?? app.ojtTargetHours ?? 240}
                                                onChange={(event) => setOjtDrafts((prev) => ({
                                                    ...prev,
                                                    [app.id]: { ...prev[app.id], ojtCompletedHours: event.target.value },
                                                }))}
                                            />
                                        </label>
                                        <label className="company-field">
                                            <span>Attendance percentage (%)</span>
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                value={draft.attendancePercent ?? app.attendancePercent ?? 90}
                                                onChange={(event) => setOjtDrafts((prev) => ({
                                                    ...prev,
                                                    [app.id]: { ...prev[app.id], attendancePercent: event.target.value },
                                                }))}
                                            />
                                        </label>
                                        <label className="company-offer-file">
                                            <span>Completion certificate (PDF / DOCX)</span>
                                            <input
                                                type="file"
                                                accept=".pdf,.doc,.docx"
                                                onChange={(event) => {
                                                    const file = event.currentTarget.files?.[0];
                                                    if (file) {
                                                        setOjtDrafts((prev) => ({
                                                            ...prev,
                                                            [app.id]: { ...prev[app.id], certificateFile: file.name },
                                                        }));
                                                    }
                                                }}
                                            />
                                            {currentCert && <small>Attached: {currentCert}</small>}
                                        </label>
                                        <label className="company-offer-file">
                                            <span>Attendance sheet (PDF / CSV / DOCX)</span>
                                            <input
                                                type="file"
                                                accept=".pdf,.csv,.doc,.docx,.xlsx"
                                                onChange={(event) => {
                                                    const file = event.currentTarget.files?.[0];
                                                    if (file) {
                                                        setOjtDrafts((prev) => ({
                                                            ...prev,
                                                            [app.id]: { ...prev[app.id], attendanceFile: file.name },
                                                        }));
                                                    }
                                                }}
                                            />
                                            {currentAtt && <small>Attached: {currentAtt}</small>}
                                        </label>
                                        <label className="company-field company-field-wide">
                                            <span>Supervisor evaluation remarks</span>
                                            <textarea
                                                rows="2"
                                                value={draft.evaluationRemark ?? app.evaluationRemark ?? ''}
                                                onChange={(event) => setOjtDrafts((prev) => ({
                                                    ...prev,
                                                    [app.id]: { ...prev[app.id], evaluationRemark: event.target.value },
                                                }))}
                                                placeholder="Summary of project work and attendance"
                                            />
                                        </label>
                                    </div>
                                    <div className="company-action-row">
                                        <button type="button" className="company-secondary-button" onClick={() => saveOjtCompletion(app, false)}>
                                            Save progress
                                        </button>
                                        <button type="button" className="company-primary-button" onClick={() => saveOjtCompletion(app, true)}>
                                            {isDone ? 'Update documents' : 'Mark OJT completed'}
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="company-empty-state">No trainees currently in this internship.</div>
                )}
            </section>
        );
    };

    const renderOverview = () => (
        <>
            {!isApproved && renderApprovalNotice()}
            {isApproved && !isProfileComplete && (
                <div className="company-profile-reminder" role="status">
                    Complete your company profile before posting internships or jobs.
                    <button type="button" className="company-text-button" onClick={() => setSection('profile')}>Complete profile →</button>
                </div>
            )}
            <section className="company-welcome">
                <div>
                    <h2>Welcome, {companyName}</h2>
                </div>
                <span className={`company-verification-badge ${isApproved ? 'approved' : approvalStatus.toLowerCase() === 'rejected' ? 'rejected' : 'pending'}`}>
                    {isApproved ? 'Verified partner' : approvalStatus}
                </span>
            </section>
            <section className="company-metrics" aria-label="Company recruitment summary">
                <article><span>Open vacancies</span><strong>{openVacancyCount}</strong><small>{companyVacancies.length} total posted</small></article>
                <article><span>Total applicants</span><strong>{companyApplications.length}</strong><small>{appliedCount} awaiting screening</small></article>
                <article><span>Shortlisted &amp; interviews</span><strong>{shortlistedCount + interviewCount}</strong><small>{interviewCount} interview(s) scheduled</small></article>
                <article><span>Selected &amp; completed</span><strong>{selectedCount + completedCount}</strong><small>{completedCount} OJT completed</small></article>
            </section>
            <section className="company-pipeline-strip" aria-label="Sequential hiring pipeline">
                <button type="button" className="company-pipeline-card" onClick={() => setSection('applicants')}>
                    <span>Applicants</span>
                    <strong>{appliedCount}</strong>
                    <small>Screen &amp; shortlist →</small>
                </button>
                <button type="button" className="company-pipeline-card" onClick={() => setSection('shortlisted')}>
                    <span>Shortlisted</span>
                    <strong>{shortlistedCount}</strong>
                    <small>Schedule interviews →</small>
                </button>
                <button type="button" className="company-pipeline-card" onClick={() => setSection('interviews')}>
                    <span>Interviews</span>
                    <strong>{interviewCount}</strong>
                    <small>Evaluate &amp; select →</small>
                </button>
                <button type="button" className="company-pipeline-card" onClick={() => setSection('selected')}>
                    <span>Selected</span>
                    <strong>{selectedCount}</strong>
                    <small>Issue offers →</small>
                </button>
                <button type="button" className="company-pipeline-card" onClick={() => setSection('completed')}>
                    <span>Completed</span>
                    <strong>{completedCount}</strong>
                    <small>OJT certificates →</small>
                </button>
            </section>
            {visibleAnnouncements.length > 0 && (
                <section className="company-panel">
                    <div className="company-panel-heading">
                        <div><span className="company-eyebrow">PLACEMENT CELL NOTICES</span><h3>Announcements</h3></div>
                        <span className="company-count-badge">{visibleAnnouncements.length} updates</span>
                    </div>
                    <div className="company-announcement-list">
                        {visibleAnnouncements.map((item) => (
                            <article className="company-announcement-item" key={item.id}>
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

    let content;
    if (activeSection === 'overview') {
        content = renderOverview();
    } else if (activeSection === 'profile') {
        content = renderCompanyProfile();
    } else if (activeSection === 'post-internship') {
        content = renderVacancyForm('internship');
    } else if (activeSection === 'post-job') {
        content = renderVacancyForm('job');
    } else if (activeSection === 'vacancies') {
        content = renderVacancies();
    } else if (activeSection === 'applicants') {
        content = renderApplicantsStage();
    } else if (activeSection === 'shortlisted') {
        content = renderShortlistedStage();
    } else if (activeSection === 'interviews') {
        content = renderInterviewsStage();
    } else if (activeSection === 'selected') {
        content = renderSelectedStage();
    } else {
        content = renderCompletedOjtStage();
    }

    const navBadges = {
        applicants: appliedCount,
        shortlisted: shortlistedCount,
        interviews: interviewCount,
        selected: selectedCount,
        completed: completedCount,
    };

    return (
        <div className="company-dashboard">
            <aside className="company-sidebar">
                <div className="company-sidebar-header">
                    <a className="company-brand" href="#company-dashboard" onClick={(event) => { event.preventDefault(); setSection('overview'); }}>
                        <span className="company-brand-mark">P</span>
                        <span><strong>OJT Portal</strong><small>Recruiter workspace</small></span>
                    </a>
                    <button
                        type="button"
                        className="company-mobile-menu-toggle"
                        aria-label={isMobileMenuOpen ? 'Close company navigation' : 'Open company navigation'}
                        aria-controls="company-side-nav"
                        aria-expanded={isMobileMenuOpen}
                        onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
                    >
                        <span className="company-hamburger-line" />
                        <span className="company-hamburger-line" />
                        <span className="company-hamburger-line" />
                    </button>
                </div>
                <div className="company-sidebar-label">COMPANY MENU</div>
                <nav
                    className={`company-side-nav${isMobileMenuOpen ? ' is-open' : ''}`}
                    id="company-side-nav"
                    aria-label="Company dashboard"
                >
                    {DASHBOARD_SECTIONS.map((section) => (
                        <button
                            type="button"
                            key={section.id}
                            className={`company-nav-item${activeSection === section.id ? ' active' : ''}`}
                            aria-current={activeSection === section.id ? 'page' : undefined}
                            onClick={() => setSection(section.id)}
                        >
                            <span className="company-nav-number">{section.number}</span>
                            <span>{section.label}</span>
                            {navBadges[section.id] > 0 && (
                                <span className="company-nav-badge">{navBadges[section.id]}</span>
                            )}
                        </button>
                    ))}
                </nav>
                <div className="company-sidebar-footer">
                    <strong>Partner verification</strong>
                    <span>{approvalStatus}</span>
                </div>
            </aside>
            <div className="company-main">
                <header className="company-topbar">
                    <div><span>Prof. Ramkrishna More College, Akurdi</span><strong>{activeTitle}</strong></div>
                    <div className="company-account">
                        <span className="company-avatar" aria-hidden="true">{companyName.slice(0, 1).toUpperCase()}</span>
                        <span className="company-account-name">{companyName}</span>
                        <button type="button" className="company-logout-button" onClick={onLogout}>Log out</button>
                    </div>
                </header>
                <main className="company-content">
                    {notice && <div className="company-notice" role="status">{notice}</div>}
                    {content}
                </main>
            </div>
        </div>
    );
}

export default CompanyLogin;