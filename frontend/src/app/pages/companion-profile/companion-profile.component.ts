import { DatePipe, NgClass } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BuddyService } from '../../services/buddy.service';
import { PostService } from '../../services/post.service';
import { ReviewService } from '../../services/review.service';
import { AuthService } from '../../services/auth.service';
import { BookingFormComponent } from '../../components/booking-form/booking-form.component';
import { Buddy, Post, Review } from '../../models';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-companion-profile',
  standalone: true,
  imports: [BookingFormComponent, NgClass, DatePipe],
  template: `
    @if (buddy(); as b) {
      <div class="profile-wrap">
        <div class="profile-shell">
          <div class="profile-main">
            <div class="profile-hero">
              <div class="cover" [ngClass]="b.category">
                <span class="cover-emoji">{{ b.emoji }}</span>
              </div>
              <div class="profile-info">
                <div class="avatar">{{ b.emoji }}</div>
                <div class="identity">
                  <div class="mini-label">&#64; daybuddy / profile</div>
                  <h1 class="profile-name">{{ b.name }}</h1>
                  <p class="profile-role">{{ b.role }}</p>
                  <div class="badges">
                    @if (b.isVerified) {
                      <span class="badge badge-verified">verified</span>
                    }
                    <span class="badge badge-rating">{{ b.rating }}/100</span>
                    <span class="badge badge-place">{{ b.location }}</span>
                  </div>
                  <div class="trust-row">
                    <div class="trust-bar-bg">
                      <div class="trust-bar-fill" [style.width.%]="b.trustScore"></div>
                    </div>
                    <span class="trust-text">Trust {{ b.trustScore }}</span>
                  </div>
                </div>
              </div>
            </div>

              <div class="thread-layout">
              <div class="card intro-card">
                <div class="card-title">Profile story</div>
                <p class="about-text">{{ b.about }}</p>
                <div class="skills-wrap">
                  @for (skill of b.skills; track skill) {
                    <span class="skill-pill">{{ skill }}</span>
                  }
                </div>
              </div>

              <div class="card posts-card">
                <div class="card-title">Posts</div>
                @if (postsLoading()) {
                  <p class="muted">Loading posts…</p>
                } @else {
                  @if (buddyPosts().length === 0) {
                    <p class="muted">No posts yet.</p>
                  } @else {
                    <div class="post-list">
                      @for (p of buddyPosts(); track p.id) {
                        <article class="thread-card">
                          <div class="thread-card-header">
                            <div class="thread-avatar">{{ b.emoji }}</div>
                            <div>
                              <div class="thread-name">{{ b.name }}</div>
                              <div class="thread-sub">{{ p.createdAt | date:'d MMM, HH:mm' }}</div>
                            </div>
                          </div>
                          <div class="thread-body">
                            {{ p.content }}
                          </div>
                          <div class="thread-actions">
                            <span class="muted">public places only</span>
                            <button
                              class="like-btn"
                              type="button"
                              [class.liked]="p.likedByMe === true"
                              [disabled]="!auth.isLoggedIn()"
                              (click)="toggleLike(p.id, $event)"
                              title="Like"
                            >
                              <span class="heart">♥</span>
                              <span class="like-count">{{ p.likesCount }}</span>
                            </button>
                          </div>
                        </article>
                      }
                    </div>
                  }
                }
                @if (postsError()) {
                  <p class="muted">{{ postsError() }}</p>
                }
              </div>

              <div class="card reviews-card">
          <div class="card-title">Reviews</div>
                @if (reviewService.loading()) {
            <p class="muted">Loading reviews…</p>
                } @else {
                  @if (reviews().length === 0) {
            <p class="muted">No reviews yet.</p>
                  } @else {
                    <div class="review-list">
                      @for (r of reviews(); track r.id) {
                        <div class="review">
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
                  <p class="muted">{{ reviewService.error() }}</p>
                }
              </div>
            </div>
          </div>
          <div class="card right-col">
            <h3 class="card-title">Schedule a meetup</h3>
            <app-booking-form [buddy]="b" />
            <div class="safety-note-bottom">
              <div class="safety-note-item">✓ Public places only</div>
              <div class="safety-note-item">✓ Check-in after 30 min</div>
              <div class="safety-note-item">✓ SOS available</div>
            </div>
          </div>
        </div>
      </div>
    } @else if (buddyService.loading()) {
      <div class="profile-wrap">
        <p class="loading">Loading profile…</p>
      </div>
    } @else {
      <div class="not-found">
        <p>Profile not found.</p>
        <button (click)="router.navigate(['/companions'])">Back to list</button>
      </div>
    }
  `,
  styles: [`
    .profile-wrap { max-width: 1240px; margin: 0 auto; }
    .profile-shell { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 20px; align-items: start; }
    .profile-main { display: flex; flex-direction: column; gap: 18px; }
    .profile-hero { background: var(--surface); border-radius: 30px; border: 1px solid var(--border); overflow: hidden; box-shadow: 0 18px 60px rgba(17, 24, 39, 0.08); }
    .cover { height: 160px; display: flex; align-items: center; justify-content: center; }
    .cover.sport    { background: #dbeafe; }
    .cover.culture  { background: var(--primary-light); }
    .cover.intellect{ background: #bfdbfe; }
    .cover.outdoor  { background: #dbeafe; }
    .cover-emoji { font-size: 82px; }
    .profile-info { padding: 1.4rem 1.6rem 1.7rem; display: flex; align-items: flex-start; gap: 1rem; }
    .avatar { width: 88px; height: 88px; border-radius: 0; background: var(--primary-light); border: 4px solid white; display: flex; align-items: center; justify-content: center; font-size: 34px; margin-top: -60px; flex-shrink: 0; box-shadow: none; }
    .mini-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--gray-500); font-weight: 800; margin-bottom: 8px; }
    .profile-name { font-size: clamp(2rem, 4vw, 3.1rem); margin: 0 0 4px; line-height: 0.96; }
    .profile-role { font-size: 14px; color: var(--gray-600); margin: 0 0 12px; }
    .badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .badge { font-size: 11px; font-weight: 800; padding: 6px 10px; border-radius: 0; text-transform: uppercase; letter-spacing: 0.06em; }
    .badge-verified { background: var(--accent-light); color: var(--accent-deep); }
    .badge-rating   { background: var(--gray-100); color: var(--gray-700); }
    .badge-place    { background: var(--gray-100); color: var(--gray-700); }
    .trust-row { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
    .trust-bar-bg { width: 80px; height: 4px; background: #e5e7eb; border-radius: 2px; }
    .trust-bar-fill { height: 4px; background: var(--accent); border-radius: 2px; }
    .trust-text { font-size: 13px; font-weight: 600; color: #111827; }

    .thread-layout { display: grid; grid-template-columns: 1fr; gap: 18px; }
    .card { background: var(--surface); border-radius: 0; border: 1px solid var(--border); padding: 20px; box-shadow: none; }
    .right-col { position: sticky; top: 108px; }
    .card-title { font-size: 12px; font-weight: 800; color: var(--gray-500); margin: 0 0 1rem; text-transform: uppercase; letter-spacing: 0.12em; }
    .about-text { font-size: 15px; color: var(--gray-800); line-height: 1.8; margin: 0 0 1rem; }
    .skills-wrap { display: flex; flex-wrap: wrap; gap: 6px; }
    .skill-pill { background: var(--gray-100); color: var(--gray-700); font-size: 12px; font-weight: 700; padding: 7px 10px; border-radius: 0; }
    .thread-card { border: 0.5px solid #e5e7eb; border-radius: 0; padding: 1.25rem; background: white; }
    .thread-card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
    .thread-avatar { width: 40px; height: 40px; border-radius: 0; background: var(--primary-light); display: flex; align-items: center; justify-content: center; font-size: 20px; }
    .thread-name { font-weight: 600; font-size: 14px; color: #111827; }
    .thread-sub { font-size: 12px; color: #6b7280; }
    .thread-body { font-size: 15px; line-height: 1.65; color: #1f2937; margin-bottom: 14px; }
    .thread-actions { display: flex; gap: 18px; align-items: center; justify-content: space-between; color: #9ca3af; font-size: 13px; }
    .post-list { display: flex; flex-direction: column; gap: 14px; }
    .like-btn { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; border: none; background: transparent; color: var(--gray-500); cursor: pointer; font: inherit; padding: 0; }
    .like-btn:disabled { cursor: not-allowed; opacity: 0.6; }
    .like-btn.liked { color: #ef4444; }
    .heart { font-size: 16px; line-height: 1; }
    .like-count { font-weight: 700; font-size: 13px; }
    .safety-note-bottom { margin-top: 12px; padding: 10px 12px; background: #ecfdf5; border-radius: 0; border: 0.5px solid #a7f3d0; }
    .safety-note-item { font-size: 12px; color: #047857; padding: 2px 0; }
    .muted { font-size: 13px; color: var(--gray-500); line-height: 1.6; margin: 0; }
    .review-list { display: flex; flex-direction: column; gap: 12px; }
    .review { border: 1px solid var(--border); border-radius: 0; padding: 14px; background: var(--surface); }
    .review-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .review-author { font-size: 14px; font-weight: 900; color: var(--gray-900); }
    .review-score { font-size: 12px; font-weight: 900; padding: 6px 10px; border-radius: 0; background: var(--primary-light); color: var(--primary-deep); border: 1px solid rgba(96, 165, 250, 0.35); white-space: nowrap; }
    .review-meta { margin-top: 6px; font-size: 12px; color: var(--gray-500); }
    .review-text { margin-top: 10px; font-size: 14px; color: var(--gray-800); line-height: 1.7; white-space: pre-wrap; }
    .loading { color: #6b7280; font-size: 14px; }
    .not-found { text-align: center; padding: 4rem 2rem; color: #6b7280; }
    .not-found button { margin-top: 1rem; background: var(--primary); color: white; border: none; padding: 10px 20px; border-radius: 0; cursor: pointer; font-family: inherit; }

    @media(max-width: 980px) { .profile-shell { grid-template-columns: 1fr; } .right-col { position: static; } }
  `],
})
export class CompanionProfileComponent implements OnInit {
  private buddyId = signal<number | null>(null);
  buddy = computed<Buddy | undefined>(() => {
    const id = this.buddyId();
    return id ? this.buddyService.getById(id) : undefined;
  });

