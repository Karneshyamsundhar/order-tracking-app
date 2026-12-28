export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Session {
  token: string;
  expiresAt: string;
  name: string;
  email: string;
  role: 'Admin' | 'User';
}

export interface OrderRequest {
  customerName: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  shippingAddress: string;
}

export interface OrderSummary {
  id: number;
  orderNumber: string;
  customerName: string;
  productName: string;
  quantity: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export interface OrderDetail extends OrderSummary {
  unitPrice: number;
  shippingAddress: string;
  updatedAt: string;
  events: { status: OrderStatus; occurredAt: string }[];
  nextStatuses: OrderStatus[];
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface OrderQuery {
  search: string;
  status: OrderStatus | '';
  page: number;
  pageSize: number;
}
