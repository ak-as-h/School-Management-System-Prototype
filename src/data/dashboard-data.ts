/**
 * Temporary Phase 2 frontend preview datasets for role-based dashboards.
 * Clearly labeled as illustrative preview data — no backend database, live API,
 * AI agent outputs, or automation executions are connected in this phase.
 */

export interface AnnouncementItem {
  id: string;
  title: string;
  category: "Academic" | "Administration" | "Events" | "Holiday" | "Notice";
  date: string;
  postedBy: string;
  summary: string;
  body: string;
}

export const SCHOOL_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "ann-1",
    title: "Winter Break Schedule",
    category: "Holiday",
    date: "21 Dec 2026",
    postedBy: "Principal's Office",
    summary: "School closed from 28 Dec 2026 to 03 Jan 2027.",
    body: "Oakridge International School will remain closed for Winter Break from Monday, 28 December 2026 through Sunday, 3 January 2027. Regular classes resume on Monday, 4 January 2027 at 08:15 AM. Administrative counters will reopen on 2 January for scheduled admission interactions.",
  },
  {
    id: "ann-2",
    title: "Unit Test 3 Timetable Published",
    category: "Academic",
    date: "20 Dec 2026",
    postedBy: "Examination Cell",
    summary: "Assessments for Grades 5–10 begin 12 Jan 2027.",
    body: "The Unit Test 3 examination timetable for Grades 5 through 10 is now finalized. Assessments begin on Tuesday, 12 January 2027 during morning session (09:00 AM – 10:30 AM). Students should review subject syllabi shared by their respective teachers before the break.",
  },
  {
    id: "ann-3",
    title: "Annual Science Exhibition",
    category: "Events",
    date: "18 Dec 2026",
    postedBy: "Science Department",
    summary: "Project proposals open until 11 Jan 2027.",
    body: "Registrations for the Annual Science Exhibition are open to Grades 6–10. Teams of up to three students may submit their working model synopsis to their science faculty mentor by 11 January 2027. Selected projects will be showcased on 29 January 2027.",
  },
  {
    id: "ann-4",
    title: "Term 2 Parent-Teacher Meeting",
    category: "Notice",
    date: "16 Dec 2026",
    postedBy: "Academic Coordinator",
    summary: "Scheduled for Saturday, 16 Jan 2027.",
    body: "The Term 2 Parent-Teacher Meeting (PTM) will take place on Saturday, 16 January 2027 between 09:00 AM and 01:00 PM. Parents may request preferred time slots through the Communication module to avoid waiting.",
  },
];

