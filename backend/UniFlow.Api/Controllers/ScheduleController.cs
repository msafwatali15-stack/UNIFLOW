using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniFlow.Api.Data;
using UniFlow.Api.Models;

namespace UniFlow.Api.Controllers;

public class ScheduleEntryDto
{
    [Required]
    [MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string Type { get; set; } = "Lecture";

    [Required]
    [MaxLength(20)]
    public string Day { get; set; } = "Saturday";

    [Required]
    [MaxLength(10)]
    public string Start { get; set; } = "09:00";

    [Required]
    [MaxLength(10)]
    public string End { get; set; } = "10:30";

    [MaxLength(100)]
    public string? Room { get; set; }

    [MaxLength(150)]
    public string? Instructor { get; set; }
}

[ApiController]
[Route("api/student/schedule")]
[Authorize(Roles = "Student")]
public class ScheduleController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    private static readonly HashSet<string> ValidDays = new(StringComparer.OrdinalIgnoreCase)
    {
        "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"
    };

    public ScheduleController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetSchedule()
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(studentId))
            return Unauthorized();

        var entries = await _db.ScheduleEntries
            .AsNoTracking()
            .Where(s => s.StudentId == studentId)
            .Select(s => new
            {
                s.Id,
                s.Title,
                s.Type,
                s.Day,
                s.Start,
                s.End,
                s.Room,
                s.Instructor
            })
            .ToListAsync();

        return Ok(entries);
    }

    [HttpPost]
    public async Task<IActionResult> CreateEntry([FromBody] ScheduleEntryDto dto)
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(studentId))
            return Unauthorized();

        var validationError = ValidateDto(dto);
        if (validationError != null)
        {
            return BadRequest(new { message = validationError });
        }

        var entry = new ScheduleEntry
        {
            Title = dto.Title.Trim(),
            Type = dto.Type.Trim(),
            Day = dto.Day.Trim(),
            Start = dto.Start.Trim(),
            End = dto.End.Trim(),
            Room = dto.Room?.Trim(),
            Instructor = dto.Instructor?.Trim(),
            StudentId = studentId
        };

        _db.ScheduleEntries.Add(entry);
        await _db.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, new
        {
            entry.Id,
            entry.Title,
            entry.Type,
            entry.Day,
            entry.Start,
            entry.End,
            entry.Room,
            entry.Instructor
        });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateEntry(int id, [FromBody] ScheduleEntryDto dto)
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(studentId))
            return Unauthorized();

        var entry = await _db.ScheduleEntries
            .FirstOrDefaultAsync(s => s.Id == id && s.StudentId == studentId);

        if (entry == null)
        {
            return NotFound(new { message = "Schedule entry not found." });
        }

        var validationError = ValidateDto(dto);
        if (validationError != null)
        {
            return BadRequest(new { message = validationError });
        }

        entry.Title = dto.Title.Trim();
        entry.Type = dto.Type.Trim();
        entry.Day = dto.Day.Trim();
        entry.Start = dto.Start.Trim();
        entry.End = dto.End.Trim();
        entry.Room = dto.Room?.Trim();
        entry.Instructor = dto.Instructor?.Trim();

        await _db.SaveChangesAsync();

        return Ok(new
        {
            entry.Id,
            entry.Title,
            entry.Type,
            entry.Day,
            entry.Start,
            entry.End,
            entry.Room,
            entry.Instructor
        });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteEntry(int id)
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(studentId))
            return Unauthorized();

        var entry = await _db.ScheduleEntries
            .FirstOrDefaultAsync(s => s.Id == id && s.StudentId == studentId);

        if (entry == null)
        {
            return NotFound(new { message = "Schedule entry not found." });
        }

        _db.ScheduleEntries.Remove(entry);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Schedule entry deleted successfully.", id });
    }

    private static string? ValidateDto(ScheduleEntryDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Title))
            return "Course or lecture title is required.";

        if (string.IsNullOrWhiteSpace(dto.Day) || !ValidDays.Contains(dto.Day.Trim()))
            return "Please provide a valid day of the week.";

        if (string.IsNullOrWhiteSpace(dto.Start) || string.IsNullOrWhiteSpace(dto.End))
            return "Start and end times are required.";

        if (string.CompareOrdinal(dto.Start.Trim(), dto.End.Trim()) >= 0)
            return "End time must be after start time.";

        return null;
    }
}
