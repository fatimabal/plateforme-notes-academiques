<?php
$base = 'C:\Users\Fatima la plus belle\Desktop\Licence 3\soutenance\plateforme-notes';
$tsFile = $base . '\src\app\pages\espace-admin\espace-admin.ts';

$ts = file_get_contents($tsFile);
if ($ts === false) { echo "ERREUR lecture TS\n"; exit(1); }

// Ajouter emailProfil et telephoneProfil apres prenomProfil
$ts = str_replace(
    "  protected prenomProfil = '';\r\n  protected motDePasseProfil",
    "  protected prenomProfil = '';\r\n  protected emailProfil = '';\r\n  protected telephoneProfil = '';\r\n  protected motDePasseProfil",
    $ts
);

// chargerProfil: ajouter email et telephone
$ts = str_replace(
    "        this.prenomProfil = data.prenom ?? '';",
    "        this.prenomProfil = data.prenom ?? '';\r\n        this.emailProfil = data.email ?? '';\r\n        this.telephoneProfil = data.telephone ?? '';",
    $ts
);

// sauvegarderProfil: ajouter telephone dans body
$ts = str_replace(
    "      prenom: this.prenomProfil,\r\n    };",
    "      prenom: this.prenomProfil,\r\n      telephone: this.telephoneProfil,\r\n    };",
    $ts
);

// apres save: recharger telephone
$ts = str_replace(
    "        this.profil.set(data.user ?? data);",
    "        const u = data.user ?? data;\r\n        this.profil.set(u);\r\n        this.telephoneProfil = u.telephone ?? this.telephoneProfil;",
    $ts
);

$written = file_put_contents($tsFile, $ts);
echo $written ? "TS OK\n" : "ERREUR ecriture\n";
