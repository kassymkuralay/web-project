import { Injectable, effect, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, of, tap } from 'rxjs';
import { BuddyProfile } from '../models';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

type BuddyProfilePatch = Partial<Omit<BuddyProfile, 'id'>>;

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private _profile = signal<BuddyProfile | null>(null);
  private _loading = signal(false);
  private _saving = signal(false);
  private _error = signal<string | null>(null);

  readonly profile = this._profile.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly saving = this._saving.asReadonly();
  readonly error = this._error.asReadonly();

  constructor(private http: HttpClient, private auth: AuthService) {
    effect(
      () => {
        if (this.auth.isLoggedIn()) {
          this.loadMe();
        } else {
          this._profile.set(null);
          this._loading.set(false);
          this._saving.set(false);
          this._error.set(null);
        }
      },
      { allowSignalWrites: true }
    );
  }

  loadMe(): void {
    this._loading.set(true);
    this._error.set(null);

    this.http
      .get<BuddyProfile>(`${environment.apiUrl}/profile/me/`)
      .pipe(
        tap((data) => this._profile.set(data)),
        catchError((err) => {
          console.warn('[DayBuddy] Failed to load profile:', err);
          this._error.set('Could not load profile.');
          return of(null);
        }),
        finalize(() => this._loading.set(false))
      )
      .subscribe();
  }

  saveProfile(patch: BuddyProfilePatch) {
    this._saving.set(true);
    this._error.set(null);

    return this.http
      .patch<BuddyProfile>(`${environment.apiUrl}/profile/me/`, patch)
      .pipe(
        tap((data) => this._profile.set(data)),
        catchError((err) => {
          console.warn('[DayBuddy] Failed to save profile:', err);
          this._error.set('Could not save profile.');
          return of(null);
        }),
        finalize(() => this._saving.set(false))
      );
  }

  saveAge(age: number | null) {
    return this.saveProfile({ age });
  }
}
