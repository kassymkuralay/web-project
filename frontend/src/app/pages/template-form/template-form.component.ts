import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

type TemplateProfile = {
  firstName: string;
  lastName: string;
  city: string;
  bio: string;
};

const STORAGE_KEY = 'daybuddy_template_profile';

@Component({
  selector: 'app-template-form',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="wrap">
      <h1 class="title">Template-driven form</h1>
      <p class="muted">
        This page exists to demonstrate <code>ngModel</code> (4+ inputs) for the course rubric.
      </p>

      <div class="card">
        <form #f="ngForm" (ngSubmit)="save()" class="form">
          <div class="row">
            <div class="field">
              <label class="label">First name</label>
              <input class="input"
                     name="firstName"
                     [(ngModel)]="model.firstName"
                     required />
            </div>
            <div class="field">
              <label class="label">Last name</label>
              <input class="input"
                     name="lastName"
                     [(ngModel)]="model.lastName"
                     required />
            </div>
          </div>

          <div class="field">
            <label class="label">City</label>
            <input class="input"
                   name="city"
                   [(ngModel)]="model.city"
                   required />
          </div>

          <div class="field">
            <label class="label">Bio</label>
            <textarea class="input textarea"
                      name="bio"
                      [(ngModel)]="model.bio"
                      rows="4"
                      required></textarea>
          </div>

          <div class="actions">
            <button class="btn primary" type="submit" [disabled]="f.invalid">Save</button>
            <a class="btn secondary" routerLink="/me">Back to profile</a>
          </div>

          @if (saved()) {
            <div class="notice">Saved to localStorage.</div>
          }
        </form>
      </div>
    </div>
  `,
  styles: [`
    .wrap { max-width: 760px; margin: 0 auto; padding: 2rem 1.5rem; }
    .title { font-size: 22px; font-weight: 800; color: #111827; margin: 0 0 6px; }
    .muted { color: #6b7280; font-size: 13px; margin: 0 0 1.25rem; line-height: 1.6; }
    code { background: #f3f4f6; padding: 1px 6px; border-radius: 6px; font-size: 12px; }

    .card { background: white; border-radius: 16px; border: 0.5px solid #e5e7eb; padding: 1.25rem; }
    .form { display: flex; flex-direction: column; gap: 12px; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .field { display: flex; flex-direction: column; gap: 5px; }
    .label { font-size: 11px; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; }
    .input {
      padding: 10px 12px;
      border: 0.5px solid #d1d5db;
      border-radius: 10px;
      font-size: 14px;
      font-family: inherit;
      outline: none;
      transition: border-color 0.15s;
    }
    .input:focus { border-color: var(--primary); }
    .textarea { resize: vertical; }

    .actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 4px; }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 12px; border-radius: 10px; font-size: 13px; font-weight: 700; cursor: pointer; text-decoration: none; border: none; font-family: inherit; }
    .primary { background: var(--primary); color: white; }
    .primary:hover:not(:disabled) { background: var(--primary-deep); }
    .secondary { background: var(--primary-light); color: var(--primary-deep); border: 1px solid var(--border); }
    .secondary:hover { background: #dbeafe; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }

    .notice { margin-top: 10px; background: #ecfdf5; border: 0.5px solid #a7f3d0; color: #047857; font-size: 12px; padding: 8px 10px; border-radius: 10px; }

    @media (max-width: 640px) {
      .row { grid-template-columns: 1fr; }
    }
  `],
})
export class TemplateFormComponent {
  saved = signal(false);

  model: TemplateProfile = {
    firstName: '',
    lastName: '',
    city: '',
    bio: '',
  };

  constructor(private auth: AuthService) {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        this.model = JSON.parse(raw) as TemplateProfile;
      } catch {
        // ignore
      }
    } else {
      const name = (this.auth.user()?.name ?? '').trim();
      const parts = name.split(/\s+/).filter(Boolean);
      this.model.firstName = parts[0] ?? '';
      this.model.lastName = parts.slice(1).join(' ');
    }
  }

  save(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.model));
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 1500);
  }
}
