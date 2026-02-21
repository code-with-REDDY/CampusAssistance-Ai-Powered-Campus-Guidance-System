/**
 * OpenAI API Service for Campus Assistant
 * 
 * Features:
 * - Advanced request queue with circuit breaker
 * - Quota vs rate limit detection
 * - Exponential backoff retry
 * - Smart error handling
 */

import { globalRequestQueue } from "./requestQueue";

export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

// Use local proxy server to avoid CORS issues
const OPENAI_API_URL = "http://localhost:3001/api/chat";
const API_TIMEOUT_MS = 30000;

/**
 * Delay utility
 */
const delay = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

/**
 * Get system prompt based on user role
 */
const getSystemPrompt = (role: string): string => {
  const prompts: Record<string, string> = {
    student: "You are a helpful campus assistant for students. Keep responses brief and friendly.",
    faculty: "You are a helpful campus assistant for faculty. Keep responses professional and concise.",
    parent: "You are a helpful campus assistant for parents. Keep responses clear and reassuring.",
    admin: "You are a helpful campus assistant for administrators. Keep responses detailed.",
    visitor: "You are a helpful campus assistant for visitors. Keep responses welcoming and informative."
  };
  return prompts[role] || prompts.visitor;
};

/**
 * Make API call with retry logic and quota detection
 */
const makeAPICallWithRetry = async (
  messages: Message[],
  retryCount = 0,
  maxRetries = 3
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages,
        temperature: 0.5,
        max_tokens: 300,
        stream: true,
      }),
      signal: controller.signal,
    });

    // Handle 429 - Check if it's quota or rate limit
    if (response.status === 429) {
      // Try to parse the error body to detect quota issues
      const clonedResponse = response.clone();
      let isQuotaExhausted = false;

      try {
        const errorBody = await clonedResponse.json();
        console.log("429 Error body:", errorBody); // Debug log

        // Check for quota exhaustion patterns
        const errorMessage = errorBody?.error?.message?.toLowerCase() || "";
        const errorCode = errorBody?.error?.code || "";
        const errorType = errorBody?.error?.type || "";

        if (
          errorCode === "insufficient_quota" ||
          errorType === "insufficient_quota" ||
          errorMessage.includes("quota") ||
          errorMessage.includes("exceeded your current quota") ||
          errorMessage.includes("billing") ||
          errorMessage.includes("please check your plan")
        ) {
          isQuotaExhausted = true;
        }
      } catch (parseError) {
        console.log("Could not parse 429 response body, assuming rate limit");
      }

      // If quota is exhausted, don't retry
      if (isQuotaExhausted) {
        const error: any = new Error(
          "OpenAI API quota exceeded. Please check your billing and add credits at platform.openai.com/account/billing"
        );
        error.status = 429;
        error.isRetryable = false; // Don't retry quota errors
        error.isQuotaError = true;
        console.error("❌ QUOTA EXHAUSTED - Stopping retries");
        throw error;
      }

      // It's a rate limit, retry with backoff
      if (retryCount < maxRetries) {
        const waitTime = Math.pow(2, retryCount + 1) * 1000; // 2s, 4s, 8s
        console.log(
          `Rate limited (429). Retrying in ${waitTime}ms (attempt ${retryCount + 1}/${maxRetries})...`
        );

        await delay(waitTime);
        return makeAPICallWithRetry(messages, retryCount + 1, maxRetries);
      }

      // After max retries, throw retryable error
      const error: any = new Error(
        "OpenAI API is temporarily rate limited. Please wait a moment and try again."
      );
      error.status = 429;
      error.isRetryable = true;
      throw error;
    }

    // Handle other HTTP errors
    if (!response.ok) {
      const error: any = new Error();

      if (response.status === 401) {
        error.message = "Invalid API key. Please check your VITE_OPENAI_API_KEY configuration.";
        error.isRetryable = false;
      } else if (response.status === 402) {
        error.message = "OpenAI account quota exceeded. Please add credits at platform.openai.com";
        error.isRetryable = false;
        error.isQuotaError = true;
      } else if (response.status === 500 || response.status === 503) {
        error.message = "OpenAI service is currently unavailable.";
        error.isRetryable = true;
      } else if (response.status >= 500) {
        error.message = "OpenAI service error. Please try again.";
        error.isRetryable = true;
      } else {
        error.message = `API error ${response.status}`;
        error.isRetryable = false;
      }

      error.status = response.status;
      throw error;
    }

    return response;
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Get streaming response from OpenAI
 * Uses global request queue for advanced rate limiting
 */
export const getOpenAIStream = async (
  messages: Message[],
  userRole: string,
  apiKey?: string
): Promise<ReadableStream<Uint8Array>> => {
  // API key is handled by the backend server, not required here

  const systemPrompt = getSystemPrompt(userRole);
  const fullMessages: Message[] = [
    { role: "system", content: systemPrompt },
    ...messages,
  ];

  // Use the global request queue with circuit breaker
  return globalRequestQueue.enqueue(async () => {
    const response = await makeAPICallWithRetry(fullMessages);

    if (!response.body) {
      throw new Error("No response stream received from API.");
    }

    return response.body;
  });
};
