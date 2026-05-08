import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'adv-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Bonjour {{ user()?.prenom }} 👋</h1>
      <p class="subtitle">Voici un aperçu de votre activité</p>
    </header>

    <div class="grid">
      <div class="kpi">
        <div class="label">CA mois en cours</div>
        <div class="value">— €</div>
        <div class="hint">Branchez les services pour activer</div>
      </div>
      <div class="kpi">
        <div class="label">DSO</div>
        <div class="value">— j</div>
      </div>
      <div class="kpi">
        <div class="label">Impayés</div>
        <div class="value">—</div>
      </div>
      <div class="kpi">
        <div class="label">Marge brute</div>
        <div class="value">— %</div>
      </div>
    </div>

    <section class="card">
      <h2>📋 À faire aujourd'hui</h2>
      <ul>
        <li>3 CRA en attente de validation</li>
        <li>2 factures proforma à valider</li>
        <li>Contrat XYZ-2026-012 expire dans 7 jours</li>
      </ul>
      <p class="placeholder">Ces données seront branchées sur l'API <code>/dashboard</code> dans la prochaine itération.</p>
    </section>
  `,
  styles: [`
    :host { display: block; max-width: 1200px; }
    header { margin-bottom: 24px; }
    h1 { margin: 0; color: #1e1e2e; }
    .subtitle { color: #6c7086; margin: 4px 0 0; }
    .grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px; margin-bottom: 24px;
    }
    .kpi {
      background: white; padding: 20px; border-radius: 8px;
      box-shadow: 0 1px 3px rgba(0,0,0,.06);
    }
    .label { font-size: 12px; color: #6c7086; text-transform: uppercase; letter-spacing: 1px; }
    .value { font-size: 32px; font-weight: 700; color: #6b21a8; margin: 8px 0 4px; }
    .hint { font-size: 11px; color: #9ca0b3; }
    .card { background: white; padding: 24px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
    h2 { margin: 0 0 12px; color: #1e1e2e; }
    ul { padding-left: 20px; color: #475569; }
    li { margin-bottom: 6px; }
    .placeholder { color: #9ca0b3; font-style: italic; font-size: 13px; margin-top: 16px; }
    code { background: #f5f5f7; padding: 2px 6px; border-radius: 3px; }
  `]
})
export class DashboardComponent {
  protected user = inject(AuthService).currentUser;
}
