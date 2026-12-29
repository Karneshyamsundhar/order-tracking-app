import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { serverStatusInterceptor } from './server-status.interceptor';
import { ServerStatusService } from './server-status.service';

describe('ServerStatusService', () => {
  it('holds API calls until the health check succeeds', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([serverStatusInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    let answer: (response: Response) => void = () => undefined;
    spyOn(window, 'fetch').and.returnValue(new Promise((resolve) => (answer = resolve)));
    const status = TestBed.inject(ServerStatusService);
    const backend = TestBed.inject(HttpTestingController);

    status.check();
    TestBed.inject(HttpClient).get('/api/orders').subscribe();
    backend.expectNone('/api/orders');

    answer(new Response('{"status":"ok"}'));
    await status.pending;
    await Promise.resolve();
    backend.expectOne('/api/orders');
    expect(status.pending).toBeNull();
  });
});
