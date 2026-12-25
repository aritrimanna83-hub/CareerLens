
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  Link,
  useNavigate,
} from "react-router-dom";

import {
  LayoutDashboard,
  FileText,
  BriefcaseBusiness,
  MessageSquare,
  Settings,
  LogOut,
  ArrowUpRight,
  ArrowRight,
  UploadCloud,
  Target,
  BookOpenCheck,
  ChartNoAxesCombined,
  FileSearch,
  Menu,
  X,
  UserRound,
} from "lucide-react";

import { useAuth } from "./context/AuthContext";
import api from "./services/api";

import ThemeToggle from "./components/ThemeToggle";
import ResumeAnalyzer from "./pages/ResumeAnalyzer";
import JobMatching from "./pages/JobMatching";
import InterviewPractice from "./pages/InterviewPractice";
import Login from "./pages/Login";
import Register from "./pages/Register";

import "./App.css";

function LoadingScreen() {
  return (
    <div className="auth-loading">
      <div className="loading-spinner" />
      <p>Loading CareerLens...</p>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return user ? children : <Navigate to="/login" replace />;
}

function Placeholder({ title }) {
  return (
    <div className="placeholder-page">
      <div className="placeholder-icon">
        <Settings size={32} />
      </div>
      <h1>{title}</h1>
      <p>This section is being prepared.</p>
      <Link to="/" className="primary-button">
        Back to Dashboard <ArrowRight size={17} />
      </Link>
    </div>
  );
}

function Sidebar({ mobileOpen, closeMobile }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navigation = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Resume Analyzer", path: "/resume", icon: FileText },
    { name: "Job Matching", path: "/jobs", icon: BriefcaseBusiness },
    { name: "Interview Practice", path: "/interview", icon: MessageSquare },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <>
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={closeMobile} />
      )}

      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-symbol">C</div>
          <div>
            <h2>CareerLens</h2>
            <span>CAREER DEVELOPMENT</span>
          </div>
          <button className="mobile-close" onClick={closeMobile}>
            <X size={21} />
          </button>
        </div>

        <div className="sidebar-section-label">MAIN MENU</div>

        <nav className="sidebar-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={closeMobile}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={20} strokeWidth={2} />
                <span>{item.name}</span>
                {item.path === "/" && (
                  <span className="active-indicator" />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-section-label">PREFERENCES</div>

          <NavLink
            to="/settings"
            onClick={closeMobile}
            className="sidebar-link"
          >
            <Settings size={20} />
            <span>Settings</span>
          </NavLink>

          <div className="sidebar-user">
            <div className="user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="user-details">
              <strong>{user?.name || "User"}</strong>
              <span>{user?.email || "CareerLens Member"}</span>
            </div>

            <button
              className="logout-button"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function Dashboard() {
  const { user } = useAuth();

  const [stats, setStats] = useState({
    totalResumes: 0,
    totalPracticeSessions: 0,
    totalCompletedSessions: 0,
    averageScore: 0,
  });

  const [recentResumes, setRecentResumes] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const firstName = user?.name?.split(" ")[0] || "there";


useEffect(() => {
  const fetchDashboardData = async () => {
    try {
      const [statsResponse, resumesResponse] = await Promise.allSettled([
        api.get("/dashboard/stats"),
        api.get("/resumes/my-resumes"),
      ]);

      // Fetch dashboard statistics
      if (statsResponse.status === "fulfilled") {
        const responseData = statsResponse.value?.data || {};

        const data =
          responseData.dashboard ||
          responseData.stats ||
          responseData.data ||
          responseData;

        setStats((previous) => ({
          ...previous,
          ...data,
        }));
      }

      // Fetch recent resumes
      if (resumesResponse.status === "fulfilled") {
        const responseData = resumesResponse.value?.data;

        const resumes =
          responseData?.resumes ||
          responseData?.data?.resumes ||
          responseData?.data ||
          [];

        setRecentResumes(Array.isArray(resumes) ? resumes : []);
      }
    } catch (error) {
      console.error("Dashboard loading error:", error);
    } finally {
      setLoadingData(false);
    }
  };

  fetchDashboardData();
}, []);


  const metricCards = [
    {
      title: "Total Resumes",
      value: stats.totalResumes ?? 0,
      description: "Uploaded documents",
      icon: FileText,
      className: "metric-blue",
      link: "/resume",
    },
    {
      title: "Practice Sessions",
      value: stats.totalPracticeSessions ?? 0,
      description: "Total practice sessions",
      icon: BookOpenCheck,
      className: "metric-purple",
      link: "/interview",
    },
    {
      title: "Completed Sessions",
      value: stats.totalCompletedSessions ?? 0,
      description: "Successfully completed",
      icon: ChartNoAxesCombined,
      className: "metric-green",
      link: "/interview",
    },
    {
      title: "Average Score",
      value: `${stats.averageScore ?? 0}%`,
      description: "Your practice performance",
      icon: Target,
      className: "metric-orange",
      link: "/interview",
    },
  ];

  const workspaceCards = [
    {
      title: "Resume Analyzer",
      description:
        "Analyze your resume, identify missing sections and improve its overall quality.",
      icon: FileSearch,
      link: "/resume",
      number: "01",
      color: "workspace-blue",
      action: "Analyze Resume",
    },
    {
      title: "AI Job Matching",
      description:
        "Compare your resume with job descriptions and discover your skill gaps.",
      icon: Target,
      link: "/jobs",
      number: "02",
      color: "workspace-purple",
      action: "Match a Job",
    },
    {
      title: "Interview Practice",
      description:
        "Practice interview questions, evaluate your answers and improve your confidence.",
      icon: MessageSquare,
      link: "/interview",
      number: "03",
      color: "workspace-green",
      action: "Start Practicing",
    },
  ];

  return (
    <div className="app-layout">
      <Sidebar
        mobileOpen={mobileOpen}
        closeMobile={() => setMobileOpen(false)}
      />

      <main className="main-content">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={23} />
          </button>

          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>Dashboard</strong>
          </div>

          <div className="topbar-actions">
            <ThemeToggle />

            <div className="topbar-profile">
              <div className="topbar-avatar">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <span>{firstName}</span>
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-section">
            <div className="welcome-copy">
              <div className="welcome-brand">
                <span>Career</span>
                <span>Lens</span>
              </div>

              <h1>Welcome back, {firstName}!</h1>

              <p>
                Your career journey continues here. Track your progress,
                improve your resume and prepare for new opportunities.
              </p>
            </div>

            <div className="welcome-decoration">
              <div className="decoration-circle circle-one" />
              <div className="decoration-circle circle-two" />
              <div className="welcome-decoration-icon">
                <ChartNoAxesCombined size={43} />
              </div>
            </div>
          </section>

          <section className="section-block">
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">YOUR OVERVIEW</span>
                <h2>Dashboard Overview</h2>
                <p>A quick look at your career preparation progress.</p>
              </div>
            </div>

            <div className="metrics-grid">
              {metricCards.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    to={item.link}
                    className="metric-card"
                    key={item.title}
                  >
                    <div className="metric-card-top">
                      <div className={`metric-icon ${item.className}`}>
                        <Icon size={23} />
                      </div>
                      <ArrowUpRight
                        className="metric-arrow"
                        size={19}
                      />
                    </div>

                    <div className="metric-information">
                      <h3>{item.title}</h3>
                      <div className="metric-value">
                        {loadingData ? "—" : item.value}
                      </div>
                      <p>{item.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="section-block workspace-section">
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">GET STARTED</span>
                <h2>Your Career Workspace</h2>
                <p>Everything you need to move forward in your career.</p>
              </div>
            </div>

            <div className="workspace-grid">
              {workspaceCards.map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    className={`workspace-card ${item.color}`}
                    key={item.title}
                  >
                    <div className="workspace-card-top">
                      <div className="workspace-icon">
                        <Icon size={25} />
                      </div>
                      <span className="workspace-number">
                        {item.number}
                      </span>
                    </div>

                    <h3>{item.title}</h3>
                    <p>{item.description}</p>

                    <Link to={item.link} className="workspace-action">
                      {item.action}
                      <ArrowRight size={18} />
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="section-block recent-section">
            <div className="section-heading recent-heading">
              <div>
                <span className="section-eyebrow">YOUR DOCUMENTS</span>
                <h2>Recent Resumes</h2>
                <p>Keep track of your uploaded resumes.</p>
              </div>

              <Link to="/resume" className="view-all-link">
                View All <ArrowRight size={17} />
              </Link>
            </div>

            <div className="recent-resumes-card">
              {loadingData ? (
                <div className="empty-state">
                  <div className="loading-spinner" />
                  <p>Loading your resumes...</p>
                </div>
              ) : recentResumes.length > 0 ? (
                <div className="resume-list">
                  {recentResumes.slice(0, 4).map((resume, index) => (
                    <div
                      className="resume-list-item"
                      key={resume._id || resume.id || index}
                    >
                      <div className="resume-file-icon">
                        <FileText size={21} />
                      </div>

                      <div className="resume-file-info">
                        <strong>
                          {resume.title ||
                            resume.originalName ||
                            `Resume ${index + 1}`}
                        </strong>
                        <span>
                          {resume.fileType || "Resume document"}
                        </span>
                      </div>

                      <Link
                        to="/resume"
                        className="resume-open-link"
                        aria-label="Open resume analyzer"
                      >
                        <ArrowUpRight size={19} />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <UploadCloud size={30} />
                  </div>
                  <h3>No resumes uploaded yet</h3>
                  <p>
                    Upload your first resume to begin analyzing your
                    professional profile.
                  </p>
                  <Link to="/resume" className="primary-button">
                    Upload Resume <ArrowRight size={17} />
                  </Link>
                </div>
              )}
            </div>
          </section>

          <footer className="dashboard-footer">
            <span>© {new Date().getFullYear()} CareerLens</span>
            <span>Designed to support your career journey.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/resume"
        element={
          <ProtectedRoute>
            <ResumeAnalyzer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/jobs"
        element={
          <ProtectedRoute>
            <JobMatching />
          </ProtectedRoute>
        }
      />

      <Route
        path="/interview"
        element={
          <ProtectedRoute>
            <InterviewPractice />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <Placeholder title="Admin Panel" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Placeholder title="Settings" />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
