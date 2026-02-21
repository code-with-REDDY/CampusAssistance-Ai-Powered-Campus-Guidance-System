/**
 * Request Queue Manager
 * Handles rate limiting with queue, circuit breaker, and adaptive backoff
 */

export interface QueuedRequest<T> {
  execute: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: any) => void;
}

export enum CircuitBreakerState {
  CLOSED = "CLOSED",
  OPEN = "OPEN",
  HALF_OPEN = "HALF_OPEN",
}

export class RequestQueue {
  private queue: QueuedRequest<any>[] = [];
  private isProcessing = false;
  private lastRequestTime = 0;
  private minDelayMs = 100; // Minimum delay between requests (reduced from 500ms)
  private maxDelayMs = 5000; // Maximum delay (reduced from 30s to 5s)
  private currentDelayMs = this.minDelayMs;

  // Circuit breaker
  private circuitBreakerState = CircuitBreakerState.CLOSED;
  private failureCount = 0;
  private successCount = 0;
  private readonly failureThreshold = 5;
  private readonly successThreshold = 2; // Reduced from 3
  private circuitBreakerOpenTime = 0;
  private readonly circuitBreakerTimeoutMs = 15000; // 15 seconds (reduced from 60s)

  // Rate limit detection
  private rateLimitDetected = false;
  private rateLimitResetTime = 0;
  private readonly maxRetryWaitMs = 10000; // Max wait before retrying rate-limited request (10s)

  constructor(minDelayMs = 500) {
    this.minDelayMs = minDelayMs;
    this.currentDelayMs = minDelayMs;
  }

