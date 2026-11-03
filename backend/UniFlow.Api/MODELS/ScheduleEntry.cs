using System.ComponentModel.DataAnnotations;

namespace UniFlow.Api.Models;

public class ScheduleEntry
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string Type { get; set; } = "Lecture"; // "Lecture", "Section", "Lab"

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

    [Required]
    public string StudentId { get; set; } = string.Empty;

    public ApplicationUser Student { get; set; } = null!;
}
