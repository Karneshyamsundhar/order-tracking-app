using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using OrderTracking.Api.Models;

namespace OrderTracking.Tests;

public class AuthTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Registering_always_gives_the_User_role()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/auth/register", new
        {
            name = "Mallory",
            email = "Mallory@Test.example",
            password = ApiFactory.Password,
            role = "Admin",
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>(ApiFactory.Json);
        Assert.Equal(Roles.User, auth!.Role);
        Assert.Equal("mallory@test.example", auth.Email);
    }

    [Fact]
    public async Task Duplicate_email_is_rejected_whatever_its_case()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/auth/register", new RegisterRequest
        {
            Name = "Copy",
            Email = ApiFactory.AdminEmail.ToUpperInvariant(),
            Password = ApiFactory.Password,
        });
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Theory]
    [InlineData(ApiFactory.AdminEmail, "wrong-password")]
    [InlineData("nobody@test.example", ApiFactory.Password)]
    public async Task Wrong_credentials_return_401(string email, string password)
    {
        var response = await factory.CreateClient().PostAsJsonAsync(
            "/api/auth/login", new LoginRequest { Email = email, Password = password });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("not-an-email", "Passw0rd!")]
    [InlineData("short@test.example", "short")]
    public async Task Invalid_registration_returns_400(string email, string password)
    {
        var response = await factory.CreateClient().PostAsJsonAsync(
            "/api/auth/register", new RegisterRequest { Name = "Test", Email = email, Password = password });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Orders_need_a_valid_token()
    {
        var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/orders")).StatusCode);

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", "forged.token.value");
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/orders")).StatusCode);
    }

    [Fact]
    public async Task Unknown_api_paths_return_404()
    {
        var response = await factory.CreateClient().GetAsync("/api/nope");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Swagger_document_is_available()
    {
        var json = await factory.CreateClient().GetStringAsync("/swagger/v1/swagger.json");
        Assert.Contains("/api/orders/{id}/status", json);
    }
}
