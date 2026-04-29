import { DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BookingService } from '../../services/booking.service';
import { PostService } from '../../services/post.service';
import { ProfileService } from '../../services/profile.service';
import { ReviewService } from '../../services/review.service';
import { Booking, Post, Review } from '../../models';
import { FormsModule } from '@angular/forms';

function bookingTimestamp(b: Booking): number {
  const ts = Date.parse(`${b.date}T${b.time}:00`);
  return Number.isFinite(ts) ? ts : 0;
}

@Component({
  selector: 'app-me',
  standalone: true,
  imports: [RouterLink, FormsModule, DatePipe],
  template: `
    <div class="wrap">
      @if (!auth.isLoggedIn()) {
        <div class="card">
          <div class="card-title">You’re not logged in</div>
          <p class="muted">Log in to see your meetups and profile.</p>
          <a class="btn btn-primary" routerLink="/auth">Log in</a>
        </div>
      } @else {
            <div class="profile-shell">
          <div class="profile-card">
            <div class="profile-head">
              <div class="emoji-badge">{{ profileService.profile()?.emoji || '🙂' }}</div>
              <div class="profile-main">
                <div class="name">{{ displayName() }}</div>
                <div class="handle">&#64;{{ handle() }} · Age {{ profileService.profile()?.age ?? '—' }}</div>
                <div class="trust-row">
                  <div class="trust-bar-bg">
                    <div class="trust-bar-fill" [style.width.%]="profileTrust()"></div>
                  </div>
                  <span class="trust-text">Trust {{ profileTrust() }}</span>
                </div>
                @if (profileService.profile()?.about) {
                  <div class="about-line">{{ profileService.profile()?.about }}</div>
                }
              </div>
              <button class="btn btn-secondary" (click)="toggleEdit()">Edit profile</button>
            </div>

            @if (showEdit()) {
              <div class="edit-box">
                <div class="edit-row">
                  <div class="edit-field">
                    <label>Name</label>
                    <input [value]="displayName()" />
                  </div>
                  <div class="edit-field">
                    <label>Emoji</label>
                    <input [(ngModel)]="emojiDraft" placeholder="🙂" />
                  </div>
                </div>
                <div class="edit-row">
                  <div class="edit-field">
                    <label>&nbsp;</label>
                    <button class="btn btn-primary" type="button" [disabled]="profileService.saving()" (click)="saveEmoji()">
                      @if (profileService.saving()) { Saving… } @else { Save emoji }
                    </button>
                  </div>
                  <div class="edit-field"></div>
                </div>
                <div class="edit-row">
                  <div class="edit-field full">
                    <label>Profile story</label>
                    <textarea rows="3" [(ngModel)]="aboutDraft" placeholder="Write a short description…"></textarea>
                  </div>
                </div>
                <div class="edit-row">
                  <div class="edit-field">
                    <label>&nbsp;</label>
                    <button class="btn btn-primary" type="button" [disabled]="profileService.saving()" (click)="saveAbout()">
                      @if (profileService.saving()) { Saving… } @else { Save description }
                    </button>
                  </div>
                  <div class="edit-field"></div>
                </div>
	                <div class="edit-row">
	                  <div class="edit-field">
	                    <label>District</label>
	                    <input placeholder="Almaty, Medeu / city center" />
	                  </div>
	                  <div class="edit-field">
	                    <label>Interests</label>
	                    <input placeholder="sports, walks, museums" />
	                  </div>
	                </div>
	                <div class="edit-row">
	                  <div class="edit-field">
	                    <label>Category</label>
	                    <select [(ngModel)]="categoryDraft">
	                      <option value="sport">Sports</option>
	                      <option value="intellect">Intellectual</option>
	                      <option value="culture">Culture</option>
	                      <option value="outdoor">Outdoors</option>
	                    </select>
	                  </div>
	                  <div class="edit-field">
	                    <label>&nbsp;</label>
	                    <button class="btn btn-primary" type="button" [disabled]="profileService.saving()" (click)="saveCategory()">
	                      @if (profileService.saving()) { Saving… } @else { Save category }
	                    </button>
	                  </div>
	                </div>
	                <div class="edit-row">
	                  <div class="edit-field">
	                    <label>Age</label>
	                    <input type="number" min="16" max="100" [(ngModel)]="ageDraft" placeholder="16–100" />
	                  </div>
                  <div class="edit-field">
                    <label>&nbsp;</label>
                    <button class="btn btn-primary" type="button" [disabled]="profileService.saving()" (click)="saveAge()">
                      @if (profileService.saving()) { Saving… } @else { Save }
                    </button>
                  </div>
                </div>
                @if (ageError()) {
                  <div class="compose-error">{{ ageError() }}</div>
                } @else if (profileService.error()) {
                  <div class="compose-error">{{ profileService.error() }}</div>
                }
                <div class="developer-box">
                  <div class="developer-title">Developer / Settings</div>
                  <div class="token-value">{{ maskedToken() }}</div>
                </div>
              </div>
            }

            <div class="profile-tabs">
              <button [class.active]="activeTab() === 'threads'" (click)="setTab('threads')">Threads</button>
              <button [class.active]="activeTab() === 'meetups'" (click)="setTab('meetups')">Meetups</button>
              <button [class.active]="activeTab() === 'reviews'" (click)="setTab('reviews')">Reviews</button>
              <button class="logout-link" (click)="logout()">Log out</button>
            </div>

            @if (activeTab() === 'threads') {
              <div class="compose-box">
                <input
                  class="compose-input"
                  type="text"
                  placeholder="What's new? Share your next walk, meetup, or story."
                  [(ngModel)]="newPost"
                  (keydown.enter)="createPost()"
                />
                <button class="btn btn-primary" [disabled]="posting() || !newPost.trim()" (click)="createPost()">
                  @if (posting()) { Publishing… } @else { Post }
                </button>
              </div>

              @if (postError()) {
                <div class="compose-error">{{ postError() }}</div>
              }

              @if (postsLoading()) {
                <p class="muted center-copy">Loading posts…</p>
              } @else {
                @if (myPosts().length === 0) {
                  <p class="muted center-copy">No posts yet. Write the first one 🙂</p>
                } @else {
                  @for (p of myPosts(); track p.id) {
                    <div class="thread-card">
                      <div class="thread-head">
                        <div class="thread-title">{{ p.title }}</div>
                        <div class="menu-wrap">
                          <button type="button" class="menu-btn" (click)="togglePostMenu(p.id)">⋯</button>
                          @if (openPostMenuId() === p.id) {
                            <div class="menu">
                              <button type="button" (click)="startEdit(p)">Edit</button>
                              <button type="button" class="danger" (click)="deletePost(p.id)">Delete</button>
                            </div>
                          }
                        </div>
                      </div>

                      @if (editingPostId() === p.id) {
                        <textarea class="edit-textarea" [(ngModel)]="editDraft"></textarea>
                        <div class="edit-actions">
                          <button class="btn btn-primary" type="button" [disabled]="!editDraft.trim()" (click)="saveEdit(p.id)">
                            Save
                          </button>
                          <button class="btn btn-secondary" type="button" (click)="cancelEdit()">Cancel</button>
                        </div>
                      } @else {
                        <div class="thread-sub thread-content">{{ p.content }}</div>
                      }

                      <div class="thread-meta-row">
                        <span class="thread-meta-pill">{{ p.authorName }}</span>
                        <span class="thread-meta-pill">{{ p.createdAt | date:'d MMM, HH:mm' }}</span>
                      </div>
                    </div>
                  }
                }
              }
            }

            @if (activeTab() === 'meetups') {
              <div class="list">
                @for (b of nextBookings(); track b.id) {
                  <div class="row">
                    <div class="emo" [class]="'emo-' + b.status">{{ b.buddyEmoji }}</div>
                    <div class="info">
                      <div class="row-title">{{ b.activity }}</div>
                      <div class="row-meta">{{ b.buddyName }} · {{ b.date }} · {{ b.time }} · {{ b.location }}</div>
                    </div>
                    <span class="badge" [class]="'badge-' + b.status">{{ statusLabel(b.status) }}</span>
                  </div>
                }
                @if (nextBookings().length === 0) {
                  <p class="muted center-copy">No meetups yet. You can find a buddy in People.</p>
                }
              </div>
            }

            @if (activeTab() === 'reviews') {
              @if (reviewService.loading()) {
                <p class="muted center-copy">Loading reviews…</p>
              } @else {
                @if (myReviews().length === 0) {
                  <p class="muted center-copy">No reviews yet.</p>
                } @else {
                  <div class="review-list">
                    @for (r of myReviews(); track r.id) {
                      <div class="review-card">
                        <div class="review-head">
                          <div class="review-author">{{ r.authorName }}</div>
                          <div class="review-score">{{ r.rating }}/100</div>
                        </div>
                        <div class="review-meta">{{ r.createdAt | date:'d MMM, HH:mm' }}</div>
                        <div class="review-text">{{ r.comment }}</div>
                      </div>
                    }
                  </div>
                }
              }

              @if (reviewService.error()) {
                <p class="muted center-copy">{{ reviewService.error() }}</p>
              }
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .wrap { max-width: none; margin: 0; padding: 0; }
    .profile-shell { background: transparent; border: none; border-radius: 0; padding: 0; box-shadow: none; }
    .card { background: transparent; border-radius: 0; border: none; padding: 1.25rem; }
    .card-title { font-size: 12px; font-weight: 800; color: #6b7280; text-transform: uppercase; letter-spacing: 0.12em; }
    .muted { color: #6b7280; font-size: 13px; margin: 0.5rem 0 0; line-height: 1.55; }
    .profile-head { display: flex; align-items: center; gap: 14px; }
    .profile-main { flex: 1; min-width: 0; }
    .emoji-badge { width: 80px; height: 80px; border-radius: 0; display: grid; place-items: center; background: var(--primary-light); font-size: 36px; }
    .name { font-size: 24px; font-weight: 800; color: #111827; }
    .handle { font-size: 14px; color: #6b7280; margin-top: 2px; }
    .about-line { margin-top: 10px; font-size: 14px; color: #111827; line-height: 1.6; max-width: 760px; }
    .trust-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
    .trust-bar-bg { width: 80px; height: 4px; background: #e5e7eb; border-radius: 2px; }
    .trust-bar-fill { height: 4px; background: var(--accent); border-radius: 2px; }
    .trust-text { font-size: 13px; font-weight: 600; color: #111827; }
    .edit-box { margin-top: 18px; padding-top: 18px; border-top: 1px solid #e5e7eb; }
    .edit-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
    .edit-field label { display: block; font-size: 12px; font-weight: 700; color: #6b7280; margin-bottom: 6px; }
    .edit-field input, .edit-field select, .edit-field textarea { width: 100%; border: 1px solid #d1d5db; border-radius: 10px; padding: 10px 12px; font-size: 13px; font-family: inherit; }
    .edit-field textarea { resize: vertical; min-height: 74px; }
    .edit-field.full { grid-column: 1 / -1; }
    .developer-box { margin-top: 14px; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; padding: 12px; }
    .developer-title { font-size: 11px; font-weight: 800; color: #6b7280; text-transform: uppercase; letter-spacing: 0.08em; }
    .token-value { font-size: 12px; font-weight: 700; color: #111827; margin-top: 8px; word-break: break-all; }
    .profile-tabs { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 18px; padding-top: 18px; border-top: 1px solid #e5e7eb; }
    .profile-tabs button { border: none; background: #f3f4f6; color: #4b5563; padding: 10px 14px; border-radius: 999px; font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; }
    .profile-tabs button.active { background: var(--primary-light); color: var(--primary-deep); }
    .logout-link { margin-left: auto; background: white !important; border: 1px solid #e5e7eb !important; }
    .compose-box { margin-top: 18px; display: flex; gap: 10px; align-items: center; }
    .compose-input { flex: 1; min-height: 52px; border: 1px solid #e5e7eb; border-radius: 999px; padding: 0 18px; display: flex; align-items: center; color: #6b7280; font-size: 14px; }
    .compose-error { margin-top: 10px; padding: 10px 12px; border-radius: 12px; border: 1px solid #fecaca; background: #fff1f2; color: #9f1239; font-size: 13px; font-weight: 700; }
    .thread-card { margin-top: 16px; border: 1px solid #e5e7eb; border-radius: 16px; padding: 1.25rem; background: white; }
    .thread-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
    .menu-wrap { position: relative; }
    .menu-btn {
      width: 38px;
      height: 38px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--gray-700);
      font-size: 22px;
      line-height: 1;
      cursor: pointer;
      font-family: inherit;
    }
    .menu-btn:hover { background: var(--gray-100); }
    .menu {
      position: absolute;
      top: 44px;
      right: 0;
      min-width: 170px;
      padding: 6px;
      border-radius: 14px;
      background: var(--surface);
      border: 1px solid var(--border);
      box-shadow: 0 18px 60px rgba(17, 24, 39, 0.12);
      z-index: 30;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .menu button {
      border: none;
      background: transparent;
      text-align: left;
      padding: 10px 10px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
      color: var(--gray-800);
      font-family: inherit;
    }
    .menu button:hover { background: var(--gray-100); }
    .menu button.danger { color: var(--rose-600); }
    .menu button.danger:hover { background: var(--rose-100); }
    .edit-textarea {
      width: 100%;
      min-height: 110px;
      resize: vertical;
      margin-top: 10px;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px;
      font-size: 13px;
      font-family: inherit;
      color: var(--gray-900);
      background: var(--surface);
    }
    .edit-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 10px; }
    .thread-title { font-size: 16px; font-weight: 700; color: #111827; }
    .thread-sub { font-size: 13px; color: #6b7280; margin-top: 6px; margin-bottom: 14px; }
    .thread-content { margin-bottom: 10px; white-space: pre-wrap; }
    .thread-meta-row { display: flex; gap: 8px; flex-wrap: wrap; }
    .thread-meta-pill { font-size: 11px; font-weight: 800; color: var(--primary-deep); background: var(--primary-light); border: 1px solid var(--border); padding: 6px 10px; border-radius: 999px; }
    .review-list { display: flex; flex-direction: column; gap: 12px; margin-top: 18px; }
    .review-card { border: 1px solid var(--border); border-radius: 16px; padding: 14px; background: var(--surface); }
    .review-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .review-author { font-size: 14px; font-weight: 900; color: var(--gray-900); }
    .review-score { font-size: 12px; font-weight: 900; padding: 6px 10px; border-radius: 999px; background: var(--primary-light); color: var(--primary-deep); border: 1px solid rgba(96, 165, 250, 0.35); white-space: nowrap; }
    .review-meta { margin-top: 6px; font-size: 12px; color: var(--gray-500); }
    .review-text { margin-top: 10px; font-size: 14px; color: var(--gray-800); line-height: 1.7; white-space: pre-wrap; }
    .list { display: flex; flex-direction: column; gap: 8px; margin-top: 18px; }
    .row { display: flex; align-items: center; gap: 10px; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 18px; padding: 10px; }
    .emo { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
    .emo-active { background: #ecfdf5; }
    .emo-upcoming { background: var(--primary-light); }
    .emo-completed { background: #f3f4f6; }
    .info { flex: 1; min-width: 0; }
    .row-title { font-size: 13px; font-weight: 700; color: #111827; }
    .row-meta { font-size: 11px; color: #6b7280; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .badge { font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px; }
    .badge-active { background: #d1fae5; color: #047857; }
    .badge-upcoming { background: var(--primary-light); color: var(--primary-deep); }
    .badge-completed { background: #f3f4f6; color: #6b7280; }
    .center-copy { text-align: center; padding: 2rem 0; }
    .reviews-placeholder { color: #9ca3af; text-align: center; padding: 2rem; }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 12px; border-radius: 10px; font-size: 13px; font-weight: 700; cursor: pointer; text-decoration: none; border: none; font-family: inherit; }
    .btn-primary { background: var(--primary); color: white; }
    .btn-primary:hover { background: var(--primary-deep); }
    .btn-secondary { background: var(--primary-light); color: var(--primary-deep); border: 1px solid var(--border); }
    .btn-secondary:hover { background: #dbeafe; }
    .btn-ghost { background: transparent; border: 0.5px solid #e5e7eb; color: #6b7280; padding: 8px 10px; }
    .btn-ghost:hover:not(:disabled) { background: #f3f4f6; }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }

    @media (max-width: 820px) {
      .profile-head { align-items: flex-start; flex-wrap: wrap; }
      .edit-row { grid-template-columns: 1fr; }
      .compose-box { flex-direction: column; align-items: stretch; }
      .logout-link { margin-left: 0; }
    }
  `],
})
export class MeComponent {
  showEdit = signal(false);
  activeTab = signal<'threads' | 'meetups' | 'reviews'>('threads');
  newPost = '';
  emojiDraft = '';
  aboutDraft = '';
  ageDraft = '';
  categoryDraft: 'sport' | 'intellect' | 'culture' | 'outdoor' = 'outdoor';
  ageError = signal<string | null>(null);
  openPostMenuId = signal<number | null>(null);
  editingPostId = signal<number | null>(null);
  editDraft = '';