export const PRINCIPAL_DATA = {
  metrics: {
    totalStudents: 842,
    newlyAdmitted: 24,
    totalTeachers: 44,
    totalAdminStaff: 14,
    totalClasses: 27,
    attendanceTodayPct: 94.6,
    presentCount: 797,
    absentCount: 45,
    newEnquiries: 38,
    pendingFeeCollections: 2650000,
    upcomingExamsCount: 6,
    feeCollected: 12450000,
    feeTarget: 15100000,
    overdueFees: 670000,
  },
  studentStatus: [
    { label: "Active Enrolled", count: 818, share: 97, tone: "success" as const },
    { label: "Pending Onboarding", count: 16, share: 2, tone: "warning" as const },
    { label: "Transfer in Progress", count: 8, share: 1, tone: "neutral" as const },
  ],
  classDistribution: [
    { wing: "Primary (Grades 1–5)", sections: 10, students: 298, attendancePct: 95.4, avgScore: 86 },
    { wing: "Middle (Grades 6–8)", sections: 9, students: 286, attendancePct: 94.2, avgScore: 83 },
    { wing: "Secondary (Grades 9–10)", sections: 8, students: 258, attendancePct: 93.9, avgScore: 81 },
  ],
  attendanceTrend: [
    { label: "Mon", value: 93 },
    { label: "Tue", value: 95 },
    { label: "Wed", value: 94 },
    { label: "Thu", value: 92 },
    { label: "Fri", value: 96 },
    { label: "Sat", value: 94.6 },
  ],
  classAttendanceComparison: [
    { label: "Gr 1–3", value: 95.8 },
    { label: "Gr 4–5", value: 95.0 },
    { label: "Gr 6–7", value: 94.6 },
    { label: "Gr 8", value: 93.8 },
    { label: "Gr 9–10", value: 93.9 },
  ],
  academicPerformance: [
    { subject: "Mathematics", average: 84 },
    { subject: "Science", average: 81 },
    { subject: "English", average: 88 },
    { subject: "Social Studies", average: 82 },
    { subject: "Languages", average: 86 },
  ],
  classesNeedingAttention: [
    { className: "Grade 9-B", issue: "Mathematics average dipped to 68% (-6% vs Term 1)", severity: "High" as const },
    { className: "Grade 7-A", issue: "Weekly attendance dropped below 90% threshold", severity: "Medium" as const },
  ],
  upcomingExams: [
    { title: "Unit Test 3 — Primary Wing", date: "12 Jan 2027", classes: "Grades 1–5" },
    { title: "Unit Test 3 — Middle Wing", date: "12 Jan 2027", classes: "Grades 6–8" },
    { title: "Pre-Board Practical Review", date: "15 Jan 2027", classes: "Grade 10" },
  ],
  admissions: {
    newEnquiries: 38,
    underReview: 19,
    approved: 14,
    pendingApplications: 11,
  },
  monthlyCollection: [
    { label: "Jul", value: 88 },
    { label: "Aug", value: 76 },
    { label: "Sep", value: 91 },
    { label: "Oct", value: 84 },
    { label: "Nov", value: 79 },
    { label: "Dec", value: 82 },
  ],
  recentPayments: [
    { receipt: "RCP-9041", grade: "Grade 8-A", amount: 24500, mode: "NEFT", status: "Verified" as const },
    { receipt: "RCP-9042", grade: "Grade 6-B", amount: 22000, mode: "UPI", status: "Pending" as const },
    { receipt: "RCP-9043", grade: "Grade 9-A", amount: 26500, mode: "Cheque", status: "Pending" as const },
  ],
  staffOverview: {
    teachingTotal: 44,
    teachingPresent: 42,
    nonTeachingTotal: 14,
    nonTeachingPresent: 13,
    pendingLeaveRequests: 3,
  },
  recentActivities: [
    { id: "act-1", time: "09:15 AM", category: "Academic" as const, text: "Morning attendance submitted by 25 of 27 class sections." },
    { id: "act-2", time: "08:50 AM", category: "Finance" as const, text: "Bank transfer batch (₹1,42,000) logged for verification." },
    { id: "act-3", time: "Yesterday", category: "Admissions" as const, text: "Office staff registered 3 new student enquiries for 2027–28." },
    { id: "act-4", time: "Yesterday", category: "Admin" as const, text: "Unit Test 3 schedule published across faculty, parent, and student portals." },
    { id: "act-5", time: "21 Dec", category: "Admin" as const, text: "New student profile (STU-2026-0718) completed registration." },
  ],
  pendingTasks: [
    { id: "APR-401", title: "Review 3 staff leave requests", module: "HR & Staff", href: "/principal/hr-staff", priority: "Medium" as const },
    { id: "APR-402", title: "Approve fee installment extension — Grade 6-B", module: "Approval Centre", href: "/principal/approvals", priority: "High" as const },
    { id: "APR-403", title: "Verify pending onboarding account (Neha Chatterjee)", module: "User & Role Management", href: "/principal/users", priority: "Medium" as const },
    { id: "APR-404", title: "Final sign-off on 3 Grade 1 admission seats", module: "Admissions", href: "/principal/admissions", priority: "High" as const },
  ],
};

export interface TeacherClassDetail {
  className: string;
  subject: string;
  studentsCount: number;
  attendanceToday: string;
  attendancePct: number;
  avgScore: number;
  role: "Class Teacher" | "Subject Teacher";
  room: string;
  pendingHomework: number;
  rosterPreview: { name: string; rollNo: string; attendance: string; avgScore: number }[];
}

