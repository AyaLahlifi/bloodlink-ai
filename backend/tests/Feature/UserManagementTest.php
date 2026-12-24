<?php

use App\Enums\Role;
use App\Models\Center;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

test('seul un admin accède à la gestion des comptes', function () {
    $target = User::factory()->create();

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/users')->assertForbidden();
    $this->patchJson("/api/users/{$target->id}", ['role' => 'admin'])->assertForbidden();
    $this->deleteJson("/api/users/{$target->id}")->assertForbidden();

    Sanctum::actingAs(User::factory()->manager()->create());
    $this->getJson('/api/users')->assertForbidden();

    expect($target->fresh()->role)->toBe(Role::Donor);
});

test('la gestion des comptes exige un jeton', function () {
    $this->getJson('/api/users')->assertUnauthorized();
});

test("l'admin liste les comptes et filtre par rôle", function () {
    Sanctum::actingAs(User::factory()->admin()->create());
    User::factory()->count(3)->create();
    User::factory()->manager()->create(['name' => 'Sofia']);

    $this->getJson('/api/users')
        ->assertOk()
        ->assertJsonCount(5, 'data')
        ->assertJsonPath('meta.total', 5)
        ->assertJsonStructure(['data', 'meta' => ['current_page', 'last_page', 'total']]);

    $this->getJson('/api/users?role=responsable')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.name', 'Sofia');
});

test("l'admin nomme un responsable et le rattache à un centre", function () {
    Sanctum::actingAs(User::factory()->admin()->create());
    $user = User::factory()->create();
    $center = Center::factory()->create();

    // Sans centre : refusé.
    $this->patchJson("/api/users/{$user->id}", ['role' => 'responsable'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('center_id');

    $this->patchJson("/api/users/{$user->id}", ['role' => 'responsable', 'center_id' => $center->id])
        ->assertOk()
        ->assertJsonPath('role', 'responsable')
        ->assertJsonPath('center_id', $center->id);
});

test('repasser un compte en donneur lui retire son centre', function () {
    Sanctum::actingAs(User::factory()->admin()->create());
    $manager = User::factory()->manager()->create();

    $this->patchJson("/api/users/{$manager->id}", ['role' => 'donneur'])
        ->assertOk()
        ->assertJsonPath('center_id', null);
});

test("l'admin supprime un compte", function () {
    Sanctum::actingAs(User::factory()->admin()->create());
    $user = User::factory()->create();

    $this->deleteJson("/api/users/{$user->id}")->assertNoContent();

    expect(User::find($user->id))->toBeNull();
});

test("l'admin ne peut ni se rétrograder ni se supprimer lui-même", function () {
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);

    $this->patchJson("/api/users/{$admin->id}", ['role' => 'donneur'])->assertForbidden();
    $this->deleteJson("/api/users/{$admin->id}")->assertForbidden();

    expect($admin->fresh()->role)->toBe(Role::Admin);
});
