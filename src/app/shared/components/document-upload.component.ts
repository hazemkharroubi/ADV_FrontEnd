import { ChangeDetectionStrategy, Component, OnChanges, SimpleChanges, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe, SlicePipe } from '@angular/common';
import { DocumentMeta, DocumentsService } from '../../core/services/api.services';

/**
 * Widget réutilisable de pièces jointes pour n'importe quelle entité métier.
 *
 * Usage :
 * ```html
 * <adv-document-upload entiteType="MISSION" [entiteId]="missionId()" defaultType="BC_CLIENT" />
 * ```
 */
@Component({
  selector: 'adv-document-upload',
  standalone: true,
  imports: [FormsModule, DecimalPipe, SlicePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="docs">
      <header>
        <h3>Pièces jointes</h3>
        <small>{{ documents().length }} document{{ documents().length > 1 ? 's' : '' }}</small>
      </header>

      <div class="upload-row">
        <input type="text" class="type-input"
               [(ngModel)]="typeDoc"
               placeholder="Type (ex: BC_CLIENT, FACTURE_PDF, ATTESTATION_URSSAF)" />
        <input type="file" #fileInput (change)="onFileSelected($event)" />
        <button class="btn primary"
                [disabled]="!selectedFile() || !typeDoc || uploading()"
                (click)="upload(fileInput)">
          {{ uploading() ? 'Envoi…' : 'Uploader' }}
        </button>
      </div>

      @if (error()) { <div class="error">{{ error() }}</div> }

      @if (loading()) {
        <div class="empty">Chargement…</div>
      } @else if (documents().length === 0) {
        <div class="empty">Aucune pièce jointe</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Type</th>
              <th>Taille</th>
              <th>SHA-256</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (d of documents(); track d.id) {
              <tr>
                <td><strong>{{ d.nomFichier }}</strong></td>
                <td><span class="badge">{{ d.typeDocument }}</span></td>
                <td>{{ d.tailleOctets / 1024 | number:'1.0-1' }} Ko</td>
                <td class="hash" [title]="d.hashSha256">{{ d.hashSha256.substring(0, 12) }}…</td>
                <td>{{ d.createdAt | slice:0:10 }}</td>
                <td class="actions">
                  <button class="link" (click)="download(d)">Télécharger</button>
                  <button class="link danger" (click)="remove(d)">Suppr.</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .docs { background: white; border: 1px solid #ececef; border-radius: 8px; padding: 16px; }
    header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px; }
    h3 { margin: 0; font-size: 15px; color: #6b21a8; }
    small { color: #6c7086; font-size: 12px; }

    .upload-row { display: flex; gap: 8px; margin-bottom: 12px; align-items: center; flex-wrap: wrap; }
    .type-input { flex: 1; min-width: 200px; padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px; }
    input[type=file] { font-size: 12px; }

    .btn { padding: 8px 14px; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer; font-size: 13px; }
    .btn.primary { background: #6b21a8; color: white; border-color: #6b21a8; }
    .btn.primary:hover:not(:disabled) { background: #5b1c8e; }
    .btn:disabled { opacity: .5; cursor: not-allowed; }

    .error { background: #fee; color: #c33; padding: 8px 12px; border-radius: 4px; margin-bottom: 12px; font-size: 13px; }
    .empty { padding: 16px; text-align: center; color: #6c7086; font-size: 13px; }

    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; padding: 8px; font-size: 11px; color: #6c7086; background: #faf5ff; text-transform: uppercase; letter-spacing: .04em; }
    td { padding: 8px; border-top: 1px solid #f1f1f3; font-size: 13px; vertical-align: middle; }
    .badge { background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .hash { font-family: ui-monospace, monospace; font-size: 11px; color: #6c7086; }

    .actions { white-space: nowrap; }
    .link { background: none; border: none; color: #6b21a8; cursor: pointer; font-size: 12px; padding: 2px 6px; }
    .link:hover { text-decoration: underline; }
    .link.danger { color: #c33; }
  `]
})
export class DocumentUploadComponent implements OnChanges {
  entiteType = input.required<string>();
  entiteId = input.required<string>();
  defaultType = input<string>('');

  private api = inject(DocumentsService);

  protected loading = signal(false);
  protected uploading = signal(false);
  protected documents = signal<DocumentMeta[]>([]);
  protected selectedFile = signal<File | null>(null);
  protected error = signal<string | null>(null);
  protected typeDoc = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['entiteType'] || changes['entiteId']) {
      this.typeDoc = this.defaultType();
      this.load();
    }
  }

  private load(): void {
    if (!this.entiteId()) return;
    this.loading.set(true);
    this.error.set(null);
    this.api.list(this.entiteType(), this.entiteId()).subscribe({
      next: docs => { this.documents.set(docs); this.loading.set(false); },
      error: err => { this.loading.set(false); this.error.set(this.errorMsg(err)); }
    });
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile.set(input.files?.[0] ?? null);
  }

  protected upload(fileInput: HTMLInputElement): void {
    const file = this.selectedFile();
    if (!file || !this.typeDoc) return;
    this.uploading.set(true);
    this.error.set(null);
    this.api.upload(file, {
      entiteType: this.entiteType(),
      entiteId: this.entiteId(),
      typeDocument: this.typeDoc,
    }).subscribe({
      next: doc => {
        this.documents.update(arr => [doc, ...arr]);
        this.uploading.set(false);
        this.selectedFile.set(null);
        fileInput.value = '';
      },
      error: err => { this.uploading.set(false); this.error.set(this.errorMsg(err)); }
    });
  }

  protected download(d: DocumentMeta): void {
    this.api.download(d.id).subscribe({
      next: blob => {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = d.nomFichier;
        a.click();
        URL.revokeObjectURL(blobUrl);
      },
      error: err => this.error.set(this.errorMsg(err))
    });
  }

  protected remove(d: DocumentMeta): void {
    if (!confirm(`Supprimer "${d.nomFichier}" ?`)) return;
    this.api.delete(d.id).subscribe({
      next: () => this.documents.update(arr => arr.filter(x => x.id !== d.id)),
      error: err => this.error.set(this.errorMsg(err))
    });
  }

  private errorMsg(err: any): string {
    return err?.error?.error?.message ?? err?.message ?? 'Erreur inconnue';
  }
}
