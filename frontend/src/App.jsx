import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import AdminDashboard from './pages/Dashboards/Admin/AdminDashboard';
import RecruiterDashboard from './pages/Dashboards/Recruiter/RecruiterDashboard';
import CandidateDashboard from './pages/Dashboards/Candidate/CandidateDashboard';
import ResumeScanner from './pages/Dashboards/Candidate/ResumeScanner';
import LMSHome from './pages/LMS/LMSHome';
import CourseView from './pages/LMS/CourseView';
import CourseBuilder from './pages/LMS/CourseBuilder';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center sticky top-0 z-40">
          <div className="flex items-center gap-8">
            <Link to="/" className="text-2xl font-bold text-primary-600 tracking-tight">ATS System</Link>
            {user && (
              <div className="hidden md:flex items-center gap-6">
                <Link to="/" className="text-slate-600 hover:text-primary-600 font-semibold text-sm transition-colors">Dashboard</Link>
                {(user.role === 'candidate' || user.role === 'recruiter') && (
                  <Link to="/resume-scanner" className="text-slate-600 hover:text-primary-600 font-semibold text-sm transition-colors">Resume Scanner</Link>
                )}
                <Link to="/lms" className="text-slate-600 hover:text-primary-600 font-semibold text-sm transition-colors">Learning Center</Link>
                {(user.role === 'admin' || user.role === 'recruiter') && (
                  <Link to="/lms/create" className="text-slate-600 hover:text-primary-600 font-semibold text-sm transition-colors">Create Course</Link>
                )}
              </div>
            )}
          </div>
          {user && (
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold px-3 py-1 bg-slate-100 rounded-full text-slate-500 uppercase tracking-widest">{user.role}</span>
              <button 
                onClick={handleLogout}
                className="text-slate-600 hover:text-red-500 font-bold text-sm transition-colors"
              >
                Logout
              </button>
            </div>
          )}
        </nav>
        
        <main className="container mx-auto px-4 py-10 max-w-7xl flex-grow">
          <Routes>
            <Route path="/login" element={!user ? <Login setUser={setUser} /> : <Navigate to="/" />} />
            <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
            
            <Route path="/" element={
              !user ? <Navigate to="/login" /> :
              user.role === 'admin' ? <AdminDashboard /> :
              user.role === 'recruiter' ? <RecruiterDashboard /> :
              <CandidateDashboard />
            } />

            <Route path="/resume-scanner" element={(user?.role === 'candidate' || user?.role === 'recruiter') ? <ResumeScanner /> : <Navigate to="/" />} />
            <Route path="/lms" element={user ? <LMSHome /> : <Navigate to="/login" />} />
            <Route path="/lms/course/:id" element={user ? <CourseView /> : <Navigate to="/login" />} />
            <Route path="/lms/create" element={
              user && (user.role === 'admin' || user.role === 'recruiter') 
                ? <CourseBuilder /> 
                : <Navigate to="/" />
            } />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
