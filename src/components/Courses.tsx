import { useState } from 'react';
import { coursesData } from '../data/courses';
import { getStudents, saveStudents } from '../data/db';
import { Course, Student } from '../types';
import { Search, Calendar, Globe, Award, Sparkles, X, CheckCircle2 } from 'lucide-react';

interface CoursesProps {
  onNavigate: (tab: string, emailOrId?: string) => void;
}

export default function Courses({ onNavigate }: CoursesProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  // Enrollment Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [remarks, setRemarks] = useState('');
  const [successMsg, setSuccessMsg] = useState<{ id: string; name: string } | null>(null);

  const filteredCourses = coursesData.filter(course => {
    const matchesSearch =
      course.name.toLowerCase().includes(search.toLowerCase()) ||
      course.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || course.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleEnrollClick = (course: Course) => {
    setSelectedCourse(course);
    setSuccessMsg(null);
  };

  const submitEnrollment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !phone || !selectedCourse) return;

    const studentId = `ST-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const newStudent: Student = {
      id: `stud-${Date.now().toString(36)}`,
      fullName,
      email,
      phone,
      courseId: selectedCourse.id,
      courseName: selectedCourse.name,
      category: selectedCourse.category,
      enrollmentDate: new Date().toISOString().split('T')[0],
      paymentStatus: 'Pending',
      amountPaid: 0,
      totalFee: selectedCourse.fee,
      remarks: remarks || 'Initial Enrollment via Web Portal',
      studentId
    };

    const students = getStudents();
    saveStudents([...students, newStudent]);

    setSuccessMsg({ id: studentId, name: fullName });
    setFullName('');
    setEmail('');
    setPhone('');
    setRemarks('');
  };

  return (
    <div className="space-y-10 py-4">
      {/* Search & Filter Header */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-grow w-full md:max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search language or IT courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 focus:outline-none focus:border-blue-500 rounded-xl text-slate-700 transition-all text-sm"
          />
        </div>

        <div className="flex gap-2 flex-wrap md:flex-nowrap w-full md:w-auto">
          {['All', 'English', 'IT'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-medium text-sm transition-all text-center ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-100'
                  : 'bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-600'
              }`}
            >
              {cat === 'All' ? 'All Programs' : cat + ' Courses'}
            </button>
          ))}
        </div>
      </div>

      {/* Courses Catalog Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.map((course) => (
          <div
            key={course.id}
            className="group relative bg-white border border-slate-100 hover:border-slate-200 rounded-2xl flex flex-col justify-between overflow-hidden p-6 hover:shadow-xl transition-all duration-300"
          >
            {course.featured && (
              <span className="absolute top-4 right-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1 shadow">
                <Sparkles className="h-3.5 w-3.5" /> Featured
              </span>
            )}

            <div className="space-y-4">
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${
                course.category === 'English'
                  ? 'bg-blue-50 text-blue-700 border border-blue-100'
                  : 'bg-cyan-50 text-cyan-700 border border-cyan-100'
              }`}>
                {course.category} Track
              </span>

              <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                {course.name}
              </h3>

              <p className="text-sm text-slate-500 line-clamp-3 leading-relaxed">
                {course.description}
              </p>

              <div className="space-y-2 border-t border-slate-50 pt-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> {course.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5" /> {course.level}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm pt-1">
                  <span className="text-slate-500">Course Fee:</span>
                  <span className="text-lg font-bold text-slate-800">{course.fee}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100/80 flex flex-col gap-2">
              <button
                onClick={() => handleEnrollClick(course)}
                className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold py-3 rounded-xl transition-all duration-200 text-sm"
              >
                Learn More & Enroll
              </button>
            </div>
          </div>
        ))}

        {filteredCourses.length === 0 && (
          <div className="col-span-full text-center py-16 bg-slate-50/60 rounded-3xl border border-dashed border-slate-200">
            <p className="text-slate-400 text-lg">No matching courses found. Try adjusting your search.</p>
          </div>
        )}
      </div>

      {/* Enroll & Details Dialog Modal */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 relative p-6 md:p-8 animate-fadeIn">
            <button
              onClick={() => setSelectedCourse(null)}
              className="absolute top-5 right-5 h-8 w-8 rounded-full hover:bg-slate-100 border border-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-all z-10"
            >
              <X className="h-5 w-5" />
            </button>

            {successMsg ? (
              <div className="text-center py-8 space-y-5">
                <div className="mx-auto h-16 w-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-800">Enrollment Request Successful!</h3>
                  <p className="text-slate-500 mt-2">
                    Congratulations <strong>{successMsg.name}</strong>, you have been registered successfully!
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 max-w-md mx-auto text-center">
                  <p className="text-xs text-slate-400 uppercase tracking-widest font-bold">Your Access Student ID</p>
                  <p className="text-3xl font-black text-indigo-700 tracking-tight mt-1">{successMsg.id}</p>
                  <p className="text-xs text-slate-500 mt-2">Use this Student ID to access student materials and digital cards.</p>
                </div>
                <div className="flex flex-col gap-3 pt-4 max-w-sm mx-auto">
                  <button
                    onClick={() => onNavigate('studentPortal', successMsg.id)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-100"
                  >
                    Proceed to Student Portal
                  </button>
                  <button
                    onClick={() => {
                      setSelectedCourse(null);
                      setSuccessMsg(null);
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 px-5 rounded-xl transition-all"
                  >
                    Back to Courses
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid md:grid-cols-12 gap-8">
                {/* Course Details (Left) */}
                <div className="md:col-span-6 space-y-5">
                  <span className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full tracking-wide ${
                    selectedCourse.category === 'English' ? 'bg-blue-50 text-blue-700' : 'bg-cyan-50 text-cyan-700'
                  }`}>
                    <Award className="h-3.5 w-3.5" /> Academy Specialization
                  </span>
                  <h3 className="text-2xl font-bold text-slate-800">{selectedCourse.name}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">{selectedCourse.description}</p>

                  <div className="space-y-2 border-y border-slate-100 py-3">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Comprehensive Syllabus</h4>
                    <ul className="space-y-1.5">
                      {selectedCourse.syllabus.map((item, i) => (
                        <li key={i} className="text-xs text-slate-600 flex items-start gap-2">
                          <span className="text-blue-500 font-bold">•</span> {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex justify-between items-center text-sm pt-2 bg-slate-50 p-3 rounded-xl">
                    <div className="space-y-0.5">
                      <p className="text-slate-400 text-xs">Full Syllabus Fee</p>
                      <p className="text-xl font-bold text-slate-800">{selectedCourse.fee}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400 text-xs">Total Duration</p>
                      <p className="text-slate-700 font-semibold">{selectedCourse.duration}</p>
                    </div>
                  </div>
                </div>

                {/* Form Inputs (Right) */}
                <form onSubmit={submitEnrollment} className="md:col-span-6 space-y-4">
                  <h3 className="text-lg font-bold text-slate-800 border-b border-slate-50 pb-2">Complete Student Registration</h3>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">Full Name</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Sarah Mitchell"
                      className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 focus:border-blue-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600">Email Address</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="sarah@mail.com"
                        className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 focus:border-blue-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600">Phone Number</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="123-456-7890"
                        className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 focus:border-blue-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">Remarks (Optional)</label>
                    <textarea
                      rows={2}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Any pre-requisites or special timing requests?"
                      className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 focus:border-blue-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all duration-200 text-sm shadow-md shadow-blue-100 flex items-center justify-center gap-2"
                  >
                    Submit Enrollment
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
