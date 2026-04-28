import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BookingService } from '../../services/booking.service';
import { Booking } from '../../models';

type CalendarMonth = {
  key: string;
  label: string;
  year: number;
  month: number;
  emptyOffset: number[];
  days: number[];
};

@Component({
  selector: 'app-my-bookings',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="wrap">
      <div class="page-head">
        <div>
          <div class="eyebrow">meeting timeline</div>
          <h1 class="title">My Plans</h1>
        </div>
        <div class="head-note">The calendar runs month-by-month on the left; the full meetup plan opens on the right.</div>
      </div>

      @if (bookingService.pendingAlert()) {
        <div class="checkin-banner">
          <span>🔔</span>
          <div class="checkin-info">
            <strong>Check-in required</strong>
            <span>Your meetup with {{ bookingService.pendingAlert()!.buddyName }} is in progress. Confirm you are safe.</span>
          </div>
          <button class="btn-safe" (click)="resolveCheckin(true)">I'm safe</button>
          <button class="btn-help" (click)="resolveCheckin(false)">I need help</button>
        </div>
      }

      <section class="booking-layout">
        <div class="calendar-panel">
          @for (month of calendarMonths(); track month.key) {
            <div class="month-card">
              <div class="month-header">{{ month.label }}</div>
              <div class="weekdays">
                @for (dayLabel of weekDays; track dayLabel) {
                  <div class="weekday">{{ dayLabel }}</div>
                }
              </div>
              <div class="month-grid">
                @for (offset of month.emptyOffset; track $index) {
                  <div class="day empty"></div>
                }
                @for (day of month.days; track day) {
                  @if (bookingForDate(month.year, month.month, day); as booking) {
                    <button class="day bubble-day" (click)="openBooking(booking.id)">
                      <div class="bubble" [class]="statusBubbleClass(booking.status)">
                        <span class="bubble-num">{{ day }}</span>
                        <span class="bubble-emoji">{{ booking.buddyEmoji }}</span>
                      </div>
                    </button>
                  } @else {
                    <div class="day plain-day" [class.today]="isToday(month.year, month.month, day)">
                      {{ day }}
                    </div>
                  }
                }
              </div>
            </div>
          }
        </div>

        <div class="plan-panel">
          @if (selectedBooking(); as booking) {
            <div class="detail-card">
              <div class="detail-head">
                <div class="detail-emoji">{{ booking.buddyEmoji }}</div>
                <div class="detail-copy">
                  <div class="detail-title">{{ booking.activity }}</div>
                  <div class="detail-meta">{{ booking.buddyName }} · {{ booking.date }} · {{ booking.time }}</div>
                </div>
                <span class="status-badge" [class]="statusBadgeClass(booking.status)">
                  {{ statusLabel(booking.status) }}
                </span>
              </div>

              <div class="detail-block">
                <div class="block-label">Location</div>
                <div class="block-value">{{ booking.location }}</div>
              </div>

              <div class="detail-block">
                <div class="block-label">Safety note</div>
                <div class="block-value">Public place only · Check-in available · SOS available during live meetup</div>
              </div>

              <div class="detail-block">
                <div class="block-label">Trust with review system</div>
                <div class="trust-row">
                  <span class="trust-pill">trust {{ trustForBooking(booking) }}</span>
                  <div class="trust-bar"><div class="trust-fill" [style.width.%]="trustForBooking(booking)"></div></div>
                </div>
              </div>

              @if (activeBookingId() === booking.id) {
                <div class="live-card">
                  <div class="live-title">Meeting is live</div>
                  <div class="timer">{{ formatTime(meetingTimer()) }}</div>
                  <div class="live-actions">
                    <button class="end-btn" (click)="stopMeeting()">End meetup</button>
                    <button class="sos-btn" (click)="openSOS(booking)">SOS</button>
                  </div>
                </div>
              } @else {
                <div class="detail-actions">
                  @if (booking.status === 'upcoming') {
                    <button class="primary-btn" (click)="startMeeting(booking.id)">Start meetup</button>
                  }
                  @if (booking.status === 'active') {
                    <button class="primary-btn" (click)="startMeeting(booking.id)">Resume timer</button>
                    <button class="sos-btn" (click)="openSOS(booking)">SOS</button>
                  }
                </div>
              }

              @if (showReviewForm() && reviewBookingId() === booking.id) {
                <div class="review-card">
                  <div class="review-title">Rate the meetup from 1 to 100</div>
                  <div class="review-score">{{ reviewScore() }}/100</div>
                  <input
                    class="review-range"
                    type="range"
                    min="1"
                    max="100"
                    [ngModel]="reviewScore()"
                    (ngModelChange)="reviewScore.set($event)"
                  />
                  <textarea
                    class="review-textarea"
                    [ngModel]="reviewComment()"
                    (ngModelChange)="reviewComment.set($event)"
                    placeholder="How did it go?"
                  ></textarea>
                  @if (reviewMessage()) {
                    <div class="review-message">{{ reviewMessage() }}</div>
                  }
                  <div class="review-actions">
                    <button class="ghost-btn" (click)="cancelReview()">Cancel</button>
                    <button class="primary-btn compact-btn" (click)="submitReview()" [disabled]="reviewLoading()">
                      @if (reviewLoading()) { Sending... } @else { Submit review }
                    </button>
                  </div>
                </div>
              }
            </div>
          } @else {
            <div class="detail-card empty-state">
              <div class="empty-icon">📍</div>
              <div class="detail-title">Pick a date bubble in the calendar</div>
              <div class="detail-meta">The full plan opens on the right.</div>
            </div>
          }
        </div>
      </section>
    </div>

    @if (sosModal()) {
      <div class="sos-overlay">
        <div class="sos-icon">🆘</div>
        <div class="sos-title">SOS SENT</div>
        <div class="sos-subtitle">The operator has been notified. Please wait for a message.</div>
        <div class="operator-chat">
          @for (message of operatorMessages(); track message) {
            <div class="operator-line">💬 {{ message }}</div>
          }
        </div>
        <div class="sos-actions">
          <button class="safe-btn" (click)="closeSOS()">Confirm — I'm safe</button>
          <button class="danger-btn" (click)="confirmSOS()">No, I need help</button>
        </div>
      </div>
    }
  `,
  styles: [`
    .wrap { max-width: 1320px; margin: 0 auto; }
    .page-head { display: flex; align-items: end; justify-content: space-between; gap: 20px; margin-bottom: 20px; }
    .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--gray-500); font-weight: 800; margin-bottom: 8px; }
    .title { font-size: clamp(2rem, 4vw, 3rem); line-height: 1; }
    .head-note { max-width: 420px; font-size: 13px; color: var(--gray-500); }
    .checkin-banner { display: flex; align-items: center; gap: 10px; background: var(--amber-100); border: 1px solid var(--amber-500); border-radius: 16px; padding: 12px 14px; margin-bottom: 20px; flex-wrap: wrap; font-size: 13px; }
    .checkin-info { flex: 1; display: flex; flex-direction: column; gap: 2px; color: #92400e; }
	    .btn-safe, .btn-help, .primary-btn, .ghost-btn, .end-btn, .sos-btn, .safe-btn, .danger-btn {
	      border: 1px solid var(--border);
	      border-radius: 999px;
	      font-family: inherit;
	      font-weight: 700;
	      cursor: pointer;
	    }
	    .btn-safe, .safe-btn { background: var(--accent); color: white; padding: 10px 14px; border-color: transparent; }
	    .btn-help, .danger-btn, .sos-btn { background: #ef4444; color: white; padding: 10px 14px; border-color: transparent; }
	    .primary-btn { background: white; color: var(--primary); padding: 11px 16px; }
	    .primary-btn:hover { background: var(--gray-100); }
	    .ghost-btn { background: white; color: var(--primary); border: 1px solid var(--border); padding: 10px 14px; }
	    .end-btn { background: var(--gray-900); color: white; padding: 10px 14px; border-color: transparent; }
	    .compact-btn { min-width: 150px; }
    .booking-layout { display: grid; grid-template-columns: 460px minmax(0, 1fr); gap: 20px; align-items: start; }
    .calendar-panel, .plan-panel { min-width: 0; }
    .calendar-panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 18px;
      max-height: calc(100vh - 130px);
      overflow: auto;
      box-shadow: 0 16px 40px rgba(17, 24, 39, 0.06);
    }
    .month-card + .month-card { margin-top: 20px; padding-top: 20px; border-top: 1px solid var(--border); }
    .month-header { font-size: 18px; font-weight: 800; color: var(--gray-900); margin-bottom: 10px; }
    .weekdays, .month-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
    .weekday { text-align: center; font-size: 11px; color: var(--gray-500); font-weight: 700; padding-bottom: 4px; }
    .day {
      min-height: 52px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 16px;
      font-size: 13px;
    }
    .plain-day { color: var(--gray-600); }
    .plain-day.today { background: var(--primary-light); color: var(--primary); font-weight: 800; }
    .bubble-day { border: none; background: transparent; padding: 0; }
    .bubble {
      width: 46px;
      height: 46px;
      border-radius: 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: white;
      box-shadow: 0 8px 20px rgba(17, 24, 39, 0.14);
    }
    .bubble-live { background: var(--accent); }
    .bubble-upcoming { background: var(--primary); }
    .bubble-done { background: var(--gray-400); }
    .bubble-num { font-size: 10px; font-weight: 800; line-height: 1; }
    .bubble-emoji { font-size: 14px; line-height: 1; margin-top: 2px; }
    .detail-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 22px;
      box-shadow: 0 16px 40px rgba(17, 24, 39, 0.06);
      position: sticky;
      top: 94px;
    }
    .detail-head { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; flex-wrap: wrap; }
    .detail-emoji {
      width: 58px;
      height: 58px;
      border-radius: 18px;
      display: grid;
      place-items: center;
      font-size: 28px;
      background: var(--primary-light);
    }
    .detail-copy { flex: 1; min-width: 220px; }
    .detail-title { font-size: 22px; font-weight: 800; color: var(--gray-900); }
    .detail-meta { font-size: 13px; color: var(--gray-500); margin-top: 4px; }
    .status-badge { padding: 8px 12px; border-radius: 999px; font-size: 12px; font-weight: 800; }
    .status-live { background: var(--accent-light); color: var(--accent-deep); }
    .status-upcoming { background: var(--primary-light); color: var(--primary); }
    .status-done { background: var(--gray-100); color: var(--gray-600); }
    .detail-block + .detail-block { margin-top: 18px; }
    .block-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--gray-500); font-weight: 800; margin-bottom: 6px; }
    .block-value { font-size: 14px; color: var(--gray-800); line-height: 1.6; }
	    .trust-row {
	      display: flex;
	      align-items: center;
	      gap: 10px;
	      padding: 6px;
	      border: 1px solid var(--border);
	      border-radius: 999px;
	      background: white;
	    }
	    .trust-pill {
	      padding: 7px 10px;
	      border-radius: 999px;
	      background: var(--primary-light);
	      color: var(--primary-deep);
	      font-size: 12px;
	      font-weight: 800;
	      white-space: nowrap;
	    }
    .trust-bar { flex: 1; height: 10px; border-radius: 999px; background: var(--gray-100); overflow: hidden; }
    .trust-fill { height: 100%; background: var(--primary); }
    .detail-actions, .live-actions, .review-actions, .sos-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
    .live-card {
      margin-top: 18px;
      background: var(--accent-light);
      border: 1px solid var(--emerald-200);
      border-radius: 20px;
      padding: 16px;
    }
    .live-title { font-size: 14px; font-weight: 800; color: var(--accent-deep); }
    .timer { font-size: 34px; font-weight: 900; color: var(--gray-900); margin-top: 4px; }
    .review-card {
      margin-top: 18px;
      background: var(--primary-light);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 16px;
    }
    .review-title { font-size: 14px; font-weight: 800; color: var(--primary-deep); }
    .review-score { font-size: 28px; font-weight: 900; color: var(--primary); margin-top: 6px; }
    .review-range { width: 100%; margin-top: 10px; accent-color: var(--primary); }
    .review-textarea {
      width: 100%;
      min-height: 100px;
      resize: vertical;
      margin-top: 12px;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px;
      font-size: 13px;
      font-family: inherit;
    }
    .review-message { margin-top: 10px; font-size: 12px; color: var(--primary-deep); }
    .empty-state { min-height: 420px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .empty-icon { font-size: 48px; margin-bottom: 12px; }
    .sos-overlay {
      position: fixed;
      inset: 0;
      background: #ef4444;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      animation: sos-pulse 1s infinite;
      color: white;
      padding: 24px;
      text-align: center;
    }
    @keyframes sos-pulse {
      0%, 100% { background: #ef4444; }
      50% { background: #b91c1c; }
    }
    .sos-icon { font-size: 72px; line-height: 1; }
    .sos-title { font-size: 36px; font-weight: 900; margin-top: 12px; }
    .sos-subtitle { font-size: 16px; margin-top: 8px; }
    .operator-chat {
      width: min(100%, 560px);
      margin-top: 20px;
      border-top: 1px solid rgba(255,255,255,0.4);
      border-bottom: 1px solid rgba(255,255,255,0.4);
      padding: 16px 0;
    }
    .operator-line + .operator-line { margin-top: 8px; }

    @media (max-width: 1080px) {
      .page-head { flex-direction: column; align-items: flex-start; }
      .booking-layout { grid-template-columns: 1fr; }
      .calendar-panel { max-height: none; }
      .detail-card { position: static; }
    }
  `],
})
export class MyBookingsComponent {
  selectedBookingId = signal<number | null>(null);
  sosModal = signal(false);
  operatorMessages = signal<string[]>([]);
  activeBookingId = signal<number | null>(null);
  meetingTimer = signal(0);
  showReviewForm = signal(false);
  reviewBookingId = signal<number | null>(null);
  reviewScore = signal(85);
  reviewComment = signal('');
  reviewLoading = signal(false);
  reviewMessage = signal<string | null>(null);

  private today = new Date();
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private activeSosBooking: Booking | null = null;

  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  calendarMonths = computed<CalendarMonth[]>(() => {
    const start = new Date(this.today.getFullYear(), this.today.getMonth(), 1);
    return Array.from({ length: 6 }, (_, index) => {
      const current = new Date(start.getFullYear(), start.getMonth() + index, 1);
      const year = current.getFullYear();
      const month = current.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const firstDay = current.getDay();
      return {
        key: `${year}-${month}`,
        label: current.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        year,
        month,
        emptyOffset: Array.from({ length: firstDay === 0 ? 6 : firstDay - 1 }),
        days: Array.from({ length: daysInMonth }, (_, day) => day + 1),
      };
    });
  });

  selectedBooking = computed(() => {
    const selectedId = this.selectedBookingId();
    if (selectedId) {
      return this.bookingService.bookings().find(booking => booking.id === selectedId) ?? null;
    }
    return this.bookingService.bookings()[0] ?? null;
  });

  constructor(public bookingService: BookingService) {}

  bookingForDate(year: number, month: number, day: number): Booking | undefined {
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return this.bookingService.bookings().find(booking => booking.date === date);
  }

  isToday(year: number, month: number, day: number): boolean {
    return (
      year === this.today.getFullYear() &&
      month === this.today.getMonth() &&
      day === this.today.getDate()
    );
  }

  openBooking(bookingId: number): void {
    this.selectedBookingId.set(bookingId);
    this.showReviewForm.set(false);
    this.reviewMessage.set(null);
  }

  statusBubbleClass(status: Booking['status']): string {
    if (status === 'active') return 'bubble-live';
    if (status === 'upcoming') return 'bubble-upcoming';
    return 'bubble-done';
  }

  statusBadgeClass(status: Booking['status']): string {
    if (status === 'active') return 'status-live';
    if (status === 'upcoming') return 'status-upcoming';
    return 'status-done';
  }

  statusLabel(status: Booking['status']): string {
    if (status === 'active') return '● Live';
    if (status === 'upcoming') return '◌ Upcoming';
    return 'Meetup completed';
  }

  trustForBooking(booking: Booking): number {
    const match = this.bookingService.bookings().find(item => item.id === booking.id);
    return match ? Math.min(100, 70 + (booking.id % 25)) : 82;
  }

  startMeeting(bookingId: number): void {
    this.activeBookingId.set(bookingId);
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      this.meetingTimer.update(value => value + 1);
    }, 1000);

    setTimeout(() => this.notify('Meetup is live for 5 minutes'), 5 * 60 * 1000);
    setTimeout(() => this.notify('Meetup is live for 30 minutes'), 30 * 60 * 1000);
  }

  stopMeeting(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = null;
    const bookingId = this.activeBookingId();
    this.activeBookingId.set(null);
    if (bookingId) {
      this.bookingService.completeBooking(bookingId).subscribe();
      this.reviewBookingId.set(bookingId);
      this.showReviewForm.set(true);
    }
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  notify(message: string): void {
    this.reviewMessage.set(message);
  }

  resolveCheckin(safe: boolean): void {
    const alert = this.bookingService.pendingAlert();
    if (alert) this.bookingService.resolveCheckin(alert.id, safe);
  }

  openSOS(booking: Booking): void {
    this.activeSosBooking = booking;
    this.sosModal.set(true);
    this.operatorMessages.set([]);
    setTimeout(() => {
      this.operatorMessages.set([
        'Operator: Are you okay?',
        `Operator: Are you currently at: ${booking.location}?`,
      ]);
    }, 2000); // TODO: replace with WebSocket/operator chat
  }

  closeSOS(): void {
    this.sosModal.set(false);
    this.activeSosBooking = null;
    this.operatorMessages.set([]);
  }

  confirmSOS(): void {
    if (this.activeSosBooking) this.bookingService.sendSOS(this.activeSosBooking.id);
    this.closeSOS();
  }

  cancelReview(): void {
    this.showReviewForm.set(false);
    this.reviewBookingId.set(null);
    this.reviewComment.set('');
    this.reviewMessage.set(null);
  }

  submitReview(): void {
    const bookingId = this.reviewBookingId();
    if (!bookingId) return;

    this.reviewLoading.set(true);
    this.reviewMessage.set(null);

    this.bookingService.submitReview({
      bookingId,
      rating: this.reviewScore(),
      comment: this.reviewComment().trim() || 'Meetup completed.',
    }).subscribe({
      next: () => {
        this.reviewLoading.set(false);
        this.reviewMessage.set('+trust: review submitted, score updates after a 1–100 review.');
      },
      error: () => {
        this.reviewLoading.set(false);
        this.reviewMessage.set('Could not submit the review. It may already exist for this meetup.');
      },
    });
  }
}
