import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { LandingPage } from "@/pages/public/LandingPage";

// Route-level code splitting keeps the initial homepage bundle lean and fast
const BrowseRequestsPage = lazy(() =>
  import("@/pages/app/BrowseRequestsPage").then((m) => ({ default: m.BrowseRequestsPage }))
);
const CommunityMapPage = lazy(() =>
  import("@/pages/app/CommunityMapPage").then((m) => ({ default: m.CommunityMapPage }))
);
const HowItWorksPage = lazy(() =>
  import("@/pages/public/HowItWorksPage").then((m) => ({ default: m.HowItWorksPage }))
);
const PrivacySafetyPage = lazy(() =>
  import("@/pages/public/PrivacySafetyPage").then((m) => ({ default: m.PrivacySafetyPage }))
);
const LoginPage = lazy(() =>
  import("@/pages/app/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const DashboardPage = lazy(() =>
  import("@/pages/app/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const NewRequestPage = lazy(() =>
  import("@/pages/app/NewRequestPage").then((m) => ({ default: m.NewRequestPage }))
);
const RequestDetailPage = lazy(() =>
  import("@/pages/app/RequestDetailPage").then((m) => ({ default: m.RequestDetailPage }))
);
const VolunteerDeliveryPage = lazy(() =>
  import("@/pages/app/VolunteerDeliveryPage").then((m) => ({ default: m.VolunteerDeliveryPage }))
);
const AdminTriagePage = lazy(() =>
  import("@/pages/app/AdminTriagePage").then((m) => ({ default: m.AdminTriagePage }))
);
const NotFoundPage = lazy(() =>
  import("@/pages/public/NotFoundPage").then((m) => ({ default: m.NotFoundPage }))
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <LoadingSkeleton variant="list" count={3} label="Loading page..." />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage requestAidPath="/requests/new" />} />
            <Route path="/browse" element={<BrowseRequestsPage />} />
            <Route path="/map" element={<CommunityMapPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/privacy" element={<PrivacySafetyPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests/new"
              element={
                <ProtectedRoute allowedRoles={["requester", "admin"]}>
                  <NewRequestPage />
                </ProtectedRoute>
              }
            />
            <Route path="/requests/:id" element={<RequestDetailPage />} />
            <Route
              path="/volunteer"
              element={
                <ProtectedRoute allowedRoles={["volunteer", "admin"]}>
                  <VolunteerDeliveryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminTriagePage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
