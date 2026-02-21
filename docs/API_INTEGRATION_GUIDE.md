# API Integration Guide

## 🔌 Complete API Integration Examples

### 1. Supabase Authentication

#### Sign Up
```typescript
const signUp = async (email: string, password: string, name: string, role: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/dashboard`,
      data: {
        name: name.trim(),
        role: role,
      },
    },
  });

  if (error) throw error;
  return data;
};
```

#### Sign In
```typescript
const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
};
```

#### Sign Out
```typescript
const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};
```

#### Get Current User
```typescript
const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
};
```

---

### 2. Profile Management

#### Fetch User Profile
```typescript
const fetchUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, user_id, name, role, created_at, updated_at")
    .eq("user_id", userId)
    .single();

  if (error) throw error;
  return data;
};
```

#### Update User Role
```typescript
const updateUserRole = async (userId: string, newRole: string) => {
  const { data, error } = await supabase
    .from("profiles")
    .update({ role: newRole })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  return data;
};
```

#### Update User Profile
```typescript
const updateUserProfile = async (userId: string, updates: {
  name?: string;
  email?: string;
}) => {
  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  return data;
};
```

---

### 3. AI Chat Integration

#### Call Campus Chat Function
```typescript
const sendChatMessage = async (
  messages: Array<{ role: string; content: string }>,
  userRole: string
) => {
  const { data, error } = await supabase.functions.invoke("campus-chat", {
    body: {
      messages,
      role: userRole,
    },
  });

  if (error) throw new Error(error.message);
  return data;
};
```

#### Stream Chat Responses
```typescript
const streamChatResponse = async (
  messages: Array<{ role: string; content: string }>,
  userRole: string,
  onChunk: (chunk: string) => void
) => {
  const response = await supabase.functions.invoke("campus-chat", {
    body: { messages, role: userRole },
  });

  if (response.error) throw new Error(response.error.message);

  const reader = response.data.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    let newlineIndex;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);

      if (line.startsWith("data: ")) {
        const jsonStr = line.slice(6).trim();
        
        if (jsonStr === "[DONE]") return;

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) onChunk(content);
        } catch (e) {
          // Parse error, continue
        }
      }
    }
  }
};
```

---

### 4. Real-Time Subscriptions

#### Subscribe to Profile Changes
```typescript
const subscribeToProfileChanges = (
  userId: string,
  onUpdate: (payload: any) => void
) => {
  const subscription = supabase
    .from(`profiles:user_id=eq.${userId}`)
    .on("*", (payload) => {
      onUpdate(payload);
    })
    .subscribe();

  return subscription;
};
```

#### Unsubscribe
```typescript
const unsubscribeFromProfile = (subscription: any) => {
  supabase.removeSubscription(subscription);
};
```

---

### 5. Error Handling

#### Standardized Error Handler
```typescript
interface ApiError {
  message: string;
  code: string;
  details?: any;
}

const handleApiError = (error: any): ApiError => {
  if (error.response?.status === 401) {
    return {
      message: "Unauthorized. Please log in again.",
      code: "AUTH_REQUIRED",
    };
  }

  if (error.response?.status === 403) {
    return {
      message: "You don't have permission to perform this action.",
      code: "PERMISSION_DENIED",
    };
  }

  if (error.response?.status === 404) {
    return {
      message: "Resource not found.",
      code: "NOT_FOUND",
    };
  }

  if (error.response?.status === 429) {
    return {
      message: "Too many requests. Please try again later.",
      code: "RATE_LIMITED",
    };
  }

  return {
    message: error.message || "An unexpected error occurred.",
    code: "UNKNOWN_ERROR",
    details: error,
  };
};
```

---

### 6. Complete Chat Hook Example

```typescript
import { useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface UseChatOptions {
  userRole: string;
  onError?: (error: Error) => void;
}

export const useChat = ({ userRole, onError }: UseChatOptions) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || loading) return;

      // Add user message
      const userMessage: Message = { role: "user", content };
      setMessages((prev) => [...prev, userMessage]);
      setLoading(true);

      // Add placeholder for assistant response
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      let assistantContent = "";

      try {
        const response = await supabase.functions.invoke("campus-chat", {
          body: {
            messages: [...messages, userMessage],
            role: userRole,
          },
        });

        if (response.error) throw response.error;

        const reader = response.data.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          let newlineIndex: number;
          while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
            const line = buffer.slice(0, newlineIndex);
            buffer = buffer.slice(newlineIndex + 1);

            if (line.startsWith("data: ")) {
              const jsonStr = line.slice(6).trim();

              if (jsonStr === "[DONE]") continue;

              try {
                const parsed = JSON.parse(jsonStr);
                const chunk = parsed.choices?.[0]?.delta?.content;

                if (chunk) {
                  assistantContent += chunk;
                  setMessages((prev) => {
                    const updated = [...prev];
                    updated[updated.length - 1].content = assistantContent;
                    return updated;
                  });
                }
              } catch (e) {
                // Parse error
              }
            }
          }
        }
      } catch (error: any) {
        console.error("Chat error:", error);

        // Remove placeholder message
        setMessages((prev) => prev.slice(0, -1));

        const errorMessage =
          error.message || "Failed to get response from AI";
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });

        if (onError) onError(error);
      } finally {
        setLoading(false);
      }
    },
    [messages, userRole, loading, toast, onError]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    loading,
    sendMessage,
    clearMessages,
  };
};

