import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-mot-de-passe-oublie',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './mot-de-passe-oublie.html',
  styleUrl: './mot-de-passe-oublie.scss',
})
export class MotDePasseOublie {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);

  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');
  protected readonly emailEnvoye = signal(false);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.erreur.set('');
    this.chargement.set(true);

    this.http.post(`${environment.apiUrl}/forgot-password`, {
      email: this.form.value.email,
    }).subscribe({
      next: () => {
        this.emailEnvoye.set(true);
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreur.set(err.error?.message || 'Une erreur est survenue.');
        this.chargement.set(false);
      },
    });
  }
}