export const TEACHER_DATA = {
  assignedClasses: [
    {
      className: "Grade 8-A",
      subject: "Mathematics",
      studentsCount: 32,
      attendanceToday: "30 / 32",
      attendancePct: 95.1,
      avgScore: 84,
      role: "Class Teacher",
      room: "Room 204",
      pendingHomework: 1,
      rosterPreview: [
        { name: "Aarav Sharma", rollNo: "14", attendance: "95.8%", avgScore: 89 },
        { name: "Dia Sen", rollNo: "07", attendance: "97.0%", avgScore: 91 },
        { name: "Karan Patel", rollNo: "18", attendance: "91.2%", avgScore: 76 },
        { name: "Meera Nair", rollNo: "21", attendance: "96.4%", avgScore: 87 },
      ],
    },
    {
      className: "Grade 8-B",
      subject: "Mathematics",
      studentsCount: 31,
      attendanceToday: "29 / 31",
      attendancePct: 93.5,
      avgScore: 79,
      role: "Subject Teacher",
      room: "Room 206",
      pendingHomework: 1,
      rosterPreview: [
        { name: "Riya Verma", rollNo: "04", attendance: "94.5%", avgScore: 82 },
        { name: "Siddharth Rao", rollNo: "12", attendance: "89.2%", avgScore: 71 },
        { name: "Tanvi Iyer", rollNo: "26", attendance: "96.0%", avgScore: 85 },
      ],
    },
    {
      className: "Grade 9-A",
      subject: "Applied Algebra",
      studentsCount: 30,
      attendanceToday: "Pending",
      attendancePct: 93.8,
      avgScore: 82,
      role: "Subject Teacher",
      room: "Room 301",
      pendingHomework: 1,
      rosterPreview: [
        { name: "Rohan Verma", rollNo: "22", attendance: "92.4%", avgScore: 78 },
        { name: "Aditi Joshi", rollNo: "02", attendance: "96.1%", avgScore: 88 },
        { name: "Varun Menon", rollNo: "19", attendance: "90.5%", avgScore: 74 },
      ],
    },
  ] as TeacherClassDetail[],
  assignedSubjects: ["Mathematics (Grade 8)", "Applied Algebra (Grade 9)"],
  timetable: [
    { period: "Period 1", time: "08:30 – 09:15", className: "Grade 8-A", subject: "Mathematics", room: "Room 204", status: "Completed" as const },
    { period: "Period 2", time: "09:20 – 10:05", className: "Grade 8-B", subject: "Mathematics", room: "Room 206", status: "Current" as const },
    { period: "Period 3", time: "10:25 – 11:10", className: "Grade 9-A", subject: "Applied Algebra", room: "Room 301", status: "Up Next" as const },
    { period: "Period 5", time: "12:00 – 12:45", className: "Grade 8-A", subject: "Remedial Practice", room: "Room 204", status: "Scheduled" as const },
    { period: "Period 7", time: "02:00 – 02:45", className: "Faculty Prep", subject: "Unit Test Paper Review", room: "Staff Room B", status: "Scheduled" as const },
  ],
  attendanceOverview: {
    markedToday: 2,
    totalClasses: 3,
    weeklyAvg: 94.1,
  },
  pendingAssignments: [
    { title: "Linear Equations Worksheet #4", className: "Grade 8-A", dueDate: "26 Dec 2026", submissions: "24 / 32" },
    { title: "Quadratic Factoring Practice", className: "Grade 9-A", dueDate: "28 Dec 2026", submissions: "18 / 30" },
    { title: "Data Handling Mini-Project", className: "Grade 8-B", dueDate: "04 Jan 2027", submissions: "11 / 31" },
  ],
  upcomingExams: [
    { subject: "Mathematics — Unit Test 3", className: "Grade 8-A / 8-B", date: "12 Jan 2027", status: "Paper Drafted" },
    { subject: "Applied Algebra Assessment", className: "Grade 9-A", date: "14 Jan 2027", status: "Syllabus Published" },
  ],
  examTasks: [
    { task: "Finalize Grade 8-A internal worksheet scores", due: "10 Jan 2027" },
    { task: "Submit answer key copy to Examination Cell", due: "09 Jan 2027" },
  ],
  performance: [
    { label: "Grade 8-A", value: 84 },
    { label: "Grade 8-B", value: 79 },
    { label: "Grade 9-A", value: 82 },
  ],
  authorizedStudents: [
    { name: "Aarav Sharma", id: "STU-2026-0814", className: "Grade 8-A", attendance: "95.8%", average: "89%", remark: "Consistent progress" },
    { name: "Rohan Verma", id: "STU-2026-0922", className: "Grade 9-A", attendance: "92.4%", average: "78%", remark: "Practice algebraic proofs" },
    { name: "Dia Sen", id: "STU-2026-0807", className: "Grade 8-A", attendance: "97.0%", average: "91%", remark: "Strong problem solving" },
    { name: "Siddharth Rao", id: "STU-2026-0812", className: "Grade 8-B", attendance: "89.2%", average: "71%", remark: "Needs revision check-in" },
  ],
};