// Usage in Component
const Chat = () => {
  const { messages, loading, sendMessage } = useChat({
    userRole: "student",
  });

  return (
    <div>
      {messages.map((msg, i) => (
        <div key={i}>{msg.content}</div>
      ))}
      <input
        onKeyPress={(e) => {
          if (e.key === "Enter") {
            sendMessage(e.currentTarget.value);
            e.currentTarget.value = "";
          }
        }}
      />
    </div>
  );
};
```

---

### 7. Complete Service Module

```typescript
// services/campusAssistantService.ts

import { supabase } from "@/integrations/supabase/client";

export class CampusAssistantService {
  /**
   * User Management
   */
  static async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  }

  static async signUp(
    email: string,
    password: string,
    name: string,
    role: string
  ) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, role },
      },
    });

    if (error) throw error;
    return data;
  }

  static async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  }

  static async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  /**
   * Profile Management
   */
  static async getProfile(userId: string) {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error) throw error;
    return data;
  }

  static async updateProfile(
    userId: string,
    updates: Record<string, any>
  ) {
    const { data, error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Chat Operations
   */
  static async sendChatMessage(
    messages: Array<{ role: string; content: string }>,
    userRole: string
  ) {
    const { data, error } = await supabase.functions.invoke("campus-chat", {
      body: { messages, role: userRole },
    });

    if (error) throw error;
    return data;
  }

  /**
   * Stream Chat Responses
   */
  static async *streamChatMessage(
    messages: Array<{ role: string; content: string }>,
    userRole: string
  ): AsyncGenerator<string> {
    const response = await supabase.functions.invoke("campus-chat", {
      body: { messages, role: userRole },
    });

    if (response.error) throw response.error;

    const reader = response.data.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);

        if (line.startsWith("data: ")) {
          const jsonStr = line.slice(6).trim();

          if (jsonStr === "[DONE]") return;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) yield content;
          } catch (e) {
            // Parse error
          }
        }
      }
    }
  }
}

// Usage
const messages = [{ role: "user", content: "Help!" }];
for await (const chunk of CampusAssistantService.streamChatMessage(
  messages,
  "student"
)) {
  console.log("Chunk:", chunk);
}
```

---

## 🔐 Security Best Practices

### 1. Protect Sensitive Data
```typescript
// ❌ WRONG - Never put secrets in code
const API_KEY = "sk_test_123456";

// ✅ CORRECT - Use environment variables
const API_KEY = import.meta.env.VITE_API_KEY;
```

### 2. Validate User Input
```typescript
// ✅ Validate before sending
const sendMessage = (content: string) => {
  if (!content.trim()) return;
  if (content.length > 5000) {
    toast({ title: "Message too long" });
    return;
  }
  // Send message
};
```

### 3. Handle Token Expiration
```typescript
// ✅ Check token validity
const checkAuth = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    navigate("/auth");
  }
};
```

---

## 📊 Performance Optimization

### 1. Memoize Callbacks
```typescript
const sendMessage = useCallback(() => {
  // Message sending logic
}, [messages, userRole]); // Dependencies
```

### 2. Lazy Load Components
```typescript
const StudentDashboard = lazy(() => import("./StudentDashboard"));

<Suspense fallback={<Loading />}>
  <StudentDashboard />
</Suspense>
```

### 3. Cache Profiles
```typescript
const { data: profile } = useQuery({
  queryKey: ["profile", userId],
  queryFn: () => CampusAssistantService.getProfile(userId),
  staleTime: 5 * 60 * 1000, // 5 minutes
});
```

---

**Version:** 1.0.0
**Last Updated:** January 26, 2026
