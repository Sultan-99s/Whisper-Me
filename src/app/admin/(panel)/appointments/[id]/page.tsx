import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  cancelAction,
  deleteAppointmentAction,
  meetingLinkAction,
  rescheduleAction,
  resendConfirmationAction,
  setStatusAction,
} from "@/app/admin/actions";
import ActionForm, { Submit } from "@/components/admin/ActionForm";
import { dangerBtn, Field, ghostBtn, PageTitle, Panel, smallBtn, smallInput, StatusBadge } from "@/components/admin/ui";
import { freeFutureSlots } from "@/lib/admin-data";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime, formatTime, isFuture } from "@/lib/time";

export const instant = false;

export default async function AppointmentPage({ params }: PageProps<"/admin/appointments/[id]">) {
  await connection(); // always render at request time
  const { id } = await params;
  const a = await prisma.appointment.findUnique({ where: { id } });
  if (!a) notFound();
  const slots = await freeFutureSlots();
  const isUpcoming = isFuture(a.startsAt);
  const active = a.status === "CONFIRMED" || a.status === "PENDING";

  return (
    <div className="max-w-3xl">
      <Link href="/admin/appointments" className="mb-3 inline-block text-sm text-calm-700 hover:underline">
        ← All appointments
      </Link>
      <PageTitle actions={<StatusBadge status={a.status} />}>
        {formatDate(a.startsAt, "en")}, {formatTime(a.startsAt, "en")}
      </PageTitle>

      <Panel className="mb-4">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Email</dt><dd className="font-medium break-all">{a.email}</dd></div>
          <div><dt className="text-slate-500">Length</dt><dd className="font-medium">{a.durationMin} minutes</dd></div>
          <div><dt className="text-slate-500">Email verified</dt><dd className="font-medium">{a.verified ? `Yes, ${formatDateTime(a.verifiedAt!, "en")}` : "No"}</dd></div>
          <div><dt className="text-slate-500">Language</dt><dd className="font-medium">{a.lang === "bn" ? "Bangla" : "English"}</dd></div>
          <div><dt className="text-slate-500">Confirmation email</dt><dd className="font-medium">{a.confirmationSentAt ? formatDateTime(a.confirmationSentAt, "en") : "Not sent"}</dd></div>
          <div><dt className="text-slate-500">Reminder email</dt><dd className="font-medium">{a.reminderSentAt ? formatDateTime(a.reminderSentAt, "en") : "Not sent yet"}</dd></div>
          <div><dt className="text-slate-500">Booked</dt><dd className="font-medium">{formatDateTime(a.createdAt, "en")}</dd></div>
        </dl>
      </Panel>

      <div className="grid gap-4">
        <Panel title="Meeting link">
          <ActionForm action={meetingLinkAction} className="space-y-3">
            <input type="hidden" name="id" value={a.id} />
            <input name="link" type="url" defaultValue={a.meetingLink ?? ""} placeholder="https://teams.microsoft.com/…" className={smallInput} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="send" defaultChecked={a.status === "CONFIRMED"} className="accent-calm-700" />
              Email the link (with a calendar invite) to the visitor
            </label>
            <Submit className={smallBtn}>Save link</Submit>
          </ActionForm>
        </Panel>

        <Panel title="Status">
          <div className="flex flex-wrap gap-2">
            {a.status !== "CONFIRMED" && a.status !== "COMPLETED" && (
              <ActionForm action={setStatusAction}>
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="status" value="CONFIRMED" />
                <Submit className={smallBtn}>Confirm</Submit>
              </ActionForm>
            )}
            {a.status !== "COMPLETED" && (
              <ActionForm action={setStatusAction}>
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="status" value="COMPLETED" />
                <Submit className={ghostBtn}>Mark completed</Submit>
              </ActionForm>
            )}
            {a.status !== "MISSED" && (
              <ActionForm action={setStatusAction}>
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="status" value="MISSED" />
                <Submit className={ghostBtn}>Mark missed</Submit>
              </ActionForm>
            )}
            {a.status === "CONFIRMED" && (
              <ActionForm action={resendConfirmationAction}>
                <input type="hidden" name="id" value={a.id} />
                <Submit className={ghostBtn}>Resend confirmation email</Submit>
              </ActionForm>
            )}
          </div>
        </Panel>

        {active && (
          <Panel title="Reschedule">
            {slots.length === 0 ? (
              <p className="text-sm text-slate-500">
                There are no free future slots. <Link href="/admin/slots" className="text-calm-700 underline">Open a slot first</Link>.
              </p>
            ) : (
              <ActionForm action={rescheduleAction} className="space-y-3">
                <input type="hidden" name="id" value={a.id} />
                <Field label="New time">
                  <select name="slotId" className={smallInput} required>
                    {slots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {formatDateTime(s.startsAt, "en")} ({s.durationMin} min){s.enabled ? "" : " — closed to the public"}
                      </option>
                    ))}
                  </select>
                </Field>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="notify" defaultChecked className="accent-calm-700" /> Email the new time to the visitor
                </label>
                <Submit className={smallBtn}>Move appointment</Submit>
              </ActionForm>
            )}
          </Panel>
        )}

        {active && (
          <Panel title="Cancel">
            <ActionForm action={cancelAction} confirm="Cancel this appointment?" className="space-y-3">
              <input type="hidden" name="id" value={a.id} />
              <Field label="Message to include (optional)">
                <textarea name="note" rows={2} className={smallInput} maxLength={1000} />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="notify" defaultChecked={isUpcoming} className="accent-calm-700" /> Email the visitor about the cancellation
              </label>
              <Submit className={dangerBtn}>Cancel appointment</Submit>
            </ActionForm>
          </Panel>
        )}

        <Panel title="Delete">
          <p className="mb-3 text-sm text-slate-600">Removes this appointment and its email address permanently. No email is sent.</p>
          <ActionForm action={deleteAppointmentAction} confirm="Delete this appointment permanently?">
            <input type="hidden" name="id" value={a.id} />
            <Submit className={dangerBtn}>Delete permanently</Submit>
          </ActionForm>
        </Panel>
      </div>
    </div>
  );
}
