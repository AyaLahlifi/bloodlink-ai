# Diagramme de classes métier — version corrigée (v2)

> Remplace la figure 7 du livrable 2. Le diagramme est en **Mermaid** : GitHub l'affiche directement.
> Pour l'exporter en PNG/SVG pour le rapport, ouvrir [`diagramme-classes.html`](diagramme-classes.html) dans un navigateur et cliquer sur **Télécharger**.

```mermaid
classDiagram
direction TB

class Utilisateur {
  -int idUtilisateur
  -string nom
  -string prenom
  -string email
  -string motDePasse
  -string telephone
  -string ville
  -string role
  +seConnecter() bool
  +seDeconnecter() void
  +modifierProfil() void
  +changerMotDePasse() void
}

class Donneur {
  -string groupeSanguin
  -string sexe
  -date dateNaissance
  -string disponibilites
  -bool alertesActivees
  +consulterBesoins() List~DemandeSang~
  +reserverCreneau(Creneau c) RendezVous
  +annulerRendezVous(RendezVous r) void
  +consulterHistorique() List~Don~
  +dateDernierDon() date
  +estEligible(date jour) bool
}

class ResponsableCentre {
  -string fonction
  +gererStocks() void
  +publierDemande() DemandeSang
  +consulterRendezVous() List~RendezVous~
  +consulterPrevisions() List~PrevisionDemande~
  +validerSuggestion(SuggestionIA s) void
  +rejeterSuggestion(SuggestionIA s) void
}

class PersonnelMedical {
  -string specialite
  +verifierInfosDonneur(Donneur d) void
  +validerDon(Don d) void
  +consulterDossierDonneur(Donneur d) void
}

class Administrateur {
  +gererComptes() void
  +attribuerRole(Utilisateur u, string role) void
  +supprimerUtilisateur(Utilisateur u) void
  +consulterRapports() void
}

class CentreTransfusion {
  -int idCentre
  -string nom
  -string ville
  -string adresse
  +consulterStocks() List~Stock~
  +consulterRendezVous() List~RendezVous~
}

class Stock {
  -int idStock
  -string groupeSanguin
  -int quantite
  -int seuil
  -datetime dateMiseAJour
  +mettreAJour(int quantite) void
  +estCritique() bool
}

class DemandeSang {
  -int idDemande
  -string groupeSanguin
  -int quantite
  -string urgence
  -string ville
  -datetime dateDemande
  -datetime dateLimite
  -string message
  -string statut
  +publier() void
  +modifier() void
  +cloturer(string statut) void
  +notifierDonneursEligibles() int
}

class Campagne {
  -int idCampagne
  -string titre
  -string lieu
  -date dateDebut
  -date dateFin
  +publier() void
  +consulter() void
}

class Creneau {
  -int idCreneau
  -datetime debut
  -datetime fin
  -int capacite
  +placesRestantes() int
}

class RendezVous {
  -int idRdv
  -datetime dateReservation
  -string statut
  +reserver() void
  +confirmer() void
  +annuler() void
}

class Don {
  -int idDon
  -date dateDon
  -string groupeSanguin
  -int volumeMl
  -string statut
  +enregistrer() void
  +valider() void
}

class Notification {
  -int idNotification
  -string type
  -string message
  -datetime dateEnvoi
  -bool lue
  +envoyer() void
  +marquerCommeLue() void
}

class PrevisionDemande {
  -int idPrevision
  -string groupeSanguin
  -date dateCible
  -float quantitePrevue
  -datetime dateGeneration
  +enregistrer() void
  +consulter() PrevisionDemande
}

class SuggestionIA {
  -int idSuggestion
  -string type
  -string texteAlerte
  -string actionsProposees
  -string priorite
  -string statut
  -datetime dateCreation
  +valider() void
  +rejeter() void
}

Utilisateur <|-- Donneur
Utilisateur <|-- ResponsableCentre
Utilisateur <|-- PersonnelMedical
Utilisateur <|-- Administrateur

CentreTransfusion "1" -- "1..*" ResponsableCentre : emploie
CentreTransfusion "1" -- "0..*" PersonnelMedical : emploie
CentreTransfusion "1" -- "0..*" Stock : gère
CentreTransfusion "1" -- "0..*" DemandeSang : concerne
CentreTransfusion "1" -- "0..*" Campagne : organise
CentreTransfusion "1" -- "0..*" Creneau : propose
CentreTransfusion "1" -- "0..*" Don : collecte
CentreTransfusion "1" -- "0..*" PrevisionDemande : possède

ResponsableCentre "1" -- "0..*" DemandeSang : publie
ResponsableCentre "1" -- "0..*" SuggestionIA : valide ou rejette

Campagne "0..1" -- "0..*" Creneau : regroupe
Creneau "1" -- "0..*" RendezVous : est réservé par
Donneur "1" -- "0..*" RendezVous : réserve
DemandeSang "0..1" -- "0..*" RendezVous : répond à
RendezVous "1" -- "0..1" Don : aboutit à

Donneur "1" -- "0..*" Don : effectue
PersonnelMedical "0..1" -- "0..*" Don : valide

Donneur "1" -- "0..*" Notification : reçoit
DemandeSang "0..1" -- "0..*" Notification : déclenche
RendezVous "0..1" -- "0..*" Notification : concerne

DemandeSang "0..*" -- "0..*" PrevisionDemande : sert de base à
PrevisionDemande "0..1" -- "0..*" SuggestionIA : motive
DemandeSang "0..1" -- "0..*" SuggestionIA : message d'alerte pour
```

