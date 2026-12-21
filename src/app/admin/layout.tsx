"use client";

import { useEffect, useState, type ReactNode } from "react";
import PageLoader from "@/components/PageLoader";
import { adminApi, clearAdminToken, getAdminToken } from "@/management/lib/api";
import { getAuthToken, studentApi } from "@/lib/api";
import "./print.css";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [verified, setVerified] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (getAdminToken()) {
        const session = await adminApi.session();
        if (!active) return;
        if (session.success && session.role === "admin") {
          setVerified(true);
          return;
        }
        if (session.status !== 401 && session.status !== 403) {
          setFailed(true);
          return;
        }
        clearAdminToken();
      }
      if (getAuthToken()) {
        const member = await studentApi.memberSession();
        if (!active) return;
        if (member.success && (member.memberRole === "student" || member.memberRole === "alumni")) {
          window.location.replace(`/${member.memberRole}/dashboard`);
          return;
        }
      }
      const target = new URLSearchParams(window.location.search).get("applicantId");
      window.location.replace(target ? "/login?applicantId=" + encodeURIComponent(target) : "/login");
    }
    void verify();
    return () => { active = false; };
  }, []);

  if (failed) return <button onClick={() => window.location.reload()}>Could not verify your session. Try again</button>;
  return verified ? children : <PageLoader />;
}
