import { Component, computed } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from './services/auth.service';
import { InvitationService } from './services/invitation.service';
import { ProfileService } from './services/profile.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" routerLink="/">
          <span class="brand-mark">🤝</span>
          <div class="brand-copy">
            <div class="brand-name">DayBuddy.kz</div>
            <div class="brand-sub">safe social meetups in Almaty</div>
          </div>
        </a>

        <nav class="nav-links">
          <a class="nav-link" routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
            <span class="nav-icon">🏠</span>
            <span>Feed</span>
          </a>
          <a class="nav-link" routerLink="/companions" routerLinkActive="active">
            <span class="nav-icon">👥</span>
            <span>People</span>
          </a>
          <a class="nav-link" routerLink="/my-bookings" routerLinkActive="active">
            <span class="nav-icon">📅</span>
            <span>Calendar</span>
          </a>
          <a class="nav-link" routerLink="/notifications" routerLinkActive="active">
            <span class="nav-icon">🔔</span>
            <span>Notifications</span>
            @if (auth.isLoggedIn() && pendingInvites() > 0) {
              <span class="nav-pill">{{ pendingInvites() }}</span>
            }
          </a>
          <a class="nav-link" routerLink="/me" routerLinkActive="active">
            <span class="nav-icon">😊</span>
            <span>Profile</span>
          </a>
        </nav>

        <div class="topbar-actions">
          @if (auth.isLoggedIn()) {
            <a class="action-link" routerLink="/companions">Find buddy</a>
            <button class="action-ghost" (click)="auth.logout()">Log out</button>
          } @else {
            <a class="action-link" routerLink="/auth">Sign in</a>
            <a class="action-cta" routerLink="/auth" [queryParams]="{ mode: 'register' }">Join now</a>
          }
        </div>
      </header>

      <main class="page">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .app-shell { min-height: 100vh; }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 50;
      height: 74px;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
    }
    .brand { display: flex; align-items: center; gap: 10px; text-decoration: none; min-width: 0; }
    .brand-mark {
      width: 44px;
      height: 44px;
      border-radius: 14px;
      display: grid;
      place-items: center;
      background: var(--primary-light);
      font-size: 22px;
    }
    .brand-copy { min-width: 0; }
    .brand-name { font-size: 20px; font-weight: 800; color: black; line-height: 1; }
    .brand-sub { font-size: 11px; color: var(--gray-500); margin-top: 2px; }
    .nav-links { display: flex; align-items: center; gap: 6px; }
    .nav-link {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 42px;
      padding: 0 14px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 700;
      color: var(--gray-600);
      text-decoration: none;
      border: none;
    }
    .nav-pill {
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--primary);
      color: white;
      font-size: 12px;
      font-weight: 900;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
    }
    .nav-link.active { background: transparent; color: var(--primary); }
    .nav-link:hover { background: transparent; text-decoration: none; }
    .nav-icon { font-size: 16px; }
    .topbar-actions { display: flex; align-items: center; gap: 10px; }
    .action-link, .action-cta, .action-ghost {
      min-height: 42px;
      padding: 0 14px;
      border-radius: 12px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
      border: none;
      font-family: inherit;
      cursor: pointer;
    }
    .action-link { background: transparent; color: var(--primary); border: 1px solid rgba(96, 165, 250, 0.45); }
    .action-cta { background: var(--primary); color: white; border: 1px solid transparent; }
    .action-ghost { background: white; color: var(--gray-600); border: 1px solid var(--border); }
    .page { padding: 28px; }

    @media (max-width: 1080px) {
      .topbar { height: auto; padding: 16px; flex-wrap: wrap; }
      .nav-links { order: 3; width: 100%; overflow-x: auto; padding-bottom: 2px; }
      .page { padding: 18px; }
    }

    @media (max-width: 620px) {
      .brand-sub { display: none; }
      .topbar-actions { width: 100%; justify-content: flex-end; }
      .nav-link span:last-child { display: none; }
      .nav-link { padding: 0 12px; }
    }
  `],
})
export class AppComponent {
  pendingInvites = computed(() => this.invitationService.countPendingIncoming(this.profileService.profile()?.id));

  constructor(
    public auth: AuthService,
    private invitationService: InvitationService,
    private profileService: ProfileService,
  ) {}
}
