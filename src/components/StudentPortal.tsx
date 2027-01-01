import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CreditCard,
  ExternalLink,
  FileText,
  Home,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  CalendarDays,
  CalendarClock,
  Clock3,
  MapPin,
  UserRound,
  ClipboardCheck,
  WalletCards,
} from 'lucide-react';
import type {
  ApiAssignment,
  ApiCourseMaterial,
  ApiFee,
  ApiStudent,
  ApiStudentAttendanceReport,
  ApiTimetable,
} from '../types';
import { authFetch } from '../utils/auth';

interface ApiEnvelope {
  success?: boolean;
  message?: string;
  [key: string]: unknown;
}

interface StudentPortalProps {
  onLogout: () => void;
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');

async function getApiValue<T>(path: string, key: string): Promise<T> {
  const response = await authFetch(`${API_BASE_URL}${path}`);
  const data: ApiEnvelope = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Unable to load portal information.');
  }

  const value = data[key];
  if (value === undefined) {
    throw new Error('The server returned an incomplete response.');
  }

  return value as T;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function formatDate(value?: string): string {
  if (!value) return 'Not available';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : new Intl.DateTimeFormat(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(date);
}

function formatAmount(value: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
}

function formatTimetableTime(value: string): string {
  const [hours, minutes] = value.split(':').map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return value;
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function StudentPortal({ onLogout }: StudentPortalProps) {
  const [student, setStudent] = useState<ApiStudent | null>(null);
  const [fees, setFees] = useState<ApiFee[]>([]);
  const [attendanceReport, setAttendanceReport] = useState<ApiStudentAttendanceReport | null>(null);
  const [timetables, setTimetables] = useState<ApiTimetable[]>([]);
  const [assignments, setAssignments] = useState<ApiAssignment[]>([]);
  const [materials, setMaterials] = useState<ApiCourseMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [feesLoading, setFeesLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [timetableLoading, setTimetableLoading] = useState(true);
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [feesError, setFeesError] = useState('');
  const [attendanceError, setAttendanceError] = useState('');
  const [timetableError, setTimetableError] = useState('');
  const [assignmentsError, setAssignmentsError] = useState('');
  const [materialsError, setMaterialsError] = useState('');
  const [fileUrls, setFileUrls] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState('');
  const [submissionError, setSubmissionError] = useState('');
  const [submissionMessage, setSubmissionMessage] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('student-overview');

  const loadMaterials = useCallback(async (isActive: () => boolean = () => true) => {
    if (isActive()) {
      setMaterialsLoading(true);
      setMaterialsError('');
    }
    try {
      const items = await getApiValue<ApiCourseMaterial[]>('/api/course-materials/me', 'materials');
      if (isActive()) setMaterials(items);
    } catch (error) {
      if (isActive()) {
        setMaterialsError(
          error instanceof Error ? error.message : 'Unable to load course materials.'
        );
      }
    } finally {
      if (isActive()) setMaterialsLoading(false);
    }
  }, []);

  const loadAssignments = useCallback(async () => {
    const items = await getApiValue<ApiAssignment[]>('/api/assignments/me', 'assignments');
    setAssignments(items);
  }, []);

  const loadFees = useCallback(async (isActive: () => boolean = () => true) => {
    if (isActive()) setFeesLoading(true);
    try {
      const items = await getApiValue<ApiFee[]>('/api/fees/me', 'fees');
      if (isActive()) {
        setFees(items);
        setFeesError('');
      }
    } catch (error) {
      if (isActive()) {
        setFeesError(error instanceof Error ? error.message : 'Unable to load fee records.');
      }
    } finally {
      if (isActive()) setFeesLoading(false);
    }
  }, []);

  const loadAttendance = useCallback(async (isActive: () => boolean = () => true) => {
    if (isActive()) setAttendanceLoading(true);
    if (isActive()) setAttendanceError('');
    try {
      const report = await getApiValue<ApiStudentAttendanceReport>(
        '/api/attendance/me',
        'attendanceReport'
      );
      if (isActive()) setAttendanceReport(report);
    } catch (error) {
      if (isActive()) {
        setAttendanceError(
          error instanceof Error ? error.message : 'Unable to load attendance history.'
        );
      }
    } finally {
      if (isActive()) setAttendanceLoading(false);
    }
  }, []);

  const loadTimetable = useCallback(async (isActive: () => boolean = () => true) => {
    if (isActive()) setTimetableLoading(true);
    if (isActive()) setTimetableError('');
    try {
      const entries = await getApiValue<ApiTimetable[]>('/api/timetable/me', 'timetables');
      if (isActive()) setTimetables(entries);
    } catch (error) {
      if (isActive()) {
        setTimetableError(
          error instanceof Error ? error.message : 'Unable to load your course timetable.'
        );
      }
    } finally {
      if (isActive()) setTimetableLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const loadSection = async <T,>(
      path: string,
      key: string,
      setValue: (value: T) => void,
      setError: (message: string) => void
    ) => {
      try {
        const value = await getApiValue<T>(path, key);
        if (active) setValue(value);
      } catch (error) {
        if (active) {
          setError(error instanceof Error ? error.message : 'Unable to load this section.');
        }
      }
    };

    void Promise.all([
      loadSection<ApiStudent>(
        '/api/students/me',
        'student',
        setStudent,
        setProfileError
      ),
      loadFees(() => active),
      loadAttendance(() => active),
      loadTimetable(() => active),
      loadSection<ApiAssignment[]>(
        '/api/assignments/me',
        'assignments',
        setAssignments,
        setAssignmentsError
      ),
      loadMaterials(() => active),
    ]).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [loadAttendance, loadFees, loadMaterials, loadTimetable]);

  const timetableDays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  const orderedTimetables = [...timetables].sort((left, right) => {
    const dayDifference = timetableDays.indexOf(left.day) - timetableDays.indexOf(right.day);
    return dayDifference || left.startTime.localeCompare(right.startTime);
  });
  const outstandingBalance = fees.reduce((total, fee) => total + fee.remainingAmount, 0);
  const pendingAssignments = assignments.filter(
    (assignment) =>
      !assignment.submissions.some(
        (submission) =>
          submission.student === student?._id && submission.status === 'graded'
      )
  ).length;
  const sections = [
    { id: 'student-overview', label: 'Overview', icon: Home },
    { id: 'student-profile', label: 'My Profile', icon: Award },
    { id: 'student-fees', label: 'Fees & Payments', icon: WalletCards },
    { id: 'student-attendance', label: 'Attendance', icon: CalendarDays },
    { id: 'student-timetable', label: 'Timetable', icon: CalendarClock },
    { id: 'student-materials', label: 'Course Materials', icon: BookOpen },
    { id: 'student-assignments', label: 'Assignments', icon: ClipboardCheck },
  ];

  const navigateToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    setSidebarOpen(false);
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'start',
    });
  };

  const submitAssignment = async (event: FormEvent<HTMLFormElement>, assignmentId: string) => {
    event.preventDefault();
    setSubmissionError('');
    setSubmissionMessage('');

    const fileUrl = fileUrls[assignmentId]?.trim();
    if (!fileUrl || !isHttpUrl(fileUrl)) {
      setSubmissionError('Enter a valid HTTP or HTTPS link to your assignment file.');
      return;
    }

    try {
      setSubmittingId(assignmentId);
      const response = await authFetch(
        `${API_BASE_URL}/api/assignments/${encodeURIComponent(assignmentId)}/submit`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileUrl }),
        }
      );
      const data: ApiEnvelope = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to submit this assignment.');
      }

      await loadAssignments();
      setFileUrls((previous) => ({ ...previous, [assignmentId]: '' }));
      setSubmissionMessage(data.message || 'Assignment submitted successfully.');
    } catch (error) {
      setSubmissionError(
        error instanceof Error ? error.message : 'Unable to submit this assignment.'
      );
    } finally {
      setSubmittingId('');
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-[60] grid place-items-center bg-[#f3f5fa] p-5">
        <div className="flex items-center gap-3 rounded-2xl border border-white bg-white px-6 py-5 text-sm font-semibold text-slate-600 shadow-xl">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-700 motion-reduce:animate-none" />
          Loading your secure student portal…
        </div>
      </div>
    );
  }

