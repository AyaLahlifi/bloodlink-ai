<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // donneur, responsable, personnel_medical, admin (App\Enums\Role)
            $table->string('role', 20)->default('donneur')->index()->after('password');
            $table->string('phone', 20)->nullable()->after('role');
            $table->string('city')->nullable()->index()->after('phone');
            // Renseigné uniquement pour un responsable ou un personnel médical
            $table->foreignId('center_id')->nullable()->after('city')->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('center_id');
            $table->dropIndex(['role']);
            $table->dropIndex(['city']);
            $table->dropColumn(['role', 'phone', 'city']);
        });
    }
};
