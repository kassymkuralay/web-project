import { Injectable, signal, computed, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, finalize, map, of } from 'rxjs';
import { Buddy } from '../models';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { ProfileService } from './profile.service';

function unwrapResults<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { results?: unknown }).results)) {
    return (value as { results: T[] }).results;
  }
  return [];
}

function uniqueById<T extends { id: number }>(list: T[]): T[] {
  const seen = new Set<number>();
  const unique: T[] = [];
  for (const item of list) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    unique.push(item);
  }
  return unique;
}

@Injectable({ providedIn: 'root' })
export class BuddyService {
  // ── State (Signals) ────────────────────────────────────────────────────────
  private _buddies        = signal<Buddy[]>([]);
  private _activeFilter   = signal<string>('all');
  private _loading        = signal<boolean>(false);

  readonly buddies        = this._buddies.asReadonly();
  readonly activeFilter   = this._activeFilter.asReadonly();
  readonly loading        = this._loading.asReadonly();

  /** Derived signal — filtered list */
  readonly filtered = computed(() => {
    const meBuddyId = this.profileService.profile()?.id;
    const all = uniqueById(this._buddies());
    const list = meBuddyId ? all.filter(b => b.id !== meBuddyId) : all;
    const f = this._activeFilter();
    return f === 'all'
      ? list
      : list.filter(b => b.category === f);
  });

  constructor(private http: HttpClient, private auth: AuthService, private profileService: ProfileService) {
    effect(() => {
      if (this.auth.isLoggedIn()) {
        this.loadBuddies();
      } else {
        this._buddies.set([]);
        this._activeFilter.set('all');
        this._loading.set(false);
      }
    }, { allowSignalWrites: true });
  }

  // ── Public API ─────────────────────────────────────────────────────────────
  setFilter(category: string): void {
    this._activeFilter.set(category);
  }

  getById(id: number): Buddy | undefined {
    return this._buddies().find(b => b.id === id);
  }

  // ── Data fetching (Django REST API ready) ──────────────────────────────────
  loadBuddies(): void {
    this._loading.set(true);

    this.http
      .get<unknown>(`${environment.apiUrl}/buddies/`)
      .pipe(
        map(res => unwrapResults<Buddy>(res)),
        catchError((err) => {
          console.warn('[DayBuddy] Failed to load buddies from API:', err);
          return of([] as Buddy[]);
        }),
        finalize(() => this._loading.set(false))
      )
      .subscribe(data => this._buddies.set(uniqueById(data)));
  }

  fetchBuddiesByCategory(category: string): Observable<Buddy[]> {
    const url = category === 'all'
      ? `${environment.apiUrl}/buddies/`
      : `${environment.apiUrl}/buddies/?category=${category}`;
    return this.http
      .get<unknown>(url)
      .pipe(map(res => uniqueById(unwrapResults<Buddy>(res))));
  }
}
