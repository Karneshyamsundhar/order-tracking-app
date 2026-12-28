using System.Net;
using System.Net.Http.Json;
using OrderTracking.Api.Models;

namespace OrderTracking.Tests;

public class OrderTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static OrderRequest NewOrder(string product = "Keyboard") => new()
    {
        CustomerName = "Asha Rao",
        ProductName = product,
        Quantity = 3,
        UnitPrice = 19.99m,
        ShippingAddress = "12 Lake Road, Hyderabad",
    };

    private static async Task<OrderDetail> ReadAsync(HttpResponseMessage response)
    {
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<OrderDetail>(ApiFactory.Json))!;
    }

    private static async Task<OrderDetail> CreateAsync(HttpClient client, string product = "Keyboard") =>
        await ReadAsync(await client.PostAsJsonAsync("/api/orders", NewOrder(product)));

    private static Task<HttpResponseMessage> SetStatusAsync(HttpClient client, int id, string status) =>
        client.PatchAsJsonAsync($"/api/orders/{id}/status", new { status });

    private static async Task<PagedResult<OrderSummary>> SearchAsync(HttpClient client, string query) =>
        (await client.GetFromJsonAsync<PagedResult<OrderSummary>>($"/api/orders?{query}", ApiFactory.Json))!;

    [Fact]
    public async Task Created_order_can_be_read_back()
    {
        var client = await factory.CreateUserAsync();
        var response = await client.PostAsJsonAsync("/api/orders", NewOrder());
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var order = await ReadAsync(await client.GetAsync(response.Headers.Location));
        Assert.StartsWith("ORD-", order.OrderNumber);
        Assert.Equal(59.97m, order.Total);
        Assert.Equal(OrderStatus.Pending, order.Status);
        Assert.Equal(DateTimeKind.Utc, order.CreatedAt.Kind);
        Assert.Single(order.Events);
    }

    [Fact]
    public async Task Invalid_order_returns_field_errors()
    {
        var client = await factory.CreateUserAsync();
        var request = NewOrder();
        request.Quantity = 0;
        request.CustomerName = "";
        var response = await client.PostAsJsonAsync("/api/orders", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("Quantity", body);
        Assert.Contains("CustomerName", body);
    }

    [Fact]
    public async Task Users_cannot_reach_each_others_orders()
    {
        var owner = await factory.CreateUserAsync();
        var stranger = await factory.CreateUserAsync();
        var order = await CreateAsync(owner);

        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/api/orders/{order.Id}")).StatusCode);
        Assert.Equal(
            HttpStatusCode.NotFound,
            (await stranger.PutAsJsonAsync($"/api/orders/{order.Id}", NewOrder())).StatusCode);
        Assert.Equal(0, (await SearchAsync(stranger, "")).TotalCount);
    }

    [Fact]
    public async Task Only_admins_can_change_status_or_delete()
    {
        var user = await factory.CreateUserAsync();
        var order = await CreateAsync(user);

        Assert.Equal(HttpStatusCode.Forbidden, (await SetStatusAsync(user, order.Id, "Processing")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await user.DeleteAsync($"/api/orders/{order.Id}")).StatusCode);

        var admin = await factory.CreateAdminAsync();
        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/orders/{order.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await user.GetAsync($"/api/orders/{order.Id}")).StatusCode);
    }

    [Fact]
    public async Task Status_moves_forward_and_is_recorded()
    {
        var user = await factory.CreateUserAsync();
        var admin = await factory.CreateAdminAsync();
        var order = await CreateAsync(user);

        await ReadAsync(await SetStatusAsync(admin, order.Id, "Processing"));
        await ReadAsync(await SetStatusAsync(admin, order.Id, "Shipped"));
        var delivered = await ReadAsync(await SetStatusAsync(admin, order.Id, "Delivered"));

        Assert.Equal(
            [OrderStatus.Pending, OrderStatus.Processing, OrderStatus.Shipped, OrderStatus.Delivered],
            delivered.Events.Select(e => e.Status));
        Assert.Empty(delivered.NextStatuses);
    }

    [Fact]
    public async Task Status_cannot_skip_steps()
    {
        var admin = await factory.CreateAdminAsync();
        var order = await CreateAsync(admin);
        Assert.Equal(HttpStatusCode.Conflict, (await SetStatusAsync(admin, order.Id, "Delivered")).StatusCode);
    }

    [Theory]
    [InlineData("""{"status":"Lost"}""")]
    [InlineData("""{"status":99}""")]
    [InlineData("{}")]
    public async Task Unknown_status_returns_400(string json)
    {
        var admin = await factory.CreateAdminAsync();
        var order = await CreateAsync(admin);
        var body = new StringContent(json, System.Text.Encoding.UTF8, "application/json");
        var response = await admin.PatchAsync($"/api/orders/{order.Id}/status", body);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Only_pending_orders_can_be_edited()
    {
        var admin = await factory.CreateAdminAsync();
        var order = await CreateAsync(admin);

        var edited = await ReadAsync(await admin.PutAsJsonAsync($"/api/orders/{order.Id}", NewOrder("Mouse")));
        Assert.Equal("Mouse", edited.ProductName);

        await ReadAsync(await SetStatusAsync(admin, order.Id, "Processing"));
        var response = await admin.PutAsJsonAsync($"/api/orders/{order.Id}", NewOrder("Monitor"));
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Search_filters_and_pages_newest_first()
    {
        var client = await factory.CreateUserAsync();
        for (var i = 1; i <= 5; i++)
        {
            await CreateAsync(client, $"Desk {i}");
        }

        await CreateAsync(client, "Chair");

        var page = await SearchAsync(client, "search=Desk&page=2&pageSize=2");
        Assert.Equal(5, page.TotalCount);
        Assert.Equal(["Desk 3", "Desk 2"], page.Items.Select(o => o.ProductName));
        Assert.Equal(5, (await SearchAsync(client, "search=dESK")).TotalCount);
        Assert.Equal(0, (await SearchAsync(client, "search=%25")).TotalCount);
        Assert.Equal(0, (await SearchAsync(client, "status=Shipped")).TotalCount);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/orders?pageSize=5000")).StatusCode);
    }
}
