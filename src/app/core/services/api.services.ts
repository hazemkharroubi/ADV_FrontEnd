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

export interface DocumentMeta {
  id: string;
  entiteType: string;
  entiteId: string;
  typeDocument: string;
  nomFichier: string;
  tailleOctets: number;
  mimeType: string;
  hashSha256: string;
  signatureQualifiee: boolean;
  cachetServeur: boolean;
  conserveJusqua?: string;
  uploadedBy?: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class DocumentsService {
  constructor(private http: HttpClient) {}
  private base = `${environment.apiBaseUrl}/documents`;

  list(entiteType: string, entiteId: string, typeDocument?: string): Observable<DocumentMeta[]> {
    let params = new HttpParams()
      .set('entite_type', entiteType)
      .set('entite_id', entiteId);
    if (typeDocument) params = params.set('type_document', typeDocument);
    return this.http.get<DocumentMeta[]>(this.base, { params });
  }

  get(id: string): Observable<DocumentMeta> {
    return this.http.get<DocumentMeta>(`${this.base}/${id}`);
  }

  upload(file: File, meta: {
    entiteType: string;
    entiteId: string;
    typeDocument: string;
    conserveJusqua?: string;
  }): Observable<DocumentMeta> {
    const form = new FormData();
    form.append('file', file);
    form.append('entite_type', meta.entiteType);
    form.append('entite_id', meta.entiteId);
    form.append('type_document', meta.typeDocument);
    if (meta.conserveJusqua) form.append('conserve_jusqua', meta.conserveJusqua);
    return this.http.post<DocumentMeta>(this.base, form);
  }

  /** Télécharge le contenu binaire via HttpClient (token JWT injecté par l'interceptor). */
  download(id: string): Observable<Blob> {
    return this.http.get(`${this.base}/${id}/contenu`, { responseType: 'blob' });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}

// ============ Factures ============

export type StatutFacture =
  'BROUILLON' | 'PROFORMA' | 'EN_VALIDATION' | 'VALIDEE' | 'EMISE' |
  'PARTIELLEMENT_PAYEE' | 'PAYEE' | 'IMPAYEE' |
  'EN_RECOUVREMENT' | 'IRRECOUVRABLE' | 'AVOIR';

export type TypeFacture = 'CLIENT' | 'FOURNISSEUR' | 'AVOIR_CLIENT' | 'AVOIR_FOURNISSEUR';

export type ModeTransmission = 'EMAIL' | 'PLATEFORME_CLIENT' | 'PDP' | 'PPF' | 'COURRIER';

export type SensPaiement = 'ENCAISSEMENT' | 'DECAISSEMENT';

export type ModePaiement = 'VIREMENT' | 'CHEQUE' | 'PRELEVEMENT' | 'CB' | 'ESPECES' | 'COMPENSATION';

export interface LigneFacture {
  id?: string;
  ordre?: number;
  libelle: string;
  quantite: number;
  unite?: string;
  prixUnitaireHt: number;
  montantHt?: number;
  tauxTva?: number;
  montantTva?: number;
  montantTtc?: number;
}

export interface ValidationFacture {
  id: string;
  validateurId: string;
  niveau: number;
  ordre: number;
  decision?: 'VALIDER' | 'REJETER' | 'DELEGUER';
  commentaire?: string;
  dateDecision?: string;
  delegueA?: string;
  statut: string;
  dateEscalade?: string;
  createdAt: string;
}

export interface Facture {
  id: string;
  numero?: string;
  type: TypeFacture;
  emettriceId: string;
  receptriceId: string;
  missionId?: string;
  syntheseId?: string;
  bcId?: string;
  factureOrigineId?: string;
  dateEmission?: string;
  dateEcheance?: string;
  montantHt: number;
  tauxTva: number;
  montantTva: number;
  montantTtc: number;
  montantPaye: number;
  montantRestantDu?: number;
  devise: string;
  delaiPaiementJours?: number;
  conditionsPaiement?: string;
  modeTransmission?: ModeTransmission;
  referencePdp?: string;
  statut: StatutFacture;
  pdfUrl?: string;
  xmlFacturXUrl?: string;
  derniereRelanceDate?: string;
  nombreRelances: number;
  notes?: string;
  lignes: LigneFacture[];
  validations: ValidationFacture[];
  createdAt: string;
  updatedAt: string;
}

export interface PaiementFacture {
  id: string;
  factureId: string;
  sens: SensPaiement;
  mode: ModePaiement;
  montant: number;
  devise: string;
  dateOperation: string;
  reference?: string;
  ibanEmetteur?: string;
  statutRapprochement: string;
  notes?: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class FacturesService {
  constructor(private http: HttpClient) {}
  private base = `${environment.apiBaseUrl}/factures`;

  list(opts: {
    statut?: StatutFacture;
    type?: TypeFacture;
    missionId?: string;
    receptriceId?: string;
    emettriceId?: string;
    page?: number;
    perPage?: number;
  } = {}): Observable<Facture[]> {
    let params = new HttpParams();
    if (opts.statut) params = params.set('statut', opts.statut);
    if (opts.type) params = params.set('type', opts.type);
    if (opts.missionId) params = params.set('mission_id', opts.missionId);
    if (opts.receptriceId) params = params.set('receptrice_id', opts.receptriceId);
    if (opts.emettriceId) params = params.set('emettrice_id', opts.emettriceId);
    if (opts.page) params = params.set('page', String(opts.page));
    if (opts.perPage) params = params.set('per_page', String(opts.perPage));
    return this.http.get<Facture[]>(this.base, { params });
  }

  get(id: string): Observable<Facture> {
    return this.http.get<Facture>(`${this.base}/${id}`);
  }

  create(data: {
    type: TypeFacture;
    emettriceId: string;
    receptriceId: string;
    missionId?: string;
    syntheseId?: string;
    bcId?: string;
    factureOrigineId?: string;
    dateEcheance?: string;
    delaiPaiementJours?: number;
    conditionsPaiement?: string;
    devise?: string;
    tauxTva?: number;
    modeTransmission?: ModeTransmission;
    notes?: string;
    lignes: { libelle: string; quantite: number; unite?: string; prixUnitaireHt: number }[];
  }): Observable<Facture> {
    return this.http.post<Facture>(this.base, data);
  }

  update(id: string, data: Partial<{
    dateEcheance: string;
    delaiPaiementJours: number;
    conditionsPaiement: string;
    modeTransmission: ModeTransmission;
    notes: string;
    tauxTva: number;
    lignes: { libelle: string; quantite: number; unite?: string; prixUnitaireHt: number }[];
  }>): Observable<Facture> {
    return this.http.patch<Facture>(`${this.base}/${id}`, data);
  }

  delete(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/${id}`); }

  soumettre(id: string, validateurId?: string): Observable<Facture> {
    return this.http.post<Facture>(`${this.base}/${id}/soumettre`, validateurId ? { validateurId } : {});
  }
  valider(id: string, commentaire?: string): Observable<Facture> {
    return this.http.post<Facture>(`${this.base}/${id}/valider`, { commentaire: commentaire ?? null });
  }
  rejeter(id: string, commentaire: string): Observable<Facture> {
    return this.http.post<Facture>(`${this.base}/${id}/rejeter`, { commentaire });
  }
  emettre(id: string, dateEmission: string, modeTransmission?: ModeTransmission): Observable<Facture> {
    return this.http.post<Facture>(`${this.base}/${id}/emettre`, { dateEmission, modeTransmission });
  }

  listPaiements(id: string): Observable<PaiementFacture[]> {
    return this.http.get<PaiementFacture[]>(`${this.base}/${id}/paiements`);
  }

  ajouterPaiement(id: string, p: {
    sens: SensPaiement;
    mode: ModePaiement;
    montant: number;
    dateOperation: string;
    reference?: string;
    ibanEmetteur?: string;
    notes?: string;
  }): Observable<PaiementFacture> {
    return this.http.post<PaiementFacture>(`${this.base}/${id}/paiements`, p);
  }
}

// ============ Synthèse mensuelle ============

export interface SyntheseMensuelle {
  id: string;
  missionId: string;
  mois: string;
  craId?: string;
  ndfId?: string;
  joursFactures: number;
  montantRegieHt: number;
  montantForfaitHt: number;
  montantNdfHt: number;
  montantTotalHt: number;
  statut: 'BROUILLON' | 'SOUMIS' | 'EN_VALIDATION' | 'VALIDE' | 'REJETE' | 'CLOTURE';
  dateEnvoiClient?: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class SynthesesService {
  constructor(private http: HttpClient) {}
  private base = `${environment.apiBaseUrl}/syntheses`;

  list(opts: { missionId?: string; mois?: string } = {}): Observable<SyntheseMensuelle[]> {
    let params = new HttpParams();
    if (opts.missionId) params = params.set('mission_id', opts.missionId);
    if (opts.mois) params = params.set('mois', opts.mois);
    return this.http.get<SyntheseMensuelle[]>(this.base, { params });
  }

  get(id: string): Observable<SyntheseMensuelle> {
    return this.http.get<SyntheseMensuelle>(`${this.base}/${id}`);
  }

  generer(missionId: string, mois: string): Observable<SyntheseMensuelle> {
    return this.http.post<SyntheseMensuelle>(this.base, { missionId, mois });
  }
}

// ============ PVA ============

export type ModePva = 'SIGNATURE_OBLIGATOIRE' | 'INFORMATION_TACITE' | 'NON_APPLICABLE';
export type StatutPva = 'BROUILLON' | 'ENVOYE' | 'SIGNE' | 'ACCEPTE_TACITE' | 'CONTESTE';

export interface Pva {
  id: string;
  syntheseId: string;
  mode: ModePva;
  signataireContactId?: string;
  signataireEmail?: string;
  pdfUrl: string;
  pdfSigneUrl?: string;
  docusignEnvelopeId?: string;
  dateEnvoi?: string;
  dateSignature?: string;
  dateLimiteContestation?: string;
  conteste: boolean;
  motifContestation?: string;
  statut: StatutPva;
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class PvaService {
  constructor(private http: HttpClient) {}
  private base = `${environment.apiBaseUrl}/pva`;

  list(opts: { syntheseId?: string; statut?: StatutPva } = {}): Observable<Pva[]> {
    let params = new HttpParams();
    if (opts.syntheseId) params = params.set('synthese_id', opts.syntheseId);
    if (opts.statut) params = params.set('statut', opts.statut);
    return this.http.get<Pva[]>(this.base, { params });
  }

  get(id: string): Observable<Pva> { return this.http.get<Pva>(`${this.base}/${id}`); }

  create(data: { syntheseId: string; mode: ModePva; signataireContactId?: string; signataireEmail?: string }): Observable<Pva> {
    return this.http.post<Pva>(this.base, data);
  }

  envoyer(id: string, data: { signataireContactId?: string; signataireEmail?: string; delaiContestationJours?: number } = {}): Observable<Pva> {
    return this.http.post<Pva>(`${this.base}/${id}/envoyer`, data);
  }

  contester(id: string, motif: string): Observable<Pva> {
    return this.http.post<Pva>(`${this.base}/${id}/contester`, { motif });
  }

  accepter(id: string, docusignEnvelopeId?: string): Observable<Pva> {
    return this.http.post<Pva>(`${this.base}/${id}/accepter`, { docusignEnvelopeId: docusignEnvelopeId ?? null });
  }

  accepterTacite(): Observable<{ nombre: number }> {
    return this.http.post<{ nombre: number }>(`${this.base}/_accept-tacite`, {});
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
