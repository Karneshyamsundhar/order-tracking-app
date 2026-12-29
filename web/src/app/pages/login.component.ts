import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <section class="card narrow">
      <h1>{{ registering() ? 'Create an account' : 'Sign in' }}</h1>
      <form [formGroup]="form" (ngSubmit)="submit()">
        @if (registering()) {
          <label for="name">Name</label>
          <input id="name" formControlName="name" autocomplete="name" />
          @if (shows('name')) {
            <p class="error">Enter at least 2 characters.</p>
          }
        }

        <label for="email">Email</label>
        <input id="email" type="email" formControlName="email" autocomplete="email" />
        @if (shows('email')) {
          <p class="error">Enter a valid email address.</p>
        }

        <label for="password">Password</label>
        <input
          id="password"
          type="password"
          formControlName="password"
          [autocomplete]="registering() ? 'new-password' : 'current-password'"
        />
        @if (shows('password')) {
          <p class="error">Enter at least 8 characters.</p>
        }

        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
        <button type="submit" [disabled]="busy()">
          {{ busy() ? 'One moment…' : registering() ? 'Create account' : 'Sign in' }}
        </button>
      </form>
      <button type="button" class="plain" (click)="toggle()">
        {{ registering() ? 'I already have an account' : 'Create an account' }}
      </button>
    </section>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly registering = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = inject(NonNullableFormBuilder).group({
    name: [{ value: '', disabled: true }, [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  toggle(): void {
    this.registering.update((value) => !value);
    this.error.set('');
    // A disabled control is left out of validation.
    this.form.controls.name[this.registering() ? 'enable' : 'disable']();
  }

  shows(name: 'name' | 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    const { name, email, password } = this.form.getRawValue();
    const request = this.registering()
      ? this.auth.register(name, email, password)
      : this.auth.login(email, password);
    request.subscribe({
      next: () =>
        this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('returnUrl') ?? '/orders'),
      error: (error) => {
        this.error.set(errorMessage(error));
        this.busy.set(false);
      },
    });
  }
}
