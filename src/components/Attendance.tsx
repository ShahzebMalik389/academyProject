import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ClipboardCheck,
  Filter,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { ApiAttendance, ApiStudent } from '../types';
import { authFetch } from '../utils/auth';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');
type AttendanceStatus = ApiAttendance['status'];
type MarkingStatus = Exclude<AttendanceStatus, 'leave'> | '';

interface ApiResponse {
  success?: boolean;
  message?: string;
  students?: ApiStudent[];
  attendance?: ApiAttendance[];
  created?: number;
  updated?: number;
}

interface AttendanceDraft {
  student: ApiStudent;
  status: MarkingStatus | 'leave';
  remarks: string;
  existing: boolean;
}

const localDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const studentIdOf = (record: ApiAttendance) =>
  typeof record.student === 'string' ? record.student : record.student?._id || '';

const studentOf = (record: ApiAttendance) =>
  typeof record.student === 'string' ? null : record.student;

const dayOf = (value: string) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
};

const formatDate = (value: string) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? '—'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(parsed);
};

const statusClass = (status: AttendanceStatus) => {
  switch (status) {
    case 'present':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    case 'absent':
      return 'bg-rose-50 text-rose-700 ring-rose-200';
    case 'late':
      return 'bg-amber-50 text-amber-700 ring-amber-200';
    default:
      return 'bg-sky-50 text-sky-700 ring-sky-200';
  }
};

function uniqueRecords(records: ApiAttendance[], excludeFuture = false) {
  const today = localDateKey();
  const ordered = [...records].sort(
    (left, right) =>
      new Date(right.updatedAt || right.date).getTime() -
      new Date(left.updatedAt || left.date).getTime()
  );
  const unique = new Map<string, ApiAttendance>();

  ordered.forEach((record) => {
    const studentId = studentIdOf(record);
    const date = dayOf(record.date);
    if (!studentId || !date || (excludeFuture && date > today)) return;
    const key = `${studentId}:${date}`;
    if (!unique.has(key)) unique.set(key, record);
  });

  return [...unique.values()];
}

