import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';

test('renders the landing page with a campus photo background', () => {
  const { container } = render(<App />);
  expect(screen.getByRole('heading', { name: /one integrated platform for internships & campus placements/i })).toBeInTheDocument();
  expect(screen.getByAltText('PDEA Pune Logo').getAttribute('src')).toBe(`${process.env.PUBLIC_URL}/Image/logo.jpg`);
  expect(screen.getByAltText('Prof. Ramkrishna More College emblem').getAttribute('src')).toBe(`${process.env.PUBLIC_URL}/Image/clg-logo.jpg`);
  expect(screen.getByText('OJR & Internship Portal')).toBeInTheDocument();
  expect(screen.getByText('Prof. Ramkrishna More College, Akurdi')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Opportunities' })).toHaveAttribute('href', '#opportunities');
  expect(document.getElementById('opportunities')).toBeInTheDocument();
  const campusImage = document.querySelector('.hero-background-image');
  expect(campusImage).toHaveAttribute(
    'src',
    `${process.env.PUBLIC_URL}/Image/job_fair_hero.jpg`
  );
  expect(campusImage).toHaveAttribute('alt', '');
  expect(document.querySelectorAll('.hero-background-image')).toHaveLength(3);
  expect(screen.getAllByRole('button', { name: /show campus photo/i })).toHaveLength(3);
  const campusVideo = container.querySelector('.campus-video');
  expect(campusVideo).toHaveAttribute('data-src', `${process.env.PUBLIC_URL}/Image/IMG_0769+(2).mp4`);
  expect(campusVideo).toHaveAttribute('poster', `${process.env.PUBLIC_URL}/Image/job_fair_hero3_optimized.jpg`);
  expect(campusVideo).toHaveAttribute('autoplay');
  expect(campusVideo.muted).toBe(true);
  expect(campusVideo).toHaveAttribute('controls');
  expect(campusVideo).toHaveAttribute('playsinline');
  expect(campusVideo).toHaveAttribute('preload', 'none');
});

test('cycles campus photos and updates the active indicator', () => {
  jest.useFakeTimers();
  const { container, unmount } = render(<App />);

  try {
    const photos = container.querySelectorAll('.hero-background-image');
    const indicators = screen.getAllByRole('button', { name: /show campus photo/i });
    expect(photos[0]).toHaveClass('is-active');
    expect(photos[1]).not.toHaveClass('is-active');
    expect(indicators[0]).toHaveAttribute('aria-pressed', 'true');

    act(() => {
      jest.advanceTimersByTime(8000);
    });

    expect(photos[0]).not.toHaveClass('is-active');
    expect(photos[1]).toHaveClass('is-active');
    expect(indicators[1]).toHaveAttribute('aria-pressed', 'true');

    act(() => {
      jest.advanceTimersByTime(8000);
    });

    expect(photos[1]).not.toHaveClass('is-active');
    expect(photos[2]).toHaveClass('is-active');
    expect(indicators[2]).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(indicators[0]);
    expect(photos[0]).toHaveClass('is-active');
    expect(indicators[0]).toHaveAttribute('aria-pressed', 'true');
  } finally {
    unmount();
    jest.useRealTimers();
  }
});

test('renders the requested institutional hero highlights and portal metrics', () => {
  render(<App />);

  expect(screen.getByText('NEP-2020 OJT & TRAINING & PLACEMENT CELL • AUTONOMOUS (SPPU)')).toBeInTheDocument();
  expect(document.querySelector('.hero-description')).toHaveTextContent(
    /Official centralized recruitment and On-Job Training \(OJT\) portal of PDEA's Prof\. Ramkrishna More/
  );
  expect(screen.getByText('NEP-2020 OJT Structure')).toBeInTheDocument();
  expect(screen.getByText('4-Credit UG OJT (Sem VI / VIII) & 6-Month PG Industrial Training')).toBeInTheDocument();
  expect(screen.getByText('30+ Campus Recruiters')).toBeInTheDocument();
  expect(screen.getByText('TCS, Infosys, Capgemini, Cognizant, Accenture, Tata Motors & more')).toBeInTheDocument();
  expect(screen.getByText("NAAC 'A+' (CGPA 3.46)")).toBeInTheDocument();
  expect(screen.getByText('Affiliated to Savitribai Phule Pune University (Est. 1992)')).toBeInTheDocument();

  ['5 Streams', '25+ Departments', '4 Portal Roles', '10-Stage OJT Flow'].forEach((metric) => {
    expect(screen.getByRole('heading', { name: metric })).toBeInTheDocument();
  });
  expect(screen.getByText('Arts, Commerce, Science, B.Voc & YCMOU')).toBeInTheDocument();
  expect(screen.getByText('UG, PG, Honours & Add-On Programmes')).toBeInTheDocument();
  expect(screen.getByText('Student, Faculty, Company & Placement Cell')).toBeInTheDocument();
  expect(screen.getByText('Verified Applications, Interviews & Certificates')).toBeInTheDocument();
  const coordinatorFooter = screen.getByText(/Training & Placement Coordinator:/).closest('.matrix-footer');
  expect(coordinatorFooter).toHaveTextContent('Training & Placement Coordinator:');
  expect(coordinatorFooter).toHaveTextContent('Dr. S. T. Jagtap • Akurdi, Pune');
  expect(screen.queryByRole('button', { name: 'Register as Student' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Hire From Campus' })).not.toBeInTheDocument();
});

test('connects each workflow step to the next with an arrow', () => {
  const { container } = render(<App />);
  const steps = Array.from(container.querySelectorAll('.workflow-grid .step-card'));

  expect(steps).toHaveLength(10);
  steps.slice(0, -1).forEach((step) => {
    expect(step.querySelector('.workflow-arrow')).toHaveAttribute('aria-hidden', 'true');
  });
  expect(steps[steps.length - 1].querySelector('.workflow-arrow')).not.toBeInTheDocument();
});

test('shows verified college contact details and working footer section links', () => {
  const { container } = render(<App />);
  const footer = within(container.querySelector('.site-footer'));

  expect(footer.getByRole('link', { name: '020-27650276' })).toHaveAttribute('href', 'tel:+912027650276');
  expect(footer.getByRole('link', { name: '020-27659740' })).toHaveAttribute('href', 'tel:+912027659740');
  expect(footer.getByRole('link', { name: 'rmacscollege@yahoo.co.in' })).toHaveAttribute(
    'href',
    'mailto:rmacscollege@yahoo.co.in'
  );
  expect(footer.getByRole('link', { name: 'Official college website' })).toHaveAttribute(
    'href',
    'https://www.pdearmacs.edu.in/'
  );
  expect(footer.getByRole('link', { name: 'Our Recruiters' })).toHaveAttribute('href', '#recruiters');
  expect(footer.queryByText(/placement@rmcollege\.edu\.in|Office Hours|Role-Based Modules/)).not.toBeInTheDocument();
});

test('opens Student Login from its own navbar button', () => {
  const { container } = render(<App />);
  const studentButton = within(container.querySelector('.nav-actions')).getByRole('button', { name: 'Student Login' });

  fireEvent.click(studentButton);

  const modal = within(container.querySelector('.modal-card'));
  expect(modal.getByRole('heading', { name: 'Student Login' })).toBeInTheDocument();
  expect(container.querySelector('.modal-card')).toHaveAttribute('aria-modal', 'true');
  expect(modal.getByRole('button', { name: 'Close login dialog' })).toBeInTheDocument();
  ['Student', 'Faculty', 'Company', 'Admin'].forEach((role) => {
    expect(modal.queryByRole('button', { name: role, exact: true })).not.toBeInTheDocument();
  });
});

test('student login opens the PRN-specific dashboard with searchable opportunities', async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      id: 'student-riya',
      fullName: 'Riya Patil',
      email: 'riya@example.edu',
      prn: '202612345678',
      faculty: 'Arts',
      department: 'Department of English',
      course: 'B.A. (3/4-Yr Hons)',
    }),
  });
  const { container } = render(<App />);
  const studentButton = within(container.querySelector('.nav-actions')).getByRole('button', { name: 'Student Login' });

  try {
    fireEvent.click(studentButton);
    fireEvent.change(screen.getByLabelText('Student PRN'), { target: { value: '202612345678' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
    fireEvent.submit(container.querySelector('.auth-form'));

    expect(await screen.findByRole('heading', { name: 'Welcome back, Riya' })).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/api/students/202612345678'));
    fireEvent.click(screen.getByRole('button', { name: /My Applications/ }));
    expect(screen.getByText('No applications in this stage')).toBeInTheDocument();
    expect(screen.queryByText('APP-101')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Dashboard/ }));

    const openMenuButton = screen.getByRole('button', { name: 'Open student navigation' });
    fireEvent.click(openMenuButton);
    expect(screen.getByRole('button', { name: 'Close student navigation' })).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelector('.student-side-nav')).toHaveClass('is-open');
    fireEvent.click(screen.getByRole('button', { name: /Available Internships/ }));
    expect(screen.getByRole('button', { name: 'Open student navigation' })).toHaveAttribute('aria-expanded', 'false');
    fireEvent.change(screen.getByRole('textbox', { name: 'Search opportunities' }), { target: { value: 'writing' } });
    expect(screen.getByRole('heading', { name: 'Content & Research Intern' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Web Development Intern' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Apply now' }));
    expect(screen.getByText('Please complete your personal/academic profile and upload your resume before applying.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'My personal & academic profile' })).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('PRN / Roll number')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Faculty')).toBeDisabled();
    expect(screen.getByLabelText('Department')).toBeDisabled();
    expect(screen.getByLabelText('Course / programme')).toBeDisabled();
  } finally {
    if (originalFetch) {
      global.fetch = originalFetch;
    } else {
      delete global.fetch;
    }
  }
});

