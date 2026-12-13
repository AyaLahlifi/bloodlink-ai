<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * En-têtes de sécurité HTTP ajoutés à toutes les réponses.
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Le navigateur ne « devine » pas le type d'un fichier (MIME sniffing) : il suit le Content-Type
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        // Aucune page ne peut afficher l'API dans une iframe (protection contre le clickjacking)
        $response->headers->set('X-Frame-Options', 'DENY');
        // L'adresse de la page d'origine n'est jamais envoyée à un autre site
        $response->headers->set('Referrer-Policy', 'no-referrer');

        return $response;
    }
}
