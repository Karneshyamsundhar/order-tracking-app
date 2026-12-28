import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrderFormComponent } from './order-form.component';

describe('OrderFormComponent', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [OrderFormComponent],
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  const valid = {
    customerName: 'Asha Rao',
    productName: 'Keyboard',
    quantity: 2,
    unitPrice: 19.99,
    shippingAddress: '12 Lake Road',
  };

  it('shows errors and sends nothing when the form is invalid', () => {
    const fixture = TestBed.createComponent(OrderFormComponent);
    fixture.componentInstance.submit();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.error').length).toBe(4);
  });

  it('rejects fractional quantities and prices with more than 2 decimals', () => {
    const { form } = TestBed.createComponent(OrderFormComponent).componentInstance;
    form.setValue({ ...valid, quantity: 1.5, unitPrice: 1.999 });
    expect(form.controls.quantity.invalid).toBeTrue();
    expect(form.controls.unitPrice.invalid).toBeTrue();
  });

  it('posts a valid order', () => {
    const { componentInstance } = TestBed.createComponent(OrderFormComponent);
    componentInstance.form.setValue(valid);
    componentInstance.submit();
    const request = backend.expectOne({ method: 'POST', url: '/api/orders' });
    expect(request.request.body).toEqual(valid);
    request.flush({ id: 1 });
  });

  it('loads and updates an existing order', () => {
    const fixture = TestBed.createComponent(OrderFormComponent);
    fixture.componentRef.setInput('id', '5');
    fixture.detectChanges();
    backend.expectOne({ method: 'GET', url: '/api/orders/5' }).flush({ id: 5, ...valid });
    fixture.componentInstance.submit();
    backend.expectOne({ method: 'PUT', url: '/api/orders/5' }).flush({ id: 5 });
  });
});
