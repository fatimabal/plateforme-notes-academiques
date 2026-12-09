<?php
$base = 'C:\Users\Fatima la plus belle\Desktop\Licence 3\soutenance\plateforme-notes';
$tsFile = $base . '\src\app\pages\espace-admin\espace-admin.ts';
$htmlFile = $base . '\src\app\pages\espace-admin\espace-admin.html';

$ts = file_get_contents($tsFile);
if ($ts === false) { echo "ERREUR lecture TS\n"; exit(1); }

$ts = str_replace(
    "  protected nomProfil = '';\n  protected prenomProfil = '';\n  protected motDePasseProfil = '';\n  protected motDePasseProfilConfirme = '';",
    "  protected nomProfil = '';\n  protected prenomProfil = '';\n  protected emailProfil = '';\n  protected telephoneProfil = '';\n  protected motDePasseProfil = '';\n  protected motDePasseProfilConfirme = '';",
    $ts
);
$ts = str_replace(
    "        this.nomProfil = data.nom ?? '';\n        this.prenomProfil = data.prenom ?? '';",
    "        this.nomProfil = data.nom ?? '';\n        this.prenomProfil = data.prenom ?? '';\n        this.emailProfil = data.email ?? '';\n        this.telephoneProfil = data.telephone ?? '';",
    $ts
);
$ts = str_replace(
    "    const body: any = {\n      nom: this.nomProfil,\n      prenom: this.prenomProfil,\n    };",
    "    const body: any = {\n      nom: this.nomProfil,\n      prenom: this.prenomProfil,\n      telephone: this.telephoneProfil,\n    };",
    $ts
);
$ts = str_replace(
    "        this.profil.set(data.user ?? data);\n        localStorage.setItem('nom', this.nomProfil);\n        localStorage.setItem('prenom', this.prenomProfil);\n        this.motDePasseProfil = '';\n        this.motDePasseProfilConfirme = '';\n        this.profilEnEdition.set(false);",
    "        const u = data.user ?? data;\n        this.profil.set(u);\n        this.telephoneProfil = u.telephone ?? this.telephoneProfil;\n        localStorage.setItem('nom', this.nomProfil);\n        localStorage.setItem('prenom', this.prenomProfil);\n        this.motDePasseProfil = '';\n        this.motDePasseProfilConfirme = '';\n        this.profilEnEdition.set(false);",
    $ts
);
file_put_contents($tsFile, $ts);
echo "TS OK\n";

$html = file_get_contents($htmlFile);
if ($html === false) { echo "ERREUR lecture HTML\n"; exit(1); }

$html = str_replace(
    '<p style="margin:0.25rem 0 0;font-weight:700;color:#111;">Administrateur</p>' . "\r\n" . '          </div>' . "\r\n" . '        </div>',
    '<p style="margin:0.25rem 0 0;font-weight:700;color:#111;">Administrateur</p>' . "\r\n" . '          </div>' . "\r\n" . '          <div style="background:#f8faff;border-radius:8px;padding:0.75rem 1rem;">' . "\r\n" . '            <p style="margin:0;font-size:0.72rem;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;font-weight:600;">T&eacute;l&eacute;phone</p>' . "\r\n" . "            <p style=\"margin:0.25rem 0 0;font-weight:700;color:#111;\">{{ profil()?.telephone ?? '—' }}</p>" . "\r\n" . '          </div>' . "\r\n" . '        </div>',
    $html
);
$html = str_replace(
    '<div class="champ">' . "\r\n" . '            <label>Nouveau mot de passe <span',
    '<div class="champ">' . "\r\n" . '            <label>Email</label>' . "\r\n" . '            <input type="email" [value]="emailProfil" readonly style="background:#f3f4f6;cursor:not-allowed;" />' . "\r\n" . '          </div>' . "\r\n" . '          <div class="champ">' . "\r\n" . '            <label>T&eacute;l&eacute;phone</label>' . "\r\n" . '            <input type="tel" [(ngModel)]="telephoneProfil" [ngModelOptions]="{standalone:true}" />' . "\r\n" . '          </div>' . "\r\n" . '          <div class="champ">' . "\r\n" . '            <label>Nouveau mot de passe <span',
    $html
);
file_put_contents($htmlFile, $html);
echo "HTML OK\n";
