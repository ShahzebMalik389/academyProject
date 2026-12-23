export type CourseCategory = 'English' | 'IT';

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
  studentId: string; // Used for Student Portal Login
}

export interface CourseMaterial {
  id: string;
  courseId: string;
  title: string;
  type: 'PDF' | 'Video' | 'Quiz';
  url: string;
}

export interface Assignment {
  id: string;
  studentId: string;
  title: string;
  status: 'Pending' | 'Submitted' | 'Graded';
  grade?: string;
  dueDate: string;
}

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
