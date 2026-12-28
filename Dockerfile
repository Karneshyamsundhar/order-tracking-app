# Single container for the hosted demo: the API serves the Angular app and uses SQLite.
# For the full setup with SQL Server, use docker-compose.yml.
FROM node:22-alpine AS web
WORKDIR /src
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web .
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS api
WORKDIR /src
COPY api/OrderTracking.Api .
RUN dotnet publish -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=api /out .
COPY --from=web /src/dist/web/browser ./wwwroot
RUN mkdir /data && chown $APP_UID /data
USER $APP_UID
ENV Database__Provider=Sqlite ConnectionStrings__Default="Data Source=/data/orders.db"
EXPOSE 8080
ENTRYPOINT ["dotnet", "OrderTracking.Api.dll"]
