import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Filter,
  GraduationCap,
  KeyRound,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  Plus,
  Power,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type { ApiStudent, ApiTeacher } from '../types';
import { authFetch } from '../utils/auth';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');
const PASSWORD_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

interface ApiResponse {
  success?: boolean;
  message?: string;
  teachers?: ApiTeacher[];
  students?: ApiStudent[];
  teacher?: ApiTeacher;
}

interface TeacherForm {
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  subject: string;
  assignedCourse: string;
  joiningDate: string;
  address: string;
  status: 'active' | 'inactive';
}

interface PasswordDialog {
  name: string;
  employeeId: string;
  email: string;
  password: string;
  action: 'created' | 'reset';
}

const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
};

const createTemporaryPassword = () => {
  const randomBytes = new Uint8Array(24);
  window.crypto.getRandomValues(randomBytes);
  return Array.from(randomBytes, (byte) => PASSWORD_ALPHABET[byte & 63]).join('');
};

const formatDate = (value?: string) => {
  if (!value) return '—';
  const datePart = value.slice(0, 10);
  const date = new Date(`${datePart}T00:00:00.000Z`);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
};

const blankForm = (): TeacherForm => ({
  employeeId: '',
  name: '',
  email: '',
  phone: '',
  qualification: '',
  subject: '',
  assignedCourse: '',
  joiningDate: localDate(),
  address: '',
  status: 'active',
});

