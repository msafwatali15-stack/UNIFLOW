using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Security.Claims;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniFlow.Api.Data;
using UniFlow.Api.Models;
using UniFlow.Api.Services;

namespace UniFlow.Api.Controllers;

public class AssistantRequestOptions
{
    public int? Count { get; set; } = 5;
    public string? Difficulty { get; set; } = "Medium";
    public string? Type { get; set; } = "mcq";
}

public class AssistantHistoryItem
{
    public string Role { get; set; } = "";
    public string Text { get; set; } = "";
}

public class AssistantChatRequest
{
    public string Action { get; set; } = "chat";
    public string? Message { get; set; }
    public string? FileId { get; set; }
    public string? CourseId { get; set; }
    public AssistantRequestOptions? Options { get; set; }
    public List<AssistantHistoryItem>? History { get; set; }
}

public class AssistantChatResponse
{
    public string Reply { get; set; } = "";
    public string? Disclosure { get; set; }
    public object? Table { get; set; }
    public List<QuizQuestionModel>? Questions { get; set; }
}

[ApiController]
[Route("api/assistant")]
[Authorize(Roles = "Student")]
public class AssistantController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public AssistantController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpPost("chat")]
    public async Task<IActionResult> HandleChat([FromBody] AssistantChatRequest request)
    {
        var action = (request.Action ?? "chat").Trim().ToLowerInvariant();
        var message = (request.Message ?? "").Trim();
        bool isArabic = ContainsArabic(message);

        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        // Find file if fileId provided (strictly isolated to current user)
        CourseFile? fileRecord = null;
        if (!string.IsNullOrWhiteSpace(request.FileId))
        {
            fileRecord = await _db.CourseFiles
                .AsNoTracking()
                .Include(f => f.Course)
                .FirstOrDefaultAsync(f => f.Id == request.FileId && (currentUserId == null || f.UploadedByUserId == currentUserId));
        }

        // If file not found by ID but courseId provided, fallback to first lecture in course belonging to this user
        if (fileRecord == null && !string.IsNullOrWhiteSpace(request.CourseId) && request.CourseId != "all")
        {
            fileRecord = await _db.CourseFiles
                .AsNoTracking()
                .Include(f => f.Course)
                .Where(f => f.CourseId == request.CourseId && f.Category == "Lectures" && (currentUserId == null || f.UploadedByUserId == currentUserId))
                .OrderByDescending(f => f.AddedAt)
                .FirstOrDefaultAsync();
        }

        string uploadDir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "UniFlow",
            "CourseUploads");

        string? filePath = null;
        if (fileRecord != null && !string.IsNullOrWhiteSpace(fileRecord.StoredFileName))
        {
            filePath = Path.Combine(uploadDir, fileRecord.StoredFileName);
        }

        AnalyzedLecture? analyzedLecture = null;
        if (fileRecord != null && filePath != null && System.IO.File.Exists(filePath))
        {
            string courseName = fileRecord.Course?.Name ?? fileRecord.CourseId;
            analyzedLecture = LectureKnowledgeEngine.AnalyzeDocument(filePath, fileRecord.Id, fileRecord.Name, fileRecord.CourseId, courseName);
        }

        if (fileRecord != null && analyzedLecture != null && !analyzedLecture.HasExtractedContent)
        {
            var ext = Path.GetExtension(fileRecord.Name).ToUpperInvariant();
            string unreadableMessage = isArabic
                ? $"⚠️ **لا يمكن استخراج نصوص من هذا الملف**\nالملف المحدد (`{fileRecord.Name}`) بتنسيق `{ext}`. يدعم مساعد UniFlow استخراج النصوص والتحليل الأكاديمي لمستندات المحاضرات بتنسيقات (PDF, DOCX, PPTX, TXT). يرجى اختيار ملف مستند نصي."
                : $"⚠️ **Cannot Extract Text from Selected File**\nThe chosen file (`{fileRecord.Name}`) is in `{ext}` format. UniFlow study assistant supports text extraction for lecture documents (.pdf, .docx, .pptx, .txt). Please select a lecture document from the right panel.";

            return Ok(new AssistantChatResponse
            {
                Disclosure = "UniFlow Grounded Document Engine",
                Reply = unreadableMessage
            });
        }

        // 1. ACTION: EXPLAIN
        if (action == "explain")
        {
            if (fileRecord == null || analyzedLecture == null)
            {
                return Ok(new AssistantChatResponse
                {
                    Disclosure = "UniFlow Grounded Document Engine",
                    Reply = isArabic
                        ? "⚠️ **لم يتم تحديد محاضرة صالحة**\nيرجى اختيار محاضرة من قائمة المحاضرات على اليمين لأتمكن من استخراج دليل الدراسة وتحليله لك."
                        : "⚠️ **No lecture selected or document file missing**\nPlease choose a lecture from the **Lecture Context** panel on the right so I can generate a structured study breakdown."
                });
            }

            string explanation = LectureKnowledgeEngine.GenerateExplanation(analyzedLecture, isArabic);
            return Ok(new AssistantChatResponse
            {
                Disclosure = isArabic
                    ? "محرك تحليل المستندات المحلي · مستخرج من نص المحاضرة الفعلي"
                    : "UniFlow Grounded Document Engine · Parsed from Document Content",
                Reply = explanation
            });
        }

        // 2. ACTION: QUIZ
        if (action == "quiz")
        {
            if (fileRecord == null || analyzedLecture == null)
            {
                return Ok(new AssistantChatResponse
                {
                    Disclosure = "UniFlow Grounded Document Engine",
                    Reply = isArabic
                        ? "⚠️ **يرجى اختيار محاضرة أولاً**\nاختر محاضرة من اللوحة اليمنى لتوليد أسئلة اختبار تفاعلية مبنية مباشرة على محتواها."
                        : "⚠️ **Please select a lecture first**\nChoose a lecture from the right panel before generating practice questions."
                });
            }

            int count = request.Options?.Count ?? 5;
            string difficulty = request.Options?.Difficulty ?? "Medium";
            string type = (request.Options?.Type ?? "mcq").ToLowerInvariant();

            var questions = LectureKnowledgeEngine.GenerateQuiz(analyzedLecture, count, difficulty, type, isArabic);

            string intro = isArabic
                ? $"إليك **{questions.Count} أسئلة اختبار** مخصصة لمحاضرة **\"{analyzedLecture.CleanTitle}\"** (المستوى: {difficulty}). اضغط على الإجابة لتصحيح فوري وعرض الشرح."
                : $"Here are **{questions.Count} practice questions** tailored to **\"{analyzedLecture.CleanTitle}\"** (Level: {difficulty}). Click any option for instant feedback!";

            return Ok(new AssistantChatResponse
            {
                Disclosure = isArabic
                    ? $"أسئلة اختبار حقيقية مستخرجة من المحاضرة ({difficulty} · {type.ToUpperInvariant()})"
                    : $"Grounded Lecture Quiz ({difficulty} · {type.ToUpperInvariant()})",
                Reply = intro,
                Questions = questions
            });
        }

        // 3. ACTION: CHAT / CONCEPT QUESTION
        if (analyzedLecture != null && !string.IsNullOrWhiteSpace(message))
        {
            string answer = LectureKnowledgeEngine.AnswerConceptQuery(analyzedLecture, message, isArabic);
            return Ok(new AssistantChatResponse
            {
                Disclosure = isArabic
                    ? "إجابة مستخرجة مباشرة من محتوى المحاضرة المحددة"
                    : "Grounded Answer · Direct Lecture Content Retrieval",
                Reply = answer
            });
        }

        // Fallback when no lecture is selected or general greeting
        string fallbackReply = isArabic
            ? "مرحباً بك في **مساعد UniFlow الدراسي الذكي**!\n\n" +
              "أنا أعمل باستخدام **محرك المستندات المحلي المباشر** لقراءة وتحليل محاضراتك المرفوعة بدقة أكاديمية.\n\n" +
              "**ماذا يمكنك أن تفعل الآن؟**\n" +
              "- 📚 اختر محاضرة من قائمة **Lecture context** على اليمين.\n" +
              "- 📖 اضغط على **Explain lecture** للحصول على دليل دراسة شامل ومقارنات مستخرجة من المحاضرة.\n" +
              "- ❓ اضغط على **Generate questions** لتوليد كويز تفاعلي فوري.\n" +
              "- 💬 أو اسألني مباشرة عن أي مفهوم داخل المحاضرة (مثل: *ما الفرق بين Scalability و Elasticity؟* أو *ما هي خوارزميات موازنة الحمل؟*)."
            : "Welcome to your **UniFlow Study Assistant**!\n\n" +
              "I run on a **local grounded document engine** that analyzes the actual text of your uploaded course lectures.\n\n" +
              "**How to get started:**\n" +
              "- 📚 Select a lecture from the **Lecture Context** panel on the right.\n" +
              "- 📖 Click **Explain lecture** to generate a comprehensive study breakdown and comparison tables.\n" +
              "- ❓ Click **Generate questions** for an interactive self-test with immediate feedback.\n" +
              "- 💬 Or ask any specific concept question directly (e.g. *What is the difference between Scalability and Elasticity?* or *What are the goals of load balancing?*).";

        return Ok(new AssistantChatResponse
        {
            Disclosure = "UniFlow Grounded Study Assistant",
            Reply = fallbackReply
        });
    }

    private static bool ContainsArabic(string text)
    {
        if (string.IsNullOrEmpty(text)) return false;
        return Regex.IsMatch(text, @"\p{IsArabic}");
    }
}
