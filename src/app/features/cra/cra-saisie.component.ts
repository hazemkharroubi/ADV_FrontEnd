import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Cra, CraJour, CraService } from '../../core/services/api.services';

type TypeJour = CraJour['type'];

interface CalendarCell {
  date: string;
  day: number;
  type: TypeJour;
  unites: number;
  isWeekend: boolean;
  isFerie: boolean;
}

@Component({
  selector: 'adv-cra-saisie',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <button class="back" (click)="back()">← Retour</button>
      <h1>CRA — {{ formatMois() }}</h1>
      <span class="statut" [class]="'statut-' + cra()?.statut?.toLowerCase()">{{ cra()?.statut }}</span>
    </header>

    @if (cra(); as c) {
      <div class="legende">
        <span><span class="dot t-travaille"></span> Travaillé</span>
        <span><span class="dot t-conge_paye"></span> Congé</span>
        <span><span class="dot t-ferie"></span> Férié</span>
        <span><span class="dot t-maladie"></span> Maladie</span>
      </div>

      <div class="calendar">
        @for (cell of calendar(); track cell.date) {
          <div
            class="cell"
            [class]="'t-' + cell.type.toLowerCase()"
            [class.weekend]="cell.isWeekend"
            (click)="onCellClick(cell)">
            <div class="day">{{ cell.day }}</div>
            <div class="type">{{ getTypeShort(cell.type) }}</div>
            <div class="unites">{{ cell.unites === 1 ? '1j' : cell.unites === 0.5 ? '½j' : '—' }}</div>
          </div>
        }
      </div>

      <div class="recap">
        <div><strong>Travaillés :</strong> {{ c.joursTravailles }} j</div>
        <div><strong>Congés :</strong> {{ c.joursConges }} j</div>
        <div><strong>Maladie :</strong> {{ c.joursMaladie }} j</div>
        <div><strong>Formation :</strong> {{ c.joursFormation }} j</div>
      </div>

      <div class="actions">
        @if (c.statut === 'BROUILLON' || c.statut === 'REJETE') {
          <button class="primary" (click)="save()" [disabled]="saving()">
            {{ saving() ? 'Enregistrement...' : '💾 Enregistrer' }}
          </button>
          <button class="success" (click)="soumettre()">📤 Soumettre pour validation</button>
        }
        @if (c.statut === 'REJETE' && c.motifRejet) {
          <div class="reject"><strong>Motif rejet :</strong> {{ c.motifRejet }}</div>
        }
      </div>
    } @else if (loading()) {
      <div class="loading">Chargement...</div>
    }
  `,
  styles: [`
    :host { display: block; max-width: 1200px; }
    header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
    .back { background: none; border: none; cursor: pointer; color: #6b21a8; }
    h1 { margin: 0; flex: 1; }
    .statut { padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .statut-brouillon { background: #f1f5f9; color: #475569; }
    .statut-soumis { background: #dbeafe; color: #1e40af; }
    .statut-valide { background: #dcfce7; color: #166534; }
    .statut-rejete { background: #fee; color: #c33; }
    .legende { display: flex; gap: 20px; margin-bottom: 16px; font-size: 13px; color: #475569; }
    .dot { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; vertical-align: middle; }
    .calendar { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; background: white; padding: 16px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
    .cell {
      padding: 8px; border-radius: 4px; text-align: center; cursor: pointer;
      transition: all .15s; border: 2px solid transparent;
      background: #f8fafc; min-height: 70px;
    }
    .cell:hover { transform: scale(1.05); border-color: #6b21a8; }
    .cell.weekend { background: #f1f5f9; cursor: default; }
    .cell.weekend:hover { transform: none; border-color: transparent; }
    .day { font-weight: 700; font-size: 16px; }
    .type { font-size: 10px; text-transform: uppercase; color: #64748b; margin: 4px 0; }
    .unites { font-size: 12px; color: #475569; }
    .t-travaille, .dot.t-travaille { background: #dcfce7; }
    .t-conge_paye, .t-rtt, .dot.t-conge_paye { background: #fef3c7; }
    .t-ferie, .dot.t-ferie { background: #ddd6fe; }
    .t-maladie, .dot.t-maladie { background: #fee; }
    .t-formation { background: #cffafe; }
    .recap { display: flex; gap: 24px; padding: 16px; background: white; border-radius: 8px; margin-top: 16px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
    .actions { display: flex; gap: 12px; margin-top: 16px; }
    button { padding: 10px 16px; border-radius: 6px; cursor: pointer; font-weight: 600; border: 1px solid #ddd; background: white; }
    button.primary { background: #6b21a8; color: white; border-color: #6b21a8; }
    button.success { background: #16a34a; color: white; border-color: #16a34a; }
    .reject { background: #fee; color: #c33; padding: 12px; border-radius: 4px; }
    .loading { padding: 40px; text-align: center; color: #6c7086; }
  `]
})
export class CraSaisieComponent implements OnInit {
  private api = inject(CraService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  protected loading = signal(true);
  protected saving = signal(false);
  protected cra = signal<Cra | null>(null);

  protected calendar = computed<CalendarCell[]>(() => {
    const c = this.cra();
    if (!c) return [];
    return c.jours.map(j => {
      const d = new Date(j.date);
      const day = d.getDay(); // 0=dim, 6=sam
      return {
        date: j.date,
        day: d.getDate(),
        type: j.type,
        unites: j.unites,
        isWeekend: day === 0 || day === 6,
        isFerie: j.type === 'FERIE'
      };
    });
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);
  }

  private load(id: string): void {
    this.api.get(id).subscribe({
      next: c => { this.cra.set(c); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  protected formatMois(): string {
    const c = this.cra();
    if (!c) return '';
    const d = new Date(c.mois);
    return d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  }

  protected getTypeShort(t: TypeJour): string {
    const map: Record<TypeJour, string> = {
      TRAVAILLE: 'Trav.',
      CONGE_PAYE: 'CP',
      RTT: 'RTT',
      FERIE: 'Férié',
      MALADIE: 'Maladie',
      ABSENCE_AUTORISEE: 'Abs.',
      ABSENCE_NON_PAYEE: '—',
      FORMATION: 'Form.'
    };
    return map[t];
  }

  protected onCellClick(cell: CalendarCell): void {
    if (cell.isWeekend || cell.isFerie) return;
    const c = this.cra();
    if (!c || (c.statut !== 'BROUILLON' && c.statut !== 'REJETE')) return;

    // Cycle simple : Travaillé 1j → Travaillé 0.5j → CP 1j → vide → Travaillé 1j
    const updated = c.jours.map(j => {
      if (j.date !== cell.date) return j;
      if (j.type === 'TRAVAILLE' && j.unites === 1) return { ...j, unites: 0.5 };
      if (j.type === 'TRAVAILLE' && j.unites === 0.5) return { ...j, type: 'CONGE_PAYE' as TypeJour, unites: 1 };
      if (j.type === 'CONGE_PAYE') return { ...j, type: 'TRAVAILLE' as TypeJour, unites: 0 };
      return { ...j, type: 'TRAVAILLE' as TypeJour, unites: 1 };
    });
    this.cra.update(curr => curr ? { ...curr, jours: updated } : curr);
  }

  protected save(): void {
    const c = this.cra();
    if (!c) return;
    this.saving.set(true);
    this.api.updateJours(c.id, c.jours).subscribe({
      next: updated => { this.cra.set(updated); this.saving.set(false); },
      error: () => this.saving.set(false)
    });
  }

  protected soumettre(): void {
    const c = this.cra();
    if (!c) return;
    // Sauvegarde puis soumission
    this.api.updateJours(c.id, c.jours).subscribe({
      next: () => this.api.soumettre(c.id).subscribe({
        next: updated => this.cra.set(updated),
        error: err => alert('Soumission refusée : ' + (err?.error?.error?.message ?? 'erreur'))
      })
    });
  }

  protected back(): void { this.router.navigate(['/missions']); }
}
