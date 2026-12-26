"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";

const profileSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  studentId: z.string().nullable(),
  academicYear: z.number().nullable(),
  department: z.string().nullable(),
  status: z.string(),
  themePreference: z.string(),
  localePreference: z.string(),
  approvedAt: z.string().nullable(),
  lastLoginAt: z.string().nullable(),
});
const responseSchema = z.object({ user: profileSchema });
type Profile = z.infer<typeof profileSchema>;

export function ProfileWorkspace() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/profile", { cache: "no-store" });
        const payload: unknown = await response.json();
        if (!response.ok) throw new Error("يجب تسجيل الدخول لإدارة الملف.");
        const parsed = responseSchema.safeParse(payload);
        if (!parsed.success) throw new Error("بيانات الملف غير صالحة.");
        setProfile(parsed.data.user);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "تعذر تحميل الملف.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setErrorMessage("");
    setSuccessMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          studentId: form.get("studentId") || null,
          academicYear: Number(form.get("academicYear")) || null,
          department: form.get("department") || null,
          themePreference: profile.themePreference,
          localePreference: "ar",
        }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const error = z.object({ error: z.string() }).safeParse(payload);
        throw new Error(error.success ? error.data.error : "تعذر حفظ البيانات.");
      }
      const parsed = responseSchema.safeParse(payload);
      if (!parsed.success) throw new Error("استجابة الملف غير صالحة.");
      setProfile(parsed.data.user);
      setSuccessMessage("تم حفظ بيانات الملف.");
    } catch (error) {
      console.error("Unable to save profile.", error);
      setErrorMessage(error instanceof Error ? error.message : "تعذر حفظ البيانات.");
    }
  }

  if (loading) return <div className="page-loading">جارٍ تحميل الملف…</div>;
  if (!profile) return (
    <section className="surface-card auth-required-card">
      <h2>سجل الدخول أولًا</h2>
      <p>{errorMessage || "الملف الشخصي متاح لحسابات الطلاب المفعلة."}</p>
      <Link className="primary-button" href="/login">تسجيل الدخول</Link>
    </section>
  );

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">حسابي</span>
        <h1>الملف الشخصي</h1>
        <p>حدّث بياناتك الجامعية وراجع حالة الحساب.</p>
      </section>
      <section className="admin-grid">
        <div className="surface-card admin-form-card">
          <form className="admin-form" onSubmit={save}>
            <label><span>الاسم الكامل</span><input name="name" defaultValue={profile.name} maxLength={80} required /></label>
            <label><span>البريد الجامعي</span><input value={profile.email} readOnly /></label>
            <label><span>الرقم الجامعي</span><input name="studentId" defaultValue={profile.studentId ?? ""} pattern="[A-Za-z0-9_-]+" maxLength={30} /></label>
            <label>
              <span>السنة الأكاديمية</span>
              <select name="academicYear" defaultValue={profile.academicYear?.toString() ?? "1"}>
                {[1, 2, 3, 4, 5, 6].map((year) => <option key={year} value={year}>السنة {year}</option>)}
              </select>
            </label>
            <label><span>القسم</span><input name="department" defaultValue={profile.department ?? ""} maxLength={120} /></label>
            {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
            {successMessage && <p className="form-success" role="status">{successMessage}</p>}
            <button className="primary-button" type="submit">حفظ البيانات</button>
          </form>
        </div>
        <aside className="surface-card admin-list-card">
          <div className="card-heading"><div><span className="eyebrow">حالة الحساب</span><h2>معلومات الحساب</h2></div></div>
          <div className="profile-status-list">
            <p><span>الحالة</span><strong>{profile.status === "ACTIVE" ? "مفعل" : profile.status === "PENDING" ? "بانتظار الموافقة" : profile.status}</strong></p>
            <p><span>تاريخ الموافقة</span><strong>{profile.approvedAt ? new Date(profile.approvedAt).toLocaleDateString("ar-EG") : "غير متاح"}</strong></p>
            <p><span>آخر دخول</span><strong>{profile.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleString("ar-EG") : "غير متاح"}</strong></p>
          </div>
        </aside>
      </section>
    </div>
  );
}
