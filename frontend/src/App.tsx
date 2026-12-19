import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { AdminTriagePage } from "@/pages/app/AdminTriagePage";
import { BrowseRequestsPage } from "@/pages/app/BrowseRequestsPage";
import { CommunityMapPage } from "@/pages/app/CommunityMapPage";
import { DashboardPage } from "@/pages/app/DashboardPage";
import { LoginPage } from "@/pages/app/LoginPage";
import { NewRequestPage } from "@/pages/app/NewRequestPage";
import { RequestDetailPage } from "@/pages/app/RequestDetailPage";
import { VolunteerDeliveryPage } from "@/pages/app/VolunteerDeliveryPage";
import { HowItWorksPage } from "@/pages/public/HowItWorksPage";
import { LandingPage } from "@/pages/public/LandingPage";
import { NotFoundPage } from "@/pages/public/NotFoundPage";
import { PrivacySafetyPage } from "@/pages/public/PrivacySafetyPage";

export function App() {
  return (
    <BrowserRouter>
      <AppShell>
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
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
