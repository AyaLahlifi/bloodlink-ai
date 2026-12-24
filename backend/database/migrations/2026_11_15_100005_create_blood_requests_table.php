<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('blood_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('center_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('blood_group', 3);
            $table->unsignedInteger('quantity');
            // 24h, 48h ou 72h
            $table->string('urgency', 3);
            $table->string('city');
            $table->text('message')->nullable();
            // ouverte, satisfaite, expiree, annulee
            $table->string('status', 20)->default('ouverte');
            $table->dateTime('requested_at');
            $table->dateTime('deadline_at');
            $table->unsignedInteger('notified_count')->default(0);
            $table->timestamps();

            $table->index(['status', 'city', 'blood_group']);
            $table->index(['center_id', 'blood_group', 'requested_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('blood_requests');
    }
};
