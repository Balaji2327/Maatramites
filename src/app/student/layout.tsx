import type { Metadata } from "next";
import MemberSession from "@/components/MemberSession";

export const metadata: Metadata = {
  title: "Student Dashboard",
  robots: { index: false, follow: false },
};

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <MemberSession requiredRole="student">{children}</MemberSession>;
}
