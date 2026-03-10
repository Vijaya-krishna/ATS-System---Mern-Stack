const express = require('express');
const router = express.Router();
const multer = require('multer');
const { PDFParse } = require('pdf-parse');
const fs = require('fs');
const Application = require('../models/Application');
const Job = require('../models/Job');
const { protect, authorize } = require('../middleware/authMiddleware');

// Configure Multer for local storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Make sure this folder exists
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB limit

// ATS Scoring Logic
const calculateATSScore = (resumeText, jobDescription) => {
  if (!resumeText || !jobDescription) return 0;
  
  // Very simple keyword matcher:
  // 1. Lowercase both
  // 2. Extract words > 3 characters from Job Description (naive keywords)
  // 3. Count how many of those keywords appear in the Resume
  
  const jdWords = jobDescription.toLowerCase().match(/\b(\w{4,})\b/g) || [];
  const uniqueJdKeywords = [...new Set(jdWords)];
  
  if (uniqueJdKeywords.length === 0) return 100; // Nothing to match against
  
  const resumeString = resumeText.toLowerCase();
  let matches = 0;
  
  uniqueJdKeywords.forEach(keyword => {
    if (resumeString.includes(keyword)) {
      matches++;
    }
  });
  
  const score = Math.round((matches / uniqueJdKeywords.length) * 100);
  return score > 100 ? 100 : score;
};

// Upload resume and apply
router.post('/apply-with-resume', protect, authorize('candidate'), upload.single('resume'), async (req, res) => {
  try {
    const { jobId, coverLetter } = req.body;
    const file = req.file;

    if (!jobId) {
       if (file) fs.unlinkSync(file.path); // clean up
       return res.status(400).json({ message: 'Job ID is required' });
    }

    // Check if already applied
    const existing = await Application.findOne({ jobId, candidateId: req.user.id });
    if (existing) {
       if (file) fs.unlinkSync(file.path);
       return res.status(400).json({ message: 'Already applied for this job' });
    }

    let atsScore = 0;
    let resumeLink = '';

    if (file) {
       resumeLink = `/uploads/${file.filename}`;
       
       // Parse PDF
       try {
         const dataBuffer = fs.readFileSync(file.path);
         const parser = new PDFParse({ data: dataBuffer });
         const pdfData = await parser.getText();
         const extractedText = pdfData.text;
         await parser.destroy();
         
         // Fetch Job to get description
         const job = await Job.findById(jobId);
         if (job) {
            atsScore = calculateATSScore(extractedText, job.description);
         }
       } catch (parseErr) {
         console.error("PDF Parse error", parseErr);
         // Continue even if parsing fails, but score remains 0
       }
    }

    const application = await Application.create({
      jobId,
      candidateId: req.user.id,
      resumeLink,
      coverLetter,
      atsScore
    });
    
    res.status(201).json({ message: 'Applied successfully', application, atsScore });
  } catch (error) {
    console.error(error);
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: 'Server error' });
  }
});

// Standalone Resume Scan (Candidate & Recruiter)
router.post('/scan', protect, authorize('candidate', 'recruiter'), upload.single('resume'), async (req, res) => {
  try {
    const { jobDescription } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ message: 'No resume file uploaded' });
    if (!jobDescription) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ message: 'Job Description is required for scanning' });
    }

    const dataBuffer = fs.readFileSync(file.path);
    const parser = new PDFParse({ data: dataBuffer });
    const pdfData = await parser.getText();
    const extractedText = pdfData.text;
    await parser.destroy();
    
    // Cleanup file immediately after parsing as it's just a scan
    fs.unlinkSync(file.path);

    const jdWords = jobDescription.toLowerCase().match(/\b(\w{4,})\b/g) || [];
    const uniqueJdKeywords = [...new Set(jdWords)];
    
    const resumeString = extractedText.toLowerCase();
    const matches = [];
    const missing = [];

    uniqueJdKeywords.forEach(keyword => {
      if (resumeString.includes(keyword)) {
        matches.push(keyword);
      } else {
        missing.push(keyword);
      }
    });

    const score = uniqueJdKeywords.length > 0 
      ? Math.round((matches.length / uniqueJdKeywords.length) * 100) 
      : 100;

    // Recommendations logic
    const recommendations = missing.length > 0
      ? `To improve your score, consider adding these keywords if they match your experience: ${missing.slice(0, 10).join(', ')}.`
      : "Great job! Your resume matches the job description perfectly.";

    res.json({
      score,
      matches: matches.length,
      totalKeywords: uniqueJdKeywords.length,
      recommendations,
      missingKeywords: missing.slice(0, 15)
    });

  } catch (error) {
    console.error(error);
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: 'Server error during scan' });
  }
});

module.exports = router;
