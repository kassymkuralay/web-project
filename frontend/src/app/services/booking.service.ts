import { Injectable, computed, effect, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, map, of, tap } from 'rxjs';
import { Booking, SafetyAlert } from '../models';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

type CreateBookingBody = {
  buddyId: number;
  activity: string;
  activityType: string;
  date: string;
  time: string;
  location: string;
};

type CreateReviewBody = {
  bookingId: number;
  rating: number;
  comment: string;
};

function unwrapResults<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { results?: unknown }).results)) {
    return (value as { results: T[] }).results;
  }
  return [];
}

@Injectable({ providedIn: 'root' })
export class BookingService {
  // ── Signals ────────────────────────────────────────────────────────────────
  private _bookings       = signal<Booking[]>([]);
  private _safetyAlerts   = signal<SafetyAlert[]>([]);
  private _pendingAlert   = signal<SafetyAlert | null>(null);
  private _loading        = signal<boolean>(false);

  readonly bookings       = this._bookings.asReadonly();
  readonly safetyAlerts   = this._safetyAlerts.asReadonly();
  readonly pendingAlert   = this._pendingAlert.asReadonly();
  readonly loading        = this._loading.asReadonly();

  readonly activeBookings = computed(() =>
    this._bookings().filter(b => b.status === 'active')
  );

  private _scheduledCheckins = new Set<number>();

  constructor(private http: HttpClient, private auth: AuthService) {
    effect(() => {
      if (this.auth.isLoggedIn()) this.refreshBookings();
      else this._reset();
    }, { allowSignalWrites: true });
  }

  // ── API: Bookings ─────────────────────────────────────────────────────────
  refreshBookings(): void {
    this._loading.set(true);
    this.http
      .get<unknown>(`${environment.apiUrl}/bookings/`)
      .pipe(
        map(res => unwrapResults<Booking>(res)),
        catchError((err) => {
          console.error('[DayBuddy] Failed to load bookings:', err);
          return of(this._loadLocalBookings());
        }),
        finalize(() => this._loading.set(false))
      )
      .subscribe(list => {
        this._bookings.set(list);
        this._persistLocalBookings(list);
        this._scheduleCheckinsForActive(list);
      });
  }

  createBooking(body: CreateBookingBody) {
    this._loading.set(true);
    return this.http
      .post<Booking>(`${environment.apiUrl}/bookings/`, body)
      .pipe(
        tap((created) => {
          this._bookings.update(list => {
            const next = [created, ...list];
            this._persistLocalBookings(next);
            return next;
          });
          this._scheduleCheckinsForActive([created]);
        }),
        finalize(() => this._loading.set(false))
      );
  }

  submitReview(body: CreateReviewBody) {
    return this.http.post(`${environment.apiUrl}/reviews/`, body);
  }

  completeBooking(bookingId: number) {
    const before = this._bookings();
    const optimistic: Booking[] = before.map(b =>
      b.id === bookingId ? { ...b, status: 'completed' as const } : b
    );
    this._bookings.set(optimistic);
    this._persistLocalBookings(optimistic);

    return this.http
      .patch<Booking>(`${environment.apiUrl}/bookings/${bookingId}/`, { status: 'completed' })
      .pipe(
        tap((updated) => {
          this._bookings.update(list => {
            const next = list.map(b => b.id === bookingId ? updated : b);
            this._persistLocalBookings(next);
            return next;
          });
        }),
        catchError((err) => {
          console.error('[DayBuddy] Failed to complete booking:', err);
          this._bookings.set(before);
          this._persistLocalBookings(before);
          return of(null);
        })
      );
  }

  // ── Safety Check-in Logic ──────────────────────────────────────────────────
  /**
   * Simulates a push notification 30 minutes after the meetup starts.
   * In production: replace setTimeout with WebSocket / FCM push notification.
   */
  private _scheduleCheckin(booking: Booking): void {
    if (this._scheduledCheckins.has(booking.id)) return;
    this._scheduledCheckins.add(booking.id);

    const CHECKIN_DELAY_MS = 30 * 60 * 1000; // 30 minutes

    // Demo: 5 seconds instead of 30 minutes
    const delay = environment.production ? CHECKIN_DELAY_MS : 5_000;

    setTimeout(() => {
      const current = this._bookings().find(b => b.id === booking.id);
      if (!current || current.status !== 'active' || current.checkinDone) return;

      const alert: SafetyAlert = {
        id: `checkin-${booking.id}-${Date.now()}`,
        bookingId: booking.id,
        buddyName: current.buddyName,
        type: 'checkin',
        timestamp: new Date(),
        resolved: false,
      };
      this._safetyAlerts.update(list => [...list, alert]);
      this._pendingAlert.set(alert);
    }, delay);
  }

  resolveCheckin(alertId: string, safe: boolean): void {
    const alert = this._safetyAlerts().find(a => a.id === alertId) ?? this._pendingAlert();
    if (!alert) return;

    this._safetyAlerts.update(list =>
      list.map(a => a.id === alertId ? { ...a, resolved: true } : a)
    );
    this._pendingAlert.set(null);

    // optimistic update on booking
    this._bookings.update(list =>
      list.map(b => b.id === alert.bookingId ? { ...b, checkinDone: true } : b)
    );

    this.http
      .post(`${environment.apiUrl}/safety/checkin/`, { bookingId: alert.bookingId, safe })
      .pipe(
        catchError((err) => {
          console.error('[DayBuddy] Failed to submit check-in:', err);
          return of(null);
        })
      )
      .subscribe(() => {
        if (!safe) {
          this._safetyAlerts.update(list => [
            ...list,
            {
              id: `sos-${Date.now()}`,
              bookingId: alert.bookingId,
              buddyName: alert.buddyName,
              type: 'sos',
              timestamp: new Date(),
              resolved: false,
            },
          ]);
        }
      });
  }

  // ── SOS / Emergency ────────────────────────────────────────────────────────
  sendSOS(bookingIdOrAlertId: string | number): void {
    const bookingId = Number(bookingIdOrAlertId);
    const booking = this._bookings().find(b => b.id === bookingId);
    const alert: SafetyAlert = {
      id: `sos-${Date.now()}`,
      bookingId,
      buddyName: booking?.buddyName ?? 'Unknown',
      type: 'sos',
      timestamp: new Date(),
      resolved: false,
    };

    this._safetyAlerts.update(list => [...list, alert]);
    this.http
      .post(`${environment.apiUrl}/safety/sos/`, { bookingId })
      .pipe(
        catchError((err) => {
          console.error('[DayBuddy SOS] Failed to send SOS:', err);
          return of(null);
        })
      )
      .subscribe();
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  private _scheduleCheckinsForActive(list: Booking[]): void {
    list
      .filter(b => b.status === 'active' && !b.checkinDone)
      .forEach(b => this._scheduleCheckin(b));
  }

  private _reset(): void {
    this._bookings.set([]);
    this._safetyAlerts.set([]);
    this._pendingAlert.set(null);
    this._scheduledCheckins.clear();
  }

  // ── Local cache (helps keep meetups visible after reload) ─────────────────
  private _bookingsStorageKey(): string | null {
    const userId = this.auth.user()?.id;
    return userId ? `daybuddy_bookings_${userId}` : null;
  }

  private _persistLocalBookings(bookings: Booking[]): void {
    const key = this._bookingsStorageKey();
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(bookings));
    } catch {
      // ignore
    }
  }

  private _loadLocalBookings(): Booking[] {
    const key = this._bookingsStorageKey();
    if (!key) return [];
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as Booking[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}
