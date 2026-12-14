
<h1 align="center">SANKETRA – Beyond Prediction. Into Prevention.</h1>

<h3 align="center">A Student Wellbeing Early Intervention Companion</h3>

<p align="center">
  <a href="https://sanketra-two.vercel.app/">
    <img src="https://img.shields.io/badge/EXPLORE-LIVE%20PROTOTYPE-0D9488?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Prototype">
  </a>
  <a href="https://youtu.be/1jmNIqQ04-A">
    <img src="https://img.shields.io/badge/WATCH-PROJECT%20PRESENTATION-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube Presentation">
  </a>
  <a href="https://github.com/Geethikadasari7/SANKETRA">
    <img src="https://img.shields.io/badge/VIEW-SOURCE%20CODE-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Supabase-Backend-3FCF8E?style=flat-square&logo=supabase" alt="Supabase">
  <img src="https://img.shields.io/badge/Deployment-Vercel-black?style=flat-square&logo=vercel" alt="Vercel">
</p>

---

## About SANKETRA

Student disengagement rarely happens overnight. It often begins with subtle changes in attendance, academic participation, daily routines, and personal wellbeing.

These signals can go unnoticed until students face significant challenges.

**SANKETRA aims to change that.**

SANKETRA is a student-centred early intervention companion designed to help educational institutions identify changes in individual student engagement, encourage voluntary wellbeing check-ins, generate explainable alerts, and connect students with timely mentor support.

Instead of comparing students against one another, SANKETRA focuses on individual engagement patterns and personal baselines.

**Our vision is simple: Notice earlier. Listen better. Support meaningfully.**

## The Problem

Educational institutions face several challenges in identifying and supporting students who may be experiencing disengagement:

- Early changes in student engagement can go unnoticed.
- Every student has different behavioural and academic patterns.
- Students may hesitate to communicate personal difficulties.
- Mentors need meaningful context to understand student concerns.
- Sensitive wellbeing information requires appropriate privacy controls.
- Interventions need consistent follow-up.

SANKETRA brings these elements together in one connected platform.

## Our Approach

SANKETRA follows five stages:

| Stage | Description |
|---|---|
| **NOTICE** | Identify changes in a student's personal engagement baseline. |
| **LISTEN** | Enable voluntary student wellbeing check-ins. |
| **UNDERSTAND** | Explain the indicators contributing to an alert. |
| **CONNECT** | Help authorized mentors provide appropriate support. |
| **FOLLOW UP** | Track referrals and intervention progress. |

## Key Features

### 1. Personal Baseline Intelligence

Recognizes changes in an individual's engagement patterns instead of comparing students against one another.

### 2. Explainable Alerts

Highlights the indicators contributing to detected changes, helping mentors understand why attention may be needed.

### 3. Silent Signal

Provides students with a voluntary channel to communicate their wellbeing and indicate whether they would like support.

### 4. Mentor Dashboard

Allows authorized mentors to review permitted student information, receive notifications, manage referrals, and monitor follow-ups.

### 5. Privacy-First Controls

Provides student sharing preferences and protects private personal reflections through database-level security.

### 6. Follow-up Management

Tracks intervention progress through the workflow:

`New → Reviewed → Contacted → Referred → Resolved`

## How It Works

1. Student engagement information is recorded.
2. The platform considers changes against the student's personal baseline.
3. Students can voluntarily submit a Silent Signal check-in.
4. Relevant alerts become available to authorized mentors according to applicable privacy controls.
5. Mentors review the information and decide on appropriate support.
6. Referrals and follow-up progress are tracked.
7. Relevant updates are synchronized across the application.

SANKETRA is designed to support mentors and counsellors, not replace human judgement or care.

## User Roles

| User | Capabilities |
|---|---|
| **Student** | Personal dashboard, voluntary check-ins, privacy preferences, and updates. |
| **Mentor** | Permitted student insights, alerts, referrals, and follow-up tracking. |
| **Administrator** | Mentor approval, student assignment, access administration, and platform management. |

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| Data Visualization | Recharts |
| Icons | Lucide Icons |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Authorization | PostgreSQL Row Level Security (RLS) |
| Real-time Updates | Supabase Realtime |
| Hosting | Vercel |

## System Architecture

```mermaid
flowchart TD
    A[Student / Mentor / Administrator] --> B[React + TypeScript Frontend]
    B --> C[Supabase Authentication]
    B --> D[Application Services]
    D --> E[PostgreSQL Database]
    E --> F[Row Level Security]
    E --> G[Database Triggers]
    E --> H[Supabase Realtime]
    H --> I[Live Notifications and Updates]
    F --> J[Role-Based Data Access]
    J --> B
```

