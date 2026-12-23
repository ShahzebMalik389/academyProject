import { useState } from 'react';
import { getStudents, saveStudents } from '../data/db';
import { coursesData } from '../data/courses';
import { Student } from '../types';
import { GrMoney } from "react-icons/gr";
import { Users, CreditCard, DollarSign, Plus, Edit3, Trash2, X, Download, ShieldCheck, CheckCircle, Search, Filter } from 'lucide-react';

export default function Dashboard() {
  const [students, setStudents] = useState<Student[]>(getStudents());
  const [search, setSearch] = useState('');
  const [filterCourse, setFilterCourse] = useState('All');
  
  // Create / Edit student Modal Toggle State
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Form Field States for add/edit
  const [studentIdInput, setStudentIdInput] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [courseId, setCourseId] = useState(coursesData[0].id);
  const [paymentStatus, setPaymentStatus] = useState<Student['paymentStatus']>('Pending');
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [remarks, setRemarks] = useState('');
  const [enrollmentDate, setEnrollmentDate] = useState(new Date().toISOString().split('T')[0]);

  // Analytics Math
  const totalStudents = students.length;
  const totalReceived = students.reduce((sum, s) => sum + s.amountPaid, 0);
  const totalExpected = students.reduce((sum, s) => sum + s.totalFee, 0);
  const pendingRevenue = totalExpected - totalReceived;

  // Filter Logic
  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.phone.toLowerCase().includes(search.toLowerCase()) ||
      s.studentId.toLowerCase().includes(search.toLowerCase());
    const matchesCourse = filterCourse === 'All' || s.courseName === filterCourse;
    return matchesSearch && matchesCourse;
  });

  const triggerAdd = () => {
    setIsEditing(false);
    setStudentIdInput(`ST-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
    setFullName('');
    setEmail('');
    setPhone('');
    setCourseId(coursesData[0].id);
    setPaymentStatus('Pending');
    setAmountPaid(0);
    setRemarks('');
    setEnrollmentDate(new Date().toISOString().split('T')[0]);
    setShowModal(true);
  };

  const triggerEdit = (student: Student) => {
    setIsEditing(true);
    setStudentIdInput(student.studentId);
    setFullName(student.fullName);
    setEmail(student.email);
    setPhone(student.phone);
    setCourseId(student.courseId);
    setPaymentStatus(student.paymentStatus);
    setAmountPaid(student.amountPaid);
    setRemarks(student.remarks);
    setEnrollmentDate(student.enrollmentDate);
    setShowModal(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !phone) return;

    const selectedCourse = coursesData.find((c) => c.id === courseId) || coursesData[0];

    const currentStudentList = getStudents();

    if (isEditing) {
      const updatedList = currentStudentList.map((s) => {
        if (s.studentId === studentIdInput) {
          return {
            ...s,
            fullName,
            email,
            phone,
            courseId: selectedCourse.id,
            courseName: selectedCourse.name,
            category: selectedCourse.category,
            paymentStatus,
            amountPaid,
            totalFee: selectedCourse.fee,
            enrollmentDate,
            remarks
          };
        }
        return s;
      });
      saveStudents(updatedList);
      setStudents(updatedList);
    } else {
      const newStud: Student = {
        id: `stud-${Date.now().toString(36)}`,
        fullName,
        email,
        phone,
        courseId: selectedCourse.id,
        courseName: selectedCourse.name,
        category: selectedCourse.category,
        paymentStatus,
        amountPaid,
        totalFee: selectedCourse.fee,
        remarks: remarks || 'Staff manual enrollment',
        studentId: studentIdInput,
        enrollmentDate
      };
      const updatedList = [...currentStudentList, newStud];
      saveStudents(updatedList);
      setStudents(updatedList);
    }

    setShowModal(false);
  };

  const deleteStudent = (studentId: string) => {
    if (!window.confirm('Are you sure you want to delete this student record?')) return;
    const updated = students.filter((s) => s.studentId !== studentId);
    saveStudents(updated);
    setStudents(updated);
  };

  const exportCSV = () => {
    const header = ['Student ID', 'Full Name', 'Email', 'Phone', 'Course Name', 'Total Fee', 'Amount Paid', 'Status', 'Date'];
    const rows = students.map(s => [
      s.studentId,
      s.fullName,
      s.email,
      s.phone,
      s.courseName,
      s.totalFee.toString(),
      s.amountPaid.toString(),
      s.paymentStatus,
      s.enrollmentDate
    ]);
    const csvContent = [header, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `melca_students_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 py-4">
      {/* Top Welcome Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">Student Entry Database</h1>
          <p className="text-slate-500">Add, track, modify, or analyze records completely.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-all duration-200 shadow-sm"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button
            onClick={triggerAdd}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold px-5 py-3 rounded-xl shadow-md shadow-blue-100 text-sm transition-all duration-200"
          >
            <Plus className="h-4 w-4" /> Add Student
          </button>
        </div>
      </div>

      {/* Analytics Summaries */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
          <div className="h-12 w-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Enrolled</p>
            <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{totalStudents} Students</h3>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
          <div className="h-12 w-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <GrMoney className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Paid / Revenue Collected</p>
            <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{totalReceived}</h3>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
          <div className="h-12 w-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <CreditCard className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Pending Dues</p>
            <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{pendingRevenue}</h3>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center gap-5 shadow-sm">
          <div className="h-12 w-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Academy Programs</p>
            <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{coursesData.length} Courses</h3>
          </div>
        </div>
      </div>

      {/* List Search & Control Options */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search students (Name, ID, Email, Phone)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl text-slate-700 focus:outline-none transition-all text-sm"
          />
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <div className="relative flex items-center w-full">
            <Filter className="absolute left-3 h-4 w-4 text-slate-400 pointer-events-none" />
            <select
              value={filterCourse}
              onChange={(e) => setFilterCourse(e.target.value)}
              className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl text-slate-700 text-sm focus:outline-none transition-all"
            >
              <option value="All">All Registered Courses</option>
              {Array.from(new Set(coursesData.map((c) => c.name))).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Students Data View Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-bold text-slate-500 uppercase">
                <th className="px-6 py-4">Student Identity</th>
                <th className="px-6 py-4">Program / Track</th>
                <th className="px-6 py-4">Financial Record</th>
                <th className="px-6 py-4">Fee Status</th>
                <th className="px-6 py-4">Enrollment Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-slate-50/50 transition-all">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800">{student.fullName}</span>
                      <span className="text-xs text-slate-400 mt-0.5">{student.email}</span>
                      <span className="text-xs text-slate-400">{student.phone}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-700">{student.courseName}</span>
                      <span className="text-xs text-slate-400 mt-0.5">{student.category} Course</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col text-xs">
                      <div className="flex justify-between w-32">
                        <span className="text-slate-400">Paid:</span>
                        <span className="font-semibold text-slate-700">${student.amountPaid}</span>
                      </div>
                      <div className="flex justify-between w-32 border-t border-dashed border-slate-100 mt-1 pt-0.5">
                        <span className="text-slate-400">Total:</span>
                        <span className="font-semibold text-slate-700">${student.totalFee}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                      student.paymentStatus === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        : student.paymentStatus === 'Partial'
                        ? 'bg-amber-50 text-amber-700 border border-amber-100'
                        : 'bg-rose-50 text-rose-700 border border-rose-100'
                    }`}>
                      {student.paymentStatus === 'Paid' && <CheckCircle className="h-3.5 w-3.5" />}
                      {student.paymentStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 font-medium text-xs">
                    {student.enrollmentDate}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => triggerEdit(student)}
                        className="h-8 w-8 rounded-lg hover:bg-blue-50 border border-slate-100 flex items-center justify-center text-blue-600 transition-all duration-200"
                        title="Edit entry details"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteStudent(student.studentId)}
                        className="h-8 w-8 rounded-lg hover:bg-rose-50 border border-slate-100 flex items-center justify-center text-rose-600 transition-all duration-200"
                        title="Delete entry"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 bg-slate-50/20">
                    No matching student records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Entry Add / Edit Dialog Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 md:p-8 border border-slate-100 shadow-2xl relative animate-fadeIn max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-5 right-5 h-8 w-8 rounded-full border border-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center hover:bg-slate-50 transition-all z-10"
            >
              <X className="h-5 w-5" />
            </button>

            <form onSubmit={handleSaveStudent} className="space-y-5">
              <h3 className="text-xl font-bold text-slate-800 border-b border-slate-50 pb-2">
                {isEditing ? 'Modify Student Details' : 'New Enrollment Entry'}
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">Student Access ID</label>
                  <input
                    type="text"
                    readOnly
                    value={studentIdInput}
                    className="w-full px-4 py-2 bg-slate-100/80 border border-slate-200 font-bold tracking-wider rounded-xl text-sm focus:outline-none text-slate-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">Date of Enrollment</label>
                  <input
                    type="date"
                    required
                    value={enrollmentDate}
                    onChange={(e) => setEnrollmentDate(e.target.value)}
                    className="w-full px-4 py-2 border border-slate-200 bg-slate-50 focus:border-blue-500 rounded-xl text-sm focus:outline-none transition-all text-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Michael Williams"
                  className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 focus:border-blue-500 rounded-xl text-sm focus:outline-none transition-all text-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@mail.com"
                    className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 focus:border-blue-500 rounded-xl text-sm focus:outline-none transition-all text-slate-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="123-456-7890"
                    className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 focus:border-blue-500 rounded-xl text-sm focus:outline-none transition-all text-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">Program Tracking Course</label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 bg-slate-50 focus:border-blue-500 rounded-xl text-sm focus:outline-none transition-all text-slate-700"
                >
                  {coursesData.map((course) => (
                    <option key={course.id} value={course.id}>
                      [{course.category}] {course.name} - ${course.fee}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as any)}
                    className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 focus:border-blue-500 rounded-xl text-sm focus:outline-none transition-all text-slate-700"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Partial">Partial</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">Amount Received ($)</label>
                  <input
                    type="number"
                    min={0}
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(Number(e.target.value))}
                    className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 focus:border-blue-500 rounded-xl text-sm focus:outline-none transition-all text-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">Management Comments / Remarks</label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Additional entry requirements or status..."
                  className="w-full px-4 py-2 border border-slate-200 bg-slate-50 focus:border-blue-500 rounded-xl text-sm focus:outline-none transition-all text-slate-700"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all duration-200 text-sm shadow-md"
              >
                {isEditing ? 'Update Entry Details' : 'Register Entry'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
