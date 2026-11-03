using Microsoft.AspNetCore.Identity;

namespace UniFlow.Api.Models;

public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
    public string Specialization { get; set; } = "AI";
    public string StudentIdNumber { get; set; } = string.Empty;
    public string Bio { get; set; } = string.Empty;
}
