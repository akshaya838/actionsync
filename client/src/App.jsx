import { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Preloader from './components/Preloader';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Meetings from './pages/Meetings';
import CreateMeeting from './pages/CreateMeeting';
import LiveMeeting from './pages/LiveMeeting';
import MeetingSummary from './pages/MeetingSummary';
import ActionItems from './pages/ActionItems';
import Profile from './pages/Profile';
import Admin from './pages/Admin';

export default function App() {
  const [showPreloader, setShowPreloader] = useState(true);

  if (showPreloader) {
    return <Preloader onDone={() => setShowPreloader(false)} />;
  }

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/meetings" element={<ProtectedRoute><Meetings /></ProtectedRoute>} />
      <Route path="/meetings/new" element={<ProtectedRoute><CreateMeeting /></ProtectedRoute>} />
      <Route path="/meetings/:id/live" element={<ProtectedRoute><LiveMeeting /></ProtectedRoute>} />
      <Route path="/meetings/:id/summary" element={<ProtectedRoute><MeetingSummary /></ProtectedRoute>} />
      <Route path="/action-items" element={<ProtectedRoute><ActionItems /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
    </Routes>
  );
}
