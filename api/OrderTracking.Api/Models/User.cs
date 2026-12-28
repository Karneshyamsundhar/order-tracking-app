namespace OrderTracking.Api.Models;

public static class Roles
{
    public const string Admin = "Admin";
    public const string User = "User";
}

public class User
{
    public int Id { get; set; }
    public required string Name { get; set; }

    /// <summary>Stored in lower case, so the unique index is case-insensitive on any database.</summary>
    public required string Email { get; set; }

    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = Roles.User;
}
