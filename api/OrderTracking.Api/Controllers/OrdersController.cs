using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderTracking.Api.Models;
using OrderTracking.Api.Services;

namespace OrderTracking.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController(OrderService orders) : ControllerBase
{
    private Caller Caller => new(int.Parse(User.FindFirst("sub")!.Value), User.IsInRole(Roles.Admin));

    /// <summary>Searches orders, newest first. Users see their own orders; admins see all.</summary>
    [HttpGet]
    public Task<PagedResult<OrderSummary>> Search(
        [FromQuery] OrderQuery query, CancellationToken cancellationToken) =>
        orders.SearchAsync(query, Caller, cancellationToken);

    [HttpGet("{id:int}")]
    [ProducesResponseType<OrderDetail>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrderDetail>> Get(int id, CancellationToken cancellationToken) =>
        OrNotFound(await orders.GetAsync(id, Caller, cancellationToken));

    [HttpPost]
    [ProducesResponseType<OrderDetail>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<OrderDetail>> Create(
        OrderRequest request, CancellationToken cancellationToken)
    {
        var order = await orders.CreateAsync(request, Caller, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = order.Id }, order);
    }

    /// <summary>Edits an order. Only pending orders can be edited.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType<OrderDetail>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OrderDetail>> Update(
        int id, OrderRequest request, CancellationToken cancellationToken) =>
        OrNotFound(await orders.UpdateAsync(id, request, Caller, cancellationToken));

    /// <summary>Moves an order to its next status. Admins only.</summary>
    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType<OrderDetail>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OrderDetail>> ChangeStatus(
        int id, StatusRequest request, CancellationToken cancellationToken) =>
        OrNotFound(await orders.ChangeStatusAsync(id, request.Status!.Value, Caller, cancellationToken));

    /// <summary>Deletes an order and its history. Admins only.</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken) =>
        await orders.DeleteAsync(id, Caller, cancellationToken) ? NoContent() : NotFound();

    private ActionResult<OrderDetail> OrNotFound(OrderDetail? order) =>
        order is null ? NotFound() : order;
}
