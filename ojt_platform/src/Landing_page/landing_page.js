import React, { useEffect, useRef, useState } from 'react';
import './landing_page.css';
import NoticeBoard from '../NoticeBoard/NoticeBoard';
import { ACADEMIC_STREAMS } from '../Subject_data/Streamdata';

const WORKFLOW_STAGES = [
    { step: 1, title: 'Company Registration', desc: 'Company creates an account and submits organization details.' },
    { step: 2, title: 'Company Verification', desc: 'Admin / Placement Cell reviews and approves the recruiter.' },
    { step: 3, title: 'Opportunity Posting', desc: 'Approved companies post OJT internships or full-time jobs.' },
    { step: 4, title: 'Opportunity Discovery', desc: 'Eligible Arts, Commerce & Science students filter openings.' },
    { step: 5, title: 'Student Application', desc: 'Students apply online with their verified profile & CV.' },
    { step: 6, title: 'Faculty Monitoring', desc: 'Department faculty verify details and track participation.' },
    { step: 7, title: 'Company Shortlisting', desc: 'Recruiters review resumes and shortlist candidates.' },
    { step: 8, title: 'Interview & Selection', desc: 'Interviews are scheduled and selection statuses updated.' },
    { step: 9, title: 'Offer & Joining', desc: 'Selected students accept offers and begin OJT / employment.' },
    { step: 10, title: 'Completion & Records', desc: 'Internship completion certificates and reports are recorded.' },
];

const RECRUITERS = [
    { name: 'Antarang Foundation', image: 'image002.png' },
    { name: 'Beyonli Services Pvt. Ltd.', image: 'image004.jpg' },
    { name: 'Harbinger Group', image: 'image006.jpg' },
    { name: 'Emtec Technologies Pvt. Ltd.', image: 'image008.png' },
    { name: 'i-Source Infosystems Pvt. Ltd.', image: 'image010.jpg' },
    { name: 'Tata Motors Ltd.', image: 'image012.png' },
    { name: 'Avenue Supermarts Ltd. (DMart)', image: 'image015.jpg' },
    { name: 'Larsen & Toubro Infotech Ltd.', image: 'image013.png' },
    { name: 'Eureka Forbes Ltd.', image: 'image017.jpg' },
    { name: 'Maruti Suzuki India Limited (MSIL)', image: 'image019.jpg' },
    { name: 'Amazon', image: 'image021.jpg' },
    { name: 'Shriram Transport Finance Company Ltd.', image: 'image025.jpg' },
    { name: 'WNS', image: 'image027.jpg' },
    { name: 'Yes Bank Ltd.', image: 'image029.png' },
    { name: 'Vyom Labs', image: 'image031.jpg' },
    { name: 'Centurion Hotel Group', image: 'image033.jpg' },
    { name: 'Intelenet Global Services', image: 'image035.jpg' },
    { name: 'Tech Mahindra Foundation', image: 'image037.jpg' },
    { name: 'Cognizant', image: 'image039.png' },
    { name: 'Infosys Ltd.', image: 'image041.jpg' },
    { name: 'Capgemini', image: 'image043.jpg' },
    { name: 'TCS Ltd.', image: 'image045.png' },
    { name: 'Jaya Hind Industries Ltd.', image: 'image050.jpg' },
    { name: 'AEGIS Global Ltd.', image: 'image051.png' },
    { name: 'eClerx Services Limited', image: 'image054.png' },
    { name: 'Servion Global Solutions Ltd.', image: 'image056.png' },
    { name: 'Neeyamo Enterprise Solutions (P) Ltd.', image: 'image058.jpg' },
    { name: 'Accenture', image: 'image060.jpg' },
    { name: 'Bitwise', image: 'image062.jpg' },
    { name: 'Syntel Inc.', image: 'image067.jpg' },
];

const HERO_BACKGROUNDS = [
    `${process.env.PUBLIC_URL}/Image/job_fair_hero.jpg`,
    `${process.env.PUBLIC_URL}/Image/job_fair_hero2.jpg`,
    `${process.env.PUBLIC_URL}/Image/job_fair_hero3_optimized.jpg`,
];

const CAMPUS_VIDEO = `${process.env.PUBLIC_URL}/Image/IMG_0769+(2).mp4`;

const OJT_GUIDELINE_FILE = 'OJT Guidelines RMACS.pdf';
const OJT_GUIDELINE_URL = `${process.env.PUBLIC_URL}/ojt_guidelines/${encodeURIComponent(OJT_GUIDELINE_FILE)}`;
const OJT_GUIDELINE_PREVIEW_URL = `${OJT_GUIDELINE_URL}#toolbar=0&navpanes=0`;

const OJT_DOCUMENTS = [
    '1. Students Undertaking.docx',
    '2.Students Resume.docx',
    '3. Organization Outreach Letter (On Letter Head).docx',
    '4. Students Releiving Letter (On Letter Head).docx',
    '5. Students Dairy.docx',
    '6. Students Attendance (On Organization or Industry Letter Head).docx',
    '7. Evaluation of Intern (On Organization or Industry Letter head).docx',
    '8. Students Feedback of Internship (To be filled by Students after Internship completion).docx',
    '9. Evaluation of Student by Institute (On Letter hed of HEI).docx',
    'NOC Parents April 2024.docx',
];

const getOjtDocumentUrl = (fileName) =>
    `${process.env.PUBLIC_URL}/ojt_document/${encodeURIComponent(fileName)}`;

