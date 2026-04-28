import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './services/auth.service';

/** Functional guard — protects private pages */
const authGuard = () => {
  const auth   = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn() ? true : router.createUrlTree(['/auth']);
};

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/home/home.component').then(m => m.HomeComponent),
  },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/onboarding/onboarding.component').then(m => m.OnboardingComponent),
  },
  {
    path: 'companions',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/companions/companions.component').then(m => m.CompanionsComponent),
  },
  {
    path: 'companion/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/companion-profile/companion-profile.component').then(
        m => m.CompanionProfileComponent
      ),
  },
  {
    path: 'my-bookings',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/my-bookings/my-bookings.component').then(m => m.MyBookingsComponent),
  },
  {
    path: 'notifications',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/notifications.component').then(m => m.NotificationsComponent),
  },
  {
    path: 'me',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/me/me.component').then(m => m.MeComponent),
  },
  {
    path: 'template-form',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/template-form/template-form.component').then(m => m.TemplateFormComponent),
  },
  {
    path: 'auth',
    loadComponent: () =>
      import('./pages/auth/auth.component').then(m => m.AuthComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
