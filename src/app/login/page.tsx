import type { Metadata } from "next";
import LoginScreen from "@/pages/LoginScreen";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to the Maatram Foundation Portal as a student, alumnus, or administrator.",
  alternates: { canonical: "/login" },
};

export default function LoginPage() {
  return <LoginScreen />;
}
