import { DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BookingService } from '../services/booking.service';
import { InvitationService } from '../services/invitation.service';
import { LikeNotificationService } from '../services/like-notification.service';
import { ProfileService } from '../services/profile.service';
import { Invitation, LikeNotification } from '../models';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="wrap">
      <div class="head">
        <div>
          <div class="eyebrow">notifications</div>
          <h1>Notifications</h1>
          <p class="muted">Meetup invitations and updates.</p>
        </div>
        <a class="ghost-btn" routerLink="/my-bookings">Open calendar</a>
      </div>

      <div class="tabs">
        <button class="tab" [class.active]="tab() === 'incoming'" (click)="tab.set('incoming')">
          Incoming
          @if (pendingIncoming() > 0) { <span class="pill">{{ pendingIncoming() }}</span> }
        </button>
        <button class="tab" [class.active]="tab() === 'sent'" (click)="tab.set('sent')">Sent</button>
        <button class="tab" [class.active]="tab() === 'likes'" (click)="tab.set('likes')">Likes</button>
      </div>

      @if (tab() === 'likes') {
        @if (likeNotifications.loading()) {
          <div class="panel"><p class="muted">Loading…</p></div>
        } @else {
          @if (likeNotifications.error()) {
            <div class="panel"><p class="muted">{{ likeNotifications.error() }}</p></div>
          }
          @if (likeList().length === 0) {
            <div class="panel"><p class="muted">No notifications yet.</p></div>
          } @else {
            <div class="list">
              @for (n of likeList(); track n.id) {
                <article class="card">
                  <div class="row">
                    <div class="emoji">{{ n.fromBuddy?.emoji ?? '💗' }}</div>
                    <div class="copy">
                      <div class="title">
                        <strong>{{ n.fromBuddy?.name ?? 'Someone' }}</strong> liked your post
                      </div>
                      <div class="meta">{{ n.createdAt | date:'d MMM, HH:mm' }}</div>
                    </div>
                    <span class="like-heart" aria-label="Liked">♥</span>
                  </div>
                </article>
              }
            </div>
          }
        }
      } @else {
        @if (invitationService.loading()) {
          <div class="panel"><p class="muted">Loading…</p></div>
        } @else {
          @if (invitationService.error()) {
            <div class="panel"><p class="muted">{{ invitationService.error() }}</p></div>
          }

          @if (activeList().length === 0) {
            <div class="panel"><p class="muted">No notifications yet.</p></div>
          } @else {
            <div class="list">
              @for (inv of activeList(); track inv.id) {
                <article class="card">
                  <div class="row">
                    <div class="emoji">{{ (tab() === 'incoming' ? inv.fromBuddy?.emoji : inv.toBuddy?.emoji) ?? '📩' }}</div>
                    <div class="copy">
                      <div class="title">
                        @if (tab() === 'incoming') {
                          <strong>{{ inv.fromBuddy?.name ?? 'Someone' }}</strong> invited you
                        } @else {
                          You invited <strong>{{ inv.toBuddy?.name ?? 'someone' }}</strong>
                        }
                      </div>
                      <div class="meta">
                        {{ label(inv) }} · {{ inv.date }} · {{ inv.time }} · {{ inv.location }}
                      </div>
                    </div>
                    <span class="status" [class.pending]="inv.status === 'pending'" [class.accepted]="inv.status === 'accepted'" [class.declined]="inv.status === 'declined'">
                      {{ statusLabel(inv.status) }}
                    </span>
                  </div>

                  @if (inv.status === 'pending' && tab() === 'incoming') {
                    <div class="actions">
                      <button class="primary-btn" type="button" (click)="accept(inv)">Accept</button>
                      <button class="danger-btn" type="button" (click)="decline(inv)">Decline</button>
                    </div>
                  }

                  @if (inv.status === 'declined' && inv.declineReason) {
                    <div class="reason">Reason: {{ inv.declineReason }}</div>
                  }
                </article>
              }
            </div>
          }
        }
      }
    </div>
  `,
  styles: [`
    .wrap { max-width: 920px; margin: 0 auto; padding: 2rem 1.5rem; }
    .head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; }
    .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--gray-500); font-weight: 800; margin-bottom: 8px; }
    h1 { font-size: clamp(1.6rem, 3.2vw, 2.4rem); line-height: 1.05; margin: 0; }
    .muted { color: var(--gray-500); font-size: 13px; margin: 8px 0 0; line-height: 1.6; }
    .ghost-btn { min-height: 42px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--gray-700); font-weight: 800; font-size: 13px; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
    .ghost-btn:hover { background: var(--gray-100); }

    .tabs { display: flex; gap: 10px; flex-wrap: wrap; margin: 10px 0 18px; }
    .tab { border: 1px solid var(--border); background: var(--surface); color: var(--gray-700); padding: 10px 14px; border-radius: 999px; font-size: 13px; font-weight: 800; cursor: pointer; font-family: inherit; display: inline-flex; align-items: center; gap: 8px; }
    .tab.active { background: var(--primary-light); color: var(--primary-deep); border-color: rgba(96, 165, 250, 0.35); }
    .pill { background: var(--primary); color: white; padding: 2px 8px; border-radius: 999px; font-size: 12px; }

    .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 0; padding: 16px; box-shadow: none; }
    .list { display: flex; flex-direction: column; gap: 12px; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 0; padding: 16px; box-shadow: none; }
    .row { display: flex; gap: 12px; align-items: center; }
    .emoji { width: 52px; height: 52px; border-radius: 16px; background: var(--primary-light); border: 1px solid var(--border); display: grid; place-items: center; font-size: 24px; flex-shrink: 0; }
    .copy { flex: 1; min-width: 0; }
    .title { font-size: 14px; color: var(--gray-900); line-height: 1.4; }
    .title strong { font-weight: 900; }
    .meta { font-size: 12px; color: var(--gray-500); margin-top: 4px; }
    .status { font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em; padding: 6px 10px; border-radius: 999px; border: 1px solid var(--border); color: var(--gray-700); white-space: nowrap; }
    .status.pending { background: var(--primary-light); color: var(--primary-deep); border-color: rgba(96, 165, 250, 0.35); }
    .status.accepted { background: var(--accent-light); color: var(--accent-deep); border-color: var(--emerald-200); }
    .status.declined { background: var(--rose-100); color: var(--rose-600); border-color: rgba(244, 63, 94, 0.35); }
    .like-heart { font-size: 18px; line-height: 1; color: #ef4444; font-weight: 900; }

    .actions { display: flex; gap: 10px; margin-top: 12px; }
    .primary-btn, .danger-btn { border: none; border-radius: 999px; padding: 10px 14px; font-size: 13px; font-weight: 800; cursor: pointer; font-family: inherit; }
    .primary-btn { background: var(--primary); color: white; }
    .primary-btn:hover { background: var(--primary-deep); }
    .danger-btn { background: var(--rose-500); color: white; }
    .danger-btn:hover { background: var(--rose-600); }
    .reason { margin-top: 10px; font-size: 12px; color: var(--gray-600); }
  `],
})
export class NotificationsComponent {
  tab = signal<'incoming' | 'sent' | 'likes'>('incoming');

  myBuddyId = computed(() => this.profileService.profile()?.id ?? null);

  incoming = computed(() => {
    const myId = this.myBuddyId();
    if (!myId) return [] as Invitation[];
    return this.invitationService.invitations().filter(i => i.toBuddy?.id === myId);
  });

  sent = computed(() => {
    const myId = this.myBuddyId();
    if (!myId) return [] as Invitation[];
    return this.invitationService.invitations().filter(i => i.fromBuddy?.id === myId);
  });

  pendingIncoming = computed(() => this.incoming().filter(i => i.status === 'pending').length);

  activeList = computed(() => (this.tab() === 'incoming' ? this.incoming() : this.sent()));
  likeList = computed(() => this.likeNotifications.items());

  constructor(
    public invitationService: InvitationService,
    public likeNotifications: LikeNotificationService,
    public bookingService: BookingService,
    public profileService: ProfileService,
    private route: ActivatedRoute,
  ) {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const tab = params.get('tab');
        if (tab === 'sent' || tab === 'incoming' || tab === 'likes') this.tab.set(tab);
      });
  }

  statusLabel(status: Invitation['status']): string {
    if (status === 'pending') return 'Pending';
    if (status === 'accepted') return 'Accepted';
    if (status === 'declined') return 'Declined';
    return 'Cancelled';
  }

  label(inv: Invitation): string {
    return inv.activityType;
  }

  accept(inv: Invitation): void {
    this.invitationService.respond(inv.id, 'accept').subscribe((updated) => {
      if (updated) this.bookingService.refreshBookings();
    });
  }

  decline(inv: Invitation): void {
    const reason = window.prompt('Why are you declining? (optional)') ?? '';
    this.invitationService.respond(inv.id, 'decline', reason).subscribe();
  }
}
