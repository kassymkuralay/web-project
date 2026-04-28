import { Injectable, effect, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, map, of, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
import { Invitation, InvitationStatus } from '../models';

type SendInvitationBody = {
  buddyId: number;
  activityType: string;
  date: string;
  time: string;
  location: string;
};

type RespondBody = {
  decision: 'accept' | 'decline';
  reason?: string;
};

function unwrapResults<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { results?: unknown }).results)) {
    return (value as { results: T[] }).results;
  }
  return [];
}

@Injectable({ providedIn: 'root' })
export class InvitationService {
  private _invitations = signal<Invitation[]>([]);
  private _loading = signal(false);
  private _error = signal<string | null>(null);

  readonly invitations = this._invitations.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  constructor(private http: HttpClient, private auth: AuthService) {
    effect(
      () => {
        if (this.auth.isLoggedIn()) this.refresh();
        else this._reset();
      },
      { allowSignalWrites: true }
    );
  }

  refresh(): void {
    this._loading.set(true);
    this._error.set(null);

    this.http
      .get<unknown>(`${environment.apiUrl}/invitations/`)
      .pipe(
        map(res => unwrapResults<Invitation>(res)),
        catchError((err) => {
          console.warn('[DayBuddy] Failed to load invitations:', err);
          this._error.set('Could not load invitations.');
          return of([] as Invitation[]);
        }),
        finalize(() => this._loading.set(false))
      )
      .subscribe(list => this._invitations.set(list));
  }

  sendInvite(body: SendInvitationBody) {
    this._error.set(null);
    return this.http
      .post<Invitation>(`${environment.apiUrl}/invitations/`, body)
      .pipe(
        tap((created) => this._invitations.update(list => [created, ...list])),
        catchError((err) => {
          console.warn('[DayBuddy] Failed to send invite:', err);
          this._error.set('Could not send invitation.');
          return of(null);
        })
      );
  }

  respond(invitationId: number, decision: RespondBody['decision'], reason?: string) {
    this._error.set(null);
    const body: RespondBody = { decision, ...(reason ? { reason } : {}) };
    return this.http
      .post<Invitation>(`${environment.apiUrl}/invitations/${invitationId}/respond/`, body)
      .pipe(
        tap((updated) => {
          this._invitations.update(list => list.map(i => (i.id === updated.id ? updated : i)));
        }),
        catchError((err) => {
          console.warn('[DayBuddy] Failed to respond to invite:', err);
          this._error.set('Could not update invitation.');
          return of(null);
        })
      );
  }

  countPendingIncoming(myBuddyId: number | null | undefined): number {
    if (!myBuddyId) return 0;
    return this._invitations().filter(i => i.status === ('pending' as InvitationStatus) && i.toBuddy?.id === myBuddyId).length;
  }

  private _reset(): void {
    this._invitations.set([]);
    this._loading.set(false);
    this._error.set(null);
  }
}

