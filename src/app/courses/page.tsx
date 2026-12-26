"use client";

import { SubjectCards } from "@/components/subject-cards";
import { useLocale } from "@/components/unimate-shell";
import { subjects } from "@/lib/unimate-data";

export default function CoursesPage() {
  const language = useLocale();

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">{language === "ar" ? "الفصل الدراسي الأول · السنة الأولى" : "SEMESTER 1 · YEAR 1"}</span>
        <h1>{language === "ar" ? "مقرراتي" : "My courses"}</h1>
        <p>{language === "ar" ? "مقررات الفصل الدراسي الأول المؤكدة، مجتمعة في مكان واحد." : "Your confirmed first-semester subjects, together in one place."}</p>
      </section>
      <div className="course-summary surface-card">
        <div className="summary-number">{subjects.length}</div>
        <div>
          <strong>{language === "ar" ? "المقررات المؤكدة" : "Confirmed subjects"}</strong>
          <span>
            {language === "ar"
              ? "ستُضاف مقررات الفصل الثاني عند ورود القائمة الرسمية."
              : "Semester 2 subjects will be added when officially provided."}
          </span>
        </div>
      </div>
      <SubjectCards />
    </div>
  );
}
