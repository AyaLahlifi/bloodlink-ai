<?php

namespace App\Providers;

use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Un objet seul est renvoyé tel quel ({id, name…}) et non dans {"data": …}.
        // Les listes paginées gardent le format {data, meta} décrit dans docs/API.md.
        JsonResource::withoutWrapping();
    }
}
