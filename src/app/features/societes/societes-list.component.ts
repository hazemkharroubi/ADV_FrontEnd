import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SocietesService, Societe } from '../../core/services/api.services';

@Component({
  selector: 'adv-societes-list',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Sociétés</h1>
      <button class="primary" (click)="newSociete()">+ Nouvelle société</button>
    </header>

    <div class="filters">
      <input
        type="text"
        placeholder="🔍 Rechercher par raison sociale..."
        [(ngModel)]="search"
        (ngModelChange)="onSearch()">

      <select [(ngModel)]="roleFilter" (ngModelChange)="load()">
        <option value="">Tous les rôles</option>
        <option value="CLIENT_FINAL">Clients finaux</option>
        <option value="CLIENT_DIRECT">Clients directs</option>
        <option value="FOURNISSEUR">Fournisseurs</option>
        <option value="PROSPECT">Prospects</option>
      </select>
    </div>

    <div class="card">
      @if (loading()) {
        <div class="loading">Chargement...</div>
      } @else if (societes().length === 0) {
        <div class="empty">Aucune société trouvée</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Raison sociale</th>
              <th>Rôles</th>
              <th>SIRET</th>
              <th>Ville</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (s of societes(); track s.id) {
              <tr>
                <td><strong>{{ s.raisonSociale }}</strong></td>
                <td>
                  @for (r of s.roles; track r) {
                    <span class="badge" [class]="'badge-' + r.toLowerCase()">{{ r }}</span>
                  }
                </td>
                <td>{{ s.siret || '—' }}</td>
                <td>{{ s.ville || '—' }}</td>
                <td>
                  <button class="link">Voir</button>
                  <button class="link">Modifier</button>
                </td>
              </tr>
            }
          </tbody>
        </table>

        @if (totalPages() > 1) {
          <div class="pagination">
            <button (click)="prevPage()" [disabled]="page() <= 1">← Précédent</button>
            <span>Page {{ page() }} / {{ totalPages() }} ({{ total() }} résultats)</span>
            <button (click)="nextPage()" [disabled]="page() >= totalPages()">Suivant →</button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    :host { display: block; max-width: 1400px; }
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    h1 { margin: 0; }
    .primary {
      background: #6b21a8; color: white; border: none;
      padding: 10px 16px; border-radius: 6px; cursor: pointer; font-weight: 600;
    }
    .filters { display: flex; gap: 12px; margin-bottom: 16px; }
    .filters input, .filters select {
      padding: 10px; border: 1px solid #ddd; border-radius: 6px; font-size: 14px;
    }
    .filters input { flex: 1; }
    .card { background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.06); overflow: hidden; }
    .loading, .empty { padding: 40px; text-align: center; color: #6c7086; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #faf5ff; color: #6b21a8; text-align: left; padding: 12px; font-size: 13px; }
    td { padding: 12px; border-top: 1px solid #f1f1f3; font-size: 14px; }
    tr:hover td { background: #fafafa; }
    .badge {
      display: inline-block; font-size: 11px; padding: 2px 8px; border-radius: 10px;
      margin-right: 4px; font-weight: 600;
    }
    .badge-client_final, .badge-client_direct { background: #dcfce7; color: #166534; }
    .badge-fournisseur { background: #fef3c7; color: #92400e; }
    .badge-prospect { background: #f3e8ff; color: #6b21a8; }
    .badge-societe_x { background: #ddd6fe; color: #5b21b6; }
    .link { background: none; border: none; color: #6b21a8; cursor: pointer; margin-right: 8px; }
    .link:hover { text-decoration: underline; }
    .pagination { display: flex; justify-content: center; align-items: center; gap: 16px; padding: 16px; background: #faf5ff; }
    .pagination button { padding: 6px 12px; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer; }
    .pagination button:disabled { opacity: .5; cursor: not-allowed; }
  `]
})
export class SocietesListComponent implements OnInit {
  private api = inject(SocietesService);

  protected loading = signal(false);
  protected societes = signal<Societe[]>([]);
  protected total = signal(0);
  protected totalPages = signal(0);
  protected page = signal(1);
  protected search = '';
  protected roleFilter = '';

  private searchTimeout: any;

  ngOnInit(): void { this.load(); }

  protected load(): void {
    this.loading.set(true);
    this.api.list({
      q: this.search || undefined,
      role: this.roleFilter || undefined,
      page: this.page(),
      perPage: 25
    }).subscribe({
      next: resp => {
        this.societes.set(resp.data);
        this.total.set(resp.meta.total);
        this.totalPages.set(resp.meta.totalPages);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  protected onSearch(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.page.set(1);
      this.load();
    }, 300);
  }

  protected prevPage(): void { if (this.page() > 1) { this.page.update(p => p - 1); this.load(); } }
  protected nextPage(): void { if (this.page() < this.totalPages()) { this.page.update(p => p + 1); this.load(); } }

  protected newSociete(): void {
    alert('Formulaire de création à implémenter dans la prochaine itération');
  }
}
