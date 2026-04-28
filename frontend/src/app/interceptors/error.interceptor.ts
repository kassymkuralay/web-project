import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Functional interceptor (Angular 18 style).
 * - 401 → logs out and redirects to /auth
 * - 500 → logs the error (in production — plug in Sentry)
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
    // If there is no token (user isn't logged in), don't kick them off the home page.
    // If there is a token, it's expired/invalid — log out and redirect to /auth.
        if (auth.isLoggedIn()) {
          auth.logout();
          router.navigate(['/auth']);
        }
      }

      if (error.status >= 500) {
    // TODO: plug in Sentry or another error tracker
        console.error('[DayBuddy] Server error:', error.message);
      }

      return throwError(() => error);
    })
  );
};