  if (profileError || !student) {
    return (
      <div className="fixed inset-0 z-[60] grid place-items-center bg-[#f3f5fa] p-5">
        <div className="w-full max-w-xl rounded-3xl border border-rose-100 bg-white p-7 shadow-2xl">
          <div className="flex items-start gap-3 text-rose-700">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <div>
              <h2 className="font-bold">Student profile unavailable</h2>
              <p className="mt-1 text-sm">
                {profileError || 'No active student record is linked to this account.'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onLogout} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#101d3c] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#263d72]">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex overflow-hidden bg-[#f3f5fa] text-slate-800">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close student navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[min(19rem,88vw)] flex-col overflow-y-auto border-r border-white/10 bg-[#0b1730] text-white shadow-2xl transition-transform duration-300 motion-reduce:transition-none lg:static lg:w-72 lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="border-b border-white/10 px-5 py-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl border border-amber-200/20 bg-gradient-to-br from-amber-200/20 to-blue-400/20 text-xl font-black text-amber-100 shadow-lg shadow-blue-950/30">
                M
              </div>
              <div>
                <p className="text-lg font-black tracking-[0.16em]">MELCA</p>
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.22em] text-blue-200/70">Student Atelier</p>
              </div>
            </div>
            <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close menu" className="rounded-xl p-2 text-slate-300 transition hover:bg-white/10 lg:hidden">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="border-b border-white/10 px-5 py-5">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.09] to-white/[0.025] p-4 shadow-inner shadow-white/[0.03]">
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-amber-200/80">Your learning space</p>
            <p className="mt-2 truncate text-sm font-bold text-white">{student.name}</p>
            <p className="mt-1 truncate text-xs text-blue-100/60">{student.course}</p>
            <div className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.8)]" />
              Student account active
            </div>
          </div>
        </div>

        <nav aria-label="Student portal sections" className="flex-1 space-y-1 px-3 py-5">
          <p className="px-3 pb-3 text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500">My workspace</p>
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => navigateToSection(id)}
              aria-current={activeSection === id ? 'page' : undefined}
              className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left text-[13px] font-semibold transition-all duration-200 motion-reduce:transition-none ${
                activeSection === id
                  ? 'border-amber-200/20 bg-gradient-to-r from-blue-500/25 to-indigo-400/10 text-white shadow-lg shadow-blue-950/30'
                  : 'border-transparent text-slate-300/75 hover:border-white/10 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <span className={`grid h-9 w-9 place-items-center rounded-xl transition-colors ${
                activeSection === id
                  ? 'bg-amber-100/10 text-amber-100'
                  : 'bg-white/[0.04] text-blue-200/70 group-hover:bg-white/10 group-hover:text-white'
              }`}>
                <Icon size={17} />
              </span>
              <span className="flex-1">{label}</span>
              {activeSection === id && <span className="h-1.5 w-1.5 rounded-full bg-amber-200 shadow-[0_0_10px_rgba(253,230,138,0.8)]" />}
            </button>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl border border-amber-100/10 bg-amber-100/[0.04] px-3 py-2.5">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-amber-100/70">Admission number</p>
            <p className="mt-1 truncate text-xs font-semibold text-white/90">{student.admissionNumber}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl border border-rose-300/10 px-3 py-3 text-left text-sm font-semibold text-rose-200/90 transition hover:border-rose-300/20 hover:bg-rose-500/10 hover:text-white"
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-10 flex min-h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 shadow-sm backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open student navigation"
              aria-expanded={sidebarOpen}
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 lg:hidden"
            >
              <Menu size={19} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{sections.find((section) => section.id === activeSection)?.label || 'Student Portal'}</p>
              <p className="hidden text-[11px] text-slate-500 sm:block">MELCA Academy <span className="mx-1 text-slate-300">/</span> Student workspace</p>
            </div>
          </div>
          <div className="hidden items-center gap-3 sm:flex">
            <div className="text-right">
              <p className="max-w-48 truncate text-xs font-bold text-slate-800">{student.name}</p>
              <p className="text-[10px] text-slate-500">{student.email || 'Student portal'}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-blue-100 font-bold text-indigo-800 shadow-sm">
              {student.name.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-7 sm:py-7 lg:px-9">
          <div className="mx-auto max-w-[1600px] space-y-7 pb-10">
      <section id="student-overview" className="scroll-mt-6 space-y-5">
        <div className="relative overflow-hidden rounded-[1.7rem] border border-white/10 bg-gradient-to-br from-[#101d3c] via-[#172b55] to-[#263d72] p-6 text-white shadow-[0_24px_70px_-35px_rgba(15,23,42,0.7)] sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10 bg-blue-300/[0.06] blur-[1px]" />
          <div className="pointer-events-none absolute -bottom-28 right-1/4 h-64 w-64 rounded-full bg-indigo-300/[0.08] blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-100/20 bg-white/[0.07] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-amber-100">
                <ShieldCheck size={13} /> Secure student portal
              </span>
              <h1 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">Welcome back, {student.name}</h1>
              <p className="mt-2 max-w-xl text-sm text-blue-100/75">Your course progress, schedule and academy information, together in one place.</p>
            </div>
            <button type="button" onClick={() => navigateToSection('student-profile')} className="w-fit rounded-xl border border-white/15 bg-white/[0.08] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/[0.15]">
              View my profile <span aria-hidden="true" className="ml-1 text-amber-200">→</span>
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'My course', value: student.course, detail: 'Current enrollment', icon: BookOpen, tone: 'from-indigo-500 to-blue-600', glow: 'shadow-blue-500/15' },
            { label: 'Outstanding fees', value: feesLoading ? '—' : formatAmount(outstandingBalance), detail: feesLoading ? 'Loading fee records' : fees.length ? 'Remaining balance' : 'No fee record assigned', icon: CreditCard, tone: 'from-amber-500 to-orange-500', glow: 'shadow-amber-500/15' },
            { label: 'Attendance', value: attendanceLoading ? '—' : attendanceReport ? `${attendanceReport.attendancePercentage}%` : '—', detail: 'Personal attendance rate', icon: CalendarDays, tone: 'from-emerald-500 to-teal-600', glow: 'shadow-emerald-500/15' },
            { label: 'Assignments', value: assignmentsError ? '—' : pendingAssignments, detail: 'Tasks to review or submit', icon: ClipboardCheck, tone: 'from-violet-500 to-indigo-600', glow: 'shadow-violet-500/15' },
          ].map(({ label, value, detail, icon: Icon, tone, glow }, index) => (
            <article
              key={label}
              style={{ animationDelay: `${index * 70}ms` }}
              className="group relative animate-[student-card-in_500ms_cubic-bezier(0.2,0.75,0.25,1)_both] rounded-2xl border border-white/80 bg-white p-5 shadow-[0_16px_45px_-30px_rgba(15,23,42,0.3)] transition duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:animate-none motion-reduce:transition-none [transform:perspective(900px)_rotateX(0deg)_rotateY(0deg)] hover:[transform:perspective(900px)_rotateX(2deg)_rotateY(-2deg)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{label}</p>
                  <p className="mt-3 break-words text-xl font-extrabold tracking-tight text-slate-900">{value}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
                </div>
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-lg ${glow} transition duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                  <Icon size={20} />
                </span>
              </div>
              <div className={`pointer-events-none absolute inset-x-5 bottom-0 h-px bg-gradient-to-r ${tone} opacity-0 transition-opacity duration-300 group-hover:opacity-70`} />
            </article>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(280px,0.82fr)_minmax(0,1.8fr)]">
        <div className="space-y-6">
          <section id="student-profile" className="scroll-mt-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#101d3c] via-[#172b55] to-[#263d72] p-6 text-white shadow-[0_24px_60px_-36px_rgba(15,23,42,0.75)] transition duration-300 hover:-translate-y-0.5 hover:shadow-2xl motion-reduce:transition-none">
            <div className="relative z-10 space-y-5">
              <div className="flex items-center gap-3">
                <Award className="h-6 w-6 text-cyan-300" />
                <h3 className="text-lg font-bold">Student Profile</h3>
              </div>
              <dl className="space-y-3 text-sm">
                {[
                  ['Student name', student.name],
                  ['Admission number', student.admissionNumber],
                  ['Email', student.email || 'Not provided'],
                  ['Phone', student.phone],
                  ['Course', student.course],
                  ['Admission date', formatDate(student.admissionDate)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3 border-b border-white/10 pb-2">
                    <dt className="text-blue-200">{label}</dt>
                    <dd className="text-right font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section id="student-fees" className="scroll-mt-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-xl motion-reduce:transition-none space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h3 className="text-lg font-bold text-slate-800">Fees & Payments</h3>
              </div>
            </div>
            {feesLoading ? (
              <p role="status" className="text-sm text-slate-500">Loading your fee records...</p>
            ) : feesError ? (
              <div role="alert" className="space-y-3">
                <p className="text-sm text-rose-600">{feesError}</p>
                <button
                  type="button"
                  onClick={() => void loadFees()}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Retry
                </button>
              </div>
            ) : fees.length === 0 ? (
              <p className="text-sm text-slate-500">
                No fee record has been assigned yet. Please contact the academy administration.
              </p>
            ) : (
              <div className="space-y-5">
                {fees.map((fee) => {
                  const statusLabel =
                    fee.status === 'paid' ? 'Paid' : fee.status === 'partial' ? 'Partial' : 'Pending';
                  const statusStyles =
                    fee.status === 'paid'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                      : fee.status === 'partial'
                      ? 'bg-blue-50 text-blue-700 border-blue-100'
                      : 'bg-amber-50 text-amber-700 border-amber-100';
                  const installments = fee.installments || [];
                  const payments = fee.payments || [];

                  return (
                  <div key={fee._id} className="space-y-3 border-t border-slate-100 pt-4 first:border-0 first:pt-0">
                    <div className="flex justify-between items-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusStyles}`}>
                        {statusLabel}
                      </span>
                      {fee.dueDate && (
                        <span className="text-xs text-slate-400">Due {formatDate(fee.dueDate)}</span>
                      )}
                    </div>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Total course fee</dt>
                        <dd className="font-bold text-slate-800">{formatAmount(fee.totalFee)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Amount paid</dt>
                        <dd className="font-bold text-emerald-600">{formatAmount(fee.paidAmount)}</dd>
                      </div>
                      <div className="flex justify-between border-t border-dashed border-slate-100 pt-2">
                        <dt className="text-slate-500">Remaining balance</dt>
                        <dd className="font-bold text-amber-600">{formatAmount(fee.remainingAmount)}</dd>
                      </div>
                    </dl>
                    {(payments.length > 0 || installments.length > 0) ? (
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          Payment & installment history
                        </h4>
                        {payments.map((payment) => (
                          <div key={payment._id || payment.receiptNumber} className="text-xs bg-slate-50 p-3 rounded-xl">
                            <p className="font-semibold text-slate-700">
                              Receipt {payment.receiptNumber} · {formatAmount(payment.amount)} · {payment.paymentMethod}
                            </p>
                            <p className="text-slate-400 mt-1">{formatDate(payment.paymentDate)}</p>
                          </div>
                        ))}
                        {installments.map((installment, index) => (
                          <div key={installment._id || `${fee._id}-installment-${index}`} className="text-xs bg-slate-50 p-3 rounded-xl">
                            <p className="font-semibold text-slate-700">
                              Installment {index + 1} · {formatAmount(installment.amount)} · {installment.status === 'paid' ? 'Paid' : 'Pending'}
                            </p>
                            {installment.dueDate && (
                              <p className="text-slate-400 mt-1">Due {formatDate(installment.dueDate)}</p>
                            )}
                            {installment.paidDate && (
                              <p className="text-slate-400 mt-1">Paid {formatDate(installment.paidDate)}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No payment or installment history is available yet.</p>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </section>

          <section id="student-attendance" className="scroll-mt-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-xl motion-reduce:transition-none space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">My Attendance</h3>
                <p className="text-xs text-slate-400">Your personal attendance history and summary.</p>
              </div>
            </div>
            {attendanceLoading ? (
              <p role="status" className="text-sm text-slate-500">Loading your attendance...</p>
            ) : attendanceError ? (
              <div role="alert" className="space-y-3">
                <p className="text-sm text-rose-600">{attendanceError}</p>
                <button
                  type="button"
                  onClick={() => void loadAttendance()}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Retry
                </button>
              </div>
            ) : attendanceReport ? (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    ['Total attendance days', attendanceReport.totalClasses],
                    ['Present', attendanceReport.summary.present],
                    ['Absent', attendanceReport.summary.absent],
                    ['Late', attendanceReport.summary.late],
                    ['Attendance', `${attendanceReport.attendancePercentage}%`],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">{label}</p>
                      <p className="mt-1 text-lg font-bold text-slate-800">{value}</p>
                    </div>
                  ))}
                </div>
                {attendanceReport.attendance.length === 0 ? (
                  <p className="text-sm text-slate-500">No attendance records are available yet.</p>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {attendanceReport.attendance.map((record) => (
                      <div key={record._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-700">{formatDate(record.date)}</p>
                          {record.remarks && <p className="mt-1 text-xs text-slate-500">{record.remarks}</p>}
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                          record.status === 'present'
                            ? 'bg-emerald-50 text-emerald-700'
                            : record.status === 'late'
                            ? 'bg-amber-50 text-amber-700'
                            : record.status === 'absent'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-blue-50 text-blue-700'
                        }`}>
                          {record.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-500">Attendance information is unavailable.</p>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <section id="student-materials" className="scroll-mt-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-xl motion-reduce:transition-none space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Course Materials & Guides</h3>
                <p className="text-xs text-slate-400">Resources available for {student.course}.</p>
              </div>
            </div>
            {materialsError ? (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-sm text-rose-600">
                <span>{materialsError}</span>
                <button type="button" onClick={() => void loadMaterials()} className="font-semibold underline">Retry</button>
              </div>
            ) : materialsLoading ? (
              <div role="status" className="flex items-center gap-2 text-sm text-slate-500">
                <Clock3 className="h-4 w-4 animate-spin" />Loading course materials…
              </div>
            ) : materials.length === 0 ? (
              <p className="text-sm text-slate-500">No course materials are available yet.</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {materials.map((material) => (
                  <div key={material._id} className="p-4 bg-slate-50/70 border border-slate-100 rounded-xl flex justify-between items-center gap-3">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-400 font-bold uppercase">{material.type}</p>
                      <p className="text-sm font-bold text-slate-800">{material.title}</p>
                      {material.description && (
                        <p className="text-xs text-slate-500">{material.description}</p>
                      )}
                      <p className="text-xs text-slate-400">Uploaded {formatDate(material.uploadedAt || material.createdAt)}</p>
                    </div>
                    {isHttpUrl(material.url) && (
                      <a
                        href={material.url}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 w-9 flex-shrink-0 bg-white hover:bg-blue-50 text-slate-400 hover:text-blue-600 border border-slate-100 flex items-center justify-center rounded-xl"
                        aria-label={`Open ${material.title}`}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section id="student-timetable" className="scroll-mt-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-xl motion-reduce:transition-none space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                <CalendarClock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">My Course Timetable</h3>
                <p className="text-xs text-slate-400">Active schedule for {student.course}.</p>
              </div>
            </div>
            {timetableLoading ? (
              <p role="status" className="text-sm text-slate-500">Loading your course timetable...</p>
            ) : timetableError ? (
              <div role="alert" className="space-y-3">
                <p className="text-sm text-rose-600">{timetableError}</p>
                <button
                  type="button"
                  onClick={() => void loadTimetable()}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Retry
                </button>
              </div>
            ) : orderedTimetables.length === 0 ? (
              <p className="text-sm text-slate-500">No active timetable entries are available for your enrolled course yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {orderedTimetables.map((entry) => (
                  <article key={entry._id} className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">{entry.day}</p>
                        <h4 className="mt-1 text-sm font-bold text-slate-800">{entry.subject}</h4>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                        {entry.course}
                      </span>
                    </div>
                    <div className="mt-4 space-y-2 text-xs text-slate-600">
                      <p className="flex items-center gap-2">
                        <Clock3 className="h-4 w-4 text-indigo-600" />
                        {formatTimetableTime(entry.startTime)} – {formatTimetableTime(entry.endTime)}
                      </p>
                      <p className="flex items-center gap-2">
                        <UserRound className="h-4 w-4 text-indigo-600" />
                        {typeof entry.teacher === 'string' ? 'Teacher details unavailable' : entry.teacher.name}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-indigo-600" />
                        {entry.room || 'Room not specified'}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section id="student-assignments" className="scroll-mt-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-xl motion-reduce:transition-none space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Academic Tasks & Assignments</h3>
                <p className="text-xs text-slate-400">Teacher-assigned tasks for your course.</p>
              </div>
            </div>

            {assignmentsError ? (
              <p role="alert" className="text-sm text-rose-600">{assignmentsError}</p>
            ) : assignments.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">
                No assignments are available for your course.
              </div>
            ) : (
              <div className="space-y-4">
                {assignments.map((assignment) => {
                  const ownSubmission = assignment.submissions.find(
                    (submission) => submission.student === student._id
                  );
                  const status = ownSubmission?.status || 'pending';

                  return (
                    <article key={assignment._id} className="p-4 border border-slate-100 bg-slate-50/50 rounded-xl space-y-3">
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-slate-800">{assignment.title}</h4>
                          <p className="text-xs text-slate-500 mt-1">
                            {assignment.subject} · {assignment.course}
                          </p>
                        </div>
                        <span className={`self-start px-2.5 py-1 rounded-full font-bold text-xs ${
                          status === 'graded'
                            ? 'bg-emerald-50 text-emerald-700'
                            : status === 'submitted'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-rose-50 text-rose-600'
                        }`}>
                          {status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 whitespace-pre-wrap">{assignment.description}</p>
                      {assignment.instructions && (
                        <p className="text-sm text-slate-500 whitespace-pre-wrap">
                          <span className="font-semibold text-slate-600">Instructions:</span>{' '}
                          {assignment.instructions}
                        </p>
                      )}
                      <p className="text-xs text-slate-400">Due: {formatDate(assignment.dueDate)}</p>

                      {ownSubmission ? (
                        <div className="bg-white border border-slate-100 rounded-xl p-3 space-y-2 text-sm">
                          {isHttpUrl(ownSubmission.fileUrl) ? (
                            <a
                              href={ownSubmission.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 hover:underline break-all"
                            >
                              View submitted work
                            </a>
                          ) : (
                            <p className="text-xs text-slate-500">The saved submission link is invalid.</p>
                          )}
                          <p className="text-xs text-slate-500">
                            Submitted: {formatDate(ownSubmission.submittedAt)}
                          </p>
                          {ownSubmission.marks !== null && (
                            <p className="font-bold text-emerald-700">Marks: {ownSubmission.marks}</p>
                          )}
                          {ownSubmission.feedback && (
                            <p className="text-sm text-slate-600">Feedback: {ownSubmission.feedback}</p>
                          )}
                        </div>
                      ) : (
                        <form
                          onSubmit={(event) => void submitAssignment(event, assignment._id)}
                          className="flex flex-col sm:flex-row gap-2"
                        >
                          <input
                            type="url"
                            required
                            value={fileUrls[assignment._id] || ''}
                            onChange={(event) =>
                              setFileUrls((previous) => ({
                                ...previous,
                                [assignment._id]: event.target.value,
                              }))
                            }
                            placeholder="https:// link to your assignment file"
                            aria-label={`File URL for ${assignment.title}`}
                            className="flex-1 min-w-0 px-3.5 py-2.5 border border-slate-200 bg-white rounded-xl focus:border-blue-500 text-sm focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={submittingId === assignment._id}
                            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold px-4 py-2.5 rounded-xl text-sm"
                          >
                            {submittingId === assignment._id ? 'Submitting...' : 'Submit'}
                          </button>
                        </form>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
            {submissionError && <p role="alert" className="text-sm text-rose-600">{submissionError}</p>}
            {submissionMessage && <p role="status" className="text-sm text-emerald-700">{submissionMessage}</p>}
          </section>
        </div>
      </div>
          </div>
        </main>
      </div>
    </div>
  );
}
