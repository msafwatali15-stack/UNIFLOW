
using System.ComponentModel.DataAnnotations;

namespace UniFlow.Api.Models;

public class Course
{
    [Key]
    [MaxLength(50)]
    public string Id { get; set; } = "";

    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = "";

    [Required]
    [MaxLength(20)]
    public string Icon { get; set; } = "";

    [Required]
    [MaxLength(30)]
    public string Color { get; set; } = "";

    // Null means the course is common to all students.
    [MaxLength(50)]
    public string? Specialization { get; set; }
}
