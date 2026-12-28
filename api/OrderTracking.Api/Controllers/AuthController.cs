using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using OrderTracking.Api.Data;
using OrderTracking.Api.Models;
using OrderTracking.Api.Services;

namespace OrderTracking.Api.Controllers;

[ApiController]
[Route("api/auth")]
[EnableRateLimiting("auth")]
public class AuthController(
    AppDbContext db, IPasswordHasher<User> hasher, TokenService tokens) : ControllerBase
{
    // Checked when the email is unknown, so both failures take about the same time.
    private static readonly User Nobody = new() { Name = "", Email = "" };
    private static readonly string DummyHash = new PasswordHasher<User>().HashPassword(Nobody, "dummy");

    /// <summary>Creates an account with the User role and signs in.</summary>
    [HttpPost("register")]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AuthResponse>> Register(
        RegisterRequest request, CancellationToken cancellationToken)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email, cancellationToken))
        {
            throw new ConflictException("An account with this email already exists.");
        }

        var user = new User { Name = request.Name.Trim(), Email = email };
        user.PasswordHash = hasher.HashPassword(user, request.Password);
        db.Users.Add(user);
        await db.SaveChangesAsync(cancellationToken);
        return StatusCode(StatusCodes.Status201Created, tokens.CreateToken(user));
    }

    /// <summary>Returns a JWT for a valid email and password.</summary>
    [HttpPost("login")]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthResponse>> Login(
        LoginRequest request, CancellationToken cancellationToken)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, cancellationToken);
        var result = hasher.VerifyHashedPassword(
            user ?? Nobody, user?.PasswordHash ?? DummyHash, request.Password);
        if (user is null || result == PasswordVerificationResult.Failed)
        {
            return Problem(statusCode: 401, title: "Unauthorized", detail: "Wrong email or password.");
        }

        return tokens.CreateToken(user);
    }
}
