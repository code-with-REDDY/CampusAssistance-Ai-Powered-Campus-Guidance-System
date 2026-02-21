import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { GraduationCap, MessageSquare, LogOut, Calendar, FileText, Users, BarChart } from "lucide-react";

interface Profile {
  name: string;
  role: string;
}

const Dashboard = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      // Get role from localStorage (set during role selection)
      const storedRole = localStorage.getItem("userRole");

      if (!storedRole) {
        navigate("/select-role");
        return;
      }

      setProfile({
        name: user.user_metadata?.name || "User",
        role: storedRole
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to load profile";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
    toast({ title: "Logged out successfully" });
  };

  const getDashboardContent = () => {
    if (!profile) return null;

    const commonCards = [
      {
        title: "Campus Chat",
        description: "Get instant help from our AI assistant",
        icon: MessageSquare,
        action: () => navigate("/chat"),
        color: "bg-primary",
      },
    ];

    const roleSpecificCards: Record<string, any[]> = {
      student: [
        {
          title: "My Courses",
          description: "View your enrolled courses",
          icon: GraduationCap,
          color: "bg-secondary",
          action: () => navigate("/courses")
        },
        {
          title: "Course Materials",
          description: "Download study resources",
          icon: FileText,
          color: "bg-primary-light",
          action: () => navigate("/student-dashboard")
        },
        {
          title: "Timetable",
          description: "Check your class schedule",
          icon: Calendar,
          color: "bg-accent",
          action: () => navigate("/timetable")
        },
      ],
      faculty: [
        { title: "My Classes", description: "Manage your teaching schedule", icon: GraduationCap, color: "bg-secondary" },
        { title: "Students", description: "View student information", icon: Users, color: "bg-accent" },
      ],
      parent: [
        { title: "Child's Progress", description: "View academic performance", icon: BarChart, color: "bg-secondary" },
        { title: "Attendance", description: "Check attendance records", icon: Calendar, color: "bg-accent" },
        { title: "Announcements", description: "Stay updated with school news", icon: FileText, color: "bg-primary-light" },
      ],
      admin: [
        {
          title: "Upload Materials",
          description: "Upload PDFs for students",
          icon: FileText,
          color: "bg-primary",
          action: () => navigate("/admin-dashboard")
        },
        { title: "User Management", description: "Manage system users", icon: Users, color: "bg-secondary" },
        { title: "Reports", description: "View system analytics", icon: BarChart, color: "bg-accent" },
      ],
      visitor: [
        { title: "Campus Info", description: "Explore campus facilities", icon: GraduationCap, color: "bg-secondary" },
        { title: "Contact", description: "Get in touch with us", icon: MessageSquare, color: "bg-accent" },
        { title: "Events", description: "View upcoming campus events", icon: Calendar, color: "bg-primary-light" },
      ],
    };

    return [...commonCards, ...(roleSpecificCards[profile.role] || [])];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-lg text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Could not load your profile. Please try again.
            </p>
            <Button onClick={() => navigate("/auth")} className="w-full">
              Back to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="glass-card border-b backdrop-blur-xl">
        <div className="container mx-auto px-4 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold gradient-text">Welcome, {profile?.name}!</h1>
            <p className="text-muted-foreground capitalize mt-1">{profile?.role} Dashboard</p>
          </div>
          <Button variant="outline" onClick={handleLogout} className="glow-effect">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {getDashboardContent()?.map((card, index) => {
            const Icon = card.icon;
            return (
              <Card
                key={index}
                className="glass-card smooth-hover cursor-pointer group border-2 border-border/30 overflow-hidden relative"
                onClick={card.action}
              >
                {/* Animated Background Gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                <CardHeader className="relative z-10">
                  <div className={`w-14 h-14 rounded-xl ${card.color} flex items-center justify-center mb-4 shadow-lg glow-effect`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <CardTitle className="text-xl group-hover:gradient-text transition-all duration-300">
                    {card.title}
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">
                    {card.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="relative z-10">
                  <Button
                    variant="ghost"
                    className="w-full bg-primary/10 hover:bg-primary/20 border border-primary/30 group-hover:border-primary/50 transition-all duration-300"
                  >
                    Open →
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;