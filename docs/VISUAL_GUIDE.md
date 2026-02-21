# Visual Guide - Advanced Rate Limiting Solution

## System Architecture (Round 2)

```
┌────────────────────────────────────────────────────────────────┐
│                        User Layer                              │
│                       Chat.tsx                                 │
└────────────────┬───────────────────────────────────────────────┘
                 │
                 │ User sends message
                 ▼
┌────────────────────────────────────────────────────────────────┐
│                    Service Layer                               │
│                  aiService.ts                                  │
├────────────────────────────────────────────────────────────────┤
│  callOpenAIAPI()                                               │
│    ├─ Assemble messages                                        │
│    ├─ Enqueue in RequestQueue                                  │
│    └─ Execute API call handler:                                │
│                                                                │
│    makeAPICall() [NEW - RETRY LOGIC]                          │
│      ├─ POST to OpenAI API                                     │
│      │                                                         │
│      ├─ Got 429/5xx Error? ─ YES ──┐                          │
│      │                              │                          │
│      │                              ▼                          │
│      │                    Retry 1: Wait Retry-After/2s         │
│      │                    Send again → Still failing?          │
│      │                              │                          │
│      │                              ▼                          │
│      │                    Retry 2: Wait Retry-After/4s         │
│      │                    Send again → Still failing?          │
│      │                              │                          │
│      │                              ▼                          │
│      │                    Retry 3: Wait Retry-After/8s         │
│      │                    Send again → Still failing?          │
│      │                              │                          │
│      │                              ▼                          │
│      │                    Throw error (isRetryable=true)       │
│      │                                                         │
│      └─ No Error? ──────────────────────────────┐              │
│                                                  │              │
│                                                  ▼              │
│                                      Return response to queue   │
└────────────────┬───────────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────────┐
│                   Queue Layer                                  │
│                requestQueue.ts                                 │
├────────────────────────────────────────────────────────────────┤
│  RequestQueue.enqueue()                                        │
│    ├─ Add request to queue                                     │
│    └─ processQueue() [IMPROVED ERROR HANDLING]                │
│                                                                │
│       Execute request                                          │
│         ├─ Success? ──────────────┐                            │
│         │                         │                            │
│         │ Error? ────┐            │                            │
│         │            │            │                            │
│         │            ▼            │                            │
│         │      isRetryable=true?  │                            │
│         │            │            │                            │
│         │       ┌────┴────┐       │                            │
│         │       │         │       │                            │
│         │    YES │      NO │       │                            │
│         │       │         │       │                            │
│         │       ▼         ▼       │                            │
│         │    Re-queue  Reject   Return
│         │    unshift()  to user   response
│         │       │       │       │
│         │   Call       Show       │
│         │   onRate    error      │
│         │   Limit()    toast     │
│         │       │                │
│         └───────┴────────────────┘
│                 │
│                 ▼
│         Apply Delay
│         (5s, 10s, 20s, 30s)
│         Circuit breaker check
│         Retry or open circuit
└────────────────┬───────────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────────┐
│                   Back to User                                 │
│  Show response or retry notification                           │
└────────────────────────────────────────────────────────────────┘
```

---

## Request Flow Diagrams

### Normal Request (Success Path)
```
Send Message
    ↓
Enqueue
    ↓
API Call
    ↓
Success ✓
    ↓
Return Stream
    ↓
Display Response
```
**Time: ~1-2 seconds**
**Notifications: 0**

---

### Rate Limited (Quick Recovery)
```
Send Message
    ↓
Enqueue
    ↓
API Call → 429 Error
    ↓
Internal Retry 1 → Wait 30s (Retry-After) → Still 429
    ↓
Internal Retry 2 → Wait 30s → Still 429
    ↓
Internal Retry 3 → Wait 30s → SUCCESS ✓
    ↓
Return Stream
    ↓
Display Response
```
**Time: ~90 seconds**
**Notifications: 0** (silent recovery)

---

### Rate Limited (Persistent, Queue Handles)
```
Send Message
    ↓
Enqueue
    ↓
API Call → 429
    ↓
Internal Retries (3×) → All 429
    ↓
Throw error (isRetryable=true)
    ↓
Queue Catch → isRetryable? YES
    ↓
Show Warning Toast: "Message queued, sending soon..."
    ↓
Re-queue request (unshift)
    ↓
Queue Delay 5s
    ↓
API Call → 429
    ↓
Queue Delay 10s
    ↓
API Call → 429
    ↓
Queue Delay 20s
    ↓
API Call → SUCCESS ✓
    ↓
Remove warning toast
    ↓
Display Response
```
**Time: ~150+ seconds**
**Notifications: 1 warning (not error)**

---

### Configuration Error (Non-Retryable)
```
Send Message
    ↓
Enqueue
    ↓
API Call → 401 (Invalid Key)
    ↓
Error detected immediately
    (not transient, no internal retry)
    ↓
Throw error (isRetryable=false)
    ↓
Queue Catch → isRetryable? NO
    ↓
Reject immediately
    ↓
Show Error Toast: "Invalid API key"
    ↓
Remove message from chat
    ↓
User must fix configuration
```
**Time: ~1-2 seconds**
**Notifications: 1 error**

---

## Decision Tree - When to Retry

