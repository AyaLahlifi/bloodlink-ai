<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Filtre par rôle, à placer après auth:sanctum.
 * Exemples : ->middleware('role:admin') ou ->middleware('role:responsable,personnel_medical').
 */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        if (! in_array($request->user()?->role->value, $roles, true)) {
            abort(403, 'Accès réservé à un autre rôle.');
        }

        return $next($request);
    }
}
