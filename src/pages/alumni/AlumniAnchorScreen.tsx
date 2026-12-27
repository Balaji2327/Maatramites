"use client";

import React, { useEffect, useLayoutEffect, useState } from "react";
import {
  AcademicCapIcon,
  BuildingLibraryIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  ClockIcon,
  PlusIcon,
  UserGroupIcon,
  VideoCameraIcon,
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  EyeIcon,
  CheckIcon,
} from "@heroicons/react/24/outline";
import StudentSidebar from "../../components/StudentSidebar";
import { applicationDocumentUrl, getStoredUser, studentApi } from "../../lib/api";

export default function AlumniAnchorScreen() {
  const [user, setUser] = useState<any>(null);
  const [anchorRequest, setAnchorRequest] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [meets, setMeets] = useState<any[]>([]);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Registration form
  const [regForm, setRegForm] = useState({
    alumni_name: "",
    alumni_phone: "",
    alumni_batch: "",
    alumni_company: "",
    motivation: "",
  });
  const [submittingReg, setSubmittingReg] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<"students" | "groups">("students");

  const selectWorkspaceTab = (tab: "students" | "groups") => {
    setActiveWorkspaceTab(tab);
    try {
      sessionStorage.setItem("maatram_anchor_workspace_tab", tab);
    } catch {}
  };
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [studentDetailTab, setStudentDetailTab] = useState<"academics" | "personal">("academics");
  const [selectedSem, setSelectedSem] = useState<number>(1);
  const [previewDoc, setPreviewDoc] = useState<{ url: string; title: string } | null>(null);
  const [previewImgFailed, setPreviewImgFailed] = useState(false);

  // Create group form
  const [groupName, setGroupName] = useState("");
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [studentDropdownEmail, setStudentDropdownEmail] = useState("");
  const [creatingGroup, setCreatingGroup] = useState(false);

  const getDefaultMeetWindow = () => {
    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const localDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const startTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const endTime = `${pad(oneHourLater.getHours())}:${pad(oneHourLater.getMinutes())}`;
    return {
      title: "Monthly Anchor Mentorship Meet",
      meet_month: now.toLocaleString("en-IN", { month: "long", year: "numeric" }),
      date: localDate,
      startTime,
      endTime,
      meetLink: "",
    };
  };

  // Create meet form per group
  const [meetModalGroupId, setMeetModalGroupId] = useState<string | null>(null);
  const [meetForm, setMeetForm] = useState(getDefaultMeetWindow);
  const [creatingMeet, setCreatingMeet] = useState(false);
  const [generatingMeetLink, setGeneratingMeetLink] = useState(false);

  const handleGenerateMeetLink = async (groupId: string, windowOverride?: ReturnType<typeof getDefaultMeetWindow>) => {
    const form = windowOverride || meetForm;
    setGeneratingMeetLink(true);
    setErrorMessage("");
    try {
      const start_at = new Date(`${form.date}T${form.startTime}:00`).toISOString();
      const end_at = new Date(`${form.date}T${form.endTime}:00`).toISOString();
      const res = await studentApi.generateAnchorMeetLink({
        group_id: groupId,
        title: form.title,
        start_at,
        end_at,
      });
      if (res.success && res.data?.meetLink) {
        setMeetForm((prev) => ({ ...prev, meetLink: res.data.meetLink }));
      } else if (res.message) {
        setErrorMessage(res.message);
      }
    } finally {
      setGeneratingMeetLink(false);
    }
  };

  // Post-meeting discussion notes
  const [discussionDrafts, setDiscussionDrafts] = useState<Record<string, string>>({});
  const [savingDiscussionId, setSavingDiscussionId] = useState<string | null>(null);

  const loadWorkspace = async (emailOverride?: string) => {
    const stored = getStoredUser();
    const cleanEmail = String(emailOverride || stored?.email || "").trim().toLowerCase();
    const cacheKey = cleanEmail ? `maatram_anchor_workspace_${cleanEmail}` : "maatram_anchor_workspace";

    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object" && parsed.request) {
          setAnchorRequest(parsed.request);
          setStudents(parsed.students || []);
          setGroups(parsed.groups || []);
          setMeets(parsed.meets || []);
        }
      }
    } catch {}

    try {
      const res = await studentApi.getMyAnchorWorkspace();
      if (res.success && res.data) {
        setAnchorRequest(res.data.request || null);
        setStudents(res.data.students || []);
        setGroups(res.data.groups || []);
        setMeets(res.data.meets || []);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(res.data));
        } catch {}
        const drafts: Record<string, string> = {};
        (res.data.meets || []).forEach((m: any) => {
          if (m.discussion_notes) drafts[m.id] = m.discussion_notes;
        });
        setDiscussionDrafts((prev) => ({ ...drafts, ...prev }));
      }
    } catch {}
  };

  useLayoutEffect(() => {
    try {
      const savedTab = sessionStorage.getItem("maatram_anchor_workspace_tab");
      if (savedTab === "students" || savedTab === "groups") {
        setActiveWorkspaceTab(savedTab);
      }
      const stored = getStoredUser();
      const cleanEmail = String(stored?.email || "").trim().toLowerCase();
      const cacheKey = cleanEmail ? `maatram_anchor_workspace_${cleanEmail}` : "maatram_anchor_workspace";
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object" && parsed.request) {
          setAnchorRequest(parsed.request);
          setStudents(parsed.students || []);
          setGroups(parsed.groups || []);
          setMeets(parsed.meets || []);
        }
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    const stored = getStoredUser();
    if (stored) {
      setUser(stored);
      setRegForm((prev) => ({
        ...prev,
        alumni_name: stored.full_name || stored.name || prev.alumni_name,
        alumni_phone: stored.phone || prev.alumni_phone,
        alumni_batch: stored.batch || prev.alumni_batch,
        alumni_company: stored.company || prev.alumni_company,
      }));
    }
    loadWorkspace(stored?.email);
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setSubmittingReg(true);
    try {
      const res = await studentApi.registerAsAnchor({
        ...regForm,
        alumni_email: user?.email,
      });
      if (res.success) {
        setStatusMessage("Anchor registration request submitted to Admin.");
        setIsRegisterModalOpen(false);
        if (res.data) {
          setAnchorRequest(res.data);
          try {
            const cleanEmail = String(user?.email || res.data?.alumni_email || "").trim().toLowerCase();
            const cacheKey = cleanEmail ? `maatram_anchor_workspace_${cleanEmail}` : "maatram_anchor_workspace";
            localStorage.setItem(cacheKey, JSON.stringify({ request: res.data, students: [], groups: [], meets: [] }));
          } catch {}
        }
        await loadWorkspace(user?.email);
      } else {
        setErrorMessage(res.message || "Failed to submit anchor request.");
      }
    } finally {
      setSubmittingReg(false);
    }
  };

  const toggleStudentSelection = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((item) => item !== email) : [...prev, email]
    );
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    if (!groupName.trim()) {
      setErrorMessage("Please enter a group or class name.");
      return;
    }
    if (selectedEmails.length === 0) {
      setErrorMessage("Please select at least one student from the dropdown/list.");
      return;
    }
    setCreatingGroup(true);
    try {
      const chosen = students.filter((s) => selectedEmails.includes(s.email));
      const res = await studentApi.createAnchorGroup({
        group_name: groupName.trim(),
        students: chosen,
      });
      if (res.success) {
        setStatusMessage(res.message || "Group created and students notified by email.");
        setGroupName("");
        setSelectedEmails([]);
        setStudentDropdownEmail("");
        setIsCreateGroupModalOpen(false);
        selectWorkspaceTab("groups");
        await loadWorkspace();
      } else {
        setErrorMessage(res.message || "Failed to create group.");
      }
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleCreateMeet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetModalGroupId) return;
    setErrorMessage("");
    setStatusMessage("");
    setCreatingMeet(true);
    try {
      const start_at = new Date(`${meetForm.date}T${meetForm.startTime}:00`).toISOString();
      const end_at = new Date(`${meetForm.date}T${meetForm.endTime}:00`).toISOString();
      const res = await studentApi.createAnchorMeet({
        group_id: meetModalGroupId,
        title: meetForm.title,
        meet_month: meetForm.meet_month,
        start_at,
        end_at,
        meet_link: meetForm.meetLink.trim() || undefined,
      });
      if (res.success) {
        setStatusMessage("Google Meet link generated, posted to group & student portal, and emailed to students.");
        setMeetModalGroupId(null);
        await loadWorkspace();
      } else {
        setErrorMessage(res.message || "Failed to schedule Anchor Meet.");
      }
    } finally {
      setCreatingMeet(false);
    }
  };

  const handleSaveDiscussion = async (meetId: string) => {
    const notes = String(discussionDrafts[meetId] || "").trim();
    if (!notes) {
      setErrorMessage("Please enter the discussion notes from the meeting.");
      return;
    }
    setErrorMessage("");
    setStatusMessage("");
    setSavingDiscussionId(meetId);
    try {
      const res = await studentApi.submitAnchorMeetDiscussion(meetId, notes);
      if (res.success) {
        setStatusMessage("Meeting discussion saved and visible to Admin.");
        await loadWorkspace();
      } else {
        setErrorMessage(res.message || "Failed to save discussion.");
      }
    } finally {
      setSavingDiscussionId(null);
    }
  };

  return (
    <div className="min-h-screen bg-black/[0.02] text-black font-primary flex">
      <StudentSidebar activeTab="anchor" sectionRole="alumni" />

      <div className="flex-1 flex flex-col min-w-0">
        <main className="w-full px-4 sm:px-6 lg:px-10 py-8 space-y-8 flex-1">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-heading font-bold text-2xl sm:text-3xl text-black tracking-tight">
                College Anchor Portal
              </h1>
              <p className="font-primary text-xs sm:text-sm text-black/70 mt-1">
                Mentor students from your assigned college, organize groups, and conduct mandatory monthly meets.
              </p>
            </div>
            {anchorRequest?.status === "assigned" && anchorRequest.assigned_college && (
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand text-black font-heading font-bold text-xs">
                <BuildingLibraryIcon className="w-4 h-4" />
                <span>
                  Assigned: {anchorRequest.assigned_college}
                  {anchorRequest.assigned_year ? ` (${anchorRequest.assigned_year})` : ""}
                </span>
              </span>
            )}
          </div>

          {statusMessage && (
            <div className="p-3.5 rounded-lg bg-brand/15 border border-brand text-xs font-bold text-black flex items-center gap-2">
              <CheckCircleIcon className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-700">
              {errorMessage}
            </div>
          )}

          {!hydrated ? null : !anchorRequest || anchorRequest.status === "rejected" ? (
            /* CASE 1: Centered Register as Anchor CTA Card */
            <div className="min-h-[55vh] flex items-center justify-center">
              <div className="max-w-md w-full bg-white border border-black/15 rounded-xl p-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-brand/20 text-black flex items-center justify-center mx-auto">
                  <AcademicCapIcon className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded bg-brand/20 text-black font-heading font-bold text-[11px] uppercase tracking-wider">
                    Alumni Mentorship
                  </span>
                  <h2 className="font-heading font-bold text-xl text-black">Become a College Anchor</h2>
                  <p className="text-xs text-black/65 leading-relaxed">
                    Guide scholars from an assigned college year, form mentorship groups, and host monthly Anchor Meets.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(true)}
                  className="px-6 py-2.5 bg-brand hover:brightness-95 text-black font-heading font-bold text-xs rounded-md border border-brand transition cursor-pointer"
                >
                  Register as Anchor
                </button>
              </div>
            </div>
          ) : anchorRequest.status === "pending" ? (
            /* CASE 2: Pending Admin Assignment */
            <div className="max-w-xl mx-auto bg-white border border-black/15 rounded-xl p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-brand/20 text-black flex items-center justify-center mx-auto">
                <ClockIcon className="w-6 h-6" />
              </div>
              <h2 className="font-heading font-bold text-lg text-black">Anchor Request Pending Approval</h2>
              <p className="text-xs text-black/65 leading-relaxed">
                Your request to register as an Anchor has been sent to the Maatram Admin. Once Admin assigns a college
                to you, all scholars from that college and group management tools will appear here.
              </p>
            </div>
          ) : (
            /* CASE 3: Assigned College Workspace */
            <div className="space-y-6">
              {/* Sub-tab Navigation + Corner Create Group Button */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => selectWorkspaceTab("students")}
                    className={`px-4 py-2 rounded-lg text-xs font-heading font-bold border transition cursor-pointer ${activeWorkspaceTab === "students"
                      ? "bg-brand text-black border-brand"
                      : "bg-white text-black border-black/15 hover:bg-black/5"
                      }`}
                  >
                    Assigned Students ({students.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => selectWorkspaceTab("groups")}
                    className={`px-4 py-2 rounded-lg text-xs font-heading font-bold border transition cursor-pointer ${activeWorkspaceTab === "groups"
                      ? "bg-brand text-black border-brand"
                      : "bg-white text-black border-black/15 hover:bg-black/5"
                      }`}
                  >
                    Groups & Monthly Meets ({groups.length})
                  </button>
                </div>

                {groups.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setIsCreateGroupModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-black text-brand text-xs font-heading font-bold hover:bg-black/90 transition cursor-pointer shrink-0"
                  >
                    <PlusIcon className="w-4 h-4" />
                    <span>Create Group</span>
                  </button>
                )}
              </div>

              {/* 1. Assigned College Students List */}
              {activeWorkspaceTab === "students" && (
                <section className="bg-white border border-black/15 rounded-xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-black/15">
                    <div>
                      <h2 className="font-heading font-bold text-base text-black flex items-center gap-2">
                        <AcademicCapIcon className="w-5 h-5 text-brand" />
                        <span>Assigned College Students ({students.length})</span>
                      </h2>
                      <p className="text-xs text-black/65 mt-0.5">
                        Scholars enrolled in {anchorRequest.assigned_college}
                        {anchorRequest.assigned_year ? ` (${anchorRequest.assigned_year})` : ""}.
                      </p>
                    </div>
                  </div>

                  {students.length === 0 ? (
                    <p className="text-xs text-black/65 py-6 text-center">
                      No students currently mapped to {anchorRequest.assigned_college}.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-black/15 bg-black/5 text-black/65 font-heading text-[11px] uppercase tracking-wider">
                            <th className="py-3 px-4">Student</th>
                            <th className="py-3 px-4">Roll / App No</th>
                            <th className="py-3 px-4">Degree & Year</th>
                            <th className="py-3 px-4">CGPA</th>
                            <th className="py-3 px-4">Contact</th>
                            <th className="py-3 px-4">District</th>
                            <th className="py-3 px-4">Anchor Group</th>
                            <th className="py-3 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/10">
                          {students.map((s) => {
                            const studentGroups = groups.filter(
                              (g) =>
                                Array.isArray(g.students) &&
                                g.students.some(
                                  (st: any) =>
                                    String(st?.email || "").trim().toLowerCase() ===
                                    String(s.email || "").trim().toLowerCase()
                                )
                            );
                            return (
                              <tr key={s.id} className="hover:bg-brand/10 transition">
                                <td className="py-3 px-4 font-bold text-black">{s.full_name}</td>
                                <td className="py-3 px-4 font-mono text-black/75">{s.roll_number || "—"}</td>
                                <td className="py-3 px-4 text-black">
                                  {s.degree || "—"} {s.year ? `(${s.year})` : ""}
                                </td>
                                <td className="py-3 px-4 font-mono font-bold text-black">{s.cgpa || "—"}</td>
                                <td className="py-3 px-4 text-black/75">
                                  <div>{s.email}</div>
                                  {s.phone && <div className="font-mono text-[11px]">{s.phone}</div>}
                                </td>
                                <td className="py-3 px-4 text-black/75">{s.district || "—"}</td>
                                <td className="py-3 px-4">
                                  {studentGroups.length > 0 ? (
                                    <div className="flex flex-wrap gap-1">
                                      {studentGroups.map((g) => (
                                        <span
                                          key={g.id}
                                          className="px-2 py-0.5 rounded-full bg-brand/20 border border-brand/50 text-[10px] font-heading font-bold text-black"
                                        >
                                          {g.group_name}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-black/50">Not grouped</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedStudent(s);
                                      setStudentDetailTab("academics");
                                      setSelectedSem(1);
                                    }}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/5 hover:bg-brand text-black font-heading font-bold text-xs transition cursor-pointer"
                                  >
                                    <EyeIcon className="w-3.5 h-3.5" />
                                    <span>View Details</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* 2. Created Groups, Anchor Meets & Post-Meeting Discussions */}
              {activeWorkspaceTab === "groups" && (
                <section className="space-y-4">
                  <h2 className="font-heading font-bold text-base text-black">
                    Your Anchor Groups & Monthly Meets ({groups.length})
                  </h2>

                  {groups.length === 0 ? (
                    <div className="bg-white border border-black/15 rounded-xl p-8 text-center text-xs text-black/65">
                      Create a group above to schedule your mandatory monthly Anchor Meet.
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {groups.map((grp) => {
                        const grpStudents = Array.isArray(grp.students) ? grp.students : [];
                        const grpMeets = meets.filter((m) => m.group_id === grp.id);
                        return (
                          <div key={grp.id} className="bg-white border border-black/15 rounded-xl p-6 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-black/15">
                              <div>
                                <h3 className="font-heading font-bold text-base text-black">{grp.group_name}</h3>
                                <p className="text-xs text-black/65">
                                  {grpStudents.length} Student(s) + Admin • {grp.college_name}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextWindow = getDefaultMeetWindow();
                                  setMeetForm(nextWindow);
                                  setMeetModalGroupId(grp.id);
                                  handleGenerateMeetLink(grp.id, nextWindow);
                                }}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-black text-brand text-xs font-heading font-bold hover:bg-black/90 transition cursor-pointer"
                              >
                                <VideoCameraIcon className="w-4 h-4" />
                                <span>Create Anchor Meet</span>
                              </button>
                            </div>

                            {/* Group Members Pills */}
                            <div className="flex flex-wrap gap-1.5">
                              <span className="px-2.5 py-1 rounded-full bg-brand/20 text-black text-[11px] font-bold">
                                Maatram Admin
                              </span>
                              {grpStudents.map((st: any) => (
                                <span
                                  key={st.email}
                                  className="px-2.5 py-1 rounded-full bg-black/5 border border-black/10 text-black text-[11px] font-semibold"
                                >
                                  {st.full_name}
                                </span>
                              ))}
                            </div>

                            {/* Inline Meet Scheduler for this group */}
                            {meetModalGroupId === grp.id && (
                              <form
                                onSubmit={handleCreateMeet}
                                className="p-4 rounded-lg bg-brand/10 border border-brand/60 space-y-3 text-xs"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-heading font-bold text-black">
                                    Schedule Monthly Anchor Meet (Auto-Generates Google Meet Link)
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setMeetModalGroupId(null)}
                                    className="text-black/65 hover:text-black font-bold cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                  <div className="sm:col-span-2">
                                    <label className="block font-bold mb-1">Meeting Title</label>
                                    <input
                                      required
                                      value={meetForm.title}
                                      onChange={(e) => setMeetForm({ ...meetForm, title: e.target.value })}
                                      className="w-full bg-white border border-black/15 rounded-md px-3 py-2"
                                    />
                                  </div>
                                  <div>
                                    <label className="block font-bold mb-1">Date</label>
                                    <input
                                      required
                                      type="date"
                                      value={meetForm.date}
                                      onChange={(e) => setMeetForm({ ...meetForm, date: e.target.value })}
                                      className="w-full bg-white border border-black/15 rounded-md px-3 py-2"
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="block font-bold mb-1">Start</label>
                                      <input
                                        required
                                        type="time"
                                        value={meetForm.startTime}
                                        onChange={(e) => setMeetForm({ ...meetForm, startTime: e.target.value })}
                                        className="w-full bg-white border border-black/15 rounded-md px-2 py-2"
                                      />
                                    </div>
                                    <div>
                                      <label className="block font-bold mb-1">End</label>
                                      <input
                                        required
                                        type="time"
                                        value={meetForm.endTime}
                                        onChange={(e) => setMeetForm({ ...meetForm, endTime: e.target.value })}
                                        className="w-full bg-white border border-black/15 rounded-md px-2 py-2"
                                      />
                                    </div>
                                  </div>
                                  <div className="sm:col-span-4">
                                    <label className="block font-bold mb-1">
                                      Google Meet Link
                                    </label>
                                    <div className="flex flex-col sm:flex-row gap-2">
                                      <input
                                        type="url"
                                        required
                                        value={meetForm.meetLink}
                                        onChange={(e) => setMeetForm({ ...meetForm, meetLink: e.target.value })}
                                        placeholder={generatingMeetLink ? "Generating Google Meet link..." : "https://meet.google.com/xxx-yyyy-zzz"}
                                        className="flex-1 bg-white border border-black/15 rounded-md px-3 py-2"
                                      />
                                      <button
                                        type="button"
                                        disabled={generatingMeetLink}
                                        onClick={() => handleGenerateMeetLink(grp.id)}
                                        className="px-3.5 py-2 rounded-md border border-black/20 bg-white hover:bg-black/5 text-black font-heading font-bold text-xs cursor-pointer disabled:opacity-50 shrink-0"
                                      >
                                        {generatingMeetLink ? "Generating..." : "Generate Link"}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="submit"
                                  disabled={creatingMeet}
                                  className="px-4 py-2 bg-black text-brand font-heading font-bold rounded-md cursor-pointer disabled:opacity-50"
                                >
                                  {creatingMeet ? "Generating Meet & Sending Emails..." : "Generate Meet Link & Post"}
                                </button>
                              </form>
                            )}

                            {/* Meets List + Discussion Field */}
                            {grpMeets.length > 0 && (
                              <div className="space-y-3 pt-2">
                                {grpMeets.map((m) => (
                                  <div
                                    key={m.id}
                                    className="p-4 rounded-lg border border-black/15 bg-black/[0.02] space-y-3"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                      <div>
                                        <h4 className="font-heading font-bold text-sm text-black">{m.title}</h4>
                                        <p className="text-xs text-black/65 flex items-center gap-1.5 mt-0.5">
                                          <CalendarDaysIcon className="w-3.5 h-3.5" />
                                          <span>
                                            {new Date(m.start_at).toLocaleString("en-IN", {
                                              dateStyle: "medium",
                                              timeStyle: "short",
                                            })}{" "}
                                            – {new Date(m.end_at).toLocaleTimeString("en-IN", { timeStyle: "short" })}
                                          </span>
                                        </p>
                                      </div>
                                      <a
                                        href={m.meet_link}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand text-black font-heading font-bold text-xs hover:brightness-95 transition"
                                      >
                                        <VideoCameraIcon className="w-4 h-4" />
                                        <span>Join Google Meet</span>
                                      </a>
                                    </div>

                                    {/* Post-Meeting Discussion Box */}
                                    <div className="pt-2 border-t border-black/10 space-y-2">
                                      <label className="text-xs font-heading font-bold text-black flex items-center gap-1.5">
                                        <ChatBubbleLeftRightIcon className="w-4 h-4 text-brand" />
                                        <span>Meeting Discussion Notes (Visible to Admin)</span>
                                      </label>
                                      <textarea
                                        rows={2}
                                        value={discussionDrafts[m.id] ?? m.discussion_notes ?? ""}
                                        onChange={(e) =>
                                          setDiscussionDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))
                                        }
                                        placeholder="Enter what was discussed during this monthly Anchor Meet..."
                                        className="w-full bg-white border border-black/15 rounded-md px-3 py-2 text-xs text-black"
                                      />
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] text-black/60">
                                          {m.discussion_submitted_at
                                            ? `Last saved: ${new Date(m.discussion_submitted_at).toLocaleString()}`
                                            : "Required after meeting completion"}
                                        </span>
                                        <button
                                          type="button"
                                          disabled={savingDiscussionId === m.id}
                                          onClick={() => handleSaveDiscussion(m.id)}
                                          className="px-4 py-1.5 rounded-md bg-black text-white hover:bg-black/90 text-xs font-heading font-bold cursor-pointer disabled:opacity-50"
                                        >
                                          {savingDiscussionId === m.id ? "Saving..." : "Submit Discussion"}
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Create Group / Class Popup Modal */}
      {isCreateGroupModalOpen && (
        <div
          className="fixed inset-0 z-50  bg-black/45 backdrop-blur-sm !m-0 flex items-center justify-center p-4"
          onClick={() => setIsCreateGroupModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full p-6 sm:p-7 shadow-sm space-y-5 max-h-[90vh] overflow-y-auto border border-black/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/15">
              <div>
                <h2 className="font-heading font-bold text-base text-black flex items-center gap-2">
                  <UserGroupIcon className="w-5 h-5 text-brand" />
                  <span>Create Group / Class</span>
                </h2>
                <p className="text-xs text-black/65 mt-0.5">
                  Select students from your college. Admin is automatically included in every group.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-brand/15 border border-brand/60 text-[11px] font-bold text-black">
                  Admin Auto-Included
                </span>
                <button
                  type="button"
                  onClick={() => setIsCreateGroupModalOpen(false)}
                  className="p-1.5 rounded-md text-black/65 hover:text-black hover:bg-black/5 cursor-pointer"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-heading font-bold text-black mb-1">Group / Class Name</label>
                  <input
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g., 1st Year CSE Mentorship Batch"
                    className="w-full bg-black/5 border border-black/15 rounded-md px-3 py-2 text-black"
                  />
                </div>
                <div>
                  <label className="block font-heading font-bold text-black mb-1">
                    Quick Add Student (Dropdown)
                  </label>
                  <select
                    value={studentDropdownEmail}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStudentDropdownEmail("");
                      if (val === "__ALL__") {
                        setSelectedEmails(students.map((s) => s.email).filter(Boolean));
                      } else if (val && !selectedEmails.includes(val)) {
                        setSelectedEmails((prev) => [...prev, val]);
                      }
                    }}
                    className="w-full bg-black/5 border border-black/15 rounded-md px-3 py-2 text-black"
                  >
                    <option value="">Choose a college student to add...</option>
                    {students.length > 0 && (
                      <option value="__ALL__">All Students ({students.length})</option>
                    )}
                    {students.map((s) => (
                      <option key={s.email} value={s.email}>
                        {s.full_name} ({s.degree || s.roll_number || s.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {students.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="block font-heading font-bold text-black">
                      Select Students ({selectedEmails.length} selected)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedEmails(students.map((s) => s.email).filter(Boolean))}
                        className="text-[11px] font-heading font-bold text-black hover:underline cursor-pointer"
                      >
                        Select All
                      </button>
                      {selectedEmails.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedEmails([])}
                          className="text-[11px] font-heading font-bold text-black/60 hover:text-black cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 bg-black/[0.02] border border-black/15 rounded-lg">
                    {students.map((s) => {
                      const checked = selectedEmails.includes(s.email);
                      return (
                        <label
                          key={s.email}
                          className={`flex items-center gap-2 p-2 rounded-md border cursor-pointer transition ${
                            checked ? "bg-brand/15 border-brand" : "bg-white border-black/10"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStudentSelection(s.email)}
                            className="accent-black"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-black truncate">{s.full_name}</p>
                            <p className="text-[10px] text-black/65 truncate">{s.email}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-black/15">
                <button
                  type="button"
                  onClick={() => setIsCreateGroupModalOpen(false)}
                  className="px-4 py-2 text-xs font-heading font-bold rounded-md border border-black/15 bg-white hover:bg-black/5 text-black cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingGroup}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-brand hover:brightness-95 text-black font-heading font-bold text-xs rounded-md border border-brand transition cursor-pointer disabled:opacity-50"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>{creatingGroup ? "Creating Group..." : "Done & Notify Students"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Register as Anchor Popup Modal */}
      {isRegisterModalOpen && (
        <div
          className="fixed inset-0 z-50  bg-black/45 backdrop-blur-sm !m-0 flex items-center justify-center p-4"
          onClick={() => setIsRegisterModalOpen(false)}
        >
          <form
            onSubmit={handleRegister}
            onClick={(e) => e.stopPropagation()}
            className="max-w-xl w-full bg-white border border-black/15 rounded-xl p-6 sm:p-7 space-y-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3 border-b border-black/15 pb-4">
              <div className="space-y-1">
                <span className="inline-block px-2.5 py-0.5 rounded bg-brand/20 text-black font-heading font-bold text-[11px] uppercase tracking-wider">
                  Alumni Mentorship
                </span>
                <h2 className="font-heading font-bold text-lg text-black">Register as a College Anchor</h2>
                <p className="text-xs text-black/65">
                  Submit your request to Admin. Once approved, Admin will assign a college and student year to you.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRegisterModalOpen(false)}
                className="p-1.5 rounded-md text-black/65 hover:text-black hover:bg-black/5 cursor-pointer"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-heading font-bold text-black mb-1">Full Name</label>
                <input
                  required
                  value={regForm.alumni_name}
                  onChange={(e) => setRegForm({ ...regForm, alumni_name: e.target.value })}
                  className="w-full bg-black/5 border border-black/15 rounded-md px-3 py-2 text-black"
                />
              </div>
              <div>
                <label className="block font-heading font-bold text-black mb-1">Phone Number</label>
                <input
                  value={regForm.alumni_phone}
                  onChange={(e) => setRegForm({ ...regForm, alumni_phone: e.target.value })}
                  placeholder="+91 ..."
                  className="w-full bg-black/5 border border-black/15 rounded-md px-3 py-2 text-black"
                />
              </div>
              <div>
                <label className="block font-heading font-bold text-black mb-1">Graduation Batch</label>
                <input
                  value={regForm.alumni_batch}
                  onChange={(e) => setRegForm({ ...regForm, alumni_batch: e.target.value })}
                  placeholder="e.g., 2022"
                  className="w-full bg-black/5 border border-black/15 rounded-md px-3 py-2 text-black"
                />
              </div>
              <div>
                <label className="block font-heading font-bold text-black mb-1">Current Company / Role</label>
                <input
                  value={regForm.alumni_company}
                  onChange={(e) => setRegForm({ ...regForm, alumni_company: e.target.value })}
                  placeholder="e.g., Zoho, Software Engineer"
                  className="w-full bg-black/5 border border-black/15 rounded-md px-3 py-2 text-black"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-heading font-bold text-black mb-1">Why do you want to be an Anchor?</label>
                <textarea
                  rows={3}
                  value={regForm.motivation}
                  onChange={(e) => setRegForm({ ...regForm, motivation: e.target.value })}
                  placeholder="Briefly share how you would like to guide scholars..."
                  className="w-full bg-black/5 border border-black/15 rounded-md px-3 py-2 text-black"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-black/15">
              <button
                type="button"
                onClick={() => setIsRegisterModalOpen(false)}
                className="px-4 py-2 text-xs font-heading font-bold rounded-md border border-black/15 bg-white hover:bg-black/5 text-black cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReg}
                className="px-5 py-2 bg-brand hover:brightness-95 text-black font-heading font-bold text-xs rounded-md border border-brand transition cursor-pointer disabled:opacity-50"
              >
                {submittingReg ? "Submitting..." : "Submit Anchor Registration"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Student Personal & Academic Details Modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50  bg-black/45 backdrop-blur-sm !m-0 flex items-center justify-center p-4"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="bg-white rounded-xl max-w-3xl w-full p-6 sm:p-7 shadow-sm space-y-5 max-h-[92vh] overflow-y-auto border border-black/15"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/15">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-lg bg-brand/15 text-black font-bold flex items-center justify-center text-base font-heading shrink-0">
                  {selectedStudent.full_name?.charAt(0) || "S"}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-heading font-bold text-lg text-black">{selectedStudent.full_name}</h3>
                    {selectedStudent.roll_number && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-black/5 text-black">
                        {selectedStudent.roll_number}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-black/65 font-mono mt-0.5">{selectedStudent.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-md text-black/65 hover:text-black hover:bg-black/5 cursor-pointer"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-tabs */}
            <div className="flex items-center p-1 bg-black/5 rounded-lg border border-black/15">
              <button
                type="button"
                onClick={() => setStudentDetailTab("academics")}
                className={`flex-1 py-2 text-center rounded-md font-heading font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 ${studentDetailTab === "academics"
                  ? "bg-white text-black border border-black/15"
                  : "text-black/75 hover:text-black"
                  }`}
              >
                <AcademicCapIcon className="w-4 h-4" />
                <span>Academic Marks & Semesters</span>
              </button>
              <button
                type="button"
                onClick={() => setStudentDetailTab("personal")}
                className={`flex-1 py-2 text-center rounded-md font-heading font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 ${studentDetailTab === "personal"
                  ? "bg-white text-black border border-black/15"
                  : "text-black/75 hover:text-black"
                  }`}
              >
                <EyeIcon className="w-4 h-4" />
                <span>Personal & Schooling Details</span>
              </button>
            </div>

            {studentDetailTab === "academics" ? (
              <div className="space-y-4 text-xs">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((semNum) => {
                    const recs = Array.isArray(selectedStudent.academic_records)
                      ? selectedStudent.academic_records
                      : [];
                    const hasData = recs.some((r: any) => r.sem === semNum && r.subjects && r.subjects.length > 0);
                    return (
                      <button
                        key={semNum}
                        type="button"
                        onClick={() => setSelectedSem(semNum)}
                        className={`px-3 py-1.5 rounded-md font-heading font-bold text-xs whitespace-nowrap transition cursor-pointer flex items-center gap-1 ${selectedSem === semNum
                          ? "bg-brand text-black border border-brand"
                          : hasData
                            ? "bg-brand/15 text-black border border-brand/60"
                            : "bg-black/5 text-black border border-black/15"
                          }`}
                      >
                        <span>Semester {semNum}</span>
                        {hasData && <CheckIcon className="inline-block h-[1em] w-[1em]" />}
                      </button>
                    );
                  })}
                </div>

                {(() => {
                  const recs = Array.isArray(selectedStudent.academic_records)
                    ? selectedStudent.academic_records
                    : [];
                  const semRec = recs.find((r: any) => r.sem === selectedSem);
                  const subjects = Array.isArray(semRec?.subjects) ? semRec.subjects : [];
                  return (
                    <>
                      <div className="p-3 bg-brand/15 border border-brand/60 rounded-lg flex items-center justify-between">
                        <div>
                          <span className="font-heading font-bold text-sm text-black">
                            Semester {selectedSem} Course Marks
                          </span>
                          <span className="text-[11px] text-black/65 block">
                            {subjects.length} Subjects recorded • GPA: {semRec?.gpa || "N/A"} • Overall CGPA:{" "}
                            {selectedStudent.cgpa || "N/A"}
                          </span>
                        </div>
                      </div>

                      <div className="border border-black/15 rounded-lg overflow-hidden bg-white">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-black/5 text-black font-heading text-[10px] uppercase tracking-wider border-b border-black/15">
                            <tr>
                              <th className="py-2.5 px-3 font-bold">Subject Code</th>
                              <th className="py-2.5 px-3 font-bold">Course Title</th>
                              <th className="py-2.5 px-3 font-bold text-center">CAT 1</th>
                              <th className="py-2.5 px-3 font-bold text-center">CAT 2</th>
                              <th className="py-2.5 px-3 font-bold text-center">Model</th>
                              <th className="py-2.5 px-3 font-bold text-center">End Sem</th>
                              <th className="py-2.5 px-3 font-bold text-center">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/15">
                            {subjects.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="py-8 text-center text-black/65">
                                  No subject marks recorded for Semester {selectedSem} yet.
                                </td>
                              </tr>
                            ) : (
                              subjects.map((sub: any) => (
                                <tr key={sub.id || sub.code} className="hover:bg-black/5">
                                  <td className="py-2.5 px-3 font-mono font-bold text-black">{sub.code}</td>
                                  <td className="py-2.5 px-3 text-black">{sub.name}</td>
                                  <td className="py-2.5 px-3 text-center font-mono">{sub.internal1 || "—"}</td>
                                  <td className="py-2.5 px-3 text-center font-mono">{sub.internal2 || "—"}</td>
                                  <td className="py-2.5 px-3 text-center font-mono">{sub.modelExam || "—"}</td>
                                  <td className="py-2.5 px-3 text-center font-bold text-black">{sub.semesterExam || "—"}</td>
                                  <td className="py-2.5 px-3 text-center">
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-brand/15 text-black border border-brand/60">
                                      {sub.status || "—"}
                                    </span>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : (
              (() => {
                const p = selectedStudent.profile || {};
                const sections: Record<string, string> = selectedStudent.profile_sections || {
                  "College and enrollment": "collegeName degreeBranch currentYear rollNumber attendance cgpa",
                  "Personal details": "applicationNumber fullName submittedAt dob gender bloodGroup mobileNumber altMobileNumber whatsappNumber email aadhaarNumber community nationality",
                  "Family and siblings": "fatherName fatherOccupation fatherAnnualIncome fatherEmploymentStatus motherName motherOccupation motherAnnualIncome motherEmploymentStatus annualIncome familyMembersCount familyType familySituation guardianName guardianRelation guardianOccupation guardianAnnualIncome siblingCount siblingsStudyingCount siblings",
                  "Residence": "permanentAddress currentAddress sameAsPermanent villageTown district state pincode residenceType rentAmount collegeDistance",
                  "Schooling": "tenthSchool tenthSchoolAddress tenthYear tenthBoard tenthSubjects tenthTotalMarks tenthMaxMarks tenthPercentage eleventhSchool eleventhSchoolAddress eleventhBoard eleventhStream eleventhPassYear eleventhSubjects eleventhTotalMarks eleventhMaxMarks eleventhPercentage twelfthSchool twelfthSchoolAddress twelfthYear twelfthBoard twelfthStream twelfthSubjects twelfthTotalMarks twelfthMaxMarks twelfthPercentage engineeringCutoff paramedicalCutoff mediumOfInstruction",
                  "Study preferences": "preferredDegree preferredBranch secondBranch preferredCourses preferredCollegeLocation preferredDistricts hostelRequired firstGraduate sevenPointFiveEligible careerGoal",
                  "Application documents": "studentPhoto document10thMarksheet document12thMarksheet documentAadhaarCard admissionDocument",
                };

                const hasFilled = (val: unknown): boolean => {
                  if (val === null || val === undefined) return false;
                  if (typeof val === "boolean") return true;
                  if (typeof val === "number") return Number.isFinite(val);
                  if (typeof val === "string") return val.trim() !== "";
                  if (Array.isArray(val)) return val.length > 0;
                  if (typeof val === "object") return Object.values(val).some(hasFilled);
                  return true;
                };

                const formatLabel = (key: string) => {
                  if (key === "sevenPointFiveEligible") return "7.5% Eligibility Criteria";
                  const text = key.replace(/^document/, "").replace(/([a-z0-9])([A-Z])/g, "$1 $2");
                  const formatted = text.charAt(0).toUpperCase() + text.slice(1);
                  return formatted.replace(/^Twelfth\b/i, "Twelth");
                };

                return (
                  <div className="space-y-4 text-xs">
                    {Object.entries(sections)
                      .filter(([secName]) => secName !== "Semester marksheets")
                      .map(([secName, keysStr]) => {
                        const visibleKeys = String(keysStr || "")
                          .split(" ")
                          .filter(Boolean)
                          .filter((k) => hasFilled(p[k]));
                        if (visibleKeys.length === 0) return null;

                        return (
                          <div key={secName} className="rounded-lg border border-black/15 bg-black/[0.02] p-4 space-y-3">
                            <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-black border-b border-black/10 pb-2">
                              {secName}
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {visibleKeys.map((key) => {
                                const val = p[key];
                                const isSubjects = /^(tenth|eleventh|twelfth)subjects$/i.test(key) && Array.isArray(val);

                                if (secName === "Application documents") {
                                  const url = typeof val === "string" ? applicationDocumentUrl(val) : "";
                                  if (!url) return null;
                                  return (
                                    <div key={key}>
                                      <span className="text-[11px] text-black/65 block mb-1">{formatLabel(key)}</span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setPreviewImgFailed(false);
                                          setPreviewDoc({ url, title: formatLabel(key) });
                                        }}
                                        className="px-3 py-1.5 rounded-md border border-black/15 bg-white hover:bg-black/5 font-heading font-bold text-xs text-black cursor-pointer"
                                      >
                                        Open document
                                      </button>
                                    </div>
                                  );
                                }

                                if (key === "siblings" && Array.isArray(val)) {
                                  return (
                                    <div key={key} className="sm:col-span-2 space-y-2">
                                      <span className="text-[11px] font-bold text-black/65 block">Siblings</span>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {val.map((sib: any, idx: number) => (
                                          <div key={idx} className="p-2.5 rounded-md border border-black/15 bg-white text-[11px] space-y-0.5">
                                            <div className="font-bold text-black">
                                              {sib?.name || "—"} {sib?.relationship ? `(${sib.relationship})` : ""}
                                            </div>
                                            <div className="text-black/70">
                                              {[sib?.age && `Age: ${sib.age}`, sib?.education, sib?.institution]
                                                .filter(Boolean)
                                                .join(" • ")}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                }

                                if (isSubjects) {
                                  return (
                                    <div key={key} className="sm:col-span-2 space-y-1.5">
                                      <span className="text-[11px] font-bold text-black/65 block">{formatLabel(key)}</span>
                                      <div className="overflow-x-auto rounded-md border border-black/15 bg-white">
                                        <table className="w-full text-left text-xs">
                                          <thead className="bg-black/5 text-[10px] uppercase tracking-wider text-black/70 border-b border-black/15">
                                            <tr>
                                              <th className="px-3 py-2 font-bold">Subject</th>
                                              <th className="px-3 py-2 font-bold text-right">Marks Obtained</th>
                                              <th className="px-3 py-2 font-bold text-right">Max Marks</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-black/10">
                                            {(val as any[]).map((item, idx) => (
                                              <tr key={idx}>
                                                <td className="px-3 py-1.5 font-semibold text-black">
                                                  {String(item?.subjectName ?? item?.name ?? item?.subject ?? "—")}
                                                </td>
                                                <td className="px-3 py-1.5 font-mono font-bold text-black text-right">
                                                  {String(item?.marksObtained ?? item?.marks ?? "—")}
                                                </td>
                                                <td className="px-3 py-1.5 font-mono text-black/75 text-right">
                                                  {String(item?.maxMarks ?? item?.max_marks ?? "—")}
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  );
                                }

                                const displayVal =
                                  typeof val === "boolean"
                                    ? val
                                      ? "Yes"
                                      : "No"
                                    : Array.isArray(val)
                                      ? val.join(", ")
                                      : String(val);

                                return (
                                  <div key={key}>
                                    <span className="text-[11px] text-black/65 block">{formatLabel(key)}</span>
                                    <span className="font-semibold text-black break-words">{displayVal}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                );
              })()
            )}

            <div className="flex justify-end pt-2 border-t border-black/15">
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-5 py-2 text-xs font-heading font-bold rounded-md bg-black text-white hover:bg-black/90 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[60]  bg-black/45 backdrop-blur-sm !m-0 flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-white rounded-xl border border-black/15 shadow-lg w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-black/15 flex items-center justify-between gap-3">
              <h3 className="font-heading font-bold text-sm text-black truncate">{previewDoc.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 text-black/65 hover:text-black hover:bg-black/5 rounded-md cursor-pointer"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-black/5 min-h-[320px]">
              {/\.pdf($|\?)/i.test(previewDoc.url) || previewImgFailed ? (
                <iframe title={previewDoc.title} src={previewDoc.url} className="w-full h-[70vh] rounded-md border border-black/15 bg-white" />
              ) : (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.title}
                  onError={() => setPreviewImgFailed(true)}
                  className="max-h-[72vh] w-auto object-contain rounded-md border border-black/15 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
