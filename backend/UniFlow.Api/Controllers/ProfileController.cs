using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using UniFlow.Api.Models;

namespace UniFlow.Api.Controllers;

public class UpdateProfileDto
{
    [Required]
    [MaxLength(100)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Specialization { get; set; } = "AI";

    [MaxLength(50)]
    public string? StudentIdNumber { get; set; }

    [MaxLength(500)]
    public string? Bio { get; set; }
}

public class ChangePasswordDto
{
    [Required]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required]
    [MinLength(6)]
    public string NewPassword { get; set; } = string.Empty;
}

[ApiController]
[Route("api/student/profile")]
[Authorize(Roles = "Student")]
public class ProfileController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;

    public ProfileController(UserManager<ApplicationUser> userManager)
    {
        _userManager = userManager;
    }

    [HttpGet]
    public async Task<IActionResult> GetProfile()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized(new { message = "User not found." });

        return Ok(new
        {
            id = user.Id,
            fullName = user.FullName,
            email = user.Email,
            specialization = string.IsNullOrWhiteSpace(user.Specialization) ? "AI" : user.Specialization,
            studentIdNumber = user.StudentIdNumber ?? "",
            bio = user.Bio ?? "",
            year = "Third Year",
            university = "Sphinx University",
            faculty = "Faculty of Computers and Artificial Intelligence"
        });
    }

    [HttpPut]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized(new { message = "User not found." });

        if (string.IsNullOrWhiteSpace(dto.FullName))
        {
            return BadRequest(new { message = "Full name is required." });
        }

        var spec = (dto.Specialization ?? "AI").Trim();
        if (!spec.Equals("AI", StringComparison.OrdinalIgnoreCase) &&
            !spec.Equals("Cyber Security", StringComparison.OrdinalIgnoreCase) &&
            !spec.Equals("Artificial Intelligence", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Specialization must be either AI or Cyber Security." });
        }

        if (spec.Equals("Artificial Intelligence", StringComparison.OrdinalIgnoreCase) ||
            spec.Equals("AI", StringComparison.OrdinalIgnoreCase))
        {
            user.Specialization = "AI";
        }
        else
        {
            user.Specialization = "Cyber Security";
        }

        user.FullName = dto.FullName.Trim();
        user.StudentIdNumber = (dto.StudentIdNumber ?? string.Empty).Trim();
        user.Bio = (dto.Bio ?? string.Empty).Trim();

        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
        {
            return BadRequest(new { errors = result.Errors.Select(e => e.Description) });
        }

        return Ok(new
        {
            message = "Profile updated successfully.",
            user = new
            {
                id = user.Id,
                fullName = user.FullName,
                email = user.Email,
                specialization = user.Specialization,
                studentIdNumber = user.StudentIdNumber,
                bio = user.Bio,
                year = "Third Year",
                university = "Sphinx University",
                faculty = "Faculty of Computers and Artificial Intelligence"
            }
        });
    }

    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized(new { message = "User not found." });

        if (string.IsNullOrWhiteSpace(dto.CurrentPassword) || string.IsNullOrWhiteSpace(dto.NewPassword))
        {
            return BadRequest(new { message = "Current and new password are required." });
        }

        var result = await _userManager.ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);
        if (!result.Succeeded)
        {
            return BadRequest(new
            {
                message = "Failed to change password.",
                errors = result.Errors.Select(e => e.Description)
            });
        }

        return Ok(new { message = "Password changed successfully." });
    }
}
