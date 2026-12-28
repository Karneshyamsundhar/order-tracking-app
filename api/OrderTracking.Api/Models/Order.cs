namespace OrderTracking.Api.Models;

public enum OrderStatus
{
    Pending,
    Processing,
    Shipped,
    Delivered,
    Cancelled,
}

public class Order
{
    public int Id { get; set; }
    public required string OrderNumber { get; set; }
    public required string CustomerName { get; set; }
    public required string ProductName { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public required string ShippingAddress { get; set; }
    public OrderStatus Status { get; private set; } = OrderStatus.Pending;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public int CreatedById { get; set; }
    public User? CreatedBy { get; set; }

    /// <summary>Every status the order has had, which is what the tracking timeline shows.</summary>
    public List<OrderEvent> Events { get; } = [];

    public IReadOnlyList<OrderStatus> NextStatuses => Status switch
    {
        OrderStatus.Pending => [OrderStatus.Processing, OrderStatus.Cancelled],
        OrderStatus.Processing => [OrderStatus.Shipped, OrderStatus.Cancelled],
        OrderStatus.Shipped => [OrderStatus.Delivered],
        _ => [],
    };

    public void ChangeStatus(OrderStatus next, DateTime now)
    {
        if (!NextStatuses.Contains(next))
        {
            throw new ConflictException($"An order cannot go from {Status} to {next}.");
        }

        Status = next;
        UpdatedAt = now;
        Events.Add(new OrderEvent { Status = next, OccurredAt = now });
    }
}

public class OrderEvent
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public OrderStatus Status { get; set; }
    public DateTime OccurredAt { get; set; }
}

/// <summary>The request is valid, but the current state of the data does not allow it (HTTP 409).</summary>
public class ConflictException(string message) : Exception(message);
