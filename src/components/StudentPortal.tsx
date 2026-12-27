import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CreditCard,
  ExternalLink,
  FileText,
  LogOut,
  ShieldCheck,
  CalendarDays,
  CalendarClock,
  Clock3,
  MapPin,
  UserRound,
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
      <div className="py-16 text-center text-slate-500">Loading your secure student portal...</div>
    );
  }

  if (profileError || !student) {
    return (
      <div className="max-w-2xl mx-auto py-16">
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-6 rounded-2xl">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold">Student profile unavailable</h2>
              <p className="text-sm mt-1">
                {profileError || 'No active student record is linked to this account.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 py-4 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full uppercase tracking-wider">
            MELCA Official Portal
          </span>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight mt-2">
            Welcome Back, {student.name}
          </h1>
          <p className="text-slate-500 text-sm">Your profile, fees, assignments, and course resources.</p>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs transition-all duration-200"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>

      <nav
        aria-label="Student portal sections"
        className="flex flex-wrap gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm"
      >
        <a href="#student-profile" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
          <Award className="h-4 w-4" /> Profile
        </a>
        <a href="#student-fees" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
          <CreditCard className="h-4 w-4" /> Fees & Payments
        </a>
        <a href="#student-attendance" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
          <CalendarDays className="h-4 w-4" /> Attendance
        </a>
        <a href="#student-timetable" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
          <CalendarClock className="h-4 w-4" /> Timetable
        </a>
        <a href="#student-materials" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
          <BookOpen className="h-4 w-4" /> Course Materials
        </a>
        <a href="#student-assignments" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
          <FileText className="h-4 w-4" /> Assignments
        </a>
      </nav>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="space-y-6">
          <section id="student-profile" className="scroll-mt-24 bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 text-white rounded-3xl p-6 relative overflow-hidden shadow-2xl">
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

          <section id="student-fees" className="scroll-mt-24 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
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

          <section id="student-attendance" className="scroll-mt-24 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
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

        <div className="lg:col-span-2 space-y-6">
          <section id="student-materials" className="scroll-mt-24 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5">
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

          <section id="student-timetable" className="scroll-mt-24 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5">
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

          <section id="student-assignments" className="scroll-mt-24 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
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
  );
}
