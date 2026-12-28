using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using OrderTracking.Api.Data;
using OrderTracking.Api.Models;

namespace OrderTracking.Api.Services;

/// <summary>The signed-in user, as far as orders are concerned.</summary>
public record Caller(int UserId, bool IsAdmin);

/// <summary>
/// Order rules. Admins can reach every order and other users only their own.
/// A null or false result means the order does not exist or the caller may not see it.
/// </summary>
public class OrderService(AppDbContext db)
{
    public async Task<PagedResult<OrderSummary>> SearchAsync(
        OrderQuery query, Caller caller, CancellationToken cancellationToken)
    {
        var orders = VisibleTo(caller).AsNoTracking();

        if (query.Status is { } status)
        {
            orders = orders.Where(o => o.Status == status);
        }

        var search = query.Search?.Trim();
        if (!string.IsNullOrEmpty(search))
        {
            var pattern = $"%{EscapeLike(search)}%";
            orders = orders.Where(o =>
                EF.Functions.Like(o.OrderNumber, pattern, "\\")
                || EF.Functions.Like(o.CustomerName, pattern, "\\")
                || EF.Functions.Like(o.ProductName, pattern, "\\"));
        }

        var total = await orders.CountAsync(cancellationToken);
        var items = await orders
            .OrderByDescending(o => o.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(o => new OrderSummary(
                o.Id,
                o.OrderNumber,
                o.CustomerName,
                o.ProductName,
                o.Quantity,
                o.Quantity * o.UnitPrice,
                o.Status,
                o.CreatedAt))
            .ToListAsync(cancellationToken);
        return new PagedResult<OrderSummary>(items, query.Page, query.PageSize, total);
    }

    public async Task<OrderDetail?> GetAsync(int id, Caller caller, CancellationToken cancellationToken)
    {
        var order = await FindAsync(id, caller, cancellationToken);
        return order is null ? null : ToDetail(order);
    }

    public async Task<OrderDetail> CreateAsync(
        OrderRequest request, Caller caller, CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var order = new Order
        {
            OrderNumber = $"ORD-{now:yyyyMMdd}-{RandomNumberGenerator.GetHexString(6)}",
            CustomerName = request.CustomerName.Trim(),
            ProductName = request.ProductName.Trim(),
            Quantity = request.Quantity,
            UnitPrice = request.UnitPrice,
            ShippingAddress = request.ShippingAddress.Trim(),
            CreatedAt = now,
            UpdatedAt = now,
            CreatedById = caller.UserId,
        };
        order.Events.Add(new OrderEvent { Status = order.Status, OccurredAt = now });
        db.Orders.Add(order);
        await db.SaveChangesAsync(cancellationToken);
        return ToDetail(order);
    }

    public async Task<OrderDetail?> UpdateAsync(
        int id, OrderRequest request, Caller caller, CancellationToken cancellationToken)
    {
        var order = await FindAsync(id, caller, cancellationToken);
        if (order is null)
        {
            return null;
        }

        if (order.Status != OrderStatus.Pending)
        {
            throw new ConflictException("Only pending orders can be edited.");
        }

        order.CustomerName = request.CustomerName.Trim();
        order.ProductName = request.ProductName.Trim();
        order.Quantity = request.Quantity;
        order.UnitPrice = request.UnitPrice;
        order.ShippingAddress = request.ShippingAddress.Trim();
        order.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return ToDetail(order);
    }

    public async Task<OrderDetail?> ChangeStatusAsync(
        int id, OrderStatus status, Caller caller, CancellationToken cancellationToken)
    {
        var order = await FindAsync(id, caller, cancellationToken);
        if (order is null)
        {
            return null;
        }

        order.ChangeStatus(status, DateTime.UtcNow);
        await db.SaveChangesAsync(cancellationToken);
        return ToDetail(order);
    }

    public async Task<bool> DeleteAsync(int id, Caller caller, CancellationToken cancellationToken)
    {
        var order = await FindAsync(id, caller, cancellationToken);
        if (order is null)
        {
            return false;
        }

        db.Orders.Remove(order);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private IQueryable<Order> VisibleTo(Caller caller) =>
        caller.IsAdmin ? db.Orders : db.Orders.Where(o => o.CreatedById == caller.UserId);

    private Task<Order?> FindAsync(int id, Caller caller, CancellationToken cancellationToken) =>
        VisibleTo(caller).Include(o => o.Events).FirstOrDefaultAsync(o => o.Id == id, cancellationToken);

    /// <summary>Makes LIKE treat its wildcards as ordinary characters.</summary>
    private static string EscapeLike(string text) => text
        .Replace("\\", "\\\\")
        .Replace("%", "\\%")
        .Replace("_", "\\_")
        .Replace("[", "\\[");

    private static OrderDetail ToDetail(Order o) => new(
        o.Id,
        o.OrderNumber,
        o.CustomerName,
        o.ProductName,
        o.Quantity,
        o.UnitPrice,
        o.Quantity * o.UnitPrice,
        o.ShippingAddress,
        o.Status,
        o.CreatedAt,
        o.UpdatedAt,
        o.Events.OrderBy(e => e.Id).Select(e => new OrderEventDto(e.Status, e.OccurredAt)).ToList(),
        o.NextStatuses);
}
