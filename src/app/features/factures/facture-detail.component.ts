import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Facture, FacturesService, ModePaiement, ModeTransmission, PaiementFacture } from '../../core/services/api.services';
import { DocumentUploadComponent } from '../../shared/components/document-upload.component';

@Component({
  selector: 'adv-facture-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, DecimalPipe, SlicePipe, DocumentUploadComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="card empty">Chargement…</div>
    } @else if (!facture()) {
      <div class="card empty">Facture introuvable</div>
    } @else {
      <header>
        <div>
          <a routerLink="/factures" class="back">← Factures</a>
          <h1>{{ facture()!.numero ?? 'Brouillon' }}</h1>
          <div class="sub">
            <span class="badge type">{{ facture()!.type }}</span>
            <span class="statut" [class]="'statut-' + facture()!.statut.toLowerCase()">{{ facture()!.statut }}</span>
          </div>
        </div>
        <div class="actions">
          @if (facture()!.statut === 'BROUILLON') {
            <button class="btn primary" (click)="soumettre()">Soumettre</button>
          }
          @if (facture()!.statut === 'EN_VALIDATION') {
            <button class="btn primary" (click)="valider()">Valider</button>
            <button class="btn danger" (click)="askReject()">Rejeter</button>
          }
          @if (facture()!.statut === 'VALIDEE') {
            <button class="btn primary" (click)="askEmettre()">Émettre</button>
          }
          @if (canPayer()) {
            <button class="btn" (click)="showPaiementForm.set(!showPaiementForm())">+ Paiement</button>
          }
        </div>
      </header>

      @if (error()) { <div class="error">{{ error() }}</div> }

      <!-- Reject form -->
      @if (rejecting()) {
        <div class="card inline-form">
          <h3>Motif de rejet</h3>
          <textarea [(ngModel)]="rejectReason" rows="2" placeholder="Saisissez le motif (obligatoire)"></textarea>
          <div class="form-actions">
            <button class="btn" (click)="rejecting.set(false)">Annuler</button>
            <button class="btn danger" [disabled]="!rejectReason.trim()" (click)="rejeter()">Confirmer rejet</button>
          </div>
        </div>
      }

      <!-- Emettre form -->
      @if (emettre_open()) {
        <div class="card inline-form">
          <h3>Émettre la facture</h3>
          <div class="grid">
            <label>Date émission
              <input type="date" [(ngModel)]="dateEmission" />
            </label>
            <label>Mode transmission
              <select [(ngModel)]="modeTransmission">
                <option [ngValue]="null">— inchangé —</option>
                <option value="EMAIL">Email</option>
                <option value="PLATEFORME_CLIENT">Plateforme client</option>
                <option value="PDP">PDP</option>
                <option value="PPF">PPF</option>
                <option value="COURRIER">Courrier</option>
              </select>
            </label>
          </div>
          <div class="form-actions">
            <button class="btn" (click)="emettre_open.set(false)">Annuler</button>
            <button class="btn primary" [disabled]="!dateEmission" (click)="emettre()">Confirmer</button>
          </div>
        </div>
      }

      <!-- Paiement form -->
      @if (showPaiementForm()) {
        <div class="card inline-form">
          <h3>Enregistrer un paiement</h3>
          <div class="grid">
            <label>Sens
              <select [(ngModel)]="paiSens">
                <option value="ENCAISSEMENT">Encaissement (reçu)</option>
                <option value="DECAISSEMENT">Décaissement (émis)</option>
              </select>
            </label>
            <label>Mode
              <select [(ngModel)]="paiMode">
                <option value="VIREMENT">Virement</option>
                <option value="CHEQUE">Chèque</option>
                <option value="PRELEVEMENT">Prélèvement</option>
                <option value="CB">CB</option>
                <option value="ESPECES">Espèces</option>
                <option value="COMPENSATION">Compensation</option>
              </select>
            </label>
            <label>Montant
              <input type="number" step="0.01" min="0.01" [(ngModel)]="paiMontant" />
            </label>
            <label>Date
              <input type="date" [(ngModel)]="paiDate" />
            </label>
            <label>Référence
              <input [(ngModel)]="paiRef" placeholder="N° virement, …" />
            </label>
          </div>
          <div class="form-actions">
            <button class="btn" (click)="showPaiementForm.set(false)">Annuler</button>
            <button class="btn primary"
                    [disabled]="!paiMontant || paiMontant <= 0 || !paiDate"
                    (click)="ajouterPaiement()">Enregistrer</button>
          </div>
        </div>
      }

      <!-- Header summary -->
      <section class="card">
        <h2>Détails</h2>
        <div class="info-grid">
          <div><label>Émettrice</label><span>{{ facture()!.emettriceId | slice:0:8 }}…</span></div>
          <div><label>Réceptrice</label><span>{{ facture()!.receptriceId | slice:0:8 }}…</span></div>
          <div><label>Mission</label><span>{{ facture()!.missionId ? (facture()!.missionId! | slice:0:8) + '…' : '—' }}</span></div>
          <div><label>Date émission</label><span>{{ facture()!.dateEmission ?? '—' }}</span></div>
          <div><label>Échéance</label><span>{{ facture()!.dateEcheance ?? '—' }}</span></div>
          <div><label>Délai paiement</label><span>{{ facture()!.delaiPaiementJours ?? '—' }} j</span></div>
          <div><label>Mode transmission</label><span>{{ facture()!.modeTransmission ?? '—' }}</span></div>
          <div><label>Devise</label><span>{{ facture()!.devise }}</span></div>
        </div>
      </section>

      <!-- Lignes -->
      <section class="card">
        <h2>Lignes</h2>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Libellé</th>
              <th class="right">Qté</th>
              <th>Unité</th>
              <th class="right">PU HT</th>
              <th class="right">Total HT</th>
              <th class="right">TVA</th>
              <th class="right">TTC</th>
            </tr>
          </thead>
          <tbody>
            @for (l of facture()!.lignes; track l.id) {
              <tr>
                <td>{{ l.ordre }}</td>
                <td>{{ l.libelle }}</td>
                <td class="right">{{ l.quantite | number:'1.0-2' }}</td>
                <td>{{ l.unite ?? '—' }}</td>
                <td class="right">{{ l.prixUnitaireHt | number:'1.2-2' }}</td>
                <td class="right">{{ l.montantHt | number:'1.2-2' }}</td>
                <td class="right">{{ l.montantTva | number:'1.2-2' }}</td>
                <td class="right"><strong>{{ l.montantTtc | number:'1.2-2' }}</strong></td>
              </tr>
            }
          </tbody>
          <tfoot>
            <tr>
              <td colspan="5" class="right"><strong>Total HT</strong></td>
              <td class="right"><strong>{{ facture()!.montantHt | number:'1.2-2' }} {{ facture()!.devise }}</strong></td>
              <td class="right">{{ facture()!.montantTva | number:'1.2-2' }}</td>
              <td class="right"><strong>{{ facture()!.montantTtc | number:'1.2-2' }}</strong></td>
            </tr>
            <tr>
              <td colspan="7" class="right">Montant payé</td>
              <td class="right">{{ facture()!.montantPaye | number:'1.2-2' }}</td>
            </tr>
            <tr>
              <td colspan="7" class="right"><strong>Reste dû</strong></td>
              <td class="right"><strong>{{ resteDu() | number:'1.2-2' }} {{ facture()!.devise }}</strong></td>
            </tr>
          </tfoot>
        </table>
      </section>

      <!-- Validations -->
      <section class="card">
        <h2>Circuit de validation ({{ facture()!.validations.length }})</h2>
        @if (facture()!.validations.length === 0) {
          <div class="empty">Pas encore soumise</div>
        } @else {
          <ul class="timeline">
            @for (v of facture()!.validations; track v.id) {
              <li>
                <strong>Niveau {{ v.niveau }}</strong>
                <span class="badge val-{{ v.statut.toLowerCase() }}">{{ v.statut }}</span>
                <small>Validateur : {{ v.validateurId | slice:0:8 }}…</small>
                @if (v.dateDecision) { <small>Décidé le {{ v.dateDecision | slice:0:10 }}</small> }
                @if (v.commentaire) { <p class="comment">{{ v.commentaire }}</p> }
              </li>
            }
          </ul>
        }
      </section>

      <!-- Paiements -->
      <section class="card">
        <h2>Paiements ({{ paiements().length }})</h2>
        @if (paiements().length === 0) {
          <div class="empty">Aucun paiement enregistré</div>
        } @else {
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Sens</th>
                <th>Mode</th>
                <th class="right">Montant</th>
                <th>Référence</th>
                <th>Statut rappro.</th>
              </tr>
            </thead>
            <tbody>
              @for (p of paiements(); track p.id) {
                <tr>
                  <td>{{ p.dateOperation }}</td>
                  <td><span class="badge sens-{{ p.sens.toLowerCase() }}">{{ p.sens }}</span></td>
                  <td>{{ p.mode }}</td>
                  <td class="right"><strong>{{ p.montant | number:'1.2-2' }} {{ p.devise }}</strong></td>
                  <td>{{ p.reference ?? '—' }}</td>
                  <td>{{ p.statutRapprochement }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </section>

      <!-- Documents -->
      <section>
        <adv-document-upload entiteType="FACTURE" [entiteId]="facture()!.id" defaultType="FACTURE_PDF" />
      </section>
    }
  `,
  styles: [`
    :host { display: block; max-width: 1400px; }
    header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
    .back { color: #6b21a8; text-decoration: none; font-size: 13px; }
    h1 { margin: 6px 0; }
    h2 { margin: 0 0 16px; font-size: 16px; color: #6b21a8; }
    h3 { margin: 0 0 12px; font-size: 14px; }
    .sub { display: flex; gap: 8px; align-items: center; }

    .actions { display: flex; gap: 8px; flex-wrap: wrap; }

    .card { background: white; border-radius: 8px; padding: 20px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
    .empty { padding: 32px; text-align: center; color: #6c7086; }

    .info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; }
    .info-grid div label { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #6c7086; margin-bottom: 4px; }
    .info-grid div span { font-size: 14px; font-weight: 500; }

    table { width: 100%; border-collapse: collapse; }
    th { padding: 10px 8px; font-size: 11px; color: #6c7086; text-align: left; background: #faf5ff; text-transform: uppercase; letter-spacing: .04em; }
    th.right, td.right { text-align: right; }
    td { padding: 10px 8px; border-top: 1px solid #f1f1f3; font-size: 13px; }
    tfoot td { padding: 10px 8px; border-top: 2px solid #ececef; font-size: 13px; }

    .timeline { list-style: none; padding: 0; margin: 0; }
    .timeline li { padding: 12px 0; border-bottom: 1px solid #f1f1f3; }
    .timeline li:last-child { border-bottom: none; }
    .timeline strong { margin-right: 8px; }
    .timeline small { color: #6c7086; margin-left: 12px; font-size: 11px; }
    .timeline .comment { margin: 6px 0 0; padding: 8px; background: #faf5ff; border-radius: 4px; font-size: 13px; }

    .badge { padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .badge.type { background: #e0e7ff; color: #3730a3; }
    .badge.val-en_attente { background: #fef3c7; color: #92400e; }
    .badge.val-validee { background: #dcfce7; color: #166534; }
    .badge.val-rejetee { background: #fee; color: #c33; }
    .badge.sens-encaissement { background: #dcfce7; color: #166534; }
    .badge.sens-decaissement { background: #fed7aa; color: #9a3412; }

    .statut { padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .statut-brouillon { background: #f1f5f9; color: #475569; }
    .statut-en_validation { background: #fef3c7; color: #92400e; }
    .statut-validee { background: #ddd6fe; color: #5b21b6; }
    .statut-emise { background: #dbeafe; color: #1e40af; }
    .statut-partiellement_payee { background: #fed7aa; color: #9a3412; }
    .statut-payee { background: #dcfce7; color: #166534; }
    .statut-impayee { background: #fee; color: #c33; }

    .btn { padding: 8px 14px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer; font-size: 13px; }
    .btn.primary { background: #6b21a8; color: white; border-color: #6b21a8; }
    .btn.primary:hover:not(:disabled) { background: #5b1c8e; }
    .btn.danger { background: #c33; color: white; border-color: #c33; }
    .btn.danger:hover:not(:disabled) { background: #a02828; }
    .btn:disabled { opacity: .5; cursor: not-allowed; }

    .inline-form { background: #faf5ff; }
    .inline-form .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-bottom: 12px; }
    .inline-form label { display: flex; flex-direction: column; font-size: 12px; color: #6c7086; gap: 4px; }
    .inline-form input, .inline-form select, .inline-form textarea {
      padding: 8px 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px;
    }
    .inline-form textarea { width: 100%; }
    .form-actions { display: flex; justify-content: flex-end; gap: 8px; }

    .error { background: #fee; color: #c33; padding: 12px; border-radius: 4px; margin-bottom: 12px; }
  `]
})
export class FactureDetailComponent implements OnInit {
  private api = inject(FacturesService);
  private route = inject(ActivatedRoute);

  protected loading = signal(false);
  protected facture = signal<Facture | null>(null);
  protected paiements = signal<PaiementFacture[]>([]);
  protected error = signal<string | null>(null);

  protected rejecting = signal(false);
  protected rejectReason = '';

  protected emettre_open = signal(false);
  protected dateEmission = new Date().toISOString().substring(0, 10);
  protected modeTransmission: ModeTransmission | null = null;

  protected showPaiementForm = signal(false);
  protected paiSens: 'ENCAISSEMENT' | 'DECAISSEMENT' = 'ENCAISSEMENT';
  protected paiMode: ModePaiement = 'VIREMENT';
  protected paiMontant = 0;
  protected paiDate = new Date().toISOString().substring(0, 10);
  protected paiRef = '';

  protected resteDu = computed(() => {
    const f = this.facture();
    if (!f) return 0;
    return f.montantRestantDu ?? (f.montantTtc - f.montantPaye);
  });

  protected canPayer = computed(() => {
    const s = this.facture()?.statut;
    return s === 'EMISE' || s === 'PARTIELLEMENT_PAYEE' || s === 'IMPAYEE' || s === 'EN_RECOUVREMENT';
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);
  }

  private load(id: string): void {
    this.loading.set(true);
    this.api.get(id).subscribe({
      next: f => {
        this.facture.set(f);
        this.paiMontant = f.montantRestantDu ?? (f.montantTtc - f.montantPaye);
        this.loading.set(false);
      },
      error: err => { this.loading.set(false); this.error.set(this.errMsg(err)); }
    });
    this.api.listPaiements(id).subscribe({
      next: p => this.paiements.set(p),
      error: () => {}
    });
  }

  protected soumettre(): void {
    const id = this.facture()!.id;
    this.api.soumettre(id).subscribe({
      next: f => { this.facture.set(f); this.error.set(null); },
      error: err => this.error.set(this.errMsg(err))
    });
  }

  protected valider(): void {
    const id = this.facture()!.id;
    this.api.valider(id).subscribe({
      next: f => { this.facture.set(f); this.error.set(null); },
      error: err => this.error.set(this.errMsg(err))
    });
  }

  protected askReject(): void {
    this.rejecting.set(true);
    this.rejectReason = '';
  }

  protected rejeter(): void {
    if (!this.rejectReason.trim()) return;
    const id = this.facture()!.id;
    this.api.rejeter(id, this.rejectReason).subscribe({
      next: f => { this.facture.set(f); this.rejecting.set(false); this.error.set(null); },
      error: err => this.error.set(this.errMsg(err))
    });
  }

  protected askEmettre(): void {
    this.emettre_open.set(true);
  }

  protected emettre(): void {
    const id = this.facture()!.id;
    this.api.emettre(id, this.dateEmission, this.modeTransmission ?? undefined).subscribe({
      next: f => {
        this.facture.set(f);
        this.emettre_open.set(false);
        this.error.set(null);
      },
      error: err => this.error.set(this.errMsg(err))
    });
  }

  protected ajouterPaiement(): void {
    const id = this.facture()!.id;
    this.api.ajouterPaiement(id, {
      sens: this.paiSens,
      mode: this.paiMode,
      montant: Number(this.paiMontant),
      dateOperation: this.paiDate,
      reference: this.paiRef || undefined,
    }).subscribe({
      next: () => {
        this.showPaiementForm.set(false);
        this.error.set(null);
        this.load(id);
      },
      error: err => this.error.set(this.errMsg(err))
    });
  }

  private errMsg(err: any): string {
    return err?.error?.error?.message ?? err?.message ?? 'Erreur inconnue';
  }
}
