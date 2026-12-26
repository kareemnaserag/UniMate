"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <div className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">استعادة الحساب</span>
        <h1>نسيت كلمة المرور؟</h1>
        <p>سيتم إنشاء رابط آمن إذا كان البريد مسجلًا. إرسال البريد يحتاج إعداد مزود بريد.</p>
        <form className="auth-form" onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setMessage("");
          setErrorMessage("");
          const form = new FormData(event.currentTarget);
          try {
            const response = await fetch("/api/auth/forgot", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: form.get("email") }),
            });
            const payload: unknown = await response.json();
            if (!response.ok) throw new Error("تعذر إنشاء طلب الاستعادة.");
            const result = typeof payload === "object" && payload !== null && "message" in payload
              ? String(payload.message)
              : "تم استلام الطلب.";
            setMessage(result);
          } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : "تعذر إنشاء طلب الاستعادة.");
          } finally {
            setPending(false);
          }
        }}>
          <label><span>البريد الجامعي</span><input name="email" type="email" required /></label>
          {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          <button className="primary-button" disabled={pending} type="submit">{pending ? "جارٍ المعالجة…" : "طلب الاستعادة"}</button>
        </form>
        <p className="auth-switch"><Link href="/login">العودة لتسجيل الدخول</Link></p>
      </section>
    </div>
  );
}
