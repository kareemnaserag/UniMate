"use client";

import { useMemo, useState } from "react";

type Base = "2" | "10" | "16" | "8";

function convert(value: string, from: Base, to: Base) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const radices: Record<Base, number> = { "2": 2, "10": 10, "16": 16, "8": 8 };
  const valid: Record<Base, RegExp> = {
    "2": /^[01]+$/,
    "10": /^\d+$/,
    "16": /^[0-9a-fA-F]+$/,
    "8": /^[0-7]+$/,
  };
  if (!valid[from].test(trimmed)) return "مدخل غير صالح";
  const decimal = Number.parseInt(trimmed, radices[from]);
  if (!Number.isSafeInteger(decimal)) return "القيمة خارج نطاق الأعداد الآمنة";
  return decimal.toString(radices[to]).toUpperCase();
}

function evaluateExpression(expression: string, values: Record<string, boolean>) {
  const tokens = expression
    .replace(/[×]/g, "&")
    .replace(/[•]/g, "&")
    .replace(/\bAND\b/gi, "&")
    .replace(/\bOR\b/gi, "|")
    .replace(/\bNOT\b/gi, "!")
    .replace(/\s+/g, "")
    .match(/[A-Za-z][A-Za-z0-9]*|[!&|^()]/g) ?? [];
  let position = 0;

  function orExpr(): boolean {
    let value = xorExpr();
    while (tokens[position] === "|" || tokens[position] === "∨") {
      position++;
      const right = xorExpr();
      value = value || right;
    }
    return value;
  }
  function xorExpr(): boolean {
    let value = andExpr();
    while (tokens[position] === "^") {
      position++;
      value = value !== andExpr();
    }
    return value;
  }
  function andExpr(): boolean {
    let value = notExpr();
    while (tokens[position] === "&") {
      position++;
      value = value && notExpr();
    }
    return value;
  }
  function notExpr(): boolean {
    if (tokens[position] === "!") {
      position++;
      return !notExpr();
    }
    return primary();
  }
  function primary(): boolean {
    const token = tokens[position++];
    if (token === "(") {
      const value = orExpr();
      if (tokens[position] === ")") position++;
      return value;
    }
    if (!token) return false;
    return Boolean(values[token.toUpperCase()] ?? values[token]);
  }

  const value = orExpr();
  return position === tokens.length ? value : false;
}

export function CsTools() {
  const [input, setInput] = useState("101101");
  const [from, setFrom] = useState<Base>("2");
  const [expression, setExpression] = useState("A & B | !C");
  const [gateInputA, setGateInputA] = useState(false);
  const [gateInputB, setGateInputB] = useState(false);
  const variables = useMemo(() => {
    const matches = expression.match(/[A-Za-z][A-Za-z0-9]*|AND|OR|NOT/gi) ?? [];
    const excluded = new Set(["AND", "OR", "NOT"]);
    return [...new Set(matches.map((item) => item.toUpperCase()).filter((item) => !excluded.has(item)))].slice(0, 5);
  }, [expression]);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">أدوات تفاعلية دقيقة</span>
        <h1>أدوات علوم الحاسب</h1>
        <p>محولات أنظمة الأعداد، محاكاة منطقية، جدول الحقيقة، وحاسبة أساسيات.</p>
      </section>

      <div className="tool-grid">
        <section className="surface-card tool-card">
          <span className="eyebrow">محول الأنظمة العددية</span>
          <h2>تحويل آمن للأعداد الصحيحة</h2>
          <div className="tool-converter">
            <label><span>القيمة</span><input value={input} onChange={(event) => setInput(event.target.value)} /></label>
            <label><span>من أساس</span>
              <select value={from} onChange={(event) => setFrom(event.target.value as Base)}>
                <option value="2">الثنائي - 2</option>
                <option value="8">الثماني - 8</option>
                <option value="10">العشري - 10</option>
                <option value="16">السادس عشر - 16</option>
              </select>
            </label>
          </div>
          <div className="conversion-results">
            {(["2", "8", "10", "16"] as Base[]).map((base) => (
              <div key={base}>
                <span>{{ "2": "ثنائي", "8": "ثماني", "10": "عشري", "16": "سادس عشر" }[base]}</span>
                <strong>{convert(input, from, base)}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card tool-card">
          <span className="eyebrow">مُحاكٍ منطقي</span>
          <h2>بوابات مبسطة</h2>
          <div className="gate-controls">
            <label><input type="checkbox" checked={gateInputA} onChange={(event) => setGateInputA(event.target.checked)} /> المدخل A</label>
            <label><input type="checkbox" checked={gateInputB} onChange={(event) => setGateInputB(event.target.checked)} /> المدخل B</label>
          </div>
          <div className="gate-results">
            <div><span>AND</span><strong>{gateInputA && gateInputB ? "1" : "0"}</strong></div>
            <div><span>OR</span><strong>{gateInputA || gateInputB ? "1" : "0"}</strong></div>
            <div><span>XOR</span><strong>{gateInputA !== gateInputB ? "1" : "0"}</strong></div>
            <div><span>NOT A</span><strong>{gateInputA ? "0" : "1"}</strong></div>
          </div>
        </section>

        <section className="surface-card tool-card truth-table-card">
          <span className="eyebrow">جدول الحقيقة</span>
          <h2>تحليل تعبير منطقي</h2>
          <label className="expression-input">
            <span>التعبير — استخدم & و | و ^ و ! و أقواس</span>
            <input value={expression} onChange={(event) => setExpression(event.target.value)} />
          </label>
          {variables.length > 0 && variables.length <= 5 ? (
            <div className="truth-table-wrap">
              <table className="truth-table">
                <thead>
                  <tr><th>{variables.join(" ")}</th><th>النتيجة</th></tr>
                </thead>
                <tbody>
                  {Array.from({ length: 2 ** variables.length }, (_, row) =>
                    variables.reduce((values, variable, index) => {
                      values[variable] = Boolean(row & (1 << (variables.length - index - 1)));
                      return values;
                    }, {} as Record<string, boolean>)
                  ).map((values, row) => (
                    <tr key={row}>
                      {variables.map((variable) => <td key={variable}>{values[variable] ? "1" : "0"}</td>)}
                      <td><strong>{evaluateExpression(expression, values) ? "1" : "0"}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="tool-hint">أدخل تعبيرًا يحتوي على حتى خمسة متغيرات.</p>}
        </section>

        <section className="surface-card tool-card">
          <span className="eyebrow">مرجع البرمجة</span>
          <h2>مراجع مختصرة</h2>
          <div className="reference-list">
            <div><strong>Python</strong><code>{'print("مرحبًا")'}</code></div>
            <div><strong>C++</strong><code>{'std::cout << "مرحبًا";'}</code></div>
            <div><strong>JavaScript</strong><code>{'console.log("مرحبًا");'}</code></div>
          </div>
        </section>
      </div>
    </div>
  );
}
