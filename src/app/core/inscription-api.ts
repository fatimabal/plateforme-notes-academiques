import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class InscriptionApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  creerCompte(demande: any): Observable<any> {
    // Séparer "nomComplet" en prénom + nom (premier mot = prénom, reste = nom)
    const parties = (demande.nomComplet as string).trim().split(/\s+/);
    const prenom = parties[0] ?? '';
    const nom = parties.slice(1).join(' ') || prenom; // si un seul mot, on duplique

    return this.http.post(`${this.apiUrl}/register`, {
      prenom: prenom,
      nom: nom,
      email: demande.email,
      password: demande.motDePasse,
      password_confirmation: demande.motDePasse, // identique car déjà validé côté form
      role: demande.role,
    });
  }
}
