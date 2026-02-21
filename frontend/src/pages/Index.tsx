import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { GraduationCap, BookOpen, Users, MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/dashboard");
      }
    });
  }, [navigate]);

  return (
    <div className="min-h-screen">
      {/* Hero Section with Blue Gradient */}
      <div
        className="relative overflow-hidden min-h-[70vh] flex items-center justify-center"
        style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #60a5fa 100%)',
        }}
      >
        {/* Subtle overlay pattern */}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />

        <div className="container mx-auto px-4 py-16 md:py-24 text-center text-white relative z-10">
          {/* Icon */}
          <div className="mb-8 inline-block">
            <div className="mx-auto w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center shadow-lg">
              <GraduationCap className="w-10 h-10 text-white" strokeWidth={2} />
            </div>
          </div>

          {/* Main Heading */}
          <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
            Welcome to Campus Assist
          </h1>

          {/* Subtitle */}
          <p className="text-lg md:text-xl mb-10 text-white/90 max-w-2xl mx-auto leading-relaxed">
            Your intelligent campus companion for seamless navigation,
            instant support, and personalized assistance
          </p>

          {/* CTA Buttons */}
          <div className="flex gap-4 justify-center flex-wrap">
            <Button
              size="lg"
              onClick={() => navigate("/auth")}
              className="text-base md:text-lg px-8 py-6 bg-white text-blue-600 hover:bg-gray-100 shadow-lg hover:shadow-xl transition-all duration-300 font-semibold"
            >
              Get Started
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate("/auth")}
              className="text-base md:text-lg px-8 py-6 bg-transparent text-white border-2 border-white/80 hover:bg-white/10 backdrop-blur-sm shadow-lg transition-all duration-300 font-semibold"
            >
              Log In
            </Button>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4 text-gray-800">
            Features for Everyone
          </h2>
          <p className="text-center text-gray-600 mb-16 max-w-2xl mx-auto">
            Designed to make campus life easier for students, faculty, and visitors
          </p>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Student Feature */}
            <div className="text-center p-8 rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100">
              <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-6">
                <BookOpen className="w-8 h-8 text-blue-600" strokeWidth={2} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-800">For Students</h3>
              <p className="text-gray-600 leading-relaxed">
                Access courses, check timetables, submit assignments, and stay updated with campus life
              </p>
            </div>

            {/* Faculty Feature */}
            <div className="text-center p-8 rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100">
              <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-6">
                <Users className="w-8 h-8 text-purple-600" strokeWidth={2} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-800">For Faculty</h3>
              <p className="text-gray-600 leading-relaxed">
                Manage classes, track student progress, and share educational resources effortlessly
              </p>
            </div>

            {/* AI Assistant Feature */}
            <div className="text-center p-8 rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100">
              <div className="w-16 h-16 rounded-full bg-cyan-100 flex items-center justify-center mx-auto mb-6">
                <MessageSquare className="w-8 h-8 text-cyan-600" strokeWidth={2} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-800">AI Assistant</h3>
              <p className="text-gray-600 leading-relaxed">
                Get instant answers about campus facilities, schedules, and policies 24/7
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-blue-500">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 text-white">
            Ready to Get Started?
          </h2>
          <p className="text-lg md:text-xl text-white/90 mb-10 max-w-2xl mx-auto">
            Join Campus Assist today and experience a smarter way to navigate campus life
          </p>
          <Button
            size="lg"
            onClick={() => navigate("/auth")}
            className="text-lg px-10 py-6 bg-white text-blue-600 hover:bg-gray-100 shadow-xl hover:shadow-2xl transition-all duration-300 font-semibold"
          >
            Create Your Account
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 bg-gray-900 text-center">
        <p className="text-gray-400 text-sm">
          © 2026 Campus Assist
        </p>
      </footer>
    </div>
  );
};

export default Index;
