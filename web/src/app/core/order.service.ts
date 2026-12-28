import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  OrderDetail,
  OrderQuery,
  OrderRequest,
  OrderStatus,
  OrderSummary,
  PagedResult,
} from './models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/orders';

  search(query: OrderQuery): Observable<PagedResult<OrderSummary>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.search.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.status) {
      params = params.set('status', query.status);
    }
    return this.http.get<PagedResult<OrderSummary>>(this.url, { params });
  }

  get(id: number): Observable<OrderDetail> {
    return this.http.get<OrderDetail>(`${this.url}/${id}`);
  }

  create(order: OrderRequest): Observable<OrderDetail> {
    return this.http.post<OrderDetail>(this.url, order);
  }

  update(id: number, order: OrderRequest): Observable<OrderDetail> {
    return this.http.put<OrderDetail>(`${this.url}/${id}`, order);
  }

  changeStatus(id: number, status: OrderStatus): Observable<OrderDetail> {
    return this.http.patch<OrderDetail>(`${this.url}/${id}/status`, { status });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
