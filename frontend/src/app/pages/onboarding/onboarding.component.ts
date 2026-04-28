import { Component, signal, computed } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OnboardingGoal } from '../../models';
import { AuthService } from '../../services/auth.service';
import { ProfileService } from '../../services/profile.service';

interface GoalOption {
  value: OnboardingGoal;
  icon: string;
  label: string;
  desc: string;
}

interface InterestOption {
  icon: string;
  label: string;
}

const GOAL_OPTIONS: GoalOption[] = [
  { value: 'learn',       icon: '📖', label: 'Learn something', desc: 'Skills, languages, crafts' },
  { value: 'deep_talk',   icon: '💬', label: 'Deep talk',        desc: 'Ideas, philosophy, life' },
  { value: 'just_walk',   icon: '🚶', label: 'Just walk',        desc: 'Fresh air, no agenda' },
  { value: 'event_buddy', icon: '🎭', label: 'Event buddy',      desc: 'Concerts, exhibitions' },
];

const INTEREST_OPTIONS: InterestOption[] = [
  { icon: '🏔️', label: 'Hiking' },   { icon: '📚', label: 'Books' },
  { icon: '🎸', label: 'Music' },    { icon: '🍜', label: 'Food' },
  { icon: '♟️', label: 'Chess' },    { icon: '🎨', label: 'Art' },
  { icon: '🚴', label: 'Cycling' },  { icon: '🌍', label: 'Languages' },
];

