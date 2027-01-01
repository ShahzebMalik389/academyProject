
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { coursesData } from '../data/courses';
import type { Student, ApiStudent, ApiFee } from '../types';
import { GrMoney } from 'react-icons/gr';
import {
  Users, CreditCard, Plus, Edit3, X, Download, LayoutDashboard,
  ShieldCheck, CheckCircle, Search, Filter, CalendarDays, CalendarClock,
  KeyRound, Copy, Eye, Power, GraduationCap, FileText, RefreshCw
} from 'lucide-react';
import Attendance from './Attendance';
import Timetable from './Timetable';
import TeacherManagement from './TeacherManagement';
import { authFetch } from '../utils/auth';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');
const TEMP_PASSWORD_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

const getFeeStudentId = (fee: ApiFee) =>
  typeof fee.student === 'string' ? fee.student : fee.student?._id || '';

const formatFeeAmount = (amount: number) =>
  Number.isFinite(Number(amount))
    ? Number(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })
    : '—';

const formatFeeDate = (value?: string) => {
  if (!value) return 'Not set';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not set' : date.toLocaleDateString();
};

const createTemporaryPassword = () => {
  const randomBytes = new Uint8Array(24);
  window.crypto.getRandomValues(randomBytes);
  return Array.from(randomBytes, (byte) => TEMP_PASSWORD_ALPHABET[byte & 63]).join('');
};

interface DashboardProps {
  role?: 'admin' | 'teacher';
  onLogout?: () => void;
}

interface FeeSearchStudent {
  _id: string;
  name: string;
  admissionNumber: string;
  email?: string;
  course: string;
}

interface AdmissionApplication {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  courseType: string;
  course: string;
  city: string;
  gender: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  enrolledAt?: string;
  credentialEmailStatus?: 'not_sent' | 'pending' | 'sent' | 'failed';
  credentialEmailSentAt?: string;
  student?: string | {
    _id: string;
    name: string;
    admissionNumber: string;
  };
}

interface AdmissionEnrollmentResult {
  admissionId: string;
  name: string;
  email: string;
  admissionNumber: string;
  emailSent: boolean;
}

