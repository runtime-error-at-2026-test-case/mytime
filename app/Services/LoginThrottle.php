<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;

/**
 * Login lockout with a sliding window.
 *
 * If one account fails its password MAX_FAILURES times from one network
 * address within any WINDOW_SECONDS span, that account is blocked from that
 * address for LOCK_SECONDS. A successful login clears the failures.
 *
 * Keys are hashed, so the cache never holds a username, email or IP in plain text.
 */
class LoginThrottle
{
    public const MAX_FAILURES = 5;
    public const WINDOW_SECONDS = 300;   // 5 minutes, sliding
    public const LOCK_SECONDS = 600;     // 10 minutes

    private string $key;

    public function __construct(string $login, ?string $ip)
    {
        $this->key = hash('sha256', mb_strtolower(trim($login)) . '|' . ($ip ?? 'unknown'));
    }

    /** Seconds left on an active block, or 0 if not blocked. */
    public function secondsLocked(): int
    {
        $until = (int) Cache::get($this->lockKey(), 0);

        return max(0, $until - now()->getTimestamp());
    }

    /** Record one failure. Returns seconds locked (0 if this failure did not cause a block). */
    public function recordFailure(): int
    {
        return Cache::lock('login_mutex:' . $this->key, 5)->block(5, function () {
            $now = now()->getTimestamp();
            $cutoff = $now - self::WINDOW_SECONDS;

            $failures = array_values(array_filter(
                (array) Cache::get($this->failKey(), []),
                fn ($t) => (int) $t > $cutoff
            ));
            $failures[] = $now;

            if (count($failures) >= self::MAX_FAILURES) {
                $until = $now + self::LOCK_SECONDS;
                Cache::put($this->lockKey(), $until, self::LOCK_SECONDS);
                Cache::forget($this->failKey());

                return self::LOCK_SECONDS;
            }

            Cache::put($this->failKey(), $failures, self::WINDOW_SECONDS);

            return 0;
        });
    }

    public function clear(): void
    {
        Cache::forget($this->failKey());
    }

    private function failKey(): string
    {
        return 'login_fail:' . $this->key;
    }

    private function lockKey(): string
    {
        return 'login_lock:' . $this->key;
    }
}
