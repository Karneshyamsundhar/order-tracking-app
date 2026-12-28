import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in',
    loadComponent: () => import('./pages/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'orders',
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        title: 'Orders',
        loadComponent: () => import('./pages/order-list.component').then((m) => m.OrderListComponent),
      },
      {
        path: 'new',
        title: 'New order',
        loadComponent: () => import('./pages/order-form.component').then((m) => m.OrderFormComponent),
      },
      {
        path: ':id',
        title: 'Order',
        loadComponent: () =>
          import('./pages/order-detail.component').then((m) => m.OrderDetailComponent),
      },
      {
        path: ':id/edit',
        title: 'Edit order',
        loadComponent: () => import('./pages/order-form.component').then((m) => m.OrderFormComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'orders' },
];
