"use client";

import { useEffect, useMemo, useState } from "react";

type Algorithm = "linear" | "binary" | "bubble" | "selection";

type Step = {
  array: number[];
  highlight: number[];
  title: string;
};

function createSteps(algorithm: Algorithm, initial: number[], target: number): Step[] {
  const array = [...initial];
  const steps: Step[] = [{ array: [...array], highlight: [], title: "التهيئة" }];
  if (algorithm === "linear") {
    for (let i = 0; i < array.length; i++) {
      steps.push({ array: [...array], highlight: [i], title: `مقارنة العنصر ${array[i]} بالهدف ${target}` });
      if (array[i] === target) {
        steps.push({ array: [...array], highlight: [i], title: `تم العثور على الهدف عند الفهرس ${i}` });
        break;
      }
    }
  } else if (algorithm === "binary") {
    let low = 0;
    let high = array.length - 1;
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      steps.push({ array: [...array], highlight: [low, middle, high], title: `البحث في النطاق ${low} إلى ${high}; المنتصف ${middle}` });
      if (array[middle] === target) {
        steps.push({ array: [...array], highlight: [middle], title: `تم العثور على الهدف عند الفهرس ${middle}` });
        break;
      }
      if (array[middle] < target) low = middle + 1;
      else high = middle - 1;
    }
  } else if (algorithm === "bubble") {
    for (let i = 0; i < array.length; i++) {
      for (let j = 0; j < array.length - i - 1; j++) {
        steps.push({ array: [...array], highlight: [j, j + 1], title: `مقارنة ${array[j]} و${array[j + 1]}` });
        if (array[j] > array[j + 1]) {
          [array[j], array[j + 1]] = [array[j + 1], array[j]];
          steps.push({ array: [...array], highlight: [j, j + 1], title: "تبادل العنصرين" });
        }
      }
    }
  } else {
    for (let i = 0; i < array.length - 1; i++) {
      let smallest = i;
      for (let j = i + 1; j < array.length; j++) {
        steps.push({ array: [...array], highlight: [smallest, j], title: `مقارنة أصغر عنصر حالي ب${array[j]}` });
        if (array[j] < array[smallest]) smallest = j;
      }
      if (smallest !== i) {
        [array[i], array[smallest]] = [array[smallest], array[i]];
        steps.push({ array: [...array], highlight: [i, smallest], title: "تبادل أصغر عنصر بالموضع الحالي" });
      }
    }
  }
  return steps;
}

export function AlgorithmVisualizer() {
  const [algorithm, setAlgorithm] = useState<Algorithm>("bubble");
  const [input, setInput] = useState("8,3,5,1,9,2");
  const [target, setTarget] = useState("5");
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(700);
  const array = useMemo(
    () => input.split(",").map((item) => Number(item.trim())).filter((item) => Number.isSafeInteger(item)).slice(0, 12),
    [input],
  );
  const sortedArray = useMemo(() => (algorithm === "binary" ? [...array].sort((a, b) => a - b) : array), [algorithm, array]);
  const steps = useMemo(
    () => createSteps(algorithm, sortedArray, Number(target)),
    [algorithm, sortedArray, target],
  );
  const step = steps[Math.min(stepIndex, steps.length - 1)];

  useEffect(() => {
    if (!playing) return;
    if (stepIndex >= steps.length - 1) return;
    const timer = window.setTimeout(() => {
      const next = stepIndex + 1;
      setStepIndex(next);
      if (next >= steps.length - 1) setPlaying(false);
    }, speed);
    return () => window.clearTimeout(timer);
  }, [playing, speed, stepIndex, steps.length]);

  function reset() {
    setPlaying(false);
    setStepIndex(0);
  }

  const complexity: Record<Algorithm, string> = {
    linear: "الزمن المتوسط O(n) · O(1) مساحة",
    binary: "الزمن O(log n) · O(1) مساحة",
    bubble: "الزمن O(n²) · O(1) مساحة",
    selection: "الزمن O(n²) · O(1) مساحة",
  };

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">تعلم بصري خطوة بخطوة</span>
        <h1>تصوّر الخوارزميات</h1>
        <p>محاكاة تعليمية تُظهر المقارنات والتبادلات دون تنفيذ كود طرف ثالث.</p>
      </section>
      <section className="surface-card tool-card algorithm-controls">
        <label><span>الخوارزمية</span>
          <select value={algorithm} onChange={(event) => { setAlgorithm(event.target.value as Algorithm); reset(); }}>
            <option value="linear">البحث الخطي</option>
            <option value="binary">البحث الثنائي</option>
            <option value="bubble">فرز الفقاعات</option>
            <option value="selection">فرز الاختيار</option>
          </select>
        </label>
        <label><span>المصفوفة مفصولة بفواصل</span><input value={input} onChange={(event) => { setInput(event.target.value); reset(); }} /></label>
        {(algorithm === "linear" || algorithm === "binary") && (
          <label><span>القيمة المطلوبة</span><input type="number" value={target} onChange={(event) => { setTarget(event.target.value); reset(); }} /></label>
        )}
        <label><span>سرعة الحركة</span><input type="range" min="250" max="1400" step="150" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} /></label>
      </section>

      <section className="surface-card algorithm-stage">
        <div className="algorithm-step-title">
          <span>الخطوة {stepIndex + 1} من {steps.length}</span>
          <strong>{step.title}</strong>
          <small>{complexity[algorithm]}</small>
        </div>
        <div className="array-bars">
          {step.array.map((value, index) => (
            <div className={step.highlight.includes(index) ? "array-bar highlighted" : "array-bar"} key={index}>
              <span>{value}</span><small>{index}</small>
            </div>
          ))}
        </div>
        <div className="algorithm-actions">
          <button className="secondary-button" disabled={stepIndex === 0} onClick={() => { setPlaying(false); setStepIndex((current) => Math.max(0, current - 1)); }} type="button">السابق</button>
          <button className="primary-button" onClick={() => { if (stepIndex >= steps.length - 1) setStepIndex(0); setPlaying((current) => !current); }} type="button">{playing ? "إيقاف مؤقت" : "تشغيل"}</button>
          <button className="secondary-button" disabled={stepIndex >= steps.length - 1} onClick={() => { setPlaying(false); setStepIndex((current) => Math.min(steps.length - 1, current + 1)); }} type="button">التالي</button>
          <button className="text-button" onClick={reset} type="button">إعادة الضبط</button>
        </div>
      </section>
    </div>
  );
}
