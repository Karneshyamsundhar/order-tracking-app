import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Sends signed-out visitors to the sign-in page, then back to where they were going. */
export const authGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).token !== null ||
  inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
