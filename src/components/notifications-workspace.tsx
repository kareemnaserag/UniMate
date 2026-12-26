"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

const notificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  href: z.string().nullable(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
const responseSchema = z.object({ notifications: z.array(notificationSchema) });
type NotificationItem = z.infer<typeof notificationSchema>;

export function NotificationsWorkspace() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/notifications", { cache: "no-store" });
        if (response.status === 401) {
          router.push("/login");
          return;
        }
        const payload: unknown = await response.json();
        const parsed = responseSchema.safeParse(payload);
        if (active && parsed.success) setNotifications(parsed.data.notifications);
      } catch (error) {
        console.error("Unable to load notifications.", error);
        if (active) setErrorMessage("تعذر تحميل الإشعارات.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [router]);

  async function markRead(id: string) {
    const response = await fetch(`/api/notifications/${id}`, { method: "PATCH" });
    if (!response.ok) return;
    setNotifications((current) => current.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item));
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">التحديثات</span>
        <h1>الإشعارات</h1>
        <p>تحديثات الحساب والمقررات والمهام بحسب نشاط المنصة.</p>
      </section>
      <section className="surface-card admin-list-card">
        {loading ? (
          <div className="admin-empty">جارٍ تحميل الإشعارات…</div>
        ) : errorMessage ? (
          <div className="form-error" role="alert">{errorMessage}</div>
        ) : notifications.length === 0 ? (
          <div className="admin-empty">لا توجد إشعارات مسجلة.</div>
        ) : (
          <div className="admin-subject-list">
            {notifications.map((notification) => (
              <article className="notification-row" key={notification.id}>
                <div className="admin-subject-copy">
                  <strong>{notification.title}</strong>
                  <span>{notification.body}</span>
                  <small>{new Date(notification.createdAt).toLocaleString("ar-EG")}</small>
                </div>
                <button
                  className="text-button"
                  disabled={Boolean(notification.readAt)}
                  onClick={() => markRead(notification.id)}
                  type="button"
                >
                  {notification.readAt ? "تمت القراءة" : "تحديد كمقروء"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
