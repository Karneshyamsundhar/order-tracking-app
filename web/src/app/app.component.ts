import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { ServerStatusService } from './core/server-status.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  template: `
    <header class="topbar">
      <a class="brand" routerLink="/orders">Order Tracking</a>
      @if (auth.session(); as session) {
        <span class="who">{{ session.name }} ({{ session.role }})</span>
        <button type="button" class="plain" (click)="auth.logout()">Sign out</button>
      }
    </header>
    @if (server.waking()) {
      <p class="notice" role="status">
        The free demo server is waking up, which can take a minute. You can fill in the form now,
        and it will be sent as soon as the server is ready.
      </p>
    }
    <main><router-outlet /></main>
  `,
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly server = inject(ServerStatusService);

  constructor() {
    this.server.check();
  }
}
