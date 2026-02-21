import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Send, Bot, User } from "lucide-react";
import { getOpenAIStream, Message as AIMessage } from "@/services/aiService";

/**
 * AIChatBot Component
 * 
 * A reusable chat interface that connects directly to OpenAI API
 * 
 * Props:
 * - userRole: The current user's role (used to customize AI responses)
 * - title: Custom title for the chat (default: "Campus Assistant")
 * - placeholder: Custom input placeholder
 */

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface AIChatBotProps {
  userRole: string;
  title?: string;
  placeholder?: string;
}

export const AIChatBot: React.FC<AIChatBotProps> = ({
  userRole,
  title = "Campus Assistant",
  placeholder = "Ask me anything about campus...",
}) => {
  // State management
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Auto-scroll to latest message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  /**
   * sendMessage: Sends user message directly to OpenAI API
   * 
   * Flow:
   * 1. Add user message to chat
   * 2. Call OpenAI API directly with streaming
   * 3. Display response in real-time
   * 4. Handle errors gracefully
   */
  const sendMessage = async () => {
    // Validation: Don't send empty messages or while already loading
    if (!input.trim() || loading) return;

    // Add user message to chat
    const userMessage: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    let assistantContent = "";

    try {
      // Get API key from environment
      const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
      if (!apiKey) {
        throw new Error("OpenAI API key is not configured. Please set VITE_OPENAI_API_KEY in your .env file.");
      }

      // Call OpenAI API directly
      const stream = await getOpenAIStream(
        [...messages, userMessage] as AIMessage[],
        userRole,
        apiKey
      );

      if (!stream) {
        throw new Error("No response stream from OpenAI");
      }

      // Process the streaming response
      const reader = stream.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamDone = false;

      // Add empty assistant message to update in real-time
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;

        // Decode streamed data
        buffer += decoder.decode(value, { stream: true });

        // Process complete lines from buffer
        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);

          // Remove carriage return if present
          if (line.endsWith("\r")) line = line.slice(0, -1);

          // Skip SSE comments and empty lines
          if (line.startsWith(":") || line.trim() === "") continue;

          // Only process SSE data lines
          if (!line.startsWith("data: ")) continue;

          // Extract JSON payload
          const jsonStr = line.slice(6).trim();

          // Check for stream completion marker
          if (jsonStr === "[DONE]") {
            streamDone = true;
            break;
          }

          try {
            // Parse OpenAI response format
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;

            if (content) {
              assistantContent += content;

              // Update the last message with accumulated content
              setMessages((prev) => {
                const newMessages = [...prev];
                newMessages[newMessages.length - 1].content = assistantContent;
                return newMessages;
              });
            }
          } catch {
            // If parsing fails, put line back in buffer and wait for more data
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
    } catch (error: any) {
      console.error("Error sending message:", error);
      
      let errorDescription = error.message || "Failed to get response from AI";
      
      // Provide more user-friendly error messages
      if (errorDescription.includes("rate limit")) {
        errorDescription = "The API is receiving too many requests. Please wait a moment and try again.";
      } else if (errorDescription.includes("insufficient credits")) {
        errorDescription = "OpenAI account needs credits. Please add credits and try again.";
      } else if (errorDescription.includes("Invalid")) {
        errorDescription = "There's an issue with the API configuration. Please check your settings.";
      }
      
      toast({
        title: "Error",
        description: errorDescription,
        variant: "destructive",
      });

      // Remove empty assistant message if error occurred
      setMessages((prev) => {
        if (
          prev[prev.length - 1]?.role === "assistant" &&
          !prev[prev.length - 1]?.content
        ) {
          return prev.slice(0, -1);
        }
        return prev;
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * handleKeyPress: Send message on Enter (Shift+Enter for new line)
   */
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <Card className="w-full h-full flex flex-col">
      {/* Header */}
      <CardHeader className="border-b">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-primary" />
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>

      {/* Messages Display Area */}
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <p>Start a conversation by typing your question below</p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {/* Avatar for assistant */}
                {message.role === "assistant" && (
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-primary" />
                  </div>
                )}

                {/* Message Bubble */}
                <div
                  className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-2 rounded-lg ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>

                {/* Avatar for user */}
                {message.role === "user" && (
                  <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-secondary-foreground" />
                  </div>
                )}
              </div>
            ))}

            {/* Scroll anchor */}
            <div ref={messagesEndRef} />
          </>
        )}
      </CardContent>

      {/* Input Area */}
      <div className="border-t p-4 space-y-3">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={placeholder}
            disabled={loading}
            className="flex-1"
          />
          <Button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            size="icon"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </Card>
  );
};

export default AIChatBot;
