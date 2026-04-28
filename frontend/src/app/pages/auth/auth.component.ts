import { Component, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="auth-page">
        <div class="auth-card">

        <div class="auth-logo">DayBuddy.kz</div>
        <p class="auth-tagline">Find a buddy for a day. No romance.</p>

        <!-- Tabs -->
        <div class="auth-tabs">
          <button class="auth-tab" [class.active]="mode() === 'login'"    (click)="mode.set('login')">Log in</button>
          <button class="auth-tab" [class.active]="mode() === 'register'" (click)="mode.set('register')">Sign up</button>
        </div>

        <!-- Login form -->
        @if (mode() === 'login') {
          <form [formGroup]="loginForm" (ngSubmit)="onLogin()" class="auth-form">
            <input class="auth-input" type="email"    formControlName="email"    placeholder="Email" />
            <input class="auth-input" type="password" formControlName="password" placeholder="Password" />
            @if (error()) { <p class="auth-error">{{ error() }}</p> }
            <button type="submit" class="auth-submit" [disabled]="loginForm.invalid || loading()">
              @if (loading()) { Logging in… } @else { Log in }
            </button>
          </form>
        }

        <!-- Register form -->
        @if (mode() === 'register') {
          <form [formGroup]="registerForm" (ngSubmit)="onRegister()" class="auth-form">
            <div class="auth-row">
              <input class="auth-input" formControlName="firstName" placeholder="First name" />
              <input class="auth-input" formControlName="lastName"  placeholder="Last name" />
            </div>
            <input class="auth-input" type="email"    formControlName="email"    placeholder="Email" />
            <input class="auth-input" type="password" formControlName="password" placeholder="Password (min. 8 characters)" />
            <div class="auth-notice">✓ By signing up, you agree to our safety rules and community standards</div>
            @if (error()) { <p class="auth-error">{{ error() }}</p> }
            <button type="submit" class="auth-submit" [disabled]="registerForm.invalid || loading()">
              @if (loading()) { Creating account… } @else { Create account }
            </button>
          </form>
        }

      </div>
    </div>
  `,
  styles: [`
    .auth-page { min-height: 80vh; display: flex; align-items: center; justify-content: center; padding: 2rem 1rem; background: var(--bg); }
    .auth-card { background: var(--surface); border-radius: 20px; border: 1px solid var(--border); padding: 2rem; max-width: 400px; width: 100%; }
    .auth-logo { font-size: 24px; font-weight: 700; color: var(--primary); text-align: center; }
    .auth-tagline { font-size: 13px; color: #6b7280; text-align: center; margin: 4px 0 1.5rem; }
    .auth-tabs { display: flex; background: var(--gray-100); border-radius: 9px; padding: 3px; margin-bottom: 1.5rem; }
    .auth-tab { flex: 1; padding: 7px; text-align: center; font-size: 13px; font-weight: 500; cursor: pointer; border-radius: 7px; color: #6b7280; background: none; border: none; transition: all 0.15s; font-family: inherit; }
    .auth-tab.active { background: var(--surface); color: #111827; }
    .auth-form { display: flex; flex-direction: column; gap: 10px; }
    .auth-row { display: flex; gap: 8px; }
    .auth-input { width: 100%; padding: 11px 14px; border: 0.5px solid #d1d5db; border-radius: 9px; font-size: 14px; font-family: inherit; outline: none; transition: border-color 0.15s; }
    .auth-input:focus { border-color: var(--primary); }
    .auth-notice { background: #ecfdf5; border: 0.5px solid #a7f3d0; color: #047857; font-size: 11px; padding: 8px 10px; border-radius: 7px; }
    .auth-error  { font-size: 12px; color: #e11d48; margin: 0; }
    .auth-submit { background: var(--primary); color: white; border: none; padding: 12px; border-radius: 9px; font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.15s; }
    .auth-submit:hover:not(:disabled) { background: var(--primary-deep); }
    .auth-submit:disabled { background: #d1d5db; cursor: not-allowed; }
  `],
})
export class AuthComponent {
  mode    = signal<'login' | 'register'>('login');
  loading = signal(false);
  error   = signal<string | null>(null);

  loginForm: FormGroup;
  registerForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    this.loginForm = this.fb.group({
      email:    ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });

    this.registerForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName:  ['', Validators.required],
      email:     ['', [Validators.required, Validators.email]],
      password:  ['', [Validators.required, Validators.minLength(8)]],
    });

    this.route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const mode = params.get('mode');
        if (mode === 'register') this.mode.set('register');
        if (mode === 'login') this.mode.set('login');
      });
  }

  onLogin(): void {
    if (this.loginForm.invalid) return;
    this.loading.set(true);
    this.error.set(null);

    this.auth.login(this.loginForm.value).subscribe({
      next: () => this.router.navigate(['/']),
      error: (e) => {
        this.error.set(e.status === 401 ? 'Incorrect email or password.' : 'Something went wrong. Please try again.');
        this.loading.set(false);
      },
    });
  }

  onRegister(): void {
    if (this.registerForm.invalid) return;
    this.loading.set(true);
    this.error.set(null);

    this.auth.register(this.registerForm.value).subscribe({
      next: () => this.router.navigate(['/onboarding']),
      error: (e: HttpErrorResponse) => {
        this.error.set(this.extractRegisterError(e));
        this.loading.set(false);
      },
    });
  }

  private extractRegisterError(error: HttpErrorResponse): string {
    const payload = error.error;

    if (payload?.email?.[0]) {
      const emailError = String(payload.email[0]).toLowerCase();
      if (emailError.includes('already exists')) {
        return 'This email is already registered. Try logging in instead.';
      }
      return `Email: ${payload.email[0]}`;
    }

    if (payload?.password?.[0]) {
      return `Password: ${payload.password[0]}`;
    }

    if (payload?.detail) {
      return String(payload.detail);
    }

    return 'Could not sign up. Please try another email or password.';
  }
}
