import type { SchoolAgentConfig, SchoolAgentId } from "@/types/ai-integration";

/**
 * Registry of ONLY the seven selected existing agents from the custom AI agent framework.
 *
 * IMPORTANT:
 * - No new or duplicate agents are created here.
 * - `connectedTools` is intentionally empty until the existing custom framework's
 *   repository / API manifest is connected via AI_FRAMEWORK_BASE_URL.
 * - `moduleBindings` declares the school module boundaries prepared for those tools.
 * - Sensitive credentials, API keys, and system prompts are NEVER stored here.
 */
export const INITIAL_SCHOOL_AGENTS: SchoolAgentConfig[] = [
  {
    id: "zoya",
    name: "Zoya",
    title: "WhatsApp Automation Agent",
    shortDescription:
      "School communication assistant for parent messages, absence alerts, fee reminders, and announcements.",
    schoolResponsibilities: [
      "Student absence notifications",
      "Authorized parent communication",
      "Fee payment reminders",
      "Examination notifications",
      "School announcements & updates",
      "Parent-teacher meeting reminders",
    ],
    adminStatus: "active",
    connectionStatus: "awaiting_framework",
    connectedTools: [],
    moduleBindings: [
      { moduleName: "Attendance records", scopeNote: "Read absence events for authorized classes", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Student contact info", scopeNote: "Scoped strictly to authorized parent/class links", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Fee status", scopeNote: "Due/overdue flags for reminder drafts only", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "School announcements", scopeNote: "Official circulars require Principal approval", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Communication records", scopeNote: "Delivery history and audit trail", frameworkToolMapped: false, mappedToolId: null },
    ],
    roleAccess: {
      principal: { access: "full", scopeDescription: "Full school-wide communication and policy control." },
      teacher: { access: "limited", scopeDescription: "Parents of assigned classes and students only." },
      office: { access: "limited", scopeDescription: "Administrative notices and appointment reminders." },
      accountant: { access: "finance_communication", scopeDescription: "Authorized fee reminder and payment communication only." },
    },
    approvalPolicies: [
      {
        actionKey: "send_school_announcement",
        label: "Send school-wide official announcements",
        description: "Requires Principal review before dispatch.",
        requiresApproval: true,
      },
      {
        actionKey: "send_bulk_parent_message",
        label: "Send bulk parent communications",
        description: "Bulk outbound WhatsApp broadcasts require human approval.",
        requiresApproval: true,
      },
      {
        actionKey: "draft_individual_reminder",
        label: "Draft single parent or fee reminder",
        description: "Prepares draft text for manual review.",
        requiresApproval: false,
      },
    ],
    maxExecutionsPerHour: 30,
    lastExecutionAt: null,
    lastExecutionStatus: null,
  },
  {
    id: "ancy",
    name: "Ancy",
    title: "Frontline Voice Agent",
    shortDescription:
      "AI voice enquiry assistant for school timings, admissions information, and departmental enquiry routing.",
    schoolResponsibilities: [
      "Answer general school enquiries",
      "Provide admission-related information",
      "Answer school timing and operational questions",
      "Handle common parent enquiries",
      "Assist with routing enquiries to departments",
    ],
    adminStatus: "active",
    connectionStatus: "awaiting_framework",
    connectedTools: [],
    moduleBindings: [
      { moduleName: "School information", scopeNote: "Approved timings, calendar, and campus policies", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Admission information", scopeNote: "Public eligibility and intake schedule info", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "General enquiry queue", scopeNote: "Log and categorize caller requests", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Office contacts & appointments", scopeNote: "Route callers to correct desk/department", frameworkToolMapped: false, mappedToolId: null },
    ],
    roleAccess: {
      principal: { access: "full", scopeDescription: "Full voice enquiry oversight and routing policy control." },
      teacher: { access: "none", scopeDescription: "No access." },
      office: { access: "limited", scopeDescription: "Enquiry summaries, routing, and callback coordination." },
      accountant: { access: "none", scopeDescription: "No access." },
    },
    approvalPolicies: [
      {
        actionKey: "update_routing_script",
        label: "Modify official enquiry routing rules",
        description: "Requires Principal approval before updating live voice flows.",
        requiresApproval: true,
      },
      {
        actionKey: "query_enquiry_info",
        label: "Enquiry assistance & routing suggestion",
        description: "Read-only departmental guidance.",
        requiresApproval: false,
      },
    ],
    maxExecutionsPerHour: 40,
    lastExecutionAt: null,
    lastExecutionStatus: null,
  },
  {
    id: "nila",
    name: "Nila",
    title: "Front Desk Agent",
    shortDescription:
      "Front desk operations assistant for visitor logs, appointments, admission enquiries, and registration tasks.",
    schoolResponsibilities: [
      "Handle admission enquiries",
      "Organize visitor information",
      "Assist with appointment management",
      "Track administrative enquiries",
      "Organize front desk tasks",
      "Assist with student registration processes",
    ],
    adminStatus: "active",
    connectionStatus: "awaiting_framework",
    connectedTools: [],
    moduleBindings: [
      { moduleName: "Admission enquiries", scopeNote: "Intake and categorization support", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Student registration", scopeNote: "Checklist & missing document assistance", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Visitor records", scopeNote: "Front desk pass and host tracking", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Appointment information", scopeNote: "Daily schedule coordination", frameworkToolMapped: false, mappedToolId: null },
    ],
    roleAccess: {
      principal: { access: "full", scopeDescription: "Full administrative front desk oversight." },
      teacher: { access: "none", scopeDescription: "No access." },
      office: { access: "limited", scopeDescription: "Daily front desk, visitor, and appointment operations." },
      accountant: { access: "none", scopeDescription: "No access." },
    },
    approvalPolicies: [
      {
        actionKey: "modify_student_record",
        label: "Update registered student records",
        description: "Any student profile modification requires human approval.",
        requiresApproval: true,
      },
      {
        actionKey: "organize_front_desk",
        label: "Organize visitors, appointments, or tasks",
        description: "Read-only or draft scheduling assistance.",
        requiresApproval: false,
      },
    ],
    maxExecutionsPerHour: 30,
    lastExecutionAt: null,
    lastExecutionStatus: null,
  },
  {
    id: "mark",
    name: "Mark",
    title: "Business Lead Agent",
    shortDescription:
      "Admission lead assistant for tracking prospective enquiries, pending follow-ups, and pipeline summaries.",
    schoolResponsibilities: [
      "Track prospective student enquiries",
      "Organize admission leads",
      "Monitor enquiry status",
      "Identify pending follow-ups",
      "Prepare admission pipeline summaries",
      "Assist conversion tracking",
    ],
    adminStatus: "active",
    connectionStatus: "awaiting_framework",
    connectedTools: [],
    moduleBindings: [
      { moduleName: "Admission enquiries", scopeNote: "Read-only lead intake details", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Lead status", scopeNote: "Stage tracking from enquiry to application", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Follow-up records", scopeNote: "Identify overdue parent follow-ups", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Admission pipeline", scopeNote: "Summary conversion insights", frameworkToolMapped: false, mappedToolId: null },
    ],
    roleAccess: {
      principal: { access: "full", scopeDescription: "Full admission pipeline and conversion oversight." },
      teacher: { access: "none", scopeDescription: "No access." },
      office: { access: "limited", scopeDescription: "Enquiry tracking, follow-up lists, and pipeline summaries." },
      accountant: { access: "none", scopeDescription: "No access." },
    },
    approvalPolicies: [
      {
        actionKey: "bulk_lead_outreach",
        label: "Trigger bulk prospective parent outreach",
        description: "Requires Principal approval prior to sending.",
        requiresApproval: true,
      },
      {
        actionKey: "pipeline_summary",
        label: "Generate admission pipeline summary",
        description: "Read-only summary of current lead statuses.",
        requiresApproval: false,
      },
    ],
    maxExecutionsPerHour: 25,
    lastExecutionAt: null,
    lastExecutionStatus: null,
  },
  {
    id: "meera",
    name: "Meera",
    title: "Member Lifecycle Agent",
    shortDescription:
      "Student lifecycle assistant for registration progress, incomplete records, and academic progression tracking.",
    schoolResponsibilities: [
      "Track student admission status",
      "Monitor student registration progress",
      "Organize student lifecycle information",
      "Identify incomplete student records",
      "Assist with student progression tracking",
      "Prepare student lifecycle summaries",
    ],
    adminStatus: "active",
    connectionStatus: "awaiting_framework",
    connectedTools: [],
    moduleBindings: [
      { moduleName: "Student profiles", scopeNote: "Scoped by authenticated user role", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Registration status", scopeNote: "Highlight incomplete files and onboarding stages", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Academic progression", scopeNote: "Teachers scoped to assigned students only", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Lifecycle summaries", scopeNote: "Cohort progression and transition notes", frameworkToolMapped: false, mappedToolId: null },
    ],
    roleAccess: {
      principal: { access: "full", scopeDescription: "Full student lifecycle visibility across all grades." },
      teacher: { access: "limited", scopeDescription: "Assigned students and authorized academic info only." },
      office: { access: "limited", scopeDescription: "Administrative registration records and incomplete files." },
      accountant: { access: "none", scopeDescription: "No access." },
    },
    approvalPolicies: [
      {
        actionKey: "modify_student_record",
        label: "Make changes to student lifecycle records",
        description: "Requires authorized human approval before persisting changes.",
        requiresApproval: true,
      },
      {
        actionKey: "lifecycle_summary",
        label: "Prepare student lifecycle summary",
        description: "Read-only summary within caller's authorized scope.",
        requiresApproval: false,
      },
    ],
    maxExecutionsPerHour: 30,
    lastExecutionAt: null,
    lastExecutionStatus: null,
  },
  {
    id: "tara",
    name: "Tara",
    title: "Finance Agent",
    shortDescription:
      "School finance assistant for fee tracking, outstanding balances, discrepancy checks, and financial reports.",
    schoolResponsibilities: [
      "Student fee tracking",
      "Outstanding fee identification",
      "Fee collection summaries",
      "Payment status analysis",
      "Financial report preparation",
      "Payment discrepancy identification",
      "Fee reminder preparation",
    ],
    adminStatus: "active",
    connectionStatus: "awaiting_framework",
    connectedTools: [],
    moduleBindings: [
      { moduleName: "Fee records", scopeNote: "Read-only ledgers and installment schedules", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Payment information", scopeNote: "Receipt verification and mode analysis", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Outstanding balances", scopeNote: "Aging and overdue summaries", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Financial reports", scopeNote: "Structured collection and expense drafts", frameworkToolMapped: false, mappedToolId: null },
    ],
    roleAccess: {
      principal: { access: "full", scopeDescription: "Full financial oversight and adjustment approvals." },
      teacher: { access: "none", scopeDescription: "No access." },
      office: { access: "none", scopeDescription: "No access." },
      accountant: { access: "limited", scopeDescription: "Finance enquiries, reconciliation checks, and report preparation." },
    },
    approvalPolicies: [
      {
        actionKey: "financial_adjustment",
        label: "Perform financial adjustments or concessions",
        description: "Strictly requires Principal approval.",
        requiresApproval: true,
      },
      {
        actionKey: "issue_refund",
        label: "Issue fee refunds",
        description: "Strictly requires Principal approval.",
        requiresApproval: true,
      },
      {
        actionKey: "finance_report_draft",
        label: "Prepare fee analysis or collection summary",
        description: "Read-only report draft.",
        requiresApproval: false,
      },
    ],
    maxExecutionsPerHour: 25,
    lastExecutionAt: null,
    lastExecutionStatus: null,
  },
  {
    id: "amy",
    name: "Amy",
    title: "HR Agent",
    shortDescription:
      "School HR assistant for recruitment, staff onboarding, interview scheduling, leave tracking, and documentation.",
    schoolResponsibilities: [
      "Staff recruitment assistance",
      "Staff onboarding coordination",
      "Staff information organization",
      "Interview scheduling",
      "Staff leave information",
      "Staff documentation tracking",
      "HR summaries",
    ],
    adminStatus: "inactive",
    connectionStatus: "awaiting_framework",
    connectedTools: [],
    moduleBindings: [
      { moduleName: "Staff profiles", scopeNote: "Restricted to Principal & HR-authorized Office Staff", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Recruitment records", scopeNote: "Candidate screening & pipeline", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Onboarding records", scopeNote: "New hire checklists and policy acknowledgements", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Leave information", scopeNote: "Balances and pending requests", frameworkToolMapped: false, mappedToolId: null },
      { moduleName: "Staff documentation", scopeNote: "Compliance and credential tracking", frameworkToolMapped: false, mappedToolId: null },
    ],
    roleAccess: {
      principal: { access: "full", scopeDescription: "Full HR governance and administrative approvals." },
      teacher: { access: "none", scopeDescription: "No access." },
      office: { access: "hr_authorized_only", scopeDescription: "Only Office Staff accounts explicitly flagged as HR-authorized." },
      accountant: { access: "none", scopeDescription: "No access." },
    },
    approvalPolicies: [
      {
        actionKey: "hr_admin_decision",
        label: "Make HR-related administrative decisions",
        description: "Leave approvals, offers, and status actions require Principal approval.",
        requiresApproval: true,
      },
      {
        actionKey: "hr_summary",
        label: "Draft onboarding checklist or HR summary",
        description: "Read-only HR coordination draft.",
        requiresApproval: false,
      },
    ],
    maxExecutionsPerHour: 15,
    lastExecutionAt: null,
    lastExecutionStatus: null,
  },
];

export const AGENT_ID_LIST: readonly SchoolAgentId[] = INITIAL_SCHOOL_AGENTS.map(
  (a) => a.id
);

export function getAgentDisplayAccessLabel(
  access: SchoolAgentConfig["roleAccess"]["principal"]["access"]
): string {
  switch (access) {
    case "full":
      return "Full Access";
    case "limited":
      return "Limited";
    case "finance_communication":
      return "Finance Comms";
    case "hr_authorized_only":
      return "HR-Authorized Only";
    case "none":
      return "No Access";
  }
}
