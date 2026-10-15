import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import "@/App.css";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import AppShell from "@/components/layout/AppShell";
import { Splash } from "@/components/layout/PageHeader";
import LoginPage from "@/pages/LoginPage";
import TodayPage from "@/pages/TodayPage";
import UniPage from "@/pages/UniPage";
import CalendarPage from "@/pages/CalendarPage";
import TodosPage from "@/pages/TodosPage";
import PlannerPage from "@/pages/PlannerPage";
import SettingsPage from "@/pages/SettingsPage";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-full bg-canvas"><Splash /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster position="top-center" theme={theme} richColors toastOptions={{ style: { borderRadius: 16, marginTop: "env(safe-area-inset-top)" } }} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<Protected><AppShell /></Protected>}>
              <Route path="/" element={<TodayPage />} />
              <Route path="/uni" element={<UniPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/todos" element={<TodosPage />} />
              <Route path="/planner" element={<PlannerPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ThemedToaster />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
