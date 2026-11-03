
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace UniFlow.Api.Controllers;

[ApiController]
[Route("api/student")]
[Authorize(Roles = "Student")]
public class StudentController : ControllerBase
{
    [HttpGet("access")]
    public IActionResult CheckAccess()
    {
        return Ok(new
        {
            message = "Student access granted",
            userId = User.FindFirstValue(
                ClaimTypes.NameIdentifier),
            userName = User.Identity?.Name
        });
    }
}

