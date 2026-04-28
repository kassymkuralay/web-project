import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, map, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Review } from '../models';

type ApiReview = {
  id: number;
  bookingId: number;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

function unwrapResults<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { results?: unknown }).results)) {
    return (value as { results: T[] }).results;
  }
  return [];
}

function mapReview(value: ApiReview): Review {
  return {
    id: value.id,
    bookingId: value.bookingId,
    authorName: value.authorName,
    rating: value.rating,
    comment: value.comment,
    createdAt: new Date(value.createdAt),
  };
}

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private _byBuddyId = signal(new Map<number, Review[]>());
  private _loading = signal(false);
  private _error = signal<string | null>(null);

  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  constructor(private http: HttpClient) {}

  reviewsForBuddy(buddyId: number): Review[] {
    return this._byBuddyId().get(buddyId) ?? [];
  }

  loadBuddyReviews(buddyId: number): void {
    this._loading.set(true);
    this._error.set(null);

    this.http
      .get<unknown>(`${environment.apiUrl}/buddies/${buddyId}/reviews/`)
      .pipe(
        map(res => unwrapResults<ApiReview>(res).map(mapReview)),
        tap((list) => {
          const next = new Map(this._byBuddyId());
          next.set(buddyId, list);
          this._byBuddyId.set(next);
        }),
        catchError((err) => {
          console.warn('[DayBuddy] Failed to load reviews:', err);
          this._error.set('Could not load reviews.');
          const next = new Map(this._byBuddyId());
          next.set(buddyId, []);
          this._byBuddyId.set(next);
          return of([] as Review[]);
        }),
        finalize(() => this._loading.set(false))
      )
      .subscribe();
  }
}
