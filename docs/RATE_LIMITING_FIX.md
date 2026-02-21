# Rate Limiting & API Error Fix - Implementation Guide

## Problem Solved

The application was experiencing OpenAI API rate limiting (429 errors) with a naive retry mechanism that:
- Made simultaneous requests to the API
- Had insufficient backoff strategies
- Lacked circuit breaker protection
- Provided poor UX feedback on rate limiting

## Solution Implemented

### 1. **Request Queue System** (`requestQueue.ts`)
A production-grade queuing system that serializes API requests:

**Features:**
- **Sequential Processing**: Requests are queued and processed one at a time
- **Adaptive Backoff**: Dynamic delay increases from 500ms to 30s based on API response
- **Circuit Breaker Pattern**: Automatically pauses requests when rate limits are detected
  - **CLOSED**: Normal operation (0.5s base delay)
  - **OPEN**: Paused (60s timeout) after 5 consecutive failures
  - **HALF_OPEN**: Gradual recovery with stricter thresholds
  
- **Rate Limit Detection**: Extracts `Retry-After` headers and respects them
- **Exponential Backoff**: Delays multiply by 1.5x on failure, reset on success
- **Status Monitoring**: Provides real-time queue status

### 2. **Updated AI Service** (`aiService.ts`)

**Changes:**
```typescript
// Before: Simple retry with fixed delays
// After: Integrated with global request queue
const response = await globalRequestQueue.enqueue(async () => {
  const result = await makeAPICall(apiKey, messages);
  // Enhanced error handling with proper status codes
  return result;
});
```

**Improvements:**
- Uses global `RequestQueue` singleton for all API calls
- Better error categorization (401, 404, 429, 500+)
- Proper error metadata (status codes, retry-after)
- 30-second timeout on API calls to prevent hanging

### 3. **Enhanced Chat UI** (`Chat.tsx`)

**New Features:**
- **Real-time Queue Display**: Shows active request queue status
- **Rate Limit Alerts**: User-friendly messages when rate limited
- **Queued Request Notification**: Users know their request is pending
- **Loading Indicators**: Animated spinner during processing
- **Better Error Messages**: Context-specific error descriptions

**User Experience:**
```
Normal: Send message → Response streams in
Rate Limited: Send message → "Request Queued (Position 1)" → Auto-retry with backoff
Circuit Open: Shows alert about service being temporarily unavailable
```

## Architecture Benefits

1. **Reliability**: Circuit breaker prevents cascading failures
2. **Scalability**: Queue handles burst traffic gracefully
3. **User-Friendly**: Clear feedback on rate limiting status
4. **Production-Ready**: Follows industry best practices
5. **Maintainable**: Clean separation of concerns

## How It Works

### Request Flow
```
User sends message
    ↓
Request enqueued to RequestQueue
    ↓
Queue applies adaptive delay (500ms - 30s)
    ↓
API call executed with 30s timeout
    ↓
Response success?
    ├─ YES → Delay reduces, circuit stays CLOSED
    └─ NO → Delay increases, check circuit breaker
            ├─ Keep circuit CLOSED (< 5 failures)
            └─ OPEN if 5+ failures detected
    ↓
User receives response or error with context
```

### Backoff Strategy
| Attempt | Delay | Circuit State |
|---------|-------|---------------|
| 1       | 500ms | CLOSED        |
| 2       | 750ms | CLOSED        |
| 3       | 1125ms| CLOSED        |
| 4       | 1690ms| CLOSED        |
| 5       | 2535ms| **OPEN** (paused for 60s) |

## Configuration

### Tunable Parameters (in `requestQueue.ts`)
```typescript
private minDelayMs = 500;           // Minimum 500ms between requests
private maxDelayMs = 30000;         // Maximum 30s delay
private failureThreshold = 5;       // Open circuit after 5 failures
private circuitBreakerTimeoutMs = 60000; // Retry after 1 minute
```

## Testing the Fix

### Scenario 1: Normal Operation
```
✓ Send message → Response in <2 seconds
✓ Send another message → Works immediately
```

### Scenario 2: Rate Limiting (429 Errors)
```
✓ Send message 1 → Shows "Request Queued"
✓ Send message 2 → Shows "Position: 2"
✓ Auto-retry with exponential backoff
✓ Eventually succeeds as rate limit resets
✓ User sees response appear automatically
```

### Scenario 3: Circuit Breaker (5+ Failures)
```
✓ Multiple failures trigger circuit breaker
✓ Alert shows: "Service temporarily unavailable"
✓ All requests rejected immediately (no wasted API calls)
✓ Waits 60 seconds before attempting recovery
```

## Error Handling

### Categorized Error Messages

| Error | User Message |
|-------|--------------|
| 429 | "Rate limited (Queued)" - Auto-retry active |
| 401 | "API key invalid" - Configuration error |
| 402 | "Account insufficient credits" - Billing issue |
| 404 | "Endpoint not found" - Configuration error |
| 5xx | "Service temporarily unavailable" - Retrying |
| Timeout | "Request took too long" - Retry queued |

## Migration Notes

### For Existing Code
No breaking changes! The `callOpenAIAPI()` function signature remains the same.

```typescript
// Existing code works unchanged
const stream = await callOpenAIAPI(messages, role, apiKey);
```

### For Development
If you need to check queue status:
```typescript
import { globalRequestQueue } from "@/services/requestQueue";

const status = globalRequestQueue.getStatus();
console.log(`Queued: ${status.queueLength}, State: ${status.circuitBreakerState}`);
```

## Performance Impact

- **Memory**: Minimal (queue stores only pending requests)
- **CPU**: Negligible (timer-based delays, not busy-waiting)
- **Latency**: Adds controlled backoff, but prevents cascade failures
- **Throughput**: Optimized for OpenAI's rate limits (~3-5 req/min free tier)

## Production Checklist

- ✅ Circuit breaker implemented
- ✅ Exponential backoff with max delay
- ✅ Retry-After header parsing
- ✅ Request timeout handling
- ✅ Rate limit detection
- ✅ User-friendly error messages
- ✅ Queue status monitoring
- ✅ Graceful degradation

## Next Steps (Optional Enhancements)

1. **Persistence**: Save failed requests to localStorage for recovery
2. **Analytics**: Log rate limiting patterns for capacity planning
3. **Fallback**: Use alternative AI provider if primary is rate limited
4. **Caching**: Cache frequent questions to reduce API calls
5. **Priority Queue**: Prioritize requests by user role (admin > student)

---

**Last Updated**: January 27, 2026
**Status**: Production Ready ✓
