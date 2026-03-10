import { useState, useEffect } from 'react';
import axios from 'axios';
import ResumeScanner from '../Candidate/ResumeScanner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export default function RecruiterDashboard() {
  const [activeTab, setActiveTab] = useState('jobs'); // 'jobs' or 'optimizer'
  const [jobs, setJobs] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', company: '', location: '', salary: '' });
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedJobApps, setSelectedJobApps] = useState(null); // Stores applications for a job
  const [selectedJobDescription, setSelectedJobDescription] = useState('');

  const handleBenchmark = (description) => {
    setSelectedJobDescription(description);
    setActiveTab('optimizer');
  };

  const fetchJobs = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/jobs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const user = JSON.parse(localStorage.getItem('user'));
      const recruiterJobs = res.data.filter(j => j.recruiterId?._id === user?.id || j.recruiterId === user?.id);
      setJobs(recruiterJobs);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleViewApplications = async (jobId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/applications/job/${jobId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedJobApps({ jobId, apps: res.data });
    } catch (err) {
      alert("Failed to load applications");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if(isSubmitting) return;
    setIsSubmitting(true);
    
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/jobs`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsFormOpen(false);
      setFormData({ title: '', description: '', company: '', location: '', salary: '' });
      fetchJobs();
    } catch (err) {
      console.error(err);
      alert('Failed to post job');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="flex gap-4 border-b border-slate-200">
        <button 
          onClick={() => setActiveTab('jobs')}
          className={`pb-4 px-2 text-sm font-bold transition-all ${activeTab === 'jobs' ? 'border-b-2 border-primary-600 text-primary-600' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Active Job Postings
        </button>
        <button 
          onClick={() => setActiveTab('optimizer')}
          className={`pb-4 px-2 text-sm font-bold transition-all ${activeTab === 'optimizer' ? 'border-b-2 border-primary-600 text-primary-600' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Resume Matcher / Optimizer
        </button>
      </div>

      {activeTab === 'jobs' ? (
        <>
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Recruiter Dashboard</h2>
              <p className="text-slate-500 mt-1">Manage your job postings and review applications.</p>
            </div>
            <button 
              onClick={() => setIsFormOpen(!isFormOpen)}
              className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 rounded-xl font-medium shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
            >
              {isFormOpen ? 'Cancel' : '+ Post New Job'}
            </button>
          </header>

          {isFormOpen && (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-xl font-bold mb-4">Create New Job Posting</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Job Title</label>
                    <input required type="text" className="w-full px-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Company</label>
                    <input required type="text" className="w-full px-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" value={formData.company} onChange={(e) => setFormData({...formData, company: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Location</label>
                    <input required type="text" className="w-full px-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Salary (Optional)</label>
                    <input type="number" className="w-full px-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" value={formData.salary} onChange={(e) => setFormData({...formData, salary: e.target.value})} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea required rows="4" className="w-full px-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})}></textarea>
                </div>
                <div className="flex justify-end">
                  <button disabled={isSubmitting} type="submit" className="bg-slate-900 text-white px-6 py-2 rounded-xl font-medium hover:bg-slate-800 transition-colors disabled:opacity-50">
                    {isSubmitting ? 'Posting...' : 'Post Job'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="text-center py-10 text-slate-500">Loading jobs...</div>
          ) : jobs.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center">
              <div className="text-slate-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No Jobs Posted Yet</h3>
              <p className="text-slate-500 max-w-sm mx-auto">Get started by creating your first job posting to attract top talent to your company.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {jobs.map(job => (
                <div key={job._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col">
                  <h3 className="text-xl font-bold text-slate-900">{job.title}</h3>
                  <p className="text-slate-500 font-medium mt-1">{job.company} • {job.location}</p>
                  <p className="text-slate-600 text-sm mt-4 line-clamp-2 flex-grow">{job.description}</p>
                  <div className="mt-6 flex gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                     <button 
                      onClick={() => handleBenchmark(job.description)}
                      className="flex-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 px-4 py-1.5 rounded-lg text-xs font-bold transition-colors"
                     >
                      Benchmark
                     </button>
                     <button 
                      onClick={() => handleViewApplications(job._id)}
                      className="flex-1 bg-primary-600 hover:bg-primary-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-colors"
                     >
                      Apps
                     </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-100 p-6 rounded-2xl">
            <h3 className="text-blue-900 font-bold mb-2">Internal Candidate Benchmarking</h3>
            <p className="text-blue-700 text-sm">Upload a resume from an external source (like LinkedIn/Email) and scan it against your job descriptions to see if they are a good match before officially inviting them to apply.</p>
          </div>
          <ResumeScanner showHeader={false} availableJobs={jobs} initialJobDescription={selectedJobDescription} />
        </div>
      )}

      {selectedJobApps && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl max-h-[80vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <h3 className="text-xl font-bold">Applications</h3>
              <button onClick={() => setSelectedJobApps(null)} className="text-slate-400 hover:text-slate-600">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-grow overflow-y-auto p-6 space-y-4">
              {selectedJobApps.apps.length === 0 ? (
                <p className="text-center text-slate-500 py-10">No applications yet for this position.</p>
              ) : (
                selectedJobApps.apps.map(app => (
                  <div key={app._id} className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <h4 className="font-bold text-slate-900">{app.candidateId?.name}</h4>
                      <p className="text-sm text-slate-500">{app.candidateId?.email}</p>
                    </div>
                    <div className="text-right">
                      <div className="bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-full mb-1">
                        ATS: {app.atsScore}%
                      </div>
                      <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{app.status}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

