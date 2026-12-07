import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './components/Login';
import Register from './components/Register';
import Feed from './components/Feed';
import Profile from './components/Profile';
import Navbar from './components/Navbar';
import Users from './components/Users';

// A simple protected route component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div className="flex justify-center items-center h-[70vh] text-slate-400 animate-pulse">Aligning the telescope...</div>;
  }
  
  return user ? children : <div className="flex justify-center items-center h-[70vh] text-slate-400">Please log in to view this page.</div>;
};



function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen">
          <div className="starfield" aria-hidden="true" />
          <Navbar />
          <main className="relative z-10 pb-16">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={
              <ProtectedRoute>
                <Feed />
              </ProtectedRoute>
            } />
            <Route path="/users" element={
              <ProtectedRoute>
                <Users />
              </ProtectedRoute>
            } />
            <Route path="/profile/:username?" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
          </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;