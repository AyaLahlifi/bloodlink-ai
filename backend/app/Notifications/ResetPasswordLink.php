<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * E-mail « mot de passe oublié » : le lien ouvre la page React de réinitialisation
 * (et pas une page Laravel), avec le jeton et l'e-mail dans l'adresse.
 */
class ResetPasswordLink extends Notification
{
    public function __construct(public readonly User $user, public readonly string $token)
    {
    }

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /** Ex. http://localhost:5173/reinitialiser-mot-de-passe?token=…&email=… */
    public function url(): string
    {
        return rtrim(config('bloodlink.frontend_url'), '/').'/reinitialiser-mot-de-passe?'
            .http_build_query(['token' => $this->token, 'email' => $this->user->email]);
    }

    public function toMail(object $notifiable): MailMessage
    {
        $minutes = config('auth.passwords.users.expire');

        return (new MailMessage)
            ->subject('Réinitialisation de votre mot de passe BloodLink AI')
            ->greeting("Bonjour {$this->user->name},")
            ->line('Vous avez demandé à réinitialiser le mot de passe de votre compte BloodLink AI.')
            ->action('Choisir un nouveau mot de passe', $this->url())
            ->line("Ce lien est valable {$minutes} minutes et ne peut servir qu'une seule fois.")
            ->line("Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe ne change pas.")
            ->salutation("L'équipe BloodLink AI");
    }
}
