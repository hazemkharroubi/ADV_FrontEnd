import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Mission, MissionsService } from '../../core/services/api.services';

@Component({
  selector: 'adv-missions-list',
  standalone: true,
  imports: [FormsModule, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Missions</h1>
    </header>

    <div class="filters">
      <select [(ngModel)]="statutFilter" (ngModelChange)="load()">
        <option value="">Tous les statuts</option>
        <option value="PROSPECT">Prospect</option>
        <option value="CONFIRMEE">Confirmée</option>
        <option value="ACTIVE">Active</option>
        <option value="SUSPENDUE">Suspendue</option>
        <option value="TERMINEE">Terminée</option>
      </select>
    </div>

    <div class="card">
      @if (loading()) {
        <div class="loading">Chargement...</div>
      } @else if (missions().length === 0) {
        <div class="empty">Aucune mission</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Référence</th>
              <th>Mode</th>
              <th>TJM</th>
              <th>Période</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (m of missions(); track m.id) {
              <tr>
                <td><strong>{{ m.reference }}</strong></td>
                <td>
                  <span class="badge-mode">{{ m.mode }}</span>
                </td>
                <td>
                  @if (m.mode === 'REGIE') {
                    {{ m.tjmVente | number:'1.2-2' }} € / {{ m.tjmAchat | number:'1.2-2' }} €
                    <small>(marge : {{ m.margeQuotidienne | number:'1.2-2' }})</small>
                  } @else {
                    {{ m.montantForfaitHt | number:'1.2-2' }} € forfait
                  }
                </td>
                <td>{{ m.dateDebut }} → {{ m.dateFinPrevue }}</td>
                <td>
                  <span class="statut" [class]="'statut-' + m.statut.toLowerCase()">{{ m.statut }}</span>
                </td>
                <td>
                  @if (m.statut === 'PROSPECT') {
                    <button class="action" (click)="confirmer(m)">Confirmer</button>
                  }
                  @if (m.statut === 'CONFIRMEE') {
                    <button class="action primary" (click)="activer(m)">Activer</button>
                  }
                  @if (m.statut === 'ACTIVE') {
                    <button class="action" (click)="creerCra(m)">Saisir CRA</button>
                    <button class="action" (click)="suspendre(m)">Suspendre</button>
                  }
                  @if (m.statut === 'SUSPENDUE') {
                    <button class="action" (click)="reprendre(m)">Reprendre</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: [`
    :host { display: block; max-width: 1600px; }
    header { margin-bottom: 24px; }
    h1 { margin: 0; }
    .filters { margin-bottom: 16px; }
    .filters select { padding: 10px; border: 1px solid #ddd; border-radius: 6px; }
    .card { background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.06); overflow: hidden; }
    .loading, .empty { padding: 40px; text-align: center; color: #6c7086; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #faf5ff; color: #6b21a8; text-align: left; padding: 12px; font-size: 13px; }
    td { padding: 12px; border-top: 1px solid #f1f1f3; font-size: 14px; }
    small { display: block; color: #6c7086; font-size: 11px; }
    .badge-mode { background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .statut { padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .statut-prospect { background: #f1f5f9; color: #475569; }
    .statut-confirmee { background: #fef3c7; color: #92400e; }
    .statut-active { background: #dcfce7; color: #166534; }
    .statut-suspendue { background: #fed7aa; color: #9a3412; }
    .statut-terminee { background: #e0e7ff; color: #3730a3; }
    .statut-annulee { background: #fee; color: #c33; }
    .action { padding: 6px 10px; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer; margin-right: 4px; font-size: 12px; }
    .action.primary { background: #6b21a8; color: white; border-color: #6b21a8; }
    .action:hover { background: #faf5ff; }
    .action.primary:hover { background: #5b1c8e; }
  `]
})
export class MissionsListComponent implements OnInit {
  private api = inject(MissionsService);
  private router = inject(Router);

  protected loading = signal(false);
  protected missions = signal<Mission[]>([]);
  protected statutFilter = '';

  ngOnInit(): void { this.load(); }

  protected load(): void {
    this.loading.set(true);
    this.api.list({ statut: this.statutFilter || undefined }).subscribe({
      next: data => { this.missions.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  protected confirmer(m: Mission): void {
    this.api.confirmer(m.id).subscribe({ next: () => this.load() });
  }
  protected activer(m: Mission): void {
    this.api.activer(m.id).subscribe({
      next: () => this.load(),
      error: err => alert('Activation refusée : ' + (err?.error?.error?.message ?? 'erreur'))
    });
  }
  protected suspendre(m: Mission): void {
    const motif = prompt('Motif de la suspension ?');
    if (motif) this.api.suspendre(m.id, motif).subscribe({ next: () => this.load() });
  }
  protected reprendre(m: Mission): void {
    this.api.reprendre(m.id).subscribe({ next: () => this.load() });
  }
  protected creerCra(m: Mission): void {
    // À implémenter : créer le CRA et naviguer vers la saisie
    alert('Création de CRA à brancher sur l\'API /cra puis redirection vers /cra/:id');
  }
}
