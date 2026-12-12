import { useState } from 'react';
import LandingPage from './Landing_page/landing_page';
import StudentLogin from './Student_login/student_login';
import FacultyLogin from './Faculty_login/faculty_login';
import CompanyLogin from './Company_login/company_login';
import AdminLogin from './Admin_login/admin_login';
import API_BASE_URL from './api';

function App() {
  const [studentProfile, setStudentProfile] = useState(null);
  const [facultyProfile, setFacultyProfile] = useState(null);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);

  const handleLoginSuccess = async (role, profile, authMode) => {
    if (role === 'Student') {
      const normalizedPrn = String(profile?.prn || '').trim().toUpperCase();
      const response = await fetch(`${API_BASE_URL}/api/students/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prn: normalizedPrn,
          password: profile?.password || '',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Student login failed.');
      }
      setStudentProfile({
        ...data,
        prn: normalizedPrn,
        authMode,
      });
      return;
    }

    if (role === 'Faculty') {
      setFacultyProfile(profile || {});
      return;
    }

    if (role === 'Company') {
      setCompanyProfile({
        ...profile,
        approvalStatus: authMode === 'register' ? 'Pending admin verification' : 'Approved',
      });
      return;
    }

    if (role === 'Admin') {
      setAdminProfile(profile || {});
      return;
    }

    window.alert(`Authenticated into ${role} Dashboard!`);
  };

  const handleStudentRegistration = async (profile) => {
    const normalizedPrn = String(profile.prn || '').trim().toUpperCase();
    const lookupResponse = await fetch(
      `${API_BASE_URL}/api/students/${encodeURIComponent(normalizedPrn)}`
    );
    if (lookupResponse.ok) {
      return { alreadyRegistered: true };
    }
    if (lookupResponse.status !== 404) {
      const error = await lookupResponse.json();
      throw new Error(error.error || `Student records could not be checked (HTTP ${lookupResponse.status}).`);
    }

    const response = await fetch(`${API_BASE_URL}/api/students/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...profile,
        prn: normalizedPrn,
        verified: false,
        verificationNote: 'Complete your profile and submit it for faculty verification.',
      }),
    });
    const savedProfile = await response.json();
    if (!response.ok) {
      throw new Error(savedProfile.error || `Student registration failed (HTTP ${response.status}).`);
    }
    if (!savedProfile || savedProfile.prn !== normalizedPrn) {
      throw new Error('The student registration could not be confirmed by the server.');
    }
    return { alreadyRegistered: false };
  };

  if (studentProfile) {
    return <StudentLogin initialProfile={studentProfile} onLogout={() => setStudentProfile(null)} />;
  }

  if (facultyProfile) {
    return <FacultyLogin initialProfile={facultyProfile} onLogout={() => setFacultyProfile(null)} />;
  }

  if (companyProfile) {
    return <CompanyLogin initialProfile={companyProfile} onLogout={() => setCompanyProfile(null)} />;
  }

  if (adminProfile) {
    return <AdminLogin initialProfile={adminProfile} onLogout={() => setAdminProfile(null)} />;
  }

  return (
    <LandingPage
      onLoginSuccess={handleLoginSuccess}
      onStudentRegister={handleStudentRegistration}
    />
  );
}

export default App;