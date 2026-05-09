import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ModePva, Pva, PvaService, StatutPva, SynthesesService } from '../../core/services/api.services';

@Component({
  selector: 'adv-pva-list',
  standalone: true,
  imports: [FormsModule, RouterLink, SlicePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>PVA — Procès-verbaux d'acceptation</h1>
      <button class="btn" (click)="acceptTacite()" [disabled]="acceptTaciteRunning()">
        {{ acceptTaciteRunning() ? '…' : '⚡ Accepter tacitement les expirés' }}
      </button>
    </header>

    <!-- Bloc création -->
    <section class="card create-block">
      <h2>Nouveau PVA</h2>
      <p class="hint">Le CRA du mois doit être <strong>VALIDÉ</strong> avant. La synthèse est générée à la volée.</p>
      <div class="grid">
        <label>
          Mission ID
          <input [(ngModel)]="newMissionId" placeholder="UUID mission" />
        </label>
        <label>
          Mois (1er du mois)
          <input type="date" [(ngModel)]="newMois" />
        </label>
        <label>
          Mode PVA
          <select [(ngModel)]="newMode">
            <option value="INFORMATION_TACITE">Information tacite (J+15 défaut)</option>
            <option value="SIGNATURE_OBLIGATOIRE">Signature obligatoire</option>
            <option value="NON_APPLICABLE">Non applicable</option>
          </select>
        </label>
        <label>
          Email signataire (optionnel)
          <input type="email" [(ngModel)]="newEmail" placeholder="signataire@client.fr" />
        </label>
      </div>
      <div class="form-actions">
        <button class="btn primary"
                [disabled]="!canCreate() || creating()"
                (click)="creerPva()">
          {{ creating() ? 'Création…' : 'Générer synthèse + PVA' }}
        </button>
      </div>
      @if (createError()) { <div class="error">{{ createError() }}</div> }
    </section>

    <!-- Liste -->
    <div class="filters">
      <select [(ngModel)]="statutFilter" (ngModelChange)="load()">
        <option [ngValue]="null">Tous statuts</option>
        <option value="BROUILLON">Brouillon</option>
        <option value="ENVOYE">Envoyé</option>
        <option value="SIGNE">Signé</option>
        <option value="ACCEPTE_TACITE">Accepté tacite</option>
        <option value="CONTESTE">Contesté</option>
      </select>
    </div>

    <div class="card">
      @if (loading()) {
        <div class="empty">Chargement…</div>
      } @else if (pvas().length === 0) {
        <div class="empty">Aucun PVA</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Synthèse</th>
              <th>Mode</th>
              <th>Date envoi</th>
              <th>Limite contestation</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            @for (p of pvas(); track p.id) {
              <tr [routerLink]="['/pva', p.id]" class="clickable">
                <td><code>{{ p.id | slice:0:8 }}…</code></td>
                <td><code>{{ p.syntheseId | slice:0:8 }}…</code></td>
                <td><span class="badge mode">{{ p.mode }}</span></td>
                <td>{{ p.dateEnvoi ? (p.dateEnvoi | slice:0:10) : '—' }}</td>
                <td>{{ p.dateLimiteContestation ?? '—' }}</td>
                <td>
                  <span class="statut" [class]="'statut-' + p.statut.toLowerCase()">{{ p.statut }}</span>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: [`
    :host { display: block; max-width: 1400px; }
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; }
    h1 { margin: 0; }
    h2 { margin: 0 0 8px; font-size: 16px; color: #6b21a8; }

    .card { background: white; border-radius: 8px; padding: 20px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
    .create-block { background: #faf5ff; }
    .hint { color: #6c7086; font-size: 13px; margin: 0 0 12px; }

    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 12px; }
    label { display: flex; flex-direction: column; font-size: 12px; color: #6c7086; gap: 4px; }
    input, select {
      padding: 8px 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px; font-family: inherit;
    }
    .form-actions { display: flex; justify-content: flex-end; gap: 8px; }

    .filters { margin-bottom: 16px; display: flex; gap: 8px; }
    .filters select { padding: 10px; border: 1px solid #ddd; border-radius: 6px; }

    .btn { padding: 10px 16px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer; font-size: 13px; }
    .btn.primary { background: #6b21a8; color: white; border-color: #6b21a8; }
    .btn.primary:hover:not(:disabled) { background: #5b1c8e; }
    .btn:disabled { opacity: .5; cursor: not-allowed; }

    table { width: 100%; border-collapse: collapse; }
    th { background: #faf5ff; color: #6b21a8; text-align: left; padding: 12px; font-size: 12px; }
    td { padding: 12px; border-top: 1px solid #f1f1f3; font-size: 13px; }
    code { font-family: ui-monospace, monospace; font-size: 11px; }
    tr.clickable { cursor: pointer; }
    tr.clickable:hover td { background: #fafafe; }
    .empty { padding: 32px; text-align: center; color: #6c7086; }

    .badge.mode { background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .statut { padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .statut-brouillon { background: #f1f5f9; color: #475569; }
    .statut-envoye { background: #fef3c7; color: #92400e; }
    .statut-signe { background: #dcfce7; color: #166534; }
    .statut-accepte_tacite { background: #ddd6fe; color: #5b21b6; }
    .statut-conteste { background: #fee; color: #c33; }

    .error { background: #fee; color: #c33; padding: 10px; border-radius: 4px; font-size: 13px; margin-top: 8px; }
  `]
})
export class PvaListComponent implements OnInit {
  private api = inject(PvaService);
  private syntheses = inject(SynthesesService);
  private router = inject(Router);

  protected loading = signal(false);
  protected pvas = signal<Pva[]>([]);
  protected statutFilter: StatutPva | null = null;

  protected acceptTaciteRunning = signal(false);

  protected newMissionId = '';
  protected newMois = new Date().toISOString().substring(0, 8) + '01'; // 1er du mois en cours
  protected newMode: ModePva = 'INFORMATION_TACITE';
  protected newEmail = '';
  protected creating = signal(false);
  protected createError = signal<string | null>(null);

  ngOnInit(): void { this.load(); }

  protected canCreate(): boolean {
    return !!this.newMissionId && !!this.newMois && !!this.newMode;
  }

  protected load(): void {
    this.loading.set(true);
    this.api.list({ statut: this.statutFilter ?? undefined }).subscribe({
      next: data => { this.pvas.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  protected creerPva(): void {
    this.creating.set(true);
    this.createError.set(null);
    // Étape 1 : générer la synthèse
    this.syntheses.generer(this.newMissionId.trim(), this.newMois).subscribe({
      next: synthese => {
        // Étape 2 : créer le PVA
        this.api.create({
          syntheseId: synthese.id,
          mode: this.newMode,
          signataireEmail: this.newEmail || undefined,
        }).subscribe({
          next: pva => {
            this.creating.set(false);
            this.router.navigate(['/pva', pva.id]);
          },
          error: err => {
            this.creating.set(false);
            this.createError.set('Synthèse OK mais PVA refusé : ' + this.errMsg(err));
          }
        });
      },
      error: err => {
        this.creating.set(false);
        this.createError.set(this.errMsg(err));
      }
    });
  }

  protected acceptTacite(): void {
    this.acceptTaciteRunning.set(true);
    this.api.accepterTacite().subscribe({
      next: r => {
        this.acceptTaciteRunning.set(false);
        alert(`${r.nombre} PVA accepté(s) tacitement`);
        this.load();
      },
      error: () => this.acceptTaciteRunning.set(false)
    });
  }

  private errMsg(err: any): string {
    return err?.error?.error?.message ?? err?.message ?? 'Erreur inconnue';
  }
}
