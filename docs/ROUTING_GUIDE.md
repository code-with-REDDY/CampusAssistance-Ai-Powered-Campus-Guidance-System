# 🗺️ Campus Assist - Complete Routing Map

## Route Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     CAMPUS ASSIST APPLICATION               │
└─────────────────────────────────────────────────────────────┘

ROOT: /
│
├─── PUBLIC ROUTES (No Auth Required)
│    │
│    ├─── / (Index)
│    │    └─ Landing page with navigation
│    │
│    └─── /auth (Authentication)
│         ├─ Sign Up Form
│         │  └─ Creates user in auth.users
│         │  └─ Trigger creates profile
│         │  └─ Redirect to /select-role
│         └─ Sign In Form
│            └─ Login existing user
│            └─ Redirect to /dashboard
│
├─── PROTECTED ROUTES (Auth Required)
│    │
│    ├─── /select-role (Role Selection)
│    │    ├─ Check if user authenticated
│    │    ├─ Redirect to /auth if not
│    │    ├─ Select role from 5 options:
│    │    │  ├─ Student
│    │    │  ├─ Faculty
│    │    │  ├─ Parent
│    │    │  ├─ Admin
│    │    │  └─ Visitor
│    │    └─ Update profile.role in DB
│    │    └─ Redirect to role-specific dashboard
│    │
│    ├─── /dashboard (Legacy)
│    │    ├─ Generic dashboard
│    │    ├─ Role-based content
│    │    └─ Kept for backward compatibility
│    │
│    ├─── /chat (Legacy)
│    │    └─ Generic chat page
│    │
│    ├─── /student-dashboard (NEW)
│    │    ├─ Route: /student-dashboard
│    │    ├─ Component: StudentDashboard
│    │    ├─ Role Check: role === 'student'
│    │    ├─ Features:
│    │    │  ├─ Quick access to courses
│    │    │  ├─ Schedule view
│    │    │  ├─ Assignments
│    │    │  ├─ Study groups
│    │    │  └─ AI Chat for academic help
│    │    └─ Redirect: /select-role if wrong role
│    │
│    ├─── /faculty-dashboard (NEW)
│    │    ├─ Route: /faculty-dashboard
│    │    ├─ Component: FacultyDashboard
│    │    ├─ Role Check: role === 'faculty'
│    │    ├─ Features:
│    │    │  ├─ Class management
│    │    │  ├─ Student analytics
│    │    │  ├─ Schedule
│    │    │  ├─ Grading tools
│    │    │  └─ AI Chat for academic queries
│    │    └─ Redirect: /select-role if wrong role
│    │
│    ├─── /parent-dashboard (NEW)
│    │    ├─ Route: /parent-dashboard
│    │    ├─ Component: ParentDashboard
│    │    ├─ Role Check: role === 'parent'
│    │    ├─ Features:
│    │    │  ├─ Child's progress
│    │    │  ├─ Attendance tracking
│    │    │  ├─ Alerts
│    │    │  ├─ Communication
│    │    │  └─ AI Chat for parenting concerns
│    │    └─ Redirect: /select-role if wrong role
│    │
│    ├─── /admin-dashboard (NEW)
│    │    ├─ Route: /admin-dashboard
│    │    ├─ Component: AdminDashboard
│    │    ├─ Role Check: role === 'admin'
│    │    ├─ Features:
│    │    │  ├─ User management
│    │    │  ├─ System analytics
│    │    │  ├─ Database tools
│    │    │  ├─ Settings
│    │    │  └─ AI Chat for admin queries
│    │    └─ Redirect: /select-role if wrong role
│    │
│    └─── /visitor-dashboard (NEW)
│         ├─ Route: /visitor-dashboard
│         ├─ Component: VisitorDashboard
│         ├─ Role Check: role === 'visitor'
│         ├─ Features:
│         │  ├─ Campus directions
│         │  ├─ Facilities
│         │  ├─ Contact info
│         │  ├─ Hours & events
│         │  └─ AI Chat for campus info
│         └─ Redirect: /select-role if wrong role
│
├─── ERROR ROUTES
│    │
│    └─── /* (Catch All)
│         └─ NotFound Component (404)
│
└─── END ROUTES
```

---

## User Flow Diagrams

### Sign Up Flow
```
User visits /auth
        │
        ▼
    [Auth Page]
        │
        ├─ Click "Sign Up"
        │
        ├─ Enter email, password, name, role
        │
        ├─ Click "Create Account"
        │
        ▼
[Supabase Auth] ──────────────────────┐
    │                                 │
    ├─ Create auth.users record       │
    │                                 │
    ├─ Trigger fires                  │
    │  └─ Create profile record       │
    │  └─ Set role in metadata        │
    │                                 │
    ▼                                 ▼
[auth.users]                    [profiles table]
  │ user_id                        │ user_id
  │ email                          │ name
  │ password (hashed)              │ role (from metadata)
  │ metadata: {                     │
  │   name, role                    │
  │ }                               │
        │
        ├─ Redirect to /select-role
        │
        ▼
    [SelectRole Page]
        │
        ├─ Fetch current profile
        │
        ├─ If already has role → redirect to dashboard
        │
        ├─ Show 5 role cards
        │
        ├─ User clicks role
        │
        ▼
    [Update Profile]
        │
        ├─ Call: supabase.profiles.update({ role })
        │
        ▼
    [Map Role → Dashboard]
        │
        ├─ 'student' → /student-dashboard
        ├─ 'faculty' → /faculty-dashboard
        ├─ 'parent' → /parent-dashboard
        ├─ 'admin' → /admin-dashboard
        └─ 'visitor' → /visitor-dashboard
        │
        ▼
    [Role Dashboard] ✅
        │
        ├─ Verify user role
        │
        ├─ Fetch profile data
        │
        ├─ Display role-specific content
        │
        ├─ Show AI Chat
        │
        └─ Ready to use app
```

### Login Flow
```
User visits /auth
        │
        ▼
    [Auth Page]
        │
        ├─ Click "Sign In"
        │
        ├─ Enter email & password
        │
        ├─ Click "Login"
        │
        ▼
[Supabase Auth]
    │
    ├─ Verify credentials
    │
    ├─ Generate JWT token
    │
    ▼
[Session Created]
    │
    ├─ Token stored in localStorage
    │
    ├─ useEffect checks auth status
    │
    ▼
[Check for role]
    │
    ├─ Fetch profile.role
    │
    ├─ If has role → redirect to dashboard
    │
    ├─ If no role → redirect to /select-role
    │
    └─ If no auth → stay on /auth
```

### Dashboard Access Flow
```
User navigates to /student-dashboard
        │
        ▼
[StudentDashboard Component]
        │
        ├─ useEffect on mount
        │  │
        │  ├─ Get current user
        │  │  ├─ If no user → redirect /auth
        │  │
        │  ├─ Fetch profile from DB
        │  │  ├─ Query: profiles
        │  │  │          .select("name, role")
        │  │  │          .eq("user_id", user.id)
        │  │
        │  ├─ Verify role === 'student'
        │  │  ├─ If different role → redirect /select-role
        │  │
        │  └─ Display dashboard
        │
        ▼
[Dashboard Content]
        │
        ├─ Welcome message with name
        ├─ Quick access cards
        ├─ AI ChatBot component
        ├─ Sidebar resources
        └─ Logout button
        │
        ▼
[User Interactions]
        │
        ├─ Type in chat
        │  │
        │  ├─ Call: supabase.functions.invoke("campus-chat")
        │  │
        │  ├─ Pass: { messages, role: "student" }
        │  │
        │  ├─ Receive: streaming response
        │  │
        │  └─ Display in chat
        │
        ├─ Click Logout
        │  │
        │  ├─ Call: supabase.auth.signOut()
        │  │
        │  ├─ Clear tokens
        │  │
        │  └─ Redirect /auth
        │
        └─ (Other interactions)
```

### Error Handling Flow
```
Any Route Request
        │
        ├─ Check if route exists
        │
        ├─ If EXISTS
        │  │
        │  └─ Render component
        │
        └─ If NOT EXISTS
           │
           ├─ Check for catch-all "/*"
           │
           └─ Render NotFound (404)
```

---

## Route Priority & Matching

### Explicit Routes (Higher Priority)
```
/auth                  → Auth component
/select-role           → SelectRole component
/dashboard             → Dashboard component (legacy)
/chat                  → Chat component (legacy)
/student-dashboard     → StudentDashboard component
/faculty-dashboard     → FacultyDashboard component
/parent-dashboard      → ParentDashboard component
/admin-dashboard       → AdminDashboard component
/visitor-dashboard     → VisitorDashboard component
```

### Catch-All Route (Lowest Priority)
```
/*                     → NotFound component
```

---

## Protected Route Logic

Each dashboard implements the same pattern:

```typescript
// 1. Check Authentication
const { data: { user } } = await supabase.auth.getUser();
if (!user) navigate("/auth");

// 2. Fetch Profile with Role
const { data: profileData } = await supabase
  .from("profiles")
  .select("name, role")
  .eq("user_id", user.id)
  .single();

// 3. Verify Role
if (profileData?.role !== "student") {
  navigate("/select-role");
}

// 4. Render Dashboard
return <Dashboard profile={profileData} />;
```

---

## Navigation Examples

### Programmatic Navigation
```typescript
import { useNavigate } from "react-router-dom";

const SomeComponent = () => {
  const navigate = useNavigate();

  // Navigate to role selection
  navigate("/select-role");

  // Navigate to student dashboard
  navigate("/student-dashboard");

  // Navigate back
  navigate(-1);

  // Replace history (no back button)
  navigate("/auth", { replace: true });
};
```

### Link Navigation
```typescript
import { Link } from "react-router-dom";

// In JSX
<Link to="/student-dashboard">Go to Dashboard</Link>
<Link to="/select-role">Change Role</Link>
```

---

## Complete Route Table

| Path | Component | Protected | Role Check | Purpose |
|------|-----------|-----------|-----------|---------|
| `/` | Index | No | - | Landing page |
| `/auth` | Auth | No | - | Login/Signup |
| `/select-role` | SelectRole | Yes | - | Choose role |
| `/dashboard` | Dashboard | Yes | - | Generic dashboard |
| `/chat` | Chat | Yes | - | Chat interface |
| `/student-dashboard` | StudentDashboard | Yes | student | Student interface |
| `/faculty-dashboard` | FacultyDashboard | Yes | faculty | Faculty interface |
| `/parent-dashboard` | ParentDashboard | Yes | parent | Parent interface |
| `/admin-dashboard` | AdminDashboard | Yes | admin | Admin interface |
| `/visitor-dashboard` | VisitorDashboard | Yes | visitor | Visitor interface |
| `/*` | NotFound | No | - | 404 error |

---

## Route Implementation (App.tsx)

```typescript
<BrowserRouter>
  <Routes>
    {/* Public Routes */}
    <Route path="/" element={<Index />} />
    <Route path="/auth" element={<Auth />} />

    {/* Protected Routes */}
    <Route path="/select-role" element={<SelectRole />} />
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/chat" element={<Chat />} />

    {/* Role-Specific Dashboards */}
    <Route path="/student-dashboard" element={<StudentDashboard />} />
    <Route path="/faculty-dashboard" element={<FacultyDashboard />} />
    <Route path="/parent-dashboard" element={<ParentDashboard />} />
    <Route path="/admin-dashboard" element={<AdminDashboard />} />
    <Route path="/visitor-dashboard" element={<VisitorDashboard />} />

    {/* Catch-All 404 (MUST BE LAST) */}
    <Route path="*" element={<NotFound />} />
  </Routes>
