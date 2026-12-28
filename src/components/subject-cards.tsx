"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Atom,
  BookOpenText,
  Brain,
  Cpu,
  Languages,
  MessageCircleMore,
  Scale,
  Sigma,
} from "lucide-react";
import { subjects } from "@/lib/unimate-data";
import { useLocale } from "@/components/unimate-shell";

const subjectIcons = [
  MessageCircleMore,
  Cpu,
  Languages,
  BookOpenText,
  Scale,
  Brain,
  Sigma,
];

const arabicNames: Record<string, string> = {
  "communication-skills": "مهارات الاتصال",
  electronics: "الإلكترونيات",
  english: "اللغة الإنجليزية",
  fundamentals: "أساسيات الحاسب",
  "human-rights": "حقوق الإنسان",
  "math-1": "رياضيات 1",
  "scientific-thinking": "التفكير العلمي",
  "math-0": "رياضيات 0",
};

export function SubjectCards() {
  const language = useLocale();
  const contentLabel = language === "ar" ? "لم تتم إضافة المحتوى" : "Content not published";

  return (
    <div className="subject-grid">
      {subjects.map((subject, index) => {
        const Icon = subjectIcons[index] ?? Atom;
        return (
          <Link
            className={`subject-card accent-${subject.accent}`}
            href={`/subjects/${subject.slug}`}
            key={subject.slug}
          >
            <div className="subject-card-top">
              <span className="subject-icon"><Icon size={20} strokeWidth={1.8} /></span>
              <ArrowUpRight size={17} className="subject-arrow" />
            </div>
            <span className="subject-code">
              {String(index + 1).padStart(2, "0")} / {String(subjects.length).padStart(2, "0")}
            </span>
            <h3>{arabicNames[subject.slug] || subject.name}</h3>
            <div className="subject-card-footer">
              <span>{contentLabel}</span>
              <span className="subject-dot" aria-hidden="true" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
