import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import { useAuth } from "./lib/auth";
import { AppDataProvider } from "./hooks/useAppData";
import { LoadingPane } from "./components/ui";

import MarketingLayout from "./components/marketing/MarketingLayout";
import AuthLayout from "./components/auth/AuthLayout";
import AppLayout from "./components/app/AppLayout";
import ScrollToTop from "./components/ScrollToTop";
import ErrorBoundary from "./components/ErrorBoundary";

// --- Marketing (small, loaded eagerly — this is the first paint) ------------
import Home from "./pages/marketing/Home";
import Tutors from "./pages/marketing/Tutors";
import TutorProfile from "./pages/marketing/TutorProfile";
import Subjects from "./pages/marketing/Subjects";
import Pricing from "./pages/marketing/Pricing";
import HowItWorks from "./pages/marketing/HowItWorks";
import University from "./pages/marketing/University";
import Career from "./pages/marketing/Career";
import Results from "./pages/marketing/Results";
import About from "./pages/marketing/About";
import Contact from "./pages/marketing/Contact";
import Faq from "./pages/marketing/Faq";
import Legal from "./pages/marketing/Legal";
import NotFound from "./pages/marketing/NotFound";

// --- Auth ------------------------------------------------------------------
import SignIn from "./pages/auth/SignIn";
import SignUp from "./pages/auth/SignUp";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import AuthCallback from "./pages/auth/AuthCallback";

// --- App (behind auth; split out of the marketing bundle) ------------------
const Overview = lazy(() => import("./pages/app/Overview"));
const Sessions = lazy(() => import("./pages/app/Sessions"));
const BookSession = lazy(() => import("./pages/app/BookSession"));
const Messages = lazy(() => import("./pages/app/Messages"));
const Billing = lazy(() => import("./pages/app/Billing"));
const ResourcesPage = lazy(() => import("./pages/app/Resources"));
const Settings = lazy(() => import("./pages/app/Settings"));
const Onboarding = lazy(() => import("./pages/app/Onboarding"));
const Availability = lazy(() => import("./pages/app/Availability"));
const Students = lazy(() => import("./pages/app/Students"));
const Earnings = lazy(() => import("./pages/app/Earnings"));
const Classroom = lazy(() => import("./pages/app/ClassroomPage"));

/** Sends logged-out visitors to sign-in, remembering where they were headed. */
function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingPane label="Checking your session…" className="min-h-screen" />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

/** Tutor-only areas (availability, students, earnings). */
function RequireTutor({ children }) {
  const { isTutor, loading } = useAuth();
  if (loading) return <LoadingPane className="min-h-screen" />;
  if (!isTutor) return <Navigate to="/app" replace />;
  return children;
}

/** Keeps signed-in users out of the sign-in/sign-up screens. */
function RedirectIfAuthed({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingPane className="min-h-screen" />;
  if (user) return <Navigate to={location.state?.from?.pathname || "/app"} replace />;
  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ScrollToTop />
      <Routes>
        {/* ---------------- Public marketing site ---------------- */}
        <Route element={<MarketingLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/tutors" element={<Tutors />} />
          <Route path="/tutors/:slug" element={<TutorProfile />} />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/university" element={<University />} />
          <Route path="/career" element={<Career />} />
          <Route path="/results" element={<Results />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/legal/:doc" element={<Legal />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* ---------------- Auth ---------------- */}
        <Route element={<AuthLayout />}>
          <Route
            path="/login"
            element={
              <RedirectIfAuthed>
                <SignIn />
              </RedirectIfAuthed>
            }
          />
          <Route
            path="/signup"
            element={
              <RedirectIfAuthed>
                <SignUp />
              </RedirectIfAuthed>
            }
          />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/auth/reset-password" element={<ResetPassword />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
        </Route>

        {/* ---------------- Signed-in product ---------------- */}
        <Route
          path="/app/*"
          element={
            <RequireAuth>
              <AppDataProvider>
                <Suspense fallback={<LoadingPane className="min-h-screen" />}>
                  <Routes>
                    {/* The classroom is full-bleed: no sidebar, no chrome. */}
                    <Route path="classroom/:bookingId" element={<Classroom />} />

                    <Route element={<AppLayout />}>
                      <Route index element={<Overview />} />
                      <Route path="sessions" element={<Sessions />} />
                      <Route path="book" element={<BookSession />} />
                      <Route path="book/:tutorSlug" element={<BookSession />} />
                      <Route path="messages" element={<Messages />} />
                      <Route path="messages/:conversationId" element={<Messages />} />
                      <Route path="billing" element={<Billing />} />
                      <Route path="resources" element={<ResourcesPage />} />
                      <Route path="settings" element={<Settings />} />
                      <Route path="onboarding" element={<Onboarding />} />

                      <Route
                        path="availability"
                        element={
                          <RequireTutor>
                            <Availability />
                          </RequireTutor>
                        }
                      />
                      <Route
                        path="students"
                        element={
                          <RequireTutor>
                            <Students />
                          </RequireTutor>
                        }
                      />
                      <Route
                        path="earnings"
                        element={
                          <RequireTutor>
                            <Earnings />
                          </RequireTutor>
                        }
                      />
                      <Route path="*" element={<Navigate to="/app" replace />} />
                    </Route>
                  </Routes>
                </Suspense>
              </AppDataProvider>
            </RequireAuth>
          }
        />
      </Routes>
    </ErrorBoundary>
  );
}
