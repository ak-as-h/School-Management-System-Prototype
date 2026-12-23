import type { Metadata } from "next";
import { AuthProvider } from "@/context/auth-context";
import { AgentProvider } from "@/context/agent-context";
import { AcademicProvider } from "@/context/academic-context";
import { AttendanceProvider } from "@/context/attendance-context";
import { AdmissionsProvider } from "@/context/admissions-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oakridge International School — Management Portal",
  description:
    "Modular, role-based School Management System with Attendance Management, Zoya WhatsApp integration boundary, Student & Academic Management, and AI Agent Centre.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <AgentProvider>
            <AcademicProvider>
              <AttendanceProvider>
                <AdmissionsProvider>{children}</AdmissionsProvider>
              </AttendanceProvider>
            </AcademicProvider>
          </AgentProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
