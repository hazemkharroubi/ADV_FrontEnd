import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Pva, PvaService, SyntheseMensuelle, SynthesesService } from '../../core/services/api.services';
import { DocumentUploadComponent } from '../../shared/components/document-upload.component';

@Component({
  selector: 'adv-pva-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, DecimalPipe, SlicePipe, DocumentUploadComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="card empty">Chargement…</div>
    } @else if (!pva()) {
      <div class="card empty">PVA introuvable</div>
    } @else {
      <header>
        <div>
          <a routerLink="/pva" class="back">← PVA</a>
          <h1>PVA #<code>{{ pva()!.id | slice:0:8 }}</code></h1>
          <div class="sub">
            <span class="badge mode">{{ pva()!.mode }}</span>
            <span class="statut" [class]="'statut-' + pva()!.statut.toLowerCase()">{{ pva()!.statut }}</span>
            @if (pva()!.dateLimiteContestation && pva()!.statut === 'ENVOYE') {
              <small class="deadline">Délai jusqu'au {{ pva()!.dateLimiteContestation }} ({{ joursRestants() }})</small>
            }
          </div>
        </div>
        <div class="actions">
          @if (pva()!.statut === 'BROUILLON' && pva()!.mode !== 'NON_APPLICABLE') {
            <button class="btn primary" (click)="askEnvoyer()">Envoyer</button>
          }
          @if (pva()!.statut === 'ENVOYE' && pva()!.mode === 'SIGNATURE_OBLIGATOIRE') {
            <button class="btn primary" (click)="accepter()">Marquer signé</button>
          }
          @if (pva()!.statut === 'ENVOYE') {
            <button class="btn danger" (click)="askContester()">Contester</button>
          }
        </div>
      </header>

      @if (error()) { <div class="error">{{ error() }}</div> }

      <!-- Envoi form -->
      @if (envoiOpen()) {
        <div class="card inline-form">
          <h3>Envoyer le PVA</h3>
          <div class="grid">
            <label>Email signataire
              <input type="email" [(ngModel)]="envoiEmail" placeholder="signataire@client.fr" />
            </label>
            @if (pva()!.mode === 'INFORMATION_TACITE') {
              <label>Délai contestation (jours)
                <input type="number" [(ngModel)]="envoiDelai" min="1" max="60" />
              </label>
            }
          </div>
          <div class="form-actions">
            <button class="btn" (click)="envoiOpen.set(false)">Annuler</button>
            <button class="btn primary" (click)="envoyer()">Confirmer envoi</button>
          </div>
        </div>
      }

      <!-- Contestation form -->
      @if (contestOpen()) {
        <div class="card inline-form">
          <h3>Contester le PVA</h3>
          <textarea [(ngModel)]="contestMotif" rows="3" placeholder="Motif détaillé (obligatoire)"></textarea>
          <div class="form-actions">
            <button class="btn" (click)="contestOpen.set(false)">Annuler</button>
            <button class="btn danger" [disabled]="!contestMotif.trim()" (click)="contester()">Confirmer contestation</button>
          </div>
        </div>
      }

      <!-- Synthèse résumée -->
      @if (synthese()) {
        <section class="card">
          <h2>Synthèse rattachée</h2>
          <div class="info-grid">
            <div><label>Mission</label><span><code>{{ synthese()!.missionId | slice:0:8 }}…</code></span></div>
            <div><label>Mois</label><span>{{ synthese()!.mois }}</span></div>
            <div><label>Jours facturés</label><span>{{ synthese()!.joursFactures | number:'1.0-2' }}</span></div>
            <div><label>Montant régie HT</label><span>{{ synthese()!.montantRegieHt | number:'1.2-2' }} €</span></div>
            <div><label>Montant forfait HT</label><span>{{ synthese()!.montantForfaitHt | number:'1.2-2' }} €</span></div>
            <div><label>NDF HT</label><span>{{ synthese()!.montantNdfHt | number:'1.2-2' }} €</span></div>
            <div class="total"><label>Total HT</label><span><strong>{{ synthese()!.montantTotalHt | number:'1.2-2' }} €</strong></span></div>
          </div>
        </section>
      }

      <!-- Détails PVA -->
      <section class="card">
        <h2>Détails PVA</h2>
        <div class="info-grid">
          <div><label>Email signataire</label><span>{{ pva()!.signataireEmail ?? '—' }}</span></div>
          <div><label>Date envoi</label><span>{{ pva()!.dateEnvoi ? (pva()!.dateEnvoi! | slice:0:10) : '—' }}</span></div>
          <div><label>Date signature</label><span>{{ pva()!.dateSignature ? (pva()!.dateSignature! | slice:0:10) : '—' }}</span></div>
          <div><label>Limite contestation</label><span>{{ pva()!.dateLimiteContestation ?? '—' }}</span></div>
          <div><label>DocuSign envelope</label><span>{{ pva()!.docusignEnvelopeId ?? '—' }}</span></div>
          <div><label>PDF</label><span><code class="hash" [title]="pva()!.pdfUrl">{{ pva()!.pdfUrl | slice:0:40 }}…</code></span></div>
        </div>
        @if (pva()!.conteste && pva()!.motifContestation) {
          <div class="contest-box">
            <strong>Motif de contestation :</strong>
            <p>{{ pva()!.motifContestation }}</p>
          </div>
        }
      </section>

      <!-- Documents -->
      <section>
        <adv-document-upload entiteType="PVA" [entiteId]="pva()!.id" defaultType="PVA_PDF" />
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
    .sub { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .deadline { color: #92400e; font-size: 12px; font-weight: 500; }

    code { font-family: ui-monospace, monospace; font-size: 12px; }
    .hash { color: #6c7086; }

    .actions { display: flex; gap: 8px; flex-wrap: wrap; }

    .card { background: white; border-radius: 8px; padding: 20px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
    .empty { padding: 32px; text-align: center; color: #6c7086; }

    .info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; }
    .info-grid div label { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #6c7086; margin-bottom: 4px; }
    .info-grid div span { font-size: 14px; font-weight: 500; }
    .info-grid .total { background: #faf5ff; padding: 8px; border-radius: 4px; }

    .contest-box { margin-top: 16px; padding: 12px; background: #fee; border-left: 4px solid #c33; border-radius: 4px; }
    .contest-box p { margin: 6px 0 0; font-size: 13px; color: #1e1e2e; }

    .badge.mode { background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .statut { padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .statut-brouillon { background: #f1f5f9; color: #475569; }
    .statut-envoye { background: #fef3c7; color: #92400e; }
    .statut-signe { background: #dcfce7; color: #166534; }
    .statut-accepte_tacite { background: #ddd6fe; color: #5b21b6; }
    .statut-conteste { background: #fee; color: #c33; }

    .btn { padding: 8px 14px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer; font-size: 13px; }
    .btn.primary { background: #6b21a8; color: white; border-color: #6b21a8; }
    .btn.primary:hover:not(:disabled) { background: #5b1c8e; }
    .btn.danger { background: #c33; color: white; border-color: #c33; }
    .btn.danger:hover:not(:disabled) { background: #a02828; }
    .btn:disabled { opacity: .5; cursor: not-allowed; }

    .inline-form { background: #faf5ff; }
    .inline-form .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 12px; }
    .inline-form label { display: flex; flex-direction: column; font-size: 12px; color: #6c7086; gap: 4px; }
    .inline-form input, .inline-form textarea {
      padding: 8px 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px; font-family: inherit;
    }
    .inline-form textarea { width: 100%; }
    .form-actions { display: flex; justify-content: flex-end; gap: 8px; }

    .error { background: #fee; color: #c33; padding: 12px; border-radius: 4px; margin-bottom: 12px; }
  `]
})
export class PvaDetailComponent implements OnInit {
  private api = inject(PvaService);
  private synthesesApi = inject(SynthesesService);
  private route = inject(ActivatedRoute);

  protected loading = signal(false);
  protected pva = signal<Pva | null>(null);
  protected synthese = signal<SyntheseMensuelle | null>(null);
  protected error = signal<string | null>(null);

  protected envoiOpen = signal(false);
  protected envoiEmail = '';
  protected envoiDelai = 15;

  protected contestOpen = signal(false);
  protected contestMotif = '';

  protected joursRestants = computed(() => {
    const date = this.pva()?.dateLimiteContestation;
    if (!date) return '';
    const ms = new Date(date).getTime() - Date.now();
    const jours = Math.ceil(ms / (1000 * 60 * 60 * 24));
    if (jours < 0) return `expiré il y a ${-jours}j`;
    if (jours === 0) return 'aujourd\'hui';
    return `${jours}j restants`;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);
  }

  private load(id: string): void {
    this.loading.set(true);
    this.api.get(id).subscribe({
      next: pva => {
        this.pva.set(pva);
        this.envoiEmail = pva.signataireEmail ?? '';
        this.loading.set(false);
        this.synthesesApi.get(pva.syntheseId).subscribe({
          next: s => this.synthese.set(s),
          error: () => {}
        });
      },
      error: err => { this.loading.set(false); this.error.set(this.errMsg(err)); }
    });
  }

  protected askEnvoyer(): void { this.envoiOpen.set(true); }
  protected askContester(): void { this.contestOpen.set(true); this.contestMotif = ''; }

  protected envoyer(): void {
    const id = this.pva()!.id;
    const isTacite = this.pva()!.mode === 'INFORMATION_TACITE';
    this.api.envoyer(id, {
      signataireEmail: this.envoiEmail || undefined,
      delaiContestationJours: isTacite ? this.envoiDelai : undefined,
    }).subscribe({
      next: pva => { this.pva.set(pva); this.envoiOpen.set(false); this.error.set(null); },
      error: err => this.error.set(this.errMsg(err))
    });
  }

  protected contester(): void {
    if (!this.contestMotif.trim()) return;
    const id = this.pva()!.id;
    this.api.contester(id, this.contestMotif).subscribe({
      next: pva => { this.pva.set(pva); this.contestOpen.set(false); this.error.set(null); },
      error: err => this.error.set(this.errMsg(err))
    });
  }

  protected accepter(): void {
    const id = this.pva()!.id;
    this.api.accepter(id).subscribe({
      next: pva => { this.pva.set(pva); this.error.set(null); },
      error: err => this.error.set(this.errMsg(err))
    });
  }

  private errMsg(err: any): string {
    return err?.error?.error?.message ?? err?.message ?? 'Erreur inconnue';
  }
}
