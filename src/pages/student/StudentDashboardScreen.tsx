"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  XMarkIcon,
  CheckIcon,
  CalendarDaysIcon,
  AcademicCapIcon,
  ChatBubbleLeftRightIcon,
  UserGroupIcon,
  PhoneIcon,
  CheckCircleIcon,
  PencilSquareIcon,
  ArrowRightIcon,
  MapPinIcon,
  ClockIcon,
  BuildingLibraryIcon,
  UserIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/outline";
import StudentSidebar from "../../components/StudentSidebar";
import { studentApi, getStoredUser, saveUser, postMediaUrl, eventBannerUrl, applicationDocumentUrl } from "../../lib/api";

function PdfAvatarCanvas({ url, onError }: { url: string; onError: () => void }) {
  const [imgSrc, setImgSrc] = useState<string>("");
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    let cancelled = false;
    setImgSrc("");

    async function loadPdfJs(): Promise<any> {
      const win = window as any;
      if (win.pdfjsLib) return win.pdfjsLib;
      await new Promise<void>((resolve, reject) => {
        const existing = document.querySelector('script[data-pdfjs="true"]') as HTMLScriptElement | null;
        if (existing) {
          existing.addEventListener("load", () => resolve(), { once: true });
          existing.addEventListener("error", () => reject(new Error("pdf.js failed")), { once: true });
          return;
        }
        const script = document.createElement("script");
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
        script.dataset.pdfjs = "true";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("pdf.js load failed"));
        document.head.appendChild(script);
      });
      if (!win.pdfjsLib) throw new Error("pdfjsLib missing");
      win.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      return win.pdfjsLib;
    }

    (async () => {
      try {
        const pdfjsLib = await loadPdfJs();
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data }).promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 2.0 });
        const offscreen = document.createElement("canvas");
        offscreen.width = viewport.width;
        offscreen.height = viewport.height;
        const ctx = offscreen.getContext("2d");
        if (!ctx) throw new Error("Canvas context unavailable");
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (!cancelled) {
          setImgSrc(offscreen.toDataURL("image/jpeg", 0.92));
        }
      } catch {
        if (!cancelled) onErrorRef.current();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!imgSrc) return null;
  return <img src={imgSrc} alt="Student photo" className="w-full h-full object-cover" />;
}