export const OFFICE_DATA = {
  metrics: {
    totalEnquiries: 38,
    newApplications: 14,
    pendingApplications: 19,
    registeredStudents: 64,
    appointmentsToday: 6,
    pendingDocVerification: 9,
  },
  enquiries: [
    { id: "ENQ-2104", studentName: "Diya Krishnan", grade: "Grade 1", guardian: "S. Krishnan", source: "Walk-in", followUp: "Today, 04:00 PM", status: "New" as const },
    { id: "ENQ-2105", studentName: "Kabir Malhotra", grade: "Grade 4", guardian: "A. Malhotra", source: "Phone", followUp: "Tomorrow", status: "Follow-up" as const },
    { id: "ENQ-2106", studentName: "Meghna Joshi", grade: "Grade 7", guardian: "R. Joshi", source: "Website", followUp: "Pending docs", status: "Docs Pending" as const },
    { id: "ENQ-2107", studentName: "Ishaan Rao", grade: "Grade 2", guardian: "V. Rao", source: "Referral", followUp: "24 Dec, 11:00 AM", status: "Scheduled" as const },
  ],
  applications: [
    { id: "APP-3081", applicant: "Aryan Bhat", grade: "Grade 3", stage: "Pending Document Verification" as const, submitted: "21 Dec" },
    { id: "APP-3082", applicant: "Nisha Kulkarni", grade: "Grade 1", stage: "Awaiting Principal Approval" as const, submitted: "20 Dec" },
    { id: "APP-3083", applicant: "Reyansh Gupta", grade: "Grade 6", stage: "Submitted" as const, submitted: "22 Dec" },
  ],
  recentRegistrations: [
    { id: "STU-2026-0718", name: "Advait Kulkarni", grade: "Grade 7-B", status: "Complete" as const, note: "ID issued" },
    { id: "STU-2026-0309", name: "Saanvi Menon", grade: "Grade 3-A", status: "Incomplete" as const, note: "Address proof pending" },
    { id: "STU-2026-0115", name: "Vivaan Hegde", grade: "Grade 1-B", status: "Incomplete" as const, note: "Emergency phone missing" },
  ],
  appointments: [
    { time: "10:30 AM", visitor: "Mr. Vikram Singh", purpose: "Campus Tour — Grade 3", host: "Admissions Desk" },
    { time: "11:45 AM", visitor: "Mrs. Anjali Mehta", purpose: "Transfer Certificate Collection", host: "Records Office" },
    { time: "02:15 PM", visitor: "Mr. Suresh Hegde", purpose: "Principal Appointment", host: "Executive Office" },
  ],
  visitors: [
    { name: "Nikhil Bansal", purpose: "IT Hardware Inspection", checkIn: "09:10 AM", badge: "V-012" },
    { name: "Deepa Nair", purpose: "Document Verification", checkIn: "09:45 AM", badge: "V-014" },
    { name: "K. Subramanian", purpose: "Vendor Delivery (Library)", checkIn: "10:02 AM", badge: "V-015" },
  ],
  pendingTasks: [
    { task: "Verify birth certificate copies for 4 Grade 1 applicants", category: "Documentation", due: "Today" },
    { task: "Prepare bonafide certificates requested by Grade 9 parents", category: "Records", due: "Tomorrow" },
    { task: "Update emergency contact numbers for 3 transfer files", category: "Student Records", due: "26 Dec" },
  ],
  recentActivities: [
    { time: "09:50 AM", text: "Issued gate pass V-014 for document verification visitor." },
    { time: "09:15 AM", text: "Logged new admission enquiry ENQ-2104 (Grade 1)." },
    { time: "Yesterday", text: "Completed registration profile for STU-2026-0718." },
  ],
};

