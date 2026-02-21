import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AIChatBot } from "@/components/AIChatBot";
import { LogOut, Users, BarChart3, Clock, BookMarked } from "lucide-react";

/**
 * FacultyDashboard Component
 * 
 * Role-specific dashboard for faculty with:
 * - Welcome message with faculty name
 * - Class management and student information
 * - AI assistant for academic and administrative queries
 * - Logout functionality
 */

interface FacultyProfile {
  name: string;
  role: string;
}

const FacultyDashboard = () => {
  // State management
  const [profile, setProfile] = useState<FacultyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  /**
   * useEffect: Fetch faculty profile on mount
   */
  useEffect(() => {
    fetchFacultyProfile();
  }, []);

  /**
   * fetchFacultyProfile: Retrieve faculty data from Supabase
   */
  const fetchFacultyProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate("/auth");
        return;
      }

      // Get role from localStorage (set during role selection)
      const storedRole = localStorage.getItem("userRole");
      
      if (storedRole !== "faculty") {
        navigate("/select-role");
        return;
      }

      setProfile({
        name: user.user_metadata?.name || "Faculty",
        role: "faculty"
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to load faculty profile";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  /**
   * handleLogout: Sign out the current user
   */
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast({ title: "Logged out successfully" });
      navigate("/auth");
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "Error",
        description: "Failed to logout",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading your dashboard...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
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
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, Prof. {profile.name}! 🎓
            </h1>
            <p className="text-sm text-muted-foreground">
              Faculty Dashboard • {new Date().toLocaleDateString()}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Access Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* My Classes Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <BookMarked className="w-6 h-6 text-indigo-500 mb-2" />
              <CardTitle className="text-lg">My Classes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Manage your courses and students
              </p>
            </CardContent>
          </Card>

          {/* Class Schedules Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <Clock className="w-6 h-6 text-cyan-500 mb-2" />
              <CardTitle className="text-lg">Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                View your class timetable
              </p>
            </CardContent>
          </Card>

          {/* Student Performance Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <BarChart3 className="w-6 h-6 text-emerald-500 mb-2" />
              <CardTitle className="text-lg">Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Track student performance
              </p>
            </CardContent>
          </Card>

          {/* Student Roster Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <Users className="w-6 h-6 text-rose-500 mb-2" />
              <CardTitle className="text-lg">Students</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                View and manage student information
              </p>
            </CardContent>
          </Card>
        </section>

        {/* AI Chat Section */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Chat Area */}
          <div className="lg:col-span-2 h-[600px]">
            <AIChatBot
              userRole="faculty"
              title="Academic Assistant"
              placeholder="Ask about course materials, student queries, academic policies..."
            />
          </div>

          {/* Sidebar with Information */}
          <aside className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">💡 Faculty Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Course Design</p>
                  <p className="text-muted-foreground">
                    Get help creating syllabi and course materials
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Student Issues</p>
                  <p className="text-muted-foreground">
                    Guidance on handling common student concerns
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Policies</p>
                  <p className="text-muted-foreground">
                    Reference academic and institutional policies
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Professional Dev</p>
                  <p className="text-muted-foreground">
                    Discover training and development opportunities
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Quick Links Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">🔗 Quick Links</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Grade Management
                </Button>
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Class Attendance
                </Button>
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Assessment Tools
                </Button>
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Communication Center
                </Button>
              </CardContent>
            </Card>
          </aside>
        </section>
      </main>
    </div>
  );
};

export default FacultyDashboard;
