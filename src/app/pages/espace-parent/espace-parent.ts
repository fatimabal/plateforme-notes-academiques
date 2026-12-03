import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NotificationService } from '../../core/notification.service';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-espace-parent',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './espace-parent.html',
  styleUrl: './espace-parent.scss',
})
export class EspaceParent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  protected readonly notif = inject(NotificationService);
  protected readonly afficherNotifs = signal(false);

  protected readonly nomParent = `${localStorage.getItem('prenom') ?? ''} ${localStorage.getItem('nom') ?? ''}`.trim() || 'Parent';

  // Onglets
  protected readonly ongletActif = signal<'notes' | 'profil'>('notes');

  // Données notes/bulletins
  protected readonly notes = signal<any[]>([]);
  protected readonly bulletins = signal<any[]>([]);
  protected readonly semestreSelectionne = signal<string>('tous');
  protected readonly bulletinVu = signal<any>(null);
  protected readonly pdfEnCours = signal(false);

  protected readonly semestres = computed(() => {
    const tous = this.notes().map(n => n.semestre).filter(s => s != null);
    const uniques = new Map<number, any>();
    for (const s of tous) uniques.set(s.id, s);
    return Array.from(uniques.values()).sort((a, b) => a.id - b.id);
  });

  protected readonly notesFiltrees = computed(() => {
    const sel = this.semestreSelectionne();
    if (sel === 'tous') return this.notes();
    return this.notes().filter(n => n.semestre?.id === +sel);
  });

  protected readonly moyenneGenerale = computed(() => {
    const sel = this.semestreSelectionne();
    const bulletins = this.bulletins();
    if (bulletins.length > 0) {
      let bulletin = null;
      if (sel === 'tous') {
        bulletin = bulletins[bulletins.length - 1];
      } else {
        bulletin = bulletins.find(b => b.semestre?.id?.toString() === sel);
      }
      if (bulletin?.moyenne_generale != null) return bulletin.moyenne_generale;
    }
    const n = this.notesFiltrees();
    if (!n.length) return 0;
    const valides = n.filter(note => note.valeur != null && !isNaN(Number(note.valeur)));
    if (!valides.length) return 0;
    const total = valides.reduce((s, note) => s + Number(note.valeur), 0);
    return Math.round((total / valides.length) * 100) / 100;
  });

  // Profil
  protected readonly profil = signal<any>(null);
  protected readonly profilEnEdition = signal(false);
  protected readonly securiteEnEdition = signal(false);
  protected readonly securiteErreur = signal<string | null>(null);
  protected readonly securiteSucces = signal(false);
  protected nomEdite = '';
  protected prenomEdite = '';
  protected professionEditee = '';
  protected adresseEditee = '';
  protected lienParentsEdite = '';
  protected motDePasseEdite = '';
  protected motDePasseConfirme = '';

  private headers(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${localStorage.getItem('token')}` });
  }

  ngOnInit(): void {
    this.chargerNotes();
    this.chargerBulletins();
    this.notif.charger();
    this.chargerProfil();
  }

  private chargerNotes(): void {
    this.http.get<any>(`${this.apiUrl}/notes/enfant`, { headers: this.headers() }).subscribe({
      next: (d) => {
        const liste = Array.isArray(d) ? d : (d.data ?? d.notes ?? []);
        this.notes.set(liste);
      },
      error: () => {}
    });
  }

  private chargerBulletins(): void {
    this.http.get<any>(`${this.apiUrl}/bulletins/enfant`, { headers: this.headers() }).subscribe({
      next: (d) => {
        const liste = Array.isArray(d) ? d : (d.data ?? d.bulletins ?? []);
        this.bulletins.set(liste);
      },
      error: () => {}
    });
  }

  private chargerProfil(): void {
    this.http.get<any>(`${this.apiUrl}/profile`, { headers: this.headers() }).subscribe({
      next: (data) => {
        this.profil.set(data);
        this.nomEdite = data.nom ?? '';
        this.prenomEdite = data.prenom ?? '';
        this.professionEditee = data.parent_etudiant?.profession ?? '';
        this.adresseEditee = data.parent_etudiant?.adresse ?? '';
        this.lienParentsEdite = data.parent_etudiant?.lienParents ?? '';
      },
      error: () => {}
    });
  }

  protected sauvegarderProfil(): void {
    this.http.put(`${this.apiUrl}/profile`, {
      nom: this.nomEdite,
      prenom: this.prenomEdite,
      profession: this.professionEditee,
      adresse: this.adresseEditee,
      lienParents: this.lienParentsEdite,
    }, { headers: this.headers() }).subscribe({
      next: (data: any) => {
        const u = data.user ?? data;
        this.profil.set(u);
        this.professionEditee = u.parent_etudiant?.profession ?? this.professionEditee;
        this.adresseEditee = u.parent_etudiant?.adresse ?? this.adresseEditee;
        this.lienParentsEdite = u.parent_etudiant?.lienParents ?? this.lienParentsEdite;
        localStorage.setItem('nom', this.nomEdite);
        localStorage.setItem('prenom', this.prenomEdite);
        this.profilEnEdition.set(false);
      },
      error: () => {}
    });
  }

  protected enregistrerSecurite(): void {
    this.securiteErreur.set(null);
    this.securiteSucces.set(false);
    if (this.motDePasseEdite && this.motDePasseEdite !== this.motDePasseConfirme) {
      this.securiteErreur.set('Les mots de passe ne correspondent pas.');
      return;
    }
    if (!this.motDePasseEdite) {
      this.securiteEnEdition.set(false);
      return;
    }
    this.http.put(`${this.apiUrl}/profile`, {
      password: this.motDePasseEdite,
      password_confirmation: this.motDePasseConfirme,
    }, { headers: this.headers() }).subscribe({
      next: () => {
        this.motDePasseEdite = '';
        this.motDePasseConfirme = '';
        this.securiteSucces.set(true);
        setTimeout(() => { this.securiteEnEdition.set(false); this.securiteSucces.set(false); }, 1500);
      },
      error: (e) => {
        this.securiteErreur.set(e.error?.message ?? 'Erreur lors de la mise à jour.');
      }
    });
  }

  protected async telechargerPDF(): Promise<void> {
    const element = document.getElementById('contenu-bulletin-parent');
    if (!element) return;
    this.pdfEnCours.set(true);
    try {
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      const b = this.bulletinVu();
      const nom = b?.infos_etudiant?.matricule ?? 'bulletin';
      const semestre = b?.semestre?.libelle ?? 'semestre';
      pdf.save(`bulletin_${nom}_${semestre}.pdf`.replace(/\s+/g, '_'));
    } finally {
      this.pdfEnCours.set(false);
    }
  }
}

