"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  studentId: z.string().nullable(),
  academicYear: z.number().nullable(),
  department: z.string().nullable(),
  status: z.enum(["PENDING", "ACTIVE", "REJECTED", "DISABLED", "SUSPENDED"]),
  lastLoginAt: z.string().nullable(),
  createdAt: z.string(),
  roles: z.array(z.string()),
});
const responseSchema = z.object({
  users: z.array(userSchema),
  pagination: z.object({ page: z.number(), pageSize: z.number(), total: z.number(), pageCount: z.number() }),
});
type AdminUser = z.infer<typeof userSchema>;

const statusLabels = {
  PENDING: "بانتظار الموافقة",
  ACTIVE: "مفعل",
  REJECTED: "مرفوض",
  DISABLED: "معطل",
  SUSPENDED: "معلق",
} as const;

export function AdminUsersManager() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadUsers() {
    setPending(true);
    setErrorMessage("");
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (query.trim()) params.set("q", query.trim());
      const response = await fetch(`/api/admin/users?${params.toString()}`, { cache: "no-store" });
      const payload: unknown = await response.json();
      if (!response.ok) throw new Error("تعذر تحميل المستخدمين.");
      const parsed = responseSchema.safeParse(payload);
      if (!parsed.success) throw new Error("استجابة المستخدمين غير صالحة.");
      setUsers(parsed.data.users);
    } catch (error) {
      console.error("Unable to load users.", error);
      setErrorMessage(error instanceof Error ? error.message : "تعذر تحميل المستخدمين.");
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadInitialUsers() {
      try {
        const response = await fetch("/api/admin/users", { cache: "no-store" });
        const payload: unknown = await response.json();
        if (!response.ok) throw new Error("تعذر تحميل المستخدمين.");
        const parsed = responseSchema.safeParse(payload);
        if (active && parsed.success) setUsers(parsed.data.users);
      } catch (error) {
        console.error("Unable to load users.", error);
        if (active) setErrorMessage(error instanceof Error ? error.message : "تعذر تحميل المستخدمين.");
      } finally {
        if (active) setPending(false);
      }
    }
    void loadInitialUsers();
    return () => { active = false; };
  }, []);

  async function updateStatus(user: AdminUser, nextStatus: AdminUser["status"]) {
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      let reason: string | undefined;
      if (nextStatus === "REJECTED") {
        reason = window.prompt("أدخل سبب رفض الطلب (اختياري)")?.trim() || undefined;
      }
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, reason }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const error = z.object({ error: z.string() }).safeParse(payload);
        throw new Error(error.success ? error.data.error : "تعذر تحديث حالة الحساب.");
      }
      await loadUsers();
      setSuccessMessage("تم تحديث حالة الحساب.");
    } catch (error) {
      console.error("Unable to update user.", error);
      setErrorMessage(error instanceof Error ? error.message : "تعذر تحديث حالة الحساب.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">إدارة المنصة</span>
        <h1>إدارة الطلاب والحسابات</h1>
        <p>اعتماد طلبات التسجيل وتعليق الحسابات واستعراض معلومات الطلاب.</p>
      </section>

      <section className="surface-card admin-user-toolbar">
        <label>
          <span>الحالة</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">كل الحالات</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          <span>بحث</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="الاسم أو البريد أو الرقم الجامعي" />
        </label>
        <button className="primary-button" disabled={pending} onClick={() => void loadUsers()} type="button">
          بحث
        </button>
      </section>

      {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
      {successMessage && <p className="form-success" role="status">{successMessage}</p>}

      <section className="surface-card admin-list-card">
        <div className="card-heading">
          <div><span className="eyebrow">الحسابات المسجلة</span><h2>قائمة الطلاب</h2></div>
          <span className="content-count">{users.length}</span>
        </div>
        {users.length === 0 ? (
          <div className="admin-empty">{pending ? "جارٍ تحميل الحسابات…" : "لا توجد حسابات مطابقة."}</div>
        ) : (
          <div className="admin-subject-list">
            {users.map((user) => (
              <article className="admin-user-row" key={user.id}>
                <div className="admin-subject-copy">
                  <strong>{user.name}</strong>
                  <span>{user.email} · {user.studentId || "بدون رقم جامعي"} · {user.department || "القسم غير محدد"}</span>
                </div>
                <span className={`status-badge status-${user.status.toLowerCase()}`}>{statusLabels[user.status]}</span>
                <div className="admin-row-actions">
                  {user.status === "PENDING" && (
                    <>
                      <button className="text-button" disabled={pending} onClick={() => updateStatus(user, "ACTIVE")} type="button">اعتماد</button>
                      <button className="text-button danger-text" disabled={pending} onClick={() => updateStatus(user, "REJECTED")} type="button">رفض</button>
                    </>
                  )}
                  {user.status === "ACTIVE" && (
                    <button className="text-button danger-text" disabled={pending} onClick={() => updateStatus(user, "SUSPENDED")} type="button">تعليق</button>
                  )}
                  {user.status === "SUSPENDED" && (
                    <button className="text-button" disabled={pending} onClick={() => updateStatus(user, "ACTIVE")} type="button">استعادة</button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
