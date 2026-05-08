import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

// Types alignés sur les DTOs du backend
export interface PageMeta { total: number; page: number; perPage: number; totalPages: number; }
export interface PageResponse<T> { data: T[]; meta: PageMeta; }

export interface Societe {
  id: string;
  raisonSociale: string;
  nomCommercial?: string;
  siret?: string;
  numeroTva?: string;
  roles: string[];
  adresseLigne1?: string;
  codePostal?: string;
  ville?: string;
  pays: string;
  email?: string;
  telephone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Mission {
  id: string;
  reference: string;
  projetId: string;
  consultantId: string;
  mode: 'REGIE' | 'FORFAIT';
  tjmVente?: number;
  tjmAchat?: number;
  montantForfaitHt?: number;
  margeQuotidienne?: number;
  dateDebut: string;
  dateFinPrevue: string;
  dateFinReelle?: string;
  intitulePoste?: string;
  lieu?: string;
  statut: 'PROSPECT' | 'CONFIRMEE' | 'ACTIVE' | 'SUSPENDUE' | 'TERMINEE' | 'ANNULEE';
}

export interface CraJour {
  id?: string;
  date: string;
  type: 'TRAVAILLE' | 'CONGE_PAYE' | 'RTT' | 'FERIE' | 'MALADIE' |
        'ABSENCE_AUTORISEE' | 'ABSENCE_NON_PAYEE' | 'FORMATION';
  unites: number;
  commentaire?: string;
}

export interface Cra {
  id: string;
  missionId: string;
  mois: string;
  joursTravailles: number;
  joursConges: number;
  joursMaladie: number;
  joursFormation: number;
  statut: 'BROUILLON' | 'SOUMIS' | 'EN_VALIDATION' | 'VALIDE' | 'REJETE' | 'CLOTURE';
  dateSoumission?: string;
  dateValidation?: string;
  motifRejet?: string;
  commentaire?: string;
  jours: CraJour[];
}

@Injectable({ providedIn: 'root' })
export class SocietesService {
  constructor(private http: HttpClient) {}
  private base = `${environment.apiBaseUrl}/societes`;

  list(opts: { q?: string; role?: string; page?: number; perPage?: number } = {}): Observable<PageResponse<Societe>> {
    let params = new HttpParams();
    if (opts.q) params = params.set('q', opts.q);
    if (opts.role) params = params.set('role', opts.role);
    if (opts.page) params = params.set('page', String(opts.page));
    if (opts.perPage) params = params.set('per_page', String(opts.perPage));
    return this.http.get<PageResponse<Societe>>(this.base, { params });
  }

  get(id: string): Observable<Societe> { return this.http.get<Societe>(`${this.base}/${id}`); }
  create(data: Partial<Societe>): Observable<Societe> { return this.http.post<Societe>(this.base, data); }
  update(id: string, data: Partial<Societe>): Observable<Societe> { return this.http.patch<Societe>(`${this.base}/${id}`, data); }
  delete(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/${id}`); }
}

@Injectable({ providedIn: 'root' })
export class MissionsService {
  constructor(private http: HttpClient) {}
  private base = `${environment.apiBaseUrl}/missions`;

  list(opts: { statut?: string; page?: number; perPage?: number } = {}): Observable<Mission[]> {
    let params = new HttpParams();
    if (opts.statut) params = params.set('statut', opts.statut);
    if (opts.page) params = params.set('page', String(opts.page));
    if (opts.perPage) params = params.set('per_page', String(opts.perPage));
    return this.http.get<Mission[]>(this.base, { params });
  }

  get(id: string): Observable<Mission> { return this.http.get<Mission>(`${this.base}/${id}`); }
  create(data: Partial<Mission>): Observable<Mission> { return this.http.post<Mission>(this.base, data); }
  confirmer(id: string): Observable<Mission> { return this.http.post<Mission>(`${this.base}/${id}/confirmer`, {}); }
  activer(id: string): Observable<Mission> { return this.http.post<Mission>(`${this.base}/${id}/activer`, {}); }
  suspendre(id: string, motif: string): Observable<Mission> { return this.http.post<Mission>(`${this.base}/${id}/suspendre`, { motif }); }
  reprendre(id: string): Observable<Mission> { return this.http.post<Mission>(`${this.base}/${id}/reprendre`, {}); }
  terminer(id: string, dateFinReelle: string, motif?: string): Observable<Mission> {
    return this.http.post<Mission>(`${this.base}/${id}/terminer`, { dateFinReelle, motif });
  }
}

@Injectable({ providedIn: 'root' })
export class CraService {
  constructor(private http: HttpClient) {}
  private base = `${environment.apiBaseUrl}/cra`;

  create(missionId: string, mois: string): Observable<Cra> {
    return this.http.post<Cra>(this.base, { missionId, mois });
  }
  get(id: string): Observable<Cra> { return this.http.get<Cra>(`${this.base}/${id}`); }
  updateJours(id: string, jours: CraJour[]): Observable<Cra> {
    return this.http.put<Cra>(`${this.base}/${id}/jours`, { jours });
  }
  soumettre(id: string): Observable<Cra> { return this.http.post<Cra>(`${this.base}/${id}/soumettre`, {}); }
  valider(id: string): Observable<Cra> { return this.http.post<Cra>(`${this.base}/${id}/valider`, {}); }
  rejeter(id: string, motif: string): Observable<Cra> { return this.http.post<Cra>(`${this.base}/${id}/rejeter`, { motif }); }
}
