
import { useEffect, useState } from "react";
import api from "../services/api";
import {
  BriefcaseBusiness,
  FileText,
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  LoaderCircle,
  Award,
  Target,
  Lightbulb,
  GraduationCap,
  Code2,
  Briefcase,
} from "lucide-react";
import "./JobMatching.css";

function JobMatching() {
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState(null);

  const [loadingResumes, setLoadingResumes] = useState(true);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState("");

  // LOAD USER RESUMES
  useEffect(() => {
    const fetchResumes = async () => {
      try {
        setLoadingResumes(true);

        const response = await api.get("/resumes/my-resumes");

        const resumeList =
          response.data?.resumes ??
          response.data?.data?.resumes ??
          [];

        setResumes(resumeList);

        if (resumeList.length > 0) {
          setSelectedResume(String(resumeList[0]._id));
        }
      } catch (err) {
        console.error("Failed to load resumes:", err);

        setError(
          err.response?.data?.message ||
          "Unable to load your resumes. Please try again."
        );
      } finally {
        setLoadingResumes(false);
      }
    };

    fetchResumes();
  }, []);

  // MATCH JOB DESCRIPTION
  const handleMatch = async (event) => {
    event.preventDefault();

    if (!selectedResume) {
      setError("Please select a resume first.");
      return;
    }

    if (!jobDescription.trim()) {
      setError("Please enter the job description.");
      return;
    }

    try {
      setMatching(true);
      setError("");
      setResult(null);

      const response = await api.post(
        `/resumes/${selectedResume}/match-job`,
        { jobDescription }
      );

      const aiResult = response.data?.result;

      if (
        !response.data?.success ||
        !aiResult ||
        typeof aiResult.matchPercentage !== "number"
      ) {
        throw new Error(
          "The server returned an invalid job matching result. Please check the backend."
        );
      }

      setResult(aiResult);

    } catch (err) {
      console.error("Job matching error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Job matching failed. Please try again."
      );
    } finally {
      setMatching(false);
    }
  };

  const selectedResumeData = resumes.find(
    (resume) => String(resume._id) === selectedResume
  );

  // NORMALIZE AI RESULT
  const matchedSkills = Array.isArray(result?.matchedSkills)
    ? result.matchedSkills
    : [];

  const missingSkills = Array.isArray(result?.missingSkills)
    ? result.missingSkills
    : [];

  const additionalSkills = Array.isArray(
    result?.additionalRelevantSkills
  )
    ? result.additionalRelevantSkills
    : [];

  const recommendations = Array.isArray(result?.recommendations)
    ? result.recommendations
    : [];

  const strengths = Array.isArray(result?.strengths)
    ? result.strengths
    : [];

  const gaps = Array.isArray(result?.gaps)
    ? result.gaps
    : [];

  // Required skills are derived from the same AI result.
  const requiredSkills = [
    ...new Set([...matchedSkills, ...missingSkills])
  ];

  const matchPercentage = Math.min(
    100,
    Math.max(0, Number(result?.matchPercentage) || 0)
  );

  return (
    <div className="jm-page">

      {/* PAGE HEADER */}
      <div className="jm-header">
        <div>
          <p className="jm-eyebrow">CAREER DEVELOPMENT</p>

          <h1>Job Matching</h1>

          <p>
            Compare your resume with a job description and discover
            how well your qualifications match the role.
          </p>
        </div>

        <div className="jm-header-icon">
          <BriefcaseBusiness size={28} />
        </div>
      </div>

      {/* MATCHING FORM */}
      <div className="jm-panel">

        <div className="jm-section-title">
          <FileText size={20} />
          <h2>Match your resume</h2>
        </div>

        {loadingResumes ? (
          <div className="jm-loading">
            <LoaderCircle className="jm-spinner" size={22} />
            Loading your resumes...
          </div>
        ) : resumes.length === 0 ? (
          <div className="jm-empty">
            <AlertCircle size={22} />

            <div>
              <strong>No resumes available</strong>
              <p>
                Upload a resume in Resume Analyzer before starting
                job matching.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleMatch}>

            <label className="jm-label" htmlFor="jm-resume">
              Select your resume
            </label>

            <select
              id="jm-resume"
              className="jm-select"
              value={selectedResume}
              onChange={(event) => {
                setSelectedResume(event.target.value);
                setResult(null);
                setError("");
              }}
            >
              {resumes.map((resume) => (
                <option key={resume._id} value={resume._id}>
                  {resume.originalName ||
                    resume.title ||
                    "Untitled Resume"}
                </option>
              ))}
            </select>

            {selectedResumeData && (
              <p className="jm-selected-info">
                Selected:{" "}
                {selectedResumeData.originalName ||
                  selectedResumeData.title ||
                  "My Resume"}
              </p>
            )}

            <label className="jm-label" htmlFor="jm-description">
              Job description
            </label>

            <textarea
              id="jm-description"
              className="jm-textarea"
              rows={10}
              placeholder="Paste the complete job description here..."
              value={jobDescription}
              onChange={(event) => {
                setJobDescription(event.target.value);
                setResult(null);
              }}
            />

            {error && (
              <div className="jm-error">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <button
              type="submit"
              className="jm-submit"
              disabled={
                matching ||
                loadingResumes ||
                resumes.length === 0
              }
            >
              {matching ? (
                <>
                  <LoaderCircle
                    className="jm-spinner"
                    size={18}
                  />
                  Analysing with AI...
                </>
              ) : (
                <>
                  <Search size={18} />
                  Analyse Job Match
                </>
              )}
            </button>

          </form>
        )}
      </div>

      {/* MATCHING RESULTS */}
      {result && (
        <div className="jm-results">

          {/* RESULT HEADER */}
          <div className="jm-result-header">
            <div>
              <p className="jm-eyebrow">AI ANALYSIS COMPLETE</p>

              <h2>Your job match results</h2>

              <p>{result.resumeTitle}</p>
            </div>
          </div>

          {/* OVERALL MATCH SCORE */}
          <div className="jm-score-card">

            <div>
              <span className="jm-score-label">
                Overall AI match
              </span>

              <div className="jm-score-number">
                {matchPercentage}%
              </div>

              <p>
                {requiredSkills.length > 0
                  ? `${matchedSkills.length} out of ${requiredSkills.length} identified job skills matched.`
                  : "The AI could not identify enough specific skills to calculate a skill count."}
              </p>
            </div>

            <div className="jm-progress">
              <div
                className="jm-progress-fill"
                style={{
                  width: `${matchPercentage}%`
                }}
              />
            </div>

          </div>

          {/* OVERALL ASSESSMENT */}
          {result.overallAssessment && (
            <div className="jm-skill-card jm-required-card">
              <div className="jm-skill-heading">
                <Target size={19} />
                <h3>Overall Assessment</h3>
              </div>

              <p>{result.overallAssessment}</p>
            </div>
          )}

          {/* MATCHED AND MISSING SKILLS */}
          <div className="jm-skill-grid">

            <div className="jm-skill-card">
              <div className="jm-skill-heading">
                <CheckCircle2 size={19} />
                <h3>Matched Skills</h3>
              </div>

              {matchedSkills.length > 0 ? (
                <div className="jm-tags">
                  {matchedSkills.map((skill, index) => (
                    <span
                      className="jm-tag jm-tag-success"
                      key={`${skill}-${index}`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="jm-no-skills">
                  No matching skills were identified by AI.
                </p>
              )}
            </div>

            <div className="jm-skill-card">
              <div className="jm-skill-heading missing">
                <XCircle size={19} />
                <h3>Missing Skills</h3>
              </div>

              {missingSkills.length > 0 ? (
                <div className="jm-tags">
                  {missingSkills.map((skill, index) => (
                    <span
                      className="jm-tag jm-tag-missing"
                      key={`${skill}-${index}`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="jm-no-skills">
                  No missing skills were identified by AI.
                </p>
              )}
            </div>

          </div>

          {/* REQUIRED SKILLS */}
          <div className="jm-skill-card jm-required-card">
            <div className="jm-skill-heading">
              <Briefcase size={19} />
              <h3>Skills Required by the Job</h3>
            </div>

            {requiredSkills.length > 0 ? (
              <div className="jm-tags">
                {requiredSkills.map((skill, index) => (
                  <span
                    className="jm-tag"
                    key={`${skill}-${index}`}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="jm-no-skills">
                AI did not identify specific skills to list.
                Please check whether the job description contains
                clear skill requirements.
              </p>
            )}
          </div>

          {/* ADDITIONAL RELEVANT SKILLS */}
          {additionalSkills.length > 0 && (
            <div className="jm-skill-card jm-required-card">
              <div className="jm-skill-heading">
                <Award size={19} />
                <h3>Additional Relevant Skills</h3>
              </div>

              <div className="jm-tags">
                {additionalSkills.map((skill, index) => (
                  <span
                    className="jm-tag jm-tag-success"
                    key={`${skill}-${index}`}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* EXPERIENCE, EDUCATION AND PROJECT EVALUATION */}
          <div className="jm-skill-grid">

            {result.experienceMatch && (
              <div className="jm-skill-card">
                <div className="jm-skill-heading">
                  <Briefcase size={19} />
                  <h3>Experience Match</h3>
                </div>

                <p>{result.experienceMatch}</p>
              </div>
            )}

            {result.educationMatch && (
              <div className="jm-skill-card">
                <div className="jm-skill-heading">
                  <GraduationCap size={19} />
                  <h3>Education Match</h3>
                </div>

                <p>{result.educationMatch}</p>
              </div>
            )}

          </div>

          {result.projectMatch && (
            <div className="jm-skill-card jm-required-card">
              <div className="jm-skill-heading">
                <Code2 size={19} />
                <h3>Project Relevance</h3>
              </div>

              <p>{result.projectMatch}</p>
            </div>
          )}

          {/* STRENGTHS */}
          {strengths.length > 0 && (
            <div className="jm-suggestions">
              <div className="jm-suggestion-heading">
                <CheckCircle2 size={19} />
                <h3>Your Strengths</h3>
              </div>

              <ul>
                {strengths.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* GAPS */}
          {gaps.length > 0 && (
            <div className="jm-suggestions">
              <div className="jm-suggestion-heading">
                <AlertCircle size={19} />
                <h3>Areas to Improve</h3>
              </div>

              <ul>
                {gaps.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* AI RECOMMENDATIONS */}
          <div className="jm-suggestions">
            <div className="jm-suggestion-heading">
              <Lightbulb size={19} />
              <h3>AI Recommendations</h3>
            </div>

            {recommendations.length > 0 ? (
              <ul>
                {recommendations.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>
                No specific recommendations were returned by AI.
                Review the missing skills and identified gaps above.
              </p>
            )}
          </div>

        </div>
      )}

    </div>
  );
}

export default JobMatching;
