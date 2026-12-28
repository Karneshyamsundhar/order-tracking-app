# Order Tracking Web App

Create orders, find them quickly, and follow each one from pending to delivered.

**Stack:** Angular 18, C#, ASP.NET Core 8 Web API, Entity Framework Core, MS SQL Server, JWT, Swagger, xUnit, Docker, GitHub Actions

## Features

- Order create, read, update and delete, with validation in both the form and the API
- Search by order number, customer or product; filter by status; server-side pagination
- JWT sign-in with two roles:

  | | User | Admin |
  |---|---|---|
  | See orders | Own | All |
  | Create, and edit while pending | Own | All |
  | Change status, delete | No | Yes |

- A tracking timeline that records each status change: Pending → Processing → Shipped → Delivered, or Cancelled before shipping
- Angular reactive forms, a route guard and an HTTP interceptor
- Swagger UI with JWT support

## Run it with Docker

```bash
cp .env.example .env      # then change the passwords and the key
docker compose up --build
```

- App: http://localhost:4200
- Swagger: http://localhost:5080/swagger

Sign in with the admin email and password from `.env`, or create a user account.

## Run it without Docker

You need the .NET 8 SDK, Node.js 22 and SQL Server (LocalDB works on Windows).

```bash
cd api/OrderTracking.Api
dotnet run
```

```bash
cd web
npm install
npm start
```

The development connection string is in `appsettings.Development.json`. The development admin is `admin@example.com` with password `Admin123!`.

## API

| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Anyone |
| GET | `/api/orders?search=&status=&page=1&pageSize=10` | Signed in |
| GET | `/api/orders/{id}` | Owner, admin |
| POST | `/api/orders` | Signed in |
| PUT | `/api/orders/{id}` | Owner, admin; pending orders only |
| PATCH | `/api/orders/{id}/status` | Admin |
| DELETE | `/api/orders/{id}` | Admin |

Errors use the standard problem details format (RFC 7807).

## Design decisions

- **Status rules live in the `Order` class**, so no endpoint can skip a step.
- **Other people's orders return 404, not 403**, so the API does not reveal that they exist.
- **Status is a concurrency token.** If two admins change the same order at once, the second gets a 409 instead of overwriting the first.
- **Sign-in is rate limited**, passwords are hashed with ASP.NET Core Identity's hasher, and registration always gives the User role.

## Tests

```bash
cd api && dotnet test                                          # API tests, on in-memory SQLite
cd web && npm test -- --watch=false --browsers=ChromeHeadless  # Angular unit tests
```

CI also starts the full Docker stack and runs a request through nginx, the API and SQL Server.

## Limitations

- The schema is created with `EnsureCreated`. Before changing the model in production, switch to EF Core migrations.
- The token is kept in `sessionStorage` and there are no refresh tokens, so users sign in again after an hour.