export default function Attendance() {
  const [students, setStudents] = useState<ApiStudent[]>([]);
  const [records, setRecords] = useState<ApiAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [markingOpen, setMarkingOpen] = useState(false);
  const [markDate, setMarkDate] = useState(localDateKey);
  const [markCourse, setMarkCourse] = useState('');
  const [markStudents, setMarkStudents] = useState<ApiStudent[]>([]);
  const [drafts, setDrafts] = useState<AttendanceDraft[]>([]);
  const [markLoading, setMarkLoading] = useState(false);
  const [savingBatch, setSavingBatch] = useState(false);
  const [markError, setMarkError] = useState('');

  const [dateFilter, setDateFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [editingRecord, setEditingRecord] = useState<ApiAttendance | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('present');
  const [editRemarks, setEditRemarks] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [studentsResponse, attendanceResponse] = await Promise.all([
        authFetch(`${API_BASE_URL}/api/attendance/students`),
        authFetch(`${API_BASE_URL}/api/attendance`),
      ]);
      const [studentsData, attendanceData]: [ApiResponse, ApiResponse] =
        await Promise.all([studentsResponse.json(), attendanceResponse.json()]);

      if (!studentsResponse.ok || !studentsData.success) {
        throw new Error(studentsData.message || 'Unable to load enrolled students.');
      }
      if (!attendanceResponse.ok || !attendanceData.success) {
        throw new Error(attendanceData.message || 'Unable to load attendance records.');
      }

      setStudents(studentsData.students || []);
      setRecords(attendanceData.attendance || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load attendance data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const courses = useMemo(
    () => [...new Set(students.map((student) => student.course).filter(Boolean))].sort(),
    [students]
  );
  const studentsById = useMemo(
    () => new Map(students.map((student) => [student._id, student])),
    [students]
  );
  const pastRecords = useMemo(() => uniqueRecords(records, true), [records]);
  const historyRecords = useMemo(() => uniqueRecords(records), [records]);

  const studentStats = useMemo(() => {
    const stats = new Map<
      string,
      { total: number; present: number; absent: number; late: number }
    >();

    pastRecords.forEach((record) => {
      const studentId = studentIdOf(record);
      const current = stats.get(studentId) || { total: 0, present: 0, absent: 0, late: 0 };
      current.total += 1;
      if (record.status === 'present') current.present += 1;
      if (record.status === 'absent') current.absent += 1;
      if (record.status === 'late') current.late += 1;
      stats.set(studentId, current);
    });
    return stats;
  }, [pastRecords]);

  const todayRecords = pastRecords.filter((record) => dayOf(record.date) === localDateKey());
  const todayPresent = todayRecords.filter((record) => record.status === 'present').length;
  const todayAbsent = todayRecords.filter((record) => record.status === 'absent').length;
  const todayLate = todayRecords.filter((record) => record.status === 'late').length;
  const attendanceDays = new Set(pastRecords.map((record) => dayOf(record.date))).size;
  const overallRate = pastRecords.length
    ? Math.round(
        (pastRecords.filter((record) => record.status === 'present' || record.status === 'late')
          .length /
          pastRecords.length) *
          100
      )
    : null;

  const filteredHistory = historyRecords
    .filter((record) => {
      const student = studentsById.get(studentIdOf(record)) || studentOf(record);
      const query = search.trim().toLowerCase();
      return (
        (!dateFilter || dayOf(record.date) === dateFilter) &&
        (courseFilter === 'All' || student?.course === courseFilter) &&
        (statusFilter === 'All' || record.status === statusFilter) &&
        (!query ||
          student?.name.toLowerCase().includes(query) ||
          student?.admissionNumber.toLowerCase().includes(query))
      );
    })
    .sort((left, right) => {
      const dateOrder = dayOf(right.date).localeCompare(dayOf(left.date));
      if (dateOrder !== 0) return dateOrder;
      const leftStudent = studentsById.get(studentIdOf(left)) || studentOf(left);
      const rightStudent = studentsById.get(studentIdOf(right)) || studentOf(right);
      return (leftStudent?.name || '').localeCompare(rightStudent?.name || '');
    });

  useEffect(() => {
    if (!markingOpen || !markCourse) {
      setMarkStudents([]);
      setDrafts([]);
      return;
    }

    let active = true;
    const loadCourseRoster = async () => {
      setMarkLoading(true);
      setMarkError('');
      try {
        const response = await authFetch(
          `${API_BASE_URL}/api/attendance/students?course=${encodeURIComponent(markCourse)}`
        );
        const data: ApiResponse = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Unable to load students for this course.');
        }
        if (!active) return;

        const roster = data.students || [];
        const savedByStudent = new Map<string, ApiAttendance>();
        uniqueRecords(records).forEach((record) => {
          if (dayOf(record.date) === markDate) savedByStudent.set(studentIdOf(record), record);
        });
        setMarkStudents(roster);
        setDrafts(
          roster.map((student) => {
            const saved = savedByStudent.get(student._id);
            return {
              student,
              status: saved?.status || '',
              remarks: saved?.remarks || '',
              existing: Boolean(saved),
            };
          })
        );
      } catch (loadError) {
        if (active) {
          setMarkError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load students for this course.'
          );
        }
      } finally {
        if (active) setMarkLoading(false);
      }
    };

    void loadCourseRoster();
    return () => {
      active = false;
    };
  }, [markingOpen, markCourse, markDate, records]);

  const openMarking = () => {
    setSuccess('');
    setMarkError('');
    setMarkDate(localDateKey());
    setMarkCourse(courses[0] || '');
    setMarkingOpen(true);
  };

  const updateDraft = (studentId: string, values: Partial<AttendanceDraft>) => {
    setDrafts((current) =>
      current.map((draft) =>
        draft.student._id === studentId ? { ...draft, ...values } : draft
      )
    );
  };

  const saveBatch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMarkError('');
    setSuccess('');
    if (!markDate || !markCourse || drafts.length === 0) {
      setMarkError('Select a date and course with enrolled students before saving.');
      return;
    }
    if (drafts.some((draft) => !draft.status)) {
      setMarkError('Choose Present, Absent, or Late for every student before saving.');
      return;
    }

    const existingCount = drafts.filter((draft) => draft.existing).length;
    if (
      existingCount > 0 &&
      !window.confirm(
        `${existingCount} attendance record${existingCount === 1 ? '' : 's'} already exist for this date and course. Save to update existing records?`
      )
    ) {
      return;
    }

    setSavingBatch(true);
    try {
      const response = await authFetch(`${API_BASE_URL}/api/attendance/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: markDate,
          records: drafts.map((draft) => ({
            student: draft.student._id,
            status: draft.status,
            remarks: draft.remarks,
          })),
        }),
      });
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to save attendance.');
      }
      setMarkingOpen(false);
      setSuccess(data.message || 'Attendance saved successfully.');
      await fetchData();
    } catch (saveError) {
      setMarkError(saveError instanceof Error ? saveError.message : 'Unable to save attendance.');
    } finally {
      setSavingBatch(false);
    }
  };

  const startEditing = (record: ApiAttendance) => {
    setEditError('');
    setEditStatus(record.status);
    setEditRemarks(record.remarks || '');
    setEditingRecord(record);
  };

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingRecord) return;
    setEditError('');
    setSuccess('');
    if (
      !window.confirm(
        'Update this saved attendance record with the status and remarks shown?'
      )
    ) {
      return;
    }

    setSavingEdit(true);
    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/attendance/${encodeURIComponent(editingRecord._id)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: editStatus, remarks: editRemarks }),
        }
      );
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update attendance.');
      }
      setEditingRecord(null);
      setSuccess(data.message || 'Attendance updated successfully.');
      await fetchData();
    } catch (saveError) {
      setEditError(saveError instanceof Error ? saveError.message : 'Unable to update attendance.');
    } finally {
      setSavingEdit(false);
    }
  };

  const summaryCards = [
    {
      label: 'Enrolled Students',
      value: students.length,
      icon: Users,
      color: 'text-indigo-700',
      bg: 'bg-indigo-50',
      note: 'Active student roster',
    },
    {
      label: 'Attendance Days',
      value: attendanceDays,
      icon: CalendarDays,
      color: 'text-sky-700',
      bg: 'bg-sky-50',
      note: 'Dates with saved records',
    },
    {
      label: 'Present Today',
      value: todayPresent,
      icon: CheckCircle2,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
      note: 'Saved for today',
    },
    {
      label: 'Absent Today',
      value: todayAbsent,
      icon: XCircle,
      color: 'text-rose-700',
      bg: 'bg-rose-50',
      note: 'Saved for today',
    },
    {
      label: 'Late Today',
      value: todayLate,
      icon: Clock3,
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      note: 'Saved for today',
    },
    {
      label: 'Overall Attendance',
      value: overallRate === null ? '—' : `${overallRate}%`,
      icon: Activity,
      color: 'text-violet-700',
      bg: 'bg-violet-50',
      note: 'Present + late, all saved days',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 text-white shadow-lg">
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100">
              <ClipboardCheck size={15} /> ACADEMY OPERATIONS
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Attendance Management</h1>
            <p className="mt-2 text-sm leading-6 text-blue-100/80 sm:text-base">
              Take course attendance, review saved history, and track student participation across all recorded dates.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void fetchData()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openMarking}
              disabled={loading || courses.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-950 shadow-sm transition hover:bg-blue-50 disabled:opacity-50"
            >
              <Plus size={18} /> New Attendance
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-white/10 bg-white/[0.04] sm:grid-cols-3">
          <div className="px-6 py-3 text-sm text-blue-100/80 sm:px-8">
            Reporting period <span className="ml-1 font-semibold text-white">All saved dates</span>
          </div>
          <div className="border-l border-white/10 px-6 py-3 text-sm text-blue-100/80 sm:px-8">
            Attendance date <span className="ml-1 font-semibold text-white">{formatDate(localDateKey())}</span>
          </div>
          <div className="col-span-2 hidden border-l border-white/10 px-6 py-3 text-sm text-blue-100/80 sm:col-span-1 sm:block sm:px-8">
            Access <span className="ml-1 font-semibold text-white">Protected staff workspace</span>
          </div>
        </div>
      </header>

      {success && (
        <div role="status" className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{success}</span>
          <button type="button" aria-label="Dismiss success message" onClick={() => setSuccess('')}>
            <X size={17} />
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center">
          <span>{error}</span>
          <button type="button" onClick={() => void fetchData()} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      <section aria-label="Attendance summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summaryCards.map(({ label, value, icon: Icon, color, bg, note }) => (
          <article key={label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {loading ? <span className="text-slate-300">—</span> : value}
                </p>
                <p className="mt-2 text-xs text-slate-400">{note}</p>
              </div>
              <div className={`rounded-2xl p-3 ${bg} ${color}`}>
                <Icon size={22} />
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Student Attendance Overview</h2>
            <p className="mt-1 text-sm text-slate-500">All-time totals use unique saved dates and exclude future records.</p>
          </div>
          <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {loading ? 'Loading…' : `${students.length} enrolled`}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead className="bg-slate-50/80">
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3">Student</th>
                <th className="px-4 py-3">Admission No.</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3 text-center">Days</th>
                <th className="px-4 py-3 text-center">Present</th>
                <th className="px-4 py-3 text-center">Absent</th>
                <th className="px-4 py-3 text-center">Late</th>
                <th className="px-5 py-3 text-right">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => {
                const stats = studentStats.get(student._id) || {
                  total: 0,
                  present: 0,
                  absent: 0,
                  late: 0,
                };
                const percentage = stats.total
                  ? Math.round(((stats.present + stats.late) / stats.total) * 100)
                  : null;
                return (
                  <tr key={student._id} className="text-sm transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-800">{student.name}</div>
                      <div className="mt-0.5 text-xs text-slate-400">{student.phone || 'No phone listed'}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{student.admissionNumber}</td>
                    <td className="px-4 py-3.5 text-slate-600">{student.course}</td>
                    <td className="px-4 py-3.5 text-center font-medium text-slate-700">{stats.total}</td>
                    <td className="px-4 py-3.5 text-center font-semibold text-emerald-700">{stats.present}</td>
                    <td className="px-4 py-3.5 text-center font-semibold text-rose-700">{stats.absent}</td>
                    <td className="px-4 py-3.5 text-center font-semibold text-amber-700">{stats.late}</td>
                    <td className="px-5 py-3.5 text-right">
                      {percentage === null ? (
                        <span className="text-slate-400">No records</span>
                      ) : (
                        <span className={`inline-flex min-w-16 justify-center rounded-full px-2.5 py-1 text-xs font-bold ${percentage >= 75 ? 'bg-emerald-50 text-emerald-700' : percentage >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
                          {percentage}%
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && students.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <Users className="mx-auto mb-2 text-slate-300" size={28} />
                    <p className="font-semibold text-slate-600">No active students found</p>
                    <p className="mt-1 text-sm text-slate-400">The protected student roster is currently empty.</p>
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={8} role="status" className="px-6 py-12 text-center text-sm text-slate-500">
                    <LoaderCircle className="mx-auto mb-2 animate-spin text-blue-600" size={22} />
                    Loading student attendance...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Attendance History</h2>
              <p className="mt-1 text-sm text-slate-500">Review saved records across dates and correct a record when needed.</p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <label className="relative">
                <span className="sr-only">Search by student name or admission number</span>
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search student..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <label className="relative">
                <span className="sr-only">Filter attendance by date</span>
                <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <label className="relative">
                <span className="sr-only">Filter attendance by course</span>
                <Filter size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={courseFilter}
                  onChange={(event) => setCourseFilter(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="All">All courses</option>
                  {courses.map((course) => <option key={course} value={course}>{course}</option>)}
                </select>
              </label>
              <label className="relative">
                <span className="sr-only">Filter attendance by status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="All">All statuses</option>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="late">Late</option>
                  <option value="leave">Leave</option>
                </select>
              </label>
            </div>
          </div>
          {dateFilter && (
            <button type="button" onClick={() => setDateFilter('')} className="mt-3 text-xs font-semibold text-blue-700 hover:text-blue-900">
              Clear date filter
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50/80">
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3">Student</th>
                <th className="px-4 py-3">Admission No.</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Remarks</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHistory.map((record) => {
                const student = studentsById.get(studentIdOf(record)) || studentOf(record);
                return (
                  <tr key={record._id} className="text-sm transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-800">{student?.name || 'Unknown student'}</td>
                    <td className="px-4 py-3.5 text-slate-600">{student?.admissionNumber || '—'}</td>
                    <td className="px-4 py-3.5 text-slate-600">{student?.course || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{formatDate(record.date)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ring-inset ${statusClass(record.status)}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="max-w-56 truncate px-4 py-3.5 text-slate-500" title={record.remarks || ''}>{record.remarks || '—'}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => startEditing(record)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Pencil size={14} /> Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredHistory.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <CalendarDays className="mx-auto mb-2 text-slate-300" size={28} />
                    <p className="font-semibold text-slate-600">No attendance records match</p>
                    <p className="mt-1 text-sm text-slate-400">Adjust or clear the selected filters to see other saved records.</p>
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={7} role="status" className="px-6 py-12 text-center text-sm text-slate-500">
                    Loading attendance history...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:px-6">
          <span>{loading ? 'Loading records…' : `Showing ${filteredHistory.length} record${filteredHistory.length === 1 ? '' : 's'}`}</span>
          <span>Duplicate student/date records are consolidated to the latest saved entry.</span>
        </div>
      </section>

      {markingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
          <section role="dialog" aria-modal="true" aria-labelledby="new-attendance-title" className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  <ClipboardCheck size={14} /> ATTENDANCE ENTRY
                </div>
                <h2 id="new-attendance-title" className="text-xl font-bold text-slate-900 sm:text-2xl">New Attendance</h2>
                <p className="mt-1 text-sm text-slate-500">Choose a date and course, then set the status for every enrolled student.</p>
              </div>
              <button type="button" onClick={() => setMarkingOpen(false)} aria-label="Close new attendance form" className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800">
                <X size={21} />
              </button>
            </header>

            <form onSubmit={saveBatch} className="flex min-h-0 flex-1 flex-col">
              <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:grid-cols-2 sm:px-7">
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  Attendance date
                  <input
                    type="date"
                    required
                    value={markDate}
                    onChange={(event) => setMarkDate(event.target.value)}
                    disabled={savingBatch}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  Course
                  <select
                    required
                    value={markCourse}
                    onChange={(event) => setMarkCourse(event.target.value)}
                    disabled={savingBatch || courses.length === 0}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  >
                    {courses.length === 0 && <option value="">No active courses found</option>}
                    {courses.map((course) => <option key={course} value={course}>{course}</option>)}
                  </select>
                </label>
              </div>

              {markError && (
                <div role="alert" className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:mx-7">
                  {markError}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-7">
                <div>
                  <p className="font-semibold text-slate-800">Enrolled students</p>
                  <p className="text-xs text-slate-500">
                    {markLoading ? 'Loading course roster…' : `${markStudents.length} student${markStudents.length === 1 ? '' : 's'} in ${markCourse || 'this course'}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrafts((current) => current.map((draft) => ({ ...draft, status: 'present' })))}
                  disabled={markLoading || savingBatch || drafts.length === 0}
                  className="whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50 sm:px-4 sm:text-sm"
                >
                  Mark All Present
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-auto px-5 pb-5 sm:px-7">
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full min-w-[700px] text-left">
                    <thead className="sticky top-0 bg-slate-50">
                      <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">Admission No.</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {drafts.map((draft) => (
                        <tr key={draft.student._id} className="text-sm">
                          <td className="px-4 py-3">
                            <span className="font-semibold text-slate-800">{draft.student.name}</span>
                            {draft.existing && (
                              <span className="ml-2 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700">Saved</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{draft.student.admissionNumber}</td>
                          <td className="px-4 py-3">
                            <select
                              required
                              value={draft.status}
                              onChange={(event) => updateDraft(draft.student._id, { status: event.target.value as AttendanceDraft['status'] })}
                              disabled={savingBatch || markLoading}
                              className={`min-w-32 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400 ${draft.status ? statusClass(draft.status) : 'bg-white text-slate-500'}`}
                            >
                              <option value="" disabled>Select status</option>
                              <option value="present">Present</option>
                              <option value="absent">Absent</option>
                              <option value="late">Late</option>
                              {draft.status === 'leave' && <option value="leave">Leave (saved)</option>}
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              value={draft.remarks}
                              onChange={(event) => updateDraft(draft.student._id, { remarks: event.target.value })}
                              maxLength={500}
                              placeholder="Optional"
                              disabled={savingBatch || markLoading}
                              className="w-full min-w-40 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
                            />
                          </td>
                        </tr>
                      ))}
                      {!markLoading && markStudents.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center text-sm text-slate-500">
                            No active students are enrolled in this course.
                          </td>
                        </tr>
                      )}
                      {markLoading && (
                        <tr>
                          <td colSpan={4} role="status" className="px-6 py-12 text-center text-sm text-slate-500">
                            <LoaderCircle className="mx-auto mb-2 animate-spin text-blue-600" size={22} />
                            Loading course roster...
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                <button type="button" onClick={() => setMarkingOpen(false)} disabled={savingBatch} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">
                  Cancel
                </button>
                <button type="submit" disabled={savingBatch || markLoading || drafts.length === 0 || drafts.some((draft) => !draft.status)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
                  {savingBatch ? <LoaderCircle size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
                  {savingBatch ? 'Saving attendance…' : 'Save Attendance'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {editingRecord && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="edit-attendance-title" className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                  <Pencil size={13} /> CORRECT RECORD
                </div>
                <h2 id="edit-attendance-title" className="text-xl font-bold text-slate-900">Edit attendance</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {studentOf(editingRecord)?.name || 'Student'} · {formatDate(editingRecord.date)}
                </p>
              </div>
              <button type="button" onClick={() => setEditingRecord(null)} aria-label="Close edit form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <X size={19} />
              </button>
            </div>
            {editError && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{editError}</p>}
            <form onSubmit={saveEdit} className="mt-5 space-y-4">
              <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
                Attendance status
                <select value={editStatus} onChange={(event) => setEditStatus(event.target.value as AttendanceStatus)} disabled={savingEdit} className={`w-full rounded-xl border border-slate-200 px-3 py-2.5 capitalize outline-none focus:border-blue-400 ${statusClass(editStatus)}`}>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="late">Late</option>
                  <option value="leave">Leave</option>
                </select>
              </label>
              <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
                Remarks
                <textarea value={editRemarks} onChange={(event) => setEditRemarks(event.target.value)} maxLength={500} rows={3} disabled={savingEdit} placeholder="Optional remarks" className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-400" />
              </label>
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setEditingRecord(null)} disabled={savingEdit} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
                  {savingEdit ? <LoaderCircle size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {savingEdit ? 'Saving…' : 'Save correction'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