export const ACCOUNTANT_DATA = {
  metrics: {
    totalCollected: 12450000,
    totalTarget: 15100000,
    todayCollection: 142500,
    pendingFees: 1980000,
    overdueFees: 670000,
    verificationQueue: 11,
    expensesThisMonth: 1840000,
  },
  collectionTrend: [
    { label: "Jul", value: 88 },
    { label: "Aug", value: 76 },
    { label: "Sep", value: 91 },
    { label: "Oct", value: 84 },
    { label: "Nov", value: 79 },
    { label: "Dec", value: 82.4 },
  ],
  classWiseCollection: [
    { label: "Gr 1–3", value: 89 },
    { label: "Gr 4–5", value: 84 },
    { label: "Gr 6–7", value: 81 },
    { label: "Gr 8", value: 79 },
    { label: "Gr 9–10", value: 78 },
  ],
  outstandingList: [
    { ref: "STU-2026-0922", grade: "Grade 9-A", amount: 26500, dueDate: "15 Dec 2026", status: "Overdue" as const },
    { ref: "STU-2026-0714", grade: "Grade 7-B", amount: 22500, dueDate: "10 Dec 2026", status: "Overdue" as const },
    { ref: "STU-2026-0509", grade: "Grade 5-B", amount: 18500, dueDate: "05 Jan 2027", status: "Pending" as const },
    { ref: "STU-2026-0411", grade: "Grade 4-A", amount: 19500, dueDate: "08 Jan 2027", status: "Pending" as const },
  ],
  recentTransactions: [
    { receipt: "RCP-9041", studentRef: "STU-2026-0814", grade: "Grade 8-A", amount: 24500, mode: "NEFT", date: "22 Dec", status: "Verified" as const },
    { receipt: "RCP-9042", studentRef: "STU-2026-0612", grade: "Grade 6-B", amount: 22000, mode: "UPI", date: "22 Dec", status: "Pending" as const },
    { receipt: "RCP-9043", studentRef: "STU-2026-0922", grade: "Grade 9-A", amount: 26500, mode: "Cheque", date: "21 Dec", status: "Pending" as const },
    { receipt: "RCP-9044", studentRef: "STU-2026-0418", grade: "Grade 4-A", amount: 19500, mode: "Card", date: "20 Dec", status: "Verified" as const },
  ],
  expenseSummary: [
    { category: "Faculty & Staff Payroll", amount: 1290000, share: 70 },
    { category: "Utilities & Campus Maintenance", amount: 265000, share: 14 },
    { category: "Transport & Fuel", amount: 175000, share: 10 },
    { category: "Lab & Academic Supplies", amount: 110000, share: 6 },
  ],
  reportSummaries: [
    { title: "Monthly Collection Statement (Dec 2026)", status: "Ready for Review", href: "/accountant/reports" },
    { title: "Outstanding Dues Aging Report", status: "11 accounts overdue > 7 days", href: "/accountant/outstanding" },
    { title: "Operational Expense Summary", status: "₹18,40,000 logged MTD", href: "/accountant/expenses" },
  ],
};

