import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Edit3,
  FileText,
  GraduationCap,
  LoaderCircle,
  Plus,
  Save,
  Users,
  X,
  LogOut,
  Menu,
  X as CloseIcon,
} from 'lucide-react';
import Attendance from './Attendance';
import Timetable from './Timetable';
import { coursesData } from '../data/courses';
import type {
  ApiAssignment,
  ApiAttendance,
  ApiCourseMaterial,
  ApiTeacher,
  ApiTeacherCourse,
  ApiTimetable,
} from '../types';
import { authFetch } from '../utils/auth';

const API_BASE_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');

type DashboardTab = 'overview' | 'courses' | 'timetable' | 'attendance' | 'assignments' | 'materials';

interface ApiResponse {
  success?: boolean;
  message?: string;
  teacher?: ApiTeacher;
  courses?: string[];
  courseDetails?: ApiTeacherCourse[];
  material?: ApiCourseMaterial;
  assignments?: ApiAssignment[];
  timetables?: ApiTimetable[];
  attendance?: ApiAttendance[];
  materials?: ApiCourseMaterial[];
}

interface AssignmentForm {
  title: string;
  course: string;
  description: string;
  dueDate: string;
  instructions: string;
}

interface MaterialForm {
  title: string;
  course: string;
  description: string;
  type: ApiCourseMaterial['type'];
  url: string;
  uploadedAt: string;
}

const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
};

const blankMaterial = (course = ''): MaterialForm => ({
  title: '',
  course,
  description: '',
  type: 'PDF',
  url: '',
  uploadedAt: localDate(),
});

const materialTypes: ApiCourseMaterial['type'][] = [
  'PDF',
  'Notes',
  'Video',
  'Document',
  'External Link',
];

const blankAssignment = (): AssignmentForm => ({
  title: '',
  course: '',
  description: '',
  dueDate: '',
  instructions: '',
});

const formatDate = (value?: string) => {
  if (!value) return 'Not set';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not set'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};

const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};
interface TeacherDashboardProps {
  onLogout?: () => void;
}

