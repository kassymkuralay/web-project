import { DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BookingService } from '../../services/booking.service';
import { PostService } from '../../services/post.service';
import { ProfileService } from '../../services/profile.service';

const FEED_TOPICS = [
  'public meetup only',
  'trust grows after reviews',
  'emoji identity',
  'safe city stories',
];

const UI_EMOJIS = ['🌸','🌼','🌷','🪻','🌻','💐','🍀','🌿','✨','🫧','🧋','🍓','🍒','🐼','🍋','🥑','🧁','🍯','🍵','🧸','🦋','🐣','🐶','🐱','🦊','🐨','🦁','🐸','🐧','🙂','😊','😎','🤗','🥳'];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, DatePipe],
	  template: `
	    <section class="feed-layout">
	      <aside class="left-column">
	
	        <div class="panel">
	          <div class="panel-title">Today vibe</div>
	          <div class="topic-list">
	            @for (topic of feedTopics; track topic) {
	              <div class="topic-chip"># {{ topic }}</div>
	            }
	          </div>
	        </div>

	        <div class="panel">
	          <div class="panel-title">Safety</div>
	          <div class="safety-item">
	            <strong>01</strong>
	            <span>All meetups happen in public places.</span>
	          </div>
	          <div class="safety-item">
	            <strong>02</strong>
	            <span>Trust score grows after reviews (1–100).</span>
	          </div>
	          <div class="safety-item">
	            <strong>03</strong>
	            <span>SOS must be red, visible, and operator-grade.</span>
	          </div>
	        </div>
	      </aside>

      <main class="feed-column">
        <div class="composer panel">
          <div class="composer-avatar">🧑</div>
          <input
            class="composer-field"
            type="text"
            placeholder="What's new? Write a post for the public feed."
            [disabled]="!auth.isLoggedIn()"
            [(ngModel)]="newPost"
            (keydown.enter)="createPost()"
          />
          <button
            class="primary-btn compact"
            [disabled]="!auth.isLoggedIn() || postService.posting() || !newPost.trim()"
            (click)="createPost()"
          >
            @if (postService.posting()) { Publishing… } @else { Post }
          </button>
        </div>

        @if (!auth.isLoggedIn()) {
          <div class="panel preview-note">
            <div class="panel-title">Preview mode</div>
            <p>Posts are visible to everyone, but you can post only after logging in.</p>
          </div>
        }

        @if (postError()) {
          <div class="panel"><p class="muted">{{ postError() }}</p></div>
        }

        @if (postService.loading()) {
          <div class="panel"><p class="muted">Loading posts…</p></div>
        } @else {
          @if (feedPosts().length === 0) {
            @if (auth.isLoggedIn() && postService.posts().length > 0) {
              <div class="panel"><p class="muted">No posts from other users yet.</p></div>
            } @else {
              <div class="panel"><p class="muted">No posts yet. Write the first one 🙂</p></div>
            }
          } @else {
            @for (p of feedPosts(); track p.id) {
              <article class="thread-card panel">
                <div class="thread-head">
                  <div class="thread-avatar tone-post">{{ avatarFor(p.authorName) }}</div>
                  <div class="thread-meta">
                    <div class="thread-name-row">
                      <span class="thread-name">{{ p.authorName }}</span>
                      @if (p.authorId === auth.user()?.id) {
                        <span class="verified">you</span>
                      }
                    </div>
                    <div class="thread-handle">{{ p.title }} · {{ p.createdAt | date:'d MMM, HH:mm' }}</div>
                  </div>
                </div>

                <div class="thread-body">
                  <p>{{ p.content }}</p>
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
                  <button class="open-btn" (click)="invite(p.buddyId)">Invite</button>
                </div>
              </article>
            }
          }
        }
      </main>

	      <aside class="right-column">
	        <div class="panel">
	          <div class="panel-title">Account</div>
	          @if (auth.isLoggedIn()) {
	            <div class="peek-user">
              <div class="peek-emoji">{{ accountEmoji() }}</div>
              <div>
                <div class="peek-name">{{ auth.user()?.name || 'User' }}</div>
                <div class="muted">{{ auth.user()?.email }}</div>
              </div>
            </div>
          } @else {
            <p class="muted">Log in to book meetups and see your personal activity.</p>
          }
        </div>

	        <div class="panel">
	          <div class="panel-title">Upcoming plans</div>
	          @if (bookingService.bookings().length === 0) {
	            <p class="muted">No meetups yet. You can pick someone from the feed.</p>
	          } @else {
	            @for (meeting of bookingService.bookings().slice(0, 4); track meeting.id) {
	              <div class="meeting-row">
	                <div class="meeting-emoji">{{ meeting.buddyEmoji }}</div>
	                <div>
	                  <div class="meeting-title">{{ meeting.activity }}</div>
	                  <div class="muted">{{ meeting.date }} · {{ meeting.time }} · {{ meeting.location }}</div>
	                </div>
	              </div>
	            }
	          }
	        </div>
	      </aside>
	    </section>
	  `,
  styles: [`
    .feed-layout { display: grid; grid-template-columns: 280px minmax(0, 1fr) 290px; gap: 20px; align-items: start; }
    .left-column, .right-column { display: flex; flex-direction: column; gap: 16px; }
    .feed-column { display: flex; flex-direction: column; gap: 16px; }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0;
      padding: 18px;
      box-shadow: none;
    }
    .hero-panel { background: var(--primary-light); }
    .hero-badge {
      display: inline-flex;
      padding: 6px 10px;
      border-radius: 999px;
      background: white;
      color: var(--primary);
      font-size: 11px;
      font-weight: 800;
      margin-bottom: 12px;
    }
    h1 { font-size: clamp(2rem, 4vw, 3rem); margin-bottom: 12px; line-height: 1; }
    .hero-panel p { font-size: 15px; color: var(--gray-700); }
    .hero-actions { display: flex; gap: 10px; margin-top: 18px; flex-wrap: wrap; }
    .primary-btn, .ghost-btn {
      min-height: 44px;
      padding: 0 16px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 700;
      border: none;
      cursor: pointer;
      font-family: inherit;
    }
    .primary-btn { background: #68a8f6 ; color: white; }
    .primary-btn:hover { background: #3b82f6 }
    .ghost-btn { background: white; color: var(--primary); border: 1px solid var(--border); }
    .compact { min-height: 40px; }
    .panel-title { font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 800; color: var(--gray-500); margin-bottom: 12px; }
    .topic-list { display: flex; flex-wrap: wrap; gap: 8px; }
    .topic-chip { background: var(--primary-light); color: grey; border-radius: 999px; padding: 8px 10px; font-size: 12px; font-weight: 700; }
    .composer { display: grid; grid-template-columns: auto 1fr auto; gap: 14px; align-items: center; }
    .composer-avatar {
      width: 52px;
      height: 52px;
      border-radius: 0;
      display: grid;
      place-items: center;
      font-size: 24px;
      background: var(--primary-light);
    }
    .composer-input {
      min-height: 56px;
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 10px 18px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      cursor: pointer;
      background: white;
    }
    .composer-field {
      min-height: 56px;
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 0 18px;
      font-size: 14px;
      font-weight: 600;
      color: var(--gray-900);
      outline: none;
      background: white;
    }
    .composer-field:disabled { background: var(--gray-100); color: var(--gray-400); cursor: not-allowed; }
    .composer-title { font-size: 15px; font-weight: 700; color: var(--gray-900); }
    .composer-sub, .muted { font-size: 12px; color: var(--gray-500); line-height: 1.6; }
    .thread-card { display: flex; flex-direction: column; gap: 14px; }
    .thread-head { display: flex; align-items: center; gap: 12px; }
    .thread-avatar {
      width: 48px;
      height: 48px;
      border-radius: 0;
      display: grid;
      place-items: center;
      font-size: 24px;
      flex-shrink: 0;
    }
    .tone-post { background: var(--primary-light); }
    .tone-sport { background: #dcfce7; }
    .tone-intellect { background: var(--primary-light); }
    .tone-culture { background: #fef3c7; }
    .tone-outdoor { background: #d1fae5; }
    .thread-meta { min-width: 0; flex: 1; }
    .thread-name-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .thread-name { font-size: 17px; font-weight: 800; color: var(--gray-900); }
    .verified { color: var(--accent-deep); background: var(--accent-light); padding: 4px 8px; border-radius: 999px; font-size: 11px; font-weight: 800; }
    .thread-handle { font-size: 12px; color: var(--gray-500); }
    .thread-score {
      padding: 8px 10px;
      border-radius: 999px;
      background: var(--primary);
      color: white;
      font-size: 12px;
      font-weight: 800;
    }
    .thread-body p { font-size: 15px; line-height: 1.6; color: var(--gray-800); }
    .story-box { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
    .story-pill {
      padding: 7px 10px;
      border-radius: 999px;
      background: var(--primary-light);
      color: var(--primary);
      font-size: 12px;
      font-weight: 700;
    }
    .skills-line { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; color: var(--gray-600); font-size: 12px; font-weight: 600; }
    .skills-line span::before { content: '• '; color: var(--primary); }
    .thread-actions { display: flex; align-items: center; gap: 16px; font-size: 13px; color: var(--gray-500); }
    .open-btn {
      margin-left: auto;
      border: none;
      background: white;
      color: #3b82f6;
      border-radius: 999px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      font-family: inherit;
      border : 3 ;
    }
    .open-btn:hover{background: #e5e7eb}
    .like-btn {
      border: none;
      background: transparent;
      color: var(--gray-500);
      border-radius: 0;
      padding: 0;
      font-size: 12px;
      font-weight: 800;
      cursor: pointer;
      font-family: inherit;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: auto;
    }
    .like-btn:disabled { cursor: not-allowed; opacity: 0.6; }
    .like-btn.liked { color: #ef4444; }
    .heart { font-size: 14px; line-height: 1; }
    .like-count { font-variant-numeric: tabular-nums; }
    .peek-user { display: flex; align-items: center; gap: 12px; }
    .peek-emoji, .meeting-emoji {
      width: 48px;
      height: 48px;
      border-radius: 0;
      display: grid;
      place-items: center;
      background: var(--primary-light);
      font-size: 22px;
    }
    .peek-name, .meeting-title { font-size: 15px; font-weight: 800; color: var(--gray-900); }
    .meeting-row { display: flex; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--border); }
    .meeting-row:last-child { border-bottom: none; }
    .safety-item { display: grid; grid-template-columns: 34px 1fr; gap: 10px; align-items: start; margin-top: 12px; }
    .safety-item strong {
      width: 34px;
      height: 34px;
      border-radius: 12px;
      display: grid;
      place-items: center;
      background: #60a5fa ;
      color: white;
      font-size: 11px;
    }

    @media (max-width: 1240px) {
      .feed-layout { grid-template-columns: 1fr minmax(0, 1.2fr); }
      .right-column { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, 1fr); }
    }

    @media (max-width: 900px) {
      .feed-layout { grid-template-columns: 1fr; }
      .right-column { grid-template-columns: 1fr; }
      .composer { grid-template-columns: 1fr; }
    }
  `],
})
export class HomeComponent {
  feedTopics = FEED_TOPICS;

