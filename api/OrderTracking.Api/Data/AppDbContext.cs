using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using OrderTracking.Api.Models;

namespace OrderTracking.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Order> Orders => Set<Order>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configuration)
    {
        configuration.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
        configuration.Properties<OrderStatus>().HaveConversion<string>().HaveMaxLength(20);
    }

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<User>(user =>
        {
            user.Property(u => u.Name).HasMaxLength(100);
            user.Property(u => u.Email).HasMaxLength(200);
            user.Property(u => u.Role).HasMaxLength(20);
            user.HasIndex(u => u.Email).IsUnique();
        });

        model.Entity<Order>(order =>
        {
            order.Property(o => o.OrderNumber).HasMaxLength(30);
            order.Property(o => o.CustomerName).HasMaxLength(100);
            order.Property(o => o.ProductName).HasMaxLength(150);
            order.Property(o => o.ShippingAddress).HasMaxLength(300);
            order.Property(o => o.UnitPrice).HasPrecision(18, 2);

            // Two people changing the status at once: the second save fails instead of overwriting.
            order.Property(o => o.Status).IsConcurrencyToken();

            order.HasIndex(o => o.OrderNumber).IsUnique();
            order.HasIndex(o => o.Status);
            order.HasOne(o => o.CreatedBy)
                .WithMany()
                .HasForeignKey(o => o.CreatedById)
                .OnDelete(DeleteBehavior.Restrict);
            order.HasMany(o => o.Events)
                .WithOne()
                .HasForeignKey(e => e.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
            order.Ignore(o => o.NextStatuses);
        });
    }

    /// <summary>SQL Server drops the time zone. This restores it, so the JSON dates end in "Z".</summary>
    private class UtcDateTimeConverter() : ValueConverter<DateTime, DateTime>(
        value => value,
        value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
}
