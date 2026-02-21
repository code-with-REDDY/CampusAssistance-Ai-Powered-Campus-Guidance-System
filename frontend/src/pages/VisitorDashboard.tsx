import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AIChatBot } from "@/components/AIChatBot";
import { LogOut, MapPin, Phone, Clock, MapIcon } from "lucide-react";

/**
 * VisitorDashboard Component
 * 
 * Role-specific dashboard for visitors with:
 * - Campus information and directions
 * - Contact information
 * - Facility details
 * - AI assistant for campus inquiries
 */

interface VisitorProfile {
  name: string;
  role: string;
}

const VisitorDashboard = () => {
  // State management
  const [profile, setProfile] = useState<VisitorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  /**
   * useEffect: Fetch visitor profile on mount
   */
  useEffect(() => {
    fetchVisitorProfile();
  }, []);

  /**
   * fetchVisitorProfile: Retrieve visitor data from Supabase
   */
  const fetchVisitorProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate("/auth");
        return;
      }

      // Get role from localStorage (set during role selection)
      const storedRole = localStorage.getItem("userRole");
      
      if (storedRole !== "visitor") {
        navigate("/select-role");
        return;
      }

      setProfile({
        name: user.user_metadata?.name || "Visitor",
        role: "visitor"
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to load visitor profile";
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
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, {profile.name}! 👋
            </h1>
            <p className="text-sm text-muted-foreground">
              Campus Visitor Information • {new Date().toLocaleDateString()}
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
          {/* Directions Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <MapPin className="w-6 h-6 text-red-500 mb-2" />
              <CardTitle className="text-lg">Directions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Get directions to campus locations
              </p>
            </CardContent>
          </Card>

          {/* Facilities Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <MapIcon className="w-6 h-6 text-blue-500 mb-2" />
              <CardTitle className="text-lg">Facilities</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Explore campus facilities and amenities
              </p>
            </CardContent>
          </Card>

          {/* Contact Info Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <Phone className="w-6 h-6 text-green-500 mb-2" />
              <CardTitle className="text-lg">Contact</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Contact information and help desk
              </p>
            </CardContent>
          </Card>

          {/* Events & Hours Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <Clock className="w-6 h-6 text-orange-500 mb-2" />
              <CardTitle className="text-lg">Hours & Events</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Campus hours and upcoming events
              </p>
            </CardContent>
          </Card>
        </section>

        {/* AI Chat Section */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Chat Area */}
          <div className="lg:col-span-2 h-[600px]">
            <AIChatBot
              userRole="visitor"
              title="Campus Information Assistant"
              placeholder="Ask for directions, campus hours, facilities, events, or general information..."
            />
          </div>

          {/* Sidebar with Visitor Information */}
          <aside className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">ℹ️ Visitor Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Campus Tours</p>
                  <p className="text-muted-foreground">
                    Schedule a guided campus tour
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Parking</p>
                  <p className="text-muted-foreground">
                    Visitor parking information and rates
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Dining</p>
                  <p className="text-muted-foreground">
                    Campus restaurants and cafeterias
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Accommodations</p>
                  <p className="text-muted-foreground">
                    Nearby hotels and lodging options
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
                  Campus Map
                </Button>
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Visitor Parking
                </Button>
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Campus Hours
                </Button>
                <Button variant="ghost" className="w-full justify-start text-xs">
                  Safety Information
                </Button>
              </CardContent>
            </Card>

            {/* Safety Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">🚨 Emergency</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  <span className="font-semibold">Emergency Line:</span> 911
                </p>
                <p>
                  <span className="font-semibold">Campus Security:</span>{" "}
                  <span className="text-blue-600">555-SECURITY</span>
                </p>
              </CardContent>
            </Card>
          </aside>
        </section>
      </main>
    </div>
  );
};

export default VisitorDashboard;
