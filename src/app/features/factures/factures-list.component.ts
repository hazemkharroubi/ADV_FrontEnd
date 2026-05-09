import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Facture, FacturesService, StatutFacture, TypeFacture } from '../../core/services/api.services';

@Component({
  selector: 'adv-factures-list',
  standalone: true,
  imports: [FormsModule, RouterLink, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Factures</h1>
      <button class="btn primary" (click)="createNew()">+ Nouvelle facture</button>
    </header>

    <div class="filters">
      <select [(ngModel)]="statutFilter" (ngModelChange)="load()">
        <option [ngValue]="null">Tous les statuts</option>
        <option value="BROUILLON">Brouillon</option>
        <option value="EN_VALIDATION">En validation</option>
        <option value="VALIDEE">Validée</option>
        <option value="EMISE">Émise</option>
        <option value="PARTIELLEMENT_PAYEE">Partiellement payée</option>
        <option value="PAYEE">Payée</option>
        <option value="IMPAYEE">Impayée</option>
        <option value="EN_RECOUVREMENT">En recouvrement</option>
      </select>
      <select [(ngModel)]="typeFilter" (ngModelChange)="load()">
        <option [ngValue]="null">Tous types</option>
        <option value="CLIENT">Client</option>
        <option value="FOURNISSEUR">Fournisseur</option>
        <option value="AVOIR_CLIENT">Avoir client</option>
        <option value="AVOIR_FOURNISSEUR">Avoir fournisseur</option>
      </select>
    </div>

    <div class="card">
      @if (loading()) {
        <div class="loading">Chargement…</div>
      } @else if (factures().length === 0) {
        <div class="empty">Aucune facture</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Numéro</th>
              <th>Type</th>
              <th>Date émission</th>
              <th>Échéance</th>
              <th class="right">HT</th>
              <th class="right">TTC</th>
              <th class="right">Reste dû</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            @for (f of factures(); track f.id) {
              <tr [routerLink]="['/factures', f.id]" class="clickable">
                <td><strong>{{ f.numero ?? '—' }}</strong></td>
                <td><span class="badge type">{{ f.type }}</span></td>
                <td>{{ f.dateEmission ?? '—' }}</td>
                <td>{{ f.dateEcheance ?? '—' }}</td>
                <td class="right">{{ f.montantHt | number:'1.2-2' }} {{ f.devise }}</td>
                <td class="right"><strong>{{ f.montantTtc | number:'1.2-2' }}</strong></td>
                <td class="right">{{ (f.montantRestantDu ?? (f.montantTtc - f.montantPaye)) | number:'1.2-2' }}</td>
                <td>
                  <span class="statut" [class]="'statut-' + f.statut.toLowerCase()">{{ f.statut }}</span>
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
    header { margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
    h1 { margin: 0; }

    .filters { margin-bottom: 16px; display: flex; gap: 8px; }
    .filters select { padding: 10px; border: 1px solid #ddd; border-radius: 6px; }

    .btn { padding: 10px 16px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer; font-size: 13px; }
    .btn.primary { background: #6b21a8; color: white; border-color: #6b21a8; }
    .btn.primary:hover { background: #5b1c8e; }

    .card { background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.06); overflow: hidden; }
    .loading, .empty { padding: 40px; text-align: center; color: #6c7086; }

    table { width: 100%; border-collapse: collapse; }
    th { background: #faf5ff; color: #6b21a8; text-align: left; padding: 12px; font-size: 13px; }
    th.right, td.right { text-align: right; }
    td { padding: 12px; border-top: 1px solid #f1f1f3; font-size: 14px; }
    tr.clickable { cursor: pointer; }
    tr.clickable:hover td { background: #fafafe; }

    .badge.type { background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .statut { padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .statut-brouillon { background: #f1f5f9; color: #475569; }
    .statut-en_validation { background: #fef3c7; color: #92400e; }
    .statut-validee { background: #ddd6fe; color: #5b21b6; }
    .statut-emise { background: #dbeafe; color: #1e40af; }
    .statut-partiellement_payee { background: #fed7aa; color: #9a3412; }
    .statut-payee { background: #dcfce7; color: #166534; }
    .statut-impayee { background: #fee; color: #c33; }
    .statut-en_recouvrement { background: #fee; color: #991b1b; }
    .statut-irrecouvrable { background: #1f2937; color: #f3f4f6; }
    .statut-avoir { background: #fff; color: #6b21a8; border: 1px dashed #6b21a8; }
    .statut-proforma { background: #f3f4f6; color: #4b5563; }
  `]
})
export class FacturesListComponent implements OnInit {
  private api = inject(FacturesService);
  private router = inject(Router);

  protected loading = signal(false);
  protected factures = signal<Facture[]>([]);
  protected statutFilter: StatutFacture | null = null;
  protected typeFilter: TypeFacture | null = null;

  ngOnInit(): void { this.load(); }

  protected load(): void {
    this.loading.set(true);
    this.api.list({
      statut: this.statutFilter ?? undefined,
      type: this.typeFilter ?? undefined,
    }).subscribe({
      next: data => { this.factures.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  protected createNew(): void {
    this.router.navigate(['/factures/new']);
  }
}
