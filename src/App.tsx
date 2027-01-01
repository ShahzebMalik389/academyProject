
import { useEffect, useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  Users,
  LayoutDashboard,
  Send,
  Menu,
  X,
  UserCog,
  LogIn,
  LogOut,
  ChevronRight,
} from 'lucide-react';

import Home from './components/Home';
import Courses from './components/Courses';
import Dashboard from './components/Dashboard';
import StudentPortal from './components/StudentPortal';
import TeacherDashboard from './components/TeacherDashboard';
import Contact from './components/Contact';
import Login from './components/Login';
import ChangeStudentPassword from './components/ChangeStudentPassword';
import StaffMember from './components/StaffMember';
import logo2 from './assests/logo.png';

import type { AuthUser } from './types';
import {
  AUTH_EXPIRED_EVENT,
  authFetch,
  clearAuthSession,
  readAuthSession,
  saveAuthSession,
} from './utils/auth';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');

interface AuthProfileResponse {
  success: boolean;
  message?: string;
  user?: AuthUser;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(() => Boolean(readAuthSession()));
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const expireSession = () => {
      clearAuthSession();
      setAuthUser(null);
      setSessionExpiresAt(null);
      setAuthNotice('Your session expired. Please sign in again.');
      setActiveTab('login');
      setAuthLoading(false);
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, expireSession);

    const session = readAuthSession();

    if (!session) {
      setAuthLoading(false);
      return () => window.removeEventListener(AUTH_EXPIRED_EVENT, expireSession);
    }

    const validateSession = async () => {
      let invalidSession = false;

      try {
        const response = await authFetch(`${API_BASE_URL}/api/auth/me`);
        const data: AuthProfileResponse = await response.json();

        if (response.status === 401) {
          invalidSession = true;
          throw new Error(data.message || 'Session expired. Please sign in again.');
        }

        if (!response.ok || !data.success || !data.user) {
          throw new Error(data.message || 'Unable to validate your session.');
        }

        if (
          data.user.role !== 'admin' &&
          data.user.role !== 'teacher' &&
          data.user.role !== 'student'
        ) {
          invalidSession = true;
          throw new Error('This portal currently supports Admin, Teacher, and Student accounts.');
        }

        if (!active) return;

        saveAuthSession({ ...session, user: data.user });
        setAuthUser(data.user);
        setSessionExpiresAt(session.expiresAt);

        setActiveTab(
          data.user.role === 'admin' || data.user.role === 'teacher'
            ? 'dashboard'
            : 'studentPortal'
        );
      } catch (error) {
        if (!active) return;

        if (invalidSession) clearAuthSession();

        setAuthUser(null);
        setSessionExpiresAt(null);
        setAuthNotice(
          error instanceof Error
            ? error.message
            : 'Session expired. Please sign in again.'
        );
        setActiveTab('login');
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    void validateSession();

    return () => {
      active = false;
      window.removeEventListener(AUTH_EXPIRED_EVENT, expireSession);
    };
  }, []);

  useEffect(() => {
    if (!authUser || !sessionExpiresAt) return;

    const timer = setTimeout(() => {
      clearAuthSession();
      setAuthUser(null);
      setSessionExpiresAt(null);
      setAuthNotice('Your session expired. Please sign in again.');
      setActiveTab('login');
    }, Math.max(0, sessionExpiresAt - Date.now()));

    return () => clearTimeout(timer);
  }, [authUser, sessionExpiresAt]);

  const handleLogin = (token: string, user: AuthUser, expiresAt: number) => {
    saveAuthSession({ token, user, expiresAt });
    setAuthUser(user);
    setSessionExpiresAt(expiresAt);
    setAuthNotice('');

    setActiveTab(
      user.role === 'admin' || user.role === 'teacher'
        ? 'dashboard'
        : 'studentPortal'
    );
  };

  const handleStudentPasswordChanged = () => {
    if (!authUser) return;

    const updatedUser = { ...authUser, mustChangePassword: false };
    const session = readAuthSession();

    if (session) saveAuthSession({ ...session, user: updatedUser });

    setAuthUser(updatedUser);
    setActiveTab('studentPortal');
  };

  const handleLogout = () => {
    clearAuthSession();
    setAuthUser(null);
    setSessionExpiresAt(null);
    setAuthNotice('');
    setActiveTab('home');
    setMobileOpen(false);
  };

