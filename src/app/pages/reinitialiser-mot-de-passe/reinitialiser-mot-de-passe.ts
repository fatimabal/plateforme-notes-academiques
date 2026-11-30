import { CommonModule } from '@angular/common';
import { Component, inject, signal, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

function motsDePasseIdentiques(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmation = control.get('confirmation')?.value;
  return password && confirmation && password !== confirmation
    ? { motsDePasseDifferents: true }
    : null;
}

@Component({
  selector: 'app-reinitialiser-mot-de-passe',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './reinitialiser-mot-de-passe.html',
  styleUrl: './reinitialiser-mot-de-passe.scss',
})
export class ReinitialiserMotDePasse implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);

  private token = '';
  private email = '';

  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');
  protected readonly reinitialise = signal(false);

  protected readonly form = this.fb.group(
    {
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmation: ['', Validators.required],
    },
    { validators: motsDePasseIdentiques }
  );

  ngOnInit(): void {
    // Récupérer token et email depuis l'URL
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
    this.email = this.route.snapshot.queryParamMap.get('email') ?? '';
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.erreur.set('');
    this.chargement.set(true);

    this.http.post(`${environment.apiUrl}/reset-password`, {
      token: this.token,
      email: this.email,
      password: this.form.value.password,
      password_confirmation: this.form.value.confirmation,
    }).subscribe({
      next: () => {
        this.reinitialise.set(true);
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreur.set(err.error?.message || 'Lien invalide ou expiré. Recommencez.');
        this.chargement.set(false);
      },
    });
  }
}
