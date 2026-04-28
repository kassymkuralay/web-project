import { Component, Input, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Buddy } from '../../models';
import { InvitationService } from '../../services/invitation.service';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

const PUBLIC_LOCATIONS = [
  'Medeu Ice Rink entrance',
  'Kok-Tobe cable car station',
  'Terrenkur trail start, Gorky Park',
  'Panfilov Park central fountain',
  'Almaty Arena main entrance',
  'Central Park café terrace',
  'Green Bazaar — main gate',
];

const ACTIVITY_TYPES = [
  { value: 'outdoor',      label: 'Walk / hike' },
  { value: 'sport',        label: 'Sports & fitness' },
  { value: 'cultural',     label: 'Culture' },
  { value: 'intellectual', label: 'Languages / study' },
  { value: 'board_games',  label: 'Board games' },
];

@Component({
  selector: 'app-booking-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    @if (!auth.isLoggedIn()) {
      <div class="auth-notice">
        Log in to invite a buddy.
        <button type="button" class="auth-btn" (click)="router.navigate(['/auth'])">Log in</button>
      </div>
    }

    <form [formGroup]="form" (ngSubmit)="onSubmit()" class="booking-form">

      <!-- Date -->
      <div class="field">
        <label class="field-label">Date</label>
        <input type="date" class="field-input" formControlName="date" [min]="today" />
        @if (form.get('date')?.invalid && form.get('date')?.touched) {
          <span class="field-error">Choose a date</span>
        }
      </div>

      <!-- Time -->
      <div class="field">
        <label class="field-label">Time</label>
        <select class="field-input field-select" formControlName="time">
          <option value="09:00">09:00 — Morning</option>
          <option value="12:00">12:00 — Midday</option>
          <option value="15:00">15:00 — Afternoon</option>
          <option value="18:00">18:00 — Evening</option>
        </select>
      </div>

      <!-- Location (public only) -->
      <div class="field">
        <label class="field-label">Meeting point</label>
        <select class="field-input field-select" formControlName="location">
          @for (loc of locations; track loc) {
            <option [value]="loc">{{ loc }}</option>
          }
        </select>
        <!-- Safety Notice -->
        <div class="safety-notice">✓ Public places only — for your safety</div>
      </div>

      <!-- Activity type -->
      <div class="field">
        <label class="field-label">Activity type</label>
        <select class="field-input field-select" formControlName="activityType">
          @for (type of activityTypes; track type.value) {
            <option [value]="type.value">{{ type.label }}</option>
          }
        </select>
      </div>

      <!-- Submit -->
      <button type="submit" class="submit-btn" [disabled]="form.invalid || loading || !auth.isLoggedIn()">
        @if (loading) { Sending… } @else { Send invitation }
      </button>

      @if (inviteError) {
        <div class="invite-error">{{ inviteError }}</div>
      }
    </form>
  `,
  styles: [`
    .booking-form { display: flex; flex-direction: column; gap: 12px; }
    .field { display: flex; flex-direction: column; gap: 4px; }
    .field-label {
      font-size: 11px; font-weight: 600; color: #6b7280;
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    .field-input {
      padding: 9px 12px; border: 0.5px solid #d1d5db;
      border-radius: 8px; font-size: 13px; outline: none;
      transition: border-color 0.15s; width: 100%;
      font-family: inherit;
    }
    .field-input:focus { border-color: var(--primary); }
    .field-select { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 10px center; padding-right: 28px; }
    .field-error { font-size: 11px; color: #e11d48; }
    .safety-notice {
      background: #ecfdf5; border: 0.5px solid #a7f3d0;
      color: #047857; font-size: 11px; padding: 7px 10px;
      border-radius: 7px; margin-top: 4px;
    }
    .auth-notice {
      background: var(--primary-light);
      border: 1px solid var(--border);
      color: var(--primary-deep);
      font-size: 12px;
      padding: 10px 12px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 10px;
    }
    .auth-btn {
      background: var(--primary);
      color: white;
      border: none;
      padding: 7px 12px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
      white-space: nowrap;
    }
    .auth-btn:hover { background: var(--primary-deep); }
    .submit-btn {
      background: var(--primary); color: white; border: none;
      padding: 12px; border-radius: 9px; font-size: 14px;
      font-weight: 600; cursor: pointer; transition: background 0.15s;
      font-family: inherit;
    }
    .submit-btn:hover:not(:disabled) { background: var(--primary-deep); }
    .submit-btn:disabled { background: #d1d5db; cursor: not-allowed; }
    .invite-error { margin-top: 10px; font-size: 12px; color: var(--rose-600); font-weight: 700; }
  `],
})
export class BookingFormComponent implements OnInit {
  @Input({ required: true }) buddy!: Buddy;

  locations = PUBLIC_LOCATIONS;
  activityTypes = ACTIVITY_TYPES;
  today = new Date().toISOString().split('T')[0];
  loading = false;
  inviteError: string | null = null;

  form!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private invitationService: InvitationService,
    public router: Router,
    public auth: AuthService,
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      date:         [this.today, Validators.required],
      time:         ['09:00',   Validators.required],
      location:     [this.locations[0], Validators.required],
      activityType: [this.buddy.activityType || 'outdoor', Validators.required],
    });
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/auth']);
      return;
    }
    this.loading = true;
    this.inviteError = null;

    const { date, time, location, activityType } = this.form.value;

    this.invitationService
      .sendInvite({
        buddyId: this.buddy.id,
        activityType,
        date,
        time,
        location,
      })
      .subscribe((created) => {
        this.loading = false;
        if (!created) {
          this.inviteError = 'Could not send the invitation. Check the backend and run migrate.';
          return;
        }
        this.router.navigate(['/notifications'], { queryParams: { tab: 'sent' } });
      });
  }
}