const getAuthErrorMessage = (error, fallback) => {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
        return 'Unable to reach the portal server. Check that the backend is running and try again.';
    }
    return error instanceof Error ? error.message : fallback;
};

function PortalRoleIcon({ role }) {
    const iconPaths = {
        Student: (
            <>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
            </>
        ),
        Faculty: (
            <>
                <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v18H5.5A2.5 2.5 0 0 0 3 23z" />
                <path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H12v18h6.5A2.5 2.5 0 0 1 21 23z" />
            </>
        ),
        Recruiter: (
            <>
                <rect x="3" y="7" width="18" height="14" rx="2" />
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
            </>
        ),
        Admin: (
            <>
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
                <path d="m9 12 2 2 4-4" />
            </>
        ),
    };

    return (
        <svg
            className="portal-role-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            {iconPaths[role]}
        </svg>
    );
}

export default function LandingPage({ onLoginSuccess, onStudentRegister }) {
    const [modalRole, setModalRole] = useState(null); // 'Student' | 'Faculty' | 'Company' | 'Admin'
    const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
    const [authError, setAuthError] = useState('');
    const [authSuccess, setAuthSuccess] = useState('');
    const [studentPrn, setStudentPrn] = useState('');
    // Add these state hooks inside LandingPage (right below studentPrn):
    const [abcId, setAbcId] = useState('');
    const [aadharNo, setAadharNo] = useState('');
    const [mobileNo, setMobileNo] = useState('');
    const [selectedFaculty, setSelectedFaculty] = useState('');
    const [photoPreview, setPhotoPreview] = useState('');
    const [photoFile, setPhotoFile] = useState(null);

    const FACULTY_ID_MAP = { Arts: 'arts', Commerce: 'commerce', Science: 'science' };
    const availableDepartments = ACADEMIC_STREAMS.find(
        (stream) => stream.id === FACULTY_ID_MAP[selectedFaculty]
    )?.departments || [];
    const [selectedDepartment, setSelectedDepartment] = useState('');

    const availableCourses = [
        ...new Set(
            availableDepartments
                .filter((dept) => !selectedDepartment || dept.name === selectedDepartment)
                .flatMap((dept) => dept.courses.split(',').map((c) => c.trim()).filter(Boolean))
        ),
    ];

    const handlePhotoChange = (event) => {
        const file = event.currentTarget.files?.[0];
        if (!file) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setAuthError('Please upload a JPG, PNG, or WebP passport photo.');
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setAuthError('Photo size must be under 2 MB.');
            return;
        }
        setAuthError('');
        setPhotoFile(file);
        const reader = new FileReader();
        reader.onload = () => setPhotoPreview(String(reader.result || ''));
        reader.readAsDataURL(file);
    };
    const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
    const [isLoginMenuOpen, setIsLoginMenuOpen] = useState(false);
    const [isLoginMenuPinned, setIsLoginMenuPinned] = useState(false);
    const [isOjtMenuOpen, setIsOjtMenuOpen] = useState(false);
    const [activeOjtModal, setActiveOjtModal] = useState(null); // 'guidelines' | 'documents' | null
    const [activeHeroBackground, setActiveHeroBackground] = useState(0);
    const loginMenuRef = useRef(null);
    const ojtMenuRef = useRef(null);
    const campusVideoRef = useRef(null);
    const modalCloseRef = useRef(null);
    const ojtModalCloseRef = useRef(null);
    const modalRoleLabel = modalRole === 'Company' ? 'Recruiter' : modalRole;
    useEffect(() => {
        if (modalRole) {
            modalCloseRef.current?.focus();
        }
    }, [modalRole]);

    useEffect(() => {
        if (activeOjtModal) {
            ojtModalCloseRef.current?.focus();
        }
    }, [activeOjtModal]);

    useEffect(() => {
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            return undefined;
        }

        const timeoutId = window.setTimeout(() => {
            setActiveHeroBackground((current) => (current + 1) % HERO_BACKGROUNDS.length);
        }, 8000);

        return () => window.clearTimeout(timeoutId);
    }, [activeHeroBackground]);

    useEffect(() => {
        const video = campusVideoRef.current;
        if (!video) {
            return undefined;
        }

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        video.autoplay = !prefersReducedMotion;

        const loadVideo = () => {
            if (!video.hasAttribute('src')) {
                video.src = video.dataset.src;
            }
        };

        const playVideo = () => {
            loadVideo();
            if (prefersReducedMotion) {
                return;
            }

            video.play().catch((error) => {
                if (error.name !== 'NotAllowedError') {
                    console.error('Unable to play the campus video.', error);
                }
            });
        };

        if (!('IntersectionObserver' in window)) {
            loadVideo();
            return undefined;
        }

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                playVideo();
            } else {
                video.pause();
            }
        }, { threshold: 0.25 });

        observer.observe(video);
        return () => {
            observer.disconnect();
            video.pause();
        };
    }, []);

    useEffect(() => {
        const closeOnOutsideClick = (event) => {
            if (loginMenuRef.current && !loginMenuRef.current.contains(event.target)) {
                setIsLoginMenuOpen(false);
                setIsLoginMenuPinned(false);
            }
            if (ojtMenuRef.current && !ojtMenuRef.current.contains(event.target)) {
                setIsOjtMenuOpen(false);
            }
        };
        const closeOnEscape = (event) => {
            if (event.key === 'Escape') {
                setIsOjtMenuOpen(false);
                setActiveOjtModal(null);
                if (!isAuthSubmitting) {
                    setIsLoginMenuOpen(false);
                    setIsLoginMenuPinned(false);
                    setModalRole(null);
                }
            }
        };

        document.addEventListener('pointerdown', closeOnOutsideClick);
        document.addEventListener('keydown', closeOnEscape);
        return () => {
            document.removeEventListener('pointerdown', closeOnOutsideClick);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, [isAuthSubmitting]);

    const openOjtModal = (panel) => {
        setIsOjtMenuOpen(false);
        setIsLoginMenuOpen(false);
        setIsLoginMenuPinned(false);
        setActiveOjtModal(panel);
    };

    const openAuth = (role, mode = 'login') => {
        setIsOjtMenuOpen(false);
        setActiveOjtModal(null);
        setIsLoginMenuOpen(false);
        setIsLoginMenuPinned(false);
        setAuthError('');
        setAuthSuccess('');
        setStudentPrn('');
        setAbcId('');
        setAadharNo('');
        setMobileNo('');
        setSelectedFaculty('');
        setPhotoPreview('');
        setPhotoFile(null);
        setModalRole(role);
        setAuthMode(mode);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const formData = new FormData(form);
        const prn = String(formData.get('prn') || '').trim();
        const password = String(formData.get('password') || '');
        const confirmPassword = String(formData.get('confirmPassword') || '');

        // 1. Validate Student PRN (both login and register)
        if (modalRole === 'Student' && !/^\d{12}$/.test(prn)) {
            setAuthError('PRN must contain exactly 12 digits.');
            return;
        }

        // 2. Validate additional fields during Student Registration
        if (modalRole === 'Student' && authMode === 'register') {
            if (!/^\d{12}$/.test(abcId)) {
                setAuthError('ABC ID (Academic Bank of Credits) must be 12 digits.');
                return;
            }
            if (!/^\d{12}$/.test(aadharNo)) {
                setAuthError('Aadhaar number must contain exactly 12 digits.');
                return;
            }
            if (!/^[6-9]\d{9}$/.test(mobileNo)) {
                setAuthError('Enter a valid 10-digit Indian mobile number.');
                return;
            }
            if (!photoFile) {
                setAuthError('Please upload your passport-size photograph.');
                return;
            }
        }

        // 3. Validate Password & Confirm Password
        if (password.length < 6) {
            setAuthError('Password must be at least 6 characters.');
            return;
        }
        if (authMode === 'register' && password !== confirmPassword) {
            setAuthError('Password and Confirm Password do not match.');
            return;
        }

        setAuthError('');
        setAuthSuccess('');

        // 4. Student Registration Submission
        if (modalRole === 'Student' && authMode === 'register') {
            if (!onStudentRegister) {
                setAuthError('Student registration is unavailable. Please try again later.');
                return;
            }

            setIsAuthSubmitting(true);
            try {
                const registrationResult = await onStudentRegister({
                    fullName: String(formData.get('fullName') || '').trim(),
                    faculty: String(formData.get('faculty') || '').trim(),
                    department: String(formData.get('department') || '').trim(),
                    mobile: mobileNo,
                    email: String(formData.get('email') || '').trim(),
                    prn,
                    abcId,
                    aadharNo,
                    photo: photoPreview,
                    password,
                });

                if (registrationResult && registrationResult.alreadyRegistered) {
                    setAuthMode('login');
                    setAuthError('This PRN is already registered. Please sign in instead.');
                    const passwordInput = form.querySelector('#auth-password');
                    if (passwordInput) passwordInput.value = '';
                    return;
                }

                // Reset registration-only fields & switch to login
                setAbcId('');
                setAadharNo('');
                setMobileNo('');
                setSelectedFaculty('');
                setPhotoPreview('');
                setPhotoFile(null);
                setAuthMode('login');
                setAuthSuccess('Registration successful! Your account is ready. Sign in below.');

                const passwordInput = form.querySelector('#auth-password');
                if (passwordInput) passwordInput.value = '';
            } catch (error) {
                setAuthError(getAuthErrorMessage(error, 'Student registration failed.'));
            } finally {
                setIsAuthSubmitting(false);
            }
            return;
        }

        // 5. Login (All Roles) & Company Registration Submission
        if (onLoginSuccess) {
            setIsAuthSubmitting(true);
            try {
                await onLoginSuccess(
                    modalRole,
                    {
                        fullName: String(formData.get('fullName') || '').trim(),
                        faculty: String(formData.get('faculty') || '').trim(),
                        email: String(formData.get('email') || '').trim(),
                        prn,
                        password,
                        companyName: String(formData.get('companyName') || '').trim(),
                    },
                    authMode
                );
                setModalRole(null);
            } catch (error) {
                setAuthError(getAuthErrorMessage(error, 'Sign in failed.'));
            } finally {
                setIsAuthSubmitting(false);
            }
        } else {
            alert(`Authenticated into ${modalRole} Dashboard!`);
            setModalRole(null);
        }
    };

    return (
        <div id="Home">
            {/* ================= 1. HEADER ================= */}
            <header className="institutional-header">
                <div className="institutional-inner">
                    <a href="#Home" className="institution-logo-link" aria-label="PDEA home">
                        <img src={`${process.env.PUBLIC_URL}/Image/logo.jpg`} alt="PDEA Pune Logo" />
                    </a>

                    <div className="institutional-copy">
                        <p className="association-name">Pune District Education Association&apos;s</p>
                        <h1>Prof. Ramkrishna More<br />Arts, Commerce &amp; Science College</h1>
                        <p className="campus-address">Pradhikaran, Akurdi, Pune - 411044 (Maharashtra), India</p>
                        <p className="college-affiliation">Affiliated to Savitribai Phule Pune University, Pune</p>
                        <p className="college-details">Established 1992 <span aria-hidden="true">|</span> ID No.: PU/PN/ASC/090/1992</p>
                        <p className="college-accreditation">Accredited with A+ grade (CGPA 3.46) by NAAC <span>(Autonomous)</span></p>
                    </div>

                    <a href="#Home" className="college-logo-link" aria-label="Prof. Ramkrishna More College home">
                        <img src={`${process.env.PUBLIC_URL}/Image/clg-logo.jpg`} alt="Prof. Ramkrishna More College emblem" />
                    </a>
                </div>
            </header>

            <nav className="site-header" aria-label="Main navigation">
                <div className="portal-nav-inner">
                    <a href="#Home" className="portal-brand" aria-label="OJR and Internship Portal home">
                        <img src={`${process.env.PUBLIC_URL}/Image/clg-logo.jpg`} alt="College logo" />
                        <span className="portal-brand-copy">
                            <strong>RMC-SKILL2CARRIER</strong>
                            <small>Prof. Ramkrishna More College, Akurdi</small>
                        </span>
                    </a>

                    <div className="header-nav">
                        <a href="#Home">Home</a>
                        <a href="#recruiters">Our Recruiters</a>
                        <div className="ojt-dropdown" ref={ojtMenuRef}>
                            <button
                                type="button"
                                className={`header-nav-trigger${isOjtMenuOpen ? ' is-open' : ''}`}
                                aria-haspopup="true"
                                aria-expanded={isOjtMenuOpen}
                                aria-controls="ojt-dropdown-menu"
                                onClick={() => {
                                    setIsLoginMenuOpen(false);
                                    setIsLoginMenuPinned(false);
                                    setIsOjtMenuOpen((prev) => !prev);
                                }}
                            >
                                OJT
                            </button>
                            <div
                                className="ojt-menu"
                                id="ojt-dropdown-menu"
                                role="menu"
                                aria-label="OJT options"
                                hidden={!isOjtMenuOpen}
                            >
                                <button
                                    type="button"
                                    role="menuitem"
                                    className="ojt-menu-option"
                                    onClick={() => openOjtModal('guidelines')}
                                >
                                    <strong>OJT Guidelines</strong>
                                </button>
                                <button
                                    type="button"
                                    role="menuitem"
                                    className="ojt-menu-option"
                                    onClick={() => openOjtModal('documents')}
                                >
                                    <strong>OJT Document</strong>
                                </button>
                            </div>
                        </div>
                        <a href="#contact">Contact</a>
                    </div>

                    <div className="nav-actions">
                        <button type="button" className="btn student-login-trigger" onClick={() => openAuth('Student', 'login')}>
                            <PortalRoleIcon role="Student" />
                            <span>Student Login</span>
                        </button>
                        <div
                            className="login-dropdown"
                            ref={loginMenuRef}
                            onMouseEnter={() => setIsLoginMenuOpen(true)}
                            onMouseLeave={() => {
                                if (!isLoginMenuPinned) {
                                    setIsLoginMenuOpen(false);
                                }
                            }}
                        >
                            <button
                                type="button"
                                className="btn login-trigger"
                                aria-haspopup="true"
                                aria-expanded={isLoginMenuOpen}
                                aria-controls="portal-login-menu"
                                onClick={() => {
                                    setIsLoginMenuPinned(true);
                                    setIsLoginMenuOpen(true);
                                }}
                            >
                                Other Logins <span className="login-trigger-chevron" aria-hidden="true">▾</span>
                            </button>
                            <div
                                className="login-menu"
                                id="portal-login-menu"
                                role="group"
                                aria-label="Other portal logins"
                                hidden={!isLoginMenuOpen}
                            >
                                <div className="login-menu-heading">
                                    <span>PORTAL ACCESS</span>
                                    <p>Select the portal that matches your role.</p>
                                </div>
                                <button type="button" className="login-option" onClick={() => openAuth('Faculty', 'login')}>
                                    <span className="login-option-icon"><PortalRoleIcon role="Faculty" /></span>
                                    <span className="login-option-copy">
                                        <strong>Faculty</strong>
                                        <span>Monitor student OJT progress</span>
                                    </span>
                                    <span className="login-option-arrow" aria-hidden="true">→</span>
                                </button>
                                <button type="button" className="login-option" onClick={() => openAuth('Company', 'login')}>
                                    <span className="login-option-icon"><PortalRoleIcon role="Recruiter" /></span>
                                    <span className="login-option-copy">
                                        <strong>Recruiter</strong>
                                        <span>Manage opportunities and applicants</span>
                                    </span>
                                    <span className="login-option-arrow" aria-hidden="true">→</span>
                                </button>
                                <button type="button" className="login-option" onClick={() => openAuth('Admin', 'login')}>
                                    <span className="login-option-icon"><PortalRoleIcon role="Admin" /></span>
                                    <span className="login-option-copy">
                                        <strong>Admin</strong>
                                        <span>Manage portal access and approvals</span>
                                    </span>
                                    <span className="login-option-arrow" aria-hidden="true">→</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </nav>

            {/* ================= HERO SECTION (EDITORIAL ACADEMIC UI) ================= */}
            <section className="hero" id="overview">
                {HERO_BACKGROUNDS.map((image, index) => (
                    <img
                        key={image}
                        className={`hero-background-image${index === activeHeroBackground ? ' is-active' : ''}`}
                        src={image}
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="async"
                    />
                ))}
                <div className="hero-grid">
                    {/* Left Column: Editorial Typography & Horizontal Fact Ledger */}
                    <div className="hero-editorial">
                        <div className="hero-kicker">NEP-2020 OJT &amp; TRAINING &amp; PLACEMENT CELL • AUTONOMOUS (SPPU)</div>

                        <h2>
                            One Integrated Platform for Internships &amp; Campus Placements
                        </h2>

                        <p className="hero-description">
                            Official centralized recruitment and On-Job Training (OJT) portal of{' '}
                            <strong>
                                PDEA&apos;s Prof. Ramkrishna More Arts, Commerce &amp; Science College (Autonomous), Akurdi
                            </strong>{' '}
                            — connecting Arts, Commerce, Science, and B.Voc students with verified industry partners and faculty mentors.
                        </p>

                        {/* Clean Architectural Ledger (Replaces AI-style boxed cards) */}
                        <dl className="hero-ledger">
                            <div className="ledger-entry">
                                <dt>NEP-2020 OJT Structure</dt>
                                <dd>4-Credit UG OJT (Sem VI / VIII) &amp; 6-Month PG Industrial Training</dd>
                            </div>

                            <div className="ledger-entry">
                                <dt>30+ Campus Recruiters</dt>
                                <dd>TCS, Infosys, Capgemini, Cognizant, Accenture, Tata Motors &amp; more</dd>
                            </div>

                            <div className="ledger-entry">
                                <dt>NAAC &apos;A+&apos; (CGPA 3.46)</dt>
                                <dd>Affiliated to Savitribai Phule Pune University (Est. 1992)</dd>
                            </div>
                        </dl>
                    </div>
                    <NoticeBoard />
                </div>
                <div className="hero-pagination" role="group" aria-label="Campus photo selection">
                    {HERO_BACKGROUNDS.map((image, index) => (
                        <button
                            key={image}
                            type="button"
                            className={`hero-pagination-button${index === activeHeroBackground ? ' is-active' : ''}`}
                            aria-label={`Show campus photo ${index + 1}`}
                            aria-pressed={index === activeHeroBackground}
                            onClick={() => setActiveHeroBackground(index)}
                        >
                            <span aria-hidden="true" />
                        </button>
                    ))}
                </div>
            </section>

            <section className="section campus-video-section" id="campus-video">
                <div className="container">
                    <div className="section-header">
                        <h2>Explore Our Campus</h2>
                        <p>Watch campus life at PDEA&apos;s Prof. Ramkrishna More Arts, Commerce &amp; Science College.</p>
                    </div>
                    <div className="campus-video-frame">
                        <video
                            ref={campusVideoRef}
                            className="campus-video"
                            data-src={CAMPUS_VIDEO}
                            poster={`${process.env.PUBLIC_URL}/Image/job_fair_hero3_optimized.jpg`}
                            autoPlay
                            muted
                            controls
                            playsInline
                            preload="none"
                            aria-label="Campus video at Prof. Ramkrishna More College"
                        />
                    </div>
                </div>
            </section>

            {/* ================= 3. ACADEMIC STREAMS (ARTS, COMMERCE, SCIENCE & B.VOC) ================= */}
            <section className="section" id="streams">
                <div className="container">
                    <div className="section-header streams-header" id="opportunities">
                        <h2>Academic Streams &amp; Departments Covered</h2>
                        <p>
                            Explore all 25 departments across Arts, Commerce, Science, B.Voc, and YCMOU programmes along with their NEP-2020 OJT and placement pathways.
                        </p>
                    </div>

                    <div className="streams-grid">
                        {ACADEMIC_STREAMS.map((stream, index) => (
                            <article
                                key={stream.id}
                                className={`stream-card ${stream.id}`}
                                aria-labelledby={`stream-title-${stream.id}`}
                            >
                                <div className="stream-card-top">
                                    <div className="stream-heading">
                                        <span className="stream-index">Academic group {String(index + 1).padStart(2, '0')}</span>
                                        <h3 id={`stream-title-${stream.id}`}>{stream.title}</h3>
                                    </div>
                                    <span className="dept-count-badge">
                                        {String(stream.departments.length).padStart(2, '0')} departments
                                    </span>
                                </div>

                                <p className="stream-desc">{stream.description}</p>

                                <ul className="dept-list">
                                    {stream.departments.map((dept) => (
                                        <li key={dept.name} className="dept-item">
                                            <strong>{dept.name}</strong>
                                            <span>{dept.courses}</span>
                                        </li>
                                    ))}
                                </ul>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* ================= 5. CAMPUS RECRUITERS ================= */}
            <section className="section recruiters-section" id="recruiters">
                <div className="container">
                    <div className="section-header">
                        <h2>Our Recruiters</h2>
                        <p>
                            Meet the organizations partnering with our students through campus recruitment and career opportunities.
                        </p>
                    </div>

                    <div className="recruiters-grid">
                        {RECRUITERS.map((recruiter) => (
                            <article className="recruiter-card" key={recruiter.name}>
                                <div className="recruiter-logo">
                                    <img
                                        src={`https://pdearmacs.edu.in/CompnyLogo/${recruiter.image}`}
                                        alt={`${recruiter.name} logo`}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </div>
                                <h3>{recruiter.name}</h3>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* ================= 5. END-TO-END WORKFLOW (SECTION 8) ================= */}
            <section className="section" id="workflow">
                <div className="container">
                    <div className="section-header">
                        <h2>End-to-End OJT &amp; Recruitment Workflow</h2>
                        <p>
                            Ten steps cover company approval, student applications, interviews, OJT, and completion records.
                        </p>
                    </div>

                    <div className="workflow-grid">
                        {WORKFLOW_STAGES.map((item) => (
                            <div className="step-card" key={item.step}>
                                <div className="step-num">{String(item.step).padStart(2, '0')}</div>
                                <h4>{item.title}</h4>
                                <p>{item.desc}</p>
                                {item.step < WORKFLOW_STAGES.length && (
                                    <span className="workflow-arrow" aria-hidden="true" />
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ================= 6. FOOTER ================= */}
            <footer className="site-footer" id="contact">
                <div className="footer-grid">
                    <div className="footer-col">
                        <h4>OJR &amp; Internship Management Portal</h4>
                        <p>
                            Pune District Education Association&apos;s (PDEA)
                            <br />
                            <strong>Prof. Ramkrishna More Arts, Commerce &amp; Science College</strong>
                            <br />
                            Sector No. 28, Pradhikaran, Akurdi, Pune – 411044, Maharashtra, India.
                        </p>
                    </div>

                    <div className="footer-col">
                        <h4>Quick Links</h4>
                        <ul className="footer-links">
                            <li><a href="#overview">Portal Overview</a></li>
                            <li><a href="#streams">Academic Streams &amp; Departments</a></li>
                            <li><a href="#recruiters">Our Recruiters</a></li>
                            <li><a href="#workflow">OJT &amp; Recruitment Workflow</a></li>
                        </ul>
                    </div>

                    <div className="footer-col">
                        <h4>Portal Access</h4>
                        <ul className="footer-links">
                            <li>
                                <a href="#Home" onClick={(e) => { e.preventDefault(); openAuth('Student', 'login'); }}>
                                    Student Dashboard Login
                                </a>
                            </li>
                            <li>
                                <a href="#Home" onClick={(e) => { e.preventDefault(); openAuth('Faculty', 'login'); }}>
                                    Faculty Coordinator Login
                                </a>
                            </li>
                            <li>
                                <a href="#Home" onClick={(e) => { e.preventDefault(); openAuth('Company', 'login'); }}>
                                    Recruiter Login
                                </a>
                            </li>
                            <li>
                                <a href="#Home" onClick={(e) => { e.preventDefault(); openAuth('Admin', 'login'); }}>
                                    Admin Login
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div className="footer-col">
                        <h4>College Contact</h4>
                        <p className="footer-contact">
                            Phone:{' '}
                            <a href="tel:+912027650276">020-27650276</a>
                            {' / '}
                            <a href="tel:+912027659740">020-27659740</a>
                            <br />
                            Email:{' '}
                            <a href="mailto:rmacscollege@yahoo.co.in">rmacscollege@yahoo.co.in</a>
                            <br />
                            <a href="https://www.pdearmacs.edu.in/" target="_blank" rel="noopener noreferrer">
                                Official college website
                            </a>
                        </p>
                    </div>
                </div>

                <div className="footer-bottom">
                    © {new Date().getFullYear()} PDEA&apos;s Prof. Ramkrishna More Arts, Commerce &amp; Science College, Akurdi. All Rights Reserved.
                </div>
            </footer>

            {modalRole && (
                <div
                    className="modal-overlay"
                    onClick={(event) => {
                        if (!isAuthSubmitting && event.target === event.currentTarget) {
                            setModalRole(null);
                        }
                    }}
                >
                    <section
                        className={`modal-card${authMode === 'register' ? ' is-register' : ''}`}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="auth-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="auth-modal-heading">
                            <span className="auth-modal-icon">
                                <PortalRoleIcon role={modalRoleLabel} />
                            </span>
                            <div className="auth-modal-title-copy">
                                <span className="auth-modal-eyebrow">PDEA • SECURE PORTAL</span>
                                <h2 id="auth-modal-title">
                                    {modalRoleLabel} {authMode === 'login' ? 'Login' : 'Registration'}
                                </h2>
                            </div>
                            <button
                                ref={modalCloseRef}
                                type="button"
                                className="auth-modal-close"
                                aria-label="Close login dialog"
                                disabled={isAuthSubmitting}
                                onClick={() => setModalRole(null)}
                            >
                                <span aria-hidden="true">×</span>
                            </button>
                        </div>

                        <form className="auth-form" onSubmit={handleSubmit}>
                            {authError && <p className="auth-form-error" role="alert">{authError}</p>}
                            {authSuccess && (
                                <div className="auth-form-success" role="status">
                                    <strong>Registration successful!</strong>
                                    <p>Your account is ready. Sign in below.</p>
                                </div>
                            )}

                            {authMode === 'register' && modalRole === 'Student' && (
                                <div className="register-grid">
                                    {/* Passport Photo Upload */}
                                    <div className="form-field register-field-wide photo-upload-box">
                                        <label htmlFor="auth-photo">Passport Size Photo *</label>
                                        <div className="photo-upload-row">
                                            <div className="photo-preview-circle">
                                                {photoPreview ? (
                                                    <img src={photoPreview} alt="Student preview" />
                                                ) : (
                                                    <span>Photo</span>
                                                )}
                                            </div>
                                            <div className="photo-upload-controls">
                                                <input
                                                    id="auth-photo"
                                                    name="photo"
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    onChange={handlePhotoChange}
                                                    required
                                                />
                                                <small>JPG / PNG / WebP · Max 2 MB</small>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="form-field register-field-wide">
                                        <label htmlFor="auth-full-name">Full Name (As per Marksheet) *</label>
                                        <input
                                            id="auth-full-name"
                                            name="fullName"
                                            type="text"
                                            placeholder="Enter student full name"
                                            autoComplete="name"
                                            required
                                        />
                                    </div>

                                    <div className="form-field">
                                        <label htmlFor="auth-stream">Faculty / Stream *</label>
                                        <select
                                            id="auth-stream"
                                            name="faculty"
                                            value={selectedFaculty}
                                            onChange={(e) => {
                                                setSelectedFaculty(e.target.value);
                                                setSelectedDepartment('');
                                            }}
                                            required
                                        >
                                            <option value="" disabled>Select faculty</option>
                                            <option value="Arts">Arts</option>
                                            <option value="Commerce">Commerce</option>
                                            <option value="Science">Science</option>
                                        </select>
                                    </div>

                                    <div className="form-field">
                                        <label htmlFor="auth-department">Department *</label>
                                        <select
                                            id="auth-department"
                                            name="department"
                                            value={selectedDepartment}
                                            onChange={(e) => setSelectedDepartment(e.target.value)}
                                            disabled={!selectedFaculty}
                                            required
                                        >
                                            <option value="" disabled>Select department</option>
                                            {availableDepartments.map((dept) => (
                                                <option key={dept.name} value={dept.name}>{dept.name}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="form-field">
                                        <label htmlFor="auth-course">Course / Programme *</label>
                                        <select
                                            id="auth-course"
                                            name="course"
                                            defaultValue=""
                                            disabled={!selectedDepartment}
                                            required
                                        >
                                            <option value="" disabled>Select course</option>
                                            {availableCourses.map((course) => (
                                                <option key={course} value={course}>{course}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="form-field">
                                        <label htmlFor="auth-academic-year">Academic Year *</label>
                                        <select id="auth-academic-year" name="academicYear" defaultValue="2026–27" required>
                                            <option value="2026–27">2026–27</option>
                                            <option value="2025–26">2025–26</option>
                                            <option value="2024–25">2024–25</option>
                                            <option value="2023–24">2023–24</option>
                                        </select>
                                    </div>

                                    <div className="form-field">
                                        <label htmlFor="auth-abc-id">ABC ID (APAAR / Academic Bank of Credits) *</label>
                                        <input
                                            id="auth-abc-id"
                                            name="abcId"
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]{12}"
                                            maxLength={12}
                                            placeholder="12-digit ABC ID"
                                            value={abcId}
                                            onChange={(e) => {
                                                setAbcId(e.currentTarget.value.replace(/\D/g, '').slice(0, 12));
                                                setAuthError('');
                                            }}
                                            required
                                        />
                                    </div>

                                    <div className="form-field">
                                        <label htmlFor="auth-aadhar">Aadhaar Number *</label>
                                        <input
                                            id="auth-aadhar"
                                            name="aadharNo"
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]{12}"
                                            maxLength={12}
                                            placeholder="12-digit Aadhaar No."
                                            value={aadharNo}
                                            onChange={(e) => {
                                                setAadharNo(e.currentTarget.value.replace(/\D/g, '').slice(0, 12));
                                                setAuthError('');
                                            }}
                                            required
                                        />
                                    </div>

                                    <div className="form-field">
                                        <label htmlFor="auth-mobile">Mobile Number (WhatsApp) *</label>
                                        <input
                                            id="auth-mobile"
                                            name="phone"
                                            type="tel"
                                            inputMode="numeric"
                                            pattern="[6-9][0-9]{9}"
                                            maxLength={10}
                                            placeholder="10-digit mobile number"
                                            value={mobileNo}
                                            onChange={(e) => {
                                                setMobileNo(e.currentTarget.value.replace(/\D/g, '').slice(0, 10));
                                                setAuthError('');
                                            }}
                                            required
                                        />
                                    </div>

                                    <div className="form-field">
                                        <label htmlFor="auth-email">College / Personal Email *</label>
                                        <input
                                            id="auth-email"
                                            name="email"
                                            type="email"
                                            placeholder="student@rmcollege.edu.in"
                                            autoComplete="email"
                                            required
                                        />
                                    </div>
                                </div>
                            )}

                            {authMode === 'register' && modalRole === 'Company' && (
                                <div className="form-field">
                                    <label htmlFor="auth-company-name">Company / Organization Name</label>
                                    <input
                                        id="auth-company-name"
                                        name="companyName"
                                        type="text"
                                        placeholder="Enter registered company name"
                                        autoComplete="organization"
                                        required
                                    />
                                </div>
                            )}

                            {modalRole === 'Student' ? (
                                <div className="form-field">
                                    <label htmlFor="auth-prn">Student PRN (SPPU 12-Digit) *</label>
                                    <input
                                        id="auth-prn"
                                        name="prn"
                                        type="text"
                                        placeholder="Enter your 12-digit PRN"
                                        autoComplete="username"
                                        inputMode="numeric"
                                        pattern="[0-9]{12}"
                                        minLength={12}
                                        maxLength={12}
                                        title="PRN must contain exactly 12 digits."
                                        value={studentPrn}
                                        onChange={(event) => {
                                            setStudentPrn(event.currentTarget.value.replace(/\D/g, '').slice(0, 12));
                                            setAuthError('');
                                        }}
                                        onInvalid={() => setAuthError('PRN must contain exactly 12 digits.')}
                                        required
                                    />
                                </div>
                            ) : (
                                <div className="form-field">
                                    <label htmlFor="auth-email">Official Email ID</label>
                                    <input
                                        id="auth-email"
                                        name="email"
                                        type="email"
                                        placeholder={`${modalRoleLabel.toLowerCase()}@rmcollege.edu.in`}
                                        autoComplete="email"
                                        required
                                    />
                                </div>
                            )}

                            <div className={authMode === 'register' ? 'register-grid' : ''}>
                                <div className="form-field">
                                    <label htmlFor="auth-password">Password *</label>
                                    <input
                                        id="auth-password"
                                        name="password"
                                        type="password"
                                        minLength={6}
                                        placeholder="Min 6 characters"
                                        autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                                        required
                                    />
                                </div>

                                {authMode === 'register' && (
                                    <div className="form-field">
                                        <label htmlFor="auth-confirm-password">Confirm Password *</label>
                                        <input
                                            id="auth-confirm-password"
                                            name="confirmPassword"
                                            type="password"
                                            minLength={6}
                                            placeholder="Re-enter password"
                                            autoComplete="new-password"
                                            required
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="auth-form-actions">
                                {(modalRole === 'Student' || modalRole === 'Company') ? (
                                    <button
                                        type="button"
                                        className="auth-mode-toggle"
                                        disabled={isAuthSubmitting}
                                        onClick={() => {
                                            setAuthMode(authMode === 'login' ? 'register' : 'login');
                                            setAuthError('');
                                            setAuthSuccess('');
                                        }}
                                    >
                                        {authMode === 'login' ? 'New user? Register here' : 'Already registered? Login'}
                                    </button>
                                ) : <span />}

                                <div className="auth-form-buttons">
                                    <button
                                        type="button"
                                        className="btn btn-outline"
                                        disabled={isAuthSubmitting}
                                        onClick={() => setModalRole(null)}
                                    >
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn btn-primary" disabled={isAuthSubmitting}>
                                        {isAuthSubmitting
                                            ? (authMode === 'login' ? 'Signing in...' : 'Creating account...')
                                            : (authMode === 'login' ? 'Sign in' : 'Create account')}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </section>
                </div>
            )}

            {/* ================= OJT GUIDELINES / DOCUMENTS MODAL ================= */}
            {activeOjtModal && (
                <div
                    className="modal-overlay"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) {
                            setActiveOjtModal(null);
                        }
                    }}
                >
                    <section
                        className={`modal-card ojt-modal-card${activeOjtModal === 'guidelines' ? ' is-guidelines' : ''}`}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="ojt-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="auth-modal-heading ojt-modal-heading">
                            {activeOjtModal === 'guidelines' && (
                                <span className="auth-modal-icon ojt-modal-icon" aria-hidden="true">
                                    <svg className="portal-role-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                        <polyline points="14 2 14 8 20 8" />
                                        <line x1="8" y1="13" x2="16" y2="13" />
                                        <line x1="8" y1="17" x2="13" y2="17" />
                                    </svg>
                                </span>
                            )}
                            <div className="auth-modal-title-copy">
                                <span className="auth-modal-eyebrow">
                                    {activeOjtModal === 'guidelines' ? 'PDEA • OJT GUIDELINES' : 'PDEA • OJT DOCUMENTS'}
                                </span>
                                <h2 id="ojt-modal-title">
                                    {activeOjtModal === 'guidelines' ? 'OJT Guidelines' : 'OJT Documents'}
                                </h2>
                              
                            </div>
                            <button
                                ref={ojtModalCloseRef}
                                type="button"
                                className="auth-modal-close"
                                aria-label="Close OJT dialog"
                                onClick={() => setActiveOjtModal(null)}
                            >
                                <span aria-hidden="true">×</span>
                            </button>
                        </div>

                        {activeOjtModal === 'guidelines' ? (
                            <div className="ojt-guidelines-body">
                                <a
                                    href={OJT_GUIDELINE_URL}
                                    download={OJT_GUIDELINE_FILE}
                                    className="btn btn-primary ojt-guideline-download"
                                >
                                    Download PDF
                                </a>
                                <div className="ojt-pdf-viewer-wrap">
                                    <iframe
                                        className="ojt-pdf-viewer"
                                        src={OJT_GUIDELINE_PREVIEW_URL}
                                        title={OJT_GUIDELINE_FILE}
                                    />
                                </div>
                            </div>
                        ) : (
                            <ol className="ojt-documents-list">
                                {OJT_DOCUMENTS.map((fileName, index) => {
                                    const docUrl = getOjtDocumentUrl(fileName);
                                    return (
                                        <li key={fileName} className="ojt-document-item">
                                            <span className="ojt-document-index" aria-hidden="true">
                                                {String(index + 1).padStart(2, '0')}
                                            </span>
                                            <div className="ojt-document-info">
                                                <a
                                                    href={docUrl}
                                                    download={fileName}
                                                    className="ojt-document-title"
                                                >
                                                    {fileName}
                                                </a>
                                            </div>
                                            <a
                                                href={docUrl}
                                                download={fileName}
                                                className="btn btn-outline ojt-document-action"
                                                aria-label={`Download ${fileName}`}
                                            >
                                                Download
                                            </a>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}