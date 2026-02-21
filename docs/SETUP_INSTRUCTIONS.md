# Campus Assistance - Setup Instructions

## ✅ Prerequisites

Before running the application, ensure you have:

1. **Node.js** (v16+) installed
2. **npm** or **bun** installed
3. **OpenAI API Key** - Get from [platform.openai.com](https://platform.openai.com/api-keys)
4. **Supabase Project** - Create at [supabase.com](https://supabase.com)

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
# or
bun install
```

### 2. Configure Environment Variables

#### Frontend Configuration (.env)
Create or update `.env` in the root directory:
```
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_ANON_KEY
VITE_SUPABASE_PROJECT_ID=YOUR_PROJECT_ID
```

Get these values from:
- [Supabase Dashboard](https://app.supabase.com) → Settings → API

#### Backend Configuration (supabase/.env.local)
Create or update `supabase/.env.local`:
```
AI_API_KEY=sk-proj-YOUR_OPENAI_API_KEY
```

### 3. Deploy Edge Function to Supabase

Deploy the campus-chat edge function to your Supabase project:

```bash
# Login to Supabase
supabase login

# Link your project
supabase link --project-id YOUR_PROJECT_ID

# Deploy the function
supabase functions deploy campus-chat --no-verify
```

**Important:** The function must be deployed to Supabase Cloud. Local Supabase requires Docker.

### 4. Run the Application

```bash
npm run dev
# or
bun run dev
```

Visit: http://localhost:8081

---

## 🔐 Create Test Users in Supabase

1. Go to [Supabase Dashboard](https://app.supabase.com) → Authentication → Users
2. Click "Add User"
3. Enter email and password
4. Users will automatically get a profile created (via database trigger)

Or use the Auth page in the app to sign up new users.

---

## 🧪 Testing the Chatbot

1. **Sign Up** at http://localhost:8081/auth
2. **Select Role** at /select-role
3. **Go to Dashboard** - Choose your role's dashboard
4. **Use Campus Chat** - Type a message to test the AI

---

## ❌ Troubleshooting

### Chat Not Working
- ✅ Verify `AI_API_KEY` in `supabase/.env.local`
- ✅ Ensure edge function is deployed with: `supabase functions deploy campus-chat --no-verify`
- ✅ Check [Supabase Dashboard](https://app.supabase.com) → Edge Functions → Logs

### Auth Not Working
- ✅ Verify Supabase credentials in `.env`
- ✅ Check that database migrations have run:
  - Go to [Supabase Dashboard](https://app.supabase.com) → SQL Editor
  - Verify `profiles` table exists
  - Verify `app_role` enum type exists

### Database Error: "Cannot coerce result to single JSON object"
- ✅ User profile doesn't exist yet
- ✅ Default role is set to "visitor" automatically
- ✅ Sign up again or create user in Supabase Dashboard

---

## 📋 Environment Variables Reference

| Variable | Location | Required | Description |
|----------|----------|----------|-------------|
| `VITE_SUPABASE_URL` | `.env` | Yes | Your Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `.env` | Yes | Supabase anon key |
| `VITE_SUPABASE_PROJECT_ID` | `.env` | Yes | Your Supabase project ID |
| `AI_API_KEY` | `supabase/.env.local` | Yes | OpenAI API key (sk-proj-...) |

---

## 🔗 Useful Links

- [Supabase Dashboard](https://supabase.com)
- [OpenAI API Keys](https://platform.openai.com/api-keys)
- [Supabase Edge Functions Docs](https://supabase.com/docs/guides/functions)
- [OpenAI API Docs](https://platform.openai.com/docs)

---

## 📊 Architecture

```
Client (React App)
    ↓
Supabase Auth (Email/Password)
    ↓
Database (PostgreSQL) with Profiles Table
    ↓
Edge Function (campus-chat)
    ↓
OpenAI API (GPT-3.5-turbo)
```

---

## ✨ Features

- ✅ Role-based authentication (Student, Faculty, Parent, Admin, Visitor)
- ✅ Automatic profile creation on signup
- ✅ AI-powered chatbot with role-specific responses
- ✅ Real-time streaming responses
- ✅ Responsive design
- ✅ Session management
- ✅ Row-Level Security (RLS) policies

---

**Version:** 1.0.0  
**Last Updated:** January 26, 2026
