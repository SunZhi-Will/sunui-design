"use server";

import { revalidatePath } from "next/cache";

import { isAdmin } from "@/lib/admin";
import { deleteFeedback, setFeedbackStatus } from "@/lib/feedback";

export async function markFeedback(formData: FormData) {
  if (!(await isAdmin())) return;
  const id = String(formData.get("id") ?? "");
  await setFeedbackStatus(id, formData.get("status") === "done" ? "done" : "open");
  revalidatePath("/admin/feedback");
}

export async function removeFeedback(formData: FormData) {
  if (!(await isAdmin())) return;
  await deleteFeedback(String(formData.get("id") ?? ""));
  revalidatePath("/admin/feedback");
}
