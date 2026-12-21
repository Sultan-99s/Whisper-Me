# Whisper-Me

A free, anonymous counseling appointment platform in Bangla and English.

Visitors book a session without an account. They choose an open time, enter only an email address, and confirm it with a 6-digit code. Urgent requests go to a separate queue for the counselor. One shared admin login manages everything from the dashboard.

Everything runs on free plans: **Vercel** (website), **Supabase** (database), **Gmail** (emails) and **cron-job.org** (reminder timer).

---

## What it does

**For visitors** (`/bn` and `/en`)
- Book: choose a date and time, enter an email, and enter the 6-digit code. The time is held for 10 minutes while they do this. If the code isn't entered in time, the slot opens up again.
- One upcoming appointment per email address. Two people can never book the same time: the database enforces this.
- Urgent request: an email and a short reason, verified with a code, then placed in the admin's priority queue.
- Emails: code, confirmation with a calendar invite, meeting link, a reminder 1 hour before, cancellation and reschedule notices. All in the visitor's language.
- To cancel, visitors email the platform. Only the admin can cancel.
- No names, ages, genders or accounts. No captcha: a hidden bot trap and rate limits protect the forms instead.

**For the admin** (`npm run admin`, on your own computer)
- Dashboard with today's appointments, urgent requests and simple statistics.
- Appointments: search by email, filter by status and date, table and calendar views, CSV export.
- For each appointment: confirm, cancel, reschedule, mark completed or missed, add the Teams link and email it, resend the confirmation, delete.
- Time slots: open many at once (for example 5–8 PM on chosen days), add one, close or reopen a single slot, block a period, delete free slots.
- Urgent requests: approve, reply by email, delete. Nothing is deleted automatically.
- Settings: session length, hold time, reminder time, booking window, default meeting link, all website text in both languages, and the admin password.

---

## Run it on your computer

You need Node.js 20 or newer and a PostgreSQL database. The free Supabase database from step 1 below works for this too.

```bash
npm install
cp .env.example .env      # then fill in the values (see below)
npm run db:migrate        # creates the tables
npm run dev               # open http://localhost:3000
```

Leave `SMTP_PASS` empty while developing. Emails, including the 6-digit codes, are then printed in the terminal instead of being sent.

---

## Put it online (all free)

### 1. Database: Supabase
1. Create a free account at <https://supabase.com> and a new project. Choose the Singapore region, which is closest to Bangladesh, and save the database password.
2. Open **Connect** and copy two connection strings into your `.env`:
   - **Transaction pooler** (port 6543) into `DATABASE_URL`, with `?pgbouncer=true` added at the end
   - **Session pooler** (port 5432) into `DIRECT_URL`
3. Run `npm run db:migrate` once to create the tables.

Free Supabase projects pause after 7 days without activity. The reminder timer in step 4 calls the site every 10 minutes, which keeps the database awake.

### 2. Email: Gmail
1. Sign in to **whisper.me.bd@gmail.com** and turn on **2-Step Verification** (Google Account → Security).
2. Go to <https://myaccount.google.com/apppasswords>, create an app password named "Whisper-Me", and copy the 16 characters.
3. Put it in `SMTP_PASS`, without spaces. Never use the normal Gmail password here.

Gmail allows about 500 emails a day, which is plenty for this service.

### 3. Website: Vercel
1. Push this project to a new GitHub repository.
2. At <https://vercel.com>, choose **Add New → Project** and import the repository.
3. Under **Environment Variables**, add every name from `.env.example` with your real values, except `ADMIN_USERNAME` and `ADMIN_PASSWORD`. The admin panel is switched off on the live site: run `npm run admin` on your own computer and open <http://localhost:3000/admin>. It uses the same database. Set `APP_URL` to the Vercel address, for example `https://whisper-me.vercel.app`.
4. Deploy. Each deploy applies any new database changes automatically.
5. On your own computer, run `npm run admin`, sign in at <http://localhost:3000/admin>, then **change the password in Settings**.

### 4. Reminder timer: cron-job.org
Vercel's free plan runs scheduled jobs only once a day, but reminders must go out 1 hour before each session.

1. Create a free account at <https://cron-job.org>.
2. Create a cron job:
   - URL: `https://YOUR-SITE/api/cron`
   - Schedule: every 10 minutes
   - Under **Advanced → Headers**, add `Authorization` with the value `Bearer YOUR_CRON_SECRET`
3. Save, then use **Test run**. The response should start with `{"ok":true`.

The `vercel.json` file also runs the same job once a day as a backup.

---

## Daily use

1. **Open slots** when you are free: Admin → Time slots → Open slots.
2. When someone books, you get an email. Open the appointment, paste the Teams meeting link, and leave "Email the link" ticked. The visitor receives the link and a calendar invite.
3. The visitor gets a reminder 1 hour before the session.
4. After the session, mark it **Completed** or **Missed**.
5. Every few months, use **Delete old data** on the Appointments page to keep stored data to a minimum.

To save time, put a recurring Teams link in Settings → **Default meeting link**. Every new confirmation then includes it automatically.

---

## Privacy and security notes

- Stored per appointment: email, date, time, status, verification state, meeting link and timestamps. Nothing else.
- Codes are stored only as one-way hashes. Rate-limit counters store hashed IP addresses and emails, never the raw values.
- The admin email for new urgent requests does not include the message or the email address.
- Urgent-request replies are sent by email and are not stored in the database.
- All database access happens on the server. The database password and keys never reach the browser.
- Every admin page, action and API route checks the admin session. Changing the password signs out every other device.

## Project structure

```
prisma/                 database schema and migrations
src/app/[lang]/         public pages (bn, en) and their server actions
src/app/admin/          admin login, dashboard and server actions
src/app/api/cron/       reminder and cleanup job
src/app/api/admin/      CSV export
src/components/         booking, urgent and admin interface pieces
src/lib/                booking rules, email templates, auth, settings, translations
```

Website text defaults live in `src/lib/i18n.ts`. Most of it can be edited from Admin → Settings without changing code.
