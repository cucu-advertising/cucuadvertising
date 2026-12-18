import React, { useState, useEffect, useRef, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation, useParams, Navigate } from "react-router-dom";
// Components
import { Navbar } from "./components/Navbar";
import { LeadPopupGate } from "./components/LeadPopupGate";
import { onIntroDone } from "./motion/core";
import { ComingSoon } from "./components/UIComponents";
import gsap from "gsap";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { allProjects } from "./constants/projects";
import useSeo from "./hooks/useSeo";
import { SEO } from "./constants/seo";

// Register GSAP Plugin
gsap.registerPlugin(ScrollTrigger);

// Pages (Lazy Loaded for Speed)
// The homepage is where most visits start, so it ships with the main bundle
// instead of waiting for a second download. Every other page loads on demand.
import { HomePage } from "./pages/HomePage";
const WorkPage = React.lazy(() => import("./pages/WorkPage").then(m => ({ default: m.WorkPage })));
const ShowcasePage = React.lazy(() => import("./pages/ShowcasePage").then(m => ({ default: m.ShowcasePage })));
const ClientsPage = React.lazy(() => import("./pages/ClientsPage").then(m => ({ default: m.ClientsPage })));
const ServicesPage = React.lazy(() => import("./pages/ServicesPage").then(m => ({ default: m.ServicesPage })));
const AboutPage = React.lazy(() => import("./pages/AboutPage").then(m => ({ default: m.AboutPage })));
const ContactPage = React.lazy(() => import("./pages/ContactPage").then(m => ({ default: m.ContactPage })));
const CareersPage = React.lazy(() => import("./pages/CareersPage").then(m => ({ default: m.CareersPage })));
const JobPage = React.lazy(() => import("./pages/JobPage").then(m => ({ default: m.JobPage })));
const ThankYouPage = React.lazy(() => import("./pages/ThankYouPage").then(m => ({ default: m.ThankYouPage })));
const BlogsPage = React.lazy(() => import("./pages/BlogsPage").then(m => ({ default: m.BlogsPage })));
const BlogPostPage = React.lazy(() => import("./pages/BlogPostPage").then(m => ({ default: m.BlogPostPage })));
const ProjectDetailPage = React.lazy(() => import("./pages/ProjectDetailPage").then(m => ({ default: m.ProjectDetailPage })));

const createSlug = (title) => {
  if (!title) return "";
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
};

// /portfolio/<project> is another way of writing /project/<project>.
function PortfolioAlias() {
  const { slug } = useParams();
  return <Navigate to={`/project/${slug}`} replace />;
}

function ProjectRouteWrapper({ setPage, setSelectedProject, latestProjectRef }) {
  const { slug: rawSlug } = useParams();
  // Addresses that changed when a project was renamed still open the project.
  // Old addresses that should still land somewhere sensible.
  const RENAMED = { "ark-groups": "ark-group", "ravasa-retreat-exterior": "ravasa-retreat-nature", "square": "b-square", "harry-s-new-york": "harrys-new-york" };
  const slug = RENAMED[rawSlug] || rawSlug;
  const project = allProjects.find(p => (p.slug || createSlug(p.title)) === slug);

  useEffect(() => {
    if (project) {
      latestProjectRef.current = project;
      setSelectedProject(project);
    }
  }, [project, setSelectedProject, latestProjectRef]);

  if (!project) {
    return <Navigate to="/portfolio" replace />;
  }
  if (slug !== rawSlug) {
    return <Navigate to={`/project/${slug}`} replace />;
  }

  return (
    <ProjectDetailPage
      project={project}
      onBack={() => setPage("work")}
      setPage={setPage}
      setSelectedProject={setSelectedProject}
    />
  );
}