export default function TeacherDashboard({ onLogout }: TeacherDashboardProps) {
  const [teacher, setTeacher] = useState<ApiTeacher | null>(null);
  const [courses, setCourses] = useState<string[]>([]);
  const [courseDetails, setCourseDetails] = useState<ApiTeacherCourse[]>([]);
  const [assignments, setAssignments] = useState<ApiAssignment[]>([]);
  const [timetables, setTimetables] = useState<ApiTimetable[]>([]);
  const [attendance, setAttendance] = useState<ApiAttendance[]>([]);
  const [materials, setMaterials] = useState<ApiCourseMaterial[]>([]);
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [loading, setLoading] = useState(true);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [savingMaterial, setSavingMaterial] = useState(false);
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [editingAssignmentId, setEditingAssignmentId] = useState('');
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [editingMaterialId, setEditingMaterialId] = useState('');
  const [assignmentForm, setAssignmentForm] = useState<AssignmentForm>(blankAssignment);
  const [materialForm, setMaterialForm] = useState<MaterialForm>(blankMaterial);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [materialsError, setMaterialsError] = useState('');
  const [materialsSuccess, setMaterialsSuccess] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const responses = await Promise.all([
        authFetch(`${API_BASE_URL}/api/teachers/me`),
        authFetch(`${API_BASE_URL}/api/assignments`),
        authFetch(`${API_BASE_URL}/api/timetable`),
        authFetch(`${API_BASE_URL}/api/attendance`),
      ]);
      const data = await Promise.all(
        responses.map((response) => response.json() as Promise<ApiResponse>)
      );
      const failedIndex = responses.findIndex(
        (response, index) => !response.ok || !data[index].success
      );
      if (failedIndex !== -1) {
        throw new Error(data[failedIndex].message || 'Unable to load teacher dashboard.');
      }

      setTeacher(data[0].teacher || null);
      setCourses(data[0].courses || []);
      setCourseDetails(data[0].courseDetails || []);
      setAssignments(data[1].assignments || []);
      setTimetables(data[2].timetables || []);
      setAttendance(data[3].attendance || []);
      setAssignmentForm((current) => ({
        ...current,
        course: current.course || data[0].courses?.[0] || '',
      }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load teacher dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMaterials = useCallback(async () => {
    setMaterialsLoading(true);
    setMaterialsError('');
    try {
      const response = await authFetch(`${API_BASE_URL}/api/course-materials`);
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load course materials.');
      }
      setMaterials(data.materials || []);
    } catch (loadError) {
      setMaterialsError(
        loadError instanceof Error ? loadError.message : 'Unable to load course materials.'
      );
    } finally {
      setMaterialsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') void loadDashboard();
  }, [activeTab, loadDashboard]);

  useEffect(() => {
    if (activeTab === 'materials') void loadMaterials();
  }, [activeTab, loadMaterials]);

  const attendanceSummary = useMemo(() => {
    const present = attendance.filter((record) => record.status === 'present').length;
    const late = attendance.filter((record) => record.status === 'late').length;
    const attended = present + late;
    return {
      total: attendance.length,
      present,
      absent: attendance.filter((record) => record.status === 'absent').length,
      late,
      percentage: attendance.length ? Math.round((attended / attendance.length) * 100) : 0,
    };
  }, [attendance]);

  const openAssignmentForm = (assignment?: ApiAssignment) => {
    setError('');
    setShowAssignmentForm(true);
    setEditingAssignmentId(assignment?._id || '');
    setAssignmentForm(
      assignment
        ? {
            title: assignment.title,
            course: assignment.course,
            description: assignment.description,
            dueDate: assignment.dueDate.slice(0, 10),
            instructions: assignment.instructions || '',
          }
        : { ...blankAssignment(), course: courses[0] || '' }
    );
  };

  const submitAssignment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSavingAssignment(true);
    try {
      const response = await authFetch(
        editingAssignmentId
          ? `${API_BASE_URL}/api/assignments/${encodeURIComponent(editingAssignmentId)}`
          : `${API_BASE_URL}/api/assignments`,
        {
        method: editingAssignmentId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assignmentForm),
        }
      );
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to create assignment.');
      }
      setShowAssignmentForm(false);
      setEditingAssignmentId('');
      setAssignmentForm({ ...blankAssignment(), course: courses[0] || '' });
      setSuccess(
        data.message ||
          (editingAssignmentId ? 'Assignment updated successfully.' : 'Assignment created successfully.')
      );
      await loadDashboard();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to create assignment.');
    } finally {
      setSavingAssignment(false);
    }
  };

  const openMaterialForm = (material?: ApiCourseMaterial) => {
    setMaterialsError('');
    setMaterialsSuccess('');
    setEditingMaterialId(material?._id || '');
    setMaterialForm(
      material
        ? {
            title: material.title,
            course: material.course,
            description: material.description || '',
            type: material.type,
            url: material.url,
            uploadedAt: (material.uploadedAt || material.createdAt || localDate()).slice(0, 10),
          }
        : blankMaterial(courses[0] || '')
    );
    setShowMaterialForm(true);
  };

  const saveMaterial = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMaterialsError('');
    setMaterialsSuccess('');
    if (!isHttpUrl(materialForm.url.trim())) {
      setMaterialsError('Enter a valid HTTP or HTTPS resource URL.');
      return;
    }

    setSavingMaterial(true);
    try {
      const response = await authFetch(
        editingMaterialId
          ? `${API_BASE_URL}/api/course-materials/${encodeURIComponent(editingMaterialId)}`
          : `${API_BASE_URL}/api/course-materials`,
        {
          method: editingMaterialId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(materialForm),
        }
      );
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to save course material.');
      }

      setShowMaterialForm(false);
      setEditingMaterialId('');
      setMaterialsSuccess(data.message || 'Course material saved successfully.');
      await loadMaterials();
    } catch (saveError) {
      setMaterialsError(
        saveError instanceof Error ? saveError.message : 'Unable to save course material.'
      );
    } finally {
      setSavingMaterial(false);
    }
  };

  const deleteMaterial = async (material: ApiCourseMaterial) => {
    if (!window.confirm(`Delete "${material.title}" from ${material.course}?`)) return;
    setMaterialsError('');
    setMaterialsSuccess('');
    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/course-materials/${encodeURIComponent(material._id)}`,
        { method: 'DELETE' }
      );
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to delete course material.');
      }
      setMaterialsSuccess(data.message || 'Course material deleted.');
      await loadMaterials();
    } catch (deleteError) {
      setMaterialsError(
        deleteError instanceof Error ? deleteError.message : 'Unable to delete course material.'
      );
    }
  };

  const summaryCards = [
    { title: 'My Courses', value: courses.length, icon: BookOpen, tone: 'bg-blue-50 text-blue-700' },
    { title: 'Scheduled Classes', value: timetables.filter((entry) => entry.isActive).length, icon: CalendarDays, tone: 'bg-indigo-50 text-indigo-700' },
    { title: 'My Assignments', value: assignments.length, icon: ClipboardCheck, tone: 'bg-violet-50 text-violet-700' },
    { title: 'Attendance Rate', value: `${attendanceSummary.percentage}%`, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700' },
  ];

  const tabs: { id: DashboardTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'overview', label: 'Overview', icon: BookOpen },
    { id: 'courses', label: 'My Courses', icon: GraduationCap },
    { id: 'timetable', label: 'My Timetable', icon: CalendarDays },
    { id: 'attendance', label: 'Course Attendance', icon: Users },
    { id: 'assignments', label: 'My Assignments', icon: ClipboardCheck },
    { id: 'materials', label: 'Course Materials', icon: FileText },
  ];

  return (
    <div className="fixed inset-0 z-50 flex overflow-hidden bg-slate-100 text-slate-800">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-950 text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <div>
            <p className="text-xl font-black tracking-wide">MELCA</p>
            <p className="text-[10px] font-semibold tracking-[0.25em] text-blue-300">ACADEMY PORTAL</p>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden" aria-label="Close menu">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 font-bold text-white">
              {teacher?.name?.charAt(0)?.toUpperCase() || 'T'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{teacher?.name || 'Teacher Account'}</p>
              <p className="text-xs text-slate-400">Teacher</p>
            </div>
          </div>
        </div>

        <nav aria-label="Teacher dashboard sections" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Workspace</p>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                activeTab === id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-300 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden" aria-label="Open menu">
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{tabs.find((tab) => tab.id === activeTab)?.label || 'Teacher Dashboard'}</p>
              <p className="hidden text-xs text-slate-500 sm:block">MELCA Academy · Teacher Workspace</p>
            </div>
          </div>
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-800">{teacher?.name || 'Teacher'}</p>
            <p className="text-xs text-slate-500">{teacher?.employeeId || 'Teacher Portal'}</p>
          </div>
        </div>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1600px] space-y-6 pb-8">

      {activeTab === 'overview' && (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map(({ title, value, icon: Icon, tone }) => (
              <article key={title} className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div>
                  <p className="text-sm font-medium text-slate-500">{title}</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? '—' : value}</p>
                </div>
                <span className={`rounded-2xl p-3 ${tone}`}><Icon size={22} /></span>
              </article>
            ))}
          </section>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="font-bold text-slate-900">My Scheduled Classes</h2>
                <p className="mt-1 text-xs text-slate-500">Only timetable entries assigned to your account.</p>
              </div>
              <div className="divide-y divide-slate-100">
                {timetables.slice(0, 5).map((entry) => (
                  <div key={entry._id} className="flex items-start justify-between gap-4 px-5 py-4">
                    <div>
                      <p className="font-semibold text-slate-800">{entry.subject} <span className="font-normal text-slate-500">· {entry.course}</span></p>
                      <p className="mt-1 text-xs text-slate-500">{entry.day} · {entry.room || 'Room not set'}</p>
                    </div>
                    <span className="whitespace-nowrap rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{entry.startTime}–{entry.endTime}</span>
                  </div>
                ))}
                {!loading && timetables.length === 0 && <p className="px-5 py-8 text-center text-sm text-slate-500">No classes are assigned to your timetable yet.</p>}
                {loading && <p className="flex items-center justify-center gap-2 px-5 py-8 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin" />Loading your schedule…</p>}
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="font-bold text-slate-900">My Assignments</h2>
                <p className="mt-1 text-xs text-slate-500">Assignments created by your teacher account.</p>
              </div>
              <div className="divide-y divide-slate-100">
                {assignments.slice(0, 5).map((assignment) => (
                  <div key={assignment._id} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-800">{assignment.title}</p>
                        <p className="mt-1 text-xs text-slate-500">{assignment.subject} · {assignment.course}</p>
                      </div>
                      <span className="whitespace-nowrap text-xs text-slate-500">Due {formatDate(assignment.dueDate)}</span>
                    </div>
                  </div>
                ))}
                {!loading && assignments.length === 0 && <p className="px-5 py-8 text-center text-sm text-slate-500">You have not created any assignments yet.</p>}
                {loading && <p className="flex items-center justify-center gap-2 px-5 py-8 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin" />Loading assignments…</p>}
              </div>
            </section>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-slate-900">Course Attendance Overview</h2>
                <p className="mt-1 text-sm text-slate-500">Statistics are limited to students in courses assigned to you.</p>
              </div>
              <div className="flex gap-4 text-sm">
                <span><strong className="text-slate-900">{attendanceSummary.total}</strong> records</span>
                <span><strong className="text-emerald-700">{attendanceSummary.present}</strong> present</span>
                <span><strong className="text-rose-700">{attendanceSummary.absent}</strong> absent</span>
                <span><strong className="text-amber-700">{attendanceSummary.late}</strong> late</span>
              </div>
            </div>
          </section>
        </>
      )}

      {activeTab === 'courses' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">My Courses</h2>
            <p className="mt-1 text-sm text-slate-500">Courses linked to your active teacher profile, timetable, or assignments.</p>
          </div>
          {loading && courseDetails.length === 0 && (
            <div role="status" className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500">
              <LoaderCircle size={18} className="animate-spin" />Loading your courses…
            </div>
          )}
          {!loading && courseDetails.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <GraduationCap size={30} className="mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700">No courses assigned</p>
              <p className="mt-1 text-sm text-slate-500">Courses will appear here when linked to your teacher profile or schedule.</p>
            </div>
          )}
          {courseDetails.map((course) => {
            const catalogCourse = coursesData.find(
              (item) => item.name.trim().toLowerCase() === course.name.trim().toLowerCase()
            );
            return (
              <article key={course.name} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <header className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{course.name}</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {course.subjects.length
                        ? course.subjects.map((subject) => (
                            <span key={subject} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{subject}</span>
                          ))
                        : <span className="text-sm text-slate-500">Subject not specified</span>}
                    </div>
                    {catalogCourse ? (
                      <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{catalogCourse.description}</p>
                    ) : (
                      <p className="mt-3 text-sm text-slate-500">Additional course details are not listed in the academy catalog.</p>
                    )}
                    {catalogCourse && (
                      <p className="mt-2 text-xs text-slate-500">
                        {catalogCourse.level} · {catalogCourse.duration}
                      </p>
                    )}
                  </div>
                  <div className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-50 px-4 py-3 text-indigo-800">
                    <Users size={18} />
                    <span className="text-sm font-bold">{course.studentCount} enrolled</span>
                  </div>
                </header>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr><th className="px-5 py-3">Student</th><th className="px-4 py-3">Admission Number</th><th className="px-4 py-3">Email</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {course.students.map((student) => (
                        <tr key={student._id}>
                          <td className="px-5 py-3.5 font-semibold text-slate-800">{student.name}</td>
                          <td className="px-4 py-3.5 text-slate-600">{student.admissionNumber}</td>
                          <td className="px-4 py-3.5 text-slate-600">{student.email || 'Email not provided'}</td>
                        </tr>
                      ))}
                      {course.students.length === 0 && (
                        <tr><td colSpan={3} className="px-5 py-8 text-center text-sm text-slate-500">No active enrolled students in this course.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {activeTab === 'timetable' && <Timetable />}
      {activeTab === 'attendance' && <Attendance />}

      {activeTab === 'assignments' && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Assignments</h2>
              <p className="mt-1 text-sm text-slate-500">Manage your assignments and track student submissions.</p>
            </div>
            <button type="button" onClick={() => openAssignmentForm()} disabled={!courses.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
              <Plus size={17} />Create Assignment
            </button>
          </div>

          {showAssignmentForm && (
            <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-bold text-slate-900">{editingAssignmentId ? 'Edit Assignment' : 'New Assignment'}</h3>
                <button type="button" onClick={() => { setShowAssignmentForm(false); setEditingAssignmentId(''); }} disabled={savingAssignment} aria-label="Close assignment form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
              </div>
              <form onSubmit={submitAssignment} className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Assignment Title
                  <input required maxLength={160} value={assignmentForm.title} onChange={(event) => setAssignmentForm((current) => ({ ...current, title: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Course
                  <select required value={assignmentForm.course} onChange={(event) => setAssignmentForm((current) => ({ ...current, course: event.target.value }))} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
                    {courses.map((course) => <option key={course} value={course}>{course}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Due date
                  <input required type="date" value={assignmentForm.dueDate} onChange={(event) => setAssignmentForm((current) => ({ ...current, dueDate: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700 sm:col-span-2">Description
                  <textarea required maxLength={4000} rows={3} value={assignmentForm.description} onChange={(event) => setAssignmentForm((current) => ({ ...current, description: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700 sm:col-span-2">Instructions <span className="font-normal text-slate-400">(optional)</span>
                  <textarea maxLength={4000} rows={3} value={assignmentForm.instructions} onChange={(event) => setAssignmentForm((current) => ({ ...current, instructions: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                </label>
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <button type="button" onClick={() => { setShowAssignmentForm(false); setEditingAssignmentId(''); }} disabled={savingAssignment} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
                  <button type="submit" disabled={savingAssignment} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                    {savingAssignment ? <LoaderCircle size={16} className="animate-spin" /> : editingAssignmentId ? <Save size={16} /> : <CheckCircle2 size={16} />}
                    {savingAssignment ? 'Saving…' : editingAssignmentId ? 'Save Changes' : 'Save Assignment'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {loading && assignments.length === 0 && <div role="status" className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500"><LoaderCircle size={18} className="mx-auto mb-2 animate-spin" />Loading your assignments…</div>}
          {!loading && assignments.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No assignments created yet.</div>}
          <div className="space-y-4">
            {assignments.map((assignment) => (
              <article key={assignment._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <header className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">{assignment.title}</h3>
                    <p className="mt-1 text-sm text-slate-500">{assignment.course} · {assignment.subject} · Due {formatDate(assignment.dueDate)}</p>
                    <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{assignment.description}</p>
                    {assignment.instructions && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-500"><strong>Instructions:</strong> {assignment.instructions}</p>}
                  </div>
                  <button type="button" onClick={() => openAssignmentForm(assignment)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">
                    <Edit3 size={15} />Edit
                  </button>
                </header>
                <div className="p-5">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-slate-800"><Users size={16} />Submissions ({assignment.submissions?.length || 0})</h4>
                  {!assignment.submissions?.length ? (
                    <p className="mt-3 text-sm text-slate-500">No submissions yet.</p>
                  ) : (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[600px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                          <tr><th className="px-4 py-2.5">Student</th><th className="px-4 py-2.5">Submitted</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5">Result</th><th className="px-4 py-2.5">File</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {assignment.submissions.map((submission) => {
                            const student = typeof submission.student === 'string' ? null : submission.student;
                            return (
                              <tr key={submission._id}>
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-slate-800">{student?.name || 'Student details unavailable'}</p>
                                  {student?.admissionNumber && <p className="mt-0.5 text-xs text-slate-500">{student.admissionNumber}</p>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDate(submission.submittedAt)}</td>
                                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${submission.status === 'graded' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{submission.status}</span></td>
                                <td className="px-4 py-3 text-slate-600">
                                  {submission.marks === null ? 'Not graded' : `${submission.marks}/100`}
                                  {submission.feedback && <p className="mt-1 max-w-xs text-xs text-slate-500">{submission.feedback}</p>}
                                </td>
                                <td className="px-4 py-3">
                                  <a href={submission.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"><FileText size={14} />Open</a>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
          {!courses.length && !loading && <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><Clock3 size={16} />No courses are currently linked to this teacher account.</p>}
        </section>
      )}

      {activeTab === 'materials' && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Course Materials</h2>
              <p className="mt-1 text-sm text-slate-500">Share URL-based resources with students in your assigned courses.</p>
            </div>
            <button type="button" onClick={() => openMaterialForm()} disabled={!courses.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
              <Plus size={17} />Add Material
            </button>
          </div>

          {materialsSuccess && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{materialsSuccess}</p>}
          {materialsError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <span>{materialsError}</span>
              <button type="button" onClick={() => void loadMaterials()} className="font-semibold underline">Retry</button>
            </div>
          )}

          {showMaterialForm && (
            <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-bold text-slate-900">{editingMaterialId ? 'Edit Course Material' : 'Add Course Material'}</h3>
                <button type="button" onClick={() => { setShowMaterialForm(false); setEditingMaterialId(''); }} disabled={savingMaterial} aria-label="Close course material form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
              </div>
              <p className="mt-1 text-xs text-slate-500">Resource uploads are not configured. Provide an HTTPS or HTTP link to the hosted material.</p>
              <form onSubmit={saveMaterial} className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Material Title
                  <input required maxLength={160} value={materialForm.title} onChange={(event) => setMaterialForm((current) => ({ ...current, title: event.target.value }))} disabled={savingMaterial} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Course
                  <select required value={materialForm.course} onChange={(event) => setMaterialForm((current) => ({ ...current, course: event.target.value }))} disabled={savingMaterial || !courses.length} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
                    {courses.map((course) => <option key={course} value={course}>{course}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Material Type
                  <select required value={materialForm.type} onChange={(event) => setMaterialForm((current) => ({ ...current, type: event.target.value as ApiCourseMaterial['type'] }))} disabled={savingMaterial} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
                    {!materialTypes.includes(materialForm.type) && <option value={materialForm.type}>{materialForm.type} (existing)</option>}
                    {materialTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Upload Date
                  <input required type="date" value={materialForm.uploadedAt} onChange={(event) => setMaterialForm((current) => ({ ...current, uploadedAt: event.target.value }))} disabled={savingMaterial} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700 sm:col-span-2">File URL or Resource URL
                  <input required type="url" maxLength={2048} value={materialForm.url} onChange={(event) => setMaterialForm((current) => ({ ...current, url: event.target.value }))} disabled={savingMaterial} placeholder="https://…" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700 sm:col-span-2">Description <span className="font-normal text-slate-400">(optional)</span>
                  <textarea maxLength={2000} rows={3} value={materialForm.description} onChange={(event) => setMaterialForm((current) => ({ ...current, description: event.target.value }))} disabled={savingMaterial} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                </label>
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <button type="button" onClick={() => { setShowMaterialForm(false); setEditingMaterialId(''); }} disabled={savingMaterial} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
                  <button type="submit" disabled={savingMaterial || !courses.length} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                    {savingMaterial ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
                    {savingMaterial ? 'Saving…' : editingMaterialId ? 'Save Changes' : 'Save Material'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {materialsLoading && materials.length === 0 && (
            <div role="status" className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500"><LoaderCircle size={18} className="mx-auto mb-2 animate-spin" />Loading your course materials…</div>
          )}
          {!materialsLoading && !materialsError && materials.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <FileText size={30} className="mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700">No course materials available</p>
              <p className="mt-1 text-sm text-slate-500">Materials for your assigned courses will appear here.</p>
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {materials.map((material) => (
              <article key={material._id} className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase text-blue-700">{material.type}</span>
                    <span className="text-xs text-slate-500">{material.course}</span>
                  </div>
                  <h3 className="mt-3 font-bold text-slate-900">{material.title}</h3>
                  {material.description && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{material.description}</p>}
                  <p className="mt-3 text-xs text-slate-400">Uploaded {formatDate(material.uploadedAt || material.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  {isHttpUrl(material.url) ? (
                    <a href={material.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100">
                      <FileText size={15} />Open Resource
                    </a>
                  ) : <span className="text-xs text-rose-600">Saved resource URL is invalid.</span>}
                  {material.canManage && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => openMaterialForm(material)} className="rounded-lg border border-slate-200 p-2 text-blue-700 hover:bg-blue-50" aria-label={`Edit ${material.title}`} title="Edit"><Edit3 size={15} /></button>
                      <button type="button" onClick={() => void deleteMaterial(material)} className="rounded-lg border border-slate-200 p-2 text-rose-700 hover:bg-rose-50" aria-label={`Delete ${material.title}`} title="Delete"><X size={15} /></button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
          {!courses.length && !loading && <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><Clock3 size={16} />No courses are currently linked to this teacher account.</p>}
        </section>
      )}
          </div>
        </main>
      </div>
    </div>
  );
}