const CATEGORY_OPTIONS = [
  { value: 'sport',     label: 'Sports' },
  { value: 'intellect', label: 'Intellectual' },
  { value: 'culture',   label: 'Culture' },
  { value: 'outdoor',   label: 'Outdoors' },
] as const;

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="onboard-page">
      <div class="onboard-card">

        <!-- Step progress -->
        <div class="steps">
          @for (s of [1,2,3]; track s) {
            <div class="step-dot" [class.active]="currentStep() === s" [class.done]="currentStep() > s"></div>
          }
        </div>

        <!-- STEP 1: Goal -->
        @if (currentStep() === 1) {
          <h2 class="ob-title">What are you looking for?</h2>
          <p class="ob-sub">This helps us find your perfect activity companion.</p>
          <div class="options-grid">
            @for (opt of goalOptions; track opt.value) {
              <div class="option" [class.selected]="selectedGoal() === opt.value"
                   (click)="selectGoal(opt.value)">
                <div class="option-icon">{{ opt.icon }}</div>
                <div class="option-label">{{ opt.label }}</div>
                <div class="option-desc">{{ opt.desc }}</div>
              </div>
            }
          </div>
          <button class="ob-btn" [disabled]="!selectedGoal()" (click)="nextStep()">
            Continue →
          </button>
        }

        <!-- STEP 2: Profile form -->
        @if (currentStep() === 2) {
          <h2 class="ob-title">Tell us about yourself</h2>
          <p class="ob-sub">Just a few details to create your buddy profile.</p>
          <form [formGroup]="profileForm" class="ob-form">
            <input class="ob-input" formControlName="name" placeholder="Your name" />
            <input class="ob-input" formControlName="age" placeholder="Age" type="number" />
            <input class="ob-input" formControlName="district" placeholder="District in Almaty (e.g. Medeu)" />
            <select class="ob-input" formControlName="category">
              <option value="" disabled>Select category</option>
              @for (opt of categoryOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </form>
          <button class="ob-btn" [disabled]="profileForm.invalid" (click)="nextStep()">
            Continue →
          </button>
        }

        <!-- STEP 3: Interests -->
        @if (currentStep() === 3) {
          <h2 class="ob-title">Your interests</h2>
          <p class="ob-sub">Pick everything that excites you — the more you choose, the better your matches.</p>
          <div class="interests-grid">
            @for (int of interestOptions; track int.label) {
              <div class="interest" [class.selected]="selectedInterests().has(int.label)"
                   (click)="toggleInterest(int.label)">
                <span class="int-icon">{{ int.icon }}</span>
                <span class="int-label">{{ int.label }}</span>
              </div>
            }
          </div>
          @if (saveError()) {
            <p class="ob-sub" style="color:#e11d48; font-weight:700; margin-top: 0.25rem;">{{ saveError() }}</p>
          }
          <button class="ob-btn" [disabled]="profileService.saving()" (click)="finish()">
            @if (profileService.saving()) { Saving… } @else { Get my buddy matches → }
          </button>
        }

      </div>
    </div>
  `,
  styles: [`
    .onboard-page { min-height: 80vh; display: flex; align-items: center; justify-content: center; padding: 2rem 1rem; background: var(--bg); }
    .onboard-card { background: var(--surface); border-radius: 20px; border: 1px solid var(--border); padding: 2rem; max-width: 520px; width: 100%; }

    .steps { display: flex; gap: 6px; margin-bottom: 2rem; }
    .step-dot { height: 4px; border-radius: 2px; flex: 1; background: #e5e7eb; transition: background 0.3s; }
    .step-dot.done   { background: rgba(96, 165, 250, 0.55); }
    .step-dot.active { background: var(--primary); }

    .ob-title { font-size: 22px; font-weight: 700; color: #111827; margin-bottom: 0.5rem; }
    .ob-sub   { font-size: 14px; color: #6b7280; margin-bottom: 1.5rem; line-height: 1.6; }

    .options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 1.5rem; }
    .option {
      border: 1.5px solid #e5e7eb; border-radius: 12px; padding: 1rem;
      cursor: pointer; transition: all 0.2s; text-align: center;
    }
    .option:hover  { border-color: rgba(96, 165, 250, 0.55); background: var(--primary-light); }
    .option.selected { border-color: var(--primary); background: var(--primary-light); }
    .option-icon  { font-size: 28px; margin-bottom: 6px; }
    .option-label { font-size: 13px; font-weight: 600; color: #1f2937; }
    .option-desc  { font-size: 11px; color: #6b7280; margin-top: 2px; }

    .ob-form { display: flex; flex-direction: column; gap: 10px; margin-bottom: 1.5rem; }
    .ob-input {
      padding: 11px 14px; border: 0.5px solid #d1d5db; border-radius: 9px;
      font-size: 14px; font-family: inherit; outline: none; transition: border-color 0.15s;
    }
    .ob-input:focus { border-color: var(--primary); }

    .interests-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 8px; margin-bottom: 1.5rem; }
    .interest {
      border: 1.5px solid #e5e7eb; border-radius: 10px; padding: 0.75rem 0.5rem;
      cursor: pointer; text-align: center; transition: all 0.2s;
    }
    .interest:hover    { border-color: rgba(96, 165, 250, 0.55); background: var(--primary-light); }
    .interest.selected { border-color: var(--primary); background: var(--primary-light); }
    .int-icon  { display: block; font-size: 22px; margin-bottom: 4px; }
    .int-label { font-size: 11px; font-weight: 500; color: #374151; }

    .ob-btn {
      width: 100%; background: var(--primary); color: white; border: none;
      padding: 13px; border-radius: 10px; font-size: 15px; font-weight: 600;
      cursor: pointer; transition: background 0.15s; font-family: inherit;
    }
    .ob-btn:hover:not(:disabled) { background: var(--primary-deep); }
    .ob-btn:disabled { background: #d1d5db; cursor: not-allowed; }
  `],
})
export class OnboardingComponent {
  // ── Signals (Angular 18) ───────────────────────────────────────────────────
  currentStep       = signal(1);
  selectedGoal      = signal<OnboardingGoal | null>(null);
  selectedInterests = signal<Set<string>>(new Set());
  saveError         = signal<string | null>(null);

  goalOptions     = GOAL_OPTIONS;
  interestOptions = INTEREST_OPTIONS;
  categoryOptions = CATEGORY_OPTIONS;

  profileForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private auth: AuthService,
    public profileService: ProfileService,
  ) {
    this.profileForm = this.fb.group({
      name:     ['', Validators.required],
      age:      ['', [Validators.required, Validators.min(16), Validators.max(100)]],
      district: ['', Validators.required],
      category: ['', Validators.required],
    });
  }

  selectGoal(goal: OnboardingGoal): void {
    this.selectedGoal.set(goal);
  }

  toggleInterest(label: string): void {
    this.selectedInterests.update(set => {
      const next = new Set(set);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  }

  nextStep(): void {
    this.currentStep.update(s => s + 1);
  }

  finish(): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/auth']);
      return;
    }

    if (this.profileForm.invalid) {
      this.currentStep.set(2);
      return;
    }

    this.saveError.set(null);
    const { name, age, district, category } = this.profileForm.value;
    const interests = Array.from(this.selectedInterests());

    const rawAge = String(age ?? '').trim();
    const parsedAge = rawAge ? Number(rawAge) : null;
    const nextAge = parsedAge !== null && Number.isFinite(parsedAge) ? parsedAge : null;

    this.profileService
      .saveProfile({
        name,
        age: nextAge,
        location: district,
        category,
        skills: interests,
      })
      .subscribe((saved) => {
        if (!saved) {
      this.saveError.set('Could not save your profile. Check the backend and run migrate.');
          return;
        }
        this.router.navigate(['/companions']);
      });
  }
}
