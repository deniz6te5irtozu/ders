import { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import '@/App.css';
import Dashboard from '@/pages/Dashboard';
import RecordsPage from '@/pages/RecordsPage';
import GradesPage from '@/pages/GradesPage';
import HomeworkPage from '@/pages/HomeworkPage';
import PlusMinusPage from '@/pages/PlusMinusPage';
import ExportPage from '@/pages/ExportPage';
import CounselingPage from '@/pages/CounselingPage';
import SettingsPage from '@/pages/SettingsPage';
import AboutPage from '@/pages/AboutPage';
import StudentDetailPage from '@/pages/StudentDetailPage';
import { Toaster } from '@/components/ui/sonner';

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/records" element={<RecordsPage />} />
          <Route path="/grades" element={<GradesPage />} />
          <Route path="/homework" element={<HomeworkPage />} />
          <Route path="/plusminus" element={<PlusMinusPage />} />
          <Route path="/export" element={<ExportPage />} />
          <Route path="/counseling" element={<CounselingPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/student/:studentId" element={<StudentDetailPage />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;