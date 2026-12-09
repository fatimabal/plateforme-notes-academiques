<?php
$base = 'C:\Users\Fatima la plus belle\Desktop\Licence 3\soutenance\plateforme-notes';
$tsFile = $base . '\src\app\pages\espace-admin\espace-admin.ts';
$htmlFile = $base . '\src\app\pages\espace-admin\espace-admin.html';

$ts = file_get_contents($tsFile);

// 1. Ajouter signal reclamations
$ts = str_replace(
    "  protected totalReclamations = 0;",
    "  protected totalReclamations = 0;\r\n  protected readonly reclamations = signal<any[]>([]);",
    $ts
);

// 2. Changer URL et stocker les donnees
$ts = str_replace(
    "this.http.get<any[]>(`\${this.apiUrl}/reclamations`, { headers: this.headers() })\r\n      .subscribe({\r\n        next: (data) => this.totalReclamations = Array.isArray(data) ? data.length : 0,\r\n        error: () => this.totalReclamations = 0",
    "this.http.get<any[]>(`\${this.apiUrl}/reclamations/toutes`, { headers: this.headers() })\r\n      .subscribe({\r\n        next: (data) => { const d = Array.isArray(data) ? data : []; this.reclamations.set(d); this.totalReclamations = d.length; },\r\n        error: () => this.totalReclamations = 0",
    $ts
);

// 3. Ajouter methode traiterReclamation
$ts = str_replace(
    "  protected sauvegarderProfil()",
    "  protected traiterReclamation(r: any, statut: string): void {\r\n    this.http.put(`\${this.apiUrl}/reclamations/\${r.id}`, { statut }, { headers: this.headers() }).subscribe({\r\n      next: () => { r.statut = statut; this.totalReclamations = this.reclamations().filter(x => x.statut === 'en_attente' || x.statut === 'relancee').length; }\r\n    });\r\n  }\r\n\r\n  protected sauvegarderProfil()",
    $ts
);

file_put_contents($tsFile, $ts);
echo "TS OK\n";

// 4. Ajouter section reclamations dans HTML avant section journal
$html = file_get_contents($htmlFile);
$section = '
        <!-- ══ RÉCLAMATIONS ══ -->
        @if (sectionActive() === \'reclamations\') {
        <h1 class="titre-page">Réclamations</h1>
        <section class="carte">
          <h2 class="titre-carte">Toutes les réclamations</h2>
          <table class="table-comptes">
            <thead>
              <tr>
                <th>Étudiant</th>
                <th>Module</th>
                <th>Message</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (r of reclamations(); track r.id) {
              <tr>
                <td class="nom-fort">{{ r.etudiant?.user?.prenom }} {{ r.etudiant?.user?.nom }}</td>
                <td>{{ r.note?.matiere?.libelle ?? \'—\' }}</td>
                <td style="max-width:300px;white-space:normal;">{{ r.message }}</td>
                <td><span class="badge-role" [style.background]="r.statut===\'traitee\' ? \'#dcfce7\' : r.statut===\'relancee\' ? \'#fef9c3\' : \'#fee2e2\'" [style.color]="r.statut===\'traitee\' ? \'#166534\' : r.statut===\'relancee\' ? \'#854d0e\' : \'#b91c1c\'">{{ r.statut }}</span></td>
                <td class="colonne-actions">
                  @if (r.statut !== \'traitee\') {
                  <button type="button" class="bouton-principal" style="font-size:0.8rem;padding:0.3rem 0.7rem;" (click)="traiterReclamation(r, \'traitee\')">✅ Traiter</button>
                  }
                </td>
              </tr>
              }
            </tbody>
          </table>
        </section>
        }

';
$html = str_replace(
    "        <!-- ══ JOURNAL D'AUDIT ══ -->",
    $section . "        <!-- ══ JOURNAL D'AUDIT ══ -->",
    $html
);
file_put_contents($htmlFile, $html);
echo "HTML OK\n";
