"use client";

import React, { useState } from "react";
import Link from "next/link";
import PortalAuthLayout from "../components/PortalAuthLayout";
import { useRouter } from "next/navigation";
import {
  AtSymbolIcon,
  LockClosedIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@heroicons/react/24/outline";
import { studentApi } from "../lib/api";

export default function ForgotPasswordScreen() {
  const router = useRouter();

  // Step 1: "email" (enter email to receive OTP)
  // Step 2: "reset" (enter OTP + new password)
  // Step 3: "success" (password updated in database)
  const [step, setStep] = useState<"email" | "reset" | "success">("email");

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [codeResent, setCodeResent] = useState(false);

  const otpInputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  // Step 1: Request 6-digit OTP to user's registered email
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setCodeResent(false);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      setErrorMessage("Please enter a valid registered email address.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await studentApi.forgotPasswordSendOtp({ email: cleanEmail });
      if (res.success) {
        setCodeResent(step === "reset");
        setOtp(["", "", "", "", "", ""]);
        setStep("reset");
        setTimeout(() => {
          otpInputRefs.current[0]?.focus();
        }, 150);
      } else {
        setErrorMessage(res.message || "Could not find an account with that email address.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Server error while requesting password reset OTP.");
    } finally {
      setIsLoading(false);
    }
  };

  // OTP inputs helper
  const handleOtpChange = (index: number, value: string) => {
    setErrorMessage("");
    const digitsOnly = value.replace(/\D/g, "");

    if (digitsOnly.length > 1) {
      const newOtp = [...otp];
      for (let i = 0; i < 6; i++) {
        newOtp[i] = digitsOnly[i] || "";
      }
      setOtp(newOtp);
      const nextFocus = Math.min(digitsOnly.length, 5);
      otpInputRefs.current[nextFocus]?.focus();
      return;
    }

    const singleDigit = digitsOnly.slice(-1);
    const newOtp = [...otp];
    newOtp[index] = singleDigit;
    setOtp(newOtp);

    if (singleDigit && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        otpInputRefs.current[index - 1]?.focus();
      }
    }
  };

  // Step 2: Verify OTP and save new password directly to Supabase Auth database
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    const enteredOtp = otp.join("").trim();
    if (enteredOtp.length !== 6) {
      setErrorMessage("Please enter the complete 6-digit verification code sent to your email.");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setErrorMessage("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("New password and confirm password do not match.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await studentApi.forgotPasswordReset({
        email: email.trim().toLowerCase(),
        otp: enteredOtp,
        newPassword,
        confirmPassword,
      });

      if (res.success) {
        setStep("success");
      } else {
        setErrorMessage(res.message || "Failed to reset password. Please check your verification code.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Server error while resetting password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PortalAuthLayout
      heading="Account recovery"
      description="Use your registered email to reset your Maatram portal password."
    >
      <h1 id="auth-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
        {step === "email" ? "Forgot password?" : step === "reset" ? "Reset password" : "Password updated"}
      </h1>
      <p role="status" className="mt-3 text-sm leading-relaxed text-black/75 [overflow-wrap:anywhere]">
        {step === "email" && "Enter your email ID to receive a six-digit verification code."}
        {step === "reset" && (codeResent
          ? `We sent a new code to ${email.trim()}. Enter it below.`
          : `Enter the code sent to ${email.trim()} and choose a new password.`)}
        {step === "success" && "You can now sign in with your new password."}
      </p>
      {errorMessage && (
        <div role="alert" className="mt-4 p-3 bg-brand/15 border border-brand/60 rounded-md text-center text-xs text-black font-medium animate-in fade-in">
          {errorMessage}
        </div>
      )}

      {/* STEP 1: Enter Registered Email */}
      {step === "email" && (
        <form onSubmit={handleRequestOtp} className="mt-6 space-y-4" autoComplete="off">
          <div>
            <label htmlFor="email" className="block text-sm font-semibold">
              Email ID
            </label>
            <div className="relative mt-1.5">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <AtSymbolIcon className="w-4 h-4 text-black/65" />
              </div>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                placeholder="Email ID"
                className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-4 py-3.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-brand hover:brightness-95 text-black font-heading font-bold text-sm sm:text-base py-3.5 px-6 rounded-lg flex items-center justify-center gap-2 shadow-sm hover:shadow-sm transition-all duration-200 cursor-pointer mt-5 border border-brand disabled:opacity-70"
          >
            <span>{isLoading ? "Sending Verification Code..." : "Send Verification Code"}</span>
            <ArrowRightIcon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
          </button>

          <div className="text-center pt-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </form>
      )}

      {/* STEP 2: Enter OTP & New Password */}
      {step === "reset" && (
        <form onSubmit={handleResetPassword} className="mt-6 space-y-4" autoComplete="off">
          {/* 6-digit OTP Inputs */}
          <div>
            <label className="block text-sm font-semibold text-center mb-2">
              6-Digit Verification Code
            </label>
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  aria-label={`Digit ${idx + 1}`}
                  ref={(el) => {
                    otpInputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className={`min-w-0 flex-1 h-12 sm:h-14 text-center font-heading font-bold text-xl sm:text-2xl rounded-md border-2 transition-all outline-none ${
                    digit
                      ? "border-brand bg-brand/15 text-black "
                      : "border-black/15 bg-black/5 text-black focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/20"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* New Password */}
          <div>
            <label htmlFor="newPassword" className="block text-sm font-semibold">
              New Password
            </label>
            <div className="relative mt-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <LockClosedIcon className="w-4 h-4 text-black/65" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                id="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="At least 6 characters"
                className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-10 py-3.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-black/65 hover:text-black cursor-pointer"
              >
                {showPassword ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-semibold">
              Confirm New Password
            </label>
            <div className="relative mt-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <LockClosedIcon className="w-4 h-4 text-black/65" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Re-enter new password"
                className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-4 py-3.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-brand hover:brightness-95 text-black font-heading font-bold text-sm sm:text-base py-3.5 px-6 rounded-lg flex items-center justify-center gap-2 shadow-sm hover:shadow-sm transition-all duration-200 cursor-pointer mt-5 border border-brand disabled:opacity-70"
          >
            <span>{isLoading ? "Saving..." : "Save New Password"}</span>
            <ArrowRightIcon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
          </button>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp(["", "", "", "", "", ""]);
                setErrorMessage("");
              }}
              className="text-xs font-semibold text-black hover:text-black transition flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              <span>Change email</span>
            </button>

            <button
              type="button"
              onClick={handleRequestOtp}
              disabled={isLoading}
              className="text-xs font-semibold text-black hover:text-black hover:underline transition cursor-pointer"
            >
              Resend code
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: Success Screen */}
      {step === "success" && (
        <div className="mt-6 space-y-5 animate-in fade-in text-center">
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="w-full bg-brand hover:brightness-95 text-black font-heading font-bold text-sm sm:text-base py-3.5 px-6 rounded-lg flex items-center justify-center gap-2 shadow-sm hover:shadow-sm transition-all duration-200 cursor-pointer border border-brand"
          >
            <span>Proceed to Sign In</span>
            <ArrowRightIcon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
          </button>
        </div>
      )}
    </PortalAuthLayout>
  );
}
