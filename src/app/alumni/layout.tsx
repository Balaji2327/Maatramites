import type { Metadata } from "next";
import MemberSession from "@/components/MemberSession";

export const metadata: Metadata = {
  title: "Alumni Portal",
  robots: { index: false, follow: false },
};

export default function AlumniLayout({ children }: { children: React.ReactNode }) {
  return <MemberSession requiredRole="alumni">{children}</MemberSession>;
}