export default function TeacherManagement() {
  const [teachers, setTeachers] = useState<ApiTeacher[]>([]);
  const [courseOptions, setCourseOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingId, setWorkingId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [accountFilter, setAccountFilter] = useState('All');
  const [courseFilter, setCourseFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<TeacherForm>(blankForm);
  const [editingId, setEditingId] = useState('');
  const [viewingTeacher, setViewingTeacher] = useState<ApiTeacher | null>(null);
  const [passwordDialog, setPasswordDialog] = useState<PasswordDialog | null>(null);
  const [copyStatus, setCopyStatus] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [teacherResponse, studentResponse] = await Promise.all([
        authFetch(`${API_BASE_URL}/api/teachers`),
        authFetch(`${API_BASE_URL}/api/students`),
      ]);
      const [teacherData, studentData]: [ApiResponse, ApiResponse] = await Promise.all([
        teacherResponse.json(),
        studentResponse.json(),
      ]);

      if (!teacherResponse.ok || !teacherData.success) {
        throw new Error(teacherData.message || 'Unable to load teacher records.');
      }
      if (!studentResponse.ok || !studentData.success) {
        throw new Error(studentData.message || 'Unable to load course options.');
      }

      setTeachers(teacherData.teachers || []);
      setCourseOptions(
        [...new Set((studentData.students || [])
          .filter((student) => student.status === 'active')
          .map((student) => student.course.trim())
          .filter(Boolean))].sort()
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load teacher data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const filteredTeachers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return teachers.filter((teacher) => {
      const matchesSearch =
        !query ||
        [teacher.name, teacher.email, teacher.phone, teacher.subject, teacher.employeeId]
          .some((value) => value?.toLowerCase().includes(query));
      const matchesStatus = statusFilter === 'All' || teacher.status === statusFilter.toLowerCase();
      const matchesAccount =
        accountFilter === 'All' ||
        (accountFilter === 'Linked' ? teacher.hasTeacherAccount : !teacher.hasTeacherAccount);
      const matchesCourse =
        courseFilter === 'All' || teacher.assignedCourse === courseFilter;
      return matchesSearch && matchesStatus && matchesAccount && matchesCourse;
    });
  }, [teachers, search, statusFilter, accountFilter, courseFilter]);

  const activeCount = teachers.filter((teacher) => teacher.status === 'active').length;
  const linkedCount = teachers.filter((teacher) => teacher.hasTeacherAccount).length;
  const availableCourses = [...new Set([...courseOptions, ...teachers.map((teacher) => teacher.assignedCourse || '')])]
    .filter(Boolean)
    .sort();

  const openAddForm = () => {
    setEditingId('');
    setForm(blankForm());
    setError('');
    setSuccess('');
    setFormOpen(true);
  };

  const openEditForm = (teacher: ApiTeacher) => {
    setEditingId(teacher._id);
    setForm({
      employeeId: teacher.employeeId,
      name: teacher.name,
      email: teacher.email,
      phone: teacher.phone,
      qualification: teacher.qualification,
      subject: teacher.subject,
      assignedCourse: teacher.assignedCourse || '',
      joiningDate: teacher.joiningDate?.slice(0, 10) || localDate(),
      address: teacher.address || '',
      status: teacher.status,
    });
    setError('');
    setFormOpen(true);
    setViewingTeacher(null);
  };

  const saveTeacher = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.qualification.trim() ||
      !form.subject.trim() ||
      !form.joiningDate
    ) {
      setError('Complete all required teacher fields.');
      return;
    }

    let temporaryPassword = '';
    setSaving(true);
    try {
      if (!editingId) temporaryPassword = createTemporaryPassword();
      const payload = {
        ...form,
        employeeId: !editingId ? form.employeeId.trim() : undefined,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        qualification: form.qualification.trim(),
        subject: form.subject.trim(),
        assignedCourse: form.assignedCourse.trim(),
        address: form.address.trim(),
        ...(!editingId ? { initialPassword: temporaryPassword } : {}),
      };
      const response = await authFetch(
        editingId
          ? `${API_BASE_URL}/api/teachers/${encodeURIComponent(editingId)}`
          : `${API_BASE_URL}/api/teachers`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to save teacher details.');
      }

      setFormOpen(false);
      await fetchData();
      if (editingId) {
        setSuccess(data.message || 'Teacher details updated.');
      } else {
        setCopyStatus('');
        setPasswordDialog({
          name: data.teacher?.name || form.name.trim(),
          employeeId: data.teacher?.employeeId || '',
          email: data.teacher?.email || form.email.trim().toLowerCase(),
          password: temporaryPassword,
          action: 'created',
        });
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save teacher details.');
    } finally {
      temporaryPassword = '';
      setSaving(false);
    }
  };

  const setTeacherStatus = async (teacher: ApiTeacher) => {
    const nextStatus = teacher.status === 'active' ? 'inactive' : 'active';
    if (!window.confirm(`${nextStatus === 'inactive' ? 'Deactivate' : 'Activate'} ${teacher.name}?`)) {
      return;
    }
    setWorkingId(teacher._id);
    setError('');
    setSuccess('');
    try {
      const response = await authFetch(`${API_BASE_URL}/api/teachers/${encodeURIComponent(teacher._id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update teacher status.');
      }
      await fetchData();
      setSuccess(`Teacher ${nextStatus === 'active' ? 'activated' : 'deactivated'} successfully.`);
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : 'Unable to update teacher status.');
    } finally {
      setWorkingId('');
    }
  };

  const showPassword = (
    teacher: ApiTeacher,
    password: string,
    action: PasswordDialog['action']
  ) => {
    setCopyStatus('');
    setPasswordDialog({
      name: teacher.name,
      employeeId: teacher.employeeId,
      email: teacher.email,
      password,
      action,
    });
  };

  const createLoginForExisting = async (teacher: ApiTeacher) => {
    if (!window.confirm(`Create a teacher login for ${teacher.email}?`)) return;
    let temporaryPassword = '';
    setWorkingId(teacher._id);
    setError('');
    try {
      temporaryPassword = createTemporaryPassword();
      const response = await authFetch(
        `${API_BASE_URL}/api/teachers/${encodeURIComponent(teacher._id)}/create-account`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initialPassword: temporaryPassword }),
        }
      );
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to create teacher login.');
      }
      await fetchData();
      showPassword(teacher, temporaryPassword, 'created');
    } catch (accountError) {
      setError(accountError instanceof Error ? accountError.message : 'Unable to create teacher login.');
    } finally {
      temporaryPassword = '';
      setWorkingId('');
    }
  };

  const resetPassword = async (teacher: ApiTeacher) => {
    if (!window.confirm(`Reset the login password for ${teacher.email}?`)) return;
    let temporaryPassword = '';
    setWorkingId(teacher._id);
    setError('');
    try {
      temporaryPassword = createTemporaryPassword();
      const response = await authFetch(
        `${API_BASE_URL}/api/teachers/${encodeURIComponent(teacher._id)}/reset-password`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newPassword: temporaryPassword }),
        }
      );
      const data: ApiResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to reset teacher password.');
      }
      showPassword(teacher, temporaryPassword, 'reset');
    } catch (passwordError) {
      setError(passwordError instanceof Error ? passwordError.message : 'Unable to reset teacher password.');
    } finally {
      temporaryPassword = '';
      setWorkingId('');
    }
  };

  const copyPassword = async () => {
    if (!passwordDialog) return;
    try {
      await navigator.clipboard.writeText(passwordDialog.password);
      setCopyStatus('Password copied. Save it before closing this window.');
    } catch {
      setCopyStatus('Copy was blocked. Select the password above and copy it manually.');
    }
  };

  const closePasswordDialog = () => {
    setPasswordDialog(null);
    setCopyStatus('');
  };

  const summary = [
    { title: 'Teacher Profiles', value: teachers.length, icon: Users, tone: 'bg-blue-50 text-blue-700' },
    { title: 'Active Teachers', value: activeCount, icon: GraduationCap, tone: 'bg-emerald-50 text-emerald-700' },
    { title: 'Linked Login Accounts', value: linkedCount, icon: ShieldCheck, tone: 'bg-indigo-50 text-indigo-700' },
    { title: 'Needs Login Setup', value: teachers.length - linkedCount, icon: KeyRound, tone: 'bg-amber-50 text-amber-700' },
  ];

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 p-6 text-white shadow-lg sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-blue-100">
            <GraduationCap size={15} /> STAFF ADMINISTRATION
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Teacher Management</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100/80">
            Manage teacher profiles, course assignments, account access, and secure temporary credentials.
          </p>
        </div>
        <button type="button" onClick={openAddForm} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-950 shadow-sm transition hover:bg-blue-50">
          <Plus size={18} /> Add Teacher
        </button>
      </header>

      {success && <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}
      {error && (
        <div role="alert" className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center">
          <span>{error}</span>
          <button type="button" onClick={() => void fetchData()} className="font-semibold underline">Retry</button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map(({ title, value, icon: Icon, tone }) => (
          <article key={title} className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div>
              <p className="text-sm font-medium text-slate-500">{title}</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? '—' : value}</p>
            </div>
            <span className={`rounded-2xl p-3 ${tone}`}><Icon size={22} /></span>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="relative">
            <span className="sr-only">Search teachers</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, phone, subject..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
          </label>
          <label className="relative">
            <Filter size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-blue-400">
              <option value="All">All assigned courses</option>
              {availableCourses.map((course) => <option key={course} value={course}>{course}</option>)}
            </select>
          </label>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400">
            <option value="All">All profile statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400">
            <option value="All">All account statuses</option>
            <option value="Linked">Login linked</option>
            <option value="Unlinked">Login not set up</option>
          </select>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-bold text-slate-900">Teacher Directory</h2>
            <p className="mt-1 text-xs text-slate-500">Teacher login credentials are never included in this directory.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {loading ? 'Loading…' : `${filteredTeachers.length} shown`}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1150px] text-left">
            <thead className="bg-slate-50/80">
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3">Teacher</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Qualification / Subject</th>
                <th className="px-4 py-3">Assigned Course</th>
                <th className="px-4 py-3">Joining Date</th>
                <th className="px-4 py-3">Status / Account</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTeachers.map((teacher) => (
                <tr key={teacher._id} className="text-sm transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">{teacher.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{teacher.email}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{teacher.employeeId}</p>
                  </td>
                  <td className="px-4 py-4 text-slate-600">{teacher.phone}</td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-slate-700">{teacher.qualification}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{teacher.subject}</p>
                  </td>
                  <td className="px-4 py-4 text-slate-600">{teacher.assignedCourse || 'Not assigned'}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-slate-600">{formatDate(teacher.joiningDate)}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col items-start gap-1.5">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${teacher.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{teacher.status}</span>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${teacher.accountStatus === 'active' ? 'bg-blue-50 text-blue-700' : teacher.accountStatus === 'inactive' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
                        {teacher.accountStatus === 'active' ? 'Login active' : teacher.accountStatus === 'inactive' ? 'Login inactive' : 'No login'}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => setViewingTeacher(teacher)} title="View profile" aria-label={`View ${teacher.name} profile`} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"><Eye size={15} /></button>
                      <button type="button" onClick={() => openEditForm(teacher)} title="Edit teacher" aria-label={`Edit ${teacher.name}`} className="rounded-lg border border-slate-200 p-2 text-blue-700 hover:bg-blue-50"><Edit3 size={15} /></button>
                      <button type="button" onClick={() => void setTeacherStatus(teacher)} disabled={workingId === teacher._id} title={teacher.status === 'active' ? 'Deactivate teacher' : 'Activate teacher'} aria-label={`${teacher.status === 'active' ? 'Deactivate' : 'Activate'} ${teacher.name}`} className="rounded-lg border border-slate-200 p-2 text-amber-700 hover:bg-amber-50 disabled:opacity-50"><Power size={15} /></button>
                      {!teacher.hasTeacherAccount ? (
                        <button type="button" onClick={() => void createLoginForExisting(teacher)} disabled={workingId === teacher._id} title="Create teacher login" className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 px-2 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">
                          {workingId === teacher._id ? <LoaderCircle size={14} className="animate-spin" /> : <ShieldCheck size={14} />} Create login
                        </button>
                      ) : (
                        <button type="button" onClick={() => void resetPassword(teacher)} disabled={workingId === teacher._id} title="Reset password" aria-label={`Reset ${teacher.name} password`} className="rounded-lg border border-slate-200 p-2 text-violet-700 hover:bg-violet-50 disabled:opacity-50">
                          {workingId === teacher._id ? <LoaderCircle size={15} className="animate-spin" /> : <KeyRound size={15} />}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {loading && (
                <tr><td colSpan={7} role="status" className="px-6 py-12 text-center text-sm text-slate-500"><LoaderCircle className="mx-auto mb-2 animate-spin text-blue-700" size={22} />Loading teacher records...</td></tr>
              )}
              {!loading && filteredTeachers.length === 0 && (
                <tr><td colSpan={7} className="px-6 py-14 text-center"><Users className="mx-auto mb-2 text-slate-300" size={28} /><p className="font-semibold text-slate-600">No teachers match these filters</p><p className="mt-1 text-sm text-slate-400">Try clearing a filter or add a teacher profile.</p></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
          <section role="dialog" aria-modal="true" aria-labelledby="teacher-form-title" className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700"><GraduationCap size={14} /> TEACHER PROFILE</span>
                <h2 id="teacher-form-title" className="mt-2 text-xl font-bold text-slate-900">{editingId ? 'Edit Teacher' : 'Add Teacher'}</h2>
                {!editingId && <p className="mt-1 text-sm text-slate-500">A secure one-time password will be created after saving.</p>}
              </div>
              <button type="button" onClick={() => setFormOpen(false)} disabled={saving} aria-label="Close teacher form" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><X size={21} /></button>
            </header>
            {error && <p role="alert" className="mx-5 mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800 sm:mx-7">{error}</p>}
            <form onSubmit={saveTeacher} className="space-y-4 p-5 sm:p-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Full name
                  <input required maxLength={120} value={form.name} onChange={(event) => setForm((previous) => ({ ...previous, name: event.target.value }))} disabled={saving} autoComplete="name" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Email address
                  <input required type="email" maxLength={254} value={form.email} onChange={(event) => setForm((previous) => ({ ...previous, email: event.target.value }))} disabled={saving} autoComplete="email" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                {!editingId && (
                  <label className="space-y-1.5 text-sm font-semibold text-slate-700">Employee ID <span className="font-normal text-slate-400">(optional)</span>
                    <input maxLength={60} value={form.employeeId} onChange={(event) => setForm((previous) => ({ ...previous, employeeId: event.target.value }))} disabled={saving} placeholder="Leave blank to generate automatically" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                  </label>
                )}
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Phone number
                  <input required type="tel" maxLength={40} value={form.phone} onChange={(event) => setForm((previous) => ({ ...previous, phone: event.target.value }))} disabled={saving} autoComplete="tel" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Qualification
                  <input required maxLength={160} value={form.qualification} onChange={(event) => setForm((previous) => ({ ...previous, qualification: event.target.value }))} disabled={saving} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Subject / specialization
                  <input required maxLength={160} value={form.subject} onChange={(event) => setForm((previous) => ({ ...previous, subject: event.target.value }))} disabled={saving} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Assigned course <span className="font-normal text-slate-400">(optional)</span>
                  <select value={form.assignedCourse} onChange={(event) => setForm((previous) => ({ ...previous, assignedCourse: event.target.value }))} disabled={saving} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                    <option value="">No course assigned</option>
                    {[...new Set([...courseOptions, ...(form.assignedCourse ? [form.assignedCourse] : [])])].sort().map((course) => <option key={course} value={course}>{course}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Joining date
                  <input required type="date" value={form.joiningDate} onChange={(event) => setForm((previous) => ({ ...previous, joiningDate: event.target.value }))} disabled={saving} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-slate-700">Account status
                  <select value={form.status} onChange={(event) => setForm((previous) => ({ ...previous, status: event.target.value as TeacherForm['status'] }))} disabled={saving} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                    <option value="active">Active</option><option value="inactive">Inactive</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1.5 text-sm font-semibold text-slate-700">Address <span className="font-normal text-slate-400">(optional)</span>
                <textarea maxLength={500} rows={2} value={form.address} onChange={(event) => setForm((previous) => ({ ...previous, address: event.target.value }))} disabled={saving} className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              </label>
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setFormOpen(false)} disabled={saving} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
                  {saving ? <LoaderCircle size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
                  {saving ? 'Saving teacher…' : editingId ? 'Save changes' : 'Create teacher & login'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {viewingTeacher && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="teacher-profile-title" className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">TEACHER PROFILE</span>
                <h2 id="teacher-profile-title" className="mt-2 text-xl font-bold text-slate-900">{viewingTeacher.name}</h2>
                <p className="mt-1 text-sm text-slate-500">{viewingTeacher.employeeId}</p>
              </div>
              <button type="button" onClick={() => setViewingTeacher(null)} aria-label="Close teacher profile" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
            </div>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {[
                [<Mail size={15} />, 'Email', viewingTeacher.email],
                [<Phone size={15} />, 'Phone', viewingTeacher.phone],
                [<GraduationCap size={15} />, 'Qualification', viewingTeacher.qualification],
                [<BookOpen size={15} />, 'Subject', viewingTeacher.subject],
                [<BookOpen size={15} />, 'Assigned course', viewingTeacher.assignedCourse || 'Not assigned'],
                [<CalendarDays size={15} />, 'Joining date', formatDate(viewingTeacher.joiningDate)],
                [<MapPin size={15} />, 'Address', viewingTeacher.address || 'Not provided'],
                [<Power size={15} />, 'Profile status', viewingTeacher.status],
                [<ShieldCheck size={15} />, 'Login status', viewingTeacher.accountStatus || 'none'],
              ].map(([icon, label, value]) => (
                <div key={String(label)} className="rounded-xl bg-slate-50 p-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">{icon}{label}</dt>
                  <dd className="mt-1 font-semibold capitalize text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => openEditForm(viewingTeacher)} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"><Edit3 size={16} /> Edit profile</button>
            </div>
          </section>
        </div>
      )}

      {passwordDialog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="teacher-password-title">
          <section className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <button type="button" onClick={closePasswordDialog} aria-label="Close temporary password" className="absolute right-5 top-5 rounded-full border border-slate-100 p-2 text-slate-500 hover:bg-slate-50"><X size={18} /></button>
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800"><KeyRound size={14} /> ONE-TIME CREDENTIAL</div>
            <h2 id="teacher-password-title" className="mt-3 pr-9 text-xl font-bold text-slate-900">{passwordDialog.action === 'reset' ? 'Teacher password reset' : 'Teacher login created'}</h2>
            <dl className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Teacher</dt><dd className="mt-1 font-semibold text-slate-800">{passwordDialog.name}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Employee ID</dt><dd className="mt-1 font-semibold text-slate-800">{passwordDialog.employeeId || 'Not available'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Login email</dt><dd className="mt-1 font-semibold text-slate-800">{passwordDialog.email}</dd></div>
            </dl>
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Save this temporary password before closing. It will not be shown again.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input type="text" readOnly value={passwordDialog.password} onFocus={(event) => event.currentTarget.select()} aria-label="Temporary teacher password" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm text-slate-700" />
              <button type="button" onClick={() => void copyPassword()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-800"><Copy size={16} /> Copy</button>
            </div>
            {copyStatus && <p role="status" className="mt-3 text-sm text-slate-600">{copyStatus}</p>}
            <button type="button" onClick={closePasswordDialog} className="mt-6 w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">I saved the password, close</button>
          </section>
        </div>
      )}
    </div>
  );
}
