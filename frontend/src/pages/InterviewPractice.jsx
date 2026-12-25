
import { useEffect, useRef, useState } from "react";
import {
  Brain,
  CheckCircle2,
  CircleHelp,
  Clock,
  FileText,
  LoaderCircle,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";

import api from "../services/api";
import "./InterviewPractice.css";

function InterviewPractice() {
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [interviewType, setInterviewType] = useState("Technical");
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionCount, setQuestionCount] = useState(5);

  const [sessionId, setSessionId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [showImprovedAnswer, setShowImprovedAnswer] = useState(false);

  const [history, setHistory] = useState([]);
  const [finalResult, setFinalResult] = useState(null);

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [listening, setListening] = useState(false);

  const [error, setError] = useState("");
  const recognitionRef = useRef(null);

  useEffect(() => {
    initializePage();

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      }
    };
  }, []);

  const initializePage = async () => {
    setLoading(true);
    await Promise.all([loadResumes(), loadHistory()]);
    setLoading(false);
  };

  // LOAD RESUMES
  const loadResumes = async () => {
    try {
      const response = await api.get("/resumes/my-resumes");

      const data =
        response.data?.resumes ||
        response.data?.data?.resumes ||
        [];

      setResumes(data);

      if (data.length > 0) {
        setResumeId(data[0]._id);
      }
    } catch (err) {
      console.error("Resume loading error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to load uploaded resumes."
      );
    }
  };

  // LOAD INTERVIEW HISTORY
  const loadHistory = async () => {
    try {
      const response = await api.get("/practice/history");
      const sessions = response.data?.sessions || [];

      setHistory(
        sessions.filter(
          (session) => session.interviewMode === "CV-Based"
        )
      );
    } catch (err) {
      console.error("History loading error:", err);
    }
  };

  // MICROPHONE: SPEECH TO TEXT
  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge."
      );
      return;
    }

    setError("");

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      let spokenText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          spokenText += event.results[i][0].transcript + " ";
        }
      }

      if (spokenText.trim()) {
        setAnswer((previous) => {
          const separator =
            previous.trim().length > 0 ? " " : "";
          return previous + separator + spokenText.trim();
        });
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);

      if (event.error === "not-allowed") {
        setError(
          "Microphone permission was denied. Allow microphone access in your browser settings."
        );
      } else if (event.error === "audio-capture") {
        setError("No working microphone was detected.");
      } else if (event.error !== "no-speech") {
        setError("Speech recognition encountered an error. Please try again.");
      }

      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (err) {
      console.error("Microphone start error:", err);
      setListening(false);
      setError("Unable to start the microphone. Please try again.");
    }
  };

  // GENERATE AI INTERVIEW
  const generateInterview = async () => {
    if (!resumeId) {
      setError("Please select a resume first.");
      return;
    }

    try {
      setStarting(true);
      setError("");

      const response = await api.post("/practice/ai/generate", {
        resumeId,
        difficulty,
        questionCount: Number(questionCount),
        interviewType,
      });

      const data = response.data;

      if (
        !data.sessionId ||
        !Array.isArray(data.questions) ||
        data.questions.length === 0
      ) {
        throw new Error("AI interview generation returned no questions.");
      }

      const generatedQuestions = data.questions.map((q, index) => ({
        questionIndex: q.questionIndex ?? index,
        questionText: q.questionText,
        topic: q.topic || "General",
        questionType: q.questionType || interviewType,
      }));

      setSessionId(data.sessionId);
      setQuestions(generatedQuestions);
      setCurrentIndex(0);
      setAnswer("");
      setEvaluation(null);
      setFinalResult(null);
      setShowImprovedAnswer(false);
    } catch (err) {
      console.error("Interview generation error:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to generate the AI interview."
      );
    } finally {
      setStarting(false);
    }
  };

  const currentQuestion = questions[currentIndex];

  // SUBMIT ANSWER
  const submitAnswer = async () => {
    if (!answer.trim()) {
      setError("Please enter or record your answer first.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      if (listening) {
        recognitionRef.current?.stop();
      }

      const response = await api.post(
        `/practice/${sessionId}/answer/${currentQuestion.questionIndex}`,
        { answer: answer.trim() }
      );

      const result = response.data?.evaluation || response.data;

      setEvaluation({
        score: result.score ?? 0,
        feedback: result.feedback || "",
        accuracy: result.accuracy ?? 0,
        relevance: result.relevance ?? 0,
        clarity: result.clarity ?? 0,
        completeness: result.completeness ?? 0,
        strengths: result.strengths || [],
        weaknesses: result.weaknesses || [],
        improvedAnswer: result.improvedAnswer || "",
        recommendations: result.recommendations || [],
      });
    } catch (err) {
      console.error("Answer evaluation error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to evaluate your answer."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // NEXT QUESTION
  const nextQuestion = () => {
    setCurrentIndex((index) => index + 1);
    setAnswer("");
    setEvaluation(null);
    setShowImprovedAnswer(false);
    setError("");
  };

  // COMPLETE INTERVIEW
  const completeInterview = async () => {
    try {
      setCompleting(true);
      setError("");

      const response = await api.post(
        `/practice/${sessionId}/complete`
      );

      const report = response.data?.report || response.data;

      setFinalResult({
        totalScore: report.totalScore ?? 0,
        maximumScore: report.maximumScore ?? questions.length * 10,
        percentage: report.percentage ?? 0,
        totalQuestions: report.totalQuestions ?? questions.length,
        status: report.status || "Completed",
      });

      setSessionId(null);
      await loadHistory();
    } catch (err) {
      console.error("Completion error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to complete the interview."
      );
    } finally {
      setCompleting(false);
    }
  };

  // RESET INTERVIEW
  const resetInterview = () => {
    setSessionId(null);
    setQuestions([]);
    setCurrentIndex(0);
    setAnswer("");
    setEvaluation(null);
    setFinalResult(null);
    setShowImprovedAnswer(false);
    setError("");
    loadHistory();
  };

  if (loading) {
    return (
      <div className="ip-loading">
        <LoaderCircle className="ip-spin" size={27} />
        <p>Preparing your interview workspace...</p>
      </div>
    );
  }

  return (
    <main className="ip-page">

      {/* HEADER */}
      <header className="ip-header">
        <div>
          <span className="ip-eyebrow">
            AI-POWERED CAREER PREPARATION
          </span>
          <h1>AI Mock Interview</h1>
          <p>
            Experience personalised interviews generated from your
            resume and evaluated by artificial intelligence.
          </p>
        </div>

        <div className="ip-header-icon">
          <Brain size={30} />
        </div>
      </header>

      {/* ERROR */}
      {error && (
        <div className="ip-error">
          <XCircle size={19} />
          <span>{error}</span>
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      {/* FINAL REPORT */}
      {finalResult ? (
        <section className="ip-card ip-result">
          <div className="ip-result-icon">
            <Trophy size={34} />
          </div>

          <h2>Interview Completed!</h2>
          <p>Your AI interview performance report is ready.</p>

          <div className="ip-result-score">
            {finalResult.totalScore}
            <span> / {finalResult.maximumScore}</span>
          </div>

          <h3>Overall Performance: {finalResult.percentage}%</h3>

          <div className="ip-result-details">
            <div>
              <strong>{finalResult.totalQuestions}</strong>
              <span>Questions</span>
            </div>
            <div>
              <strong>{finalResult.percentage}%</strong>
              <span>Performance</span>
            </div>
            <div>
              <strong>{finalResult.status}</strong>
              <span>Status</span>
            </div>
          </div>

          <button className="ip-primary-btn" onClick={resetInterview}>
            <RotateCcw size={17} />
            Start Another Interview
          </button>
        </section>

      ) : sessionId && currentQuestion ? (

        /* ACTIVE INTERVIEW */
        <section className="ip-card ip-question-card">

          <div className="ip-session-top">
            <span className="ip-tag">AI Mock Interview</span>
            <span className="ip-tag">{difficulty}</span>
            <span className="ip-progress-text">
              Question {currentIndex + 1} of {questions.length}
            </span>
          </div>

          <div className="ip-progress-track">
            <div
              className="ip-progress-fill"
              style={{
                width: `${((currentIndex + 1) / questions.length) * 100}%`,
              }}
            />
          </div>

          <div className="ip-ai-question-meta">
            <span className="ip-question-topic">
              {currentQuestion.topic}
            </span>
            <span className="ip-tag">
              {currentQuestion.questionType}
            </span>
          </div>

          <h2 className="ip-question-title">
            {currentQuestion.questionText}
          </h2>

          {/* ANSWER INPUT WITH MICROPHONE */}
          <div className="ip-answer-header">
            <label className="ip-field-label" htmlFor="ip-answer">
              Your answer
            </label>

            <button
              type="button"
              className={`ip-mic-btn ${listening ? "ip-mic-active" : ""}`}
              onClick={toggleVoiceInput}
              disabled={!!evaluation || submitting}
              aria-label={listening ? "Stop recording" : "Start voice recording"}
              title={listening ? "Stop recording" : "Answer using microphone"}
            >
              {listening ? <MicOff size={18} /> : <Mic size={18} />}
              <span>{listening ? "Stop Recording" : "Speak Answer"}</span>
            </button>
          </div>

          {listening && (
            <div className="ip-listening-indicator">
              <span className="ip-recording-dot" />
              Listening... Speak clearly into your microphone.
            </div>
          )}

          <textarea
            id="ip-answer"
            className="ip-answer-input"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Type your answer here or click Speak Answer to use your microphone..."
            rows={7}
            disabled={!!evaluation || submitting}
          />

          <p className="ip-voice-hint">
            <Mic size={14} />
            You can speak your answer and edit the transcribed text before submitting.
          </p>

          {!evaluation ? (
            <button
              className="ip-primary-btn"
              onClick={submitAnswer}
              disabled={submitting || !answer.trim()}
            >
              {submitting
                ? <LoaderCircle className="ip-spin" size={17} />
                : <Send size={17} />}
              {submitting ? "Evaluating..." : "Submit Answer"}
            </button>
          ) : (

            /* AI EVALUATION */
            <div className="ip-evaluation">

              <div className="ip-score-line">
                <CheckCircle2 size={21} />
                <strong>Your score: {evaluation.score}/10</strong>
              </div>

              <p className="ip-evaluation-feedback">
                {evaluation.feedback}
              </p>

              <div className="ip-ai-score-grid">
                {[
                  ["Accuracy", evaluation.accuracy],
                  ["Relevance", evaluation.relevance],
                  ["Clarity", evaluation.clarity],
                  ["Completeness", evaluation.completeness],
                ].map(([label, score]) => (
                  <div className="ip-ai-score-item" key={label}>
                    <span>{label}</span>
                    <strong>{score}/10</strong>
                  </div>
                ))}
              </div>

              {evaluation.strengths.length > 0 && (
                <div className="ip-feedback-section">
                  <h3>
                    <CheckCircle2 size={17} />
                    Strengths
                  </h3>
                  <ul>
                    {evaluation.strengths.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {evaluation.weaknesses.length > 0 && (
                <div className="ip-feedback-section">
                  <h3>
                    <CircleHelp size={17} />
                    Areas to Improve
                  </h3>
                  <ul>
                    {evaluation.weaknesses.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {evaluation.improvedAnswer && (
                <>
                  <button
                    className="ip-secondary-btn"
                    onClick={() =>
                      setShowImprovedAnswer((value) => !value)
                    }
                  >
                    {showImprovedAnswer
                      ? "Hide Improved Answer"
                      : "View Improved Answer"}
                  </button>

                  {showImprovedAnswer && (
                    <div className="ip-correct-answer">
                      <h3>AI Suggested Answer</h3>
                      <p>{evaluation.improvedAnswer}</p>
                    </div>
                  )}
                </>
              )}

              {evaluation.recommendations.length > 0 && (
                <div className="ip-feedback-section">
                  <h3>Recommendations</h3>
                  <ul>
                    {evaluation.recommendations.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {currentIndex < questions.length - 1 ? (
                <button
                  className="ip-primary-btn"
                  onClick={nextQuestion}
                >
                  Next Question
                </button>
              ) : (
                <button
                  className="ip-primary-btn"
                  onClick={completeInterview}
                  disabled={completing}
                >
                  {completing
                    ? <LoaderCircle className="ip-spin" size={17} />
                    : <Trophy size={17} />}
                  {completing
                    ? "Preparing Report..."
                    : "Complete Interview"}
                </button>
              )}
            </div>
          )}
        </section>

      ) : (

        /* INTERVIEW CONFIGURATION */
        <section className="ip-card">

          <div className="ip-card-heading">
            <Sparkles size={22} />
            <h2>Configure Your AI Interview</h2>
          </div>

          <p className="ip-muted">
            Select your resume and interview preferences. Gemini will
            generate questions based on your actual skills, projects
            and experience.
          </p>

          <div className="ip-resume-selection">
            <label htmlFor="ip-resume">
              <FileText size={17} />
              Select Your Resume
            </label>

            <select
              id="ip-resume"
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value)}
              disabled={resumes.length === 0}
            >
              {resumes.length === 0 ? (
                <option value="">No uploaded resumes found</option>
              ) : (
                resumes.map((resume) => {
                  const filename = resume.originalName;
                  const title = resume.title || "My Resume";

                  const label = filename
                    ? `${title} — ${filename}`
                    : `${title} — ID ${resume._id.slice(-6)}`;

                  return (
                    <option key={resume._id} value={resume._id}>
                      {label}
                    </option>
                  );
                })
              )}
            </select>
          </div>

          <div className="ip-filters">
            <div>
              <label htmlFor="ip-interview-type">Interview Type</label>
              <select
                id="ip-interview-type"
                value={interviewType}
                onChange={(e) => setInterviewType(e.target.value)}
              >
                <option value="Technical">Technical</option>
                <option value="HR">HR</option>
                <option value="Mixed">Mixed</option>
              </select>
            </div>

            <div>
              <label htmlFor="ip-difficulty">Difficulty Level</label>
              <select
                id="ip-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <label htmlFor="ip-question-count">Number of Questions</label>
              <select
                id="ip-question-count"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
              >
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
                <option value={20}>20 Questions</option>
              </select>
            </div>
          </div>

          {resumes.length === 0 && (
            <div className="ip-empty">
              <FileText size={30} />
              <h3>No Resume Available</h3>
              <p>
                Upload a resume through Resume Analyzer before
                generating an AI interview.
              </p>
            </div>
          )}

          <button
            className="ip-primary-btn ip-start-btn"
            onClick={generateInterview}
            disabled={starting || !resumeId}
          >
            {starting
              ? <LoaderCircle className="ip-spin" size={18} />
              : <Sparkles size={18} />}
            {starting
              ? "Generating Personalised Interview..."
              : "Generate AI Interview"}
          </button>
        </section>
      )}

      {/* INTERVIEW HISTORY */}
      {!sessionId && !finalResult && (
        <section className="ip-card ip-history">

          <div className="ip-card-heading">
            <Clock size={21} />
            <h2>AI Interview History</h2>
          </div>

          {history.length === 0 ? (
            <div className="ip-history-empty">
              <p>No AI interviews yet.</p>
              <span>
                Your CV-based interview sessions will appear here.
              </span>
            </div>
          ) : (
            <div className="ip-history-list">
              {history.map((item) => (
                <div className="ip-history-item" key={item._id}>
                  <div className="ip-history-info">
                    <strong>{item.category}</strong>
                    <span>
                      CV-Based · {item.difficulty} ·{" "}
                      {item.questions?.length || 0} questions
                    </span>
                    <small>
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString()
                        : ""}
                    </small>
                  </div>

                  <div className="ip-history-score">
                    <strong>{item.totalScore ?? 0}</strong>
                    <span>points</span>
                    <small>{item.status}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

export default InterviewPractice;
