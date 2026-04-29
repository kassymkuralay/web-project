import { Component } from '@angular/core';
import { BuddyService } from '../../services/buddy.service';
import { BuddyCardComponent } from '../../components/buddy-card/buddy-card.component';
import { Buddy } from '../../models';

const FILTERS = [
  { value: 'all',       label: 'All' },
  { value: 'sport',     label: 'Sports' },
  { value: 'intellect', label: 'Intellectual' },
  { value: 'culture',   label: 'Culture' },
  { value: 'outdoor',   label: 'Outdoors' },
];

const PEOPLE_EMOJIS = [
  '🌸', '🌼', '🌷', '🪻', '🌻', '💐', '🍀', '🌿', '🫧', '✨',
  '🧋', '🍓', '🍒', '🐼', '🍋', '🥑', '🧁', '🍯', '🍵', '🧸',
  '🦋', '🐣', '🐶', '🐱', '🦊', '🐨', '🦁', '🐸', '🐧', '🙂',
];

@Component({
  selector: 'app-companions',
  standalone: true,
  imports: [],
  template: `
    <div class="wrap">
      <div class="hero">
        <div>
          <div class="eyebrow">people network</div>
          <h1 class="page-title">Choose people like you browse a social graph, not a sterile catalog.</h1>
        </div>
        <div class="filters">
          @for (f of filters; track f.value) {
            <button class="filter-btn"
                    [class.active]="buddyService.activeFilter() === f.value"
                    (click)="buddyService.setFilter(f.value)">
              {{ f.label }}
            </button>
          }
        </div>
      </div>

      @if (buddyService.loading()) {
        <p class="loading">Loading…</p>
      } @else if (buddyService.filtered().length === 0) {
        <p class="empty">No one in this category yet.</p>
      } @else {
        <div class="cards-grid">
          @for (buddy of buddyService.filtered(); track buddy.id) {
            <article class="person-card" (click)="openBuddy(buddy.id)">
              <div class="person-head">
                <div class="emoji">{{ emojiFor(buddy) }}</div>
                <div class="person-copy">
                  <div class="name-row">
                    <h2>{{ buddy.name }}</h2>
                    @if (buddy.isVerified) {
                      <span class="verified">verified</span>
                    }
                  </div>
                  <p>{{ buddy.role }}</p>
                </div>
              </div>

              <p class="about">{{ buddy.about }}</p>

              <div class="tag-row">
                <span class="tag">{{ buddy.location }}</span>
                <span class="tag">{{ buddy.category }}</span>
                <span class="tag">trust {{ buddy.trustScore }}</span>
              </div>

              <div class="skills-row">
                @for (skill of buddy.skills.slice(0, 3); track skill) {
                  <span>{{ skill }}</span>
                }
              </div>

              <div class="meta-row">
                <strong>{{ buddy.rating }}/100</strong>
                <span>{{ buddy.reviewsCount }} reviews</span>
                <button>View thread</button>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .wrap { max-width: 1240px; margin: 0 auto; }
    .hero {
      display: flex;
      align-items: end;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 24px;
    }
    .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--gray-500); font-weight: 800; margin-bottom: 10px; }
    .page-title { font-size: clamp(2rem, 4vw, 3.4rem); max-width: 760px; line-height: 0.97; }
    .filters { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
    .filter-btn {
      padding: 10px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 800;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--gray-700);
      cursor: pointer;
      transition: all 0.15s;
      font-family: inherit;
    }
    .filter-btn:hover { background: var(--gray-100); }
    .filter-btn.active { background: var(--primary); border-color: transparent; color: white; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(300px,1fr)); gap: 18px; }
    .person-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0;
      padding: 18px;
      box-shadow: none;
      cursor: pointer;
      transition: border-color 0.18s ease;
    }
    .person-card:hover { border-color: rgba(96, 165, 250, 0.35); }
    .person-head { display: flex; gap: 14px; align-items: center; margin-bottom: 12px; }
    .emoji {
      width: 62px;
      height: 62px;
      border-radius: 0;
      display: grid;
      place-items: center;
      background: var(--primary-light);
      border: 1px solid var(--border);
      font-size: 30px;
      flex-shrink: 0;
    }
    .person-copy h2 { font-size: 22px; margin: 0; }
    .person-copy p { color: var(--gray-600); font-size: 13px; margin-top: 4px; }
    .name-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .verified {
      padding: 4px 8px;
      border-radius: 999px;
      background: var(--accent-light);
      color: var(--accent-deep);
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .about { color: var(--gray-700); font-size: 14px; line-height: 1.7; min-height: 88px; }
    .tag-row, .skills-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
    .tag, .skills-row span {
      padding: 7px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
    }
    .tag { background: var(--primary-light); }
    .skills-row span { background: var(--gray-100); color: var(--gray-700); }
    .meta-row { display: flex; align-items: center; gap: 12px; margin-top: 16px; font-size: 13px; color: var(--gray-600); }
    .meta-row strong { color: var(--gray-900); font-size: 16px; }
    .meta-row button {
      margin-left: auto;
      border: none;
      background: var(--primary);
      color: white;
      border-radius: 999px;
      padding: 9px 14px;
      font-size: 12px;
      font-weight: 800;
      cursor: pointer;
      font-family: inherit;
    }
    .loading, .empty { color: #6b7280; font-size: 14px; }

    @media (max-width: 900px) {
      .hero { flex-direction: column; align-items: flex-start; }
      .filters { justify-content: flex-start; }
    }
  `],
})
export class CompanionsComponent {
  filters = FILTERS;
  constructor(public buddyService: BuddyService) {}

  emojiFor(buddy: Buddy): string {
    const fromProfile = (buddy.emoji ?? '').trim();
    if (fromProfile) return fromProfile;
    const idx = Math.abs(Number(buddy.id) || 0) % PEOPLE_EMOJIS.length;
    return PEOPLE_EMOJIS[idx] ?? '🙂';
  }

  openBuddy(id: number): void {
    window.location.href = `/companion/${id}`;
  }
}