  private _composeError = signal<string | null>(null);

  postsLoading = this.postService.loading;
  posting = this.postService.posting;
  postError = computed(() => this._composeError() ?? this.postService.error());

  myPosts = computed(() => {
    const userId = this.auth.user()?.id;
    if (!userId) return [];
    return this.postService.posts().filter(p => p.authorId === userId);
  });

  myBuddyId = computed(() => this.profileService.profile()?.id ?? null);

  myReviews = computed<Review[]>(() => {
    const buddyId = this.myBuddyId();
    if (!buddyId) return [];
    return this.reviewService.reviewsForBuddy(buddyId);
  });

  displayName = computed(() => {
    const user = this.auth.user();
    return user?.name ?? user?.email ?? 'User';
  });

  handle = computed(() => {
    const email = this.auth.user()?.email ?? 'daybuddy';
    return email.split('@')[0];
  });

  profileTrust = computed(() => {
    const completed = this.bookingService.bookings().filter(b => b.status === 'completed').length;
    return Math.min(100, 72 + completed * 6);
  });

  maskedToken = computed(() => {
    const token = this.auth.token();
    if (!token) return '—';
    if (token.length <= 10) return token;
    return `${token.slice(0, 4)}…${token.slice(-4)}`;
  });

  nextBookings = computed(() => {
    return this.bookingService
      .bookings()
      .filter(b => b.status === 'active' || b.status === 'upcoming' || b.status === 'completed')
      .slice()
      .sort((a, b) => bookingTimestamp(a) - bookingTimestamp(b))
      .slice(0, 3);
  });

