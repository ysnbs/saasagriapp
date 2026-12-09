import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { missingConfig } from './config.js';
import { AuthProvider, RequireAuth } from './auth.jsx';
import { ToastProvider } from './components/ui/Toast.jsx';
import { Loading } from './components/ui/States.jsx';
import Layout from './components/Layout.jsx';
import ConfigError from './pages/ConfigError.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Home from './pages/Home.jsx';

// Secondary pages are split out so the phone loads the home screen first.
const Vaccinations = lazy(() => import('./pages/Vaccinations.jsx'));
const Naissances = lazy(() => import('./pages/Naissances.jsx'));
const Events = lazy(() => import('./pages/Events.jsx'));
const Archive = lazy(() => import('./pages/Archive.jsx'));
const Bilan = lazy(() => import('./pages/Bilan.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

export default function App() {
  if (missingConfig.length > 0) return <ConfigError missing={missingConfig} />;

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route
                element={
                  <RequireAuth>
                    <Layout />
                  </RequireAuth>
                }
              >
                <Route index element={<Home />} />
                <Route path="vaccinations" element={<Vaccinations />} />
                <Route path="naissances" element={<Naissances />} />
                <Route path="evenements" element={<Events />} />
                <Route path="events" element={<Navigate to="/evenements" replace />} />
                <Route path="archive" element={<Archive />} />
                <Route path="bilan" element={<Bilan />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
