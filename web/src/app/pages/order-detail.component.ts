import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { OrderDetail, OrderStatus } from '../core/models';
import { OrderService } from '../core/order.service';

@Component({
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <a routerLink="/orders">Back to orders</a>
    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }
    @if (order(); as o) {
      <div class="heading">
        <h1>{{ o.orderNumber }}</h1>
        <span class="status" [attr.data-status]="o.status">{{ o.status }}</span>
      </div>

      <div class="columns">
        <section class="card">
          <h2>Details</h2>
          <dl>
            <dt>Customer</dt>
            <dd>{{ o.customerName }}</dd>
            <dt>Product</dt>
            <dd>{{ o.productName }}</dd>
            <dt>Quantity</dt>
            <dd>{{ o.quantity }} at {{ o.unitPrice | currency: 'INR' }}</dd>
            <dt>Total</dt>
            <dd>{{ o.total | currency: 'INR' }}</dd>
            <dt>Ship to</dt>
            <dd>{{ o.shippingAddress }}</dd>
          </dl>
          @if (o.status === 'Pending') {
            <a class="button" [routerLink]="['/orders', o.id, 'edit']">Edit order</a>
          }
        </section>

        <section class="card">
          <h2>Tracking</h2>
          <ol class="timeline">
            @for (event of o.events; track $index) {
              <li>
                <strong>{{ event.status }}</strong>
                <span>{{ event.occurredAt | date: 'medium' }}</span>
              </li>
            }
          </ol>
          @if (auth.isAdmin()) {
            <div class="actions">
              @for (status of o.nextStatuses; track status) {
                <button type="button" [disabled]="busy()" (click)="changeStatus(status)">
                  Mark as {{ status }}
                </button>
              }
              @if (confirmingDelete()) {
                <button type="button" class="danger" [disabled]="busy()" (click)="remove()">
                  Delete permanently
                </button>
                <button type="button" class="plain" (click)="confirmingDelete.set(false)">Keep it</button>
              } @else {
                <button type="button" class="plain" (click)="confirmingDelete.set(true)">
                  Delete order
                </button>
              }
            </div>
          }
        </section>
      </div>
    } @else if (!error()) {
      <p>Loading order…</p>
    }
  `,
})
export class OrderDetailComponent implements OnInit {
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  /** Bound from the route by withComponentInputBinding(). */
  readonly id = input.required({ transform: numberAttribute });
  readonly order = signal<OrderDetail | null>(null);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly confirmingDelete = signal(false);

  ngOnInit(): void {
    this.run(this.orders.get(this.id()), (order) => this.order.set(order));
  }

  changeStatus(status: OrderStatus): void {
    this.run(this.orders.changeStatus(this.id(), status), (order) => this.order.set(order));
  }

  remove(): void {
    this.run(this.orders.delete(this.id()), () => this.router.navigate(['/orders']));
  }

  private run<T>(request: Observable<T>, done: (value: T) => void): void {
    this.busy.set(true);
    this.error.set('');
    request.subscribe({
      next: (value) => {
        this.busy.set(false);
        done(value);
      },
      error: (error) => {
        this.busy.set(false);
        this.error.set(errorMessage(error));
      },
    });
  }
}
