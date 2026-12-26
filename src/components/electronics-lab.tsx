"use client";

import { useState } from "react";

export function ElectronicsLab() {
  const [voltage, setVoltage] = useState("12");
  const [resistance, setResistance] = useState("4");
  const [r1, setR1] = useState("100");
  const [r2, setR2] = useState("200");
  const v = Number(voltage);
  const r = Number(resistance);
  const seriesR = Number(r1) + Number(r2);
  const parallelR = (Number(r1) * Number(r2)) / (Number(r1) + Number(r2));

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">حاسبات تعليمية</span>
        <h1>مختبر الإلكترونيات</h1>
        <p>قانون أوم، المقاومات التسلسلية والتفرعية، مع توضيح أن هذه حاسبات تعليمية وليست محاكاة دوائر كاملة.</p>
      </section>

      <div className="tool-grid">
        <section className="surface-card tool-card">
          <span className="eyebrow">قانون أوم</span>
          <h2>V = I × R</h2>
          <div className="tool-converter">
            <label><span>الجهد فولت</span><input type="number" min="0" step="0.1" value={voltage} onChange={(event) => setVoltage(event.target.value)} /></label>
            <label><span>المقاومة أوم</span><input type="number" min="0.0001" step="0.1" value={resistance} onChange={(event) => setResistance(event.target.value)} /></label>
          </div>
          <div className="conversion-results">
            <div><span>التيار</span><strong>{r > 0 && Number.isFinite(v / r) ? `${(v / r).toFixed(4)} A` : "مدخل غير صالح"}</strong></div>
            <div><span>القدرة</span><strong>{r > 0 && Number.isFinite((v * v) / r) ? `${((v * v) / r).toFixed(4)} W` : "مدخل غير صالح"}</strong></div>
          </div>
        </section>

        <section className="surface-card tool-card">
          <span className="eyebrow">المقاومات</span>
          <h2>توالي وتفرع</h2>
          <div className="tool-converter">
            <label><span>R1 أوم</span><input type="number" min="0.0001" value={r1} onChange={(event) => setR1(event.target.value)} /></label>
            <label><span>R2 أوم</span><input type="number" min="0.0001" value={r2} onChange={(event) => setR2(event.target.value)} /></label>
          </div>
          <div className="conversion-results">
            <div><span>توالي</span><strong>{Number.isFinite(seriesR) ? `${seriesR.toFixed(4)} Ω` : "مدخل غير صالح"}</strong></div>
            <div><span>تفرع</span><strong>{Number.isFinite(parallelR) ? `${parallelR.toFixed(4)} Ω` : "مدخل غير صالح"}</strong></div>
          </div>
        </section>

        <section className="surface-card tool-card">
          <span className="eyebrow">ملاحظات تعليمية</span>
          <h2>حدود الحاسبة</h2>
          <ul className="electronics-notes">
            <li>تفترض مقاومة موجبة ومصدرًا مثاليًا دون عوامل معقدة.</li>
            <li>لا تحسب خسائر الأسلاك أو السعة أو الحث أو المعالجين ذوي الحالة العشوائية.</li>
            <li>استخدم محاكاة متقدمة عند التعامل مع ترانزستورات أو دوائر تبادلية أو متحركة زمنيًا.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
