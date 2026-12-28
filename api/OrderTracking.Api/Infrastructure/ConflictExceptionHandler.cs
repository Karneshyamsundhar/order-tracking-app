using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OrderTracking.Api.Models;

namespace OrderTracking.Api.Infrastructure;

/// <summary>Turns rule violations and concurrent edits into HTTP 409 problem details.</summary>
public class ConflictExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        var detail = exception switch
        {
            ConflictException conflict => conflict.Message,
            DbUpdateConcurrencyException => "Someone else changed this order. Reload it and try again.",
            _ => null,
        };
        if (detail is null)
        {
            return false;
        }

        context.Response.StatusCode = StatusCodes.Status409Conflict;
        await context.Response.WriteAsJsonAsync(
            new ProblemDetails { Status = 409, Title = "Conflict", Detail = detail },
            cancellationToken);
        return true;
    }
}
