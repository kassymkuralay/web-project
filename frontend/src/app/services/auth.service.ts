import { Injectable, signal, computed } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { AuthUser, LoginRequest, RegisterRequest } from '../models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'daybuddy_token';
  private readonly USER_KEY  = 'daybuddy_user';

  // ── Signals (Angular 18 State Management) ─────────────────────────────────
  private _token  = signal<string | null>(localStorage.getItem(this.TOKEN_KEY));
  private _user   = signal<AuthUser | null>(this._loadUser());

  readonly token     = this._token.asReadonly();
  readonly user      = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token());

  constructor(private http: HttpClient) {}

  // ── API calls (ready to connect to Django REST API) ───────────────────────
  login(body: LoginRequest): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${environment.apiUrl}/auth/login/`, body)
      .pipe(tap(user => this._persist(user)));
  }

  register(body: RegisterRequest): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${environment.apiUrl}/auth/register/`, body)
      .pipe(tap(user => this._persist(user)));
  }

  logout(): void {
    const token = this._token();
    this._clearLocalSession();

    if (token) {
      this.http
        .post(
          `${environment.apiUrl}/auth/logout/`,
          {},
          { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) }
        )
        .subscribe({ error: () => {} });
    }
  }

  // ── Private ────────────────────────────────────────────────────────────────
  private _persist(user: AuthUser): void {
    localStorage.setItem(this.TOKEN_KEY, user.token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this._user.set(user);
    this._token.set(user.token);
  }

  private _clearLocalSession(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this._token.set(null);
    this._user.set(null);
  }

  private _loadUser(): AuthUser | null {
    const raw = localStorage.getItem(this.USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  }
}
