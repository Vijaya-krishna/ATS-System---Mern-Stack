import { useState, useEffect } from 'react';
import axios from 'axios';
import ResumeScanner from './ResumeScanner';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export default function CandidateDashboard() {
  const [activeTab, setActiveTab] = useState('jobs'); // 'jobs' or 'optimizer'
  const [jobs, setJobs] = useState([]);
  const [applyingTo, setApplyingTo] = useState(null);
  const [appliedJobs, setAppliedJobs] = useState({}); // Stores { jobId: score }
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedJobDescription, setSelectedJobDescription] = useState('');
  
  const handleScanBeforeApply = (description) => {
    setSelectedJobDescription(description);
    setActiveTab('optimizer');
  };
  
  useEffect(() => {
    const fetchJobsAndApps = async () => {
      try {
        const token = localStorage.getItem('token');
        const jobsRes = await axios.get(`${API_URL}/jobs`);
        
        const appsRes = await axios.get(`${API_URL}/applications/my-applications`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const appliedMap = {};
        appsRes.data.forEach(app => {
          appliedMap[app.jobId?._id || app.jobId] = app.atsScore || 0;
        });
        
        setJobs(jobsRes.data);
        setAppliedJobs(appliedMap);
      } catch (err) {
        console.error("Error fetching data", err);
      }
    };
    fetchJobsAndApps();
  }, []);

  const handleApply = async (jobId) => {
    if (!selectedFile) {
      alert("Please select a resume (PDF) first.");
      return;
    }
    if (applyingTo === jobId || appliedJobs[jobId] !== undefined) return;
    setApplyingTo(jobId);
    
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('jobId', jobId);
      formData.append('resume', selectedFile);
      
      const res = await axios.post(`${API_URL}/resumes/apply-with-resume`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setAppliedJobs(prev => ({ ...prev, [jobId]: res.data.atsScore }));
      alert(`Application submitted! Your ATS Score: ${res.data.atsScore}%`);
      setSelectedFile(null);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to apply. Please try again.');
    } finally {
      setApplyingTo(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex gap-4 border-b border-slate-200">
        <button 
          onClick={() => setActiveTab('jobs')}
          className={`pb-4 px-2 text-sm font-bold transition-all ${activeTab === 'jobs' ? 'border-b-2 border-primary-600 text-primary-600' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Browse Jobs
        </button>
        <button 
          onClick={() => setActiveTab('optimizer')}
          className={`pb-4 px-2 text-sm font-bold transition-all ${activeTab === 'optimizer' ? 'border-b-2 border-primary-600 text-primary-600' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Resume Optimizer
        </button>
      </div>

      {activeTab === 'jobs' ? (
        <>
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Available Jobs</h2>
              <p className="text-slate-500 mt-1">Browse jobs and skyrocket your career with ATS-optimized applications.</p>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
              <span className="text-sm font-medium text-slate-600">Your Resume:</span>
              <input 
                type="file" 
                accept=".pdf"
                onChange={(e) => setSelectedFile(e.target.files[0])}
                className="text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
              />
            </div>
          </header>
          
          {jobs.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center">
              <p className="text-slate-500">No jobs available right now. Check back later!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {jobs.map(job => (
                <div key={job._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 hover:shadow-md transition-all group flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-primary-600 transition-colors">{job.title}</h3>
                    {appliedJobs[job._id] !== undefined && (
                      <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2 py-1 rounded-lg">
                        Score: {appliedJobs[job._id]}%
                      </span>
                    )}
                  </div>
                  <p className="text-slate-500 font-medium">{job.company}</p>
                  
                  <div className="flex gap-3 mt-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800">
                      {job.location}
                    </span>
                    {job.salary && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700">
                        ${job.salary.toLocaleString()}
                      </span>
                    )}
                  </div>
                  
                  <p className="text-slate-600 text-sm mt-5 line-clamp-3 mb-6 flex-grow">{job.description}</p>
                  
                  <div className="flex gap-2 mt-auto">
                    <button 
                      onClick={() => handleScanBeforeApply(job.description)}
                      className="flex-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold py-2 rounded-xl transition-all text-xs"
                    >
                      Scan Match
                    </button>
                    <button 
                      onClick={() => handleApply(job._id)}
                      disabled={applyingTo === job._id || appliedJobs[job._id] !== undefined}
                      className={`flex-[2] font-bold py-2 rounded-xl transition-colors border text-xs ${
                        appliedJobs[job._id] !== undefined 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-not-allowed'
                          : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 disabled:cursor-wait'
                      }`}
                    >
                      {appliedJobs[job._id] !== undefined ? 'Applied ✓' : applyingTo === job._id ? 'Applying...' : 'Apply Now'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <ResumeScanner showHeader={false} availableJobs={jobs} initialJobDescription={selectedJobDescription} />
      )}
    </div>
  );
}

