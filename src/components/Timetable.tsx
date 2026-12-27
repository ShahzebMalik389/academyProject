import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Activity,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Eye,
  GraduationCap,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import type { ApiTimetable, ApiTimetableOptions, TimetableDay } from '../types';
import { authFetch, readAuthSession } from '../utils/auth';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');

const days: TimetableDay[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

type ViewMode = 'week' | 'day';
type ActiveFilter = 'All' | 'Active' | 'Inactive';

interface ApiResponse {
  success?: boolean;
  message?: string;
  timetables?: ApiTimetable[];
  timetable?: ApiTimetable;
  courses?: string[];
  teachers?: ApiTimetableOptions['teachers'];
  totalTeachers?: number;
}

interface TimetableForm {
  course: string;
  subject: string;
  teacher: string;
  day: TimetableDay;
  startTime: string;
  endTime: string;
  room: string;
  isActive: boolean;
}

const currentDay = (): TimetableDay => {
  const index = (new Date().getDay() + 6) % 7;
  return days[index];
};

const teacherIdOf = (entry: ApiTimetable) =>
  typeof entry.teacher === 'string' ? entry.teacher : entry.teacher?._id || '';

const teacherNameOf = (entry: ApiTimetable) =>
  typeof entry.teacher === 'string' ? 'Teacher details unavailable' : entry.teacher?.name || 'Teacher';

const displayTime = (value: string) => {
  const [hours, minutes] = value.split(':').map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return value;
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
};

const courseThemes = [
  'border-blue-200 bg-blue-50 text-blue-950',
  'border-violet-200 bg-violet-50 text-violet-950',
  'border-emerald-200 bg-emerald-50 text-emerald-950',
  'border-amber-200 bg-amber-50 text-amber-950',
  'border-rose-200 bg-rose-50 text-rose-950',
  'border-cyan-200 bg-cyan-50 text-cyan-950',
];

const themeForCourse = (course: string) => {
  let hash = 0;
  for (let index = 0; index < course.length; index += 1) {
    hash = (hash * 31 + course.charCodeAt(index)) | 0;
  }
  return courseThemes[Math.abs(hash) % courseThemes.length];
};

const blankForm = (course = '', teacher = '', day = currentDay()): TimetableForm => ({
  course,
  subject: '',
  teacher,
  day,
  startTime: '',
  endTime: '',
  room: '',
  isActive: true,
});

export default function Timetable() {
  const session = useMemo(() => readAuthSession(), []);
  const isAdmin = session?.user.role === 'admin';
  const isTeacher = session?.user.role === 'teacher';
  const [entries, setEntries] = useState<ApiTimetable[]>([]);
  const [options, setOptions] = useState<ApiTimetableOptions>({
    courses: [],
    teachers: [],
    totalTeachers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [courseFilter, setCourseFilter] = useState('All');
  const [teacherFilter, setTeacherFilter] = useState(
    isTeacher && session?.user.id ? session.user.id : 'All'
  );
  const [dayFilter, setDayFilter] = useState<'All' | TimetableDay>('All');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('All');
  const [subjectSearch, setSubjectSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<TimetableForm>(() => blankForm());
  const [editingId, setEditingId] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [detailsEntry, setDetailsEntry] = useState<ApiTimetable | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [timetableResponse, optionsResponse] = await Promise.all([
        authFetch(`${API_BASE_URL}/api/timetable`),
        authFetch(`${API_BASE_URL}/api/timetable/options`),
      ]);
      const [timetableData, optionsData]: [ApiResponse, ApiResponse] =
        await Promise.all([timetableResponse.json(), optionsResponse.json()]);

      if (!timetableResponse.ok || !timetableData.success) {
        throw new Error(timetableData.message || 'Unable to load timetable entries.');
      }
      if (!optionsResponse.ok || !optionsData.success) {
        throw new Error(optionsData.message || 'Unable to load timetable filters.');
      }

      setEntries(timetableData.timetables || []);
      setOptions({
        courses: optionsData.courses || [],
        teachers: optionsData.teachers || [],
        totalTeachers: optionsData.totalTeachers || 0,
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load the timetable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const today = currentDay();
  const activeEntries = entries.filter((entry) => entry.isActive);
  const classesToday = activeEntries.filter((entry) => entry.day === today).length;
  const filteredEntries = useMemo(() => {
    const query = subjectSearch.trim().toLowerCase();
    return entries
      .filter((entry) => {
        const teacherId = teacherIdOf(entry);
        const matchesCourse = courseFilter === 'All' || entry.course === courseFilter;
        const matchesTeacher = teacherFilter === 'All' || teacherId === teacherFilter;
        const matchesDay = dayFilter === 'All' || entry.day === dayFilter;
        const matchesStatus =
          activeFilter === 'All' ||
          (activeFilter === 'Active' ? entry.isActive : !entry.isActive);
        const matchesSubject = !query || entry.subject.toLowerCase().includes(query);
        return matchesCourse && matchesTeacher && matchesDay && matchesStatus && matchesSubject;
      })
      .sort((left, right) => {
        const dayOrder = days.indexOf(left.day) - days.indexOf(right.day);
        return dayOrder || left.startTime.localeCompare(right.startTime);
      });
  }, [entries, courseFilter, teacherFilter, dayFilter, activeFilter, subjectSearch]);

  const visibleDays =
    viewMode === 'day'
      ? [dayFilter === 'All' ? today : dayFilter]
      : dayFilter === 'All'
      ? days
      : [dayFilter];

  const openCreateForm = () => {
    setEditingId('');
    setForm(blankForm(options.courses[0] || '', options.teachers[0]?._id || '', today));
    setFormError('');
    setSuccess('');
    setFormOpen(true);
  };

  const openEditForm = (entry: ApiTimetable) => {
    setEditingId(entry._id);
    setForm({
      course: entry.course,
      subject: entry.subject,
      teacher: teacherIdOf(entry),
      day: entry.day,
      startTime: entry.startTime,
      endTime: entry.endTime,
      room: entry.room,
      isActive: entry.isActive,
    });
    setFormError('');
    setSuccess('');
    setFormOpen(true);
    setDetailsEntry(null);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    setSuccess('');
    if (!form.course || !form.subject.trim() || !form.teacher || !form.room.trim()) {
      setFormError('Complete all required fields before saving.');
      return;
    }
    if (!form.startTime || !form.endTime || form.endTime <= form.startTime) {
      setFormError('End time must be later than start time.');
      return;
    }

    setSaving(true);
    try {
      const response = await authFetch(
        editingId
          ? `${API_BASE_URL}/api/timetable/${encodeURIComponent(editingId)}`
          : `${API_BASE_URL}/api/timetable`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            course: form.course.trim(),
            subject: form.subject.trim(),
            room: form.room.trim(),
          }),
        }
      );
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to save this timetable entry.');
      }

      setFormOpen(false);
      setSuccess(data.message || (editingId ? 'Timetable updated.' : 'Timetable created.'));
      await fetchData();
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : 'Unable to save timetable.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entry: ApiTimetable) => {
    const confirmed = window.confirm(
      `Delete ${entry.subject} for ${entry.course} on ${entry.day}? Only this timetable entry will be removed.`
    );
    if (!confirmed) return;

    setDeletingId(entry._id);
    setError('');
    setSuccess('');
    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/timetable/${encodeURIComponent(entry._id)}`,
        { method: 'DELETE' }
      );
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to delete this timetable entry.');
      }
      setSuccess(data.message || 'Timetable entry deleted.');
      await fetchData();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete timetable.');
    } finally {
      setDeletingId('');
    }
  };

  const summaryCards = [
    {
      label: 'Classes Scheduled',
      value: entries.length,
      note: 'Visible schedule entries',
      icon: CalendarClock,
      tint: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Total Courses',
      value: options.courses.length,
      note: 'From student enrollment records',
      icon: BookOpen,
      tint: 'bg-violet-50 text-violet-700',
    },
    {
      label: 'Total Teachers',
      value: options.totalTeachers,
      note: 'Active teacher accounts',
      icon: GraduationCap,
      tint: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Classes Today',
      value: classesToday,
      note: today,
      icon: Clock3,
      tint: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Active Entries',
      value: activeEntries.length,
      note: 'Currently published classes',
      icon: Activity,
      tint: 'bg-cyan-50 text-cyan-700',
    },
  ];

  const clearFilters = () => {
    setCourseFilter('All');
    setTeacherFilter(isTeacher && session?.user.id ? session.user.id : 'All');
    setDayFilter('All');
    setActiveFilter('All');
    setSubjectSearch('');
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 text-white shadow-lg">
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100">
              <CalendarClock size={15} /> ACADEMY SCHEDULE
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Timetable Management</h1>
            <p className="mt-2 text-sm leading-6 text-blue-100/80 sm:text-base">
              {isAdmin
                ? 'Plan and maintain the academy schedule with clear course, teacher, and room assignments.'
                : 'View the classes assigned to your authenticated teacher account.'}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void fetchData()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={openCreateForm}
                disabled={loading || options.courses.length === 0 || options.teachers.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-950 shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={18} /> Create Timetable
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 border-t border-white/10 bg-white/[0.04] sm:grid-cols-3">
          <div className="px-6 py-3 text-sm text-blue-100/80 sm:px-8">
            Schedule <span className="ml-1 font-semibold text-white">Weekly overview</span>
          </div>
          <div className="border-t border-white/10 px-6 py-3 text-sm text-blue-100/80 sm:border-l sm:border-t-0 sm:px-8">
            Today <span className="ml-1 font-semibold text-white">{today}</span>
          </div>
          <div className="border-t border-white/10 px-6 py-3 text-sm text-blue-100/80 sm:border-l sm:border-t-0 sm:px-8">
            Permissions <span className="ml-1 font-semibold text-white">{isAdmin ? 'Administrator' : 'Teacher · own schedule'}</span>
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
          <button type="button" onClick={() => void fetchData()} className="font-semibold underline">Retry</button>
        </div>
      )}

      <section aria-label="Timetable summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {summaryCards.map(({ label, value, note, icon: Icon, tint }) => (
          <article key={label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {loading ? <span className="text-slate-300">—</span> : value}
                </p>
                <p className="mt-2 text-xs text-slate-400">{note}</p>
              </div>
              <div className={`rounded-2xl p-3 ${tint}`}><Icon size={21} /></div>
            </div>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={18} className="text-blue-700" />
              <h2 className="font-bold text-slate-900">Schedule filters</h2>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
              <label className="relative">
                <span className="sr-only">Search subject</span>
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={subjectSearch}
                  onChange={(event) => setSubjectSearch(event.target.value)}
                  placeholder="Search subject..."
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <select value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400">
                <option value="All">All courses</option>
                {options.courses.map((course) => <option key={course} value={course}>{course}</option>)}
              </select>
              <select value={teacherFilter} onChange={(event) => setTeacherFilter(event.target.value)} disabled={isTeacher} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400 disabled:bg-slate-50">
                {isAdmin && <option value="All">All teachers</option>}
                {options.teachers.map((teacher) => <option key={teacher._id} value={teacher._id}>{teacher.name}</option>)}
              </select>
              <select value={dayFilter} onChange={(event) => setDayFilter(event.target.value as 'All' | TimetableDay)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400">
                <option value="All">All days</option>
                {days.map((day) => <option key={day} value={day}>{day}</option>)}
              </select>
              <select value={activeFilter} onChange={(event) => setActiveFilter(event.target.value as ActiveFilter)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400">
                <option value="All">All status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex w-fit rounded-xl bg-slate-100 p-1">
              <button type="button" onClick={() => setViewMode('week')} className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${viewMode === 'week' ? 'bg-white text-blue-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                Weekly view
              </button>
              <button type="button" onClick={() => setViewMode('day')} className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${viewMode === 'day' ? 'bg-white text-blue-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                Daily view
              </button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500">{loading ? 'Loading schedule…' : `${filteredEntries.length} matching class${filteredEntries.length === 1 ? '' : 'es'}`}</p>
              <button type="button" onClick={clearFilters} className="text-xs font-semibold text-blue-700 hover:text-blue-900">Clear filters</button>
            </div>
          </div>
        </div>
      </section>

      {loading && entries.length === 0 ? (
        <div role="status" className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="mx-auto mb-3 animate-spin text-blue-700" size={26} />
          Loading weekly timetable...
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{viewMode === 'week' ? 'Weekly schedule' : `${visibleDays[0]} schedule`}</h2>
              <p className="mt-1 text-sm text-slate-500">Each class is displayed using the schedule time and assigned room.</p>
            </div>
            <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
              {filteredEntries.length} class{filteredEntries.length === 1 ? '' : 'es'}
            </span>
          </div>
          <div className={viewMode === 'week' ? 'overflow-x-auto' : ''}>
            <div className={viewMode === 'week' ? 'grid min-w-[1120px] grid-cols-7 divide-x divide-slate-100' : 'grid grid-cols-1'}>
              {visibleDays.map((day) => {
                const dayEntries = filteredEntries.filter((entry) => entry.day === day);
                const isToday = day === today;
                return (
                  <div key={day} className={`min-h-[270px] ${isToday ? 'bg-blue-50/40' : 'bg-white'}`}>
                    <div className={`sticky top-0 z-10 border-b px-3 py-3 ${isToday ? 'border-blue-200 bg-blue-100/90' : 'border-slate-100 bg-slate-50/95'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={`text-sm font-bold ${isToday ? 'text-blue-900' : 'text-slate-700'}`}>{day}</h3>
                        {isToday && <span className="rounded-full bg-blue-700 px-2 py-0.5 text-[10px] font-bold uppercase text-white">Today</span>}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">{dayEntries.length} class{dayEntries.length === 1 ? '' : 'es'}</p>
                    </div>
                    <div className="space-y-3 p-2.5">
                      {dayEntries.map((entry) => (
                        <article key={entry._id} className={`rounded-xl border p-3 shadow-sm ${themeForCourse(entry.course)} ${!entry.isActive ? 'opacity-65' : ''}`}>
                          <div className="flex items-start justify-between gap-2">
                            <span className="line-clamp-2 text-[10px] font-bold uppercase tracking-wide opacity-70">{entry.course}</span>
                            {!entry.isActive && <span className="shrink-0 rounded-full bg-white/70 px-1.5 py-0.5 text-[9px] font-bold uppercase">Inactive</span>}
                          </div>
                          <h4 className="mt-1.5 text-sm font-bold leading-snug">{entry.subject}</h4>
                          <div className="mt-3 space-y-2 text-[11px]">
                            <p className="flex items-center gap-1.5 font-semibold"><Clock3 size={13} /> {displayTime(entry.startTime)} – {displayTime(entry.endTime)}</p>
                            <p className="flex items-center gap-1.5 opacity-80"><UserRound size={13} /> <span className="truncate">{teacherNameOf(entry)}</span></p>
                            <p className="flex items-center gap-1.5 opacity-80"><MapPin size={13} /> {entry.room}</p>
                          </div>
                          <div className="mt-3 flex gap-1 border-t border-current/10 pt-2">
                            <button type="button" onClick={() => setDetailsEntry(entry)} title="View details" aria-label={`View ${entry.subject} details`} className="rounded-md p-1.5 opacity-70 transition hover:bg-white/70 hover:opacity-100">
                              <Eye size={14} />
                            </button>
                            {isAdmin && (
                              <>
                                <button type="button" onClick={() => openEditForm(entry)} title="Edit timetable" aria-label={`Edit ${entry.subject}`} className="rounded-md p-1.5 opacity-70 transition hover:bg-white/70 hover:opacity-100">
                                  <Pencil size={14} />
                                </button>
                                <button type="button" onClick={() => void handleDelete(entry)} disabled={deletingId === entry._id} title="Delete timetable" aria-label={`Delete ${entry.subject}`} className="rounded-md p-1.5 text-rose-700 opacity-70 transition hover:bg-white/70 hover:opacity-100 disabled:opacity-40">
                                  {deletingId === entry._id ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                </button>
                              </>
                            )}
                          </div>
                        </article>
                      ))}
                      {dayEntries.length === 0 && (
                        <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                          No classes scheduled
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {!loading && entries.length === 0 && (
            <div className="border-t border-slate-100 px-6 py-6 text-center text-sm text-slate-500">
              {isAdmin ? 'No timetable entries yet. Create a schedule to populate the weekly view.' : 'No classes are currently assigned to your teacher account.'}
            </div>
          )}
        </section>
      )}

      {isAdmin && options.courses.length === 0 && !loading && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No course options are available yet. Courses are loaded from existing student enrollment records.
        </p>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
          <section role="dialog" aria-modal="true" aria-labelledby="timetable-form-title" className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  <CalendarClock size={14} /> SCHEDULE DETAILS
                </div>
                <h2 id="timetable-form-title" className="text-xl font-bold text-slate-900">{editingId ? 'Edit timetable' : 'Create timetable'}</h2>
                <p className="mt-1 text-sm text-slate-500">Course options come from saved student enrollments; teacher options are active teacher login accounts.</p>
              </div>
              <button type="button" onClick={() => setFormOpen(false)} disabled={saving} aria-label="Close timetable form" className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-40">
                <X size={21} />
              </button>
            </header>

            {formError && <div role="alert" className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:mx-7">{formError}</div>}

            <form onSubmit={handleSave} className="space-y-4 p-5 sm:p-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  Course
                  <select required value={form.course} onChange={(event) => setForm((previous) => ({ ...previous, course: event.target.value }))} disabled={saving || options.courses.length === 0} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                    <option value="">Select a course</option>
                    {options.courses.map((course) => <option key={course} value={course}>{course}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  Subject
                  <input required maxLength={120} value={form.subject} onChange={(event) => setForm((previous) => ({ ...previous, subject: event.target.value }))} disabled={saving} placeholder="Enter class subject" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  Teacher
                  <select required value={form.teacher} onChange={(event) => setForm((previous) => ({ ...previous, teacher: event.target.value }))} disabled={saving || options.teachers.length === 0} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                    <option value="">Select a teacher</option>
                    {options.teachers.map((teacher) => <option key={teacher._id} value={teacher._id}>{teacher.name} · {teacher.email}</option>)}
                  </select>
                  {options.teachers.length === 0 && <span className="block text-xs font-normal text-amber-700">No active teacher login accounts are available.</span>}
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  Day
                  <select required value={form.day} onChange={(event) => setForm((previous) => ({ ...previous, day: event.target.value as TimetableDay }))} disabled={saving} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                    {days.map((day) => <option key={day} value={day}>{day}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  Start time
                  <input required type="time" value={form.startTime} onChange={(event) => setForm((previous) => ({ ...previous, startTime: event.target.value }))} disabled={saving} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  End time
                  <input required type="time" value={form.endTime} onChange={(event) => setForm((previous) => ({ ...previous, endTime: event.target.value }))} disabled={saving} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  Classroom / room
                  <input required maxLength={100} value={form.room} onChange={(event) => setForm((previous) => ({ ...previous, room: event.target.value }))} disabled={saving} placeholder="e.g. Lab 01" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                  Active status
                  <select value={form.isActive ? 'active' : 'inactive'} onChange={(event) => setForm((previous) => ({ ...previous, isActive: event.target.value === 'active' }))} disabled={saving} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
              </div>
              {form.startTime && form.endTime && form.endTime <= form.startTime && (
                <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">End time must be later than start time.</p>
              )}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setFormOpen(false)} disabled={saving} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={saving || options.courses.length === 0 || options.teachers.length === 0 || !form.startTime || !form.endTime || form.endTime <= form.startTime} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
                  {saving ? <LoaderCircle size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
                  {saving ? 'Saving timetable…' : editingId ? 'Update timetable' : 'Save timetable'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {detailsEntry && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="timetable-details-title" className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${themeForCourse(detailsEntry.course)}`}>{detailsEntry.course}</span>
                <h2 id="timetable-details-title" className="mt-3 text-xl font-bold text-slate-900">{detailsEntry.subject}</h2>
              </div>
              <button type="button" onClick={() => setDetailsEntry(null)} aria-label="Close timetable details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              {[
                ['Day', detailsEntry.day],
                ['Time', `${displayTime(detailsEntry.startTime)} – ${displayTime(detailsEntry.endTime)}`],
                ['Teacher', teacherNameOf(detailsEntry)],
                ['Classroom', detailsEntry.room],
                ['Status', detailsEntry.isActive ? 'Active' : 'Inactive'],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 border-b border-slate-100 pb-3 last:border-0">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="text-right font-semibold text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
            {isAdmin && (
              <div className="mt-5 flex justify-end">
                <button type="button" onClick={() => openEditForm(detailsEntry)} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800">
                  <Pencil size={16} /> Edit entry
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