## Privacy and Security

Student wellbeing information requires careful handling. Privacy is a core design principle of SANKETRA.

- PostgreSQL Row Level Security controls access to protected records.
- Private personal journal notes are isolated at the database security layer.
- Mentor privileges cannot be self-assigned and require administrator approval.
- Students can control whether permitted check-in information is shared.
- SANKETRA does not provide clinical mental-health diagnoses or clinical risk scores.
- The application does not use LocalStorage as a substitute database or fake API responses.
- Supabase service-role keys must never be exposed in frontend source code.

**Our principle: Technology should support human care, not replace it.**

## Getting Started

### Prerequisites

- Node.js and npm
- Git
- A Supabase account

### 1. Clone the Repository

```bash
git clone https://github.com/Geethikadasari7/SANKETRA.git
cd SANKETRA
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Supabase

Create a project at [Supabase](https://supabase.com).

Obtain your Project URL and anon public key from Project Settings.

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Never expose your Supabase `service_role` key in frontend source code.

### 4. Run Database Migrations

Open the Supabase Dashboard SQL Editor and execute these files in numerical order:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_and_triggers.sql`
3. `supabase/migrations/003_demo_seed_rpc.sql`

### 5. Configure Authentication

In Supabase Authentication → URL Configuration, configure:

- Site URL: `http://localhost:5173`
- Redirect URL: `http://localhost:5173/**`
- Your production Vercel URL and its redirect pattern.

### 6. Start the Application

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## Deployment

SANKETRA uses Vercel for frontend hosting and Supabase for backend services.

1. Import the GitHub repository into Vercel.
2. Configure the required environment variables.
3. Verify Supabase authentication redirect URLs.
4. Deploy the application.

The Vite production build is generated in the `dist/` directory.

## Verification Checklist

The application includes end-to-end verification scenarios for:

- Landing page and contact form.
- Student registration and verification.
- Mentor registration and administrator approval.
- Student–mentor assignment.
- Real-time check-in and mentor notifications.
- Referral and follow-up synchronization.
- Privacy settings and private journal isolation.
- Password recovery.

## Project Links

| Resource | Link |
|---|---|
| Live Prototype | [Explore SANKETRA](https://sanketra-two.vercel.app/) |
| GitHub Repository | [View Source Code](https://github.com/Geethikadasari7/SANKETRA) |
| YouTube Presentation | [Watch Team 91's Project Pitch](https://youtu.be/1jmNIqQ04-A) |
| Google Drive Recording | [Watch Recorded Presentation](https://drive.google.com/file/d/1yQLbazrIMN92wdOBs4MOgaxowZkWU7iD) |

---

## Developed By

**Team 91 | ServiceNow Co-Innovation Day 2026**  
**Track 02 – Early Warning System**

| Team Member | Institution | Email |
|---|---|---|
| **Geethika Dasari (Team Lead)** | Pragati University, Andhra Pradesh | [geethikaadasari@gmail.com](mailto:geethikaadasari@gmail.com) |
| **Kruthika** | Sreenidhi University, Hyderabad | [kruthika18@gmail.com](mailto:kruthika18@gmail.com) |
| **Ananya** | Maharishi Markandeshwar University, Haryana | [ananya12bansal@gmail.com](mailto:ananya12bansal@gmail.com) |
| **Likith Gowda** | Dayananda Sagar University, Karnataka | [vinuthay.k2019@gmail.com](mailto:vinuthay.k2019@gmail.com) |
| **Vaibhav Budhia** | Bennett University, Uttar Pradesh | [vaibhavbudhia21@gmail.com](mailto:vaibhavbudhia21@gmail.com) |
| **Kalaiarasi Sankaran** | Karpagam University, Tamil Nadu | [kalaiarasisankaran@gmail.com](mailto:kalaiarasisankaran@gmail.com) |

## Acknowledgements

We sincerely thank **ServiceNow** for providing us with the opportunity to participate in Co-Innovation Day 2026 and develop a solution addressing an important challenge in student wellbeing.

We are grateful to our respective institutions, mentors, and everyone who supported Team 91 throughout this journey.

This project is currently shared for educational, demonstration, and evaluation purposes.


---

<p align="center">
  <strong>SANKETRA – Beyond Prediction. Into Prevention.</strong><br>
  <em>Notice earlier. Listen better. Support meaningfully.</em>
</p>
