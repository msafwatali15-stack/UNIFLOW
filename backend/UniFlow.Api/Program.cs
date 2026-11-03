
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using UniFlow.Api.Data;
using UniFlow.Api.Models;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(serverOptions =>
{
    serverOptions.Limits.MaxRequestBodySize = 65 * 1024 * 1024;
});

builder.Services.Configure<Microsoft.AspNetCore.Http.Features.FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 65 * 1024 * 1024;
});

builder.Services.AddControllers();

var connectionString = builder.Configuration
    .GetConnectionString("DefaultConnection");

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlite(connectionString));

builder.Services
    .AddIdentity<ApplicationUser, IdentityRole>()
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddDefaultTokenProviders();

var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT key is missing.");

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException("JWT issuer is missing.");

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException("JWT audience is missing.");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme =
        JwtBearerDefaults.AuthenticationScheme;

    options.DefaultChallengeScheme =
        JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,

        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,

        IssuerSigningKey = new SymmetricSecurityKey(
            Convert.FromBase64String(jwtKey)),

        ClockSkew = TimeSpan.FromSeconds(30)
    };
});

builder.Services.AddAuthorization();


builder.Services.AddCors(options =>
{
    options.AddPolicy("LocalDev", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5500",
                "http://127.0.0.1:5500",
                "http://localhost:3000",
                "http://localhost:5049",
                "https://localhost:7158")
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials();
    });
});

builder.Services.AddOpenApi();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var roleManager = scope.ServiceProvider
        .GetRequiredService<RoleManager<IdentityRole>>();

    string[] roles = { "Student", "Admin" };

    foreach (var roleName in roles)
    {
        if (!await roleManager.RoleExistsAsync(roleName))
        {
            var result = await roleManager.CreateAsync(
                new IdentityRole(roleName));

            if (!result.Succeeded)
            {
                throw new InvalidOperationException(
                    $"Failed to create role: {roleName}");
            }
        }

        app.Logger.LogInformation(
            "Identity role {RoleName} is ready.", roleName);
    }
}

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider
        .GetRequiredService<ApplicationDbContext>();

    var initialCourses = new List<Course>
    {
        new Course
        {
            Id = "cloud",
            Name = "Cloud Architecture",
            Icon = "☁️",
            Color = "blue"
        },
        new Course
        {
            Id = "ip",
            Name = "Intellectual Property",
            Icon = "⚖️",
            Color = "purple"
        },
        new Course
        {
            Id = "graphics",
            Name = "Computer Graphics and Vision",
            Icon = "▧",
            Color = "green"
        },
        new Course
        {
            Id = "cognitive",
            Name = "Cognitive",
            Icon = "◉",
            Color = "purple"
        },
        new Course
        {
            Id = "agent",
            Name = "Agent-Based",
            Icon = "♧",
            Color = "blue"
        },
        new Course
        {
            Id = "or",
            Name = "Operation Research",
            Icon = "▥",
            Color = "green"
        },
        new Course
        {
            Id = "software",
            Name = "Software Architecture",
            Icon = "▦",
            Color = "orange",
            Specialization = "AI"
        },
        new Course
        {
            Id = "security",
            Name = "Computer Security",
            Icon = "⬟",
            Color = "cyan",
            Specialization = "Cyber Security"
        }
    };

    var existingIds = await db.Courses
        .Select(c => c.Id)
        .ToListAsync();

    var missingCourses = initialCourses
        .Where(c => !existingIds.Contains(c.Id))
        .ToList();

    if (missingCourses.Count > 0)
    {
        db.Courses.AddRange(missingCourses);
        await db.SaveChangesAsync();
    }

    app.Logger.LogInformation(
        "Courses ready. Added {Count} new courses.",
        missingCourses.Count);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("LocalDev");

app.UseHttpsRedirection();

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapFallbackToFile("index.html");

app.Run();