  /**
   * Add a request to the queue
   */
  async enqueue<T>(execute: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({ execute, resolve, reject });
      this.processQueue();
    });
  }

  /**
   * Process the request queue sequentially
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.queue.length === 0) return;

    this.isProcessing = true;

    while (this.queue.length > 0) {
      // Check circuit breaker
      if (this.circuitBreakerState === CircuitBreakerState.OPEN) {
        if (Date.now() - this.circuitBreakerOpenTime > this.circuitBreakerTimeoutMs) {
          this.circuitBreakerState = CircuitBreakerState.HALF_OPEN;
          console.log("Circuit breaker entering HALF_OPEN state");
        } else {
          // Reject all queued requests
          while (this.queue.length > 0) {
            const request = this.queue.shift();
            if (request) {
              request.reject(
                new Error(
                  "Service temporarily unavailable due to rate limiting. Please try again in a moment."
                )
              );
            }
          }
          break;
        }
      }

      const request = this.queue.shift();
      if (!request) break;

      try {
        // Apply rate limiting delay
        await this.applyRateLimit();

        // Execute the request
        const result = await request.execute();

        // Success handling
        this.onSuccess();
        request.resolve(result);
      } catch (error: any) {
        // Check if it's a retryable error
        if (error?.isRetryable && error?.status) {
          // For retryable errors, re-queue the request instead of rejecting
          this.onRateLimit(error);
          // Put request back in queue to retry
          this.queue.unshift(request);
          console.log(
            `Retryable error ${error.status}. Re-queued request. Queue length: ${this.queue.length}`
          );
        } else if (error?.status === 429 || error?.message?.includes("rate limit")) {
          // Fallback for rate limit detection
          this.onRateLimit(error);
          this.queue.unshift(request);
        } else {
          // Non-retryable errors
          this.onFailure();
          request.reject(error);
        }
      }
    }

    this.isProcessing = false;
  }

  /**
   * Apply rate limiting delay
   */
  private async applyRateLimit(): Promise<void> {
    // If rate limit was detected, use exponential backoff with max cap
    if (this.rateLimitDetected && this.rateLimitResetTime > Date.now()) {
      let waitTime = this.rateLimitResetTime - Date.now();
      // Cap the wait time to a maximum of 10 seconds for better UX
      waitTime = Math.min(waitTime, this.maxRetryWaitMs);
      console.log(`Rate limit active. Waiting ${waitTime}ms before next request`);
      await this.delay(waitTime);
      return;
    }

    // Standard delay between requests (minimal for instant responses)
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;

    if (timeSinceLastRequest < this.currentDelayMs) {
      const delayNeeded = this.currentDelayMs - timeSinceLastRequest;
      await this.delay(delayNeeded);
    }

    this.lastRequestTime = Date.now();
  }

  /**
   * Handle successful request
   */
  private onSuccess(): void {
    this.failureCount = 0;

    if (this.circuitBreakerState === CircuitBreakerState.HALF_OPEN) {
      this.successCount++;
      if (this.successCount >= this.successThreshold) {
        this.circuitBreakerState = CircuitBreakerState.CLOSED;
        this.successCount = 0;
        this.currentDelayMs = this.minDelayMs;
        this.rateLimitDetected = false;
        console.log("Circuit breaker CLOSED. Resuming normal operation.");
      }
    } else if (this.circuitBreakerState === CircuitBreakerState.CLOSED) {
      // Gradually reduce delay on success
      this.currentDelayMs = Math.max(
        this.minDelayMs,
        this.currentDelayMs * 0.9
      );
    }
  }

  /**
   * Handle failed request
   */
  private onFailure(): void {
    this.failureCount++;
    this.successCount = 0;

    // Increase delay on failure
    this.currentDelayMs = Math.min(
      this.maxDelayMs,
      this.currentDelayMs * 1.5
    );

    if (
      this.circuitBreakerState === CircuitBreakerState.CLOSED &&
      this.failureCount >= this.failureThreshold
    ) {
      this.circuitBreakerState = CircuitBreakerState.OPEN;
      this.circuitBreakerOpenTime = Date.now();
      console.log(
        "Circuit breaker OPEN due to multiple failures. Pausing requests for 1 minute."
      );
    }
  }

  /**
   * Handle rate limit error
   */
  private onRateLimit(error: any): void {
    this.rateLimitDetected = true;
    this.failureCount++;
    this.successCount = 0;

    // Extract retry-after from error if available, cap at 10 seconds for UX
    let retryAfter = error?.retryAfter || 10; // Default 10 seconds (reduced from 60)
    retryAfter = Math.min(retryAfter, 10); // Cap at 10 seconds max
    this.rateLimitResetTime = Date.now() + retryAfter * 1000;

    // Modest increase in delay (not too aggressive)
    this.currentDelayMs = Math.min(
      this.maxDelayMs,
      Math.max(this.currentDelayMs * 1.2, 200) // 20% increase, not 100%
    );

    console.log(
      `Rate limit detected. Will retry after ${retryAfter}s. New delay: ${this.currentDelayMs}ms`
    );

    if (
      this.circuitBreakerState === CircuitBreakerState.CLOSED &&
      this.failureCount >= 3
    ) {
      this.circuitBreakerState = CircuitBreakerState.OPEN;
      this.circuitBreakerOpenTime = Date.now();
      console.log("Circuit breaker OPEN due to rate limiting.");
    }
  }

  /**
   * Simple delay utility
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get current queue status
   */
  getStatus() {
    return {
      queueLength: this.queue.length,
      isProcessing: this.isProcessing,
      circuitBreakerState: this.circuitBreakerState,
      currentDelayMs: this.currentDelayMs,
      rateLimitDetected: this.rateLimitDetected,
      failureCount: this.failureCount,
    };
  }

  /**
   * Reset the queue
   */
  reset(): void {
    this.queue = [];
    this.isProcessing = false;
    this.failureCount = 0;
    this.successCount = 0;
    this.currentDelayMs = this.minDelayMs;
    this.circuitBreakerState = CircuitBreakerState.CLOSED;
    this.rateLimitDetected = false;
  }
}

// Global singleton instance
export const globalRequestQueue = new RequestQueue(500);
