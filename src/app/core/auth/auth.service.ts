import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UserInfo {
  id: string;
  email: string;
  nom: string;
  prenom: string;
  roles: string[];
  niveauValidationFacture?: number;
  plafondValidation?: number;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserInfo;
}

const TOKEN_KEY = 'adv_access_token';
const REFRESH_KEY = 'adv_refresh_token';
const USER_KEY = 'adv_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  /** Signal exposant l'utilisateur courant (null si non connecté). */
  private _currentUser = signal<UserInfo | null>(this.loadUser());
  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, password: string): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${environment.apiBaseUrl}/auth/login`, { email, password })
      .pipe(tap(resp => this.storeSession(resp)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    this._currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  }

  refresh(): Observable<TokenResponse> {
    const refreshToken = this.getRefreshToken();
    return this.http.post<TokenResponse>(`${environment.apiBaseUrl}/auth/refresh`, { refreshToken })
      .pipe(tap(resp => this.storeSession(resp)));
  }

  hasRole(role: string): boolean {
    const u = this._currentUser();
    return !!u && u.roles.includes(role);
  }

  hasAnyRole(...roles: string[]): boolean {
    const u = this._currentUser();
    return !!u && roles.some(r => u.roles.includes(r));
  }

  private storeSession(resp: TokenResponse): void {
    localStorage.setItem(TOKEN_KEY, resp.accessToken);
    localStorage.setItem(REFRESH_KEY, resp.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(resp.user));
    this._currentUser.set(resp.user);
  }

  private loadUser(): UserInfo | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }
}