// /team is a placeholder for now, with its own title and canonical address.
function TeamPage({ onBack }) {
  useSeo(SEO.team);
  return <ComingSoon title="Our Team" onBack={onBack} />;
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedProject, setSelectedProject] = useState(() => {
    const saved = localStorage.getItem("cta_current_project");
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const latestProjectRef = useRef(selectedProject);
  const handleSetSelectedProject = (proj) => {
    latestProjectRef.current = proj;
    setSelectedProject(proj);
  };

  // Map active location back to semantic 'page' strings for Navbar active triggers
  let page = "home";
  const path = location.pathname;
  if (path.startsWith("/portfolio")) page = "work";
  else if (path.startsWith("/showcase")) page = "showcase";
  else if (path.startsWith("/services")) page = "services";
  else if (path.startsWith("/about")) page = "about";
  else if (path.startsWith("/clients")) page = "clients";
  else if (path.startsWith("/contact")) page = "contact";
  else if (path.startsWith("/careers")) page = "careers";
  else if (path.startsWith("/team")) page = "team";
  else if (path.startsWith("/blogs")) page = "blogs";
  else if (path.startsWith("/project")) page = "project-detail";

  // Persistence Hook
  useEffect(() => {
    localStorage.setItem("cta_current_page", page);
    if (selectedProject) {
      localStorage.setItem("cta_current_project", JSON.stringify(selectedProject));
    } else {
      localStorage.removeItem("cta_current_project");
    }
  }, [page, selectedProject]);

  // Intercept setPage navigation triggers cleanly
  const setPage = (targetPage) => {
    if (targetPage === "home") navigate("/");
    else if (targetPage === "work") navigate("/portfolio");
    else if (targetPage === "showcase") navigate("/showcase");
    else if (targetPage === "services") navigate("/services");
    else if (targetPage === "about") navigate("/about");
    else if (targetPage === "clients") navigate("/clients");
    else if (targetPage === "contact") navigate("/contact");
    else if (targetPage === "careers") navigate("/careers");
    else if (targetPage === "team") navigate("/team");
    else if (targetPage === "project-detail") {
      const proj = latestProjectRef.current;
      if (proj) {
        navigate(`/project/${proj.slug || createSlug(proj.title)}`);
      } else {
        navigate("/portfolio");
      }
    } else {
      navigate(`/${targetPage}`);
    }
  };

  // 1. Lenis Smooth Scrolling Initialization with GSAP Sync
  useEffect(() => {
    // Initialize Lenis
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });

    // Store lenis on window for global access (useful for scroll locking in components)
    window.lenis = lenis;

    // Sync ScrollTrigger with Lenis
    lenis.on("scroll", ScrollTrigger.update);

    // Use GSAP's ticker to drive Lenis's RAF loop
    const tick = (time) => lenis.raf(time * 1000); // convert to milliseconds
    gsap.ticker.add(tick);


    // Optional: Reset ScrollTrigger on refresh
    ScrollTrigger.refresh();

    // Lenis wants lag smoothing off, but while the opening plays a busy main
    // thread must not make its timeline jump ahead — so switch once it is done.
    const offIntro = onIntroDone(() => gsap.ticker.lagSmoothing(0));

    return () => {
      offIntro();
      gsap.ticker.remove(tick);
      lenis.destroy();
      window.lenis = null;
    };
  }, []);

  // Set loaded state immediately
  useEffect(() => {
    window.__cucuLoaded = true;
    window.dispatchEvent(new Event("cucu:loaded"));
  }, []);

  // Every new page starts at the top. Lenis keeps its own scroll target, so a
  // plain window.scrollTo isn't enough if the old page was still gliding —
  // stop Lenis and jump it to 0 too. Runs on the route change and again once
  // the old page has finished fading out and the new one is mounted.
  const scrollToTop = useCallback(() => {
    if (window.lenis) window.lenis.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  }, []);

  useEffect(() => {
    scrollToTop();
  }, [location.pathname, scrollToTop]);

  return (
    <div className="font-sans bg-[#050505] min-h-screen text-[#F0F0F0] selection:bg-[#8CF2C6] selection:text-[#050505] overflow-x-clip">
      <Navbar />
      <LeadPopupGate />

      <div id="main">
      <AnimatePresence mode="wait" onExitComplete={scrollToTop}>
        <React.Suspense fallback={null}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<HomePage setPage={setPage} setSelectedProject={handleSetSelectedProject} />} />
            <Route path="/portfolio" element={<WorkPage setPage={setPage} setSelectedProject={handleSetSelectedProject} />} />
            <Route path="/showcase" element={<ShowcasePage key="showcase" setPage={setPage} />} />
            <Route path="/services" element={<ServicesPage key="services" setPage={setPage} />} />
            <Route path="/about" element={<AboutPage key="about" setPage={setPage} />} />
            <Route path="/clients" element={<ClientsPage key="clients" setPage={setPage} />} />
            <Route path="/contact" element={<ContactPage key="contact" setPage={setPage} />} />
            <Route path="/contact/thankyou" element={<ThankYouPage />} />
            <Route path="/team" element={<TeamPage key="team" onBack={() => setPage("home")} />} />
            <Route path="/careers" element={<CareersPage key="careers" setPage={setPage} />} />
            <Route path="/careers/:slug" element={<JobPage />} />
            <Route path="/blogs" element={<BlogsPage />} />
            <Route path="/blogs/:slug" element={<BlogPostPage />} />
            <Route path="/blog" element={<Navigate to="/blogs" replace />} />
            <Route path="/project/:slug" element={<ProjectRouteWrapper setPage={setPage} setSelectedProject={handleSetSelectedProject} latestProjectRef={latestProjectRef} />} />
            {/* The portfolio used to live at /work: old links still arrive. */}
            <Route path="/work" element={<Navigate to="/portfolio" replace />} />
            <Route path="/portfolio/:slug" element={<PortfolioAlias />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </React.Suspense>
      </AnimatePresence>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
