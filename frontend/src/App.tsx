import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SmoothScroll } from './components/layout/SmoothScroll';
import { Preloader } from './components/layout/Preloader';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { DeferredSection } from './components/common/DeferredSection';
import { HeroSection } from './components/sections/HeroSection';
import { HeroSpotifyPlayer } from './components/sections/HeroSpotifyPlayer';
import { useSiteMeta } from './hooks/useSiteMeta';
import { useDynamicFavicon } from './hooks/useDynamicFavicon';
import { DEFAULT_HERO_META, type HeroMetaConfig } from './types/siteMeta';

// Code-split 3D canvas, below-the-fold sections, and admin routes so entry bundle stays lightweight and fast
const CanvasBackground = lazy(() =>
  import('./components/3d/CanvasBackground').then((m) => ({ default: m.CanvasBackground }))
);
const AboutSection = lazy(() =>
  import('./components/sections/AboutSection').then((m) => ({ default: m.AboutSection }))
);
const ProjectGallery = lazy(() =>
  import('./components/sections/ProjectGallery').then((m) => ({ default: m.ProjectGallery }))
);
const ExperienceTimeline = lazy(() =>
  import('./components/sections/ExperienceTimeline').then((m) => ({ default: m.ExperienceTimeline }))
);
const ContactSection = lazy(() =>
  import('./components/sections/ContactSection').then((m) => ({ default: m.ContactSection }))
);
const AdminLogin = lazy(() =>
  import('./pages/AdminLogin').then((m) => ({ default: m.AdminLogin }))
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

function GlobalBranding() {
  const { data: rawHeroData } = useSiteMeta('hero', DEFAULT_HERO_META);
  const hero = { ...DEFAULT_HERO_META, ...rawHeroData } as HeroMetaConfig;
  useDynamicFavicon(hero.browserIconUrl);
  return null;
}

function PublicPortfolio() {
  // Only block the initial reveal on above-the-fold Hero data; below-the-fold sections load on scroll
  const { loading: heroLoading } = useSiteMeta('hero', DEFAULT_HERO_META);
  const isDataReady = !heroLoading;

  return (
    <>
      {/* Interactive Cyber-Preloader with Shutter Exit */}
      <Preloader isReady={isDataReady} />

      <SmoothScroll>
        <Suspense fallback={null}>
          <CanvasBackground />
        </Suspense>

        <div>
          {/* 1. Dynamic Hero Section with 3D Foreground Elements */}
          <HeroSection />

          {/* 2. About Me, Skills Matrix & Philosophy (deferred until near viewport) */}
          <DeferredSection id="about" minHeight={700}>
            <AboutSection />
          </DeferredSection>

          {/* 3. Application Development Project Gallery & Detail Modals (deferred until near viewport) */}
          <DeferredSection id="projects" minHeight={800}>
            <ProjectGallery />
          </DeferredSection>

          {/* 4. Experience & Career Interactive Timeline (deferred until near viewport) */}
          <DeferredSection id="experience" minHeight={700}>
            <ExperienceTimeline />
          </DeferredSection>

          {/* 5. Contact & Collaboration Section (deferred until near viewport) */}
          <DeferredSection id="contact" minHeight={500}>
            <ContactSection />
          </DeferredSection>
        </div>
      </SmoothScroll>

      {/* Global Spotify Floating Player anchored to highest foreground */}
      <HeroSpotifyPlayer />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <GlobalBranding />
        <BrowserRouter>
          <Suspense fallback={<div className="min-h-screen bg-[#08080a]" />}>
            <Routes>
              {/* Public Website */}
              <Route path="/" element={<PublicPortfolio />} />

              {/* Admin Login & Fallbacks */}
              <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
              <Route path="/admin/login" element={<AdminLogin />} />

              {/* Protected Admin Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
