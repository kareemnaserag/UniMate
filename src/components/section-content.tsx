"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Brain,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  LibraryBig,
  Settings,
  UsersRound,
} from "lucide-react";
import { useLocale } from "@/components/unimate-shell";
import { PlannerWorkspace } from "@/components/planner-workspace";
import { ExamCenter } from "@/components/exam-center";
import { ResourceLibrary } from "@/components/resource-library";
import { NotificationsWorkspace } from "@/components/notifications-workspace";
import { CommunityWorkspace } from "@/components/community-workspace";
import { PracticeZone } from "@/components/practice-zone";

export type SectionKey =
  | "planner"
  | "exams"
  | "question-bank"
  | "resources"
  | "progress"
  | "community"
  | "announcements"
  | "settings";

const icons = {
  planner: ClipboardList,
  exams: CalendarDays,
  "question-bank": Brain,
  resources: LibraryBig,
  progress: ChartNoAxesCombined,
  community: UsersRound,
  announcements: Bell,
  settings: Settings,
};

const copy: Record<"en" | "ar", Record<SectionKey, {
  title: string;
  eyebrow: string;
  description: string;
  emptyTitle: string;
  emptyText: string;
}>> = {
  en: {
    planner: {
      title: "Study Planner",
      eyebrow: "YOUR ROUTINE",
      description: "Plan study sessions around your courses and keep your week in view.",
      emptyTitle: "Your planner is ready",
      emptyText: "Study tasks and weekly plans will appear here when you add them.",
    },
    exams: {
      title: "Exam Schedule",
      eyebrow: "IMPORTANT DATES",
      description: "Keep track of official exams, quizzes, and assignment deadlines.",
      emptyTitle: "No official dates published",
      emptyText: "Official exam dates have not been added. No dates are assumed or generated.",
    },
    "question-bank": {
      title: "Question Bank",
      eyebrow: "PRACTICE & REVIEW",
      description: "Practice questions and quizzes will be organized by subject and lecture.",
      emptyTitle: "No questions published",
      emptyText: "Verified practice questions and previous exam uploads will appear here when added.",
    },
    resources: {
      title: "Learning Resources",
      eyebrow: "CURATED FOR YOU",
      description: "Browse administrator-verified learning links and materials by subject.",
      emptyTitle: "No verified resources yet",
      emptyText: "Only links reviewed and added by an administrator will be listed here.",
    },
    progress: {
      title: "My Progress",
      eyebrow: "YOUR LEARNING",
      description: "Your progress will be calculated from recorded study activity.",
      emptyTitle: "Progress data will appear here",
      emptyText: "Complete published lectures, study tasks, and practice quizzes to build your activity history.",
    },
    community: {
      title: "Student Community",
      eyebrow: "LEARN TOGETHER",
      description: "A space for students to ask questions and share study resources.",
      emptyTitle: "The community is getting ready",
      emptyText: "Community posts and discussions will appear here when the community opens.",
    },
    announcements: {
      title: "Announcements",
      eyebrow: "CAMPUS UPDATES",
      description: "Important updates published by your faculty administrators.",
      emptyTitle: "No announcements",
      emptyText: "There are no published announcements to show right now.",
    },
    settings: {
      title: "Settings",
      eyebrow: "YOUR PREFERENCES",
      description: "Choose your preferred interface language and appearance.",
      emptyTitle: "Quick settings",
      emptyText: "Use the language and appearance controls in the top bar to switch between Arabic and English, or light and dark mode.",
    },
  },
  ar: {
    planner: {
      title: "مخطط الدراسة",
      eyebrow: "روتينك الدراسي",
      description: "خطط لجلسات الدراسة حول مقرراتك وتابع أسبوعك.",
      emptyTitle: "مخططك جاهز",
      emptyText: "ستظهر هنا مهام الدراسة والخطط الأسبوعية عند إضافتها.",
    },
    exams: {
      title: "جدول الامتحانات",
      eyebrow: "مواعيد مهمة",
      description: "تابع الامتحانات الرسمية والاختبارات ومواعيد تسليم التكليفات.",
      emptyTitle: "لم تُنشر مواعيد رسمية",
      emptyText: "لم تتم إضافة مواعيد الامتحانات الرسمية. لم يتم افتراض أو إنشاء أي مواعيد.",
    },
    "question-bank": {
      title: "بنك الأسئلة",
      eyebrow: "تدرب وراجع",
      description: "ستُنظم الأسئلة والاختبارات حسب المقرر والمحاضرة.",
      emptyTitle: "لا توجد أسئلة منشورة",
      emptyText: "ستظهر هنا الأسئلة المعتمدة والامتحانات السابقة عند إضافتها.",
    },
    resources: {
      title: "مصادر التعلم",
      eyebrow: "مصادر مختارة",
      description: "تصفح روابط ومواد تعليمية معتمدة من الإدارة حسب المقرر.",
      emptyTitle: "لا توجد مصادر معتمدة بعد",
      emptyText: "ستُعرض هنا الروابط التي راجعتها الإدارة وأدرجتها فقط.",
    },
    progress: {
      title: "تقدمي",
      eyebrow: "تعلمك",
      description: "سيُحسب تقدمك من نشاط الدراسة المسجل.",
      emptyTitle: "ستظهر بيانات التقدم هنا",
      emptyText: "أكمل المحاضرات المنشورة ومهام الدراسة والاختبارات التدريبية لبناء سجل نشاطك.",
    },
    community: {
      title: "مجتمع الطلاب",
      eyebrow: "نتعلم معًا",
      description: "مساحة للطلاب لطرح الأسئلة ومشاركة مصادر الدراسة.",
      emptyTitle: "مجتمع الطلاب قيد التجهيز",
      emptyText: "ستظهر المنشورات والنقاشات عند افتتاح المجتمع.",
    },
    announcements: {
      title: "الإعلانات",
      eyebrow: "تحديثات الجامعة",
      description: "تحديثات مهمة تنشرها إدارة الكلية.",
      emptyTitle: "لا توجد إعلانات",
      emptyText: "لا توجد إعلانات منشورة للعرض حاليًا.",
    },
    settings: {
      title: "الإعدادات",
      eyebrow: "تفضيلاتك",
      description: "اختر لغة الواجهة والمظهر المفضلين لديك.",
      emptyTitle: "إعدادات سريعة",
      emptyText: "استخدم عناصر التحكم في الشريط العلوي للتبديل بين العربية والإنجليزية أو بين المظهر الفاتح والداكن.",
    },
  },
};

export function SectionContent({ section }: { section: SectionKey }) {
  const language = useLocale();
  if (section === "question-bank") return <PracticeZone />;
  if (section === "planner") return <PlannerWorkspace />;
  if (section === "exams") return <ExamCenter />;
  if (section === "resources") return <ResourceLibrary />;
  if (section === "announcements") return <NotificationsWorkspace />;
  if (section === "community") return <CommunityWorkspace />;
  const content = copy[language][section];
  const Icon = icons[section];

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">{content.eyebrow}</span>
        <h1>{content.title}</h1>
        <p>{content.description}</p>
      </section>
      <section className="surface-card section-empty-card">
        <div className="section-empty-icon"><Icon size={25} strokeWidth={1.7} /></div>
        <h2>{content.emptyTitle}</h2>
        <p>{content.emptyText}</p>
        {section === "progress" && (
          <div className="progress-subject-link">
            <span>{language === "ar" ? "تقدم المقررات" : "Subject progress"}</span>
            <Link href="/courses">
              {language === "ar" ? "عرض مقرراتك" : "View your subjects"} <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
