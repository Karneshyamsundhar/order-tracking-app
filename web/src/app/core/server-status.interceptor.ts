import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { ServerStatusService } from './server-status.service';

/** Holds API calls back until the server is up. */
export const serverStatusInterceptor: HttpInterceptorFn = (request, next) => {
  const pending = inject(ServerStatusService).pending;
  return pending ? from(pending).pipe(switchMap(() => next(request))) : next(request);
};