export default function Dashboard({ role = 'admin', onLogout }: DashboardProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [apiStudents, setApiStudents] = useState<ApiStudent[]>([]);
  const [fees, setFees] = useState<ApiFee[]>([]);
  const [activeSection, setActiveSection] = useState<'dashboard' | 'students' | 'teachers' | 'fees' | 'admissions' | 'attendance' | 'timetable'>(
    role === 'teacher' ? 'attendance' : 'dashboard'
  );

  const [search, setSearch] = useState('');
  const [filterCourse, setFilterCourse] = useState('All');
  const [filterStudentStatus, setFilterStudentStatus] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingMongoId, setEditingMongoId] = useState('');

  const [studentIdInput, setStudentIdInput] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [courseId, setCourseId] = useState(coursesData[0].id);
  const [enrollmentDate, setEnrollmentDate] = useState(new Date().toISOString().split('T')[0]);
  const [studentStatusInput, setStudentStatusInput] = useState<ApiStudent['status']>('active');
  const [viewingStudent, setViewingStudent] = useState<ApiStudent | null>(null);

  const [loading, setLoading] = useState(false);
  const [feesLoading, setFeesLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingFee, setSavingFee] = useState(false);
  const [creatingAccountId, setCreatingAccountId] = useState('');
  const [feeError, setFeeError] = useState('');
  const [feeSuccess, setFeeSuccess] = useState('');
  const [showFeeForm, setShowFeeForm] = useState(false);
  const [feeStudentIdInput, setFeeStudentIdInput] = useState('');
  const [feeTotalInput, setFeeTotalInput] = useState('');
  const [feePaidInput, setFeePaidInput] = useState('0');
  const [feeDueDateInput, setFeeDueDateInput] = useState('');
  const [feeRemarksInput, setFeeRemarksInput] = useState('');
  const [editingFeeId, setEditingFeeId] = useState('');
  const [feeSearchQuery, setFeeSearchQuery] = useState('');
  const [feeSearchResults, setFeeSearchResults] = useState<FeeSearchStudent[]>([]);
  const [feeSearchLoading, setFeeSearchLoading] = useState(false);
  const [feeSearchError, setFeeSearchError] = useState('');
  const [selectedFeeStudentId, setSelectedFeeStudentId] = useState('');
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [admissionsLoading, setAdmissionsLoading] = useState(false);
  const [admissionsError, setAdmissionsError] = useState('');
  const [admissionsNotice, setAdmissionsNotice] = useState('');
  const [admissionSearch, setAdmissionSearch] = useState('');
  const [admissionStatusFilter, setAdmissionStatusFilter] = useState<'all' | AdmissionApplication['status']>('all');
  const [selectedAdmissionId, setSelectedAdmissionId] = useState('');
  const [approvalAdmissionId, setApprovalAdmissionId] = useState('');
  const [admissionGuardianName, setAdmissionGuardianName] = useState('');
  const [admissionGuardianPhone, setAdmissionGuardianPhone] = useState('');
  const [admissionActionLoadingId, setAdmissionActionLoadingId] = useState('');
  const [admissionEnrollmentResult, setAdmissionEnrollmentResult] = useState<AdmissionEnrollmentResult | null>(null);
  const [temporaryPasswordModal, setTemporaryPasswordModal] = useState<{
    email: string;
    password: string;
    action: 'created' | 'reset';
  } | null>(null);
  const [passwordCopyStatus, setPasswordCopyStatus] = useState('');
  const [studentNotice, setStudentNotice] = useState('');
  const [error, setError] = useState('');

  const fetchStudents = async (): Promise<ApiStudent[] | null> => {
    try {
      setLoading(true);
      setError('');

      const response = await authFetch(`${API_BASE_URL}/api/students`);

      const data = await response.json();
      if (!response.ok || !data.success || !Array.isArray(data.students)) {
        throw new Error(data.message || 'Unable to load students.');
      }

      const backendStudents: ApiStudent[] = data.students;
      setApiStudents(backendStudents);

      const mappedStudents: Student[] = backendStudents.map((student) => {
        const course = coursesData.find(item => item.name === student.course);

        return {
          id: student._id,
          studentId: student.admissionNumber,
          fullName: student.name,
          email: student.email || '',
          phone: student.phone,
          courseId: course?.id || '',
          courseName: student.course,
          category: course?.category || 'English',
          enrollmentDate: student.admissionDate?.split('T')[0] || '',
          paymentStatus: 'Pending',
          amountPaid: 0,
          totalFee: course?.fee || 0,
          remarks: '',
        };
      });

      setStudents(mappedStudents);
      return backendStudents;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const fetchFees = async () => {
    try {
      setFeesLoading(true);
      const response = await authFetch(`${API_BASE_URL}/api/fees`);

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load fees.');
      }

      setFees(data.fees || []);
      setFeeError('');
    } catch (err) {
      setFeeError(err instanceof Error ? err.message : 'Unable to load fee records.');
    } finally {
      setFeesLoading(false);
    }
  };

  const fetchAdmissions = async () => {
    try {
      setAdmissionsLoading(true);
      setAdmissionsError('');
      const response = await authFetch(`${API_BASE_URL}/api/admissions`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load admission applications.');
      }
      setAdmissions(data.admissions || []);
    } catch (admissionsFetchError) {
      setAdmissionsError(
        admissionsFetchError instanceof Error
          ? admissionsFetchError.message
          : 'Unable to load admission applications.'
      );
    } finally {
      setAdmissionsLoading(false);
    }
  };

  useEffect(() => {
    if (role === 'admin') {
      fetchFees();
    } else {
      setActiveSection('attendance');
    }
  }, [role]);

  useEffect(() => {
    if (role === 'admin' && (activeSection === 'students' || activeSection === 'dashboard')) {
      void fetchStudents();
    }
  }, [activeSection, role]);

  useEffect(() => {
    if (role === 'admin' && activeSection === 'dashboard') {
      void fetchAdmissions();
    }
  }, [activeSection, role]);

  useEffect(() => {
    if (role === 'admin' && activeSection === 'admissions') {
      void fetchAdmissions();
    }
  }, [activeSection, role]);

  useEffect(() => {
    let active = true;
    const query = feeSearchQuery.trim();
    if (role !== 'admin' || activeSection !== 'fees' || !query) {
      setFeeSearchResults([]);
      setFeeSearchError('');
      setFeeSearchLoading(false);
      return () => {
        active = false;
      };
    }

    setFeeSearchLoading(true);
    setFeeSearchError('');
    const timer = window.setTimeout(async () => {
      try {
        const response = await authFetch(
          `${API_BASE_URL}/api/fees/students/search?q=${encodeURIComponent(query)}`
        );
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Unable to search students.');
        }
        if (active) {
          const uniqueResults = new Map<string, FeeSearchStudent>();
          for (const student of (data.students || []) as FeeSearchStudent[]) {
            if (student?._id) uniqueResults.set(student._id, student);
          }
          setFeeSearchResults([...uniqueResults.values()]);
        }
      } catch (searchError) {
        if (active) {
          setFeeSearchError(
            searchError instanceof Error ? searchError.message : 'Unable to search students.'
          );
        }
      } finally {
        if (active) setFeeSearchLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeSection, feeSearchQuery, role]);

  const totalStudents = students.length;
  const totalReceived = fees.reduce((sum, fee) => sum + Number(fee.paidAmount || 0), 0);
  const pendingRevenue = fees.reduce((sum, fee) => sum + Number(fee.remainingAmount || 0), 0);
  const studentsWithFeeRecords = new Set(fees.map(getFeeStudentId));
  const studentsWithoutFeeRecords = apiStudents.filter(
    (student) => !studentsWithFeeRecords.has(student._id)
  );
  const editingFee = fees.find((fee) => fee._id === editingFeeId);
  const editingFeeStudentId = editingFee ? getFeeStudentId(editingFee) : '';
  const selectedFeeStudent = feeSearchResults.find(
    (student) => student._id === selectedFeeStudentId
  );
  const selectedStudentFee = selectedFeeStudentId
    ? fees.find((fee) => getFeeStudentId(fee) === selectedFeeStudentId)
    : undefined;
  const selectedPaymentHistory = [...(selectedStudentFee?.payments || [])].sort(
    (left, right) =>
      (Date.parse(right.paymentDate) || 0) - (Date.parse(left.paymentDate) || 0)
  );
  const selectedAdmission = admissions.find((admission) => admission._id === selectedAdmissionId);
  const approvalAdmission = admissions.find((admission) => admission._id === approvalAdmissionId);
  const filteredAdmissions = admissions.filter((admission) => {
    const query = admissionSearch.trim().toLowerCase();
    const fullName = `${admission.firstName} ${admission.lastName}`.toLowerCase();
    const matchesSearch =
      !query ||
      fullName.includes(query) ||
      admission.email.toLowerCase().includes(query) ||
      admission.phone.toLowerCase().includes(query);
    return matchesSearch &&
      (admissionStatusFilter === 'all' || admission.status === admissionStatusFilter);
  });
  const feeFormStudents = apiStudents.filter(
    (student) =>
      student._id === editingFeeStudentId || !studentsWithFeeRecords.has(student._id)
  );
  const editingFeeHasPaymentHistory = Boolean(
    editingFee &&
      ((editingFee.payments?.length || 0) > 0 ||
        editingFee.installments?.some((installment) => installment.status === 'paid'))
  );
  const feeStudentChangeLocked = Boolean(
    editingFee && (editingFeeHasPaymentHistory || Number(editingFee.paidAmount) > 0)
  );
  const apiStudentById = new Map(apiStudents.map((student) => [student._id, student]));
  const apiCourses = [...new Set(apiStudents.map((student) => student.course).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
  const feeDraftTotalValue = Number(feeTotalInput || 0);
  const feeDraftPaidValue = Number(feePaidInput || 0);
  const feeDraftTotalCents = Number.isFinite(feeDraftTotalValue)
    ? Math.round(feeDraftTotalValue * 100)
    : 0;
  const feeDraftPaidCents = Number.isFinite(feeDraftPaidValue)
    ? Math.round(feeDraftPaidValue * 100)
    : 0;
  const feeDraftRemainingCents = feeDraftTotalCents - feeDraftPaidCents;
  const feeDraftStatus =
    !Number.isFinite(feeDraftTotalValue) ||
    !Number.isFinite(feeDraftPaidValue) ||
    feeDraftTotalCents <= 0 ||
    feeDraftPaidCents < 0 ||
    feeDraftPaidCents > feeDraftTotalCents
      ? 'Check amounts'
      : feeDraftPaidCents === feeDraftTotalCents
      ? 'Paid'
      : feeDraftPaidCents > 0
      ? 'Partial'
      : 'Pending';

  const filteredStudents = students.filter((student) => {
    const query = search.toLowerCase();
    const apiStudent = apiStudentById.get(student.id);

    const matchesSearch =
      student.fullName.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query) ||
      student.phone.toLowerCase().includes(query) ||
      student.studentId.toLowerCase().includes(query) ||
      (apiStudent?.guardianName || '').toLowerCase().includes(query) ||
      (apiStudent?.guardianPhone || '').toLowerCase().includes(query);

    const matchesCourse = filterCourse === 'All' || student.courseName === filterCourse;
    const matchesStatus =
      filterStudentStatus === 'All' || apiStudent?.status === filterStudentStatus;
    return matchesSearch && matchesCourse && matchesStatus;
  });

  const openFeeForm = () => {
    setEditingFeeId('');
    setFeeStudentIdInput(studentsWithoutFeeRecords[0]?._id || '');
    setFeeTotalInput('');
    setFeePaidInput('0');
    setFeeDueDateInput('');
    setFeeRemarksInput('');
    setFeeError('');
    setFeeSuccess('');
    setShowFeeForm(true);
  };

  const openFeeEditForm = (fee: ApiFee) => {
    setEditingFeeId(fee._id);
    setFeeStudentIdInput(getFeeStudentId(fee));
    setFeeTotalInput(String(fee.totalFee));
    setFeePaidInput(String(fee.paidAmount));
    setFeeDueDateInput(fee.dueDate ? fee.dueDate.slice(0, 10) : '');
    setFeeRemarksInput(fee.remarks || '');
    setFeeError('');
    setFeeSuccess('');
    setShowFeeForm(true);
  };

  const handleAssignFee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeeError('');
    setFeeSuccess('');

    const totalFee = Number(feeTotalInput);
    const paidAmount = Number(feePaidInput);
    const totalFeeCents = Math.round(totalFee * 100);
    const paidAmountCents = Math.round(paidAmount * 100);
    const hasCentPrecision = (amount: number) =>
      Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001;

    const selectableStudents = editingFeeId ? feeFormStudents : studentsWithoutFeeRecords;
    const isCurrentEditingStudent =
      Boolean(editingFeeId) && feeStudentIdInput === editingFeeStudentId;
    if (
      !isCurrentEditingStudent &&
      !selectableStudents.some((student) => student._id === feeStudentIdInput)
    ) {
      setFeeError('Choose a valid student who does not already have another fee record.');
      return;
    }
    if (!Number.isFinite(totalFee) || totalFeeCents <= 0) {
      setFeeError('Enter a total fee greater than zero.');
      return;
    }
    if (
      !feePaidInput.trim() ||
      !Number.isFinite(paidAmount) ||
      paidAmountCents < 0 ||
      paidAmountCents > totalFeeCents
    ) {
      setFeeError('Paid amount must be between zero and the total fee.');
      return;
    }
    if (!hasCentPrecision(totalFee) || !hasCentPrecision(paidAmount)) {
      setFeeError('Fee amounts can have no more than two decimal places.');
      return;
    }
    if (!feeDueDateInput || Number.isNaN(Date.parse(`${feeDueDateInput}T00:00:00`))) {
      setFeeError('Choose a valid fee due date.');
      return;
    }
    try {
      setSavingFee(true);
      const isEditing = Boolean(editingFeeId);
      const response = await authFetch(
        `${API_BASE_URL}/api/fees${isEditing ? `/${encodeURIComponent(editingFeeId)}` : ''}`,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            student: feeStudentIdInput,
            totalFee,
            paidAmount,
            dueDate: feeDueDateInput,
            remarks: feeRemarksInput.trim(),
          }),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to assign this fee.');
      }

      setShowFeeForm(false);
      setEditingFeeId('');
      await fetchFees();
      setFeeSuccess(data.message || (isEditing ? 'Fee record updated successfully.' : 'Fee assigned successfully.'));
    } catch (err) {
      setFeeError(err instanceof Error ? err.message : 'Unable to assign this fee.');
    } finally {
      setSavingFee(false);
    }
  };

  const startAdmissionApproval = (admission: AdmissionApplication) => {
    setAdmissionGuardianName('');
    setAdmissionGuardianPhone('');
    setAdmissionsError('');
    setApprovalAdmissionId(admission._id);
    setSelectedAdmissionId('');
  };

  const approveAdmission = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!approvalAdmissionId || !admissionGuardianName.trim() || !admissionGuardianPhone.trim()) {
      setAdmissionsError('Enter the guardian name and phone number to enroll this applicant.');
      return;
    }

    try {
      setAdmissionActionLoadingId(approvalAdmissionId);
      setAdmissionsError('');
      setAdmissionsNotice('');
      const response = await authFetch(
        `${API_BASE_URL}/api/admissions/${encodeURIComponent(approvalAdmissionId)}/approve`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            guardianName: admissionGuardianName.trim(),
            guardianPhone: admissionGuardianPhone.trim(),
          }),
        }
      );
      const data = await response.json();
      if (
        !response.ok ||
        !data.success ||
        !data.student ||
        typeof data.emailSent !== 'boolean'
      ) {
        throw new Error(data.message || 'Unable to approve and enroll this application.');
      }

      const enrollmentResult: AdmissionEnrollmentResult = {
        admissionId: approvalAdmissionId,
        name: data.student.name,
        email: data.student.email,
        admissionNumber: data.student.admissionNumber,
        emailSent: data.emailSent,
      };
      setApprovalAdmissionId('');
      setAdmissionsNotice(data.message || 'Application approved and student enrolled.');
      const [, refreshedStudents] = await Promise.all([
        fetchAdmissions(),
        fetchStudents(),
        fetchFees(),
      ]);
      if (!refreshedStudents?.some((student) => student._id === data.student._id)) {
        setAdmissionsError(
          'Enrollment succeeded, but the Students list did not confirm the new record. Open Students and refresh to retry.'
        );
      }
      setAdmissionEnrollmentResult(enrollmentResult);
    } catch (approvalError) {
      setAdmissionsError(
        approvalError instanceof Error
          ? approvalError.message
          : 'Unable to approve and enroll this application.'
      );
    } finally {
      setAdmissionActionLoadingId('');
    }
  };

  const updateAdmissionStatus = async (
    admission: AdmissionApplication,
    status: 'pending' | 'rejected'
  ) => {
    if (admission.student) {
      setAdmissionsError('An enrolled application cannot be moved to another status.');
      return;
    }
    if (
      status === 'rejected' &&
      !window.confirm(`Reject the application from ${admission.firstName} ${admission.lastName}?`)
    ) {
      return;
    }

    try {
      setAdmissionActionLoadingId(admission._id);
      setAdmissionsError('');
      setAdmissionsNotice('');
      const response = await authFetch(
        `${API_BASE_URL}/api/admissions/${encodeURIComponent(admission._id)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update admission status.');
      }
      setAdmissionsNotice(data.message || 'Admission status updated.');
      await fetchAdmissions();
    } catch (statusError) {
      setAdmissionsError(
        statusError instanceof Error ? statusError.message : 'Unable to update admission status.'
      );
    } finally {
      setAdmissionActionLoadingId('');
    }
  };

  const resendAdmissionCredentials = async (admission: AdmissionApplication) => {
    if (!admission.student) return;
    try {
      setAdmissionActionLoadingId(admission._id);
      setAdmissionsError('');
      setAdmissionsNotice('');
      const response = await authFetch(
        `${API_BASE_URL}/api/admissions/${encodeURIComponent(admission._id)}/resend-credentials`,
        { method: 'POST' }
      );
      const data = await response.json();
      if (!response.ok || !data.success || typeof data.emailSent !== 'boolean') {
        throw new Error(data.message || 'Unable to resend the credentials email.');
      }

      setAdmissionsNotice(data.message || 'Credentials email retry completed.');
      setAdmissionEnrollmentResult((current) =>
        current?.admissionId === admission._id
          ? { ...current, emailSent: data.emailSent }
          : current
      );
      await fetchAdmissions();
    } catch (resendError) {
      setAdmissionsError(
        resendError instanceof Error
          ? resendError.message
          : 'Unable to resend the credentials email.'
      );
    } finally {
      setAdmissionActionLoadingId('');
    }
  };

  const resetForm = () => {
    setStudentIdInput(`MELCA-${Date.now().toString().slice(-6)}`);
    setFullName('');
    setEmail('');
    setPhone('');
    setGuardianName('');
    setGuardianPhone('');
    setCourseId(coursesData[0].id);
    setEnrollmentDate(new Date().toISOString().split('T')[0]);
    setStudentStatusInput('active');
    setError('');
  };

  const triggerAdd = () => {
    setIsEditing(false);
    setEditingMongoId('');
    setStudentNotice('');
    resetForm();
    setShowModal(true);
  };

  const triggerEdit = (student: Student) => {
    const originalStudent = apiStudents.find(item => item._id === student.id);

    setIsEditing(true);
    setEditingMongoId(student.id);
    setStudentNotice('');
    setStudentIdInput(student.studentId);
    setFullName(student.fullName);
    setEmail(student.email);
    setPhone(student.phone);
    const catalogCourse = coursesData.find((course) => course.name === originalStudent?.course);
    setCourseId(catalogCourse?.id || (originalStudent?.course ? `custom:${originalStudent.course}` : coursesData[0].id));
    setEnrollmentDate(student.enrollmentDate);
    setGuardianName(originalStudent?.guardianName || '');
    setGuardianPhone(originalStudent?.guardianPhone || '');
    setStudentStatusInput(originalStudent?.status || 'active');
    setError('');
    setShowModal(true);
  };

  const handleSaveStudent = async (e: FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || !email.trim() || !phone.trim() || !guardianName.trim() || !guardianPhone.trim()) {
      setError('Please complete all required student and guardian fields.');
      return;
    }

    const selectedCourse = coursesData.find(course => course.id === courseId);
    const existingCourse = apiStudentById.get(editingMongoId)?.course;
    const selectedCourseName =
      selectedCourse?.name ||
      (courseId.startsWith('custom:') ? courseId.slice('custom:'.length) : existingCourse || '');
    if (!selectedCourseName || !enrollmentDate) {
      setError('Choose a course and admission date.');
      return;
    }
    let temporaryPassword = '';

    try {
      setSaving(true);
      setError('');
      setStudentNotice('');
      if (!isEditing) temporaryPassword = createTemporaryPassword();

      const payload = {
        admissionNumber: studentIdInput,
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        guardianName: guardianName.trim(),
        guardianPhone: guardianPhone.trim(),
        course: selectedCourseName,
        admissionDate: enrollmentDate,
        status: studentStatusInput,
        ...(!isEditing ? { initialPassword: temporaryPassword } : {}),
      };

      const url = isEditing
        ? `${API_BASE_URL}/api/students/${editingMongoId}`
        : `${API_BASE_URL}/api/students`;

      const response = await authFetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to save student.');

      setShowModal(false);
      await Promise.all([fetchStudents(), fetchFees()]);
      if (isEditing) {
        setStudentNotice(data.message || 'Student details updated successfully.');
      } else {
        setPasswordCopyStatus('');
        setTemporaryPasswordModal({
          email: email.trim(),
          password: temporaryPassword,
          action: 'created',
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save student.');
    } finally {
      temporaryPassword = '';
      setSaving(false);
    }
  };

  const createStudentAccount = async (student: Student) => {
    if (!student.email) {
      setError('Add a valid email to this student record before creating a login.');
      return;
    }
    if (!window.confirm(`Create a student login for ${student.email}?`)) return;

    let temporaryPassword = '';
    try {
      temporaryPassword = createTemporaryPassword();
      setCreatingAccountId(student.id);
      const response = await authFetch(`${API_BASE_URL}/api/auth/register-student`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: student.id,
          initialPassword: temporaryPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to create student login.');

      await fetchStudents();
      setPasswordCopyStatus('');
      setTemporaryPasswordModal({
        email: student.email,
        password: temporaryPassword,
        action: 'created',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create student login.');
    } finally {
      temporaryPassword = '';
      setCreatingAccountId('');
    }
  };

  const resetStudentPassword = async (student: Student) => {
    if (!window.confirm(`Reset the login password for ${student.email}?`)) return;

    let temporaryPassword = '';
    try {
      temporaryPassword = createTemporaryPassword();
      setCreatingAccountId(student.id);
      const response = await authFetch(`${API_BASE_URL}/api/auth/reset-student-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: student.id,
          newPassword: temporaryPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to reset student password.');

      setPasswordCopyStatus('');
      setTemporaryPasswordModal({
        email: student.email,
        password: temporaryPassword,
        action: 'reset',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset student password.');
    } finally {
      temporaryPassword = '';
      setCreatingAccountId('');
    }
  };

  const copyTemporaryPassword = async () => {
    if (!temporaryPasswordModal) return;

    try {
      await navigator.clipboard.writeText(temporaryPasswordModal.password);
      setPasswordCopyStatus('Password copied. Save it before closing this window.');
    } catch {
      setPasswordCopyStatus('Copy was blocked. Select the password above and copy it manually.');
    }
  };

  const closeTemporaryPasswordModal = () => {
    setTemporaryPasswordModal(null);
    setPasswordCopyStatus('');
  };

  const updateStudentStatus = async (student: Student) => {
    const apiStudent = apiStudentById.get(student.id);
    if (!apiStudent) {
      setError('Student details are unavailable. Refresh and retry.');
      return;
    }
    const nextStatus = apiStudent.status === 'active' ? 'inactive' : 'active';
    if (!window.confirm(`${nextStatus === 'inactive' ? 'Deactivate' : 'Activate'} ${student.fullName}?`)) {
      return;
    }
    try {
      setCreatingAccountId(student.id);
      setError('');
      setStudentNotice('');
      const response = await authFetch(`${API_BASE_URL}/api/students/${encodeURIComponent(student.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update student status.');
      }

      await Promise.all([fetchStudents(), fetchFees()]);
      setStudentNotice(`Student ${nextStatus === 'active' ? 'activated' : 'deactivated'} successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update student status.');
    } finally {
      setCreatingAccountId('');
    }
  };

  const exportCSV = () => {
    const header = [
      'Student ID', 'Full Name', 'Email', 'Phone',
      'Guardian Name', 'Guardian Phone', 'Course', 'Enrollment Date',
    ];

    const rows = students.map((student) => {
      const originalStudent = apiStudents.find(item => item._id === student.id);

      return [
        student.studentId,
        student.fullName,
        student.email,
        student.phone,
        originalStudent?.guardianName || '',
        originalStudent?.guardianPhone || '',
        student.courseName,
        student.enrollmentDate,
      ];
    });

    const csvContent = [header, ...rows]
      .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `melca_students_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="fixed inset-0 z-40 flex h-screen w-screen overflow-hidden bg-slate-100">
      <div className="flex h-full min-h-0 w-full gap-0 overflow-hidden">
        {/* Main dashboard navigation */}
        <aside className="h-full w-56 shrink-0 overflow-y-auto bg-[#102544] p-4 text-white shadow-xl lg:w-64">
          <div className="mb-6 border-b border-white/10 px-2 pb-5">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-lg font-black">M</div>
              <div><p className="text-lg font-extrabold tracking-wide">MELCA</p><p className="text-xs text-blue-200">Academy Management</p></div>
            </div>
          </div>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200">Main menu</p>
          <nav className="grid grid-cols-1 gap-2">
            {role === 'admin' && ([
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'students', label: 'Students', icon: Users },
              { id: 'teachers', label: 'Teachers', icon: GraduationCap },
              { id: 'admissions', label: 'Admissions', icon: FileText },
              { id: 'fees', label: 'Fee Management', icon: CreditCard },
              { id: 'attendance', label: 'Attendance', icon: CalendarDays },
              { id: 'timetable', label: 'Timetable', icon: CalendarClock },
            ] as const).map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.id} type="button" onClick={() => setActiveSection(item.id)}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${activeSection === item.id ? 'bg-white text-[#102544] shadow' : 'text-blue-100 hover:bg-white/10 hover:text-white'}`}>
                  <Icon size={18} /><span>{item.label}</span>
                </button>
              );
            })}
            {role === 'teacher' && (
              <>
                <button type="button" onClick={() => setActiveSection('attendance')} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${activeSection === 'attendance' ? 'bg-white text-[#102544]' : 'text-blue-100 hover:bg-white/10'}`}><CalendarDays size={18}/>Attendance</button>
                <button type="button" onClick={() => setActiveSection('timetable')} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${activeSection === 'timetable' ? 'bg-white text-[#102544]' : 'text-blue-100 hover:bg-white/10'}`}><CalendarClock size={18}/>Timetable</button>
              </>
            )}
          </nav>
          <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-xs font-semibold text-blue-100">MELCA Academy</p>
            <p className="mt-1 text-[11px] leading-relaxed text-blue-200/70">Manage academic activities from one place.</p>
          </div>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="mt-4 flex w-full items-center gap-3 rounded-xl border border-red-300/20 bg-red-500/10 px-3 py-3 text-left text-sm font-semibold text-red-100 transition hover:bg-red-500/20"
            >
              <Power size={18} />
              Logout
            </button>
          )}
        </aside>

        <main className="h-full min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8">
          {role === 'admin' && activeSection === 'dashboard' && (
            <section className="space-y-6">
              <div className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-7">
                <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Overview</p><h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">Academy Dashboard</h1><p className="mt-2 text-sm text-slate-500">Welcome back. Here is your academy at a glance.</p></div>
                <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setActiveSection('students')} className="rounded-xl bg-[#164e91] px-4 py-3 text-sm font-semibold text-white hover:bg-[#103d73]"><Users className="mr-2 inline" size={16}/>View Students</button><button type="button" onClick={() => setActiveSection('admissions')} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Plus className="mr-2 inline" size={16}/>Admissions</button></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Total Students', value: loading ? '...' : totalStudents.toLocaleString(), detail: 'Registered students', icon: Users, tone: 'bg-blue-50 text-blue-700' },
                  { label: 'Total Fee Received', value: feesLoading ? '...' : formatFeeAmount(totalReceived), detail: 'Recorded payments', icon: CreditCard, tone: 'bg-emerald-50 text-emerald-700' },
                  { label: 'Outstanding Fees', value: feesLoading ? '...' : formatFeeAmount(pendingRevenue), detail: 'Remaining balance', icon: CalendarClock, tone: 'bg-amber-50 text-amber-700' },
                  { label: 'Pending Admissions', value: admissionsLoading ? '...' : admissions.filter((item) => item.status === 'pending').length.toLocaleString(), detail: 'Awaiting review', icon: FileText, tone: 'bg-violet-50 text-violet-700' },
                ].map((stat) => { const Icon = stat.icon; return <div key={stat.label} className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-500">{stat.label}</p><span className={`grid h-10 w-10 place-items-center rounded-xl ${stat.tone}`}><Icon size={19}/></span></div><p className="mt-4 break-words text-2xl font-extrabold text-slate-900">{stat.value}</p><p className="mt-1 text-xs text-slate-400">{stat.detail}</p></div>; })}
              </div>
              <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
               <div className="hidden rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm md:block sm:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">Quick access</h2><p className="mt-1 text-sm text-slate-500">Open a section to manage academy records.</p></div><LayoutDashboard className="text-slate-300" size={22}/></div><div className="grid gap-3 sm:grid-cols-2">
                  {[{ label: 'Manage Students', desc: 'Profiles, records and accounts', id: 'students', icon: Users },{ label: 'Manage Teachers', desc: 'Teacher information and records', id: 'teachers', icon: GraduationCap },{ label: 'Manage Admissions', desc: 'Review and enroll applicants', id: 'admissions', icon: FileText },{ label: 'Manage Fees', desc: 'Fee assignments and payments', id: 'fees', icon: CreditCard },{ label: 'Attendance', desc: 'Daily attendance records', id: 'attendance', icon: CalendarDays },{ label: 'Timetable', desc: 'Class schedules and timing', id: 'timetable', icon: CalendarClock }].map((item) => { const Icon = item.icon; return <button key={item.id} type="button" onClick={() => setActiveSection(item.id as typeof activeSection)} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/50"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon size={19}/></span><span className="min-w-0"><span className="block text-sm font-bold text-slate-800">{item.label}</span><span className="mt-1 block text-xs text-slate-500">{item.desc}</span></span></button>; })}
                </div></div>
                <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6"><h2 className="text-lg font-bold text-slate-900">Admission overview</h2><p className="mt-1 text-sm text-slate-500">Latest application status</p>{admissionsLoading ? <p className="py-8 text-sm text-slate-500">Loading admissions...</p> : admissionsError ? <p className="py-8 text-sm text-rose-600">{admissionsError}</p> : admissions.length === 0 ? <p className="py-8 text-sm text-slate-500">No admission applications found.</p> : <div className="mt-4 space-y-3">{admissions.slice(0, 5).map((admission) => <div key={admission._id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{admission.firstName} {admission.lastName}</p><p className="truncate text-xs text-slate-500">{admission.course || admission.courseType}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${admission.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : admission.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{admission.status}</span></div>)}<button type="button" onClick={() => setActiveSection('admissions')} className="mt-2 text-sm font-bold text-blue-700 hover:text-blue-900">View all admissions →</button></div>}</div>
              </div>
            </section>
          )}

      {/* Attendance */}
      {activeSection === 'attendance' && <Attendance />}

      {role === 'admin' && activeSection === 'teachers' && <TeacherManagement />}

      {/* Timetable */}
      {activeSection === 'timetable' && <Timetable />}

      {/* Fees Management */}
      {role === 'admin' && activeSection === 'fees' && (
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">Fees Management</h1>
              <p className="text-slate-500">Assign student fees and review existing fee records and payment history.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openFeeForm}
                disabled={studentsWithoutFeeRecords.length === 0 || loading || feesLoading || Boolean(feeError)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" /> Assign Fee
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <label htmlFor="fee-student-search" className="block text-sm font-bold text-slate-700">
              Find a student’s fee details
            </label>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="fee-student-search"
                type="search"
                autoComplete="off"
                value={feeSearchQuery}
                onChange={(event) => {
                  setFeeSearchQuery(event.target.value);
                  setSelectedFeeStudentId('');
                  setFeeSearchResults([]);
                  setFeeSearchError('');
                }}
                maxLength={120}
                placeholder="Search by full name, admission number, or email"
                aria-describedby="fee-student-search-help"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <p id="fee-student-search-help" className="text-xs text-slate-500">
              Search is case-insensitive. Results are limited to matching student details.
            </p>
            {feeSearchLoading && (
              <p role="status" className="text-sm text-slate-500">Searching students…</p>
            )}
            {feeSearchError && (
              <p role="alert" className="text-sm text-rose-700">{feeSearchError}</p>
            )}
            {!feeSearchLoading &&
              !feeSearchError &&
              feeSearchQuery.trim() &&
              !selectedFeeStudentId &&
              feeSearchResults.length === 0 && (
                <p className="text-sm text-slate-500">No students found for “{feeSearchQuery.trim()}”.</p>
              )}
            {!selectedFeeStudentId && feeSearchResults.length > 0 && (
              <ul role="listbox" aria-label="Matching students" className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                {feeSearchResults.map((student) => (
                  <li key={student._id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => setSelectedFeeStudentId(student._id)}
                      className="w-full px-4 py-3 text-left hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
                    >
                      <span className="block text-sm font-semibold text-slate-800">{student.name}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {student.admissionNumber} · {student.email || 'Email not provided'} · {student.course}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {selectedFeeStudent && (
            <section aria-label="Selected student fee details" className="space-y-5 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm md:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Student Payment Details</h2>
                  <p className="mt-1 text-sm font-semibold text-slate-700">{selectedFeeStudent.name}</p>
                  <p className="text-xs text-slate-500">
                    {selectedFeeStudent.admissionNumber} · {selectedFeeStudent.course}
                    {selectedFeeStudent.email ? ` · ${selectedFeeStudent.email}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFeeStudentId('')}
                  className="self-start rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Clear selection
                </button>
              </div>

              {feesLoading ? (
                <p role="status" className="text-sm text-slate-500">Loading fee information…</p>
              ) : feeError ? (
                <p role="alert" className="text-sm text-rose-700">Fee information could not be loaded. Retry the fee list request above.</p>
              ) : selectedStudentFee ? (
                <>
                  <dl className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div><dt className="text-xs text-slate-500">Total fee</dt><dd className="mt-1 font-bold text-slate-800">{formatFeeAmount(selectedStudentFee.totalFee)}</dd></div>
                    <div><dt className="text-xs text-slate-500">Paid amount</dt><dd className="mt-1 font-bold text-emerald-700">{formatFeeAmount(selectedStudentFee.paidAmount)}</dd></div>
                    <div><dt className="text-xs text-slate-500">Remaining amount</dt><dd className="mt-1 font-bold text-amber-700">{formatFeeAmount(selectedStudentFee.remainingAmount)}</dd></div>
                    <div><dt className="text-xs text-slate-500">Fee status</dt><dd className="mt-1 font-bold capitalize text-slate-800">{selectedStudentFee.status}</dd></div>
                    <div><dt className="text-xs text-slate-500">Due date</dt><dd className="mt-1 font-semibold text-slate-700">{formatFeeDate(selectedStudentFee.dueDate)}</dd></div>
                    <div className="sm:col-span-2 lg:col-span-3"><dt className="text-xs text-slate-500">Remarks</dt><dd className="mt-1 text-sm text-slate-700">{selectedStudentFee.remarks || 'No remarks'}</dd></div>
                  </dl>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-700">Payment History</h3>
                    {selectedPaymentHistory.length === 0 ? (
                      <p className="text-sm text-slate-500">No payment transactions have been recorded.</p>
                    ) : (
                      <ul className="space-y-2">
                        {selectedPaymentHistory.map((payment, index) => (
                          <li key={payment._id || payment.receiptNumber || index} className="grid gap-2 rounded-xl border border-slate-100 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                            <div><span className="block text-xs text-slate-500">Payment amount</span><strong className="mt-1 block text-emerald-700">{formatFeeAmount(payment.amount)}</strong></div>
                            <div><span className="block text-xs text-slate-500">Payment date</span><strong className="mt-1 block text-slate-700">{formatFeeDate(payment.paymentDate)}</strong></div>
                            <div><span className="block text-xs text-slate-500">Payment method</span><strong className="mt-1 block capitalize text-slate-700">{payment.paymentMethod || 'Not recorded'}</strong></div>
                            <div><span className="block text-xs text-slate-500">Transaction reference</span><strong className="mt-1 block break-all text-slate-700">{payment.receiptNumber || 'Not available'}</strong></div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 p-4">
                  <p className="text-sm text-slate-600">No fee record has been assigned to this student.</p>
                  <button
                    type="button"
                    onClick={() => {
                      openFeeForm();
                      setFeeStudentIdInput(selectedFeeStudent._id);
                    }}
                    disabled={feesLoading || Boolean(feeError)}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Assign fee to this student
                  </button>
                </div>
              )}
            </section>
          )}

          {feeError && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
              <span className="text-sm">{feeError}</span>
              <button type="button" onClick={() => void fetchFees()} className="text-sm font-bold underline">
                Retry
              </button>
            </div>
          )}
          {feeSuccess && (
            <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              {feeSuccess}
            </p>
          )}
          {error && !loading && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
              <span className="text-sm">Student list unavailable: {error}</span>
              <button type="button" onClick={fetchStudents} className="text-sm font-bold underline">
                Retry
              </button>
            </div>
          )}

          {showFeeForm && (
            <form onSubmit={handleAssignFee} className="space-y-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-800">
                  {editingFeeId ? 'Edit student fee record' : 'Assign fee to student'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowFeeForm(false);
                    setEditingFeeId('');
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-100 text-slate-400 hover:bg-slate-50"
                  aria-label="Close fee form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {feeFormStudents.length === 0 && !editingFeeId ? (
                <p className="text-sm text-slate-500">Every existing student already has a fee record.</p>
              ) : (
                <>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <label className="space-y-1 text-xs font-bold text-slate-600">
                      Student
                      <select
                        required
                        value={feeStudentIdInput}
                        onChange={(event) => setFeeStudentIdInput(event.target.value)}
                        disabled={feeStudentChangeLocked}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-700"
                      >
                        <option value="" disabled>Select a student</option>
                        {editingFeeId &&
                          editingFeeStudentId &&
                          !feeFormStudents.some((student) => student._id === editingFeeStudentId) && (
                            <option value={editingFeeStudentId}>
                              {typeof editingFee?.student === 'string'
                                ? 'Current student'
                                : `${editingFee?.student.name || 'Current student'} · ${editingFee?.student.admissionNumber || ''}`}
                            </option>
                          )}
                        {feeFormStudents.map((student) => (
                          <option key={student._id} value={student._id}>
                            {student.name} · {student.admissionNumber} · {student.course}
                          </option>
                        ))}
                      </select>
                      {feeStudentChangeLocked && (
                        <span className="block text-[11px] font-normal text-slate-500">
                          Student reassignment is locked because money or payment history is recorded.
                        </span>
                      )}
                    </label>
                    <label className="space-y-1 text-xs font-bold text-slate-600">
                      Total fee
                      <input
                        type="number"
                        required
                        min="0.01"
                        step="0.01"
                        value={feeTotalInput}
                        onChange={(event) => {
                          setFeeTotalInput(event.target.value);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-700"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-bold text-slate-600">
                      Paid amount
                      <input
                        type="number"
                        required
                        min="0"
                        step="0.01"
                        value={feePaidInput}
                        onChange={(event) => {
                          setFeePaidInput(event.target.value);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-700"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-bold text-slate-600">
                      Remaining amount
                      <input
                        type="number"
                        readOnly
                        value={(feeDraftRemainingCents / 100).toFixed(2)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-700"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-bold text-slate-600">
                      Fee status
                      <input
                        type="text"
                        readOnly
                        value={feeDraftStatus}
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-700"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-bold text-slate-600">
                      Fee due date
                      <input
                        type="date"
                        required
                        value={feeDueDateInput}
                        onChange={(event) => setFeeDueDateInput(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-700"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1 text-xs font-bold text-slate-600">
                    Remarks (optional)
                    <textarea
                      value={feeRemarksInput}
                      onChange={(event) => setFeeRemarksInput(event.target.value)}
                      rows={2}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-700"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={savingFee || (!editingFeeId && feeFormStudents.length === 0)}
                    className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {savingFee ? (editingFeeId ? 'Saving...' : 'Assigning...') : editingFeeId ? 'Save Changes' : 'Assign Fee'}
                  </button>
                </>
              )}
            </form>
          )}

          {feesLoading ? (
            <div role="status" className="rounded-2xl border border-slate-100 bg-white p-10 text-center text-sm text-slate-500">
              Loading fee records...
            </div>
          ) : feeError ? null : fees.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center text-sm text-slate-500">
              No fee records have been assigned yet.
            </div>
          ) : (
            <div className="space-y-4">
              {fees.map((fee) => {
                const feeStudent =
                  typeof fee.student === 'string'
                    ? apiStudents.find((student) => student._id === fee.student)
                    : fee.student;
                const feeStatus =
                  fee.status === 'paid' ? 'Paid' : fee.status === 'partial' ? 'Partial' : 'Pending';
                const feeStatusClass =
                  fee.status === 'paid'
                    ? 'bg-emerald-50 text-emerald-700'
                    : fee.status === 'partial'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700';
                const payments = fee.payments || [];

                return (
                  <article key={fee._id} className="space-y-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-6">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <h2 className="text-lg font-bold text-slate-800">
                          {feeStudent?.name || 'Student information unavailable'}
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                          {feeStudent
                            ? `${feeStudent.admissionNumber} · ${feeStudent.course}`
                            : 'Student record could not be resolved'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${feeStatusClass}`}>
                          {feeStatus}
                        </span>
                        <button
                          type="button"
                          onClick={() => openFeeEditForm(fee)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                      </div>
                    </div>
                    {fee.remarks && (
                      <p className="text-sm text-slate-500">
                        <span className="font-semibold text-slate-600">Remarks:</span> {fee.remarks}
                      </p>
                    )}

                    <dl className="grid gap-4 border-y border-slate-100 py-4 sm:grid-cols-2 lg:grid-cols-5">
                      <div>
                        <dt className="text-xs text-slate-500">Total fee</dt>
                        <dd className="mt-1 font-bold text-slate-800">{formatFeeAmount(fee.totalFee)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Paid amount</dt>
                        <dd className="mt-1 font-bold text-emerald-600">{formatFeeAmount(fee.paidAmount)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Remaining amount</dt>
                        <dd className="mt-1 font-bold text-amber-600">{formatFeeAmount(fee.remainingAmount)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Due date</dt>
                        <dd className="mt-1 font-semibold text-slate-700">{formatFeeDate(fee.dueDate)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Student course</dt>
                        <dd className="mt-1 font-semibold text-slate-700">{feeStudent?.course || 'Not available'}</dd>
                      </div>
                    </dl>

                    <div className="space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Payment history / receipts</h3>
                      {payments.length === 0 ? (
                        <p className="text-sm text-slate-500">No payments have been recorded for this fee.</p>
                      ) : (
                        payments.map((payment, index) => (
                          <div key={payment._id || payment.receiptNumber || index} className="rounded-xl bg-slate-50 p-3 text-sm">
                            <p className="font-semibold text-slate-700">
                              {payment.receiptNumber} · {formatFeeAmount(payment.amount)} · {payment.paymentMethod}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">{formatFeeDate(payment.paymentDate)}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {role === 'admin' && activeSection === 'admissions' && (
        <section className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">Admissions</h1>
              <p className="mt-1 text-slate-500">Review public applications and enroll approved applicants.</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-amber-50 px-3 py-1.5 font-bold text-amber-700">
                Pending {admissions.filter((item) => item.status === 'pending').length}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 font-bold text-emerald-700">
                Enrolled {admissions.filter((item) => Boolean(item.student)).length}
              </span>
              <span className="rounded-full bg-blue-50 px-3 py-1.5 font-bold text-blue-700">
                Approved, not enrolled {admissions.filter((item) => item.status === 'approved' && !item.student).length}
              </span>
            </div>
          </div>

          {admissionsNotice && (
            <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              {admissionsNotice}
            </p>
          )}
          {admissionsError && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
              <span className="text-sm">{admissionsError}</span>
              <button type="button" onClick={() => void fetchAdmissions()} className="text-sm font-bold underline">
                Retry
              </button>
            </div>
          )}

          <div className="grid gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_220px]">
            <label htmlFor="admission-search" className="relative block">
              <span className="sr-only">Search applications</span>
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admission-search"
                type="search"
                value={admissionSearch}
                onChange={(event) => setAdmissionSearch(event.target.value)}
                placeholder="Search applicant name, email, or phone"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-600">
              Application status
              <select
                value={admissionStatusFilter}
                onChange={(event) => setAdmissionStatusFilter(event.target.value as typeof admissionStatusFilter)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal text-slate-700"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            {admissionsLoading ? (
              <div role="status" className="p-10 text-center text-sm text-slate-500">Loading admission applications…</div>
            ) : admissionsError && admissions.length === 0 ? null : filteredAdmissions.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                {admissions.length === 0
                  ? 'No public admission applications have been received.'
                  : 'No applications match this search and status filter.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Applicant</th>
                      <th className="px-4 py-3">Email / Phone</th>
                      <th className="px-4 py-3">Course</th>
                      <th className="px-4 py-3">City / Gender</th>
                      <th className="px-4 py-3">Applied</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Credentials Email</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAdmissions.map((admission) => {
                      const isEnrolled = Boolean(admission.student);
                      const enrolledStudent =
                        typeof admission.student === 'object' ? admission.student : null;
                      const isWorking = admissionActionLoadingId === admission._id;
                      return (
                        <tr key={admission._id} className="align-top">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">{admission.firstName} {admission.lastName}</p>
                            {isEnrolled && (
                              <p className="mt-1 text-xs font-medium text-emerald-700">
                                Enrolled{enrolledStudent ? ` · ${enrolledStudent.admissionNumber}` : ''}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <p className="text-slate-700">{admission.email}</p>
                            <p className="mt-1 text-xs text-slate-500">{admission.phone}</p>
                          </td>
                          <td className="px-4 py-4">
                            <p className="text-slate-700">{admission.course}</p>
                            <p className="mt-1 text-xs text-slate-500">{admission.courseType}</p>
                          </td>
                          <td className="px-4 py-4 text-slate-600">{admission.city} · {admission.gender}</td>
                          <td className="px-4 py-4 whitespace-nowrap text-slate-600">{formatFeeDate(admission.createdAt)}</td>
                          <td className="px-4 py-4">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                              admission.status === 'approved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : admission.status === 'rejected'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}>
                              {admission.status}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                              !isEnrolled
                                ? 'bg-slate-100 text-slate-500'
                                : admission.credentialEmailStatus === 'sent'
                                ? 'bg-emerald-50 text-emerald-700'
                                : admission.credentialEmailStatus === 'failed'
                                ? 'bg-rose-50 text-rose-700'
                                : admission.credentialEmailStatus === 'pending'
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {isEnrolled
                                ? (admission.credentialEmailStatus || 'not_sent').replace('_', ' ')
                                : 'not enrolled'}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              <button type="button" onClick={() => setSelectedAdmissionId(admission._id)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                View
                              </button>
                              {!isEnrolled && admission.status !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() => startAdmissionApproval(admission)}
                                  disabled={isWorking}
                                  className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  {isWorking ? 'Working…' : admission.status === 'approved' ? 'Complete Enrollment' : 'Approve & Enroll'}
                                </button>
                              )}
                              {!isEnrolled && admission.status === 'pending' && (
                                <button type="button" onClick={() => void updateAdmissionStatus(admission, 'rejected')} disabled={isWorking} className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
                                  Reject
                                </button>
                              )}
                              {!isEnrolled && admission.status === 'rejected' && (
                                <button type="button" onClick={() => void updateAdmissionStatus(admission, 'pending')} disabled={isWorking} className="rounded-lg border border-amber-200 px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50">
                                  Mark Pending
                                </button>
                              )}
                              {isEnrolled &&
                                !['pending', 'sent'].includes(admission.credentialEmailStatus || 'not_sent') && (
                                  <button
                                    type="button"
                                    onClick={() => void resendAdmissionCredentials(admission)}
                                    disabled={isWorking}
                                    className="rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                                  >
                                    {isWorking ? 'Sending…' : 'Resend Credentials'}
                                  </button>
                                )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Students Dashboard */}
      {role === 'admin' && activeSection === 'students' && (
        <>
          {studentNotice && (
            <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              {studentNotice}
            </div>
          )}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">
                Student Entry Database
              </h1>
              <p className="text-slate-500">
                Add, track, modify, or analyze records completely.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void fetchStudents()}
                disabled={loading}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm shadow-sm disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh Students
              </button>
              <button onClick={exportCSV} className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm shadow-sm">
                <Download className="h-4 w-4" /> Export CSV
              </button>

              <button onClick={triggerAdd} className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold px-5 py-3 rounded-xl shadow-md text-sm">
                <Plus className="h-4 w-4" /> Add Student
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button onClick={fetchStudents} className="font-bold underline">Retry</button>
            </div>
          )}

          {/* Analytics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 p-4 gap-5">
            <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
              <div className="h-12 w-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Student Profiles</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{loading ? '—' : totalStudents}</h3>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
              <div className="h-12 w-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                <Power className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Students</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{loading ? '—' : apiStudents.filter(student => student.status === 'active').length}</h3>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
              <div className="h-12 w-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Student Login Accounts</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{loading ? '—' : apiStudents.filter(student => student.hasStudentAccount).length}</h3>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
              <div className="h-12 w-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                <GrMoney className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Paid / Revenue Collected</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{totalReceived.toLocaleString()}</h3>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
              <div className="h-12 w-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
                <CreditCard className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Pending Dues</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{pendingRevenue.toLocaleString()}</h3>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
              <div className="h-12 w-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Enrolled Courses</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{loading ? '—' : apiCourses.length}</h3>
              </div>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="bg-white border  border-slate-100 rounded-2xl p-5 mb-4 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
            <div className="relative w-full md:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search name, admission no., email, phone, guardian..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl text-slate-700 focus:outline-none text-sm"
              />
            </div>

            <div className="relative flex items-center w-full md:w-auto">
              <Filter className="absolute left-3 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                value={filterCourse}
                onChange={e => setFilterCourse(e.target.value)}
                className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 text-sm"
              >
                <option value="All">All Registered Courses</option>
                {apiCourses.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
            <select
              value={filterStudentStatus}
              onChange={event => setFilterStudentStatus(event.target.value)}
              className="w-full md:w-auto px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 text-sm"
              aria-label="Filter students by status"
            >
              <option value="All">All student statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="graduated">Graduated</option>
            </select>
          </div>

          {/* Students Table */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-bold text-slate-500 uppercase">
                    <th className="px-6 py-4">Student Details</th>
                    <th className="px-6 py-4">Guardian Details</th>
                    <th className="px-6 py-4">Course</th>
                    <th className="px-6 py-4">Financial Record</th>
                    <th className="px-6 py-4">Fee Status</th>
                    <th className="px-6 py-4">Admission Date</th>
                    <th className="px-6 py-4">Student / Account</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={8} role="status" className="text-center py-12 text-slate-400">Loading students...</td>
                    </tr>
                  ) : (
                    filteredStudents.map(student => {
                      const apiStudent = apiStudentById.get(student.id);
                      const studentFees = fees.filter(fee => {
                        const feeStudent = typeof fee.student === 'string' ? fee.student : fee.student?._id;
                        return feeStudent === student.id;
                      });

                      const studentTotalFee = studentFees.reduce((sum, fee) => sum + Number(fee.totalFee || 0), 0);
                      const studentPaid = studentFees.reduce((sum, fee) => sum + Number(fee.paidAmount || 0), 0);
                      const studentRemaining = studentFees.reduce((sum, fee) => sum + Number(fee.remainingAmount || 0), 0);

                      const feeStatus = studentFees.length === 0
                        ? 'none'
                        : studentRemaining <= 0
                        ? 'paid'
                        : studentPaid > 0
                        ? 'partial'
                        : 'unpaid';

                      return (
                        <tr key={student.id} className="hover:bg-slate-50/50 transition-all">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-800">{student.fullName}</span>
                              <span className="text-xs text-slate-500 mt-0.5">Admission: {student.studentId}</span>
                              <span className="text-xs text-slate-400 mt-0.5">{student.email}</span>
                              <span className="text-xs text-slate-400">{student.phone}</span>
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <span className="font-medium text-slate-700">{apiStudent?.guardianName || '—'}</span>
                            <span className="block text-xs text-slate-500 mt-0.5">{apiStudent?.guardianPhone || '—'}</span>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-medium text-slate-700">{student.courseName}</span>
                              <span className="text-xs text-slate-400 mt-0.5">{apiStudent?.status || 'unknown'} enrollment</span>
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex flex-col text-xs">
                              <span className="text-slate-400">Paid: <b className="text-emerald-600">{studentPaid.toLocaleString()}</b></span>
                              <span className="text-slate-400 mt-1">Total: <b className="text-slate-700">{studentFees.length > 0 ? studentTotalFee.toLocaleString() : 'Not assigned'}</b></span>
                              {studentFees.length > 0 && (
                                <span className="text-slate-400 mt-1">Remaining: <b className="text-amber-600">{studentRemaining.toLocaleString()}</b></span>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                              feeStatus === 'paid'
                                ? 'bg-emerald-50 text-emerald-700'
                                : feeStatus === 'partial'
                                ? 'bg-amber-50 text-amber-700'
                                : feeStatus === 'unpaid'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {feeStatus === 'paid' && <CheckCircle className="h-3.5 w-3.5" />}
                              {feeStatus === 'none' ? 'NO FEE RECORD' : feeStatus.toUpperCase()}
                            </span>
                          </td>

                          <td className="px-6 py-4 text-slate-500 font-medium text-xs whitespace-nowrap">{student.enrollmentDate || '—'}</td>

                          <td className="px-6 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${
                              apiStudent?.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700'
                                : apiStudent?.status === 'graduated'
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}>{apiStudent?.status || 'unknown'}</span>
                            <span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              apiStudent?.accountStatus === 'active'
                                ? 'bg-indigo-50 text-indigo-700'
                                : apiStudent?.accountStatus === 'inactive'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}>{apiStudent?.accountStatus === 'active' ? 'Login active' : apiStudent?.accountStatus === 'inactive' ? 'Login inactive' : 'No login'}</span>
                          </td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button type="button" onClick={() => apiStudent && setViewingStudent(apiStudent)} disabled={!apiStudent} className="h-8 w-8 rounded-lg hover:bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600 disabled:opacity-40" title="View student profile" aria-label={`View ${student.fullName} profile`}>
                                <Eye className="h-4 w-4" />
                              </button>
                              <button type="button" onClick={() => triggerEdit(student)} className="h-8 w-8 rounded-lg hover:bg-blue-50 border border-slate-100 flex items-center justify-center text-blue-600" title="Edit entry details" aria-label={`Edit ${student.fullName}`}>
                                <Edit3 className="h-4 w-4" />
                              </button>
                              {apiStudent?.hasStudentAccount === false && apiStudent.hasUserAccount === false && student.email && (
                                <button
                                  type="button"
                                  onClick={() => createStudentAccount(student)}
                                  disabled={creatingAccountId === student.id || apiStudent.status !== 'active'}
                                  className="h-8 px-2 rounded-lg hover:bg-indigo-50 border border-slate-100 flex items-center gap-1 text-indigo-600 text-xs font-semibold disabled:opacity-50"
                                  title="Create a student login"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  {creatingAccountId === student.id ? 'Creating...' : 'Create login'}
                                </button>
                              )}
                              {apiStudent?.hasStudentAccount === true && student.email && (
                                <button
                                  type="button"
                                  onClick={() => resetStudentPassword(student)}
                                  disabled={creatingAccountId === student.id}
                                  className="h-8 px-2 rounded-lg hover:bg-amber-50 border border-slate-100 flex items-center gap-1 text-amber-700 text-xs font-semibold disabled:opacity-50"
                                  title="Reset student password"
                                >
                                  <KeyRound className="h-3.5 w-3.5" />
                                  {creatingAccountId === student.id ? 'Resetting...' : 'Reset password'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => void updateStudentStatus(student)}
                                disabled={creatingAccountId === student.id || !apiStudent}
                                className={`h-8 w-8 rounded-lg border border-slate-100 flex items-center justify-center disabled:opacity-40 ${apiStudent?.status === 'active' ? 'text-amber-700 hover:bg-amber-50' : 'text-emerald-700 hover:bg-emerald-50'}`}
                                title={apiStudent?.status === 'active' ? 'Deactivate student' : 'Activate student'}
                                aria-label={`${apiStudent?.status === 'active' ? 'Deactivate' : 'Activate'} ${student.fullName}`}
                              >
                                <Power className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}

                  {!loading && filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-slate-400 bg-slate-50/20">
                        No matching student records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add / Edit Student Modal */}
          {showModal && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-3xl max-w-xl w-full p-6 md:p-8 border border-slate-100 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="absolute top-5 right-5 h-8 w-8 rounded-full border border-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center"
                >
                  <X className="h-5 w-5" />
                </button>

                <form onSubmit={handleSaveStudent} className="space-y-5">
                  {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 pr-10 text-sm text-rose-700">{error}</p>}
                  <h3 className="text-xl font-bold text-slate-800 border-b border-slate-50 pb-2">
                    {isEditing ? 'Modify Student Details' : 'New Enrollment Entry'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Admission Number</label>
                      <input type="text" readOnly value={studentIdInput} className="w-full px-4 py-2 bg-slate-100 border border-slate-200 font-bold rounded-xl text-sm text-slate-700" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Admission Date</label>
                      <input type="date" required value={enrollmentDate} onChange={e => setEnrollmentDate(e.target.value)} className="w-full px-4 py-2 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-700" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Student Status</label>
                      <select value={studentStatusInput} onChange={e => setStudentStatusInput(e.target.value as ApiStudent['status'])} className="w-full px-4 py-2 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-700">
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="graduated">Graduated</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600">Full Name</label>
                    <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Student full name" className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-700" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Email Address</label>
                      <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="student@mail.com" className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-700" />
                      {!isEditing && <p className="text-xs text-slate-500">A secure temporary login password will be shown in a copyable modal after registration.</p>}
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Phone Number</label>
                      <input type="tel" required value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone number" className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-700" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Guardian Name</label>
                      <input type="text" required value={guardianName} onChange={e => setGuardianName(e.target.value)} placeholder="Guardian full name" className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-700" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Guardian Phone</label>
                      <input type="tel" required value={guardianPhone} onChange={e => setGuardianPhone(e.target.value)} placeholder="Guardian phone" className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-700" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600">Program Tracking Course</label>
                    <select value={courseId} onChange={e => setCourseId(e.target.value)} className="w-full px-4 py-3 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-700">
                      {courseId.startsWith('custom:') && (
                        <option value={courseId}>{courseId.slice('custom:'.length)} (current enrollment)</option>
                      )}
                      {coursesData.map(course => (
                        <option key={course.id} value={course.id}>
                          [{course.category}] {course.name} - ${course.fee}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button type="submit" disabled={saving} className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl text-sm shadow-md">
                    {saving ? 'Saving...' : isEditing ? 'Update Entry Details' : 'Register Entry'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </>
      )}

      {viewingStudent && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[55] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="student-profile-title">
          <section className="bg-white rounded-3xl max-w-xl w-full p-6 md:p-8 border border-slate-100 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase text-blue-700">Student Profile</span>
                <h2 id="student-profile-title" className="mt-3 text-xl font-bold text-slate-800">{viewingStudent.name}</h2>
                <p className="mt-1 text-sm text-slate-500">{viewingStudent.admissionNumber}</p>
              </div>
              <button type="button" onClick={() => setViewingStudent(null)} aria-label="Close student profile" className="rounded-full border border-slate-100 p-2 text-slate-500 hover:bg-slate-50"><X size={18} /></button>
            </div>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {[
                ['Email', viewingStudent.email || 'Not provided'],
                ['Phone', viewingStudent.phone],
                ['Guardian', viewingStudent.guardianName],
                ['Guardian phone', viewingStudent.guardianPhone],
                ['Course', viewingStudent.course],
                ['Admission date', viewingStudent.admissionDate?.slice(0, 10) || '—'],
                ['Student status', viewingStudent.status],
                ['Account status', viewingStudent.accountStatus || 'none'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-1 font-semibold capitalize text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const mappedStudent = students.find((student) => student.id === viewingStudent._id);
                  setViewingStudent(null);
                  if (mappedStudent) triggerEdit(mappedStudent);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
              >
                <Edit3 size={16} /> Edit student
              </button>
            </div>
          </section>
        </div>
      )}

      {selectedAdmission && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="admission-details-title">
          <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl md:p-8">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase text-blue-700">Admission application</span>
                <h2 id="admission-details-title" className="mt-3 text-xl font-bold text-slate-800">
                  {selectedAdmission.firstName} {selectedAdmission.lastName}
                </h2>
                <p className="mt-1 text-sm text-slate-500">{selectedAdmission.status} · Applied {formatFeeDate(selectedAdmission.createdAt)}</p>
              </div>
              <button type="button" onClick={() => setSelectedAdmissionId('')} aria-label="Close application details" className="rounded-full border border-slate-100 p-2 text-slate-500 hover:bg-slate-50"><X size={18} /></button>
            </div>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                ['Applicant name', `${selectedAdmission.firstName} ${selectedAdmission.lastName}`],
                ['Email', selectedAdmission.email],
                ['Phone', selectedAdmission.phone],
                ['Course', selectedAdmission.course],
                ['Course type', selectedAdmission.courseType],
                ['City', selectedAdmission.city],
                ['Gender', selectedAdmission.gender],
                ['Application date', formatFeeDate(selectedAdmission.createdAt)],
                ['Application status', selectedAdmission.status],
                [
                  'Enrollment',
                  !selectedAdmission.student
                    ? 'Not enrolled'
                    : typeof selectedAdmission.student === 'string'
                    ? 'Linked student record'
                    : `${selectedAdmission.student.name} · ${selectedAdmission.student.admissionNumber}`,
                ],
                [
                  'Credentials email',
                  selectedAdmission.student
                    ? (selectedAdmission.credentialEmailStatus || 'not_sent').replace('_', ' ')
                    : 'not enrolled',
                ],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-1 font-semibold capitalize text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {selectedAdmission.student &&
                !['pending', 'sent'].includes(selectedAdmission.credentialEmailStatus || 'not_sent') && (
                  <button
                    type="button"
                    onClick={() => void resendAdmissionCredentials(selectedAdmission)}
                    disabled={admissionActionLoadingId === selectedAdmission._id}
                    className="rounded-xl border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                  >
                    {admissionActionLoadingId === selectedAdmission._id ? 'Sending…' : 'Resend Credentials Email'}
                  </button>
                )}
              {!selectedAdmission.student && selectedAdmission.status !== 'rejected' && (
                <button type="button" onClick={() => startAdmissionApproval(selectedAdmission)} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
                  Approve & Enroll
                </button>
              )}
              {!selectedAdmission.student && selectedAdmission.status === 'rejected' && (
                <button type="button" onClick={() => void updateAdmissionStatus(selectedAdmission, 'pending')} className="rounded-xl border border-amber-200 px-4 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-50">
                  Mark Pending
                </button>
              )}
              <button type="button" onClick={() => setSelectedAdmissionId('')} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {approvalAdmission && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="approve-admission-title">
          <section className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl md:p-8">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="approve-admission-title" className="text-xl font-bold text-slate-800">Approve and enroll applicant</h2>
                <p className="mt-1 text-sm text-slate-500">{approvalAdmission.firstName} {approvalAdmission.lastName} · {approvalAdmission.course}</p>
              </div>
              <button type="button" onClick={() => setApprovalAdmissionId('')} disabled={admissionActionLoadingId === approvalAdmission._id} aria-label="Close enrollment form" className="rounded-full border border-slate-100 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-50"><X size={18} /></button>
            </div>
            <p className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
              The application does not include guardian details. Enter them here; the system will generate the admission number and email the student a temporary password that must be changed after first login.
            </p>
            {admissionsError && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{admissionsError}</p>}
            <form onSubmit={approveAdmission} className="mt-5 space-y-4">
              <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
                Guardian name
                <input required maxLength={120} value={admissionGuardianName} onChange={(event) => setAdmissionGuardianName(event.target.value)} disabled={admissionActionLoadingId === approvalAdmission._id} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
                Guardian phone
                <input required type="tel" maxLength={40} value={admissionGuardianPhone} onChange={(event) => setAdmissionGuardianPhone(event.target.value)} disabled={admissionActionLoadingId === approvalAdmission._id} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
              </label>
              <button type="submit" disabled={admissionActionLoadingId === approvalAdmission._id} className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
                {admissionActionLoadingId === approvalAdmission._id ? 'Enrolling…' : 'Approve & Create Student Account'}
              </button>
            </form>
          </section>
        </div>
      )}

      {admissionEnrollmentResult && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="admission-credentials-title">
          <section className="w-full max-w-lg rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl md:p-8">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="admission-credentials-title" className="text-xl font-bold text-slate-800">Student enrolled successfully</h2>
                <p className="mt-2 text-sm text-slate-600">{admissionEnrollmentResult.name}</p>
              </div>
              <button type="button" onClick={() => setAdmissionEnrollmentResult(null)} aria-label="Close enrollment result" className="rounded-full border border-slate-100 p-2 text-slate-500 hover:bg-slate-50"><X size={18} /></button>
            </div>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Admission number</dt><dd className="mt-1 font-semibold text-slate-800">{admissionEnrollmentResult.admissionNumber}</dd></div>
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Login email</dt><dd className="mt-1 break-all font-semibold text-slate-800">{admissionEnrollmentResult.email}</dd></div>
            </dl>
            <p className={`mt-4 rounded-xl border p-3 text-sm ${
              admissionEnrollmentResult.emailSent
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}>
              {admissionEnrollmentResult.emailSent
                ? `Credentials email was accepted by Gmail for ${admissionEnrollmentResult.email}. The student must change the temporary password after first login.`
                : `Student is enrolled, but email delivery to ${admissionEnrollmentResult.email} failed. No password is shown or stored in plaintext.`}
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              {!admissionEnrollmentResult.emailSent && (
                <button
                  type="button"
                  onClick={() => {
                    const admission = admissions.find(
                      (item) => item._id === admissionEnrollmentResult.admissionId
                    );
                    if (admission) void resendAdmissionCredentials(admission);
                  }}
                  disabled={admissionActionLoadingId === admissionEnrollmentResult.admissionId}
                  className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {admissionActionLoadingId === admissionEnrollmentResult.admissionId ? 'Sending…' : 'Resend Credentials Email'}
                </button>
              )}
              <button type="button" onClick={() => setAdmissionEnrollmentResult(null)} className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Close</button>
            </div>
          </section>
        </div>
      )}

      {temporaryPasswordModal && (
        <div
          className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="temporary-password-title"
        >
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 border border-slate-100 shadow-2xl relative">
            <button
              type="button"
              onClick={closeTemporaryPasswordModal}
              className="absolute top-5 right-5 h-8 w-8 rounded-full border border-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center"
              aria-label="Close password dialog"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 id="temporary-password-title" className="text-xl font-bold text-slate-800 pr-8">
              {temporaryPasswordModal.action === 'reset' ? 'Student password reset' : 'Student login created'}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Login email: <span className="font-semibold text-slate-700">{temporaryPasswordModal.email}</span>
            </p>

            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Save this temporary password before closing. It will not be shown again.
            </div>

            <div className="mt-4 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={temporaryPasswordModal.password}
                onFocus={(event) => event.currentTarget.select()}
                aria-label="Temporary student password"
                className="min-w-0 flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-mono text-sm"
              />
              <button
                type="button"
                onClick={copyTemporaryPassword}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
              >
                <Copy className="h-4 w-4" /> Copy
              </button>
            </div>

            {passwordCopyStatus && (
              <p role="status" className="mt-3 text-sm text-slate-600">
                {passwordCopyStatus}
              </p>
            )}

            <button
              type="button"
              onClick={closeTemporaryPasswordModal}
              className="mt-6 w-full px-5 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm"
            >
              I saved the password, close
            </button>
          </div>
        </div>
      )}
        </main>
      </div>
    </div>
  );
}
