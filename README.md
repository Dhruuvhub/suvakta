# Suvakta Project

Welcome to the Suvakta project repository! This full-stack application is composed of a modern frontend built with React and Vite, and a robust backend powered by Node.js, Prisma, and TypeScript.

## Deploying to Vercel

Use the repository root as the Vercel project root. Keep project-level build,
install and output overrides unset. [vercel.json](./vercel.json) builds two
services in one deployment. Express handles `/api/*` with the full path
preserved. Vite serves assets and falls back to `index.html` for React routes.
The browser uses relative URLs, so it needs no API hostname.

Set these server secrets in Vercel for each environment you deploy.

- `DATABASE_URL` should be a working PostgreSQL connection string for that
  environment. Use the Supabase transaction pooler for hosted functions.
- `JWT_SECRET` and `JWT_REFRESH_SECRET` should be independent random secrets.
  Keep production values separate from development and preview values.

Use a separate database for previews. The backend build generates Prisma
Client from the schema. It does not migrate or seed the database.

After deployment, open `/login` directly and check that `GET /api/health`
returns JSON. An empty JSON object sent to `POST /api/auth/signin` should
return HTTP 400 with an email validation message. Check `GET /api/public/team`
separately to verify database connectivity. The health check does not query PostgreSQL.

For local development, run `npm run dev` in each folder after installing
dependencies and running `npm run db:generate` in `backend`. Vite forwards
`/api` to Express on port 5000.

## 📁 Project Structure

The project is organized into two main directories:

```
DU/
├── backend/            # Backend server code
│   ├── prisma/         # Database schema and migrations
│   ├── src/            # Backend source code (e.g., db.ts)
│   ├── package.json    # Backend dependencies
│   └── tsconfig.json   # TypeScript configuration
└── frontend/           # Frontend client code
    ├── src/
    │   ├── components/ # Reusable UI components (e.g., ErrorBoundary, SmoothScroll, etc.)
    │   ├── context/    # React context providers (AuthContext, TransitionContext)
    │   ├── hooks/      # Custom React hooks
    │   ├── lib/        # Utility functions and library wrappers
    │   ├── pages/      # Main application pages
    │   └── sections/   # Page sections (e.g., Hero, Navbar, Footer)
    ├── package.json    # Frontend dependencies
    ├── tailwind.css    # Tailwind CSS configuration and styles
    └── vite.config.ts  # Vite build configuration
```

## Member portal setup

On a database with the original Suvakta tables, apply each migration once in
the Supabase SQL editor before deploying the portal.

1. [`club-portal.sql`](backend/prisma/club-portal.sql) adds club events and attendance.
2. [`profile-reviews.sql`](backend/prisma/profile-reviews.sql) adds member
   details, career totals, conference records and profile change requests.
3. [`member-access.sql`](backend/prisma/member-access.sql) adds password reset
   requests and session versioning.
4. [`resources.sql`](backend/prisma/resources.sql) adds private PDF storage and
   review decisions for the signed-in library at `/resources`. Apply it once.
5. [`allow-multiple-profile-requests.sql`](backend/prisma/allow-multiple-profile-requests.sql)
   lets a member submit more than one profile change for review.
6. [`homepage-message.sql`](backend/prisma/homepage-message.sql) stores the shared homepage message.
7. [`mun-experience.sql`](backend/prisma/mun-experience.sql) adds delegation
   progress, Executive Board B, Verbal Mention and conference positions.
   Existing wins and Honourable Mention totals stay in place. Check older
   profiles with members because the editor previously labelled wins as
   Executive Board experience and grouped both types of mention together.

Admins can change the text beside the sun under **My profile → Homepage message**.
The next homepage visit uses the saved text in both the intro and the badge.

Both members and admins can submit PDFs up to 4 MB. All submissions start
pending. Admins can read and review them in **Resources → Review queue**.
Only approval publishes a PDF to the library. The uploader can check the
status and any rejection reason under **My uploads**. Files are stored as
PostgreSQL bytes. Deleting an account also removes its uploads.

The reader and admin preview use the same authenticated page endpoint. PDFium
renders one page at a time on the server. Sharp adds a viewer-specific code
and returns a WebP image with private, no-store caching. The original PDF stays
on the server. Readers can still capture images or screenshots. This image-only
view also limits text selection, search and screen-reader access.

These migrations enable row-level security on the new tables. Express uses
the server database role. Regenerate the local client with
`npm run db:generate --prefix backend` and restart the API.

