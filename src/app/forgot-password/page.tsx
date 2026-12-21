import type { Metadata } from "next";
import ForgotPasswordScreen from "@/pages/ForgotPasswordScreen";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordScreen />;
}
