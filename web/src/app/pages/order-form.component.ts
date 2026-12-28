import { Component, OnInit, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { OrderService } from '../core/order.service';

/** Creates an order, or edits one when the route has an id. */
@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="card narrow">
      <h1>{{ id() ? 'Edit order' : 'New order' }}</h1>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label for="customerName">Customer name</label>
        <input id="customerName" formControlName="customerName" />
        @if (shows('customerName')) {
          <p class="error">Enter 2 to 100 characters.</p>
        }

        <label for="productName">Product</label>
        <input id="productName" formControlName="productName" />
        @if (shows('productName')) {
          <p class="error">Enter 2 to 150 characters.</p>
        }

        <label for="quantity">Quantity</label>
        <input id="quantity" type="number" min="1" step="1" formControlName="quantity" />
        @if (shows('quantity')) {
          <p class="error">Enter a whole number from 1 to 10,000.</p>
        }

        <label for="unitPrice">Unit price (₹)</label>
        <input id="unitPrice" type="number" min="0.01" step="0.01" formControlName="unitPrice" />
        @if (shows('unitPrice')) {
          <p class="error">Enter a price from 0.01 to 10,000,000, with at most 2 decimals.</p>
        }

        <label for="shippingAddress">Shipping address</label>
        <textarea id="shippingAddress" rows="3" formControlName="shippingAddress"></textarea>
        @if (shows('shippingAddress')) {
          <p class="error">Enter 5 to 300 characters.</p>
        }

        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
        <div class="actions">
          <button type="submit" [disabled]="busy()">{{ id() ? 'Save changes' : 'Create order' }}</button>
          <a [routerLink]="id() ? ['/orders', id()] : ['/orders']">Cancel</a>
        </div>
      </form>
    </section>
  `,
})
export class OrderFormComponent implements OnInit {
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);

  /** Bound from the route by withComponentInputBinding(). */
  readonly id = input<string>();
  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = inject(NonNullableFormBuilder).group({
    customerName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    productName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    quantity: [
      1,
      [Validators.required, Validators.min(1), Validators.max(10_000), Validators.pattern(/^\d+$/)],
    ],
    unitPrice: [
      0,
      [
        Validators.required,
        Validators.min(0.01),
        Validators.max(10_000_000),
        Validators.pattern(/^\d+(\.\d{1,2})?$/),
      ],
    ],
    shippingAddress: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(300)]],
  });

  ngOnInit(): void {
    const id = this.id();
    if (!id) {
      return;
    }
    this.busy.set(true);
    this.orders.get(Number(id)).subscribe({
      next: (order) => {
        this.form.patchValue(order);
        this.busy.set(false);
      },
      // Saving stays disabled: the form would overwrite an order it never loaded.
      error: (error) => this.error.set(errorMessage(error)),
    });
  }

  shows(name: keyof typeof this.form.controls): boolean {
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
    const id = this.id();
    const order = this.form.getRawValue();
    const request = id ? this.orders.update(Number(id), order) : this.orders.create(order);
    request.subscribe({
      next: (saved) => this.router.navigate(['/orders', saved.id]),
      error: (error) => {
        this.error.set(errorMessage(error));
        this.busy.set(false);
      },
    });
  }
}
