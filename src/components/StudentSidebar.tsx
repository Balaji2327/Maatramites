"use client";

import React, { useLayoutEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Squares2X2Icon,
  CalendarDaysIcon,
  AcademicCapIcon,
  ChatBubbleLeftRightIcon,
  Cog6ToothIcon,
  ArrowLeftOnRectangleIcon,
  UserGroupIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import AskMarkBot from "./AskMarkBot";
import SignOutModal from "./SignOutModal";

export type StudentNavTab =
  | "dashboard"
  | "events"
  | "academic"
  | "posts"
  | "volunteer"
  | "anchor"
  | "settings"
  | "network";

interface StudentSidebarProps {
  activeTab?: StudentNavTab;
  onTabChange?: (tab: StudentNavTab) => void;
  sectionRole?: "student" | "alumni";
  onSectionRoleChange?: (role: "student" | "alumni") => void;
  studentName?: string;
}

const SIDEBAR_STORAGE_KEY = "maatram_student_sidebar_expanded";
let clientHasHydrated = false;

export default function StudentSidebar({
  activeTab,
  onTabChange,
  sectionRole = "student",
}: StudentSidebarProps) {
  const pathname = usePathname();
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);
  const [hasMounted, setHasMounted] = useState(clientHasHydrated);
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    if (clientHasHydrated && typeof window !== "undefined") {
      try {
        return localStorage.getItem(SIDEBAR_STORAGE_KEY) !== "false";
      } catch {}
    }
    return true;
  });

  useLayoutEffect(() => {
    clientHasHydrated = true;
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "false") setIsExpanded(false);
    } catch {}
    const id = requestAnimationFrame(() => setHasMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const toggleSidebar = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
  };

  // Auto-detect role from URL if not explicitly provided
  const isAlumni = sectionRole === "alumni" || pathname?.startsWith("/alumni");

  // Auto-detect active tab from current URL pathname
  const currentTab: StudentNavTab = activeTab || (
    pathname?.includes("/settings")
      ? "settings"
      : pathname?.includes("/volunteer")
      ? "volunteer"
      : pathname?.includes("/anchor")
      ? "anchor"
      : pathname?.includes("/events")
      ? "events"
      : pathname?.includes("/academic")
      ? "academic"
      : pathname?.includes("/network")
      ? "network"
      : pathname?.includes("/posts")
      ? "posts"
      : pathname?.includes("/alumni-network") || pathname?.includes("/student/alumni")
      ? "network"
      : "dashboard"
  );

  // Student Section Navigation Items
  const studentNavItems = [
    {
      id: "dashboard" as StudentNavTab,
      label: "Dashboard",
      href: "/student/dashboard",
      icon: Squares2X2Icon,
    },
    {
      id: "academic" as StudentNavTab,
      label: "Academic",
      href: "/student/academic",
      icon: AcademicCapIcon,
    },
    {
      id: "events" as StudentNavTab,
      label: "Events",
      href: "/student/events",
      icon: CalendarDaysIcon,
    },
    {
      id: "posts" as StudentNavTab,
      label: "Posts",
      href: "/student/posts",
      icon: ChatBubbleLeftRightIcon,
    },
    {
      id: "volunteer" as StudentNavTab,
      label: "Volunteer",
      href: "/student/volunteer",
      icon: UserGroupIcon,
    },
    {
      id: "network" as StudentNavTab,
      label: "Alumni",
      href: "/student/alumni",
      icon: UserGroupIcon,
    },
  ];

  // Alumni Section Navigation Items
  const alumniNavItems = [
    {
      id: "dashboard" as StudentNavTab,
      label: "Dashboard",
      href: "/alumni/dashboard",
      icon: Squares2X2Icon,
    },
    {
      id: "events" as StudentNavTab,
      label: "Events",
      href: "/alumni/events",
      icon: CalendarDaysIcon,
    },
    {
      id: "network" as StudentNavTab,
      label: "Network",
      href: "/alumni/network",
      icon: UserGroupIcon,
    },
    {
      id: "posts" as StudentNavTab,
      label: "Posts",
      href: "/alumni/posts",
      icon: ChatBubbleLeftRightIcon,
    },
    {
      id: "volunteer" as StudentNavTab,
      label: "Volunteer",
      href: "/alumni/volunteer",
      icon: UserGroupIcon,
    },
    {
      id: "anchor" as StudentNavTab,
      label: "Anchor",
      href: "/alumni/anchor",
      icon: AcademicCapIcon,
    },
  ];

  const mainNavItems = isAlumni ? alumniNavItems : studentNavItems;
  const settingsHref = isAlumni ? "/alumni/settings" : "/student/settings";

  const handleSignOut = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("maatram_student_token");
      localStorage.removeItem("maatram_student_user");
      window.location.href = "/login";
    }
  };

  return (
    <>
      <aside
        suppressHydrationWarning
        className={`${
          isExpanded ? "w-60" : "w-[72px]"
        } relative bg-white text-black font-primary shrink-0 flex flex-col justify-between border-r border-black/15 min-h-screen sticky top-0 h-screen select-none ${
          hasMounted ? "transition-all duration-200 ease-in-out" : ""
        } z-30 print:hidden`}
      >
        {/* Edge Collapse / Expand Toggle Button */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
          title={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
          className="absolute -right-3 top-5 z-20 w-6 h-6 rounded-full bg-white border border-black/20 shadow-xs flex items-center justify-center text-black/70 hover:text-black hover:border-black/40 hover:bg-brand/15 transition cursor-pointer"
        >
          {isExpanded ? (
            <ChevronLeftIcon className="w-3.5 h-3.5 stroke-[2.2]" />
          ) : (
            <ChevronRightIcon className="w-3.5 h-3.5 stroke-[2.2]" />
          )}
        </button>

        {/* Top Branding Section & Nav */}
        <div className="flex flex-col flex-1 min-h-0">
          {/* Top App Logo */}
          <div
            className={`border-b border-black/10 flex items-center justify-center shrink-0 ${
              isExpanded ? "h-20 px-4" : "h-16 px-2"
            }`}
          >
            <Link
              href={isAlumni ? "/alumni/dashboard" : "/student/dashboard"}
              className="flex items-center justify-center transition-opacity hover:opacity-85 cursor-pointer"
              title="Maatram Foundation"
            >
              <Image
                src="/assets/images/logo.png"
                alt="Maatram Foundation"
                width={isExpanded ? 150 : 44}
                height={isExpanded ? 52 : 44}
                priority
                className={
                  isExpanded
                    ? "h-12 w-auto max-w-[160px] object-contain"
                    : "w-11 h-11 object-contain"
                }
              />
            </Link>
          </div>

          {/* Navigation List */}
          <nav className="py-3 overflow-y-auto flex-1 flex flex-col gap-1 scrollbar-none">
            {mainNavItems.map((item) => {
              const isActive = currentTab === item.id;
              const Icon = item.icon;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => onTabChange?.(item.id)}
                  aria-label={item.label}
                  title={isExpanded ? undefined : item.label}
                  className={`group relative mx-2.5 flex items-center rounded-lg transition-colors cursor-pointer ${
                    isExpanded ? "gap-3 px-3 py-2.5 justify-start" : "p-2.5 justify-center"
                  } ${
                    isActive
                      ? "bg-brand/15 text-black"
                      : "text-black/70 hover:text-black hover:bg-black/5"
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-brand rounded-r" />
                  )}

                  <Icon
                    className={`w-5 h-5 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                      isActive ? "text-black stroke-[2.1]" : "text-black/75 stroke-[1.8] group-hover:text-black"
                    }`}
                  />

                  {isExpanded && (
                    <span
                      className={`font-primary text-sm truncate ${
                        isActive ? "font-semibold text-black" : "font-medium"
                      }`}
                    >
                      {item.label}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section (Settings & Logout) */}
        <div className="border-t border-black/10 py-3 flex flex-col gap-1 shrink-0">
          <Link
            href={settingsHref}
            onClick={() => onTabChange?.("settings")}
            aria-label="Settings"
            title={isExpanded ? undefined : "Settings"}
            className={`group relative mx-2.5 flex items-center rounded-lg transition-colors cursor-pointer ${
              isExpanded ? "gap-3 px-3 py-2.5 justify-start" : "p-2.5 justify-center"
            } ${
              currentTab === "settings"
                ? "bg-brand/15 text-black"
                : "text-black/70 hover:text-black hover:bg-black/5"
            }`}
          >
            {currentTab === "settings" && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-brand rounded-r" />
            )}
            <Cog6ToothIcon
              className={`w-5 h-5 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                currentTab === "settings" ? "text-black stroke-[2.1]" : "text-black/75 stroke-[1.8] group-hover:text-black"
              }`}
            />
            {isExpanded && (
              <span
                className={`font-primary text-sm truncate ${
                  currentTab === "settings" ? "font-semibold text-black" : "font-medium"
                }`}
              >
                Settings
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsSignOutModalOpen(true)}
            aria-label="Logout"
            title={isExpanded ? undefined : "Logout"}
            className={`group mx-2.5 flex items-center rounded-lg text-black/65 hover:text-red-600 hover:bg-red-50/70 transition-colors cursor-pointer ${
              isExpanded ? "gap-3 px-3 py-2.5 justify-start" : "p-2.5 justify-center"
            }`}
          >
            <ArrowLeftOnRectangleIcon className="w-5 h-5 shrink-0 stroke-[1.8] text-black/70 group-hover:text-red-600 transition-transform duration-150 group-hover:scale-105" />
            {isExpanded && (
              <span className="font-primary text-sm font-medium truncate">
                Logout
              </span>
            )}
          </button>
        </div>

        {/* Floating Ask Mark AI Bot */}
        <AskMarkBot />
      </aside>

      {/* Sign Out Confirmation Modal */}
      <SignOutModal
        isOpen={isSignOutModalOpen}
        onClose={() => setIsSignOutModalOpen(false)}
        onConfirm={handleSignOut}
        title="Sign Out Confirmation"
        description={`Are you sure you want to sign out of the Maatram ${isAlumni ? "Alumni" : "Scholar"} Portal?`}
      />
    </>
  );
}
