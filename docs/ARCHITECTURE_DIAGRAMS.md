# Architecture & Flow Diagrams

## 1. Request Processing Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        User Action                              │
│                    (Send Message)                               │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Chat Component                                │
│            (Chat.tsx - UI Layer)                                │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│            globalRequestQueue.enqueue()                         │
│       (Request Queue - Orchestration Layer)                     │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐                                            │
│  │ Request Queue   │ Manages:                                   │
│  │                 │ • Sequential processing                    │
│  │                 │ • Adaptive delays (500ms-30s)              │
│  │                 │ • Circuit breaker state                    │
│  │                 │ • Rate limit detection                     │
│  └─────────────────┘                                            │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│              Apply Adaptive Delay                               │
│         ┌───────────────────────────────┐                      │
│         │ If rate limited:              │                      │
│         │ Wait for Retry-After + delay  │                      │
│         │                               │                      │
│         │ If normal:                    │                      │
│         │ Wait currentDelayMs           │                      │
│         └───────────────────────────────┘                      │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│            makeAPICall(apiKey, messages)                        │
│          (API Layer - with 30s timeout)                         │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│              OpenAI API                                         │
│         fetch() with AbortController                            │
└────────────────────┬────────────────────────────────────────────┘
                     │
         ┌───────────┼───────────┐
         │           │           │
         ▼           ▼           ▼
     Success      Error        Timeout
       (2xx)      (4xx/5xx)
         │           │           │
         └───────────┼───────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│              Error Handler                                      │
│         (aiService.ts)                                          │
├─────────────────────────────────────────────────────────────────┤
│ • Check status code (401, 402, 404, 429, 5xx)                  │
│ • Extract Retry-After header                                   │
│ • Create detailed error object                                 │
│ • Return response or throw error                               │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│         Queue State Management                                  │
├─────────────────────────────────────────────────────────────────┤
│ SUCCESS? ─────────────────┐                                     │
│                           ▼                                     │
│          Reduce delay: currentDelayMs × 0.9                    │
│          Reset failure count                                    │
│          If HALF_OPEN: advance recovery                         │
│                           │                                     │
│ FAILURE? ─────────────────┤                                     │
│                           ▼                                     │
│          Increase delay: currentDelayMs × 1.5                  │
│          Increment failure count                                │
│          If 5+ failures: Circuit → OPEN                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│              Back to User                                       │
│       • Show response (success)                                 │
│       • Show error + retry info (failure)                       │
│       • Show queue status (if queued)                           │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Circuit Breaker State Diagram

```
                          START
                            │
                            ▼
                    ┌───────────────┐
                    │    CLOSED      │ (Normal operation)
                    │   Delays OK    │
                    └───┬───────┬───┘
                        │       │
                        │       │ 5+ failures
                        │       │
                    Success    │
                        │       ▼
                        │  ┌────────────┐
                        │  │   OPEN     │ (Service paused)
                        │  │  60s wait  │
                        │  └────┬───────┘
                        │       │
                        │       │ 60s timeout elapsed
                        │       │
                        │       ▼
                    ┌──────────────────────┐
                    │   HALF-OPEN          │ (Recovery mode)
                    │  Strict thresholds   │
                    └──┬─────────┬──────┬──┘
                       │         │      │
                  Success?   Failure?  3+ Success?
                       │         │      │
                       ▼         ▼      ▼
                    CLOSED     OPEN   CLOSED
                    Success!   Reopen  Success!
                              Circuit
```

---

## 3. Backoff & Delay Progression

```
Request Timeline:

Request 1: Delay: 500ms   → Send → Success ✓
           ↓
Request 2: Delay: 500ms   → Send → Success ✓
           ↓
Request 3: Delay: 500ms   → Send → 429 Error ✗
           ↓
Request 4: Delay: 750ms   → Wait 750ms → Send → 429 Error ✗
           ↓
Request 5: Delay: 1125ms  → Wait 1125ms → Send → 429 Error ✗
           ↓
Request 6: Delay: 1690ms  → Wait 1690ms → Send → 429 Error ✗
           ↓
Request 7: Delay: 2535ms  → Wait 2535ms → Send → 429 Error ✗
           ↓
Circuit Breaker OPENS ─→ Pause for 60s ─→ Try recovery ─→ Resume
```

---

## 4. Queue Processing Sequence

```
Multiple Rapid Requests:

User Sends:  Message 1  Message 2  Message 3  Message 4
                 │           │           │          │
Queue Receives:  ├──────────┬┴──────────┬┴──────────┤
                 │          │          │           │
Processing:  In Progress   Queued    Queued     Queued
             (500ms)      Position 1 Position 2 Position 3
                 │
                 ▼
             Wait 500ms
                 │
                 ▼
             Call OpenAI ─→ Response 1 ✓
                 │
                 ▼
             Process Message 2
             Wait 500ms
                 │
                 ▼
             Call OpenAI ─→ Response 2 ✓
                 │
                 ▼
             Process Message 3
             ... continues ...
```

---

## 5. Error Type Decision Tree

