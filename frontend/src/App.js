import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ClassList from './pages/ClassList';
import StudentDetail from './pages/StudentDetail';
import GradeEntry from './pages/GradeEntry';
import Counseling from './pages/Counseling';
import HomeworkTracking from './pages/HomeworkTracking';
import Reports from './pages/Reports';
import '@/App.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/class-list" element={<ClassList />} />
        <Route path="/student/:id" element={<StudentDetail />} />
        <Route path="/grades" element={<GradeEntry />} />
        <Route path="/counseling" element={<Counseling />} />
        <Route path="/homework" element={<HomeworkTracking />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;