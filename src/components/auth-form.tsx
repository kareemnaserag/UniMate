"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type AuthMode = "login" | "register";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");

    const formData = new FormData(event.currentTarget);
    const payload = {
      ...(isRegister ? { name: formData.get("name") } : {}),
      ...(isRegister ? { studentId: formData.get("studentId") } : {}),
      ...(isRegister ? { academicYear: Number(formData.get("academicYear")) } : {}),
      ...(isRegister ? { department: formData.get("department") } : {}),
      email: formData.get("email"),
      password: formData.get("password"),
    };

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "تعذر إتمام العملية. حاول مرة أخرى.";
        setErrorMessage(message);
        return;
      }

      if (isRegister) {
        setPending(false);
        setSuccessMessage("تم استلام طلب التسجيل وبانتظار موافقة إدارة المنصة.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Authentication request failed.", error);
      setErrorMessage("تعذر الاتصال بـ UniMate. تحقق من اتصالك وحاول مرة أخرى.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">{isRegister ? "بدء التسجيل" : "مرحبًا بعودتك"}</span>
        <h1>{isRegister ? "إنشاء حساب طالب" : "تسجيل الدخول إلى UniMate"}</h1>
        <p>
          {isRegister
            ? "أنشئ حسابًا طالبًا وادخل طلبك للمراجعة واعتماده من الإدارة."
            : "تابع إلى مقرراتك ومساحة دراستك الشخصية."}
        </p>

        <form className="auth-form" onSubmit={submit}>
          {isRegister && (
            <>
              <label>
                <span>الاسم الكامل</span>
                <input autoComplete="name" maxLength={80} name="name" required />
              </label>
              <label>
                <span>الرقم الجامعي</span>
                <input
                  maxLength={30}
                  minLength={3}
                  name="studentId"
                  pattern="[A-Za-z0-9_-]+"
                  required
                  title="استخدم 3 إلى 30 حرفًا أو رقمًا إنجليزيًا، أو شرطة سفلية أو واصلة."
                />
              </label>
              <label>
                <span>السنة الأكاديمية</span>
                <select name="academicYear" required defaultValue="1">
                  {[1, 2, 3, 4, 5, 6].map((year) => (
                    <option key={year} value={year}>السنة {year}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>القسم</span>
                <input maxLength={120} name="department" required />
              </label>
            </>
          )}
          <label>
            <span>البريد الجامعي</span>
            <input autoComplete="email" maxLength={254} name="email" required type="email" />
          </label>
          <label>
            <span>كلمة المرور</span>
            <input
              autoComplete={isRegister ? "new-password" : "current-password"}
              maxLength={128}
              minLength={isRegister ? 12 : 1}
              name="password"
              required
              type="password"
            />
            {isRegister && <small>استخدم 12 حرفًا على الأقل.</small>}
          </label>

          {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
          {successMessage && <p className="form-success" role="status">{successMessage}</p>}
          <button className="primary-button" disabled={pending} type="submit">
            {pending ? "يرجى الانتظار…" : isRegister ? "إنشاء الحساب" : "تسجيل الدخول"}
          </button>
        </form>

        {!isRegister && (
          <p className="auth-switch"><Link href="/forgot-password">نسيت كلمة المرور؟</Link></p>
        )}
        <p className="auth-switch">
          {isRegister ? "لديك حساب بالفعل؟" : "جديد على UniMate؟"}{" "}
          <Link href={isRegister ? "/login" : "/register"}>
            {isRegister ? "تسجيل الدخول" : "إنشاء حساب"}
          </Link>
        </p>
      </section>
    </div>
  );
}