```
┌─ API Response ─┐
│                │
└────────┬───────┘
         │
         ▼
    Response OK?
         │
    ┌────┴────┐
    │          │
  YES         NO
    │          │
    │          ▼
    │      Status Code?
    │          │
    │      ┌───┼───┬───┬────┐
    │      │   │   │   │    │
    │     401 402 404 429  500+
    │      │   │   │   │    │
    │      ▼   ▼   ▼   ▼    ▼
    │   Invalid No  Config Rate  Server
    │   Key  Cred  Error  Limit  Error
    │      │   │   │   │    │
    │      │   │   │   │    ├─→ RETRY
    │      │   │   │   │    │
    │      └─→ ├─→ ├─→ ┤    │
    │            │   └──┴────┘
    │            │
    │      ┌─────┴─────┐
    │      │           │
    │      ▼           ▼
    │    Queue      Check
    │    Request    Circuit
    │             Breaker
    │
    └────────────┐
                 │
                 ▼
            Return Stream
                 │
                 ▼
            Chat Component
```

---

## 6. Component Architecture

```
┌──────────────────────────────────────────────────────┐
│                    Chat Component                    │
│              (src/pages/Chat.tsx)                    │
├──────────────────────────────────────────────────────┤
│  • UI State: messages, input, loading                │
│  • Queue State: queueStatus                          │
│  • User Feedback: toast notifications                │
└────────┬─────────────────────────────────┬───────────┘
         │                                 │
         ▼                                 ▼
┌──────────────────────┐     ┌─────────────────────────────┐
│ callOpenAIAPI()      │     │  globalRequestQueue         │
│ (aiService.ts)       │     │  (requestQueue.ts)          │
├──────────────────────┤     ├─────────────────────────────┤
│ • System prompt      │     │ • Queue management          │
│ • Message assembly   │     │ • Adaptive delays           │
│ • Error handling     │     │ • Circuit breaker           │
│ • Streaming setup    │     │ • Rate limit detection      │
└────────┬─────────────┘     │ • State monitoring          │
         │                   └────────────┬────────────────┘
         └───────────┬──────────────────┘
                     │
                     ▼
         ┌──────────────────────┐
         │  OpenAI API          │
         │  /chat/completions   │
         │  (Stream Response)   │
         └──────────────────────┘
```

---

## 7. Class Relationship Diagram

```
RequestQueue
├─ Queue: QueuedRequest[]
├─ CircuitBreakerState: enum
├─ AdaptiveBackoff: algorithm
├─ RateLimitManager: logic
│
├─ Methods:
│  ├─ enqueue<T>(execute): Promise<T>
│  ├─ processQueue(): Promise<void>
│  ├─ applyRateLimit(): Promise<void>
│  ├─ onSuccess(): void
│  ├─ onFailure(): void
│  ├─ onRateLimit(error): void
│  ├─ getStatus(): Status
│  └─ reset(): void
│
└─ Properties:
   ├─ minDelayMs: number
   ├─ maxDelayMs: number
   ├─ currentDelayMs: number
   ├─ failureThreshold: number
   ├─ circuitBreakerState: CircuitBreakerState
   ├─ rateLimitDetected: boolean
   └─ rateLimitResetTime: number
```

---

## 8. Error Handling Matrix

```
Error Status    Action                      User Message
─────────────────────────────────────────────────────────────
401             Show error, stop            "Invalid API key"
402             Show error, stop            "Add credits"
404             Show error, stop            "Configuration error"
429             Queue + auto-retry          "Rate limited (Queued)"
500-599         Queue + auto-retry          "Service temporarily down"
Timeout         Queue + auto-retry          "Request timeout (retrying)"
Network Error   Queue + auto-retry          "Connection error (retrying)"
```

---

## 9. State Transition Summary

```
User Action             Queue State        Circuit State       Delay
──────────────────────────────────────────────────────────────────
Send message            Active             CLOSED              500ms
Success                 Empty              CLOSED              450ms↓
Failure #1              Processing         CLOSED              750ms↑
Failure #2              Processing         CLOSED              1125ms↑
...
Failure #5              Blocked            OPEN → Paused       PAUSED
(Wait 60s)
Auto-recover            Testing            HALF-OPEN           Strict
Success #1              Empty              HALF-OPEN           Strict
Success #2              Empty              HALF-OPEN           Strict
Success #3              Empty              CLOSED              500ms↓
```

---

## 10. Performance Comparison

```
BEFORE                              AFTER
──────────────────────────────────────────────────────────
Request 1: Call → 429 Error        Request 1: Call → 429 Error
Request 2: Call → 429 Error        Request 2: Wait 750ms → Call → 429
Request 3: Call → 429 Error        Request 3: Wait 1125ms → Call → 429
Request 4: Call → Fail             Request 4: Wait 1690ms → Call → Success ✓
Request 5: Fail                    Request 5: Wait 2535ms → Call → Success ✓

Result: User sees errors            Result: User sees auto-retry progress
        Multiple failures                    Eventual success
        Poor UX                             Excellent UX
        API cascade fails                   Circuit breaker protected
```

---

**Diagram Last Updated**: January 27, 2026
**Status**: Complete and Accurate
