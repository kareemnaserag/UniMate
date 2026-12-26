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
  CircleHelp,
  ClipboardList,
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
  Cpu,
  Zap,
  Wrench,
  Trophy,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Language = "en" | "ar";
type Theme = "light" | "dark";
type CurrentUser = { id: string; name: string; email: string; roles: string[] };
type NavigationKey =
  | "dashboard"
  | "courses"
  | "planner"
  | "exams"
  | "calendar"
  | "questions"
  | "flashcards"
  | "resources"
  | "progress"
  | "community"
  | "announcements"
  | "cs-tools"
  | "algorithms"
  | "electronics"
  | "playground"
  | "gamification"
  | "assistant";

const LocaleContext = createContext<Language>("en");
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

const translations = {
  en: {
    dashboard: "Dashboard",
    courses: "My Courses",
    planner: "Study Planner",
    exams: "Exam Schedule",
    calendar: "Academic Calendar",
    questions: "Question Bank",
    flashcards: "Flashcards",
    resources: "Learning Resources",
    progress: "My Progress",
    community: "Student Community",
    announcements: "Announcements",
    "cs-tools": "CS Tools",
    algorithms: "Algorithm Visualizer",
    electronics: "Electronics Lab",
    playground: "Programming Playground",
    gamification: "Achievements & Leaderboard",
    assistant: "Study Assistant",
    settings: "Settings",
    learning: "LEARNING",
    campus: "CAMPUS",
    workspace: "YOUR WORKSPACE",
    semester: "Semester 1",
    search: "Search your courses...",
    themeLight: "Light mode",
    themeDark: "Dark mode",
    language: "العربية",
    menu: "Open navigation",
    close: "Close navigation",
    help: "Help & support",
    noAccount: "Guest student",
    signIn: "Sign in",
    signOut: "Sign out",
    admin: "Admin dashboard",
  },
  ar: {
    dashboard: "لوحة التحكم",
    courses: "مقرراتي",
    planner: "مخطط الدراسة",
    exams: "جدول الامتحانات",
    calendar: "التقويم الأكاديمي",
    questions: "بنك الأسئلة",
    flashcards: "البطاقات التعليمية",
    resources: "مصادر التعلم",
    progress: "تقدمي",
    community: "مجتمع الطلاب",
    announcements: "الإعلانات",
    "cs-tools": "أدوات علوم الحاسب",
    algorithms: "تصوّر الخوارزميات",
    electronics: "مختبر الإلكترونيات",
    playground: "مختبر البرمجة",
    gamification: "الإنجازات والترتيب",
    assistant: "المساعد الدراسي",
    settings: "الإعدادات",
    learning: "التعلم",
    campus: "الحرم الجامعي",
    workspace: "مساحة الطالب",
    semester: "الفصل الدراسي الأول",
    search: "ابحث في مقرراتك...",
    themeLight: "الوضع الفاتح",
    themeDark: "الوضع الداكن",
    language: "English",
    menu: "فتح القائمة",
    close: "إغلاق القائمة",
    help: "المساعدة والدعم",
    noAccount: "طالب زائر",
    signIn: "تسجيل الدخول",
    signOut: "تسجيل الخروج",
    admin: "لوحة الإدارة",
  },
} as const;

const navigation: {
  group: "learning" | "campus";
  items: { href: string; key: NavigationKey; icon: LucideIcon }[];
}[] = [
  {
    group: "learning",
    items: [
      { href: "/", key: "dashboard", icon: LayoutDashboard },
      { href: "/courses", key: "courses", icon: BookOpen },
      { href: "/planner", key: "planner", icon: ClipboardList },
      { href: "/exams", key: "exams", icon: CalendarDays },
      { href: "/academic-calendar", key: "calendar", icon: CalendarDays },
      { href: "/question-bank", key: "questions", icon: Brain },
      { href: "/flashcards", key: "flashcards", icon: Brain },
      { href: "/resources", key: "resources", icon: LibraryBig },
      { href: "/cs-tools", key: "cs-tools", icon: Wrench },
      { href: "/algorithms", key: "algorithms", icon: Cpu },
      { href: "/electronics", key: "electronics", icon: Zap },
      { href: "/playground", key: "playground", icon: Wrench },
      { href: "/progress", key: "progress", icon: ChartNoAxesCombined },
      { href: "/gamification", key: "gamification", icon: Trophy },
      { href: "/assistant", key: "assistant", icon: Brain },
    ],
  },
  {
    group: "campus",
    items: [
      { href: "/community", key: "community", icon: UsersRound },
      { href: "/announcements", key: "announcements", icon: Bell },
    ],
  },
];

