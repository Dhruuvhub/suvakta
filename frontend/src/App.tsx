import { lazy, Suspense, useMemo } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { MemberRanks } from "@/components/RankFrame";
import { useClubData } from "@/components/Portal";
import { SmoothScroll } from "@/components/SmoothScroll";
import { ScrollManager } from "@/components/ScrollManager";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { TransitionProvider } from "@/context/TransitionContext";
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { SignUpPage } from "@/pages/SignUpPage";
import { LeaderboardPage } from "@/pages/LeaderboardPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { DashboardPage } from "@/pages/DashboardPage";
import { AdminPage } from "@/pages/AdminPage";
import { ResourcesPage } from "@/pages/ResourcesPage";
import { PublicMemberPage } from "@/components/PublicMemberCard";

const AboutPage = lazy(() => import("@/pages/about/AboutPage"));

// Only load the WebGL gallery and its slider when someone opens the gallery.
const GalleryPage = lazy(() =>
  import("@/pages/GalleryPage").then(({ GalleryPage }) => ({ default: GalleryPage })),
);

// The dashboard and leaderboard already return ranks with their own data.
function RankedPages() {
  const { isAuthenticated } = useAuth();
  const { data } = useClubData<{ podium: { id: string; rank: number }[] }>(
    isAuthenticated ? "/api/leaderboard/podium" : null,
    20000,
  );
  const ranks = useMemo(
    () => new Map(data?.podium.map(({ id, rank }) => [id, rank])),
    [data],
  );
  return (
    <MemberRanks.Provider value={ranks}>
      <Outlet />
    </MemberRanks.Provider>
  );
}

function AppRoutes() {
  return (
    <div className="min-h-full w-full">
      <Routes>
        <Route path="/about" element={
          <Suspense fallback={<div role="status" className="grid min-h-dvh place-items-center bg-suvakta-50 text-suvakta-800">Loading About…</div>}>
            <AboutPage />
          </Suspense>
        } />
        <Route path="/members/:memberId" element={<PublicMemberPage />} />
        <Route element={<RankedPages />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/gallery" element={
            <Suspense fallback={<div role="status" className="grid min-h-dvh place-items-center bg-[#090909] text-white">Loading gallery…</div>}>
              <GalleryPage />
            </Suspense>
          } />
          <Route path="/admin/members/:memberId" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/resources" element={<ProtectedRoute><ResourcesPage /></ProtectedRoute>} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <LeaderboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export const App = () => {
  return (
    <AuthProvider>
      <TransitionProvider>
        <SmoothScroll>
          <div className="section-copy relative min-h-full w-full overflow-x-clip bg-suvakta-50 font-quicksand font-medium text-suvakta-900">
            <ScrollManager />
            <ErrorBoundary>
              <AppRoutes />
            </ErrorBoundary>
          </div>
        </SmoothScroll>
      </TransitionProvider>
    </AuthProvider>
  );
};
