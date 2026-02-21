import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AIChatBot } from "@/components/AIChatBot";
import { LogOut, TrendingUp, AlertCircle, Clock, MessageSquare } from "lucide-react";

/**
 * ParentDashboard Component
 * 
 * Role-specific dashboard for parents with:
 * - Welcome message
 * - Child's academic progress and attendance
 * - Communication tools
 * - AI assistant for parenting and academic concerns
 */

interface ParentProfile {
  name: string;
  role: string;
}

const ParentDashboard = () => {
  // State management
  const [profile, setProfile] = useState<ParentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  /**
   * useEffect: Fetch parent profile on mount
   */
  useEffect(() => {
    fetchParentProfile();
  }, []);

  /**
   * fetchParentProfile: Retrieve parent data from Supabase
   */
  const fetchParentProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate("/auth");
        return;
      }

      // Get role from localStorage (set during role selection)
      const storedRole = localStorage.getItem("userRole");
      
      if (storedRole !== "parent") {
        navigate("/select-role");
        return;
      }

      setProfile({
        name: user.user_metadata?.name || "Parent",
        role: "parent"
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to load parent profile";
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
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, {profile.name}! 👨‍👩‍👧‍👦
            </h1>
            <p className="text-sm text-muted-foreground">
              Parent Dashboard • {new Date().toLocaleDateString()}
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
          {/* Academic Progress Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <TrendingUp className="w-6 h-6 text-green-500 mb-2" />
              <CardTitle className="text-lg">Academic Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Monitor grades and course performance
              </p>
            </CardContent>
          </Card>

          {/* Attendance Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <Clock className="w-6 h-6 text-blue-500 mb-2" />
              <CardTitle className="text-lg">Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Track attendance records
              </p>
            </CardContent>
          </Card>

          {/* Alerts & Updates Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <AlertCircle className="w-6 h-6 text-orange-500 mb-2" />
              <CardTitle className="text-lg">Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Important notices and updates
              </p>
            </CardContent>
          </Card>

          {/* Communication Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <MessageSquare className="w-6 h-6 text-purple-500 mb-2" />
              <CardTitle className="text-lg">Messages</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Communicate with teachers
              </p>
            </CardContent>
          </Card>
        </section>

        {/* AI Chat Section */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Chat Area */}
          <div className="lg:col-span-2 h-[600px]">
            <AIChatBot
              userRole="parent"
              title="Parent Support Assistant"
              placeholder="Ask about your child's progress, campus information, or parenting concerns..."
            />
          </div>

          {/* Sidebar with Parent Resources */}
          <aside className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">📖 Parent Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Academic Support</p>
                  <p className="text-muted-foreground">
                    Help your child succeed academically
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Campus Information</p>
                  <p className="text-muted-foreground">
                    Learn about campus facilities and events
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Safety & Wellness</p>
                  <p className="text-muted-foreground">
                    Campus safety policies and resources
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Financial Aid</p>
                  <p className="text-muted-foreground">
                    Scholarships and financial aid information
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
                  Child's Grades
                </Button>
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Class Schedule
                </Button>
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Fee Status
                </Button>
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Contact Directory
                </Button>
              </CardContent>
            </Card>
          </aside>
        </section>
      </main>
    </div>
  );
};

export default ParentDashboard;
