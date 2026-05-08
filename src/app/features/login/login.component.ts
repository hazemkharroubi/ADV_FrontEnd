import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'adv-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <div class="card">
        <div class="logo">⚙</div>
        <h1>Ness ADV</h1>
        <p class="subtitle">Connexion à votre espace</p>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <label>
            Email
            <input type="email" formControlName="email" autocomplete="username" placeholder="prenom.nom@ness-technologies.fr">
          </label>

          <label>
            Mot de passe
            <input type="password" formControlName="password" autocomplete="current-password">
          </label>

          @if (error()) {
            <div class="error">{{ error() }}</div>
          }

          <button type="submit" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Connexion...' : 'Se connecter' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .page {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #6b21a8 0%, #be185d 100%);
    }
    .card {
      background: white; padding: 40px; border-radius: 12px;
      box-shadow: 0 20px 60px rgba(0,0,0,.2);
      width: 100%; max-width: 400px;
    }
    .logo { font-size: 48px; text-align: center; margin-bottom: 8px; }
    h1 { text-align: center; margin: 0; color: #6b21a8; }
    .subtitle { text-align: center; color: #888; margin: 8px 0 24px; }
    form { display: flex; flex-direction: column; gap: 16px; }
    label { display: flex; flex-direction: column; gap: 6px; font-size: 14px; color: #333; }
    input {
      padding: 10px 12px; border: 1px solid #ddd; border-radius: 6px;
      font-size: 14px; transition: border-color .15s;
    }
    input:focus { outline: none; border-color: #6b21a8; }
    button {
      padding: 12px; background: #6b21a8; color: white; border: none;
      border-radius: 6px; font-size: 14px; font-weight: 600;
      cursor: pointer; transition: background .15s;
    }
    button:hover:not(:disabled) { background: #5b1c8e; }
    button:disabled { opacity: .5; cursor: not-allowed; }
    .error { padding: 10px; background: #fee; color: #c33; border-radius: 4px; font-size: 13px; }
  `]
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  protected loading = signal(false);
  protected error = signal<string | null>(null);

  protected form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  protected submit(): void {
    if (this.form.invalid) return;
    const { email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);

    this.auth.login(email, password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: err => {
        this.loading.set(false);
        const code = err?.error?.error?.code;
        if (code === 'INVALID_CREDENTIALS') this.error.set('Identifiants invalides');
        else if (code === 'ACCOUNT_LOCKED') this.error.set('Compte temporairement verrouillé');
        else this.error.set('Erreur de connexion : ' + (err?.error?.error?.message ?? 'inconnue'));
      }
    });
  }
}
