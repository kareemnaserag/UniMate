"use client";

import { useState } from "react";

export function ProgrammingPlayground() {
  const [language, setLanguage] = useState("Python");
  const [code, setCode] = useState('print("مرحبًا من UniMate")');

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">بيئة محرر آمنة</span>
        <h1>مختبر البرمجة</h1>
        <p>محرر واجهة محلي الآن؛ التنفيذ مؤجل حتى ربط خدمة تنفيذ معزولة مع حدود زمنية وذاكرة وشبكة.</p>
      </section>
      <section className="surface-card playground-card">
        <div className="card-heading">
          <div><span className="eyebrow">المحرر</span><h2>الكود والأمثلة</h2></div>
          <select value={language} onChange={(event) => setLanguage(event.target.value)}>
            <option>Python</option>
            <option>C++</option>
            <option>JavaScript</option>
          </select>
        </div>
        <div className="playground-grid">
          <label className="code-editor-wrap">
            <span>المصدر — {language}</span>
            <textarea
              aria-label="محرر الكود"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              spellCheck={false}
            />
          </label>
          <div className="playground-output">
            <span>الإدخال والإخراج</span>
            <pre>التنفيذ غير متاح حاليًا.</pre>
            <small>
              لن يتم تشغيل كود غير موثوق على خادم Next.js. يتطلب هذا القسم خدمة تنفيذ معزولة موثقة ومحدودة وتكوينًا آمنًا.
            </small>
          </div>
        </div>
        <button className="primary-button" disabled type="button">التشغيل يحتاج إعداد بيئة تنفيذ</button>
      </section>
    </div>
  );
}
