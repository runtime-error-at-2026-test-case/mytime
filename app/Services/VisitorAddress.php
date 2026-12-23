<?php

namespace App\Services;

use Illuminate\Http\Request;

/** Finds the network address a request really came from, for the abuse limits. */
class VisitorAddress
{
    // On Render, Cloudflare sits in front and sets CF-Connecting-IP to the real
    // visitor address; it rejects requests that try to supply this header
    // themselves. X-Forwarded-For can be faked by the visitor and $request->ip()
    // is Render's internal address, so neither is used. Locally there is no
    // Cloudflare, so fall back to the direct connection address.
    public static function of(Request $request): ?string
    {
        $cf = $request->headers->get('CF-Connecting-IP');

        if ($cf && filter_var($cf, FILTER_VALIDATE_IP)) {
            return $cf;
        }

        return $request->server('REMOTE_ADDR');
    }

    // One home or phone gets a whole block of IPv6 addresses (a /64) and can
    // switch between them freely, so the block counts as one visitor.
    public static function network(?string $ip): string
    {
        if ($ip && filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
            return bin2hex(substr(inet_pton($ip), 0, 8));
        }

        return $ip ?? 'unknown';
    }
}
