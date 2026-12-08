<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NotificationResource;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

/**
 * Notifications du donneur connecté : la cloche et la liste (US5).
 * Un donneur ne voit et ne modifie que ses propres notifications.
 */
class NotificationController extends Controller
{
    /**
     * Liste paginée : non lues d'abord, puis les plus récentes.
     * meta.unread_count donne le chiffre du badge de la cloche.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $user = $request->user();

        $notifications = $user->notifications()
            ->with(['bloodRequest.center', 'appointment'])
            ->orderByRaw('CASE WHEN read_at IS NULL THEN 0 ELSE 1 END')
            ->latest()
            ->latest('id')
            ->paginate(20);

        return NotificationResource::collection($notifications)->additional([
            'meta' => ['unread_count' => $user->notifications()->whereNull('read_at')->count()],
        ]);
    }

    /**
     * Marque une notification comme lue. 404 si elle appartient à quelqu'un d'autre.
     */
    public function markAsRead(Request $request, Notification $notification): Response
    {
        abort_unless((int) $notification->user_id === (int) $request->user()->id, 404);

        // On garde la date de la première lecture
        if ($notification->read_at === null) {
            $notification->update(['read_at' => now()]);
        }

        return response()->noContent();
    }

    /**
     * Bouton « Tout marquer comme lu ».
     */
    public function markAllAsRead(Request $request): Response
    {
        $request->user()->notifications()->whereNull('read_at')->update(['read_at' => now()]);

        return response()->noContent();
    }
}