</BrowserRouter>
```

---

## Environment URLs

### Development
```
Frontend: http://localhost:8080
  ├─ / → Landing
  ├─ /auth → Authentication
  ├─ /select-role → Role Selection
  ├─ /student-dashboard → Student Dashboard
  ├─ /faculty-dashboard → Faculty Dashboard
  ├─ /parent-dashboard → Parent Dashboard
  ├─ /admin-dashboard → Admin Dashboard
  └─ /visitor-dashboard → Visitor Dashboard

Backend: https://your-supabase-project-id.supabase.co
  ├─ /auth/v1/signup
  ├─ /auth/v1/token
  ├─ /rest/v1/profiles
  └─ /functions/v1/campus-chat
```

### Production
```
Frontend: https://yourdomain.com
  └─ (Same routes)

Backend: https://your-supabase-project-id.supabase.co
  └─ (Same endpoints)
```

---

## Deep Linking

Users can directly access routes:

```
https://localhost:8080/student-dashboard
  ↓
App component mounts
  ↓
Router matches /student-dashboard
  ↓
StudentDashboard component loads
  ↓
useEffect checks authentication
  ↓
If authenticated → Load dashboard
If not → Redirect to /auth
If wrong role → Redirect to /select-role
```

---

## Route Guards (Security)

### Implementation Pattern
```typescript
const ProtectedRoute = ({ children, requiredRole }) => {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    if (profile?.role !== requiredRole) {
      navigate("/select-role");
      return;
    }

    setUser(user);
    setUserRole(profile.role);
  };

  return user && userRole === requiredRole ? children : null;
};
```

---

**Document Version:** 1.0.0
**Last Updated:** January 26, 2026
**Status:** Complete ✅