  constructor(
    public auth: AuthService,
    public bookingService: BookingService,
    public postService: PostService,
    public profileService: ProfileService,
    public reviewService: ReviewService,
    private router: Router,
  ) {}

  setTab(tab: 'threads' | 'meetups' | 'reviews'): void {
    this.activeTab.set(tab);
    if (tab === 'reviews') this.loadMyReviews();
  }

  loadMyReviews(): void {
    const buddyId = this.myBuddyId();
    if (!buddyId) return;
    this.reviewService.loadBuddyReviews(buddyId);
  }

  toggleEdit(): void {
    const next = !this.showEdit();
    this.showEdit.set(next);
    this.ageError.set(null);

	    if (next) {
        this.emojiDraft = (this.profileService.profile()?.emoji ?? '').trim() || '🙂';
        this.aboutDraft = (this.profileService.profile()?.about ?? '').trim();
	      const age = this.profileService.profile()?.age;
	      this.ageDraft = age === null || age === undefined ? '' : String(age);
	      const category = this.profileService.profile()?.category;
	      if (category === 'sport' || category === 'intellect' || category === 'culture' || category === 'outdoor') {
	        this.categoryDraft = category;
	      }
	    }
	  }

  statusLabel(status: Booking['status']): string {
    if (status === 'active') return 'Now';
    if (status === 'upcoming') return 'Upcoming';
    return 'Completed';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }

