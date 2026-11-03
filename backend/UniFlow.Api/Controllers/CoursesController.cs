using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniFlow.Api.Data;
using UniFlow.Api.Models;

namespace UniFlow.Api.Controllers;

[ApiController]
[Route("api/student/courses")]
[Authorize(Roles = "Student")]
public class CoursesController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;

    public CoursesController(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
    {
        _context = context;
        _userManager = userManager;
    }

    [HttpGet]
    public async Task<IActionResult> GetCourses(
        [FromQuery] string? specialization)
    {
        if (string.IsNullOrWhiteSpace(specialization))
        {
            var user = await _userManager.GetUserAsync(User);
            specialization = user?.Specialization;
        }

        var selectedSpecialization =
            (specialization ?? "AI").Trim().ToLowerInvariant() switch
            {
                "ai" or "artificial intelligence" => "AI",
                "cyber security" => "Cyber Security",
                _ => null
            };

        if (selectedSpecialization == null)
        {
            return BadRequest(new
            {
                message = "Invalid specialization. Supported: 'AI', 'Cyber Security'."
            });
        }

        var courses = await _context.Courses
            .AsNoTracking()
            .Where(c =>
                c.Specialization == null ||
                c.Specialization == selectedSpecialization)
            .OrderBy(c => c.Specialization == null ? 0 : 1)
            .ThenBy(c => c.Name)
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.Icon,
                c.Color
            })
            .ToListAsync();

        return Ok(courses);
    }
}
