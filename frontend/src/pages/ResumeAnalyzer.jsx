
import { useCallback, useEffect, useRef, useState } from "react";

import {
  UploadCloud,
  FileText,
  FileCheck,
  Trash2,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  BarChart3,
  Sparkles,
  Clock3,
  BrainCircuit,
  ThumbsUp,
  AlertTriangle,
  Lightbulb,
} from "lucide-react";

import api from "../services/api";
import "./ResumeAnalyzer.css";

const sectionNames = {
  contact: "Contact Information",
  summary: "Professional Summary",
  skills: "Technical Skills",
  experience: "Work Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
};

function formatDate(date) {
  if (!date) return "Recently uploaded";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Recently uploaded";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatSize(bytes) {
  if (!bytes) return "";
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getResumeList(data) {
  if (Array.isArray(data?.resumes)) return data.resumes;
  if (Array.isArray(data?.data?.resumes)) return data.data.resumes;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data)) return data;

  return [];
}

function getFriendlyError(err) {
  const message = err.response?.data?.message || "";

  const validationKeywords = [
    "mobile number",
    "email address",
    "resume section",
    "resume format",
    "not a resume",
    "not appear to be a resume",
    "invalid document",
  ];

  if (
    validationKeywords.some((keyword) =>
      message.toLowerCase().includes(keyword.toLowerCase())
    )
  ) {
    return "Please upload a valid resume/CV. The uploaded document does not appear to be a resume.";
  }

  return message || "Something went wrong. Please try again.";
}

