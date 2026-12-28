import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, map, merge, of, startWith, switchMap, tap } from 'rxjs';
import { errorMessage } from '../core/api-error';
import { ORDER_STATUSES, OrderStatus, OrderSummary, PagedResult } from '../core/models';
import { OrderService } from '../core/order.service';

const PAGE_SIZE = 10;

@Component({
  standalone: true,
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink],
  template: `
    <div class="heading">
      <h1>Orders</h1>
      <a class="button" routerLink="/orders/new">New order</a>
    </div>

    <form class="filters" [formGroup]="filters">
      <div>
        <label for="search">Search</label>
        <input
          id="search"
          type="search"
          formControlName="search"
          placeholder="Order number, customer or product"
        />
      </div>
      <div>
        <label for="status">Status</label>
        <select id="status" formControlName="status">
          <option value="">All</option>
          @for (status of statuses; track status) {
            <option [value]="status">{{ status }}</option>
          }
        </select>
      </div>
    </form>

    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }
    @if (result(); as data) {
      @if (data.items.length) {
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Product</th>
                <th class="number">Qty</th>
                <th class="number">Total</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              @for (order of data.items; track order.id) {
                <tr>
                  <td><a [routerLink]="['/orders', order.id]">{{ order.orderNumber }}</a></td>
                  <td>{{ order.customerName }}</td>
                  <td>{{ order.productName }}</td>
                  <td class="number">{{ order.quantity }}</td>
                  <td class="number">{{ order.total | currency: 'INR' }}</td>
                  <td><span class="status" [attr.data-status]="order.status">{{ order.status }}</span></td>
                  <td>{{ order.createdAt | date: 'mediumDate' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <nav class="pager" aria-label="Pages">
          <button type="button" [disabled]="page() === 1" (click)="goTo(page() - 1)">Previous</button>
          <span>Page {{ page() }} of {{ pageCount() }} ({{ data.totalCount }} orders)</span>
          <button type="button" [disabled]="page() >= pageCount()" (click)="goTo(page() + 1)">Next</button>
        </nav>
      } @else {
        <p class="card">No orders match. Clear the filters or create a new order.</p>
      }
    } @else if (!error()) {
      <p>Loading orders…</p>
    }
  `,
})
export class OrderListComponent {
  private readonly orders = inject(OrderService);
  private readonly pageChanges = new Subject<number>();

  readonly statuses = ORDER_STATUSES;
  readonly page = signal(1);
  readonly error = signal('');
  readonly result = signal<PagedResult<OrderSummary> | null>(null);
  readonly pageCount = computed(() =>
    Math.max(1, Math.ceil((this.result()?.totalCount ?? 0) / PAGE_SIZE)),
  );
  readonly filters = inject(NonNullableFormBuilder).group({
    search: '',
    status: '' as OrderStatus | '',
  });

  constructor() {
    // A changed filter goes back to page 1. switchMap drops responses that arrive too late.
    merge(this.filters.valueChanges.pipe(debounceTime(300), map(() => 1)), this.pageChanges)
      .pipe(
        startWith(1),
        tap((page) => this.page.set(page)),
        switchMap((page) =>
          this.orders.search({ ...this.filters.getRawValue(), page, pageSize: PAGE_SIZE }).pipe(
            tap(() => this.error.set('')),
            catchError((error) => {
              this.error.set(errorMessage(error));
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((result) => this.result.set(result));
  }

  goTo(page: number): void {
    this.pageChanges.next(page);
  }
}
