import { NgClass } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { Buddy } from '../../models';

@Component({
  selector: 'app-buddy-card',
  standalone: true,
  imports: [NgClass],
  template: `
    <div class="buddy-card" (click)="goToProfile()">

      <!-- Cover -->
      <div class="card-cover" [ngClass]="buddy.category">
        <span class="card-emoji">{{ buddy.emoji }}</span>
        <div class="card-badges">
          @if (buddy.isVerified) {
            <span class="badge badge-verified">✓ Verified</span>
          }
          <span class="badge badge-category">{{ buddy.category }}</span>
        </div>
      </div>

      <!-- Content -->
      <div class="card-body">
        <p class="card-name">{{ buddy.name }}</p>
        <p class="card-role">{{ buddy.role }}</p>

        <!-- Skills -->
        <div class="card-tags">
          @for (skill of buddy.skills.slice(0, 3); track skill) {
            <span class="tag">{{ skill }}</span>
          }
        </div>

        <!-- Footer -->
        <div class="card-footer">
          <div class="trust-row">
            <div class="trust-bar-bg">
              <div class="trust-bar-fill" [style.width.%]="buddy.trustScore"></div>
            </div>
            <span class="trust-text">Trust {{ buddy.trustScore }}</span>
          </div>

          <button class="view-btn" (click)="goToProfile(); $event.stopPropagation()">
            View profile →
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .buddy-card {
      background: var(--surface);
      border-radius: 16px;
      border: 1px solid var(--border);
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s;
    }
    .buddy-card:hover {
      border-color: rgba(96, 165, 250, 0.35);
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(17, 24, 39, 0.08);
    }
    .card-cover {
      height: 160px;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .card-cover.sport    { background: #dbeafe; }
    .card-cover.culture  { background: var(--primary-light); }
    .card-cover.intellect{ background: #bfdbfe; }
    .card-cover.outdoor  { background: #dbeafe; }

    .card-emoji { font-size: 52px; }
    .card-badges { position: absolute; top: 10px; right: 10px; display: flex; gap: 4px; }
    .badge { font-size: 10px; font-weight: 600; padding: 3px 7px; border-radius: 6px; }
    .badge-verified  { background: var(--accent); color: white; }
    .badge-category  { background: rgba(0,0,0,0.45); color: white; }

    .card-body { padding: 14px; }
    .card-name { font-weight: 600; font-size: 15px; color: #111827; margin: 0 0 2px; }
    .card-role { font-size: 12px; color: #6b7280; margin: 0 0 10px; }

    .card-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }
    .tag { background: #f3f4f6; color: #4b5563; font-size: 11px; padding: 2px 8px; border-radius: 5px; }

    .card-footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .trust-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
    .trust-bar-bg { width: 80px; height: 4px; background: #e5e7eb; border-radius: 2px; }
    .trust-bar-fill { height: 4px; background: #10b981; border-radius: 2px; }
    .trust-text { font-size: 13px; font-weight: 600; color: #111827; }

    .view-btn {
      background: var(--primary);
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.15s;
    }
    .view-btn:hover { background: var(--primary-deep); }
  `],
})
export class BuddyCardComponent {
  @Input({ required: true }) buddy!: Buddy;

  constructor(private router: Router) {}

  goToProfile(): void {
    this.router.navigate(['/companion', this.buddy.id]);
  }
}
