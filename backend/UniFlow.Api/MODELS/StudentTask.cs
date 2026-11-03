using System.ComponentModel.DataAnnotations;

namespace UniFlow.Api.Models;

public class StudentTask
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Course { get; set; } = string.Empty;

    public string? Due { get; set; }

    [Required]
    [MaxLength(20)]
    public string Priority { get; set; } = "medium";

    public bool Completed { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Required]
    public string StudentId { get; set; } = string.Empty;

    public ApplicationUser Student { get; set; } = null!;
}