test('new student registration saves the profile and opens the login popup with success feedback', async () => {
  const originalFetch = global.fetch;
  const registeredProfiles = [];
  global.fetch = jest.fn((url, options = {}) => {
    if (url.endsWith('/api/students/202600000002')) {
      return Promise.resolve({ ok: false, status: 404 });
    }
    if (url.endsWith('/api/students/profile') && options.method === 'POST') {
      const profile = { id: 'new-student-record', ...JSON.parse(options.body) };
      registeredProfiles.push(profile);
      return Promise.resolve({ ok: true, json: async () => profile });
    }
    return Promise.resolve({ ok: false, status: 404, json: async () => ({ error: 'Not found' }) });
  });
  const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
  const { container } = render(<App />);

  try {
    fireEvent.click(within(container.querySelector('.nav-actions')).getByRole('button', { name: 'Student Login' }));
    fireEvent.click(screen.getByRole('button', { name: 'New user? Register here' }));
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Maya Newstudent' } });
    fireEvent.change(screen.getByLabelText('Select Faculty / Stream'), { target: { value: 'Science' } });
    fireEvent.change(screen.getByLabelText('College Email'), { target: { value: 'maya@example.edu' } });
    fireEvent.change(screen.getByLabelText('Student PRN'), { target: { value: '202600000002' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
    fireEvent.submit(container.querySelector('.auth-form'));

    expect(await screen.findByText('Registration successful!')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Student Login' })).toBeInTheDocument();
    expect(screen.getByLabelText('Student PRN')).toHaveValue('202600000002');
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.queryByText(/Loading the stored record/)).not.toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
    expect(registeredProfiles).toHaveLength(1);
    expect(registeredProfiles[0]).toMatchObject({
      fullName: 'Maya Newstudent',
      email: 'maya@example.edu',
      prn: '202600000002',
      faculty: 'Science',
      verified: false,
    });
  } finally {
    alertSpy.mockRestore();
    if (originalFetch) {
      global.fetch = originalFetch;
    } else {
      delete global.fetch;
    }
  }
});

test('rejects a student PRN that is not exactly 12 digits', () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn();
  const { container } = render(<App />);

  try {
    fireEvent.click(within(container.querySelector('.nav-actions')).getByRole('button', { name: 'Student Login' }));
    const prnInput = screen.getByLabelText('Student PRN');
    expect(prnInput).toHaveAttribute('inputmode', 'numeric');
    expect(prnInput).toHaveAttribute('pattern', '[0-9]{12}');
    expect(prnInput).toHaveAttribute('maxlength', '12');
    fireEvent.change(prnInput, { target: { value: '1234' } });
    fireEvent.submit(container.querySelector('.auth-form'));

    expect(screen.getByRole('alert')).toHaveTextContent('PRN must contain exactly 12 digits.');
    expect(global.fetch).not.toHaveBeenCalled();
  } finally {
    if (originalFetch) {
      global.fetch = originalFetch;
    } else {
      delete global.fetch;
    }
  }
});

test('duplicate student registration switches to login and does not open a dashboard', async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ prn: '202600000003', fullName: 'Existing Student' }),
  });
  const { container } = render(<App />);

  try {
    fireEvent.click(within(container.querySelector('.nav-actions')).getByRole('button', { name: 'Student Login' }));
    fireEvent.click(screen.getByRole('button', { name: 'New user? Register here' }));
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'New Student' } });
    fireEvent.change(screen.getByLabelText('Select Faculty / Stream'), { target: { value: 'Science' } });
    fireEvent.change(screen.getByLabelText('College Email'), { target: { value: 'new@example.edu' } });
    fireEvent.change(screen.getByLabelText('Student PRN'), { target: { value: '202600000003' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
    fireEvent.submit(container.querySelector('.auth-form'));

    expect(await screen.findByRole('alert')).toHaveTextContent('This PRN is already registered. Please sign in instead.');
    expect(screen.getByRole('heading', { name: 'Student Login' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Student Login' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Welcome back, Existing' })).not.toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  } finally {
    if (originalFetch) {
      global.fetch = originalFetch;
    } else {
      delete global.fetch;
    }
  }
});