export interface ParentChildSnapshot {
  studentId: string;
  fullName: string;
  gradeSection: string;
  rollNo: string;
  classTeacher: string;
  todayAttendance: "Present" | "Absent" | "Not Marked";
  attendancePct: number;
  monthlyAttendance: { month: string; pct: number; absences: number }[];
  absenceHistory: { date: string; reason: string; approved: boolean }[];
  termAverage: number;
  upcomingExamsCount: number;
  feeStatus: "Paid" | "Upcoming Due" | "Overdue";
  feeBalance: number;
  feeDueDate: string;
  paymentHistory: { receipt: string; term: string; amount: number; date: string; status: "Paid" }[];
  pendingHomework: { subject: string; title: string; due: string }[];
  completedHomework: { subject: string; title: string; submittedOn: string }[];
  upcomingExams: { subject: string; date: string; time: string }[];
  recentResults: { subject: string; assessment: string; score: string; grade: string }[];
  subjectProgress: { subject: string; score: number }[];
  teacherUpdates: { teacher: string; note: string; date: string }[];
  recentMessages: { from: string; text: string; date: string }[];
}

export const PARENT_CHILDREN_DATA: Record<string, ParentChildSnapshot> = {
  "usr-student-01": {
    studentId: "usr-student-01",
    fullName: "Aarav Sharma",
    gradeSection: "Grade 8-A",
    rollNo: "14",
    classTeacher: "Meera Iyer",
    todayAttendance: "Present",
    attendancePct: 95.8,
    monthlyAttendance: [
      { month: "Oct", pct: 95, absences: 1 },
      { month: "Nov", pct: 96, absences: 1 },
      { month: "Dec", pct: 96, absences: 0 },
    ],
    absenceHistory: [
      { date: "14 Nov 2026", reason: "Family function", approved: true },
      { date: "08 Oct 2026", reason: "Medical leave", approved: true },
    ],
    termAverage: 86.4,
    upcomingExamsCount: 3,
    feeStatus: "Paid",
    feeBalance: 0,
    feeDueDate: "Term 3 due 01 Apr 2027",
    paymentHistory: [
      { receipt: "RCP-9041", term: "Term 2 Tuition", amount: 24500, date: "22 Dec 2026", status: "Paid" },
      { receipt: "RCP-7102", term: "Term 1 Tuition", amount: 24500, date: "04 Aug 2026", status: "Paid" },
    ],
    pendingHomework: [
      { subject: "Mathematics", title: "Linear Equations Worksheet #4", due: "26 Dec 2026" },
      { subject: "Science", title: "Force & Pressure Lab Summary", due: "28 Dec 2026" },
    ],
    completedHomework: [
      { subject: "English", title: "Grammar Clauses Practice", submittedOn: "19 Dec 2026" },
      { subject: "Social Studies", title: "Industrial Revolution Timeline", submittedOn: "16 Dec 2026" },
    ],
    upcomingExams: [
      { subject: "Mathematics", date: "12 Jan 2027", time: "09:00 AM" },
      { subject: "Science", date: "14 Jan 2027", time: "09:00 AM" },
      { subject: "English", date: "18 Jan 2027", time: "09:00 AM" },
    ],
    recentResults: [
      { subject: "Mathematics", assessment: "Unit Test 2", score: "44 / 50", grade: "A" },
      { subject: "English", assessment: "Unit Test 2", score: "45 / 50", grade: "A+" },
    ],
    subjectProgress: [
      { subject: "Mathematics", score: 89 },
      { subject: "Science", score: 85 },
      { subject: "English", score: 88 },
      { subject: "Social Studies", score: 83 },
    ],
    teacherUpdates: [
      { teacher: "Meera Iyer", note: "Shows strong conceptual clarity in algebraic word problems.", date: "Yesterday" },
    ],
    recentMessages: [
      { from: "Meera Iyer (Class Teacher)", text: "Aarav performed well in the algebra diagnostic quiz.", date: "Yesterday" },
      { from: "Sports Department", text: "Inter-house football trials start next Tuesday.", date: "20 Dec" },
    ],
  },
  "usr-student-02": {
    studentId: "usr-student-02",
    fullName: "Ananya Sharma",
    gradeSection: "Grade 5-B",
    rollNo: "09",
    classTeacher: "Neha Chatterjee",
    todayAttendance: "Present",
    attendancePct: 97.2,
    monthlyAttendance: [
      { month: "Oct", pct: 98, absences: 0 },
      { month: "Nov", pct: 96, absences: 1 },
      { month: "Dec", pct: 98, absences: 0 },
    ],
    absenceHistory: [
      { date: "03 Nov 2026", reason: "Mild fever", approved: true },
    ],
    termAverage: 91.0,
    upcomingExamsCount: 2,
    feeStatus: "Upcoming Due",
    feeBalance: 18500,
    feeDueDate: "Due 05 Jan 2027",
    paymentHistory: [
      { receipt: "RCP-7105", term: "Term 1 Tuition", amount: 18500, date: "04 Aug 2026", status: "Paid" },
    ],
    pendingHomework: [
      { subject: "English", title: "Reading Comprehension Passage 6", due: "27 Dec 2026" },
      { subject: "EVS", title: "Renewable Energy Poster Draft", due: "30 Dec 2026" },
    ],
    completedHomework: [
      { subject: "Mathematics", title: "Fractions & Decimals Quiz Prep", submittedOn: "20 Dec 2026" },
    ],
    upcomingExams: [
      { subject: "English", date: "13 Jan 2027", time: "09:00 AM" },
      { subject: "Mathematics", date: "15 Jan 2027", time: "09:00 AM" },
    ],
    recentResults: [
      { subject: "English", assessment: "Unit Test 2", score: "47 / 50", grade: "A+" },
      { subject: "EVS", assessment: "Unit Test 2", score: "46 / 50", grade: "A+" },
    ],
    subjectProgress: [
      { subject: "English", score: 94 },
      { subject: "Mathematics", score: 88 },
      { subject: "EVS", score: 92 },
      { subject: "Hindi", score: 90 },
    ],
    teacherUpdates: [
      { teacher: "Neha Chatterjee", note: "Actively participates in reading circles and group projects.", date: "2 days ago" },
    ],
    recentMessages: [
      { from: "School Office", text: "Term 2 activity workbook issued to Grade 5-B students.", date: "2 days ago" },
    ],
  },
  "usr-student-03": {
    studentId: "usr-student-03",
    fullName: "Rohan Verma",
    gradeSection: "Grade 9-A",
    rollNo: "22",
    classTeacher: "Arjun Deshmukh",
    todayAttendance: "Present",
    attendancePct: 92.4,
    monthlyAttendance: [
      { month: "Oct", pct: 91, absences: 2 },
      { month: "Nov", pct: 93, absences: 1 },
      { month: "Dec", pct: 93, absences: 1 },
    ],
    absenceHistory: [
      { date: "09 Dec 2026", reason: "Medical appointment", approved: true },
      { date: "18 Oct 2026", reason: "Personal leave", approved: true },
    ],
    termAverage: 79.8,
    upcomingExamsCount: 3,
    feeStatus: "Overdue",
    feeBalance: 26500,
    feeDueDate: "Overdue since 15 Dec 2026",
    paymentHistory: [
      { receipt: "RCP-7098", term: "Term 1 Tuition", amount: 26500, date: "03 Aug 2026", status: "Paid" },
    ],
    pendingHomework: [
      { subject: "Applied Algebra", title: "Quadratic Factoring Practice", due: "28 Dec 2026" },
    ],
    completedHomework: [
      { subject: "Physics", title: "Optics Numericals Sheet #2", submittedOn: "18 Dec 2026" },
    ],
    upcomingExams: [
      { subject: "Physics", date: "12 Jan 2027", time: "09:00 AM" },
      { subject: "Applied Algebra", date: "14 Jan 2027", time: "09:00 AM" },
    ],
    recentResults: [
      { subject: "Physics", assessment: "Unit Test 2", score: "41 / 50", grade: "A" },
      { subject: "Applied Algebra", assessment: "Unit Test 2", score: "39 / 50", grade: "B+" },
    ],
    subjectProgress: [
      { subject: "Physics", score: 82 },
      { subject: "Applied Algebra", score: 78 },
      { subject: "English", score: 81 },
      { subject: "Chemistry", score: 78 },
    ],
    teacherUpdates: [
      { teacher: "Arjun Deshmukh", note: "Encourage extra revision on optics numerical problems.", date: "Yesterday" },
    ],
    recentMessages: [
      { from: "Arjun Deshmukh", text: "Please encourage extra revision for optics numericals.", date: "Yesterday" },
    ],
  },
};

