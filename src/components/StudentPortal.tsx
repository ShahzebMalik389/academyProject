import { useState, useEffect } from 'react';
import { getStudents, getAssignments, createAssignment, updateAssignment, getCourseMaterials } from '../data/db';
import { Student, Assignment, CourseMaterial } from '../types';
import { LogIn, LogOut, Award, User, BookOpen, ShieldCheck, FileText, CheckCircle2, AlertTriangle, ArrowRight, ExternalLink } from 'lucide-react';

interface StudentPortalProps {
  initialId?: string;
}

export default function StudentPortal({ initialId }: StudentPortalProps) {
  const [studentIdInput, setStudentIdInput] = useState(initialId || '');
  const [student, setStudent] = useState<Student | null>(null);

  // Local state for Assignment & Study Materials
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);

  // Local state for creating/submitting assignments
  const [newTitle, setNewTitle] = useState('');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (initialId) {
      handleLogin(initialId);
    }
  }, [initialId]);

  const handleLogin = (idOrEmail: string) => {
    const trimmed = idOrEmail.trim().toUpperCase();
    const students = getStudents();

    const matched = students.find(
      (s) => s.studentId.toUpperCase() === trimmed || s.email.toLowerCase() === trimmed.toLowerCase()
    );

    if (matched) {
      setStudent(matched);
      setAssignments(getAssignments().filter((a) => a.studentId === matched.studentId));
      setMaterials(getCourseMaterials(matched.courseId));
    } else {
      alert('We could not find any active student with this ID or Email.');
    }
  };

  const handleLogout = () => {
    setStudent(null);
    setStudentIdInput('');
    setAssignments([]);
    setMaterials([]);
  };

  const submitAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !newTitle || !dueDate) return;

    const newAsg = createAssignment({
      studentId: student.studentId,
      title: newTitle,
      status: 'Submitted',
      dueDate
    });

    setAssignments([...assignments, newAsg]);
    setNewTitle('');
    setDueDate('');
  };

  const markComplete = (asg: Assignment) => {
    const updated = { ...asg, status: 'Submitted' as const };
    updateAssignment(updated);
    setAssignments(assignments.map((a) => (a.id === asg.id ? updated : a)));
  };

  if (!student) {
    return (
      <div className="max-w-md mx-auto py-16 space-y-8 animate-fadeIn">
        <div className="text-center space-y-3">
          <div className="mx-auto h-16 w-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
            <User className="h-8 w-8" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-800">Student Sign In</h2>
          <p className="text-slate-500 text-sm">Access your interactive profile, courses, and resources.</p>
        </div>

        <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-100 shadow-xl space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Access ID or Email Address</label>
            <input
              type="text"
              placeholder="e.g. ST-2025-001 or sarah@example.com"
              value={studentIdInput}
              onChange={(e) => setStudentIdInput(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all font-medium text-slate-700"
            />
          </div>

          <button
            onClick={() => handleLogin(studentIdInput)}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all duration-200 text-sm shadow-md shadow-blue-100"
          >
            <LogIn className="h-4 w-4" /> Sign In To Portal
          </button>
        </div>

        <div className="bg-amber-50/60 border border-amber-100 p-4 rounded-2xl flex gap-3 text-sm text-amber-700 leading-relaxed">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Need Test Details?</p>
            <p className="text-xs text-amber-600/90 mt-0.5">
              To test the Portal without a student registration, use ID: <strong className="select-all">ST-2025-001</strong>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Loaded Student details are available below
  return (
    <div className="space-y-10 py-4 animate-fadeIn">
      {/* Top Welcome Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full uppercase tracking-wider">MELCA Official Portal</span>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight mt-2">Welcome Back, {student.fullName}</h1>
          <p className="text-slate-500 text-sm">Review your learning files, assignments, and payments.</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs transition-all duration-200"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>

      {/* Main Grid View Dashboard Section */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Profile Card & Payment Status */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 text-white rounded-3xl p-6 relative overflow-hidden shadow-2xl">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500/20 via-transparent to-transparent opacity-30"></div>
            <div className="relative z-10 flex flex-col justify-between h-full">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-cyan-300 font-semibold uppercase tracking-wider">Digital Academy Card</p>
                  <h4 className="text-2xl font-bold mt-1">{student.fullName}</h4>
                </div>
                <div className="h-10 w-10 bg-white/10 backdrop-blur rounded-xl border border-white/20 flex items-center justify-center text-cyan-400">
                  <Award className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-8 space-y-1.5">
                <p className="text-xs text-blue-200 font-medium tracking-wide uppercase">Enrolled Course</p>
                <p className="text-lg font-bold leading-snug">{student.courseName}</p>
                <p className="text-xs text-cyan-200 font-medium">{student.category} Department</p>
              </div>

              <div className="mt-6 border-t border-white/10 pt-4 flex justify-between items-center text-xs text-blue-200">
                <div>
                  <p className="text-white/60">Student Access ID</p>
                  <p className="font-bold text-sm tracking-widest text-cyan-300 mt-0.5">{student.studentId}</p>
                </div>
                <div className="text-right">
                  <p className="text-white/60">Enrollment Date</p>
                  <p className="font-bold mt-0.5">{student.enrollmentDate}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Payment & Receipts */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-bold text-slate-800">Financial Overview</h4>
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                student.paymentStatus === 'Paid'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                  : 'bg-amber-50 text-amber-700 border-amber-100'
              }`}>
                {student.paymentStatus}
              </span>
            </div>

            <div className="space-y-2 border-y border-slate-50 py-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Total Course Fee</span>
                <span className="font-bold text-slate-800">${student.totalFee}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Amount Deposited</span>
                <span className="font-bold text-emerald-600">${student.amountPaid}</span>
              </div>
              <div className="flex justify-between border-t border-dashed border-slate-100 pt-2 mt-1">
                <span className="text-slate-400">Remaining Balance</span>
                <span className="font-bold text-amber-600">${student.totalFee - student.amountPaid}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs bg-slate-50 border border-slate-100 p-3 rounded-xl text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>Full course transcript and digital credentials unlocked after payment is complete.</span>
            </div>
          </div>
        </div>

        {/* Resources & Course Material Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Course Materials & Guides</h3>
                <p className="text-xs text-slate-400">Review learning content and reference PDFs anytime.</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {materials.map((mat) => (
                <div key={mat.id} className="p-4 bg-slate-50/70 border border-slate-100 hover:border-blue-200 rounded-xl flex justify-between items-center transition-all">
                  <div className="space-y-0.5">
                    <p className="text-xs text-slate-400 font-bold uppercase">{mat.type}</p>
                    <p className="text-sm font-bold text-slate-800 leading-snug">{mat.title}</p>
                  </div>
                  <button
                    onClick={() => alert('File downloading started successfully.')}
                    className="h-9 w-9 bg-white hover:bg-blue-50 text-slate-400 hover:text-blue-600 border border-slate-100 flex items-center justify-center rounded-xl transition-all"
                    title="Open study material"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Assignments Portal */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Academic Tasks & Assignments</h3>
                <p className="text-xs text-slate-400">Submit homework files or progress drafts to instructors.</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Existing Tasks View */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Your Assignments</h4>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {assignments.map((asg) => (
                    <div key={asg.id} className="p-4 border border-slate-100 bg-slate-50/50 rounded-xl flex justify-between items-center gap-3">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-800 leading-snug">{asg.title}</p>
                        <p className="text-xs text-slate-400">Due: {asg.dueDate}</p>
                        {asg.grade && (
                          <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 font-bold text-xs px-2.5 py-1 rounded mt-1 border border-blue-100">
                            Instructor Grade: {asg.grade}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-xs ${
                          asg.status === 'Graded'
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                            : asg.status === 'Submitted'
                            ? 'bg-blue-50 text-blue-600 border border-blue-100'
                            : 'bg-rose-50 text-rose-600 border border-rose-100'
                        }`}>
                          {asg.status}
                        </span>
                        {asg.status === 'Pending' && (
                          <button
                            onClick={() => markComplete(asg)}
                            className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-0.5"
                          >
                            Mark Submitted <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {assignments.length === 0 && (
                    <div className="text-center py-8 text-slate-400 text-sm">
                      No assignments registered yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Assignment Form Entry */}
              <form onSubmit={submitAssignment} className="space-y-4 bg-slate-50/60 p-4 rounded-2xl border border-slate-100">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Add/Upload Assignment</h4>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">Assignment Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. My English Writing Task 1 Draft"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 bg-white rounded-xl focus:border-blue-500 text-sm focus:outline-none transition-all text-slate-700 font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">Due/Submission Date</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 bg-white rounded-xl focus:border-blue-500 text-sm focus:outline-none transition-all text-slate-700"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition-all duration-200 text-sm shadow-md flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" /> Submit Task
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
