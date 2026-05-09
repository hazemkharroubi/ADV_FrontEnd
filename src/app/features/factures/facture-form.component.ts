import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FacturesService, ModeTransmission, Societe, SocietesService, TypeFacture } from '../../core/services/api.services';

interface DraftLigne {
  libelle: string;
  quantite: number;
  unite: string;
  prixUnitaireHt: number;
}

@Component({
  selector: 'adv-facture-form',
  standalone: true,
  imports: [FormsModule, RouterLink, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Nouvelle facture</h1>
      <a routerLink="/factures" class="btn">← Retour</a>
    </header>

    @if (error()) { <div class="error">{{ error() }}</div> }

    <form (ngSubmit)="submit()" #f="ngForm">
      <section class="card">
        <h2>Entête</h2>
        <div class="grid">
          <label>
            Type
            <select [(ngModel)]="type" name="type" required>
              <option value="CLIENT">Facture client</option>
              <option value="FOURNISSEUR">Facture fournisseur</option>
              <option value="AVOIR_CLIENT">Avoir client</option>
              <option value="AVOIR_FOURNISSEUR">Avoir fournisseur</option>
            </select>
          </label>
          <label>
            Émettrice
            <select [(ngModel)]="emettriceId" name="emettriceId" required>
              <option [ngValue]="null">— sélectionner —</option>
              @for (s of societes(); track s.id) {
                <option [value]="s.id">{{ s.raisonSociale }}</option>
              }
            </select>
          </label>
          <label>
            Réceptrice
            <select [(ngModel)]="receptriceId" name="receptriceId" required>
              <option [ngValue]="null">— sélectionner —</option>
              @for (s of societes(); track s.id) {
                <option [value]="s.id">{{ s.raisonSociale }}</option>
              }
            </select>
          </label>
          <label>
            Mission (optionnel)
            <input [(ngModel)]="missionId" name="missionId" placeholder="UUID ou laisser vide" />
          </label>
          <label>
            Devise
            <input [(ngModel)]="devise" name="devise" maxlength="3" />
          </label>
          <label>
            Taux TVA
            <input type="number" [(ngModel)]="tauxTva" name="tauxTva" step="0.0001" min="0" max="1" />
          </label>
          <label>
            Délai paiement (jours)
            <input type="number" [(ngModel)]="delaiPaiementJours" name="delaiPaiementJours" min="0" max="365" />
            @if (delaiPaiementJours > 60) {
              <small class="warn">⚠ &gt; 60j (vérifier conformité LME / v2.4)</small>
            }
          </label>
          <label>
            Conditions paiement
            <input [(ngModel)]="conditionsPaiement" name="conditionsPaiement" placeholder="ex: 30 j fin de mois" />
          </label>
          <label>
            Mode transmission
            <select [(ngModel)]="modeTransmission" name="modeTransmission">
              <option [ngValue]="null">—</option>
              <option value="EMAIL">Email</option>
              <option value="PLATEFORME_CLIENT">Plateforme client</option>
              <option value="PDP">PDP</option>
              <option value="PPF">PPF</option>
              <option value="COURRIER">Courrier</option>
            </select>
          </label>
        </div>
        <label class="full">
          Notes
          <textarea [(ngModel)]="notes" name="notes" rows="2"></textarea>
        </label>
      </section>

      <section class="card">
        <div class="lines-header">
          <h2>Lignes</h2>
          <button type="button" class="btn" (click)="addLigne()">+ Ajouter une ligne</button>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 40%">Libellé</th>
              <th style="width: 10%">Quantité</th>
              <th style="width: 10%">Unité</th>
              <th style="width: 15%">PU HT</th>
              <th style="width: 15%" class="right">Total HT</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (l of lignes(); track $index) {
              <tr>
                <td><input [(ngModel)]="l.libelle" [name]="'libelle_' + $index" required /></td>
                <td><input type="number" [(ngModel)]="l.quantite" [name]="'quantite_' + $index" step="0.01" min="0.01" required /></td>
                <td><input [(ngModel)]="l.unite" [name]="'unite_' + $index" placeholder="j, h, u…" /></td>
                <td><input type="number" [(ngModel)]="l.prixUnitaireHt" [name]="'pu_' + $index" step="0.01" min="0" required /></td>
                <td class="right">{{ ((l.quantite || 0) * (l.prixUnitaireHt || 0)) | number:'1.2-2' }}</td>
                <td><button type="button" class="link danger" (click)="removeLigne($index)">×</button></td>
              </tr>
            }
            @if (lignes().length === 0) {
              <tr><td colspan="6" class="empty">Aucune ligne. Cliquez sur « + Ajouter une ligne ».</td></tr>
            }
          </tbody>
          <tfoot>
            <tr>
              <td colspan="4" class="right"><strong>Total HT</strong></td>
              <td class="right"><strong>{{ totalHt() | number:'1.2-2' }} {{ devise }}</strong></td>
              <td></td>
            </tr>
            <tr>
              <td colspan="4" class="right">TVA ({{ (tauxTva * 100) | number:'1.0-2' }}%)</td>
              <td class="right">{{ totalTva() | number:'1.2-2' }} {{ devise }}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="4" class="right"><strong>Total TTC</strong></td>
              <td class="right"><strong>{{ totalTtc() | number:'1.2-2' }} {{ devise }}</strong></td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </section>

      <div class="actions">
        <button type="submit" class="btn primary" [disabled]="!canSubmit() || saving()">
          {{ saving() ? 'Enregistrement…' : 'Créer le brouillon' }}
        </button>
      </div>
    </form>
  `,
  styles: [`
    :host { display: block; max-width: 1200px; }
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    h1 { margin: 0; }
    h2 { margin: 0 0 16px; font-size: 16px; color: #6b21a8; }

    .card { background: white; border-radius: 8px; padding: 20px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }

    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
    label { display: flex; flex-direction: column; font-size: 12px; color: #6c7086; gap: 4px; }
    label.full { display: flex; flex-direction: column; margin-top: 12px; gap: 4px; }
    input, select, textarea {
      padding: 8px 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px;
      color: #1e1e2e; font-family: inherit;
    }
    input:focus, select:focus, textarea:focus { outline: 2px solid #cba6f7; outline-offset: -1px; }
    .warn { color: #b45309; font-weight: 600; }

    .lines-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; }
    th { padding: 8px; font-size: 12px; color: #6c7086; text-align: left; background: #faf5ff; }
    th.right, td.right { text-align: right; }
    td { padding: 6px; border-top: 1px solid #f1f1f3; }
    td input { width: 100%; }
    tfoot td { padding: 8px; border-top: 2px solid #ececef; font-size: 13px; }
    .empty { text-align: center; color: #6c7086; padding: 24px; }

    .actions { display: flex; justify-content: flex-end; gap: 8px; }
    .btn { padding: 10px 16px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer; font-size: 13px; text-decoration: none; color: inherit; }
    .btn.primary { background: #6b21a8; color: white; border-color: #6b21a8; }
    .btn.primary:hover:not(:disabled) { background: #5b1c8e; }
    .btn:disabled { opacity: .5; cursor: not-allowed; }
    .link { background: none; border: none; cursor: pointer; font-size: 16px; padding: 0 8px; }
    .link.danger { color: #c33; }
    .error { background: #fee; color: #c33; padding: 12px; border-radius: 4px; margin-bottom: 12px; }
  `]
})
export class FactureFormComponent implements OnInit {
  private api = inject(FacturesService);
  private societesApi = inject(SocietesService);
  private router = inject(Router);

  protected societes = signal<Societe[]>([]);
  protected lignes = signal<DraftLigne[]>([]);
  protected saving = signal(false);
  protected error = signal<string | null>(null);

  protected type: TypeFacture = 'CLIENT';
  protected emettriceId: string | null = null;
  protected receptriceId: string | null = null;
  protected missionId = '';
  protected devise = 'EUR';
  protected tauxTva = 0.2;
  protected delaiPaiementJours = 30;
  protected conditionsPaiement = '';
  protected modeTransmission: ModeTransmission | null = null;
  protected notes = '';

  protected totalHt = computed(() =>
    this.lignes().reduce((sum, l) => sum + (Number(l.quantite) || 0) * (Number(l.prixUnitaireHt) || 0), 0)
  );
  protected totalTva = computed(() => +(this.totalHt() * this.tauxTva).toFixed(2));
  protected totalTtc = computed(() => +(this.totalHt() + this.totalTva()).toFixed(2));

  protected canSubmit = computed(() =>
    !!this.emettriceId && !!this.receptriceId && this.lignes().length > 0
  );

  ngOnInit(): void {
    this.societesApi.list({ perPage: 100 }).subscribe({
      next: r => this.societes.set(r.data),
      error: () => this.societes.set([])
    });
    this.addLigne();
  }

  protected addLigne(): void {
    this.lignes.update(arr => [...arr, { libelle: '', quantite: 1, unite: 'j', prixUnitaireHt: 0 }]);
  }

  protected removeLigne(index: number): void {
    this.lignes.update(arr => arr.filter((_, i) => i !== index));
  }

  protected submit(): void {
    if (!this.canSubmit()) return;
    this.saving.set(true);
    this.error.set(null);
    this.api.create({
      type: this.type,
      emettriceId: this.emettriceId!,
      receptriceId: this.receptriceId!,
      missionId: this.missionId.trim() || undefined,
      devise: this.devise,
      tauxTva: this.tauxTva,
      delaiPaiementJours: this.delaiPaiementJours,
      conditionsPaiement: this.conditionsPaiement || undefined,
      modeTransmission: this.modeTransmission ?? undefined,
      notes: this.notes || undefined,
      lignes: this.lignes().map(l => ({
        libelle: l.libelle,
        quantite: Number(l.quantite),
        unite: l.unite || undefined,
        prixUnitaireHt: Number(l.prixUnitaireHt),
      })),
    }).subscribe({
      next: f => this.router.navigate(['/factures', f.id]),
      error: err => {
        this.saving.set(false);
        this.error.set(err?.error?.error?.message ?? 'Création impossible');
      }
    });
  }
}
