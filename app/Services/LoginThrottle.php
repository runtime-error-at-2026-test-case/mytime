<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;

/**
 * Login lockout with a sliding window, at two levels:
 *
 *  - Per account + network address: PAIR_MAX failures within WINDOW_SECONDS
 *    blocks that account from that address for LOCK_SECONDS.
 *  - Per account, any address: ACCOUNT_MAX failures within WINDOW_SECONDS
 *    blocks that account everywhere for LOCK_SECONDS. This backstop holds even
 *    if an attacker rotates or fakes addresses.
 *
 * A successful login clears the failure counts (not an active block).
 * Keys are hashed, so the cache never holds a username, email or IP in plain text.
 */
class LoginThrottle
{
    public const PAIR_MAX = 5;
    public const ACCOUNT_MAX = 20;
    public const WINDOW_SECONDS = 300;   // 5 minutes, sliding
    public const LOCK_SECONDS = 300;     // 5 minutes

    /** @var array<string,int> hashed key => failure limit */
    private array $scopes;

    public function __construct(string $login, ?string $ip)
    {
        $account = mb_strtolower(trim($login));

        $this->scopes = [
            'pair:' . hash('sha256', $account . '|' . ($ip ?? 'unknown')) => self::PAIR_MAX,
            'acct:' . hash('sha256', $account) => self::ACCOUNT_MAX,
        ];
    }

    /** Seconds left on the longest active block, or 0 if not blocked. */
    public function secondsLocked(): int
    {
        $now = now()->getTimestamp();
        $left = 0;

        foreach (array_keys($this->scopes) as $key) {
            $left = max($left, (int) Cache::get('login_lock:' . $key, 0) - $now);
        }

        return max(0, $left);
    }

    /** Record one failure. Returns seconds locked (0 if this failure did not cause a block). */
    public function recordFailure(): int
    {
        $locked = 0;

        foreach ($this->scopes as $key => $max) {
            $locked = max($locked, $this->recordOn($key, $max));
        }

        return $locked;
    }

    public function clear(): void
    {
        foreach (array_keys($this->scopes) as $key) {
            Cache::forget('login_fail:' . $key);
        }
    }

    private function recordOn(string $key, int $max): int
    {
        return Cache::lock('login_mutex:' . $key, 5)->block(5, function () use ($key, $max) {
            $now = now()->getTimestamp();
            $cutoff = $now - self::WINDOW_SECONDS;

            $failures = array_values(array_filter(
                (array) Cache::get('login_fail:' . $key, []),
                fn ($t) => (int) $t > $cutoff
            ));
            $failures[] = $now;

            if (count($failures) >= $max) {
                Cache::put('login_lock:' . $key, $now + self::LOCK_SECONDS, self::LOCK_SECONDS);
                Cache::forget('login_fail:' . $key);

                return self::LOCK_SECONDS;
            }

            Cache::put('login_fail:' . $key, $failures, self::WINDOW_SECONDS);

            return 0;
        });
    }
}
