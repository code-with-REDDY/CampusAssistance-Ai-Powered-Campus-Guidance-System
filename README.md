<<<<<<< HEAD
# 🎓 Campus Assist — AI-Powered Campus Guidance System

<div align="center">

![Campus Assist Banner](https://img.shields.io/badge/Campus%20Assist-AI%20Powered-6C63FF?style=for-the-badge&logo=graduation-cap&logoColor=white)

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js)](https://nodejs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

**A smart student support web application** that helps students access campus services, get instant AI-powered answers, manage courses, and view timetables — all in one place.

</div>

---

## 📋 Table of Contents

1. [Project Overview](#-project-overview)
2. [Problem Statement](#-problem-statement)
3. [Solution & Purpose](#-solution--purpose)
4. [Key Features](#-key-features)
5. [Tech Stack](#-tech-stack)
6. [System Architecture](#-system-architecture)
7. [Installation & Setup](#-installation--setup)
8. [Usage Guide](#-usage-guide)
9. [Folder Structure](#-folder-structure)
10. [Future Enhancements](#-future-enhancements)
11. [Contributors](#-contributors)
12. [License](#-license)

---

## 📖 Project Overview

**Campus Assist** is a full-stack AI-powered campus guidance web application built for **Kalasalingam University** students, faculty, parents, and administrators. The platform centralizes all campus-related information and services into a single, modern interface — eliminating the need to browse multiple portals, bulletin boards, or contact forms to get answers.

At its core, Campus Assist features an **AI chatbot** (powered by Google Gemini 2.0 Flash) that handles natural language queries about admissions, fees, courses, placements, hostels, and more. The system also provides **role-based dashboards** tailored for students, faculty, parents, admins, and visitors.

---

## ❗ Problem Statement

Students on college campuses frequently struggle with:

- **Information overload** — campus details are spread across multiple websites, notice boards, and offices.
- **Delayed responses** — waiting for emails or office hours to get answers to simple questions.
- **Lack of a centralized portal** — no single place to view timetables, courses, announcements, and get AI support simultaneously.
- **Role-specific access** — different stakeholders (students, faculty, parents, admins) need different views of the same system.
- **Late-night or holiday queries** — no support available outside office hours.

These friction points reduce productivity, increase confusion, and negatively impact the overall campus experience.

---

## ✅ Solution & Purpose

**Campus Assist** solves these problems by providing:

- A **24/7 AI chatbot** that answers campus queries instantly using Google Gemini and falls back to an intent-based local model when the API is unavailable.
- **Role-based dashboards** so each user sees only what's relevant to them.
- **A unified portal** for courses, timetables, documents, and admin management.
- **Secure, authenticated access** via Supabase Auth — protecting sensitive data while still being accessible.
- **Persistent chat and streaming responses** for a natural, real-time conversation experience.

The goal is to make campus life smoother, faster, and more connected for everyone involved.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 🤖 **AI Chatbot** | Ask questions in plain English; powered by Gemini 2.0 Flash with automatic fallback |
| 🔒 **Role-Based Access** | Separate dashboards for Student, Faculty, Parent, Admin, and Visitor |
| 📚 **Course Management** | Browse and manage academic courses with credits and schedules |
| 🗓️ **Timetable Viewer** | View weekly class schedules with room and time details |
| 📄 **Document Upload** | Admins can upload course materials to Supabase Storage |
| 🔑 **Authentication** | Email/password sign-up and login via Supabase Auth |
| 🌗 **Dark/Light Mode** | Theme toggle powered by `next-themes` |
| 📱 **Responsive Design** | Fully responsive UI using TailwindCSS and Radix UI |
| ⚡ **Streaming Responses** | Chat responses stream word-by-word for a real-time feel |
| 🛡️ **Rate Limiting** | Backend request queue with circuit breaker to handle API limits |

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React 18** | UI library |
| **TypeScript** | Type-safe development |
| **Vite** | Lightning-fast build tool & dev server |
| **TailwindCSS** | Utility-first CSS framework |
| **Radix UI** | Accessible, headless UI components |
| **React Router v6** | Client-side routing |
| **TanStack Query** | Server-state management & caching |
| **React Hook Form + Zod** | Form handling and validation |
| **Lucide React** | Icon library |
| **Recharts** | Data visualization / charts |
| **Sonner** | Toast notifications |

### Backend
| Technology | Purpose |
|---|---|
| **Node.js** | JavaScript runtime |
| **Express.js** | REST API server |
| **Multer** | File upload middleware |
| **dotenv** | Environment variable management |
| **CORS** | Cross-origin resource sharing |

### Database & Auth
| Technology | Purpose |
|---|---|
| **Supabase** | PostgreSQL database, Auth, and Storage |
| **@supabase/supabase-js** | Supabase JavaScript client SDK |
| **Row-Level Security (RLS)** | Fine-grained data access policies |

### AI Services
| Technology | Purpose |
|---|---|
| **Google Gemini 2.0 Flash** | Primary AI chatbot engine |
| **OpenAI GPT-3.5 Turbo** | Optional secondary AI engine |
| **Intent-based Fallback** | Offline chatbot when APIs are unavailable |

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│                                                                 │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│   │  React + TS  │  │  React Router│  │  TanStack Query      │ │
│   │  Components  │  │  (Routing)   │  │  (Data Fetching)     │ │
│   └──────┬───────┘  └──────────────┘  └──────────────────────┘ │
└──────────│──────────────────────────────────────────────────────┘
           │  HTTP / REST / SSE (streaming)
           ▼
┌─────────────────────────────────────────────────────────────────┐
│               BACKEND  (Node.js / Express — Port 3001)          │
│                                                                 │
│   ┌─────────────┐  ┌───────────────┐  ┌─────────────────────┐  │
│   │  /api/chat  │  │  /api/upload  │  │  /api/files         │  │
│   │  AI Proxy   │  │  File Upload  │  │  File Listing       │  │
│   └──────┬──────┘  └───────┬───────┘  └──────────┬──────────┘  │
│          │                 │                      │             │
│   ┌──────▼──────────────────────────────────────────────────┐   │
│   │           Request Queue + Rate Limiter + Circuit Breaker │   │
│   └──────┬──────────────────────────────────────────────────┘   │
└──────────│──────────────────────────────────────────────────────┘
           │
    ┌──────┴──────────────────────────┐
    │                                 │
    ▼                                 ▼
┌───────────────────┐     ┌───────────────────────┐
│  Google Gemini    │     │  Supabase              │
│  2.0 Flash API    │     │  ├── PostgreSQL DB      │
│  (Primary AI)     │     │  ├── Auth (JWT)         │
│                   │     │  └── Storage (Files)    │
│  OpenAI API       │     └───────────────────────┘
│  (Optional)        │
└───────────────────┘
```

### Frontend Architecture
The frontend is a **Single Page Application (SPA)** built with React + Vite. It uses:
- **React Router** for navigating between pages (Dashboard, Chat, Courses, Timetable, etc.)
- **TanStack Query** for fetching and caching data from Supabase
- **Supabase JS Client** for direct database queries and authentication
- **Role-based rendering** — after login, users are redirected to the appropriate dashboard based on their stored role in `profiles` table

### Backend Architecture
The backend is a **lightweight Express proxy server** running on port `3001`. It serves three main purposes:
1. **AI Proxy** — Forwards chat requests to Gemini/OpenAI, keeping API keys secure on the server
2. **File Upload Handler** — Accepts multipart form data (PDFs, docs) and stores them in Supabase Storage
3. **Rate Limiting** — A custom `RequestQueue` class with circuit breaker logic prevents API abuse

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have the following installed:
- [Node.js](https://nodejs.org/) v18 or higher
- [npm](https://www.npmjs.com/) v9 or higher
- A [Supabase](https://supabase.com/) account (free tier works)
- A [Google AI Studio](https://aistudio.google.com/) API key (for Gemini)

---

### Step 1: Clone the Repository

```bash
git clone https://github.com/code-with-REDDY/Campus-Assistance-Ai-Powered-Campus-Guidance-System.git
cd Campus-Assistance-Ai-Powered-Campus-Guidance-System
```

---

### Step 2: Install Dependencies

```bash
npm install
```

---

### Step 3: Configure Environment Variables

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

Now open `.env` and replace the placeholder values:

```env
# ── Supabase ──────────────────────────────────────────
# Get from: https://supabase.com/dashboard → Project → Settings → API
VITE_SUPABASE_URL=https://your_project_id.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_SUPABASE_PROJECT_ID=your_supabase_project_id
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

# ── Google Gemini (Primary AI) ────────────────────────
# Get from: https://aistudio.google.com/app/apikey
VITE_GEMINI_API_KEY=your_gemini_api_key

# ── OpenAI (Optional Secondary AI) ───────────────────
# Get from: https://platform.openai.com/api-keys
VITE_OPENAI_API_KEY=your_openai_api_key
```

---

### Step 4: Set Up the Supabase Database

1. Log in to your [Supabase dashboard](https://app.supabase.com/)
2. Create a new project
3. Go to **SQL Editor** and run the following schema files in order:

```sql
-- Run database/SUPABASE_SCHEMA.sql   (creates courses & timetable tables)
-- Run database/SUPABASE_COURSES.sql  (seeds sample course data)
-- Run database/SUPABASE_DOCUMENTS.sql (sets up documents table & storage)
```

4. Enable **Row-Level Security** policies as defined in each SQL file

---

### Step 5: Run the Application

#### Option A — Run Both Servers Together (Recommended)

```bash
npm run dev:all
```

#### Option B — Run Separately (Two Terminals)

**Terminal 1 — Frontend (Vite Dev Server):**
```bash
npm run dev
```
> Accessible at: `http://localhost:5173`

**Terminal 2 — Backend (Express Server):**
```bash
npm run server
```
> Running at: `http://localhost:3001`

---

## 📘 Usage Guide

### 1. Register / Login
- Visit `http://localhost:5173`
- Click **Get Started** or **Sign Up**
- Register with your email and password
- After logging in, select your **role** (Student, Faculty, Parent, Admin, or Visitor)

### 2. Dashboard
- Each role gets a tailored dashboard with relevant information, announcements, and quick actions

### 3. AI Chatbot
- Click the **Chat** option in the navigation
- Type any campus-related question (e.g., *"What are the admission requirements?"*, *"Tell me about hostel facilities"*)
- Responses stream in real-time, powered by Google Gemini

### 4. Courses
- Browse the list of all available courses with codes, instructors, credits, and schedules
- Admins can add or manage courses

### 5. Timetable
- View your weekly class timetable
- Information includes subject, room number, start and end times

### 6. Admin Panel
- Admins can upload course materials (PDFs, documents) via the upload interface
- Files are securely stored in Supabase Storage and listed for authenticated users

---

## 📁 Folder Structure

```
CampusAssist/
│
├── 📁 frontend/                    # React + TypeScript SPA
│   ├── 📁 src/
│   │   ├── 📁 components/          # Reusable UI components
│   │   │   ├── AIChatBot.tsx       # AI chatbot widget
│   │   │   ├── NavLink.tsx         # Navigation link component
│   │   │   └── 📁 ui/             # Radix UI-based design system (49 components)
│   │   │
│   │   ├── 📁 pages/              # Application pages/routes
│   │   │   ├── Index.tsx          # Landing & home page
│   │   │   ├── Auth.tsx           # Login / Registration
│   │   │   ├── SelectRole.tsx     # Role selection after login
│   │   │   ├── Dashboard.tsx      # General dashboard
│   │   │   ├── StudentDashboard.tsx
│   │   │   ├── FacultyDashboard.tsx
│   │   │   ├── ParentDashboard.tsx
│   │   │   ├── AdminDashboard.tsx
│   │   │   ├── VisitorDashboard.tsx
│   │   │   ├── Chat.tsx           # Full chat interface
│   │   │   ├── Courses.tsx        # Course listing & management
│   │   │   ├── Timetable.tsx      # Weekly timetable view
│   │   │   └── NotFound.tsx       # 404 page
│   │   │
│   │   ├── 📁 hooks/              # Custom React hooks
│   │   ├── 📁 integrations/       # Supabase client integration
│   │   ├── 📁 lib/                # Utility functions
│   │   ├── 📁 services/           # API service layer
│   │   ├── App.tsx                # Root component & router setup
│   │   ├── main.tsx               # React entry point
│   │   └── index.css              # Global styles
│   │
│   ├── vite.config.ts             # Vite build configuration
│   ├── tailwind.config.ts         # TailwindCSS configuration
│   └── tsconfig.json              # TypeScript configuration
│
├── 📁 backend/                    # Node.js + Express API server
│   ├── index.js                   # Main server entry point (routes, AI proxy, upload)
│   ├── 📁 config/                 # Configuration files
│   └── 📁 scripts/               # Utility and helper scripts
│
├── 📁 database/                   # Supabase SQL schema files
│   ├── SUPABASE_SCHEMA.sql        # Core tables (courses, timetable)
│   ├── SUPABASE_COURSES.sql       # Sample course seed data
│   ├── SUPABASE_DOCUMENTS.sql     # Documents table & storage setup
│   └── 📁 supabase/             # Supabase CLI project directory
│
├── 📁 docs/                       # Project documentation & assets
│
├── .env                           # Environment variables (not committed)
├── .env.example                   # Environment variable template
├── .gitignore                     # Git ignore rules
├── package.json                   # Project scripts & dependencies
├── LICENSE                        # MIT License
└── README.md                      # This file
```

---

## 🚀 Future Enhancements

The following features are planned for future versions of Campus Assist:

- [ ] 📲 **Progressive Web App (PWA)** — Install Campus Assist on mobile devices for offline access
- [ ] 🔔 **Push Notifications** — Real-time alerts for exam schedules, announcements, and assignment deadlines
- [ ] 📊 **Student Analytics Dashboard** — Visualize attendance, grades, and academic performance over time
- [ ] 💬 **Multi-language Support** — Support Tamil, Hindi, and other regional languages for broader accessibility
- [ ] 🗣️ **Voice Input for Chatbot** — Use browser speech recognition to ask questions verbally
- [ ] 📅 **Event & Workshop Calendar** — Track university events, seminars, and workshops
- [ ] 🔗 **LMS Integration** — Connect with Moodle or Google Classroom for assignment and grade syncing
- [ ] 🧑‍🏫 **Faculty Office Hours Booking** — Book 1:1 meetings with faculty directly from the app
- [ ] 📧 **Email Notification System** — Automated emails for exam reminders, new announcements, etc.
- [ ] 🛂 **OTP / Social Login** — Add Google and GitHub OAuth login options

---

## 👥 Contributors

<table>
  <tr>
    <td align="center">
      <strong>AnjiReddyLella</strong><br/>
      <sub>Full Stack Developer & Project Lead</sub><br/>
      <a href="https://github.com/code-with-REDDY">@code-with-REDDY</a>
    </td>
  </tr>
</table>

> 💡 **Want to contribute?** Feel free to fork the repo, create a feature branch, and submit a pull request. All contributions are welcome!

---

## 📄 License

This project is licensed under the **MIT License** — you are free to use, modify, and distribute this software for any purpose.

See the [LICENSE](LICENSE) file for full details.

```
MIT License — Copyright (c) 2026 AnjiReddylella
```

---

<div align="center">

Made with ❤️ for students, by a student.

**⭐ If you found this project helpful, please give it a star on GitHub! ⭐**

</div>
=======
# CampusAssistance-Ai-Powered-Campus-Guidance-System
Campus Assist is a web application that helps students easily access campus services, announcements, and support resources in one place.
>>>>>>> 6c3b9fd3f0d062918a3ae75bfb14e10d31734166
