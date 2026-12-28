import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { Session } from './models';

const STORAGE_KEY = 'order-tracking-session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly current = signal<Session | null>(readStoredSession());

  readonly session = this.current.asReadonly();
  readonly isAdmin = computed(() => this.current()?.role === 'Admin');

  /** The token, or null when signed out or expired. */
  get token(): string | null {
    const session = this.current();
    return session && !isExpired(session) ? session.token : null;
  }

  login(email: string, password: string): Observable<Session> {
    return this.start('/api/auth/login', { email, password });
  }

  register(name: string, email: string, password: string): Observable<Session> {
    return this.start('/api/auth/register', { name, email, password });
  }

  logout(): void {
    this.current.set(null);
    sessionStorage.removeItem(STORAGE_KEY);
    this.router.navigate(['/login']);
  }

  private start(url: string, body: object): Observable<Session> {
    return this.http.post<Session>(url, body).pipe(
      tap((session) => {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
        this.current.set(session);
      }),
    );
  }
}

function isExpired(session: Session): boolean {
  return !(new Date(session.expiresAt).getTime() > Date.now());
}

function readStoredSession(): Session | null {
  try {
    const session = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
    return session && !isExpired(session) ? session : null;
  } catch {
    return null;
  }
}
