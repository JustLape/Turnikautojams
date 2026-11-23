using Microsoft.AspNetCore.Mvc;
using Turnikautojams.Models;
using Turnikautojams.Services;

namespace Turnikautojams.Controllers;

[ApiController]
[Route("bars")]
public class BarsController(IBarService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<BarDto>>> GetAll()
    {
        return Ok(await service.GetBarsAsync());
    }

    [HttpPost]
    [Consumes("application/json")]
    public async Task<ActionResult<BarDto>> Create([FromBody] CreateBarRequest request)
    {
        var result = await service.CreateBarAsync(request);
        if (result.Status == 400)
            return BadRequest(new { errors = result.Errors });

        return StatusCode(201, result.Bar);
    }

    [HttpPost("{id:int}/rating")]
    [Consumes("application/json")]
    public async Task<ActionResult<BarDto>> Rate(int id, [FromBody] CreateRatingRequest request)
    {
        var result = await service.RateBarAsync(id, request);
        if (result.Status == 400)
            return BadRequest(new { errors = result.Errors });
        if (result.Status == 404)
            return NotFound(new { errors = result.Errors });

        return Ok(result.Bar);
    }
}
