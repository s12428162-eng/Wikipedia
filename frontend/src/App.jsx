import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import LiveMonitoring from "./pages/LiveMonitoring";
import Dashboard from "./pages/Dashboard";
import ArticlesAnalytics from "./pages/ArticlesAnalytics";
import HLLEvaluation from "./pages/HLLEvaluation";
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="live" element={<LiveMonitoring />} />
          <Route path="articles" element={<ArticlesAnalytics />} />
          <Route path="evaluation" element={<HLLEvaluation />} />
          <Route path="*" element={<Navigate to="/live" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