## Valeurs autorisées (énumérations)

| Attribut | Valeurs |
|---|---|
| `Utilisateur.role` | `donneur`, `responsable`, `personnel_medical`, `admin` |
| `groupeSanguin` | `O+`, `O-`, `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-` |
| `Donneur.sexe` | `F`, `M` (sert uniquement au délai entre deux dons) |
| `DemandeSang.urgence` | `24h`, `48h`, `72h` |
| `DemandeSang.statut` | `ouverte`, `satisfaite`, `expiree`, `annulee` |
| `RendezVous.statut` | `en_attente`, `confirme`, `annule`, `honore` |
| `Don.statut` | `enregistre`, `valide` |
| `Notification.type` | `alerte_besoin`, `confirmation_rdv`, `rappel_rdv`, `annulation_rdv` |
| `SuggestionIA.type` | `message_alerte`, `risque_penurie` |
| `SuggestionIA.statut` | `en_attente`, `validee`, `rejetee` |

## Ce qui a changé par rapport au livrable 2

| # | Changement | Pourquoi |
|---|---|---|
| 1 | **Suppression des liaisons en pointillés** (« analyse disponibilité », « exploite données », « générer ») | Ce n'étaient pas des associations entre données. |
| 2 | **Suppression de `ServicePrevisionIA`** | Une fois les pointillés retirés, il n'avait plus de lien. C'est un service technique (`ForecastService` dans Laravel + service Python), pas une donnée métier : il sera décrit dans l'architecture, pas dans le diagramme de classes. |
| 3 | **Suppression de `HistoriqueDemande`** | Elle répétait `DemandeSang`. L'historique, ce sont simplement les demandes passées : on ajoute `dateDemande` et le `statut` (`ouverte` → `satisfaite` / `expiree` / `annulee`). Les prévisions sont calculées à partir des demandes clôturées (lien « sert de base à »). |
| 4 | **`Notification` liée à `RendezVous`** (« concerne ») et à `DemandeSang` (« déclenche ») | Une notification est soit une alerte de besoin, soit une confirmation, un rappel ou une annulation de rendez-vous. |
| 5 | **Nouvelle classe `Don`** | Elle est nécessaire pour savoir qui a déjà donné et à quelle date (éligibilité), et pour US10 (historique). Elle remplace `nombreDons`, qui devient un calcul. Le personnel médical valide un don. |
| 6 | **Nouvelle classe `Creneau`** | Le donneur réserve un créneau proposé par le centre (US6). Un créneau peut appartenir à une campagne. |
| 7 | **Héritage nettoyé** | Les sous-classes n'ont plus leur propre identifiant (`id_donneur`, `idResponsable`…) : elles héritent de `idUtilisateur`. |
| 8 | **Multiplicités corrigées** | Un responsable travaille dans **un** centre (avant : un responsable gérait 0..* centres). Le personnel médical est maintenant rattaché à un centre. |
| 9 | **Attributs ajoutés** | `Stock.seuil` (visible dans la maquette Stocks), `Donneur.sexe` et `dateNaissance` (règles d'éligibilité), `DemandeSang.ville` et `dateLimite`, `SuggestionIA.statut` (valider / rejeter). |
| 10 | **Fautes corrigées** | `diaponibilites`, `groupesanguin`, `gererCompies`, `attribuerRolest`, `supprimerUtilsateur`, `HistoriquaDemande`, `dataDeDemande`… |

## Correspondance avec les tables MySQL

| Classe | Table | Remarque |
|---|---|---|
| Utilisateur + 4 rôles | `users` | colonne `role`, `center_id` (nullable) pour responsable et personnel |
| Donneur | `donor_profiles` | `user_id`, `blood_group`, `sex`, `birth_date`, `availability`, `alerts_enabled` |
| CentreTransfusion | `centers` | |
| Stock | `stocks` | `threshold` = seuil |
| DemandeSang | `blood_requests` | `requested_at` = dateDemande, `deadline_at`, `status` |
| Campagne | `campaigns` | |
| Creneau | `slots` | `campaign_id` nullable |
| RendezVous | `appointments` | `blood_request_id` nullable |
| Don | `donations` | `appointment_id` nullable, `validated_by` nullable |
| Notification | `notifications` | table **à nous** (`user_id`, `type`, `blood_request_id`, `appointment_id`, `read_at`). On n'utilise pas `make:notifications-table`. |
| PrevisionDemande | `demand_forecasts` | |
| SuggestionIA | `ai_suggestions` | `blood_request_id` et `demand_forecast_id` nullable |
| *(lien n-n)* | `demand_forecast_sources` | optionnel : on peut se contenter de la période utilisée |
