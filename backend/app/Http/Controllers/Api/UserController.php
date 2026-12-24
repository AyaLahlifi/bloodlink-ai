<?php

namespace App\Http\Controllers\Api;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

/**
 * Gestion des comptes par l'admin (US9).
 */
class UserController extends Controller
{
    /**
     * Liste paginée, filtrable par rôle : GET /api/users?role=responsable
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'role' => ['sometimes', Rule::enum(Role::class)],
        ]);

        $users = User::with(['center', 'donorProfile'])
            ->when($filters['role'] ?? null, fn ($query, $role) => $query->where('role', $role))
            ->orderBy('name')
            ->paginate(20);

        return UserResource::collection($users);
    }

    /**
     * Change le rôle d'un compte. Un responsable ou un personnel médical
     * doit être rattaché à un centre ; les autres rôles n'en ont pas.
     */
    public function update(Request $request, User $user): UserResource
    {
        abort_if($user->is($request->user()), 403, 'Vous ne pouvez pas modifier votre propre rôle.');

        $staffRoles = [Role::Manager->value, Role::MedicalStaff->value];

        $data = $request->validate([
            'role' => ['required', Rule::enum(Role::class)],
            'center_id' => [
                Rule::requiredIf(in_array($request->input('role'), $staffRoles, true)),
                'nullable',
                'integer',
                'exists:centers,id',
            ],
        ]);

        $isStaff = in_array($data['role'], $staffRoles, true);

        // role et center_id ne sont pas "fillable" : on les affecte explicitement.
        $roleChanged = $user->role->value !== $data['role'];

        $user->role = $data['role'];
        $user->center_id = $isStaff ? $data['center_id'] : null;
        $user->save();

        // Nouveau rôle : ses anciens jetons sont supprimés. À la reconnexion, il reçoit un jeton
        // de la durée de son nouveau rôle (ex. un donneur devenu responsable passe de 7 jours à 8 h).
        if ($roleChanged) {
            $user->tokens()->delete();
        }

        return new UserResource($user->load(['center', 'donorProfile']));
    }

    /**
     * Supprime un compte (ses rendez-vous, dons et notifications partent avec lui).
     */
    public function destroy(Request $request, User $user): Response
    {
        abort_if($user->is($request->user()), 403, 'Vous ne pouvez pas supprimer votre propre compte.');

        $user->delete();

        return response()->noContent();
    }
}