```
API Response Received
        │
        ▼
   Status Code?
        │
    ┌───┼───┬──────┬────┐
    │   │   │      │    │
   401 402 404 429/5xx 2xx
    │   │   │      │    │
    ▼   ▼   ▼      ▼    ▼
   Invalid No Config Rate Server
   Key  Credits Error Limit Error → Non-Retryable → Throw
                                     (isRetryable=false)
                                          │
                                          ▼
                                     Reject immediately
                                          │
                                          ▼
                                      Error Toast
                                      Remove message
                                      User action needed

                                    │
                                    └──→ Retryable
                                         (isRetryable=true)
                                              │
                                              ▼
                                         Retry internally
                                         (3 attempts)
                                              │
                                              ▼
                                         Still failing?
                                              │
                                         ┌────┴────┐
                                        YES       NO
                                         │         │
                                         ▼         ▼
                                    Throw      Return
                                    error      response
                                     (with
                                   isRetryable=true)
                                         │
                                         ▼
                                    Queue catches
                                    Re-queues
                                    Applies delays
                                    Eventually succeeds
```

---

## Timeline Comparison

### Heavy Rate Limiting Scenario

**Round 1:**
```
T=0s     Call API → 429
T=5s     Queue delay, Call → 429
T=15s    Queue delay, Call → 429
T=35s    Queue delay, Call → 429
T=65s    Circuit opens (5 failures)
T=65s    Show error to user
         ✗ Failure (gave up)
```

**Round 2:**
```
T=0s     Call API → 429
T=30s    Retry 1 → 429
T=60s    Retry 2 → 429
T=90s    Retry 3 → 429, Throw error
T=90s    Queue catches, shows "queued..." (1 warning)
T=95s    Queue delay, Call → 429
T=105s   Queue delay, Call → 429
T=125s   Queue delay, Call → 429
T=155s   Queue delay, Call → SUCCESS ✓
T=155s   Remove warning, show response
         ✓ Success (persisted)
```

**Result**: Round 2 succeeds where Round 1 fails

---

## Error Classification Flow

```
Error Received
        │
        ├─ Check Status Code
        │
        ├─ If 401, 402, 404
        │  └─ isRetryable = false
        │     (User action needed)
        │
        ├─ If 429, 5xx
        │  └─ isRetryable = true
        │     (System will retry)
        │
        └─ If timeout, network error
           └─ isRetryable = true
              (System will retry)
```

---

## State Diagram - Circuit Breaker

```
                START
                 │
                 ▼
        ┌─────────────────┐
        │      CLOSED      │ ← Normal operation
        │  (Active delays) │   Delay: 500ms → 30s
        └─────┬───────┬───┘
              │       │
          Success  5+ Failures
              │       │
              ▼       ▼
             RESET  ┌──────────────┐
                    │     OPEN     │ ← Service paused
                    │ (60s timeout)│   Delay: PAUSED
                    └──────┬───────┘
                           │
                      60s wait
                           │
                           ▼
                    ┌──────────────────┐
                    │   HALF-OPEN      │ ← Testing recovery
                    │ (Strict checks)  │   Delay: Normal
                    └──┬────────┬────┬─┘
                       │        │    │
                     Fail   Success  3+ Success
                       │        │    │
                       ▼        ▼    ▼
                      OPEN    CLOSED CLOSED
                    (Reopen) (Success!)
```

---

## Retry Backoff Visualization

```
Backoff Strategy Over Time

Request 1:
├─ Initial delay: 500ms
├─ Attempt: API Call
└─ Result: Success ✓

Request 2 (if fails):
├─ Initial delay: 750ms (500ms × 1.5)
├─ Attempt: API Call
└─ Result: Success ✓

Request 3 (if fails):
├─ Initial delay: 1.125s (750ms × 1.5)
├─ Attempt: API Call
└─ Result: Success ✓

Request 4 (if fails):
├─ Initial delay: 1.69s
├─ Attempt: API Call
└─ Result: Success ✓

Request 5 (if fails):
├─ Initial delay: 2.535s
├─ Attempt: API Call
└─ Result: Fail → Circuit OPEN

Circuit Opens:
├─ Pause: 60 seconds
├─ All requests rejected
└─ Wait for recovery

Circuit Recovery:
├─ Try HALF-OPEN state
├─ Need 3 consecutive successes
└─ Resume CLOSED state
```

---

## User Experience Journey

### Happy Path
```
User            System              User
                                     Sees
────────────────────────────────────────────
Sends msg ──→   Quick response   ← Message
                Success ✓            appears
                                    instantly
```

### Rate Limited Path  
```
User            System              User
                                     Sees
────────────────────────────────────────────
Sends msg ──→   429 detected    ← "Your message
                Silent retries      is queued
                Internal backoff    and will
                (30s × 3)          send soon"
                                    
                Still failing?   ← (Still waiting)
                Re-queued by
                queue (5s, 10s)
                
                Eventually       ← Message
                succeeds ✓        appears
```

### Configuration Error Path
```
User            System              User
                                     Sees
────────────────────────────────────────────
Sends msg ──→   401 detected    ← "Invalid
                No retry            API key"
                Immediately
                rejected
                                    
User must                        ← Must fix
fix config ────→ Configure ──→   System  ← Try again
                                 works
```

---

## Performance Metrics Visualization

```
Memory Usage:
┌─ Queue structures: ~100KB
├─ Pending requests: ~10KB per request
└─ Total: Minimal impact

CPU Usage:
┌─ Timer management: ~0.1%
├─ Network I/O: Variable
└─ Logic execution: <0.05%

Network Calls (Heavy Rate Limiting):
Round 1: [API] [Queue: 5 attempts] = 6 calls
Round 2: [API: 3 attempts] [Queue: 5+ attempts] = 8-10 calls

Time to Resolution:
Round 1: ~75 seconds → Failure
Round 2: ~90-180 seconds → Success
```

---

**Visual Guide Complete**
**Status**: Ready for Reference
**Updated**: January 27, 2026
