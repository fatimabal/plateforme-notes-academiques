import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NotificationService } from '../../core/notification.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-espace-enseignant',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './espace-enseignant.html',
  styleUrl: './espace-enseignant.scss',
})
export class EspaceEnseignant implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly apiUrl = environment.apiUrl;
  protected readonly notif = inject(NotificationService);
  protected afficherNotifs = signal(false);

  protected readonly nomEnseignant =
    `${localStorage.getItem('prenom') ?? ''} ${localStorage.getItem('nom') ?? ''}`.trim() || 'Enseignant';

  // Onglets
  protected readonly ongletActif = signal<'notes' | 'etudiants' | 'reclamations' | 'profil'>('notes');

  // Classe sélectionnée dans l'onglet étudiants
  protected readonly classeVue = signal<number | null>(null);

  // Profil
  protected readonly profil = signal<any>(null);
  protected readonly profilEnEdition = signal(false);
  protected nomEdite = '';
  protected prenomEdite = '';
  protected specialiteEditee = '';
  protected gradeEdite = '';
  protected motDePasseEdite = '';
  protected motDePasseConfirme = '';

  // Données API
  protected matieres = signal<any[]>([]);
  protected modules = signal<any[]>([]); // modules avec leur coefficient
  protected classes = signal<any[]>([]);
  protected classeSelectionnee = signal<number | null>(null);
  protected rechercheEtudiant = '';
  protected etudiants = signal<any[]>([]);
  protected readonly typesEvaluation = ['Devoir', 'Examen', 'Rattrapage'];
  protected semestres = signal<any[]>([]);
  protected readonly mesReclamations = signal<any[]>([]);
  protected readonly etudiantsFiltres = computed(() => {
    const classeId = this.classeSelectionnee();
    let liste = this.etudiants();
    if (classeId) {
      liste = liste.filter(e => e.classe_id === classeId);
    }
    return liste;
  });

  // Notes par statut
  protected readonly toutesLesNotes = signal<any[]>([]);
  protected readonly brouillons = computed(() =>
    this.toutesLesNotes().filter(n => n.statut === 'brouillon')
  );
  protected readonly validees = computed(() =>
    this.toutesLesNotes().filter(n => n.statut === 'valide' || n.statut === 'validee')
  );
  protected readonly publiees = computed(() =>
    this.toutesLesNotes().filter(n => n.statut === 'publiée' || n.statut === 'publie')
  );
  protected readonly reclamationsOuvertes = signal<any[]>([]);

  // Formulaire saisie
  protected readonly form = this.fb.group({
    matiere_id: ['', Validators.required],
    etudiant_id: ['', Validators.required],
    type: [this.typesEvaluation[0], Validators.required],
    semestre_id: ['', Validators.required],
    note: [null as number | null, [Validators.required, Validators.min(0), Validators.max(20)]],
    coefficient: [1, [Validators.required, Validators.min(1)]],
  });

  // Édition en ligne
  protected readonly noteEnEdition = signal<number | null>(null);
  protected noteEditee: number | null = null;
  protected coefficientEdite: number | null = null;

  private get headers(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${localStorage.getItem('token')}` });
  }

  ngOnInit(): void {
    this.notif.charger();
    this.chargerDonnees();
    this.chargerProfil();
  }

  private chargerProfil(): void {
    this.http.get<any>(`${this.apiUrl}/profile`, { headers: this.headers }).subscribe({
      next: (data) => {
        this.profil.set(data);
        this.nomEdite = data.nom ?? '';
        this.prenomEdite = data.prenom ?? '';
        this.specialiteEditee = data.enseignant?.specialite ?? '';
        this.gradeEdite = data.enseignant?.grade ?? '';
      },
      error: () => { }
    });
  }

  private chargerDonnees(): void {
    this.http.get<any[]>(`${this.apiUrl}/notes/mes-notes`, { headers: this.headers }).subscribe({
      next: (data) => this.toutesLesNotes.set(Array.isArray(data) ? data : []),
      error: () => this.toutesLesNotes.set([])
    });

    // Matières affectées à ce professeur
    this.http.get<any[]>(`${this.apiUrl}/mes-matieres`, { headers: this.headers }).subscribe({
      next: (data) => {
        const liste = Array.isArray(data) ? data : [];
        this.matieres.set(liste);
        this.modules.set(liste);
      },
      error: () => this.matieres.set([])
    });

    this.http.get<any[]>(`${this.apiUrl}/classes`, { headers: this.headers }).subscribe({
      next: (data) => this.classes.set(Array.isArray(data) ? data : []),
      error: () => { }
    });

    this.http.get<any[]>(`${this.apiUrl}/etudiants-liste`, { headers: this.headers }).subscribe({
      next: (data) => this.etudiants.set(Array.isArray(data) ? data : []),
      error: () => { }
    });

    this.http.get<any[]>(`${this.apiUrl}/semestres`, { headers: this.headers }).subscribe({
      next: (data) => this.semestres.set(Array.isArray(data) ? data : []),
      error: () => { }
    });

    this.http.get<any[]>(`${this.apiUrl}/reclamations`, { headers: this.headers }).subscribe({
      next: (data) => this.reclamationsOuvertes.set((Array.isArray(data) ? data : []).filter((r: any) => r.statut !== 'traitee')),
      error: () => { }
    });
  }

  protected enregistrerBrouillon(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.http.post(`${this.apiUrl}/notes`, {
      matiere_id: v.matiere_id,
      etudiant_id: v.etudiant_id,
      type: v.type,
      semestre_id: v.semestre_id,
      valeur: v.note,
      coefficient: v.coefficient,
      statut: 'valide',
    }, { headers: this.headers }).subscribe({
      next: () => {
        this.form.patchValue({ note: null, coefficient: 1 });
        this.chargerDonnees();
        alert('Note enregistrée.');
      },
      error: (e) => {
        console.error(e);
        alert(e.status === 0
          ? 'Connexion impossible : la note n\'a pas été enregistrée. Vérifiez votre connexion et réessayez.'
          : `Erreur ${e.status} : la note n'a pas été enregistrée.`);
      }
    });
  }

  protected validerBrouillon(id: number): void {
    this.http.put(`${this.apiUrl}/notes/${id}`, { statut: 'valide' }, { headers: this.headers }).subscribe({
      next: () => this.chargerDonnees(),
      error: (e) => console.error(e)
    });
  }

  protected publierNote(id: number): void {
    this.http.put(`${this.apiUrl}/notes/${id}`, { statut: 'publiée' }, { headers: this.headers }).subscribe({
      next: () => this.chargerDonnees(),
      error: (e) => console.error(e)
    });
  }

  protected traiterReclamation(id: number): void {
    this.http.put(`${this.apiUrl}/reclamations/${id}`, { statut: 'traitee' }, { headers: this.headers }).subscribe({
      next: () => this.chargerDonnees(),
      error: (e) => console.error(e)
    });
  }

  protected ouvrirEdition(id: number, noteActuelle: number, coefficient: number): void {
    this.noteEnEdition.set(id);
    this.noteEditee = noteActuelle;
    this.coefficientEdite = coefficient;
  }

  protected annulerEdition(): void {
    this.noteEnEdition.set(null);
  }

  protected enregistrerEdition(id: number): void {
    if (this.noteEditee === null) return;
    this.http.put(`${this.apiUrl}/notes/${id}`, { valeur: this.noteEditee, coefficient: this.coefficientEdite }, { headers: this.headers }).subscribe({
      next: () => {
        this.noteEnEdition.set(null);
        this.chargerDonnees();
      },
      error: (e) => console.error(e)
    });
  }

  protected sauvegarderProfil(): void {
    const body: any = {
      nom: this.nomEdite,
      prenom: this.prenomEdite,
      specialite: this.specialiteEditee,
      grade: this.gradeEdite,
    };
    if (this.motDePasseEdite) {
      if (this.motDePasseEdite !== this.motDePasseConfirme) {
        alert('Les mots de passe ne correspondent pas.');
        return;
      }
      body.password = this.motDePasseEdite;
      body.password_confirmation = this.motDePasseConfirme;
    }
    this.http.put(`${this.apiUrl}/profile`, body, { headers: this.headers }).subscribe({
      next: (data: any) => {
        this.profil.set(data.user ?? data);
        localStorage.setItem('nom', this.nomEdite);
        localStorage.setItem('prenom', this.prenomEdite);
        this.motDePasseEdite = '';
        this.motDePasseConfirme = '';
        this.profilEnEdition.set(false);
      },
      error: () => { }
    });
  }

  protected etudiantsDeClasse(classeId: number): any[] {
    return this.etudiants().filter(e => e.classe_id === classeId);
  }

  protected notesDeEtudiant(etudiantId: number): any[] {
    return this.toutesLesNotes().filter(n => n.etudiant_id === etudiantId && n.statut === 'publiée');
  }

  // Toutes les matières ayant au moins une note publiée (toutes classes confondues)
  protected readonly toutesLesMatieres = computed(() => {
    const matieresMap = new Map<number, any>();
    for (const n of this.toutesLesNotes()) {
      if (n.matiere && !matieresMap.has(n.matiere.id)) {
        matieresMap.set(n.matiere.id, n.matiere);
      }
    }
    return Array.from(matieresMap.values());
  });

  // Matières présentes pour une classe donnée (union de toutes les notes des étudiants de la classe)
  protected matieresDeClasse(classeId: number): any[] {
    const etudiantIds = new Set(this.etudiantsDeClasse(classeId).map(e => e.id));
    const matieresMap = new Map<number, any>();
    for (const n of this.toutesLesNotes()) {
      if (etudiantIds.has(n.etudiant_id) && n.matiere && !matieresMap.has(n.matiere.id)) {
        matieresMap.set(n.matiere.id, n.matiere);
      }
    }
    // Si aucune note encore pour cette classe, retourner toutes les matières connues
    if (matieresMap.size === 0) return this.toutesLesMatieres();
    return Array.from(matieresMap.values());
  }

  // Retourne les notes (devoir, examen, rattrapage, coefficient) d'un étudiant pour une matière
  // Note absente → 0 par défaut, coefficient toujours affiché depuis le module
  protected notesDeEtudiantParMatiere(etudiantId: number, matiereId: number): { devoir: number; examen: number; rattrapage: number; coefficient: number | null } {
    const notes = this.toutesLesNotes().filter(n => n.etudiant_id === etudiantId && n.matiere?.id === matiereId);
    const trouve = (type: string) => notes.find(n => (n.type ?? '').toLowerCase() === type.toLowerCase());
    const devoir = trouve('Devoir');
    const examen = trouve('Examen');
    const rattrapage = trouve('Rattrapage') ?? trouve('TP');

    // Coefficient : chercher dans les modules par matiere_id — indépendamment de l'étudiant
    const module = this.modules().find(mod => mod.matiere_id === matiereId || mod.id === matiereId);
    const noteRef = devoir ?? examen ?? rattrapage;
    const coefficient = module?.coefficient != null ? Number(module.coefficient)
      : noteRef?.matiere?.coefficient != null ? Number(noteRef.matiere.coefficient)
        : this.coefficientDepuisNImporteQuelleNote(matiereId);

    return {
      devoir: devoir ? Number(devoir.valeur) : 0,
      examen: examen ? Number(examen.valeur) : 0,
      rattrapage: rattrapage ? Number(rattrapage.valeur) : 0,
      coefficient,
    };
  }

  // Cherche le coefficient d'une matière dans TOUTES les notes (pas seulement celles de l'étudiant)
  private coefficientDepuisNImporteQuelleNote(matiereId: number): number | null {
    const note = this.toutesLesNotes().find(n => n.matiere?.id === matiereId);
    if (!note) return null;
    return note.matiere?.coefficient != null ? Number(note.matiere.coefficient)
      : note.evaluation?.coefficient != null ? Number(note.evaluation.coefficient)
        : note.coefficient != null ? Number(note.coefficient)
          : null;
  }

  protected supprimerNote(id: number): void {
    if (!confirm('Supprimer cette note ?')) return;
    this.http.delete(`${this.apiUrl}/notes/${id}`, { headers: this.headers }).subscribe({
      next: () => this.chargerDonnees(),
      error: (e) => console.error(e)
    });
  }

  protected chargerReclamations(): void {
    this.http.get<any[]>(`${this.apiUrl}/reclamations/mes-reclamations`, { headers: this.headers }).subscribe({
      next: (data) => this.mesReclamations.set(Array.isArray(data) ? data : []),
      error: () => { }
    });
  }

  protected relancerReclamation(id: number): void {
    this.http.post(`${this.apiUrl}/reclamations/${id}/relancer`, {}, { headers: this.headers }).subscribe({
      next: () => this.chargerReclamations(),
      error: (e) => console.error(e)
    });
  }
}