test('shows a login error when no record exists for a student PRN', async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({
    ok: false,
    status: 404,
    json: async () => ({ error: 'Student profile not found' }),
  });
  const { container } = render(<App />);

  try {
    fireEvent.click(within(container.querySelector('.nav-actions')).getByRole('button', { name: 'Student Login' }));
    fireEvent.change(screen.getByLabelText('Student PRN'), { target: { value: '202600000404' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
    fireEvent.submit(container.querySelector('.auth-form'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Student profile not found');
    expect(screen.queryByText('Ananya Kulkarni')).not.toBeInTheDocument();
  } finally {
    if (originalFetch) {
      global.fetch = originalFetch;
    } else {
      delete global.fetch;
    }
  }
});

test('shows a success popup instead of an inline notice after saving the profile', async () => {
  const originalFetch = global.fetch;
  const savedProfile = {
    id: 'student-riya',
    fullName: 'Riya Patil',
    email: 'riya@example.edu',
    prn: '202612345678',
    phone: '9876543210',
    faculty: 'Arts',
    department: 'Department of English',
    course: 'B.A. (3/4-Yr Hons)',
    academicYear: '2026–27',
    cgpa: '8.7',
    skills: 'Writing',
  };
  global.fetch = jest.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => savedProfile })
    .mockResolvedValueOnce({ ok: true, json: async () => savedProfile })
    .mockResolvedValueOnce({ ok: true, json: async () => savedProfile });
  const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
  const { container } = render(<App />);

  try {
    fireEvent.click(within(container.querySelector('.nav-actions')).getByRole('button', { name: 'Student Login' }));
    fireEvent.change(screen.getByLabelText('Student PRN'), { target: { value: '202612345678' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
    fireEvent.submit(container.querySelector('.auth-form'));
    await screen.findByRole('heading', { name: 'Welcome back, Riya' });
    fireEvent.click(screen.getByRole('button', { name: 'My profile' }));
    fireEvent.submit(container.querySelector('.student-profile-form'));

    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Profile saved successfully!'));
    expect(screen.queryByText(/Profile saved to MongoDB/)).not.toBeInTheDocument();
  } finally {
    alertSpy.mockRestore();
    if (originalFetch) {
      global.fetch = originalFetch;
    } else {
      delete global.fetch;
    }
  }
});

test('faculty loads database students and saves verification for the student dashboard', async () => {
  const originalFetch = global.fetch;
  const studentRecord = {
    id: 'STU-001',
    _id: 'mongo-student-001',
    fullName: 'Genuine Student',
    email: 'genuine.student@example.edu',
    prn: '202600000999',
    phone: '9876543210',
    faculty: 'Science',
    department: 'Department of B.C.A. & M.C.A. (Science)',
    course: 'B.Sc. Computer Science',
    academicYear: '2026–27',
    cgpa: '8.2',
    skills: 'Python, Research',
    resume: 'genuine-student-resume.pdf',
    verified: false,
    verificationNote: 'Pending faculty review',
  };
  global.fetch = jest.fn((url, options = {}) => {
    if (url.endsWith('/api/STUDENTS')) {
      return Promise.resolve({ ok: true, json: async () => [{ ...studentRecord }] });
    }
    if (url.endsWith('/api/students/profile') && options.method === 'POST') {
      Object.assign(studentRecord, JSON.parse(options.body));
      return Promise.resolve({ ok: true, json: async () => ({ ...studentRecord }) });
    }
    if (url.endsWith('/api/students/login') && options.method === 'POST') {
      return Promise.resolve({ ok: true, json: async () => ({ ...studentRecord }) });
    }
    if (url.endsWith('/api/students/202600000999')) {
      return Promise.resolve({ ok: true, json: async () => ({ ...studentRecord }) });
    }
    return Promise.resolve({ ok: false, status: 404, json: async () => ({ error: 'Not found' }) });
  });
  const { container } = render(<App />);

  try {
    const loginTrigger = screen.getByRole('button', { name: /^Other Logins/ });
    fireEvent.click(loginTrigger);
    fireEvent.click(within(container.querySelector('#portal-login-menu')).getByRole('button', { name: /Faculty/ }));
    fireEvent.change(screen.getByLabelText('Official Email ID'), { target: { value: 'faculty.science@example.edu' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
    fireEvent.submit(container.querySelector('.auth-form'));

    expect(await screen.findByRole('heading', { name: 'Welcome, Dr. S. T. Jagtap' })).toBeInTheDocument();
    expect(screen.getByText('Department scope · Department of Computer Science')).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalledWith('http://localhost:5000/api/students/');
    expect(global.fetch).toHaveBeenCalledWith('http://localhost:5000/api/STUDENTS');

    fireEvent.click(screen.getByRole('button', { name: 'Open faculty navigation' }));
    expect(screen.getByRole('button', { name: 'Close faculty navigation' })).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Student List/ }));
    expect(screen.getByRole('button', { name: 'Open faculty navigation' })).toHaveAttribute('aria-expanded', 'false');
    expect(await screen.findByText('Genuine Student')).toBeInTheDocument();
    expect(screen.queryByText('Ananya Kulkarni')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Verify & view details/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Verify details' }));
    expect(await screen.findByText("Genuine Student's profile marked as verified.")).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:5000/api/students/profile',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"verified":true'),
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    fireEvent.click(within(container.querySelector('.nav-actions')).getByRole('button', { name: 'Student Login' }));
    fireEvent.change(screen.getByLabelText('Student PRN'), { target: { value: '202600000999' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
    fireEvent.submit(container.querySelector('.auth-form'));

    expect(await screen.findByRole('heading', { name: 'Welcome back, Genuine' })).toBeInTheDocument();
    expect(screen.getByText('Verified by faculty')).toBeInTheDocument();
  } finally {
    if (originalFetch) {
      global.fetch = originalFetch;
    } else {
      delete global.fetch;
    }
  }
});

test('recruiter login can complete its profile, post a vacancy, and schedule an interview', () => {
  const { container } = render(<App />);
  const loginTrigger = screen.getByRole('button', { name: /^Other Logins/ });

  fireEvent.click(loginTrigger);
  fireEvent.click(within(container.querySelector('#portal-login-menu')).getByRole('button', { name: /Recruiter/ }));
  fireEvent.change(screen.getByLabelText('Official Email ID'), { target: { value: 'recruiter@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
  fireEvent.submit(container.querySelector('.auth-form'));

  expect(screen.getByRole('heading', { name: 'Company profile' })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Contact person'), { target: { value: 'Rohan Mehta' } });
  fireEvent.change(screen.getByLabelText('Contact number'), { target: { value: '9876543210' } });
  fireEvent.change(screen.getByLabelText('Industry'), { target: { value: 'Information Technology' } });
  fireEvent.change(screen.getByLabelText('Organization overview'), { target: { value: 'Demo software organization.' } });
  fireEvent.submit(container.querySelector('.company-panel'));

  fireEvent.click(screen.getByRole('button', { name: /Post Internship/ }));
  fireEvent.change(screen.getByLabelText('Position title'), { target: { value: 'QA Engineering Intern' } });
  fireEvent.change(screen.getByLabelText('Eligible department'), { target: { value: 'Department of Computer Science' } });
  fireEvent.change(screen.getByLabelText('Qualification / eligibility'), { target: { value: 'B.Sc. Computer Science' } });
  fireEvent.change(screen.getByLabelText('Required skills'), { target: { value: 'Testing, JavaScript' } });
  fireEvent.change(screen.getByLabelText('Duration'), { target: { value: '3 months' } });
  fireEvent.change(screen.getByLabelText('Stipend'), { target: { value: '₹10,000 / month' } });
  fireEvent.change(screen.getByLabelText('Work location'), { target: { value: 'Pune · Hybrid' } });
  fireEvent.change(screen.getByLabelText('Application deadline'), { target: { value: '2027-01-30' } });
  fireEvent.submit(container.querySelector('.company-vacancy-fields').closest('form'));
  expect(screen.getByRole('heading', { name: 'Manage vacancies' })).toBeInTheDocument();
  expect(screen.getByText('QA Engineering Intern')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /View Applicants/ }));
  fireEvent.click(screen.getAllByRole('button', { name: 'Review' })[0]);
  fireEvent.change(screen.getByLabelText('Interview date and time for Ananya Kulkarni'), { target: { value: '2027-01-20T14:00' } });
  fireEvent.change(screen.getByLabelText('Interview details for Ananya Kulkarni'), { target: { value: 'Pune office, meeting room 2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Schedule interview' }));
  expect(screen.getByText('Interview details saved for Ananya Kulkarni in this demo.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Interview Schedule/ }));
  expect(screen.getByRole('heading', { name: 'Interview schedule' })).toBeInTheDocument();
});

test('company registration stays pending admin verification until approval', () => {
  const { container } = render(<App />);
  const loginTrigger = screen.getByRole('button', { name: /^Other Logins/ });

  fireEvent.click(loginTrigger);
  fireEvent.click(within(container.querySelector('#portal-login-menu')).getByRole('button', { name: /Recruiter/ }));
  fireEvent.click(screen.getByRole('button', { name: 'New user? Register here' }));
  fireEvent.change(screen.getByLabelText('Company / Organization Name'), { target: { value: 'Example Technologies' } });
  fireEvent.change(screen.getByLabelText('Official Email ID'), { target: { value: 'hr@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
  fireEvent.submit(container.querySelector('.auth-form'));

  expect(screen.getByText('Pending admin review')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Awaiting admin verification');
  fireEvent.click(screen.getByRole('button', { name: /Post Job/ }));
  expect(screen.getByText('Vacancies can be published after the company account is approved.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Publish job' })).not.toBeInTheDocument();
});

test('admin login can review registrations, moderate postings, and publish updates', () => {
  const { container } = render(<App />);
  const loginTrigger = screen.getByRole('button', { name: /^Other Logins/ });

  fireEvent.click(loginTrigger);
  fireEvent.click(within(container.querySelector('#portal-login-menu')).getByRole('button', { name: /Admin/ }));
  fireEvent.change(screen.getByLabelText('Official Email ID'), { target: { value: 'admin@example.edu' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-password' } });
  fireEvent.submit(container.querySelector('.auth-form'));

  expect(screen.getByRole('heading', { name: 'Welcome, admin' })).toBeInTheDocument();
  ['Total Students', 'Total Faculty', 'Registered Companies', 'Total Internships', 'Total Job Opportunities', 'Total Applications', 'Students Placed', 'Internships Completed'].forEach((metric) => {
    expect(screen.getByText(metric)).toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole('button', { name: 'Open admin navigation' }));
  expect(screen.getByRole('button', { name: 'Close admin navigation' })).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('button', { name: /Company Approvals/ }));
  expect(screen.getByRole('button', { name: 'Open admin navigation' })).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(screen.getAllByRole('button', { name: 'Approve company' })[0]);
  expect(screen.getByText('Northstar Technologies registration marked approved in this demo.')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Opportunity Review/ }));
  fireEvent.click(screen.getAllByRole('button', { name: 'Reject' })[0]);
  expect(screen.getByText('Software Engineering Intern marked rejected in this demo.')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Departments & Courses/ }));
  const courseInput = screen.getByLabelText('Add course to Department of English');
  fireEvent.change(courseInput, { target: { value: 'Certificate in Editing' } });
  fireEvent.click(within(courseInput.closest('.admin-department-card')).getByRole('button', { name: 'Add' }));
  expect(screen.getByText('Certificate in Editing')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Announcements/ }));
  fireEvent.change(screen.getByLabelText('Announcement title'), { target: { value: 'Recruitment orientation' } });
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Orientation is scheduled for next week.' } });
  fireEvent.submit(container.querySelector('.admin-announcement-form'));
  expect(screen.getByRole('heading', { name: 'Recruitment orientation' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Portal Settings/ }));
  const studentAccess = screen.getByRole('switch', { name: 'Student portal access' });
  fireEvent.click(studentAccess);
  expect(screen.getByRole('switch', { name: 'Student portal access' })).toHaveAttribute('aria-checked', 'false');
});

test.each([
  ['Faculty', 'Faculty Login'],
  ['Recruiter', 'Recruiter Login'],
  ['Admin', 'Admin Login'],
])('opens the %s modal from the login menu', (optionName, modalTitle) => {
  const { container } = render(<App />);
  const loginTrigger = screen.getByRole('button', { name: /^Other Logins/ });

  fireEvent.click(loginTrigger);
  expect(loginTrigger).toHaveAttribute('aria-expanded', 'true');
  const loginMenu = within(container.querySelector('#portal-login-menu'));
  expect(loginMenu.getAllByRole('button')).toHaveLength(3);
  expect(loginMenu.getByText('Select the portal that matches your role.')).toBeInTheDocument();
  expect(loginMenu.getByText('Manage opportunities and applicants')).toBeInTheDocument();
  expect(loginMenu.queryByRole('button', { name: /Student Login/ })).not.toBeInTheDocument();
  fireEvent.click(loginMenu.getByRole('button', { name: new RegExp(optionName) }));

  const modal = within(container.querySelector('.modal-card'));
  expect(modal.getByRole('heading', { name: modalTitle })).toBeInTheDocument();
  ['Student', 'Faculty', 'Company', 'Admin'].forEach((role) => {
    expect(modal.queryByRole('button', { name: role, exact: true })).not.toBeInTheDocument();
  });
  expect(loginTrigger).toHaveAttribute('aria-expanded', 'false');
});

test('closes the active login dialog with Escape and its close button', () => {
  const { container } = render(<App />);
  const loginTrigger = screen.getByRole('button', { name: /^Other Logins/ });

  fireEvent.click(loginTrigger);
  fireEvent.click(within(container.querySelector('#portal-login-menu')).getByRole('button', { name: /Faculty/ }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  fireEvent.click(loginTrigger);
  fireEvent.click(within(container.querySelector('#portal-login-menu')).getByRole('button', { name: /Admin/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Close login dialog' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('opens the login menu on hover and closes it when the pointer leaves', () => {
  const { container } = render(<App />);
  const loginMenu = container.querySelector('.login-dropdown');
  const loginTrigger = screen.getByRole('button', { name: /^Other Logins/ });

  fireEvent.mouseEnter(loginMenu);
  expect(loginTrigger).toHaveAttribute('aria-expanded', 'true');
  fireEvent.mouseLeave(loginMenu);
  expect(loginTrigger).toHaveAttribute('aria-expanded', 'false');
});

test('keeps a click-open login menu visible until dismissed', () => {
  const { container } = render(<App />);
  const loginMenu = container.querySelector('.login-dropdown');
  const loginTrigger = screen.getByRole('button', { name: /^Other Logins/ });

  fireEvent.click(loginTrigger);
  fireEvent.mouseLeave(loginMenu);
  expect(loginTrigger).toHaveAttribute('aria-expanded', 'true');

  fireEvent.pointerDown(document.body);
  expect(loginTrigger).toHaveAttribute('aria-expanded', 'false');
});
