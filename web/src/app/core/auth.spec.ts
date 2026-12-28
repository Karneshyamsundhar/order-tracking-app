import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { authGuard } from './auth.guard';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { Session } from './models';

function session(minutes: number): Session {
  return {
    token: 'abc',
    expiresAt: new Date(Date.now() + minutes * 60_000).toISOString(),
    name: 'Asha',
    email: 'asha@example.com',
    role: 'User',
  };
}

describe('Authentication', () => {
  let auth: AuthService;
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  function signIn(minutes = 60): void {
    auth.login('asha@example.com', 'password').subscribe();
    const request = backend.expectOne('/api/auth/login');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush(session(minutes));
  }

  function runGuard() {
    return TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/orders/7' } as RouterStateSnapshot),
    );
  }

  it('guard redirects signed-out visitors and remembers the page', () => {
    const result = runGuard();
    expect(result).toBeInstanceOf(UrlTree);
    expect(result.toString()).toBe('/login?returnUrl=%2Forders%2F7');
  });

  it('guard lets signed-in users through', () => {
    signIn();
    expect(runGuard()).toBeTrue();
  });

  it('guard treats an expired session as signed out', () => {
    signIn(-1);
    expect(runGuard()).toBeInstanceOf(UrlTree);
  });

  it('interceptor adds the token to API calls only', () => {
    signIn();
    http.get('/api/orders').subscribe();
    http.get('https://other.example/data').subscribe();
    const api = backend.expectOne('/api/orders');
    const other = backend.expectOne('https://other.example/data');
    expect(api.request.headers.get('Authorization')).toBe('Bearer abc');
    expect(other.request.headers.has('Authorization')).toBeFalse();
  });

  it('interceptor signs out when the API answers 401', () => {
    signIn();
    http.get('/api/orders').subscribe({ error: () => undefined });
    backend.expectOne('/api/orders').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.session()).toBeNull();
  });
});