export default function StudentDashboardScreen() {
  const [user, setUser] = useState<any>(null);
  const [failedPhoto, setFailedPhoto] = useState(false);
  const [assignedApplicants, setAssignedApplicants] = useState<any[]>([]);
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [recentPosts, setRecentPosts] = useState<any[]>([]);
  const [hasLoadedEvents, setHasLoadedEvents] = useState(false);
  const [hasLoadedPosts, setHasLoadedPosts] = useState(false);
  const [anchorGroups, setAnchorGroups] = useState<any[]>([]);
  const [anchorMeets, setAnchorMeets] = useState<any[]>([]);
  const [selectedApplicant, setSelectedApplicant] = useState<any | null>(null);
  const [volunteerNote, setVolunteerNote] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState("");

  const studentName = user?.fullName || user?.name || "Scholar";
  const rollNumber = user?.rollNumber || user?.applicationNumber || "";
  const collegeName = user?.collegeName || user?.college || "";
  const degree = user?.degreeBranch || user?.degree || "";
  const currentYear = user?.currentYear || "";

  useEffect(() => {
    const stored = getStoredUser();
    const cleanEmail = String(stored?.email || "").trim().toLowerCase();
    const profileCacheKey = cleanEmail ? `maatram_scholar_profile_cache_${cleanEmail}` : "maatram_scholar_profile_cache";
    const assignedCacheKey = cleanEmail ? `maatram_assigned_apps_${cleanEmail}` : "maatram_assigned_apps";

    // Instant hydration at 0ms from cached scholar profile or stored login user
    let hydrated = false;
    try {
      const cachedProfile = localStorage.getItem(profileCacheKey);
      if (cachedProfile) {
        const parsed = JSON.parse(cachedProfile);
        if (parsed && typeof parsed === "object") {
          setUser(parsed);
          hydrated = true;
        }
      }
    } catch {}
    if (!hydrated && stored) {
      setUser(stored);
    }

    try {
      const cachedApps = localStorage.getItem(assignedCacheKey) || sessionStorage.getItem(assignedCacheKey);
      if (cachedApps) {
        const parsedApps = JSON.parse(cachedApps);
        if (Array.isArray(parsedApps)) setAssignedApplicants(parsedApps);
      }
    } catch {}

    try {
      const cachedEvents = sessionStorage.getItem("maatram_student_events_cache");
      if (cachedEvents) {
        const parsedEvents = JSON.parse(cachedEvents);
        if (Array.isArray(parsedEvents)) {
          setRecentEvents(
            parsedEvents.filter((e: any) => (e.volunteerAudience || e.volunteer_audience) !== "alumni").slice(0, 3)
          );
          setHasLoadedEvents(true);
        }
      }
    } catch {}

    try {
      const cachedPosts = sessionStorage.getItem("maatram_student_posts_cache");
      if (cachedPosts) {
        const parsedPosts = JSON.parse(cachedPosts);
        if (Array.isArray(parsedPosts)) {
          setRecentPosts(parsedPosts.slice(0, 3));
          setHasLoadedPosts(true);
        }
      }
    } catch {}

    // Background refresh from backend
    studentApi
      .getScholarProfile()
      .then((res) => {
        if (res.success && res.data?.values) {
          setUser(res.data.values);
          try {
            localStorage.setItem(profileCacheKey, JSON.stringify(res.data.values));
            if (stored) saveUser({ ...stored, ...res.data.values });
          } catch {}
        }
      })
      .catch(() => {});

    studentApi
      .getAssignedApplicants()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          const filtered = res.data.filter(
            (a: any) =>
              cleanEmail &&
              [a.tele_volunteer_email, a.physical_volunteer_email, a.panel_alumni_1_email, a.panel_alumni_2_email].some(
                (email) => String(email || "").trim().toLowerCase() === cleanEmail
              )
          );
          setAssignedApplicants(filtered);
          try {
            const serialized = JSON.stringify(filtered);
            localStorage.setItem(assignedCacheKey, serialized);
            sessionStorage.setItem(assignedCacheKey, serialized);
          } catch {}
        }
      })
      .catch(() => {});

    studentApi
      .getEvents()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          const studentEvents = res.data.filter((e: any) => (e.volunteer_audience || e.volunteerAudience) !== "alumni");
          setRecentEvents(studentEvents.slice(0, 3));
        }
      })
      .catch(() => {})
      .finally(() => setHasLoadedEvents(true));

    studentApi
      .getPosts()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          const posts = res.data.filter((p: any) => p.category !== "__SYSTEM_VOLUNTEER_REQUEST__");
          setRecentPosts(posts.slice(0, 3));
          try {
            sessionStorage.setItem("maatram_student_posts_cache", JSON.stringify(posts));
          } catch {}
        }
      })
      .catch(() => {})
      .finally(() => setHasLoadedPosts(true));

    studentApi
      .getStudentAnchorMeets()
      .then((res) => {
        if (res.success && res.data) {
          setAnchorGroups(res.data.groups || []);
          setAnchorMeets(res.data.meets || []);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveVolunteerSuggestion = async (id: string) => {
    if (!volunteerNote.trim()) return;
    try {
      setIsSavingNote(true);
      const res = await studentApi.updateVolunteerSuggestion(id, volunteerNote, studentName);
      if (res.success) {
        setSaveSuccessMessage("Volunteer verification note saved successfully!");
        setAssignedApplicants((prev) =>
          prev.map((app) =>
            app.id === id ? { ...app, volunteer_suggestion: volunteerNote, volunteer_name: studentName } : app
          )
        );
        setSelectedApplicant(null);
        setVolunteerNote("");
        setTimeout(() => setSaveSuccessMessage(""), 4000);
      }
    } catch (err) {
      console.error("Error saving volunteer suggestion:", err);
    } finally {
      setIsSavingNote(false);
    }
  };

  const verifiedCount = assignedApplicants.filter(
    (a) => a.volunteer_suggestion || a.physical_volunteer_suggestion
  ).length;
  const pendingCount = assignedApplicants.length - verifiedCount;
  const activeAnchorMeets = anchorMeets.filter((m) => {
    const endTs = Date.parse(m?.end_at || m?.start_at || "");
    return Number.isFinite(endTs) && endTs >= Date.now();
  });

  const rawStudentPhoto = user?.studentPhoto || user?.student_photo || user?.s3_student_photo_key || "";
  const studentPhotoUrl = rawStudentPhoto ? applicationDocumentUrl(String(rawStudentPhoto)) : "";
  const isPhotoPdf = /\.pdf(?:$|[?#])/i.test(studentPhotoUrl);
  const studentInitials = String(studentName || "S")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  useEffect(() => {
    setFailedPhoto(false);
  }, [studentPhotoUrl]);

  return (
    <div className="min-h-screen bg-black/[0.02] text-black font-primary flex">
      <StudentSidebar activeTab="dashboard" sectionRole="student" studentName={studentName} />

      <div className="flex-1 flex flex-col min-w-0">
        <main className="w-full px-4 sm:px-6 lg:px-10 py-8 space-y-8 flex-1">
          {/* 1. GRAND MAATRAM STUDENT IDENTITY & BENTO SNAPSHOT */}
          <section className="bg-white border border-black/15 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Left: Student Identity */}
              <div className="lg:col-span-7">
                <div className="flex items-center gap-4 sm:gap-5">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-brand/20 text-black flex items-center justify-center shrink-0 border-2 border-black/15 shadow-xs">
                    {studentPhotoUrl && !failedPhoto ? (
                      isPhotoPdf ? (
                        <PdfAvatarCanvas url={studentPhotoUrl} onError={() => setFailedPhoto(true)} />
                      ) : (
                        <img
                          src={studentPhotoUrl}
                          alt={studentName}
                          onError={() => setFailedPhoto(true)}
                          className="w-full h-full object-cover"
                        />
                      )
                    ) : studentInitials ? (
                      <span className="font-heading font-bold text-2xl sm:text-3xl tracking-tight text-black">
                        {studentInitials}
                      </span>
                    ) : (
                      <UserIcon className="w-10 h-10 sm:w-12 sm:h-12 text-black/45" />
                    )}
                  </div>
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-3 py-0.5 bg-brand text-black font-heading font-bold text-[11px] rounded-full uppercase tracking-wider">
                        Maatram Student
                      </span>
                      {rollNumber && (
                        <span className="text-xs font-mono font-bold text-black bg-black/5 px-2.5 py-0.5 rounded-full border border-black/15">
                          {rollNumber}
                        </span>
                      )}
                      {currentYear && (
                        <span className="text-xs font-semibold text-black/80 bg-black/5 px-2.5 py-0.5 rounded-full border border-black/15">
                          {currentYear}
                        </span>
                      )}
                    </div>
                    <h1 className="font-heading font-bold text-3xl sm:text-4xl text-black tracking-tight leading-tight">
                      {studentName}
                    </h1>
                    <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/[0.03] border border-black/10 text-xs sm:text-sm font-semibold text-black">
                        <BuildingLibraryIcon className="w-4 h-4 text-black/65 shrink-0" />
                        <span>{collegeName || "College not updated"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/[0.03] border border-black/10 text-xs sm:text-sm font-semibold text-black">
                        <AcademicCapIcon className="w-4 h-4 text-black/65 shrink-0" />
                        <span>{degree || "Department not updated"}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Bento Metric Tiles */}
              <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-brand/10 border border-brand/50 p-4 space-y-1">
                  <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-black/65">
                    Current CGPA
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-heading font-bold text-3xl text-black">
                      {user?.cgpa || "—"}
                    </span>
                    <span className="text-xs font-bold text-black/60">/ 10</span>
                  </div>
                  <p className="text-[11px] font-medium text-black/70">Cumulative grade</p>
                </div>

                <div className="rounded-xl bg-black/[0.03] border border-black/15 p-4 space-y-1">
                  <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-black/65">
                    Volunteering
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-heading font-bold text-3xl text-black">{verifiedCount}</span>
                    <span className="text-xs font-bold text-black/60">/ {assignedApplicants.length}</span>
                  </div>
                  <p className="text-[11px] font-medium text-black/70">
                    {pendingCount} pending task{pendingCount === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {saveSuccessMessage && (
            <div className="p-3 bg-brand/15 border border-brand/60 rounded-lg text-xs text-black font-bold flex items-center gap-2 animate-in fade-in">
              <CheckCircleIcon className="w-4 h-4 text-black" />
              <span>{saveSuccessMessage}</span>
            </div>
          )}

          {/* ANCHOR MENTORSHIP GROUPS & MONTHLY MEETS (compact strip, active/upcoming only) */}
          {activeAnchorMeets.length > 0 && (
            <section className="bg-white border border-black/15 rounded-xl px-5 py-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <VideoCameraIcon className="w-4 h-4 text-brand shrink-0" />
                  <h2 className="font-heading font-bold text-sm text-black">
                    Anchor Mentorship & Monthly Meets
                  </h2>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand/15 border border-brand/60 text-black">
                  {activeAnchorMeets.length} Upcoming
                </span>
              </div>

              <div className="divide-y divide-black/10 border-t border-black/10">
                {activeAnchorMeets.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 pt-2.5 pb-1"
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0 text-xs">
                      <span className="px-2 py-0.5 rounded bg-brand text-black text-[10px] font-heading font-bold uppercase shrink-0">
                        {m.group_name || "Anchor Group"}
                      </span>
                      <span className="font-heading font-bold text-sm text-black truncate">
                        {m.title}
                      </span>
                      <span className="text-black/65">
                        Anchor: <strong className="text-black">{m.anchor_name}</strong>
                      </span>
                      <span className="text-[11px] font-mono text-black/65">
                        {new Date(m.start_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} –{" "}
                        {new Date(m.end_at).toLocaleTimeString("en-IN", { timeStyle: "short" })}
                      </span>
                    </div>
                    <a
                      href={m.meet_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md bg-black text-brand text-xs font-heading font-bold hover:bg-black/90 transition"
                    >
                      <VideoCameraIcon className="w-3.5 h-3.5" />
                      <span>Join Meet</span>
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. VOLUNTEER VERIFICATION QUEUE (Shown when student has assigned tasks) */}
          {assignedApplicants.length > 0 && (
            <section className="bg-white border border-black/15 rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-black/15">
                <div className="flex items-center gap-2">
                  <h2 className="font-heading font-bold text-base text-black uppercase tracking-tight">
                    Volunteer Verification Queue
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-md bg-brand/15 text-black border border-brand/60 font-mono font-bold text-[10px]">
                    {assignedApplicants.length} Assigned
                  </span>
                </div>
                <Link href="/student/volunteer" className="text-xs font-bold text-black hover:underline flex items-center gap-1">
                  <span>Open Volunteer Portal</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {assignedApplicants.slice(0, 6).map((app) => (
                  <div
                    key={app.id}
                    className="p-4 rounded-lg border border-black/15 bg-black/[0.02] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] font-bold text-black/65 uppercase">
                          {app.application_number || "MF-2025-APP"}
                        </span>
                        <h4 className="font-heading font-bold text-sm text-black">
                          {app.full_name || "Applicant"}
                        </h4>
                        <p className="text-[11px] text-black/65">
                          {app.district || "Tamil Nadu"}
                        </p>
                      </div>
                      {app.volunteer_suggestion ? (
                        <span className="px-2 py-0.5 bg-black/5 text-black border border-black/15 rounded-md text-[10px] font-bold shrink-0">
                          <CheckIcon className="inline-block h-[1em] w-[1em] mr-0.5" /> Verified
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-brand/15 text-black border border-brand/60 rounded-md text-[10px] font-bold shrink-0">
                          Pending
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-black bg-white p-2.5 rounded-md border border-black/10 flex items-center justify-between">
                      <span className="text-black/65">Phone:</span>
                      <a href={`tel:${app.mobile_number || ""}`} className="font-bold text-black flex items-center gap-1">
                        <PhoneIcon className="w-3.5 h-3.5" />
                        <span>{app.mobile_number || "—"}</span>
                      </a>
                    </div>

                    {!app.volunteer_suggestion && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedApplicant(app);
                          setVolunteerNote("");
                        }}
                        className="w-full py-2 bg-black text-white rounded-md text-xs font-heading font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PencilSquareIcon className="w-4 h-4" />
                        <span>Enter Remarks</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 4. RECENT VOLUNTEERING EVENTS GRID */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDaysIcon className="w-5 h-5 text-black stroke-[2]" />
                <h2 className="font-heading font-bold text-lg text-black tracking-tight">
                  Recent Volunteering Events
                </h2>
              </div>
              <Link
                href="/student/events"
                className="text-xs font-bold text-black hover:underline flex items-center gap-1"
              >
                <span>View All Events</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!hasLoadedEvents && recentEvents.length === 0 ? (
              <div className="bg-white border border-black/15 rounded-xl p-8 text-center text-xs text-black/65">
                <div className="w-6 h-6 mx-auto mb-2 rounded-full border-2 border-black/15 border-t-black animate-spin" />
                <p className="font-semibold text-black">Loading events...</p>
              </div>
            ) : recentEvents.length === 0 ? (
              <div className="bg-white border border-black/15 rounded-xl p-8 text-center text-xs text-black/65">
                No volunteering events posted yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recentEvents.map((ev) => {
                  const banner = ev.image_url || ev.imageUrl ? eventBannerUrl(ev.image_url || ev.imageUrl) : "";
                  const isRemote = (ev.mode || "offline") === "remote";
                  return (
                    <Link
                      key={ev.id}
                      href="/student/events"
                      className="group bg-white border border-black/15 hover:border-black/40 rounded-xl overflow-hidden flex flex-col justify-between transition"
                    >
                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-brand/20 text-black border border-brand/60">
                            {isRemote ? "Remote" : "Offline"}
                          </span>
                          <span className="text-[11px] font-mono text-black/65">
                            {ev.event_date || ev.date || "Upcoming"}
                          </span>
                        </div>

                        <div className="flex items-start gap-3">
                          {banner && (
                            <img
                              src={banner}
                              alt={ev.title}
                              className="w-14 h-14 rounded-lg object-cover border border-black/10 shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <h3 className="font-heading font-bold text-base text-black line-clamp-2 group-hover:underline">
                              {ev.title}
                            </h3>
                            <p className="text-xs text-black/65 line-clamp-2 mt-1">
                              {ev.description}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="px-5 py-3 bg-black/[0.02] border-t border-black/10 flex items-center justify-between text-[11px] text-black/75">
                        <span className="inline-flex items-center gap-1 truncate max-w-[70%]">
                          {isRemote ? (
                            <ClockIcon className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <MapPinIcon className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate">
                            {isRemote ? ev.duration || "Online / Remote" : ev.location || "Chennai"}
                          </span>
                        </span>
                        <span className="font-bold text-black shrink-0">Open →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* 5. RECENT COMMUNITY POSTS GRID */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ChatBubbleLeftRightIcon className="w-5 h-5 text-black stroke-[2]" />
                <h2 className="font-heading font-bold text-lg text-black tracking-tight">
                  Recent Posts &amp; Announcements
                </h2>
              </div>
              <Link
                href="/student/posts"
                className="text-xs font-bold text-black hover:underline flex items-center gap-1"
              >
                <span>View All Posts</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!hasLoadedPosts && recentPosts.length === 0 ? (
              <div className="bg-white border border-black/15 rounded-xl p-8 text-center text-xs text-black/65">
                <div className="w-6 h-6 mx-auto mb-2 rounded-full border-2 border-black/15 border-t-black animate-spin" />
                <p className="font-semibold text-black">Loading posts...</p>
              </div>
            ) : recentPosts.length === 0 ? (
              <div className="bg-white border border-black/15 rounded-xl p-8 text-center text-xs text-black/65">
                No community posts published yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recentPosts.map((post) => {
                  const thumb = post.image_url ? postMediaUrl(post.image_url) : "";
                  return (
                    <Link
                      key={post.id}
                      href="/student/posts"
                      className="group bg-white border border-black/15 hover:border-black/40 rounded-xl overflow-hidden flex flex-col justify-between transition"
                    >
                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-black/5 text-black border border-black/15">
                            {post.category || "Announcement"}
                          </span>
                          <span className="text-[11px] font-mono text-black/60">
                            {post.created_at ? new Date(post.created_at).toLocaleDateString("en-GB") : ""}
                          </span>
                        </div>

                        {thumb && (
                          <img
                            src={thumb}
                            alt={post.title}
                            className="w-full h-32 rounded-lg object-cover border border-black/10"
                          />
                        )}

                        <div className="space-y-1">
                          <h3 className="font-heading font-bold text-base text-black line-clamp-2 group-hover:underline">
                            {post.title}
                          </h3>
                          <p className="text-xs text-black/70 line-clamp-3">
                            {post.content}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 py-3 bg-black/[0.02] border-t border-black/10 flex items-center justify-between text-[11px] text-black/75">
                        <span className="truncate">{post.author_name || "Maatram Foundation"}</span>
                        <span className="font-bold text-black shrink-0">Read →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Volunteer Remark Entry Modal */}
      {selectedApplicant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4  bg-black/45 backdrop-blur-sm !m-0 animate-in fade-in">
          <div className="w-full max-w-lg bg-white rounded-xl border border-black/15 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-black/15 pb-3">
              <div>
                <h3 className="font-heading font-bold text-base text-black">
                  Record Volunteer Feedback
                </h3>
                <p className="text-xs text-black/65">
                  Applicant: <span className="font-bold text-black">{selectedApplicant.full_name}</span> ({selectedApplicant.application_number})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
                className="text-black/65 hover:text-black font-bold text-sm"
              >
                <XMarkIcon className="inline-block h-[1em] w-[1em]" aria-label="Close" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-black/5 p-3 rounded-md border border-black/15 space-y-1">
                <p><strong>Mobile:</strong> {selectedApplicant.mobile_number || "—"}</p>
                <p><strong>Family Income:</strong> {selectedApplicant.family_annual_income || "—"}</p>
                <p><strong>Parents Occupation:</strong> {selectedApplicant.father_occupation || selectedApplicant.mother_occupation || "—"}</p>
              </div>

              <div>
                <label className="block text-black font-bold mb-1">
                  Telephonic Verification Notes &amp; Recommendation:
                </label>
                <textarea
                  value={volunteerNote}
                  onChange={(e) => setVolunteerNote(e.target.value)}
                  placeholder="Enter details from phone call..."
                  rows={4}
                  className="w-full p-3 bg-white border border-black/15 rounded-md focus:outline-none focus:ring-2 focus:ring-brand text-black font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
                className="px-4 py-2 border border-black/15 text-black text-xs font-bold rounded-md hover:bg-black/5"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingNote || !volunteerNote.trim()}
                onClick={() => handleSaveVolunteerSuggestion(selectedApplicant.id)}
                className="px-5 py-2 bg-brand hover:brightness-95 disabled:opacity-50 text-black text-xs font-bold rounded-md"
              >
                {isSavingNote ? "Saving..." : "Save Volunteer Suggestion"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
