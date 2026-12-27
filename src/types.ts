
export type CourseCategory = 'English' | 'IT';
export type UserRole = 'admin' | 'teacher' | 'student' | 'accountant';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean;
}

export interface Course {
  id: string;
  category: CourseCategory;
  name: string;
  duration: string;
  level: string;
  description: string;
  syllabus: string[];
  fee: number;
  featured?: boolean;
}

// Existing frontend Student type
export interface Student {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  courseId: string;
  courseName: string;
  category: CourseCategory;
  enrollmentDate: string;
  paymentStatus: 'Pending' | 'Partial' | 'Paid';
  amountPaid: number;
  totalFee: number;
  remarks: string;
  studentId: string;
}

// Backend Student model
export interface ApiStudent {
  _id: string;
  admissionNumber: string;
  name: string;
  email?: string;
  phone: string;
  guardianName: string;
  guardianPhone: string;
  course: string;
  admissionDate: string;
  status: 'active' | 'inactive' | 'graduated';
  hasUserAccount?: boolean;
  hasStudentAccount?: boolean;
  accountStatus?: 'active' | 'inactive' | 'none';
}

export interface ApiTeacher {
  _id: string;
  employeeId: string;
  userId?: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  subject: string;
  assignedCourse?: string;
  joiningDate: string;
  address?: string;
  status: 'active' | 'inactive';
  hasTeacherAccount?: boolean;
  accountStatus?: 'active' | 'inactive' | 'none';
}

export interface ApiTeacherCourseStudent {
  _id: string;
  name: string;
  admissionNumber: string;
  email?: string;
  course: string;
}

export interface ApiTeacherCourse {
  name: string;
  subjects: string[];
  studentCount: number;
  students: ApiTeacherCourseStudent[];
}

// Backend Fee model
export interface ApiFeeStudent {
  _id: string;
  name: string;
  admissionNumber: string;
  course: string;
}

export interface ApiFee {
  _id: string;
  student: ApiFeeStudent | string;
  totalFee: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate?: string;
  remarks?: string;
  status: 'paid' | 'partial' | 'unpaid';
  installments?: {
    _id?: string;
    amount: number;
    paidDate?: string;
    dueDate?: string;
    status: 'paid' | 'unpaid';
  }[];
  payments?: {
    _id?: string;
    amount: number;
    receiptNumber: string;
    paymentDate: string;
    paymentMethod: 'cash' | 'bank' | 'online';
  }[];
}

// Existing frontend Course Material
export interface CourseMaterial {
  id: string;
  courseId: string;
  title: string;
  type: 'PDF' | 'Video' | 'Quiz';
  url: string;
}

// Existing frontend Assignment
export interface Assignment {
  id: string;
  studentId: string;
  title: string;
  status: 'Pending' | 'Submitted' | 'Graded';
  grade?: string;
  dueDate: string;
}

// Backend Assignment model
export interface ApiAssignment {
  _id: string;
  title: string;
  description: string;
  instructions?: string;
  course: string;
  subject: string;
  teacher: string | {
    _id: string;
    name: string;
    email: string;
  };
  dueDate: string;
  fileUrl: string;
  submissions: {
    _id: string;
    student: string | {
      _id: string;
      name: string;
      admissionNumber: string;
      email?: string;
    };
    fileUrl: string;
    submittedAt: string;
    marks: number | null;
    feedback: string;
    status: 'submitted' | 'graded';
  }[];
}

export interface ApiCourseMaterial {
  _id: string;
  title: string;
  description?: string;
  course: string;
  type: 'PDF' | 'Notes' | 'Video' | 'Document' | 'External Link' | 'Quiz';
  url: string;
  createdBy?: string;
  canManage?: boolean;
  uploadedAt?: string;
  createdAt?: string;
}

// Backend Attendance model
export interface ApiAttendanceStudent {
  _id: string;
  name: string;
  admissionNumber: string;
  course: string;
  phone: string;
  status?: 'active' | 'inactive' | 'graduated';
}

export interface ApiAttendance {
  _id: string;
  student: string | ApiAttendanceStudent;
  date: string;
  status: 'present' | 'absent' | 'late' | 'leave';
  remarks?: string;
  updatedAt?: string;
}

export interface ApiStudentAttendanceReport {
  student: {
    name: string;
    admissionNumber: string;
  };
  totalClasses: number;
  summary: {
    present: number;
    absent: number;
    late: number;
    leave: number;
  };
  attendancePercentage: number;
  attendance: ApiAttendance[];
}

// Backend Timetable model
export type TimetableDay =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export interface ApiTimetable {
  _id: string;
  course: string;
  subject: string;
  teacher: string | {
    _id: string;
    name: string;
    email: string;
  };
  day: TimetableDay;
  startTime: string;
  endTime: string;
  room: string;
  isActive: boolean;
}

export interface ApiTimetableOptions {
  courses: string[];
  teachers: {
    _id: string;
    name: string;
    email: string;
  }[];
  totalTeachers: number;
}

// Existing frontend Staff
export interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  position: string;
  department: 'English' | 'IT' | 'Administration';
  qualification: string;
  joiningDate: string;
  experience: string;
  status: 'Active' | 'Inactive';
}
