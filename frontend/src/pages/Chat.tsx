import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Send, Bot, User, AlertCircle, Loader2 } from "lucide-react";
import { getOpenAIStream, Message as AIMessage } from "@/services/aiService";
import { checkAuthStatus, attemptSessionRecovery } from "@/services/authService";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const Chat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<string>("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchUserRole();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchUserRole = async () => {
    try {
      const { isAuthenticated, user } = await checkAuthStatus();

      if (!isAuthenticated) {
        navigate("/auth");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", user?.id);

      if (error) {
        console.error("Database error:", error);
        setRole("visitor");
        return;
      }

      if (Array.isArray(data) && data.length > 0) {
        const roleData = data[0] as any;
        setRole(roleData.role || "visitor");
      } else {
        setRole("visitor");
      }
    } catch (error) {
      console.error("Error fetching role:", error);
      setRole("visitor");
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    let assistantContent = "";

    try {
      // Add assistant placeholder
      setMessages((prev) => [...prev, { role: "assistant", content: "..." }]);

      // Get stream from backend (uses Gemini or OpenAI based on server config)
      // API key is handled by the backend server, not the frontend
      const stream = await getOpenAIStream(
        [...messages, userMessage] as AIMessage[],
        role || "visitor",
        "" // Empty string - server handles API keys
      );

      const reader = stream.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamDone = false;
      let hasContent = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              hasContent = true;
              assistantContent += content;
              setMessages((prev) => {
                const newMessages = [...prev];
                if (newMessages[newMessages.length - 1]?.role === "assistant") {
                  newMessages[newMessages.length - 1].content = assistantContent;
                }
                return newMessages;
              });
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      if (!hasContent) {
        setMessages((prev) => {
          const newMessages = [...prev];
          if (newMessages[newMessages.length - 1]?.role === "assistant") {
            newMessages[newMessages.length - 1].content =
              "Sorry, I didn't receive a response. Please try again.";
          }
          return newMessages;
        });
      }
    } catch (error: any) {
      console.error("Error:", error?.message);

      let title = "Error";
      let description = error?.message || "Something went wrong.";
      let variant: "destructive" | "default" = "destructive";


      // Check for quota exhaustion (non-retryable)
      if (error?.isQuotaError || error?.message?.toLowerCase().includes("quota")) {
        title = "⚠️ API Quota Reached";
        description = "The AI service has reached its quota limit. Please wait a few minutes and try again.";
        variant = "destructive";
      } else if (error?.status === 403 || error?.message?.includes("Forbidden")) {
        title = "⚠️ Access Denied";
        description = "The AI service is temporarily unavailable. Please wait 2-3 minutes before trying again.";
        variant = "destructive";
      } else if (error?.message?.includes("API key")) {
        title = "Configuration Error";
        description = "AI API configuration issue. Please ensure the backend server is properly configured.";
        variant = "destructive";
      } else if (error?.message === "Failed to fetch") {
        title = "Connection Error";
        description = "Cannot connect to the AI backend. Please make sure the server is running (npm run server).";
        variant = "destructive";
      } else if (error?.status === 429 && error?.isRetryable) {
        title = "Rate Limited";
        description = "Too many requests. The system will retry automatically - please wait.";
        variant = "default"; // Less alarming for temporary issues
      } else if (error?.status >= 500) {
        title = "Service Error";
        description = "AI service temporarily unavailable. Please try again in a moment.";
        variant = "destructive";
      }


      toast({ title, description, variant });

      // Remove placeholder if no content
      setMessages((prev) => {
        if (
          prev[prev.length - 1]?.role === "assistant" &&
          (!prev[prev.length - 1]?.content || prev[prev.length - 1]?.content === "...")
        ) {
          return prev.slice(0, -1);
        }
        return prev;
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !loading) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass-card border-b backdrop-blur-xl">
        <div className="container mx-auto flex items-center gap-4 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/dashboard")}
            className="hover:bg-primary/20"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold gradient-text">Campus Assistant</h1>
            <p className="text-sm text-muted-foreground">
              Ask me anything about campus
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden flex flex-col">

        <div className="flex-1 overflow-y-auto p-4">
          <div className="container mx-auto max-w-3xl space-y-4">
            {messages.length === 0 && (
              <Card className="glass-card border-2 border-primary/20">
                <CardHeader>
                  <CardTitle className="text-center gradient-text">
                    Welcome to Campus Chat! 👋
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-center text-muted-foreground">
                  <p>I'm here to help you with campus-related questions.</p>
                  <p className="mt-2">
                    Ask me about courses, schedules, facilities, or anything
                    else!
                  </p>
                </CardContent>
              </Card>
            )}


            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"
                  }`}
              >
                {message.role === "assistant" && (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0 glow-effect shadow-lg">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                )}
                <Card
                  className={`max-w-[80%] ${message.role === "user"
                    ? "bg-gradient-to-br from-primary to-primary-light text-primary-foreground shadow-lg glow-effect"
                    : "glass-card border-border/40"
                    }`}
                >
                  <CardContent className="p-4">
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </CardContent>
                </Card>
                {message.role === "user" && (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-secondary to-accent flex items-center justify-center flex-shrink-0 shadow-lg">
                    <User className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="glass-card border-t backdrop-blur-xl p-4">
          <div className="container mx-auto max-w-3xl flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              disabled={loading}
              className="flex-1 bg-background/50 border-border/50 focus:border-primary/50 transition-all"
            />
            <Button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="glow-effect bg-gradient-to-r from-primary to-secondary hover:from-primary-light hover:to-secondary/90"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Chat;