using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniFlow.Api.Data;
using UniFlow.Api.Models;

namespace UniFlow.Api.Controllers;

public class TaskDto
{
    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Course { get; set; } = string.Empty;

    public string? Due { get; set; }

    [MaxLength(20)]
    public string Priority { get; set; } = "medium";

    public bool Completed { get; set; } = false;
}

[ApiController]
[Route("api/student/tasks")]
[Authorize(Roles = "Student")]
public class TasksController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public TasksController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetTasks()
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(studentId))
            return Unauthorized();

        var tasks = await _db.Tasks
            .AsNoTracking()
            .Where(t => t.StudentId == studentId)
            .OrderBy(t => t.Completed)
            .ThenBy(t => t.Due)
            .Select(t => new
            {
                t.Id,
                t.Title,
                t.Course,
                t.Due,
                t.Priority,
                t.Completed,
                t.CreatedAt
            })
            .ToListAsync();

        return Ok(tasks);
    }

    [HttpPost]
    public async Task<IActionResult> CreateTask([FromBody] TaskDto dto)
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(studentId))
            return Unauthorized();

        if (string.IsNullOrWhiteSpace(dto.Title))
        {
            return BadRequest(new { message = "Task title is required." });
        }

        var task = new StudentTask
        {
            Title = dto.Title.Trim(),
            Course = (dto.Course ?? string.Empty).Trim(),
            Due = dto.Due,
            Priority = string.IsNullOrWhiteSpace(dto.Priority) ? "medium" : dto.Priority.ToLowerInvariant(),
            Completed = dto.Completed,
            CreatedAt = DateTime.UtcNow,
            StudentId = studentId
        };

        _db.Tasks.Add(task);
        await _db.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, new
        {
            task.Id,
            task.Title,
            task.Course,
            task.Due,
            task.Priority,
            task.Completed,
            task.CreatedAt
        });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateTask(int id, [FromBody] TaskDto dto)
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(studentId))
            return Unauthorized();

        var task = await _db.Tasks.FirstOrDefaultAsync(t => t.Id == id && t.StudentId == studentId);
        if (task == null)
        {
            return NotFound(new { message = "Task not found." });
        }

        if (string.IsNullOrWhiteSpace(dto.Title))
        {
            return BadRequest(new { message = "Task title is required." });
        }

        task.Title = dto.Title.Trim();
        task.Course = (dto.Course ?? string.Empty).Trim();
        task.Due = dto.Due;
        task.Priority = string.IsNullOrWhiteSpace(dto.Priority) ? "medium" : dto.Priority.ToLowerInvariant();
        task.Completed = dto.Completed;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            task.Id,
            task.Title,
            task.Course,
            task.Due,
            task.Priority,
            task.Completed,
            task.CreatedAt
        });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTask(int id)
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(studentId))
            return Unauthorized();

        var task = await _db.Tasks.FirstOrDefaultAsync(t => t.Id == id && t.StudentId == studentId);
        if (task == null)
        {
            return NotFound(new { message = "Task not found." });
        }

        _db.Tasks.Remove(task);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Task deleted successfully.", id });
    }
}
