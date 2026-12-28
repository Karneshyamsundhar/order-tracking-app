FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY OrderTracking.Api/OrderTracking.Api.csproj OrderTracking.Api/
RUN dotnet restore OrderTracking.Api
COPY OrderTracking.Api OrderTracking.Api
RUN dotnet publish OrderTracking.Api -c Release -o /out --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /out .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "OrderTracking.Api.dll"]
