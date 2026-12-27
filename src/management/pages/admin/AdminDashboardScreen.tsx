"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowTopRightOnSquareIcon,
  BuildingLibraryIcon,
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  IdentificationIcon,
  MapPinIcon,
  QrCodeIcon,
  ShieldExclamationIcon,
  UserGroupIcon,
  UserPlusIcon,
  UsersIcon,
  VideoCameraIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  adminApi,
  getAdminCachedData,
  setAdminCachedData,
  type AdminOverview,
} from "../../lib/api";
import AdminSidebar from "../../components/AdminSidebar";
import SignOutModal from "../../components/SignOutModal";

function dateLabel(value: string | null | undefined) {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function dateTimeLabel(value: string | null | undefined) {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function initials(name: string | null | undefined) {
  const parts = String(name || "A").trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] || "A").toUpperCase() + (parts[1]?.[0] || "").toUpperCase();
}

export default function AdminDashboardScreen() {
  const [signOut, setSignOut] = useState(false);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // Inline 2FA QR modal state
  const [showQrModal, setShowQrModal] = useState(false);
  const [loadingQr, setLoadingQr] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [twoFactorSecret, setTwoFactorSecret] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [enabling2FA, setEnabling2FA] = useState(false);
  const [twoFaError, setTwoFaError] = useState("");
  const [twoFaSuccess, setTwoFaSuccess] = useState("");

  const open2FAModal = async () => {
    setTwoFaError("");
    setTwoFaSuccess("");
    setVerificationCode("");
    setShowQrModal(true);
    if (qrCodeUrl) return;
    setLoadingQr(true);
    const res = await adminApi.getProfile();
    setLoadingQr(false);
    if (res.success && res.data) {
      if (res.data.qrCodeUrl) setQrCodeUrl(res.data.qrCodeUrl);
      if (res.data.twoFactorSecret) setTwoFactorSecret(res.data.twoFactorSecret);
    } else {
      setTwoFaError(res.message || "Could not load 2FA QR code.");
    }
  };

  const handleConfirm2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationCode.length !== 6) {
      setTwoFaError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setEnabling2FA(true);
    setTwoFaError("");
    const res = await adminApi.toggle2FA({ enable: true, verificationCode });
    setEnabling2FA(false);
    if (res.success) {
      setTwoFaSuccess("2FA enabled successfully. Your account is now secured.");
      setData((prev) => {
        if (!prev) return prev;
        const next = { ...prev, security: { twoFactorEnabled: true } };
        setAdminCachedData("dashboard", next);
        return next;
      });
      setTimeout(() => setShowQrModal(false), 1200);
    } else {
      setTwoFaError(res.message || "Invalid verification code. Please try again.");
    }
  };

  useEffect(() => {
    const cached = getAdminCachedData<AdminOverview>("dashboard");
    if (cached) {
      setData(cached);
      setLoading(false);
    }

    const controller = new AbortController();
    adminApi.getDashboard(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setLoading(false);
      if (!result.success || !result.data || Object.values(result.data).every((v) => v === null)) {
        if (!cached) setFailed(true);
        return;
      }
      setData(result.data);
      setAdminCachedData("dashboard", result.data);
      setFailed(false);
    });
    return () => controller.abort();
  }, []);

  const applications = data?.applications;
  const directory = data?.directory;
  const studentsByYear = directory?.studentsByYear ?? [];
  const topApplications = applications?.recent.slice(0, 3) ?? [];
  const topDistricts = applications?.districts.slice(0, 3) ?? [];

  // Conditional sections — shown ONLY when matching records exist
  const upcomingMeets = data?.anchorMeetings?.upcoming ?? [];
  const alumniPosts = data?.posts?.alumniRecent ?? [];
  const newVolunteers = data?.volunteers?.recent ?? [];
  const newAnchorRequests = data?.anchors?.recentPending ?? [];
  const show2faReminder = data?.security != null && !data.security.twoFactorEnabled;

  const hasConditionalFeed =
    upcomingMeets.length > 0 ||
    alumniPosts.length > 0 ||
    newVolunteers.length > 0 ||
    newAnchorRequests.length > 0;

  const summaryItems = [
    {
      href: "/admin/applications",
      label: "Applications",
      value: applications?.total,
      sub: applications ? `${applications.submitted} submitted · ${applications.draft} draft` : undefined,
    },
    {
      href: "/admin/students",
      label: "Students",
      value: directory?.students,
      sub: studentsByYear.length ? `${studentsByYear.length} batch groups` : undefined,
    },
    {
      href: "/admin/alumni",
      label: "Alumni",
      value: directory?.alumni,
    },
    {
      href: "/admin/volunteers",
      label: "Volunteers",
      value: data?.volunteers?.total,
      sub: newVolunteers.length ? `${newVolunteers.length} new this week` : undefined,
    },
    {
      href: "/admin/colleges",
      label: "Colleges",
      value: directory?.colleges,
    },
    {
      href: "/admin/anchors",
      label: "Anchors",
      value: data?.anchors?.assigned,
      sub: newAnchorRequests.length ? `${newAnchorRequests.length} pending request${newAnchorRequests.length > 1 ? "s" : ""}` : undefined,
    },
  ];

  return (
    <div className="flex min-h-screen bg-white font-primary text-black">
      <AdminSidebar activeTab="dashboard" onSignOutClick={() => setSignOut(true)} />

      <main className="mx-auto min-w-0 max-w-[1440px] flex-1 space-y-6 px-4 pt-8 pb-24 sm:px-6 lg:px-10">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-black sm:text-3xl">
              Foundation overview
            </h1>
          </div>
          {show2faReminder && (
            <button
              type="button"
              onClick={() => void open2FAModal()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand bg-brand/20 px-3.5 py-2 text-xs font-bold text-black transition hover:bg-brand"
            >
              <ShieldExclamationIcon className="size-4" />
              Enable 2FA
            </button>
          )}
        </header>

        {failed && (
          <p role="alert" className="rounded-lg border border-brand/60 bg-brand/15 p-4 text-xs font-medium text-black">
            {data ? "Update failed. Showing previous results." : "Couldn’t load dashboard data."} Reload the page to try again.
          </p>
        )}

        {/* Clean Summary Strip (follows existing white / black / brand theme) */}
        <section
          aria-label="Foundation summary"
          className="overflow-x-auto rounded-xl border border-black/15 bg-white"
        >
          <div className="grid min-w-[680px] grid-cols-6 divide-x divide-black/10">
            {summaryItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between px-4 py-4 transition hover:bg-brand/10"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-black/65">
                  {item.label}
                </span>
                <strong className="mt-2 font-mono text-2xl font-bold text-black">
                  {item.value == null ? (loading ? "…" : "—") : item.value.toLocaleString("en-IN")}
                </strong>
                {item.sub && (
                  <span className="mt-1 text-[10px] text-black/65">{item.sub}</span>
                )}
              </Link>
            ))}
          </div>
        </section>

        {/* Conditional Live Updates (ONLY rendered when records actually exist) */}
        {hasConditionalFeed && (
          <div className="grid gap-5 md:grid-cols-2">
            {/* Anchor Meetings within the next 1 day (24 hours) */}
            {upcomingMeets.length > 0 && (
              <section className="rounded-xl border border-black/15 bg-white">
                <div className="flex items-center justify-between gap-2 border-b border-black/10 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-lg bg-brand/20 text-black">
                      <VideoCameraIcon className="size-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-bold text-black">
                        Anchor Meetings (Next 24 Hours)
                      </h2>
                      <p className="text-[11px] text-black/65">
                        {upcomingMeets.length} scheduled within 1 day
                      </p>
                    </div>
                  </div>
                  <Link href="/admin/anchors" className="text-xs font-bold text-black hover:underline">
                    View all
                  </Link>
                </div>
                <ul className="divide-y divide-black/10">
                  {upcomingMeets.map((meet) => (
                    <li key={meet.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-black">{meet.title}</p>
                        <p className="mt-0.5 text-xs text-black/65">
                          {[meet.college_name, meet.anchor_name, dateTimeLabel(meet.start_at)]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      {meet.meet_link && (
                        <a
                          href={meet.meet_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-black hover:brightness-95"
                        >
                          Join <ArrowTopRightOnSquareIcon className="size-3.5" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Alumni Posts (shown ONLY if alumni have posted) */}
            {alumniPosts.length > 0 && (
              <section className="rounded-xl border border-black/15 bg-white">
                <div className="flex items-center justify-between gap-2 border-b border-black/10 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-lg bg-brand/20 text-black">
                      <ChatBubbleLeftRightIcon className="size-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-bold text-black">Alumni Posts</h2>
                      <p className="text-[11px] text-black/65">Latest updates shared by alumni</p>
                    </div>
                  </div>
                  <Link href="/admin/posts" className="text-xs font-bold text-black hover:underline">
                    View all
                  </Link>
                </div>
                <ul className="divide-y divide-black/10">
                  {alumniPosts.map((post) => (
                    <li key={post.id} className="px-5 py-3.5">
                      <p className="truncate text-sm font-semibold text-black">{post.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-black/65">
                        {post.author_name && <span className="font-medium text-black">{post.author_name}</span>}
                        {post.category && (
                          <span className="rounded-md bg-black/5 px-2 py-0.5 text-[10px] font-bold text-black">
                            {post.category}
                          </span>
                        )}
                        <span>{dateLabel(post.created_at)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* New Volunteer Registrations (shown ONLY when newly registered volunteers exist) */}
            {newVolunteers.length > 0 && (
              <section className="rounded-xl border border-black/15 bg-white">
                <div className="flex items-center justify-between gap-2 border-b border-black/10 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-lg bg-brand/20 text-black">
                      <UserPlusIcon className="size-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-bold text-black">
                        New Volunteer Registrations
                      </h2>
                    </div>
                  </div>
                  <Link href="/admin/volunteers" className="text-xs font-bold text-black hover:underline">
                    Manage
                  </Link>
                </div>
                <ul className="divide-y divide-black/10">
                  {newVolunteers.map((vol) => (
                    <li key={vol.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-black">{vol.name}</p>
                        <p className="text-xs text-black/65">
                          {[vol.role, vol.baseDistrict, dateLabel(vol.registeredAt)]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md bg-brand/20 px-2 py-0.5 text-[11px] font-bold capitalize text-black">
                        {vol.role}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* New Anchor Requests (shown ONLY when pending anchor requests exist) */}
            {newAnchorRequests.length > 0 && (
              <section className="rounded-xl border border-black/15 bg-white">
                <div className="flex items-center justify-between gap-2 border-b border-black/10 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-lg bg-brand/20 text-black">
                      <IdentificationIcon className="size-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-sm font-bold text-black">
                        New Anchor Registrations
                      </h2>
                      <p className="text-[11px] text-black/65">
                        {newAnchorRequests.length} awaiting approval
                      </p>
                    </div>
                  </div>
                  <Link href="/admin/anchors" className="text-xs font-bold text-black hover:underline">
                    Review
                  </Link>
                </div>
                <ul className="divide-y divide-black/10">
                  {newAnchorRequests.map((req) => (
                    <li key={req.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-black">
                          {req.alumni_name || req.alumni_email}
                        </p>
                        <p className="text-xs text-black/65">
                          {[req.preferred_college, req.alumni_batch, dateLabel(req.created_at)]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md bg-brand/20 px-2 py-0.5 text-[11px] font-bold text-black">
                        Pending
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {/* Core Insights: Students Batch-wise + Top 3 Applications + Top 3 Districts */}
        <div className="grid items-start gap-5 lg:grid-cols-3">
          {/* Batch-wise Student Count (Year 1, Year 2, Year 3, Year 4...) */}
          <section className="rounded-xl border border-black/15 bg-white p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-bold text-black">Students by Batch / Year</h2>
              <Link href="/admin/students" className="text-xs font-bold text-black hover:underline">
                View all
              </Link>
            </div>
            {!studentsByYear.length ? (
              <p className="text-xs text-black/65">
                {loading ? "Loading batch counts…" : "No student records yet."}
              </p>
            ) : (
              <div className="space-y-3.5">
                {studentsByYear.map(([yearLabel, count]) => {
                  const total = directory?.students || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={yearLabel}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-semibold text-black">{yearLabel}</span>
                        <span className="font-mono text-black/65">
                          <strong className="text-black">{count.toLocaleString("en-IN")}</strong> ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-black/5">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Applications (Top 3 within last 1 week) */}
          <section className="rounded-xl border border-black/15 bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-black/10 p-5">
              <h2 className="font-heading text-base font-bold text-black">Recent Applications</h2>
              <Link href="/admin/applications" className="text-xs font-bold text-black hover:underline">
                View all
              </Link>
            </div>
            {!topApplications.length ? (
              <p className="p-5 text-xs text-black/65">
                {loading ? "Loading applications…" : "No recent applications."}
              </p>
            ) : (
              <ul className="divide-y divide-black/10">
                {topApplications.map((app) => (
                  <li key={app.id}>
                    <Link
                      href={{ pathname: "/admin/applications", query: { applicantId: app.id } }}
                      className="flex items-center justify-between gap-2 px-5 py-3.5 transition hover:bg-black/5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-black/5 font-heading text-xs font-bold text-black">
                          {initials(app.name || app.number)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-black">
                            {app.name || app.number || "Applicant"}
                          </p>
                          <p className="text-[11px] text-black/65">
                            {[app.number, dateLabel(app.createdAt)].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-black/5 px-2 py-0.5 text-[11px] font-medium capitalize text-black">
                        {(app.status || "pending").replaceAll("_", " ")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Top 3 Districts (Last 7 days) */}
          <section className="rounded-xl border border-black/15 bg-white p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <MapPinIcon className="size-4 text-black/65" />
                <h2 className="font-heading text-base font-bold text-black">Top 3 Districts</h2>
              </div>
            </div>
            {!topDistricts.length ? (
              <p className="text-xs text-black/65">
                {loading ? "Loading districts…" : "No district data yet."}
              </p>
            ) : (
              <div className="space-y-3.5">
                {topDistricts.map(([district, count], idx) => {
                  const total = applications?.weekTotal || applications?.total || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={district}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-semibold text-black">
                          <span className="grid size-5 place-items-center rounded-full bg-black text-[10px] font-bold text-white">
                            {idx + 1}
                          </span>
                          {district}
                        </span>
                        <span className="font-mono text-black/65">
                          <strong className="text-black">{count.toLocaleString("en-IN")}</strong> ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-black/5">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Pipeline Status + Recent Events + Quick Actions (fills dashboard cleanly with real data) */}
        <div className="grid items-start gap-5 lg:grid-cols-12">
          {/* Applications by Status */}
          <section className="rounded-xl border border-black/15 bg-white p-5 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-bold text-black">Admission Pipeline Status</h2>
              <Link href="/admin/applications" className="text-xs font-bold text-black hover:underline">
                Manage
              </Link>
            </div>
            {!applications?.statuses.length ? (
              <p className="text-xs text-black/65">
                {loading ? "Loading pipeline…" : "No applications submitted yet."}
              </p>
            ) : (
              <div className="space-y-3">
                {applications.statuses.map(([label, count]) => {
                  const total = applications.total || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={label}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                        <span className="capitalize text-black">{label.replaceAll("_", " ")}</span>
                        <span className="font-mono text-black/65">
                          <strong className="text-black">{count.toLocaleString("en-IN")}</strong> ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-black/5">
                        <div className="h-full rounded-full bg-black" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Events */}
          <section className="rounded-xl border border-black/15 bg-white lg:col-span-4">
            <div className="flex items-center justify-between gap-2 border-b border-black/10 p-5">
              <div className="flex items-center gap-2">
                <CalendarDaysIcon className="size-4 text-black/65" />
                <h2 className="font-heading text-base font-bold text-black">Recent Events</h2>
              </div>
              <Link href="/admin/events" className="text-xs font-bold text-black hover:underline">
                View all
              </Link>
            </div>
            {!data?.events?.recent.length ? (
              <p className="p-5 text-xs text-black/65">
                {loading ? "Loading events…" : "No events scheduled yet."}
              </p>
            ) : (
              <ul className="divide-y divide-black/10">
                {data.events.recent.slice(0, 3).map((ev) => (
                  <li key={ev.id} className="px-5 py-3.5">
                    <p className="truncate text-sm font-semibold text-black">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-black/65">
                      {[ev.event_date, ev.location].filter(Boolean).join(" · ") || dateLabel(ev.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Quick Shortcuts */}
          <section className="rounded-xl border border-black/15 bg-white p-5 lg:col-span-3">
            <h2 className="mb-3 font-heading text-base font-bold text-black">Quick Access</h2>
            <div className="grid grid-cols-1 gap-2 text-xs font-bold">
              {[
                { href: "/admin/applications", label: "Review Applications", icon: DocumentTextIcon },
                { href: "/admin/students", label: "Students Directory", icon: UsersIcon },
                { href: "/admin/volunteers", label: "Manage Volunteers", icon: UserGroupIcon },
                { href: "/admin/colleges", label: "Partner Colleges", icon: BuildingLibraryIcon },
                { href: "/admin/anchors", label: "Anchor Mentorship", icon: IdentificationIcon },
              ].map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center justify-between rounded-lg border border-black/10 px-3.5 py-2.5 text-black transition hover:border-brand hover:bg-brand/10"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="size-4 text-black/70" />
                    {label}
                  </span>
                  <ArrowRightIcon className="size-3.5 text-black/50" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      {/* Inline 2FA QR Setup Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center  bg-black/45 backdrop-blur-sm !m-0 p-4"
          onClick={() => !enabling2FA && setShowQrModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashboard-2fa-title"
            className="w-full max-w-md space-y-4 rounded-xl border border-black/15 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="dashboard-2fa-title" className="font-heading text-base font-bold text-black">
                Enable Two-Factor Authentication
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowQrModal(false)}
                className="cursor-pointer rounded-md p-1 text-black/65 hover:bg-black/5 hover:text-black"
              >
                <XMarkIcon className="size-5" />
              </button>
            </div>

            <p className="text-xs text-black/75">
              Scan this QR code with Google Authenticator or Microsoft Authenticator, then enter the 6-digit code below.
            </p>

            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-brand/60 bg-brand/15 p-5">
              <div className="flex size-44 items-center justify-center overflow-hidden rounded-lg border border-black/15 bg-white p-2">
                {loadingQr ? (
                  <p className="text-xs text-black/65">Loading QR…</p>
                ) : qrCodeUrl ? (
                  <img
                    src={qrCodeUrl}
                    alt="Authenticator QR Code"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="text-center">
                    <QrCodeIcon className="mx-auto mb-1 size-12 text-black/65 stroke-1" />
                    <p className="font-mono text-[10px] text-black/65">QR unavailable</p>
                  </div>
                )}
              </div>
              {twoFactorSecret && (
                <p className="mt-3 select-all rounded-lg border border-black/15 bg-white px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-black">
                  KEY: {twoFactorSecret}
                </p>
              )}
            </div>

            {twoFaError && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {twoFaError}
              </p>
            )}
            {twoFaSuccess && (
              <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                {twoFaSuccess}
              </p>
            )}

            <form onSubmit={handleConfirm2FA} className="space-y-3">
              <div>
                <label htmlFor="dashboard-2fa-code" className="mb-1 block text-xs font-bold text-black">
                  6-digit verification code
                </label>
                <input
                  id="dashboard-2fa-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="w-full rounded-md border border-black/15 py-2.5 text-center font-mono text-lg font-bold tracking-[0.5em] text-black focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={enabling2FA}
                  onClick={() => setShowQrModal(false)}
                  className="cursor-pointer rounded-md px-4 py-2 font-heading text-xs font-bold text-black hover:bg-black/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={enabling2FA || loadingQr}
                  className="cursor-pointer rounded-md bg-brand px-4 py-2 font-heading text-xs font-bold text-black hover:brightness-95 disabled:opacity-50"
                >
                  {enabling2FA ? "Verifying…" : "Verify & Enable"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SignOutModal
        isOpen={signOut}
        onClose={() => setSignOut(false)}
        title="Admin Sign Out"
        description="Are you sure you want to sign out of the Maatram Admin Portal?"
      />
    </div>
  );
}
