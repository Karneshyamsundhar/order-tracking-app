using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using OrderTracking.Api.Models;

namespace OrderTracking.Api.Data;

public static class DatabaseSeeder
{
    /// <summary>Creates the schema on first run, and the admin account if one is configured.</summary>
    public static async Task InitialiseAsync(IServiceProvider services, IConfiguration configuration)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.EnsureCreatedAsync();

        var email = configuration["Seed:AdminEmail"]?.Trim().ToLowerInvariant();
        var password = configuration["Seed:AdminPassword"];
        if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(password)
            || await db.Users.AnyAsync(u => u.Email == email))
        {
            return;
        }

        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<User>>();
        var admin = new User { Name = "Administrator", Email = email, Role = Roles.Admin };
        admin.PasswordHash = hasher.HashPassword(admin, password);
        db.Users.Add(admin);
        await db.SaveChangesAsync();
    }
}