  saveAge(): void {
    this.ageError.set(null);
    const raw = String(this.ageDraft ?? '').trim();
    const nextAge = raw ? Number(raw) : null;

    if (nextAge !== null) {
      if (!Number.isFinite(nextAge) || nextAge < 16 || nextAge > 100) {
    this.ageError.set('Enter an age between 16 and 100.');
        return;
      }
    }

	    this.profileService.saveAge(nextAge).subscribe();
	  }

	  saveCategory(): void {
	    this.ageError.set(null);
	    this.profileService.saveProfile({ category: this.categoryDraft }).subscribe();
	  }

    saveEmoji(): void {
      const nextEmoji = (this.emojiDraft ?? '').trim() || '🙂';
      this.profileService.saveProfile({ emoji: nextEmoji }).subscribe();
    }

    saveAbout(): void {
      const nextAbout = (this.aboutDraft ?? '').trim();
      this.profileService.saveProfile({ about: nextAbout }).subscribe();
    }

	  togglePostMenu(postId: number): void {
	    this.openPostMenuId.set(this.openPostMenuId() === postId ? null : postId);
	  }

  startEdit(post: Post): void {
    this.openPostMenuId.set(null);
    this.editingPostId.set(post.id);
    this.editDraft = post.content ?? '';
  }

  cancelEdit(): void {
    this.editingPostId.set(null);
    this.editDraft = '';
  }

  saveEdit(postId: number): void {
    const content = String(this.editDraft ?? '').trim();
    if (!content) {
    this._composeError.set('Enter some text.');
      return;
    }
    this._composeError.set(null);

    this.postService.updatePost(postId, content).subscribe((updated) => {
      if (!updated) return;
      this.cancelEdit();
    });
  }

  deletePost(postId: number): void {
    this.openPostMenuId.set(null);
    const ok = window.confirm('Delete this post?');
    if (!ok) return;

    this.postService.deletePost(postId).subscribe((deleted) => {
      if (!deleted) return;
      if (this.editingPostId() === postId) this.cancelEdit();
    });
  }

  createPost(): void {
    const content = this.newPost.trim();
    if (!content) {
    this._composeError.set('Enter some text.');
      return;
    }

    this._composeError.set(null);

    this.postService.createPost(content).subscribe((created) => {
      if (created) this.newPost = '';
    });
  }
}
