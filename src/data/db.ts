import { Student, Assignment, CourseMaterial, StaffMember } from '../types';

const STUDENTS_KEY = 'melca_students';
const ASSIGNMENTS_KEY = 'melca_assignments';
const STAFF_KEY = 'melca_staff';

// Pre-fill dummy data to show initial data right out of the box
const initialStudents: Student[] = [
  {
    id: 'stud-101',
    fullName: 'Sarah Johnson',
    email: 'sarah@example.com',
    phone: '1234567890',
    courseId: 'eng-ielts',
    courseName: 'IELTS Preparation',
    category: 'English',
    enrollmentDate: '2025-01-15',
    paymentStatus: 'Paid',
    amountPaid: 350,
    totalFee: 350,
    remarks: 'Pre-registered for evening batch.',
    studentId: 'ST-2025-001'
  },
  {
    id: 'stud-102',
    fullName: 'Alex Carter',
    email: 'alex@example.com',
    phone: '0987654321',
    courseId: 'it-web-dev',
    courseName: 'Web Development',
    category: 'IT',
    enrollmentDate: '2025-02-01',
    paymentStatus: 'Partial',
    amountPaid: 250,
    totalFee: 550,
    remarks: 'Paid first installment.',
    studentId: 'ST-2025-002'
  }
];

const initialAssignments: Assignment[] = [
  {
    id: 'asgn-1',
    studentId: 'ST-2025-001',
    title: 'IELTS Essay Task 2 Draft',
    status: 'Graded',
    grade: 'A',
    dueDate: '2025-02-10'
  },
  {
    id: 'asgn-2',
    studentId: 'ST-2025-001',
    title: 'Listening Practice Mock Test 1',
    status: 'Submitted',
    dueDate: '2025-02-14'
  },
  {
    id: 'asgn-3',
    studentId: 'ST-2025-002',
    title: 'HTML & CSS Website Landing Page',
    status: 'Pending',
    dueDate: '2025-02-22'
  }
];

export function getStudents(): Student[] {
  const data = localStorage.getItem(STUDENTS_KEY);
  if (!data) {
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(initialStudents));
    return initialStudents;
  }
  return JSON.parse(data);
}

export function saveStudents(students: Student[]) {
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
}

export function getAssignments(): Assignment[] {
  const data = localStorage.getItem(ASSIGNMENTS_KEY);
  if (!data) {
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(initialAssignments));
    return initialAssignments;
  }
  return JSON.parse(data);
}

export function saveAssignments(assignments: Assignment[]) {
  localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
}

export function createAssignment(assignment: Omit<Assignment, 'id'>): Assignment {
  const assignments = getAssignments();
  const newAsg: Assignment = {
    ...assignment,
    id: 'asgn-' + Date.now().toString(36)
  };
  saveAssignments([...assignments, newAsg]);
  return newAsg;
}

export function updateAssignment(updated: Assignment) {
  const assignments = getAssignments();
  saveAssignments(assignments.map(a => a.id === updated.id ? updated : a));
}

export function getCourseMaterials(courseId: string): CourseMaterial[] {
  return [
    { id: 'mat-1', courseId, title: 'Introduction & Course Syllabus', type: 'PDF', url: '#' },
    { id: 'mat-2', courseId, title: 'Session 1 Handout & Reference Guide', type: 'PDF', url: '#' },
    { id: 'mat-3', courseId, title: 'Practice Problems & Exercises Set A', type: 'PDF', url: '#' },
    { id: 'mat-4', courseId, title: 'Webinar / Video Walkthrough session', type: 'Video', url: '#' }
  ];
}