function ResumeAnalyzer() {
  const fileInputRef = useRef(null);

  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [analysis, setAnalysis] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const resumeCount = resumes.length;

  // ==========================================
  // FETCH RESUMES
  // ==========================================

  const fetchResumes = useCallback(async () => {
    try {
      const response = await api.get("/resumes/my-resumes");

      const resumeList = getResumeList(response.data);

      setResumes(resumeList);

      setSelectedResume((current) => {
        if (!current) return null;

        return (
          resumeList.find(
            (resume) => resume._id === current._id
          ) || null
        );
      });

      return resumeList;
    } catch (err) {
      setError(getFriendlyError(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  // ==========================================
  // GEMINI AI RESUME ANALYSIS
  // ==========================================

  const handleAnalyze = async (resume) => {
    if (!resume?._id) return false;

    setSelectedResume(resume);
    setAnalysis(null);
    setError("");
    setSuccess("");
    setAnalyzing(true);

    try {
      const response = await api.get(
        `/resumes/${resume._id}/analyze`
      );

      const result =
        response.data?.analysis ||
        response.data?.data?.analysis ||
        response.data;

      setAnalysis(result);

      if (result?.aiAvailable && result?.aiAnalysis) {
        setSuccess(
          "Gemini AI resume evaluation completed successfully!"
        );
      } else {
        setSuccess(
          "Basic resume analysis completed. AI analysis is temporarily unavailable."
        );
      }

      return true;
    } catch (err) {
      setError(getFriendlyError(err));
      return false;
    } finally {
      setAnalyzing(false);
    }
  };

  // ==========================================
  // REFRESH RESUME DATA
  // ==========================================

  const handleRefresh = async () => {
    if (refreshing || uploading || analyzing) return;

    setRefreshing(true);
    setError("");
    setSuccess("");

    try {
      const previousSelectedId = selectedResume?._id;
      const hadAnalysis = Boolean(analysis);

      // Fetch the latest resume list.
      const updatedResumes = await fetchResumes();

      if (!updatedResumes) return;

      // Find the previously selected resume.
      const updatedSelectedResume = previousSelectedId
        ? updatedResumes.find(
            (resume) => resume._id === previousSelectedId
          )
        : null;

      // Refresh the existing analysis if one was open.
      if (hadAnalysis && updatedSelectedResume) {
        const analysisSuccess = await handleAnalyze(
          updatedSelectedResume
        );

        if (!analysisSuccess) return;
      } else if (hadAnalysis && !updatedSelectedResume) {
        setSelectedResume(null);
        setAnalysis(null);
      }

      setSuccess("Resume data refreshed successfully!");
    } catch (err) {
      setError(getFriendlyError(err));
    } finally {
      setRefreshing(false);
    }
  };

  // ==========================================
  // UPLOAD RESUME
  // ==========================================

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    const extension = file.name
      .split(".")
      .pop()
      .toLowerCase();

    if (!["pdf", "docx", "txt"].includes(extension)) {
      setError("Please upload a PDF, DOCX or TXT resume.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);

    setUploading(true);

    try {
      const response = await api.post(
        "/resumes/upload",
        formData
      );

      const uploadedResume = response.data?.resume;

      const updatedResumes = await fetchResumes();

      if (uploadedResume?._id) {
        const refreshedUploadedResume =
          updatedResumes?.find(
            (resume) => resume._id === uploadedResume._id
          ) || uploadedResume;

        setSelectedResume(refreshedUploadedResume);
      }

      setAnalysis(null);
      setSuccess("Your resume has been uploaded successfully!");
    } catch (err) {
      setError(getFriendlyError(err));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  // ==========================================
  // DELETE RESUME
  // ==========================================

  const handleDelete = async (resume) => {
    if (!resume?._id) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${
        resume.title || resume.originalName
      }"?`
    );

    if (!confirmed) return;

    setDeletingId(resume._id);
    setError("");
    setSuccess("");

    try {
      const response = await api.delete(
        `/resumes/${resume._id}`
      );

      setResumes((current) =>
        current.filter(
          (item) => item._id !== resume._id
        )
      );

      if (selectedResume?._id === resume._id) {
        setSelectedResume(null);
        setAnalysis(null);
      }

      setSuccess(
        response.data?.message ||
          "Resume deleted successfully."
      );
    } catch (err) {
      setError(getFriendlyError(err));
    } finally {
      setDeletingId(null);
    }
  };

  // ==========================================
  // SEARCH FILTER
  // ==========================================

  const filteredResumes = resumes.filter((resume) => {
    const name = (
      resume.title ||
      resume.originalName ||
      ""
    ).toLowerCase();

    return name.includes(search.toLowerCase());
  });

  // ==========================================
  // ANALYSIS SCORE
  // ==========================================

  const aiAnalysis = analysis?.aiAnalysis;

  const aiScore = Math.max(
    0,
    Math.min(100, Number(aiAnalysis?.aiScore) || 0)
  );

  const structuralScore = Math.max(
    0,
    Math.min(100, Number(analysis?.score) || 0)
  );

  const score =
    analysis?.aiAvailable && aiAnalysis
      ? aiScore
      : structuralScore;

  const completedSections =
    Number(analysis?.completedSections) || 0;

  const totalSections =
    Number(analysis?.totalSections) || 7;

  const sectionCompletion = totalSections
    ? Math.min(
        100,
        (completedSections / totalSections) * 100
      )
    : 0;

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="resume-page">

      {/* PAGE HEADING */}

      <div className="resume-heading">
        <div>
          <p className="resume-eyebrow">
            CAREER DEVELOPMENT
          </p>

          <h1>Resume Analyzer</h1>

          <p className="resume-description">
            Upload your resume and understand how well it presents
            your professional profile.
          </p>
        </div>

        <button
          className="resume-refresh"
          onClick={handleRefresh}
          disabled={
            loading ||
            refreshing ||
            uploading ||
            analyzing
          }
        >
          <RefreshCw
            size={17}
            className={refreshing ? "spin" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="resume-alert error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div className="resume-alert success">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* UPLOAD */}

      {!loading && (
        <div className="resume-upload-card">
          <div className="upload-icon">
            <UploadCloud size={28} />
          </div>

          <div className="upload-content">
            <h2>Upload your resume</h2>

            <p>
              Select your latest resume to get a section-wise analysis.
            </p>

            <span className="upload-hint">
              PDF, DOCX or TXT · Maximum size: 5 MB
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            hidden
            onChange={handleUpload}
          />

          <button
            className="resume-primary-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || analyzing || refreshing}
          >
            {uploading ? (
              <>
                <LoaderCircle className="spin" size={18} />
                Uploading...
              </>
            ) : (
              <>
                <UploadCloud size={18} />
                Choose File
              </>
            )}
          </button>
        </div>
      )}

      {/* RESUME LIST HEADING */}

      <div className="resume-section-heading">
        <div>
          <h2>Your uploaded resumes</h2>

          <p>
            {loading
              ? "Loading resume count..."
              : `${resumeCount} resume${
                  resumeCount !== 1 ? "s" : ""
                } uploaded`}
          </p>
        </div>

        {resumes.length > 0 && (
          <div className="resume-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search resumes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* RESUME LIST */}

      {loading ? (
        <div className="resume-empty">
          <LoaderCircle className="spin" size={28} />
          <p>Loading your resumes...</p>
        </div>
      ) : filteredResumes.length === 0 && resumes.length > 0 ? (
        <div className="resume-empty">
          <Search size={30} />
          <h3>No matching resumes found</h3>
          <p>Try searching with another name.</p>
        </div>
      ) : resumes.length === 0 ? (
        <div className="resume-empty">
          <FileText size={35} />
          <h3>No resumes uploaded yet</h3>
          <p>Upload your first resume to get started.</p>
        </div>
      ) : (
        <div className="resume-list">
          {filteredResumes.map((resume) => (
            <div
              className={`resume-item ${
                selectedResume?._id === resume._id
                  ? "selected"
                  : ""
              }`}
              key={resume._id}
            >
              <div className="resume-file-icon">
                <FileText size={23} />
              </div>

              <div className="resume-file-details">
                <h3>
                  {resume.title ||
                    resume.originalName ||
                    "My Resume"}
                </h3>

                <p>
                  {resume.originalName || "Text resume"}

                  {resume.fileSize
                    ? ` · ${formatSize(resume.fileSize)}`
                    : ""}
                </p>

                <span>
                  <Clock3 size={13} />
                  {formatDate(resume.createdAt)}
                </span>
              </div>

              <div className="resume-item-actions">
                <button
                  className="resume-analyze-button"
                  onClick={() => handleAnalyze(resume)}
                  disabled={
                    analyzing ||
                    refreshing ||
                    deletingId !== null
                  }
                >
                  {analyzing &&
                  selectedResume?._id === resume._id ? (
                    <LoaderCircle
                      className="spin"
                      size={16}
                    />
                  ) : (
                    <BarChart3 size={16} />
                  )}

                  {analyzing &&
                  selectedResume?._id === resume._id
                    ? "Evaluating..."
                    : "Analyze"}
                </button>

                <button
                  className="resume-delete-button"
                  onClick={() => handleDelete(resume)}
                  disabled={
                    deletingId !== null ||
                    analyzing ||
                    refreshing
                  }
                  title="Delete resume"
                >
                  {deletingId === resume._id ? (
                    <LoaderCircle
                      className="spin"
                      size={17}
                    />
                  ) : (
                    <Trash2 size={17} />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* GEMINI EVALUATION LOADING */}

      {analyzing && (
        <div className="resume-empty analysis-loading">
          <LoaderCircle
            className="spin"
            size={34}
          />

          <h3>
            AI is carefully evaluating your resume...
          </h3>

          <p>
            Gemini is reviewing your professional summary, skills,
            experience, projects and overall resume quality.
          </p>

          <span>
            This may take a few moments. Please don't close or refresh
            this page.
          </span>
        </div>
      )}

      {/* ANALYSIS REPORT */}

      {analysis && (
        <div className="analysis-container">

          {/* REPORT HEADING */}

          <div className="analysis-title">
            <div>
              <p className="resume-eyebrow">
                ANALYSIS REPORT
              </p>

              <h2>
                {analysis.resumeTitle ||
                  selectedResume?.title ||
                  "Resume Analysis"}
              </h2>

              <p>
                Here's a breakdown of your resume.
              </p>
            </div>

            <div className="analysis-score">
              <span>
                {analysis.aiAvailable && aiAnalysis
                  ? "AI Resume Score"
                  : "Resume Score"}
              </span>

              <strong>
                {score}
                <small>/100</small>
              </strong>
            </div>
          </div>

          {/* GEMINI AI REPORT */}

          {analysis.aiAvailable && aiAnalysis && (
            <div className="ai-report">

              <div className="ai-report-heading">
                <div>
                  <p className="resume-eyebrow">
                    POWERED BY GEMINI
                  </p>

                  <h2>
                    <BrainCircuit size={23} />
                    AI Resume Evaluation
                  </h2>

                  <p>
                    Intelligent feedback based on your resume content.
                  </p>
                </div>

                <div className="ai-score-card">
                  <span>AI Resume Score</span>

                  <strong>
                    {aiScore}
                    <small>/100</small>
                  </strong>

                  <div className="ai-score-track">
                    <div
                      className="ai-score-fill"
                      style={{
                        width: `${aiScore}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* OVERALL ASSESSMENT */}

              {aiAnalysis.overallAssessment && (
                <div className="ai-assessment">
                  <h3>
                    <Sparkles size={19} />
                    Overall Assessment
                  </h3>

                  <p>
                    {aiAnalysis.overallAssessment}
                  </p>
                </div>
              )}

              {/* STRENGTHS AND WEAKNESSES */}

              <div className="ai-feedback-grid">

                <div className="ai-feedback-card strengths-card">
                  <h3>
                    <ThumbsUp size={19} />
                    Resume Strengths
                  </h3>

                  {aiAnalysis.strengths?.length > 0 ? (
                    <ul>
                      {aiAnalysis.strengths.map(
                        (item, index) => (
                          <li key={index}>{item}</li>
                        )
                      )}
                    </ul>
                  ) : (
                    <p>
                      No specific strengths identified.
                    </p>
                  )}
                </div>

                <div className="ai-feedback-card weaknesses-card">
                  <h3>
                    <AlertTriangle size={19} />
                    Areas to Improve
                  </h3>

                  {aiAnalysis.weaknesses?.length > 0 ? (
                    <ul>
                      {aiAnalysis.weaknesses.map(
                        (item, index) => (
                          <li key={index}>{item}</li>
                        )
                      )}
                    </ul>
                  ) : (
                    <p>
                      No specific weaknesses identified.
                    </p>
                  )}
                </div>
              </div>

              {/* DETAILED FEEDBACK */}

              <div className="ai-detailed-feedback">
                <h3>
                  <BrainCircuit size={19} />
                  Detailed AI Feedback
                </h3>

                {[
                  {
                    title: "Professional Summary",
                    value: aiAnalysis.summaryFeedback,
                  },
                  {
                    title: "Technical / Professional Skills",
                    value: aiAnalysis.skillsFeedback,
                  },
                  {
                    title: "Experience",
                    value: aiAnalysis.experienceFeedback,
                  },
                  {
                    title: "Projects / Practical Exposure",
                    value: aiAnalysis.projectFeedback,
                  },
                ]
                  .filter((item) => item.value)
                  .map((item, index) => (
                    <div
                      className="ai-feedback-row"
                      key={index}
                    >
                      <h4>{item.title}</h4>
                      <p>{item.value}</p>
                    </div>
                  ))}
              </div>

              {/* RECOMMENDATIONS */}

              {aiAnalysis.recommendations?.length > 0 && (
                <div className="ai-recommendations">
                  <h3>
                    <Lightbulb size={20} />
                    Personalized Recommendations
                  </h3>

                  {aiAnalysis.recommendations.map(
                    (item, index) => (
                      <div
                        className="ai-recommendation-item"
                        key={index}
                      >
                        <span>{index + 1}</span>
                        <p>{item}</p>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* AI UNAVAILABLE */}

          {analysis.aiAvailable === false && (
            <div className="resume-alert error">
              <AlertCircle size={18} />

              <span>
                Gemini AI analysis is temporarily unavailable.
                The basic resume analysis is displayed below.
              </span>
            </div>
          )}

          {/* SECTION COMPLETION */}

          <div className="analysis-progress">
            <div className="analysis-progress-heading">
              <span>Section completion</span>

              <strong>
                {completedSections}/{totalSections}
              </strong>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${sectionCompletion}%`,
                }}
              />
            </div>
          </div>

          {/* RESUME SECTIONS */}

          <div className="analysis-section">
            <h3>
              <FileCheck size={19} />
              Resume sections
            </h3>

            <div className="section-checklist">
              {Object.entries(sectionNames).map(
                ([key, label]) => {
                  const completed = Boolean(
                    analysis.sections?.[key]
                  );

                  return (
                    <div
                      className="section-check"
                      key={key}
                    >
                      {completed ? (
                        <CheckCircle2
                          size={18}
                          className="section-complete"
                        />
                      ) : (
                        <XCircle
                          size={18}
                          className="section-missing"
                        />
                      )}

                      <span>{label}</span>

                      <strong>
                        {completed ? "Present" : "Missing"}
                      </strong>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          {/* DETECTED SKILLS */}

          {(analysis.detectedSkills || analysis.skills)
            ?.length > 0 && (
            <div className="analysis-section">
              <h3>
                <Sparkles size={19} />
                Detected skills
              </h3>

              <div className="skill-tags">
                {(analysis.detectedSkills || analysis.skills).map(
                  (skill, index) => (
                    <span key={`${skill}-${index}`}>
                      {skill}
                    </span>
                  )
                )}
              </div>
            </div>
          )}

          {/* MISSING SECTIONS */}

          {analysis.missingSections?.length > 0 && (
            <div className="analysis-section">
              <h3>
                <AlertCircle size={19} />
                Missing sections
              </h3>

              <div className="suggestion-list">
                {analysis.missingSections.map(
                  (section, index) => (
                    <p key={`${section}-${index}`}>
                      <XCircle size={16} />
                      {sectionNames[section] || section}
                    </p>
                  )
                )}
              </div>
            </div>
          )}

          {/* IMPROVEMENT SUGGESTIONS */}

          {analysis.suggestions?.length > 0 && (
            <div className="analysis-section">
              <h3>
                <Sparkles size={19} />
                Improvement suggestions
              </h3>

              <div className="suggestion-list">
                {analysis.suggestions.map(
                  (suggestion, index) => (
                    <p key={index}>
                      <CheckCircle2 size={16} />
                      {suggestion}
                    </p>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ResumeAnalyzer;
