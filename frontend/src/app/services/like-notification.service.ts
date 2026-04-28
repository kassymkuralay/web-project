import { Injectable, effect, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { LikeNotification } from '../models';
import { AuthService } from './auth.service';

function unwrapResults<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { results?: unknown }).results)) {
    return (value as { results: T[] }).results;
  }
  return [];
}

@Injectable({ providedIn: 'root' })
export class LikeNotificationService {
  private _items = signal<LikeNotification[]>([]);
  private _loading = signal(false);
  private _error = signal<string | null>(null);

  readonly items = this._items.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  constructor(private http: HttpClient, private auth: AuthService) {
    effect(() => {
      if (this.auth.isLoggedIn()) this.refresh();
      else {
        this._items.set([]);
        this._loading.set(false);
        this._error.set(null);
      }
    }, { allowSignalWrites: true });
  }

  refresh(): void {
    this._loading.set(true);
    this._error.set(null);

    this.http
      .get<unknown>(`${environment.apiUrl}/notifications/likes/`)
      .pipe(
        map(res => unwrapResults<LikeNotification>(res)),
        catchError((err) => {
          console.error('[DayBuddy] Failed to load like notifications:', err);
          this._error.set('Could not load like notifications.');
          return of([] as LikeNotification[]);
        }),
        finalize(() => this._loading.set(false))
      )
      .subscribe(list => this._items.set(list));
  }
}
