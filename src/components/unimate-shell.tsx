"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { z } from "zod";
import {
  Bell,
  BookOpen,
  BookOpenCheck,
  Brain,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardList,
  Cpu,
  FileText,
  LayoutDashboard,
  LibraryBig,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  UsersRound,
  Video,
  Wrench,
  Trophy,
  Zap,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Language = "en" | "ar";
type Theme = "light" | "dark";
type CurrentUser = { id: string; name: string; email: string; roles: string[] };
type NavigationGroup = {
  id: string;
  title: string;
  icon: LucideIcon;
  items: { href: string; label: string; icon: LucideIcon }[];
};

const LocaleContext = createContext<Language>("ar");
const currentUserResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    roles: z.array(z.string()),
  }).nullable(),
});

export function useLocale() {
  return useContext(LocaleContext);
}

const studentNavigation: NavigationGroup[] = [
  {
    id: "learning",
    title: "التعلم",
    icon: BookOpen,
    items: [
      { href: "/", label: "الرئيسية", icon: LayoutDashboard },
      { href: "/courses", label: "موادي الدراسية", icon: BookOpen },
      { href: "/lectures", label: "المحاضرات", icon: FileText },
      { href: "/summaries", label: "الملخصات", icon: BookOpenCheck },
      { href: "/videos", label: "الفيديوهات", icon: Video },
      { href: "/assistant", label: "المساعد الدراسي", icon: Brain },
    ],
  },
  {
    id: "training",
    title: "التدريب",
    icon: Brain,
    items: [
      { href: "/question-bank", label: "الاختبارات وبنك الأسئلة", icon: ClipboardList },
      { href: "/flashcards", label: "البطاقات التعليمية", icon: BookOpenCheck },
      { href: "/gamification", label: "الإنجازات والترتيب", icon: Trophy },
    ],
  },
  {
    id: "organization",
    title: "التنظيم",
    icon: CalendarDays,
    items: [
      { href: "/planner", label: "خطة المذاكرة", icon: ClipboardList },
      { href: "/exams", label: "جدول الامتحانات", icon: CalendarDays },
      { href: "/academic-calendar", label: "التقويم الدراسي", icon: CalendarDays },
      { href: "/progress", label: "تقدمي الدراسي", icon: ChartNoAxesCombined },
    ],
  },
  {
    id: "tools",
    title: "أدوات الحاسبات",
    icon: Wrench,
    items: [
      { href: "/playground", label: "محرر الأكواد", icon: FileText },
      { href: "/electronics", label: "معمل الإلكترونيات", icon: Zap },
      { href: "/cs-tools", label: "أدوات الحاسبات", icon: Wrench },
      { href: "/algorithms", label: "تصوّر الخوارزميات", icon: Cpu },
    ],
  },
  {
    id: "community",
    title: "المجتمع والمصادر",
    icon: UsersRound,
    items: [
      { href: "/community", label: "مجتمع الطلاب", icon: UsersRound },
      { href: "/resources", label: "المكتبة التعليمية", icon: LibraryBig },
      { href: "/announcements", label: "الإعلانات والتنبيهات", icon: Bell },
    ],
  },
  {
    id: "account",
    title: "الحساب",
    icon: Settings,
    items: [
      { href: "/profile", label: "الملف الشخصي", icon: UsersRound },
      { href: "/settings", label: "الإعدادات", icon: Settings },
    ],
  },
];

const adminNavigation: NavigationGroup[] = [
  {
    id: "administration",
    title: "إدارة المنصة",
    icon: ShieldCheck,
    items: [
      { href: "/admin", label: "نظرة عامة", icon: LayoutDashboard },
      { href: "/admin/content", label: "إدارة المقررات والمحتوى", icon: BookOpen },
      { href: "/admin/users", label: "إدارة الطلاب", icon: UsersRound },
    ],
  },
  {
    id: "account",
    title: "الحساب",
    icon: Settings,
    items: [
      { href: "/profile", label: "الملف الشخصي", icon: UsersRound },
      { href: "/settings", label: "الإعدادات", icon: Settings },
    ],
  },
];

function pathIsActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/courses") return pathname === "/courses" || pathname.startsWith("/subjects/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function UnimateShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const language: Language = "ar";
  const [theme, setTheme] = useState<Theme>("light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ learning: true });
  const [profile, setProfile] = useState<CurrentUser | null>(null);
  const [profileError, setProfileError] = useState("");
  const isAuthRoute = ["/login", "/register", "/forgot-password", "/reset-password"].includes(pathname);
  const isAdminArea = pathname.startsWith("/admin");
  const navigation = isAdminArea ? adminNavigation : studentNavigation;
  const activeGroup = navigation.find((group) => group.items.some((item) => pathIsActive(pathname, item.href)));
  const activeItem = activeGroup?.items.find((item) => pathIsActive(pathname, item.href));
  const activeTitle = isAuthRoute
    ? pathname === "/register" ? "إنشاء حساب" : pathname === "/forgot-password" ? "استعادة كلمة المرور" : "تسجيل الدخول"
    : pathname.startsWith("/subjects/")
      ? "موادي الدراسية"
      : activeItem?.label ?? (isAdminArea ? "إدارة المنصة" : "UniMate");

  useEffect(() => {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
  }, []);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("unimate-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      const timer = window.setTimeout(() => setTheme(savedTheme), 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("unimate-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (isAuthRoute) return;
    let active = true;

    async function loadCurrentUser() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (!response.ok) throw new Error(`Session lookup failed (${response.status}).`);
        const payload: unknown = await response.json();
        const parsed = currentUserResponseSchema.safeParse(payload);
        if (!parsed.success) throw new Error("The session response has an invalid shape.");
        if (active) {
          setProfile(parsed.data.user);
          setProfileError("");
        }
      } catch (error) {
        console.error("Unable to load the current user session.", error);
        if (active) setProfileError("تعذر تحميل الجلسة.");
      }
    }

    void loadCurrentUser();
    return () => { active = false; };
  }, [isAuthRoute, pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  async function signOut() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error(`Sign-out failed (${response.status}).`);
      setProfile(null);
      setProfileError("");
      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Unable to sign out.", error);
      setProfileError("تعذر تسجيل الخروج.");
    }
  }

  function toggleTheme() {
    setTheme((current) => current === "light" ? "dark" : "light");
  }

  return (
    <div
      className={`unimate${isAuthRoute ? " unimate-auth" : ""}${isAdminArea ? " unimate-admin" : ""}`}
      data-theme={theme}
      dir="rtl"
    >
      <a className="skip-link" href="#main-content">انتقل إلى المحتوى</a>
      {!isAuthRoute && (
        <>
          <button
            aria-label="إغلاق القائمة"
            className={`mobile-scrim${menuOpen ? " is-visible" : ""}`}
            onClick={() => setMenuOpen(false)}
            tabIndex={menuOpen ? 0 : -1}
            type="button"
          />
          <aside className={`sidebar${menuOpen ? " sidebar-open" : ""}`}>
            <Link className="brand" href="/" onClick={() => setMenuOpen(false)}>
              <span className="brand-mark"><BookOpenCheck size={20} /></span>
              <span className="brand-name">UniMate<span>.</span></span>
            </Link>

            <div className={`workspace-label${isAdminArea ? " workspace-label-admin" : ""}`}>
              {isAdminArea ? <ShieldCheck size={16} /> : <BookOpen size={16} />}
              <span>{isAdminArea ? "مساحة الإدارة" : "السنة الأولى · الفصل الأول"}</span>
            </div>

            <nav className="side-nav" aria-label="التنقل الرئيسي">
              {navigation.map((group) => {
                const GroupIcon = group.icon;
                const expanded = Boolean(openGroups[group.id]);
                const groupId = `navigation-${group.id}`;
                return (
                  <section className="navigation-group" key={group.id}>
                    <button
                      aria-controls={groupId}
                      aria-expanded={expanded}
                      className={`navigation-toggle${activeGroup?.id === group.id ? " navigation-toggle-active" : ""}`}
                      onClick={() => setOpenGroups((current) => ({ ...current, [group.id]: !current[group.id] }))}
                      type="button"
                    >
                      <GroupIcon size={16} />
                      <span>{group.title}</span>
                      <ChevronDown className={expanded ? "navigation-chevron expanded" : "navigation-chevron"} size={15} />
                    </button>
                    {expanded && (
                      <div className="nav-group-items" id={groupId}>
                        {group.items.map(({ href, label, icon: Icon }) => {
                          const active = pathIsActive(pathname, href);
                          return (
                            <Link
                              aria-current={active ? "page" : undefined}
                              className={`nav-link${active ? " nav-link-active" : ""}`}
                              href={href}
                              key={href}
                              onClick={() => setMenuOpen(false)}
                            >
                              <Icon size={17} strokeWidth={active ? 2 : 1.8} />
                              <span>{label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </nav>

            <div className="sidebar-bottom">
              {isAdminArea && (
                <Link className="return-to-student" href="/" onClick={() => setMenuOpen(false)}>
                  <BookOpen size={16} />
                  <span>العودة إلى مساحة الطالب</span>
                </Link>
              )}
              <div className="profile-row">
                <span className="profile-avatar">{profile?.name.trim().charAt(0) || "ط"}</span>
                <span className="profile-copy">
                  <strong>{profile?.name ?? "طالب زائر"}</strong>
                  <small>{profile?.email ?? "الفصل الدراسي الأول"}</small>
                </span>
                {profile ? (
                  <button
                    aria-label="تسجيل الخروج"
                    className="profile-action"
                    onClick={signOut}
                    title="تسجيل الخروج"
                    type="button"
                  >
                    <LogOut size={16} />
                  </button>
                ) : (
                  <Link aria-label="تسجيل الدخول" className="profile-action" href="/login" title="تسجيل الدخول">
                    <LogIn size={16} />
                  </Link>
                )}
              </div>
              {profileError && <span className="profile-error" role="alert">{profileError}</span>}
            </div>
          </aside>
        </>
      )}

      <div className="main-column">
        <header className={`topbar${isAuthRoute ? " auth-topbar" : ""}`}>
          <div className="topbar-left">
            {isAuthRoute ? (
              <Link className="brand auth-brand" href="/">
                <span className="brand-mark"><BookOpenCheck size={20} /></span>
                <span className="brand-name">UniMate<span>.</span></span>
              </Link>
            ) : (
              <>
                <button
                  aria-expanded={menuOpen}
                  aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
                  className="mobile-menu-button"
                  onClick={() => setMenuOpen((current) => !current)}
                  type="button"
                >
                  {menuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
                <div className="breadcrumb">
                  <span>{isAdminArea ? "الإدارة" : "UniMate"}</span>
                  <span className="breadcrumb-slash">/</span>
                  <strong>{activeTitle}</strong>
                </div>
              </>
            )}
          </div>
          <div className="topbar-actions">
            {!isAuthRoute && (
              <Link aria-label="الإشعارات" className="icon-button notification-link" href="/announcements" title="الإشعارات">
                <Bell size={18} />
              </Link>
            )}
            <button
              aria-label={theme === "light" ? "تفعيل الوضع الداكن" : "تفعيل الوضع الفاتح"}
              className="icon-button"
              onClick={toggleTheme}
              title={theme === "light" ? "الوضع الداكن" : "الوضع الفاتح"}
              type="button"
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            {!isAuthRoute && (
              <Link
                aria-label={profile ? "الملف الشخصي" : "تسجيل الدخول"}
                className="topbar-avatar"
                href={profile ? "/profile" : "/login"}
              >
                {profile?.name.trim().charAt(0) || "ط"}
              </Link>
            )}
          </div>
        </header>
        <main className={`main-content${isAuthRoute ? " auth-main-content" : ""}`} id="main-content">
          <LocaleContext.Provider value={language}>{children}</LocaleContext.Provider>
        </main>
      </div>
    </div>
  );
}
