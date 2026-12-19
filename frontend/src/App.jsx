import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Shell from './pages/Shell.jsx';
import AdminDashboard from './pages/admin/Dashboard.jsx';
import Students from './pages/admin/Students.jsx';
import Subjects from './pages/admin/Subjects.jsx';
import Exams from './pages/admin/Exams.jsx';
import ExamEditor from './pages/admin/ExamEditor.jsx';
import Reports from './pages/admin/Reports.jsx';
import StudentDashboard from './pages/student/Dashboard.jsx';
import StudentExams from './pages/student/Exams.jsx';
import ExamRoom from './pages/student/ExamRoom.jsx';
import Review from './pages/student/Review.jsx';
import Performance from './pages/student/Performance.jsx';

function Protected({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== role) return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/student'} replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={user.role === 'ADMIN' ? '/admin' : '/student'} replace /> : <AuthPage />} />

      <Route path="/admin" element={<Protected role="ADMIN"><Shell /></Protected>}>
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="subjects" element={<Subjects />} />
        <Route path="exams" element={<Exams />} />
        <Route path="exams/:id" element={<ExamEditor />} />
        <Route path="reports" element={<Reports />} />
      </Route>

      <Route path="/student" element={<Protected role="STUDENT"><Shell /></Protected>}>
        <Route index element={<StudentDashboard />} />
        <Route path="exams" element={<StudentExams />} />
        <Route path="performance" element={<Performance />} />
        <Route path="results/:attemptId" element={<Review />} />
      </Route>
      <Route path="/student/exam/:examId" element={<Protected role="STUDENT"><ExamRoom /></Protected>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