  const navigateTo = (tab: string, _emailOrId?: string) => {
    if (tab === 'dashboard' || tab === 'studentPortal') {
      if (!authUser) {
        setActiveTab('login');
      } else if (
        tab === 'dashboard' &&
        authUser.role !== 'admin' &&
        authUser.role !== 'teacher'
      ) {
        setActiveTab(authUser.role === 'student' ? 'studentPortal' : 'home');
      } else if (tab === 'studentPortal' && authUser.role !== 'student') {
        setActiveTab(authUser.role === 'admin' ? 'dashboard' : 'home');
      } else {
        setActiveTab(tab);
      }
    } else {
      setActiveTab(tab);
    }

    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems = [
    { id: 'home', name: 'Home', icon: BookOpen },
    { id: 'courses', name: 'Courses', icon: GraduationCap },
    { id: 'studentPortal', name: 'Student Portal', icon: Users },
    {
      id: 'dashboard',
      name: authUser?.role === 'teacher' ? 'Teacher Dashboard' : 'Dashboard',
      icon: LayoutDashboard,
    },
    { id: 'contact', name: 'Admissions', icon: Send },
    { id: 'staffMember', name: 'Our Staff', icon: UserCog },
  ];

  const visibleNavItems = navItems.filter((item) => {
    if (authUser?.mustChangePassword) return false;
    if (!authUser) return true;

    if (item.id === 'dashboard') {
      return authUser.role === 'admin' || authUser.role === 'teacher';
    }

    if (item.id === 'studentPortal') {
      return authUser.role === 'student';
    }

    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800">

      {/* Public-site header is hidden inside the full-screen admin workspace. */}
      {!(activeTab === 'dashboard' && authUser?.role === 'admin') && <>
      {/* Top Information Bar */}
      <div className="hidden sm:block bg-[#102A56] text-white">
        <div className="max-w-[1440px] mx-auto px-6 xl:px-10 h-9 flex items-center justify-between">
          <p className="text-[10px] font-semibold tracking-[1.5px] uppercase text-blue-100">
            Muslim English Language & Computer Academy
          </p>
          <p className="text-[10px] font-medium tracking-wide text-blue-100">
            Learn • Grow • Succeed
          </p>
        </div>
      </div>

      {/* Professional Navbar */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-[0_4px_20px_rgba(15,23,42,0.045)]">

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-10">

          <div className="h-[76px] flex items-center justify-between gap-5">

            {/* Academy Logo */}
            <button
              type="button"
              onClick={() => navigateTo('home')}
              aria-label="Go to MELCA homepage"
              className="flex items-center gap-2.5 shrink-0 text-left group"
            >
              <div className="h-12 w-12 sm:h-[54px] sm:w-[54px] rounded-xl flex items-center justify-center overflow-hidden bg-white border border-slate-100 group-hover:border-blue-200 transition-all">
                <img
                  src={logo2}
                  alt="MELCA Academy Logo"
                  className="h-full w-full object-contain p-1 group-hover:scale-105 transition-transform"
                />
              </div>

              <div className="leading-none">
                <span className="block text-[23px] sm:text-[25px] font-black tracking-tight text-[#102A56]">
                  MELCA
                </span>
                <span className="block mt-1.5 text-[8px] sm:text-[9px] font-bold tracking-[1.8px] uppercase text-slate-500">
                  Academy
                </span>
              </div>
            </button>

            {/* Desktop Navigation */}
            <nav
              aria-label="Main navigation"
              className="hidden lg:flex items-center gap-1 bg-slate-50 border border-slate-100 rounded-xl p-1"
            >
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center gap-2 px-3 xl:px-3.5 py-2.5 rounded-lg text-[12px] xl:text-[13px] font-semibold whitespace-nowrap transition-all duration-200 ${
                      isActive
                        ? 'bg-[#102A56] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white hover:text-[#102A56]'
                    }`}
                  >
                    <Icon size={15} strokeWidth={2.2} />
                    {item.name}
                  </button>
                );
              })}
            </nav>

            {/* Account Action */}
            <div className="hidden lg:flex items-center shrink-0">
              {authUser ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-5 py-3 rounded-lg bg-[#102A56] text-white text-sm font-bold hover:bg-[#1D427B] transition-all shadow-sm"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateTo('login')}
                  className={`flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-bold transition-all ${
                    activeTab === 'login'
                      ? 'bg-blue-50 text-[#102A56] border border-blue-100'
                      : 'bg-[#102A56] text-white hover:bg-[#1D427B] shadow-sm'
                  }`}
                >
                  <LogIn size={16} />
                  Login
                  <ChevronRight size={15} />
                </button>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((previous) => !previous)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden h-11 w-11 flex items-center justify-center rounded-xl border border-slate-200 text-[#102A56] hover:bg-blue-50 transition-colors"
            >
              {mobileOpen ? <X size={23} /> : <Menu size={23} />}
            </button>

          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-slate-100 shadow-lg">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4">

              <p className="px-3 mb-3 text-[10px] font-bold uppercase tracking-[2px] text-slate-400">
                Main Menu
              </p>

              <nav aria-label="Mobile navigation" className="space-y-1">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-left transition-all ${
                        isActive
                          ? 'bg-[#102A56] text-white'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-[#102A56]'
                      }`}
                    >
                      <Icon size={18} />
                      <span className="flex-1">{item.name}</span>
                      {isActive && <span className="h-2 w-2 rounded-full bg-white" />}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-4 pt-4 border-t border-slate-100">
                {authUser ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#102A56] px-4 py-3.5 text-sm font-bold text-white hover:bg-[#1D427B] transition-colors"
                  >
                    <LogOut size={18} />
                    Logout
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigateTo('login')}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#102A56] px-4 py-3.5 text-sm font-bold text-white hover:bg-[#1D427B] transition-colors"
                  >
                    <LogIn size={18} />
                    Login to Portal
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>

            </div>
          </div>
        )}

      </header>
      </>}

      {/* Main Content */}
      <main className={activeTab === 'dashboard' && authUser?.role === 'admin' ? 'h-screen w-full flex-1 overflow-hidden p-0' : 'flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'}>

        {authLoading ? (
          <div className="py-16 text-center text-slate-500">
            Checking secure session...
          </div>
        ) : authUser?.role === 'student' && authUser.mustChangePassword ? (
          <ChangeStudentPassword
            onComplete={handleStudentPasswordChanged}
            onLogout={handleLogout}
          />
        ) : (
          <>
            {activeTab === 'home' && <Home onNavigate={navigateTo} />}

            {activeTab === 'courses' && <Courses onNavigate={navigateTo} />}

            {activeTab === 'studentPortal' && authUser?.role === 'student' && (
              <StudentPortal onLogout={handleLogout} />
            )}

            {activeTab === 'dashboard' && authUser?.role === 'admin' && (
              <Dashboard role="admin" onLogout={handleLogout} />
            )}

            {activeTab === 'dashboard' && authUser?.role === 'teacher' && (
            <TeacherDashboard onLogout={handleLogout} />
            )}

            {activeTab === 'contact' && <Contact />}

            {activeTab === 'staffMember' && <StaffMember />}

            {activeTab === 'login' && (
              <Login onLogin={handleLogin} notice={authNotice} />
            )}
          </>
        )}

      </main>

      {/* Public-site footer is hidden inside the full-screen admin workspace. */}
      {!(activeTab === 'dashboard' && authUser?.role === 'admin') && <footer className="bg-[#0C1D38] text-slate-300 mt-12">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">

          <div className="space-y-4">
            <button
              onClick={() => navigateTo('home')}
              className="flex items-center gap-3 text-left"
            >
              <div className="h-12 w-12 rounded-xl bg-white flex items-center justify-center overflow-hidden">
                <img src={logo2} alt="MELCA Logo" className="h-full w-full object-contain p-1" />
              </div>

              <div>
                <h3 className="text-xl font-black text-white tracking-tight">MELCA</h3>
                <p className="text-[9px] uppercase tracking-widest text-blue-200">
                  Academy
                </p>
              </div>
            </button>

            <p className="text-sm text-slate-400 leading-7 max-w-sm">
              Muslim English Language & Computer Academy provides quality English language and computer education to help students build their future.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-widest text-white mb-5">
              Our Programs
            </h4>

            <ul className="space-y-3 text-sm text-slate-400">
              <li>Beginner, Intermediate & Advanced English</li>
              <li>Academic IELTS & PTE Preparation</li>
              <li>CIT & DIT Certified Diplomas</li>
              <li>Full-Stack Web Development</li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-widest text-white mb-5">
              Quick Links
            </h4>

            <ul className="space-y-3 text-sm">
              <li>
                <button
                  onClick={() => navigateTo('courses')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Explore Courses & Fees
                </button>
              </li>

              <li>
                <button
                  onClick={() => navigateTo('studentPortal')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Student Learning Portal
                </button>
              </li>

              <li>
                <button
                  onClick={() => navigateTo('contact')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Admissions & Contact
                </button>
              </li>

              <li>
                <button
                  onClick={() => navigateTo('login')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Account Login
                </button>
              </li>
            </ul>
          </div>

        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p>
              © {new Date().getFullYear()} Muslim English Language & Computer Academy. All rights reserved.
            </p>

            <button
              onClick={() => navigateTo('contact')}
              className="hover:text-white transition-colors"
            >
              Contact Academy
            </button>
          </div>
        </div>

      </footer>}
    </div>
  );
}
