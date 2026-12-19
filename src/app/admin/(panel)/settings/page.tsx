import { connection } from "next/server";
import { changePasswordAction, saveContentAction, saveSettingsAction } from "@/app/admin/actions";
import ActionForm, { Submit } from "@/components/admin/ActionForm";
import { Field, PageTitle, Panel, smallBtn, smallInput } from "@/components/admin/ui";
import { CONTENT_KEYS, CONTENT_LABELS, defaultContent } from "@/lib/i18n";
import { getSettings, getStoredContent } from "@/lib/settings";

export const instant = false;

export default async function SettingsPage() {
  await connection(); // always render at request time
  const [s, stored] = await Promise.all([getSettings(), getStoredContent()]);

  return (
    <div className="max-w-4xl space-y-6">
      <PageTitle>Settings</PageTitle>

      <Panel title="Booking">
        <ActionForm action={saveSettingsAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Default session length (minutes)"><input type="number" name="defaultSessionMinutes" defaultValue={s.defaultSessionMinutes} min={10} max={240} className={smallInput} /></Field>
            <Field label="Hold time while entering the code (minutes)"><input type="number" name="holdMinutes" defaultValue={s.holdMinutes} min={3} max={30} className={smallInput} /></Field>
            <Field label="Reminder before session (minutes)"><input type="number" name="reminderMinutes" defaultValue={s.reminderMinutes} min={10} max={1440} className={smallInput} /></Field>
            <Field label="Show slots up to (days ahead)"><input type="number" name="bookingWindowDays" defaultValue={s.bookingWindowDays} min={1} max={365} className={smallInput} /></Field>
            <Field label="Hide slots starting within (minutes)" hint="Stops last-minute bookings."><input type="number" name="minNoticeMinutes" defaultValue={s.minNoticeMinutes} min={0} className={smallInput} /></Field>
            <Field label="Contact email for cancellations"><input type="email" name="contactEmail" defaultValue={s.contactEmail} className={smallInput} required /></Field>
          </div>
          <Field label="Default meeting link (optional)" hint="If set, every new confirmation includes this link. Leave empty to add links one by one.">
            <input type="url" name="defaultMeetingLink" defaultValue={s.defaultMeetingLink} placeholder="https://teams.microsoft.com/…" className={smallInput} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="notifyAdminOnBooking" defaultChecked={s.notifyAdminOnBooking} className="accent-calm-700" />
            Email me when a new appointment is confirmed
          </label>
          <Submit className={smallBtn}>Save booking settings</Submit>
        </ActionForm>
      </Panel>

      <Panel title="Website text">
        <p className="mb-4 text-sm text-slate-600">
          Leave a field empty to use the default text (shown greyed out). <code className="rounded bg-slate-100 px-1">{"{contactEmail}"}</code> is replaced with the contact email.
        </p>
        <ActionForm action={saveContentAction} className="space-y-6">
          {CONTENT_KEYS.map((key) => (
            <fieldset key={key} className="rounded-xl bg-sand-100 p-4">
              <legend className="px-1 text-sm font-semibold text-calm-900">{CONTENT_LABELS[key]}</legend>
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="English">
                  <textarea name={`en.${key}`} rows={key === "heroTitle" ? 1 : 4} defaultValue={stored.en?.[key] ?? ""} placeholder={defaultContent.en[key]} className={smallInput} maxLength={3000} />
                </Field>
                <Field label="বাংলা">
                  <textarea name={`bn.${key}`} rows={key === "heroTitle" ? 1 : 4} defaultValue={stored.bn?.[key] ?? ""} placeholder={defaultContent.bn[key]} className={smallInput} maxLength={3000} lang="bn" />
                </Field>
              </div>
            </fieldset>
          ))}
          <Submit className={smallBtn}>Save website text</Submit>
        </ActionForm>
      </Panel>

      <Panel title="Admin password">
        <ActionForm action={changePasswordAction} className="grid max-w-md gap-3" resetOnSuccess>
          <Field label="Current password"><input type="password" name="current" autoComplete="current-password" className={smallInput} required /></Field>
          <Field label="New password" hint="At least 10 characters."><input type="password" name="next" autoComplete="new-password" minLength={10} className={smallInput} required /></Field>
          <Field label="Repeat new password"><input type="password" name="confirm" autoComplete="new-password" minLength={10} className={smallInput} required /></Field>
          <div><Submit className={smallBtn}>Change password</Submit></div>
        </ActionForm>
      </Panel>
    </div>
  );
}
