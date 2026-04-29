import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, map, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Post } from '../models';

type ApiPost = {
  id: number;
  title: string;
  content: string;
  mood?: string;
  authorId?: number;
  authorName?: string;
  buddyId?: number | null;
  createdAt?: string;
  created_at?: string;
  likesCount?: number;
  likedByMe?: boolean;
};

function unwrapResults<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { results?: unknown }).results)) {
    return (value as { results: T[] }).results;
  }
  return [];
}

function mapPost(value: ApiPost): Post {
  return {
    id: value.id,
    title: value.title,
    content: value.content,
    mood: value.mood ?? '',
    authorId: value.authorId ?? 0,
    authorName: value.authorName ?? 'Unknown',
    buddyId: value.buddyId ?? null,
    createdAt: value.createdAt ?? value.created_at ?? '',
    likesCount: value.likesCount ?? 0,
    likedByMe: value.likedByMe ?? false,
  };
}

function postTitleFromText(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Post';
  if (trimmed.length <= 60) return trimmed;
  return `${trimmed.slice(0, 60)}…`;
}

@Injectable({ providedIn: 'root' })
export class PostService {
  private _posts = signal<Post[]>([]);
  private _loading = signal(false);
  private _posting = signal(false);
  private _error = signal<string | null>(null);

  readonly posts = this._posts.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly posting = this._posting.asReadonly();
  readonly error = this._error.asReadonly();

  constructor(private http: HttpClient) {
    this.refreshPosts();
  }

  fetchPostsForBuddy(buddyId: number) {
    return this.http
      .get<unknown>(`${environment.apiUrl}/posts/?buddyId=${encodeURIComponent(String(buddyId))}`)
      .pipe(
        map((res) => unwrapResults<ApiPost>(res).map(mapPost)),
        catchError((err) => {
          console.error('[DayBuddy] Failed to load buddy posts:', err);
          return of([]);
        }),
      );
  }

  refreshPosts(): void {
    this._loading.set(true);
    this._error.set(null);

    this.http
      .get<unknown>(`${environment.apiUrl}/posts/`)
      .pipe(
        map((res) => unwrapResults<ApiPost>(res).map(mapPost)),
        tap((list) => this._posts.set(list)),
        catchError((err) => {
          console.error('[DayBuddy] Failed to load posts:', err);
          this._error.set('Could not load posts. Check the backend at http://localhost:8000');
          this._posts.set([]);
          return of([]);
        }),
        finalize(() => this._loading.set(false))
      )
      .subscribe();
  }

  createPost(content: string) {
    const trimmed = content.trim();
    this._posting.set(true);
    this._error.set(null);

    return this.http
      .post<ApiPost>(`${environment.apiUrl}/posts/`, {
        title: postTitleFromText(trimmed),
        content: trimmed,
      })
      .pipe(
        map(mapPost),
        tap((created) => {
          this._posts.update(list => [created, ...list]);
        }),
        catchError((err) => {
          console.error('[DayBuddy] Failed to create post:', err);
          this._error.set('Could not publish the post. Check your login and backend.');
          return of(null);
        }),
        finalize(() => this._posting.set(false))
      );
  }

  updatePost(postId: number, content: string) {
    const trimmed = content.trim();
    this._error.set(null);

    return this.http
      .patch<ApiPost>(`${environment.apiUrl}/posts/${postId}/`, {
        title: postTitleFromText(trimmed),
        content: trimmed,
      })
      .pipe(
        map(mapPost),
        tap((updated) => {
          this._posts.update(list => list.map(p => (p.id === updated.id ? updated : p)));
        }),
        catchError((err) => {
          console.error('[DayBuddy] Failed to update post:', err);
          this._error.set('Could not update the post. Check your login and backend.');
          return of(null);
        })
      );
  }

  deletePost(postId: number) {
    this._error.set(null);

    return this.http
      .delete<void>(`${environment.apiUrl}/posts/${postId}/`)
      .pipe(
        tap(() => {
          this._posts.update(list => list.filter(p => p.id !== postId));
        }),
        map(() => true),
        catchError((err) => {
          console.error('[DayBuddy] Failed to delete post:', err);
          this._error.set('Could not delete the post. Check your login and backend.');
          return of(false);
        })
      );
  }

  toggleLike(postId: number) {
    this._error.set(null);
    return this.http
      .post<{ postId: number; likedByMe: boolean; likesCount: number }>(
        `${environment.apiUrl}/posts/${postId}/like/`,
        {}
      )
      .pipe(
        tap((res) => {
          this._posts.update(list =>
            list.map(p => p.id === postId ? { ...p, likedByMe: res.likedByMe, likesCount: res.likesCount } : p)
          );
        }),
        catchError((err) => {
          console.error('[DayBuddy] Failed to toggle like:', err);
          this._error.set('Could not toggle like. Check your login and backend.');
          return of(null);
        })
      );
  }
}