  buddyPosts = signal<Post[]>([]);
  postsLoading = signal(false);
  postsError = signal<string | null>(null);

  reviews = computed<Review[]>(() => {
    const id = this.buddyId();
    if (!id) return [];
    return this.reviewService.reviewsForBuddy(id);
  });

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    public buddyService: BuddyService,
    public postService: PostService,
    public auth: AuthService,
    public reviewService: ReviewService,
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.buddyId.set(Number.isFinite(id) ? id : null);
    if (Number.isFinite(id)) {
      this.reviewService.loadBuddyReviews(id);
      this.loadBuddyPosts(id);
    }
  }

  private loadBuddyPosts(buddyId: number): void {
    this.postsLoading.set(true);
    this.postsError.set(null);

    this.postService
      .fetchPostsForBuddy(buddyId)
      .pipe(finalize(() => this.postsLoading.set(false)))
      .subscribe({
        next: (list) => this.buddyPosts.set(list),
        error: () => this.postsError.set('Could not load posts.'),
      });
  }

  toggleLike(postId: number, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.auth.isLoggedIn()) return;

    this.postService.toggleLike(postId).subscribe((res) => {
      if (!res) return;
      this.buddyPosts.update(list =>
        list.map(p => (p.id === postId ? { ...p, likedByMe: res.likedByMe, likesCount: res.likesCount } : p))
      );
    });
  }
}
