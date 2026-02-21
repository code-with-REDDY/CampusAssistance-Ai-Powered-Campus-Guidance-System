import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { GraduationCap, Users, BookOpen, Shield, Eye } from "lucide-react";

const roles = [
  { id: "student", name: "Student", icon: GraduationCap, description: "Access courses, assignments, and timetables" },
  { id: "faculty", name: "Faculty", icon: BookOpen, description: "Manage classes and student information" },
  { id: "parent", name: "Parent", icon: Users, description: "Monitor child's progress and attendance" },
  { id: "admin", name: "Administrator", icon: Shield, description: "Manage users and system settings" },
  { id: "visitor", name: "Visitor", icon: Eye, description: "Explore campus information" },
];

const SelectRole = () => {
  const [loading, setLoading] = useState(false);
  const [currentRole, setCurrentRole] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkUserRole();
  }, []);

  const checkUserRole = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      // Check if user already has a role stored in localStorage
      const storedRole = localStorage.getItem("userRole");
      if (storedRole) {
        setCurrentRole(storedRole);
        navigate("/dashboard");
      }
    } catch (error) {
      console.error("Error checking role:", error);
    }
  };

  /**
   * handleRoleSelect: Update user role and redirect to role-specific dashboard
   * 
   * This function:
   * 1. Gets the current authenticated user
   * 2. Updates their role in the profiles table
   * 3. Redirects to the appropriate dashboard based on role
   */
  const handleRoleSelect = async (roleId: string) => {
    setLoading(true);
    try {
      // Get current authenticated user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No user found");

      // Store the role in localStorage
      localStorage.setItem("userRole", roleId);

      toast({ title: "Role selected successfully!" });

      // Map roles to their respective dashboards
      const roleToDashboard: { [key: string]: string } = {
        student: "/student-dashboard",
        faculty: "/faculty-dashboard",
        parent: "/parent-dashboard",
        admin: "/admin-dashboard",
        visitor: "/visitor-dashboard",
      };

      // Redirect to the appropriate role-based dashboard
      const dashboardPath = roleToDashboard[roleId] || "/dashboard";
      navigate(dashboardPath);
    } catch (error: any) {
      console.error("Error selecting role:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to select role",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{ background: 'var(--gradient-hero)' }}>
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">Select Your Role</h1>
          <p className="text-lg text-white/80">Choose the role that best describes you</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roles.map((role) => {
            const Icon = role.icon;
            return (
              <Card 
                key={role.id} 
                className="hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer"
                onClick={() => !loading && handleRoleSelect(role.id)}
              >
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Icon className="w-8 h-8 text-primary" />
                  </div>
                  <CardTitle className="text-2xl">{role.name}</CardTitle>
                  <CardDescription className="text-base">{role.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    className="w-full" 
                    disabled={loading}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRoleSelect(role.id);
                    }}
                  >
                    Select {role.name}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SelectRole;