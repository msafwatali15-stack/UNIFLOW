
using System.IO.Compression;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniFlow.Api.Data;
using UniFlow.Api.Models;

namespace UniFlow.Api.Controllers;

[ApiController]
[Route("api/student/files")]
[Authorize(Roles = "Student")]
public class FilesController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    private const long MaxFileSize = 50 * 1024 * 1024;

    public FilesController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(65 * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 65 * 1024 * 1024)]
    public async Task<IActionResult> Upload(
        [FromForm] IFormFile? file,
        [FromForm] string? courseId,
        [FromForm] string? category)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new
            {
                message = "Please select a file."
            });

        if (file.Length > MaxFileSize)
            return BadRequest(new
            {
                message = "Maximum file size is 50 MB."
            });

        courseId = courseId?.Trim();
        category = category?.Trim();

        if (string.IsNullOrWhiteSpace(courseId) ||
            string.IsNullOrWhiteSpace(category) ||
            category.Length > 80)
            return BadRequest(new
            {
                message = "Invalid course or category."
            });

        var courseExists = await _db.Courses
            .AnyAsync(c => c.Id == courseId);

        if (!courseExists)
            return BadRequest(new
            {
                message = "Course not found."
            });

        var originalName = Path.GetFileName(
            file.FileName.Replace('\\', '/'));

        if (string.IsNullOrWhiteSpace(originalName) ||
            originalName.Length > 255)
            return BadRequest(new
            {
                message = "Invalid file name."
            });

        var extension = Path.GetExtension(
            originalName).ToLowerInvariant();

        var allowedTypes = new Dictionary<string, string>
        {
            [".pdf"] = "application/pdf",
            [".doc"] = "application/msword",
            [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            [".ppt"] = "application/vnd.ms-powerpoint",
            [".pptx"] = "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            [".png"] = "image/png",
            [".jpg"] = "image/jpeg",
            [".jpeg"] = "image/jpeg"
        };

        if (!allowedTypes.TryGetValue(
            extension, out var contentType))
            return BadRequest(new
            {
                message = "Unsupported file extension."
            });

        if (!await HasValidFormat(file, extension))
            return BadRequest(new
            {
                message = "File content does not match its format."
            });

        var userId = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (string.IsNullOrEmpty(userId))
            return Unauthorized();

        var uploadDirectory = Path.Combine(
            Environment.GetFolderPath(
                Environment.SpecialFolder.LocalApplicationData),
            "UniFlow",
            "CourseUploads");

        Directory.CreateDirectory(uploadDirectory);

        var storedName =
            $"{Guid.NewGuid():N}{extension}";

        var filePath = Path.Combine(
            uploadDirectory, storedName);

        var record = new CourseFile
        {
            Name = originalName,
            CourseId = courseId,
            Category = category,
            Size = file.Length,
            Type = contentType,
            StoredFileName = storedName,
            UploadedByUserId = userId,
            AddedAt = DateTime.UtcNow
        };

        try
        {
            await using (var stream = new FileStream(
                filePath, FileMode.CreateNew))
            {
                await file.CopyToAsync(
                    stream, HttpContext.RequestAborted);
            }

            _db.CourseFiles.Add(record);
            await _db.SaveChangesAsync(
                HttpContext.RequestAborted);
        }
        catch
        {
            if (System.IO.File.Exists(filePath))
                System.IO.File.Delete(filePath);

            throw;
        }

        return StatusCode(201, new
        {
            message = "File uploaded successfully",
            record.Id,
            record.Name,
            record.CourseId,
            record.Category,
            record.Size,
            record.Type,
            record.AddedAt
        });
    }

    [HttpGet]
    public async Task<IActionResult> GetFiles(
        [FromQuery] string? courseId)
    {
        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(currentUserId))
        {
            return Unauthorized();
        }

        var query = _db.CourseFiles
            .AsNoTracking()
            .Where(f => f.UploadedByUserId == currentUserId);

        if (!string.IsNullOrWhiteSpace(courseId))
        {
            var selectedCourseId = courseId.Trim();

            query = query.Where(f =>
                f.CourseId == selectedCourseId);
        }

        var files = await query
            .OrderByDescending(f => f.AddedAt)
            .Select(f => new
            {
                f.Id,
                f.Name,
                f.CourseId,
                f.Category,
                f.Size,
                f.Type,
                f.AddedAt,
                f.UploadedByUserId,
                isOwner = f.UploadedByUserId == currentUserId
            })
            .ToListAsync();

        return Ok(files);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteFile(string id)
    {
        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(currentUserId))
        {
            return Unauthorized();
        }

        var record = await _db.CourseFiles
            .FirstOrDefaultAsync(f => f.Id == id);

        if (record == null)
        {
            return NotFound(new
            {
                message = "File not found."
            });
        }

        if (record.UploadedByUserId != currentUserId)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                message = "You can only delete files that you uploaded."
            });
        }

        var uploadDirectory = Path.Combine(
            Environment.GetFolderPath(
                Environment.SpecialFolder.LocalApplicationData),
            "UniFlow",
            "CourseUploads");

        string? filePath = null;
        if (!string.IsNullOrWhiteSpace(record.StoredFileName) &&
            Path.GetFileName(record.StoredFileName) == record.StoredFileName)
        {
            filePath = Path.Combine(uploadDirectory, record.StoredFileName);
        }

        _db.CourseFiles.Remove(record);
        await _db.SaveChangesAsync(HttpContext.RequestAborted);

        if (filePath != null && System.IO.File.Exists(filePath))
        {
            try
            {
                System.IO.File.Delete(filePath);
            }
            catch (Exception)
            {
            }
        }

        return Ok(new
        {
            message = "File deleted successfully.",
            id = record.Id
        });
    }

    [HttpGet("{id}/download")]
    public async Task<IActionResult> DownloadFile(string id)
    {
        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(currentUserId))
        {
            return Unauthorized();
        }

        var record = await _db.CourseFiles
            .AsNoTracking()
            .FirstOrDefaultAsync(f => f.Id == id);

        if (record == null || record.UploadedByUserId != currentUserId)
        {
            return NotFound(new
            {
                message = "File not found."
            });
        }

        if (string.IsNullOrWhiteSpace(record.StoredFileName) ||
            Path.GetFileName(record.StoredFileName)
                != record.StoredFileName)
        {
            return NotFound(new
            {
                message = "File not available."
            });
        }

        var uploadDirectory = Path.Combine(
            Environment.GetFolderPath(
                Environment.SpecialFolder.LocalApplicationData),
            "UniFlow",
            "CourseUploads");

        var filePath = Path.Combine(
            uploadDirectory,
            record.StoredFileName);

        if (!System.IO.File.Exists(filePath))
        {
            return NotFound(new
            {
                message = "File not available on the server."
            });
        }

        return PhysicalFile(
            filePath,
            record.Type,
            record.Name);
    }

    private static async Task<bool> HasValidFormat(
        IFormFile file, string extension)
    {
        await using var stream = file.OpenReadStream();

        var header = new byte[8];
        var length = await stream.ReadAsync(header);

        if (extension == ".pdf")
            return length >= 5 &&
                header[0] == 0x25 &&
                header[1] == 0x50 &&
                header[2] == 0x44 &&
                header[3] == 0x46 &&
                header[4] == 0x2D;

        if (extension == ".png")
            return length == 8 &&
                header.SequenceEqual(new byte[]
                {
                    137, 80, 78, 71, 13, 10, 26, 10
                });

        if (extension is ".jpg" or ".jpeg")
            return length >= 3 &&
                header[0] == 0xFF &&
                header[1] == 0xD8 &&
                header[2] == 0xFF;

        if (extension is ".doc" or ".ppt")
            return length == 8 &&
                header.SequenceEqual(new byte[]
                {
                    0xD0, 0xCF, 0x11, 0xE0,
                    0xA1, 0xB1, 0x1A, 0xE1
                });

        if (extension is ".docx" or ".pptx")
        {
            try
            {
                stream.Position = 0;

                using var archive = new ZipArchive(
                    stream, ZipArchiveMode.Read,
                    leaveOpen: true);

                var requiredEntry = extension == ".docx"
                    ? "word/document.xml"
                    : "ppt/presentation.xml";

                return archive.GetEntry(
                    "[Content_Types].xml") != null &&
                    archive.GetEntry(requiredEntry) != null;
            }
            catch (InvalidDataException)
            {
                return false;
            }
        }

        return false;
    }
}