export function UnimateShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const language: Language = "ar";
  const [theme, setTheme] = useState<Theme>("light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profile, setProfile] = useState<CurrentUser | null>(null);
  const [profileError, setProfileError] = useState("");
  const text = translations[language];
  const activeNavigationItem = navigation
    .flatMap((section) => section.items)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const activeSection = pathname === "/"
    ? text.dashboard
    : pathname.startsWith("/subjects/")
      ? text.courses
      : pathname === "/register"
        ? "إنشاء حساب"
        : pathname === "/login" || pathname === "/forgot-password" || pathname === "/reset-password"
          ? "تسجيل الدخول"
          : pathname === "/profile"
            ? "الملف الشخصي"
            : pathname === "/admin/users"
              ? "إدارة الطلاب"
      : activeNavigationItem
        ? text[activeNavigationItem.key]
        : text.settings;

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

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
    let active = true;

    async function loadCurrentUser() {
      try {
        const response = await fetch("/api/auth/me");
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
        if (active) setProfileError(language === "ar" ? "تعذر تحميل الجلسة" : "Session unavailable");
      }
    }

    void loadCurrentUser();
    return () => { active = false; };
  }, [language, pathname]);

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
      setProfileError(language === "ar" ? "تعذر تسجيل الخروج" : "Unable to sign out");
    }
  }

  return (
    <div className="unimate" data-theme={theme} dir={language === "ar" ? "rtl" : "ltr"}>
      <a className="skip-link" href="#main-content">
        {language === "ar" ? "انتقل إلى المحتوى" : "Skip to content"}
      </a>
      <button
        aria-label={menuOpen ? text.close : text.menu}
        className={`mobile-scrim${menuOpen ? " is-visible" : ""}`}
        onClick={() => setMenuOpen(false)}
        tabIndex={menuOpen ? 0 : -1}
      />
      <aside className={`sidebar${menuOpen ? " sidebar-open" : ""}`}>
        <Link className="brand" href="/" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><BookOpenCheck size={21} /></span>
          <span className="brand-name">UniMate<span>.</span></span>
        </Link>

        <div className="semester-switcher">
          <span className="semester-icon"><BookOpen size={16} /></span>
          <span className="semester-copy">
            <span>{text.semester}</span>
            <small>السنة الأولى</small>
          </span>
          <ChevronDown size={15} className="semester-chevron" />
        </div>

        <nav className="side-nav" aria-label="التنقل الرئيسي">
          {navigation.map((section) => (
            <div className="nav-section" key={section.group}>
              <p className="nav-group-label">{text[section.group]}</p>
              {section.items.map(({ href, key, icon: Icon }) => {
                const active =
                  href === "/"
                    ? pathname === "/"
                    : href === "/courses"
                      ? pathname === "/courses" || pathname.startsWith("/subjects/")
                      : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    className={`nav-link${active ? " nav-link-active" : ""}`}
                    href={href}
                    key={href}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                    <span>{text[key]}</span>
                    {active && <span className="active-marker" />}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><CircleHelp size={17} /></span>
            <div><strong>{text.help}</strong><span>UniMate · السنة الأولى</span></div>
          </div>
          <Link
            className={`nav-link settings-link${pathname === "/settings" ? " nav-link-active" : ""}`}
            href="/settings"
            onClick={() => setMenuOpen(false)}
          >
            <Settings size={18} />
            <span>{text.settings}</span>
          </Link>
          {profile && (
            <Link
              className={`nav-link settings-link${pathname === "/profile" ? " nav-link-active" : ""}`}
              href="/profile"
              onClick={() => setMenuOpen(false)}
            >
              <UsersRound size={18} />
              <span>الملف الشخصي</span>
            </Link>
          )}
          {(profile?.roles.includes("ADMIN") || profile?.roles.includes("SUPER_ADMIN")) && (
            <>
              <Link
                className={`nav-link settings-link${pathname === "/admin" ? " nav-link-active" : ""}`}
                href="/admin"
                onClick={() => setMenuOpen(false)}
              >
                <ShieldCheck size={18} />
                <span>{text.admin}</span>
              </Link>
              <Link
                className={`nav-link settings-link${pathname === "/admin/users" ? " nav-link-active" : ""}`}
                href="/admin/users"
                onClick={() => setMenuOpen(false)}
              >
                <UsersRound size={18} />
                <span>إدارة الطلاب</span>
              </Link>
              <Link
                className={`nav-link settings-link${pathname === "/admin/content" ? " nav-link-active" : ""}`}
                href="/admin/content"
                onClick={() => setMenuOpen(false)}
              >
                <BookOpen size={18} />
                <span>إدارة المحتوى</span>
              </Link>
            </>
          )}
          <div className="profile-row">
            <span className="profile-avatar">U</span>
            <span className="profile-copy">
              <strong>{profile?.name ?? text.noAccount}</strong>
              <small>{profile?.email ?? text.semester}</small>
            </span>
            {profile ? (
              <button
                aria-label={text.signOut}
                className="profile-action"
                onClick={signOut}
                title={text.signOut}
                type="button"
              >
                <LogOut size={15} />
              </button>
            ) : (
              <Link aria-label={text.signIn} className="profile-action" href="/login" title={text.signIn}>
                <LogIn size={15} />
              </Link>
            )}
          </div>
          {profileError && <span className="profile-error" role="alert">{profileError}</span>}
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              aria-label={menuOpen ? text.close : text.menu}
              className="mobile-menu-button"
              onClick={() => setMenuOpen(!menuOpen)}
              type="button"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
            <div className="breadcrumb">
              <span>UniMate</span><span className="breadcrumb-slash">/</span><strong>{activeSection}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <span className="semester-chip"><span />{text.semester}</span>
            <span className="topbar-divider" />
            <button
              aria-label={theme === "light" ? text.themeDark : text.themeLight}
              className="icon-button"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              title={theme === "light" ? text.themeDark : text.themeLight}
              type="button"
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <span className="topbar-avatar" aria-label={text.noAccount}>U</span>
          </div>
        </header>
        <main className="main-content" id="main-content">
          <LocaleContext.Provider value={language}>{children}</LocaleContext.Provider>
        </main>
      </div>
    </div>
  );
}
