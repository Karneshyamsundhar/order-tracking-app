using System.ComponentModel.DataAnnotations;

namespace OrderTracking.Api.Models;

public class RegisterRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string Name { get; set; } = "";

    [Required, EmailAddress, StringLength(200)]
    public string Email { get; set; } = "";

    [Required, StringLength(100, MinimumLength = 8)]
    public string Password { get; set; } = "";
}

public class LoginRequest
{
    [Required, StringLength(200)]
    public string Email { get; set; } = "";

    [Required, StringLength(100)]
    public string Password { get; set; } = "";
}

public record AuthResponse(string Token, DateTime ExpiresAt, string Name, string Email, string Role);

public class OrderRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string CustomerName { get; set; } = "";

    [Required, StringLength(150, MinimumLength = 2)]
    public string ProductName { get; set; } = "";

    [Range(1, 10_000)]
    public int Quantity { get; set; }

    [Range(0.01, 10_000_000)]
    public decimal UnitPrice { get; set; }

    [Required, StringLength(300, MinimumLength = 5)]
    public string ShippingAddress { get; set; } = "";
}

public class StatusRequest
{
    [Required]
    public OrderStatus? Status { get; set; }
}

public class OrderQuery
{
    /// <summary>Matches the order number, customer name or product name.</summary>
    [StringLength(100)]
    public string? Search { get; set; }

    public OrderStatus? Status { get; set; }

    [Range(1, 1_000_000)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 10;
}

public record OrderSummary(
    int Id,
    string OrderNumber,
    string CustomerName,
    string ProductName,
    int Quantity,
    decimal Total,
    OrderStatus Status,
    DateTime CreatedAt);

public record OrderDetail(
    int Id,
    string OrderNumber,
    string CustomerName,
    string ProductName,
    int Quantity,
    decimal UnitPrice,
    decimal Total,
    string ShippingAddress,
    OrderStatus Status,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    IReadOnlyList<OrderEventDto> Events,
    IReadOnlyList<OrderStatus> NextStatuses);

public record OrderEventDto(OrderStatus Status, DateTime OccurredAt);

public record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);