  newPost = '';
  private _composeError = signal<string | null>(null);
  postError = computed(() => this._composeError() ?? this.postService.error());
  feedPosts = computed(() => {
    const myId = this.auth.user()?.id;
    const list = this.postService.posts();
    return myId ? list.filter(p => p.authorId !== myId) : list;
  });

  constructor(
    public postService: PostService,
    public auth: AuthService,
    public bookingService: BookingService,
    public profileService: ProfileService,
    public router: Router
  ) {}

  accountEmoji(): string {
    const fromProfile = this.profileService.profile()?.emoji?.trim();
    if (fromProfile) return fromProfile;
    const id = this.auth.user()?.id ?? 0;
    return UI_EMOJIS[Math.abs(id) % UI_EMOJIS.length] ?? '🙂';
  }

  meetingEmoji(buddyId: number): string {
    return UI_EMOJIS[Math.abs(buddyId) % UI_EMOJIS.length] ?? '🙂';
  }

  goFindBuddy(): void {
    this.router.navigate([this.auth.isLoggedIn() ? '/companions' : '/auth']);
  }

  createPost(): void {
    if (!this.auth.isLoggedIn()) {
      this._composeError.set('Log in to post.');
      return;
    }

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

  toggleLike(postId: number, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.auth.isLoggedIn()) return;
    this.postService.toggleLike(postId).subscribe();
  }

  invite(buddyId: number | null): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/auth']);
      return;
    }

    if (buddyId) {
      this.router.navigate(['/companion', buddyId]);
      return;
    }

    this.router.navigate(['/companions']);
  }

  avatarFor(authorName: string): string {
    const trimmed = (authorName ?? '').trim();
    if (!trimmed) return '📝';
    const parts = trimmed.split(/\s+/).filter(Boolean);
    const initials = parts.slice(0, 2).map(p => p[0]?.toUpperCase()).join('');
    return initials || trimmed[0].toUpperCase();
  }
}
