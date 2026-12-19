import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { AdminTriagePage } from "@/pages/app/AdminTriagePage";
import { CommunityMapPage } from "@/pages/app/CommunityMapPage";
import { LoginPage } from "@/pages/app/LoginPage";
import { NewRequestPage } from "@/pages/app/NewRequestPage";
import { RequestDetailPage } from "@/pages/app/RequestDetailPage";
import { VolunteerDeliveryPage } from "@/pages/app/VolunteerDeliveryPage";

export function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<Navigate to="/browse" replace />} />
          <Route path="/browse" element={<CommunityMapPage />} />
          <Route path="/login" element={<LoginPage />} />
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
          <Route path="*" element={<Navigate to="/browse" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