Self-registration at `/signup` creates a pending application. An admin must
approve it under **Admin → New accounts** before the member can sign in. College email is
optional and separate from the sign-in email. The society designation
does not grant admin access.
Use an existing admin account to sign in at `/admin`. If there is no admin,
have the database owner verify the intended member's identity and set only
that account's `User.role` to `admin`.

### Member access

Use **Forgot password?** on the member login page. Enter the registered
sign-in email and a new password twice. Keep the request tab open for
the decision. A code lasts 24 hours. The request page gives the same
response for unknown addresses and admin accounts to protect account privacy.
Up to three requests can be active per member. Contact an admin if the
request is missing. There is no automatic email or SMS delivery.

In **Admin → Password resets**, verify identity in person or by reaching
out through an existing trusted contact. Anyone can request a reset using
another person's email, so a code alone cannot establish identity. Ask
the verified member for the full code from their request, never their
password. Approving replaces the password hash, ends prior sessions and
cancels other pending resets. Rejecting requires a reason. Completed
requests retain no password hashes. Expired records are removed on the
next reset submission.

Under **Admin → Calendar & members**, select **Delete member** and type
the sign-in email to confirm. Deletion permanently removes the account
and linked member records. Club events and other accounts remain.

### Member profiles

The roster, leaderboard and signed-in homepage use member accounts with
sign-in credentials. Applicants appear on these lists after approval.

Members can submit multiple profile change requests in `/profile`.
The profile and dashboard show decisions for seven days after review.
Pending requests stay visible until reviewed. Older decisions remain in the database.
The approved record stays visible while the request is pending. Admins
can edit a member directly or review changes at `/admin`. Rejections require
a reason that the member can see. If an admin has already edited a requested
field, reject the outdated request and ask the member to resubmit.

Profile photos must be JPEG, PNG or WebP files smaller than 500,000 bytes.
Drag or use the arrow keys to position the photo, then pinch or use the
zoom slider. Choose **Use photo** to confirm the crop or **Adjust crop**
to change it again. The round guide shows how the avatar
appears. Tapping a photo opens the full saved square.

The browser sends only the selected 384 × 384 JPEG. The API checks the
decoded size. Supabase Postgres stores the photo in `User.avatarUrl`.
Members can change or remove their own photo directly in **My profile**,
even during a pending review. **Use photo** and **Remove photo** save
immediately. Only other profile changes require approval. Signed-in
members can see the saved photo on the leaderboard.

Members can edit delegation counts and conference positions in **My profile →
Request changes**. Progress bars show goals of four official and one unofficial
delegation. Higher counts are saved in full. Admin edits take effect on save.
Member requests take effect on approval. Enter award totals separately from
conference descriptions to include them in the leaderboard.

The `/dashboard` activity history and standings are read-only. At `/admin`,
use **New event → Add another event** to schedule up to 20 events together.
Future events appear under **Coming up**. Select an event to save each member's
attendance, optional award, placement and event points. Attendance opens on the
event date in India. Clearing attendance removes the result. Deleting an
event removes every result associated with it.

## 📄 Pages

The frontend application consists of the following key pages:

### 1. Home Page (`/`)
The landing page of the application, designed with smooth scrolling and engaging sections.
- **Path:** `/`
- **Sections:** Navbar, Hero, Sponsors Marquee, About, Speakers, Expectations, Community, Love, FAQ, Call to Action, and Footer.

### 2. Login Page (`/login`)
A dedicated authentication page for users to sign in.
- **Path:** `/login`
- **Features:** Member and admin sign-in with separate dashboard destinations.

### 3. Leaderboard Page (`/leaderboard`)
A protected page that displays all-time standings.
- **Path:** `/leaderboard`
- **Features:** 
  - Requires user authentication (Protected Route).
  - Approved profile results earn points per occurrence. Best Delegate earns 10,
    Executive Board B 8, High Commendation 5, Special Mention 3, Honourable
    Mention 2 and Verbal Mention 1. Attendance, wins, event points and
    delegation counts carry no additional points.
  - Equal positive scores share a rank. Members without points remain unranked.

## ✨ Features

- **Modern & Responsive UI:** Built with Tailwind CSS and custom UI components to ensure an immersive aesthetic experience.
- **Smooth Scrolling & Animations:** Integrates Lenis for smooth scrolling, along with floating badges and scroll line animations to engage users.
- **Authentication:** Protected routing built in to secure sensitive pages (like the Leaderboard) using React Context.
- **Robust Backend:** A TypeScript-based backend featuring Prisma for a strictly typed ORM and robust database interactions.
- **Scalable Architecture:** Clean separation of concerns with a dedicated frontend and backend, structured with reusable components and organized contexts.

---

*This README was automatically generated to help you quickly understand the layout and features of the Suvakta project.*