export const STUDENT_DATA = {
  timetable: [
    { period: "Period 1", time: "08:30 – 09:15", subject: "Mathematics", teacher: "Meera Iyer", room: "Room 204", status: "Completed" as const },
    { period: "Period 2", time: "09:20 – 10:05", subject: "English", teacher: "R. Kapoor", room: "Room 204", status: "Current" as const },
    { period: "Period 3", time: "10:25 – 11:10", subject: "Physics", teacher: "Arjun Deshmukh", room: "Science Lab 1", status: "Up Next" as const },
    { period: "Period 4", time: "11:15 – 12:00", subject: "Social Studies", teacher: "P. Nair", room: "Room 204", status: "Scheduled" as const },
    { period: "Period 5", time: "12:45 – 01:30", subject: "Computer Science", teacher: "V. Rao", room: "Lab 2", status: "Scheduled" as const },
  ],
  attendance: {
    percentage: 95.8,
    presentDays: 114,
    totalDays: 119,
    absentDays: 5,
    history: [
      { month: "October 2026", present: 21, total: 22, pct: 95 },
      { month: "November 2026", present: 20, total: 21, pct: 95 },
      { month: "December 2026", present: 16, total: 16, pct: 100 },
    ],
  },
  pendingAssignments: [
    { subject: "Mathematics", title: "Linear Equations Worksheet #4", due: "26 Dec 2026", status: "In Progress" as const },
    { subject: "Science", title: "Force & Pressure Lab Summary", due: "28 Dec 2026", status: "Pending" as const },
    { subject: "English", title: "Book Reflection Essay (500 words)", due: "05 Jan 2027", status: "Pending" as const },
  ],
  completedAssignments: [
    { subject: "English", title: "Grammar Clauses Practice", submittedOn: "19 Dec 2026", status: "Submitted" as const },
    { subject: "Social Studies", title: "Industrial Revolution Timeline", submittedOn: "16 Dec 2026", status: "Reviewed" as const },
  ],
  upcomingExams: [
    { subject: "Mathematics — Unit Test 3", date: "12 Jan 2027", room: "Hall A", time: "09:00 AM" },
    { subject: "Science — Unit Test 3", date: "14 Jan 2027", room: "Hall A", time: "09:00 AM" },
    { subject: "English — Unit Test 3", date: "18 Jan 2027", room: "Room 204", time: "09:00 AM" },
  ],
  recentResults: [
    { subject: "Mathematics", assessment: "Unit Test 2", score: "44 / 50", grade: "A" },
    { subject: "Science", assessment: "Unit Test 2", score: "42 / 50", grade: "A" },
    { subject: "English", assessment: "Unit Test 2", score: "45 / 50", grade: "A+" },
    { subject: "Social Studies", assessment: "Unit Test 2", score: "40 / 50", grade: "A" },
  ],
  learningResources: [
    {
      id: "res-1",
      title: "Linear Equations Concept Guide",
      subject: "Mathematics",
      type: "PDF Reference",
      uploadedBy: "Meera Iyer",
      summary: "Worked examples covering substitution, elimination, and word problems for Unit Test 3 revision.",
    },
    {
      id: "res-2",
      title: "Force & Pressure Illustrated Notes",
      subject: "Science",
      type: "Study Sheet",
      uploadedBy: "Arjun Deshmukh",
      summary: "Visual diagrams explaining atmospheric pressure, buoyancy, and contact vs. non-contact forces.",
    },
    {
      id: "res-3",
      title: "Essay Structuring Checklist",
      subject: "English",
      type: "Guide",
      uploadedBy: "R. Kapoor",
      summary: "Step-by-step rubric for drafting clear thesis statements, topic sentences, and reflections.",
    },
  ],
};
