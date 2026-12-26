"use client";

import { useState } from "react";
import Link from "next/link";

export default function ResetPasswordPage() {
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  return (
    <div className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">كلمة مرور جديدة</span>
        <h1>تعيين كلمة المرور</h1>
        <p>أدخل رمز الاستعادة الذي حصلت عليه من مزود البريد عند إعداده.</p>
        <form className="auth-form" onSubmit={async (event) => {
          event.preventDefault();
          setMessage("");
          setErrorMessage("");
          const form = new FormData(event.currentTarget);
          try {
            const response = await fetch("/api/auth/reset", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token: form.get("token"), password: form.get("password") }),
            });
            const payload: unknown = await response.json();
            if (!response.ok) {
              const error = typeof payload === "object" && payload !== null && "error" in payload
                ? String(payload.error)
                : "تعذر تغيير كلمة المرور.";
              throw new Error(error);
            }
            setMessage("تم تغيير كلمة المرور بنجاح.");
          } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : "تعذر تغيير كلمة المرور.");
          }
        }}>
          <label><span>رمز الاستعادة</span><input name="token" minLength={32} maxLength={128} required /></label>
          <label><span>كلمة المرور الجديدة</span><input name="password" minLength={12} maxLength={128} type="password" required /></label>
          {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          <button className="primary-button" type="submit">تغيير كلمة المرور</button>
        </form>
        <p className="auth-switch"><Link href="/login">العودة لتسجيل الدخول</Link></p>
      </section>
    </div>
  );
}
