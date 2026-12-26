"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LectureCompleteButton({ lectureId }: { lectureId: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "pending" | "done" | "error">("idle");

  async function complete() {
    setStatus("pending");
    try {
      const response = await fetch(`/api/lectures/${lectureId}/complete`, { method: "POST" });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) throw new Error("تعذر تسجيل الإكمال.");
      setStatus("done");
    } catch (error) {
      console.error("Unable to complete lecture.", error);
      setStatus("error");
    }
  }

  return (
    <button
      className={status === "done" ? "primary-button complete-button completed" : "primary-button complete-button"}
      disabled={status === "pending" || status === "done"}
      onClick={complete}
      type="button"
    >
      {status === "done" ? "تم إكمال المحاضرة" : status === "pending" ? "جارٍ التسجيل…" : "تسجيل المحاضرة كمكتملة"}
    </button>
  );
}
