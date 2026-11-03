using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using System.Xml.Linq;

namespace UniFlow.Api.Services;

public class ExtractedDocument
{
    public string RawText { get; set; } = "";
    public List<string> Lines { get; set; } = new();
    public List<string> Sections { get; set; } = new();
    public string SummaryOutline { get; set; } = "";
    public bool Success { get; set; }
    public string ErrorMessage { get; set; } = "";
}

public static class DocumentTextExtractor
{
    private static readonly byte[] StreamStart = Encoding.ASCII.GetBytes("stream");
    private static readonly byte[] StreamEnd = Encoding.ASCII.GetBytes("endstream");

    public static ExtractedDocument ExtractText(string filePath, string fileType)
    {
        var result = new ExtractedDocument();

        if (!File.Exists(filePath))
        {
            result.ErrorMessage = "File does not exist on disk.";
            return result;
        }

        try
        {
            var ext = Path.GetExtension(filePath).ToLowerInvariant();

            if (ext == ".pdf")
            {
                result.RawText = ExtractFromPdf(filePath);
            }
            else if (ext == ".docx")
            {
                result.RawText = ExtractFromDocx(filePath);
            }
            else if (ext == ".pptx")
            {
                result.RawText = ExtractFromPptx(filePath);
            }
            else if (ext is ".txt" or ".md" or ".json")
            {
                result.RawText = File.ReadAllText(filePath, Encoding.UTF8);
            }
            else
            {
                result.ErrorMessage = $"Text extraction not supported for {ext} files.";
                return result;
            }

            var rawLines = result.RawText.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
            var cleanLines = new List<string>();

            foreach (var l in rawLines)
            {
                var trimmed = Regex.Replace(l, @"\s+", " ").Trim();
                if (trimmed.Length > 0)
                {
                    cleanLines.Add(trimmed);
                }
            }

            result.Lines = cleanLines;
            result.Success = cleanLines.Count > 0;

            if (!result.Success && string.IsNullOrEmpty(result.ErrorMessage))
            {
                result.ErrorMessage = "No readable text content could be extracted from this document.";
            }

            return result;
        }
        catch (Exception ex)
        {
            result.Success = false;
            result.ErrorMessage = "Extraction error: " + ex.Message;
            return result;
        }
    }

    private static string ExtractFromPdf(string filePath)
    {
        var bytes = File.ReadAllBytes(filePath);
        var sb = new StringBuilder();

        int pos = 0;
        while (pos < bytes.Length)
        {
            int sIdx = IndexOf(bytes, StreamStart, pos);
            if (sIdx == -1) break;

            int dataStart = sIdx + 6;
            if (dataStart < bytes.Length && bytes[dataStart] == '\r') dataStart++;
            if (dataStart < bytes.Length && bytes[dataStart] == '\n') dataStart++;

            int eIdx = IndexOf(bytes, StreamEnd, dataStart);
            if (eIdx == -1) break;

            int dataEnd = eIdx;
            if (dataEnd > dataStart && bytes[dataEnd - 1] == '\n') dataEnd--;
            if (dataEnd > dataStart && bytes[dataEnd - 1] == '\r') dataEnd--;

            int len = dataEnd - dataStart;
            // Only inspect streams within a reasonable size
            if (len > 0 && len < 60 * 1024 * 1024)
            {
                byte[]? decompressed = TryDecompress(bytes, dataStart, len);
                if (decompressed != null && decompressed.Length > 0)
                {
                    ExtractTextFromPdfStream(decompressed, sb);
                }
            }

            pos = eIdx + 9;
        }

        return sb.ToString();
    }

    private static byte[]? TryDecompress(byte[] bytes, int offset, int length)
    {
        // 1. Try ZLibStream
        try
        {
            using var ms = new MemoryStream(bytes, offset, length);
            using var zlib = new ZLibStream(ms, CompressionMode.Decompress);
            using var outMs = new MemoryStream();
            zlib.CopyTo(outMs);
            return outMs.ToArray();
        }
        catch
        {
            // fallback
        }

        // 2. Try DeflateStream
        try
        {
            using var ms = new MemoryStream(bytes, offset, length);
            using var def = new DeflateStream(ms, CompressionMode.Decompress);
            using var outMs = new MemoryStream();
            def.CopyTo(outMs);
            return outMs.ToArray();
        }
        catch
        {
            // fallback
        }

        return null;
    }

    private static void ExtractTextFromPdfStream(byte[] streamBytes, StringBuilder output)
    {
        var content = Encoding.Latin1.GetString(streamBytes);
        // Only process streams that contain PDF text blocks
        if (!content.Contains("BT") && !content.Contains("Tj") && !content.Contains("TJ")) return;

        // O(N) linear single-pass scanner without regex backtracking
        int i = 0;
        int len = content.Length;

        while (i < len)
        {
            if (content[i] == '(')
            {
                // Literal string ( ... )
                i++;
                int depth = 1;
                var strSb = new StringBuilder();

                while (i < len && depth > 0)
                {
                    if (content[i] == '\\' && i + 1 < len)
                    {
                        strSb.Append(content[i + 1]);
                        i += 2;
                        continue;
                    }
                    if (content[i] == '(') depth++;
                    else if (content[i] == ')') depth--;

                    if (depth > 0) strSb.Append(content[i]);
                    i++;
                }

                // Check following operator
                while (i < len && (content[i] == ' ' || content[i] == '\t' || content[i] == '\r' || content[i] == '\n')) i++;
                if (i < len && (content[i] == '\'' || (i + 1 < len && content[i] == 'T' && (content[i + 1] == 'j' || content[i + 1] == 'J'))))
                {
                    var text = strSb.ToString().Trim();
                    if (text.Length > 0)
                    {
                        output.Append(text).Append(' ');
                    }
                }
            }
            else if (content[i] == '[')
            {
                // Array string [ (part) -120 (part) ] TJ
                i++;
                var arrSb = new StringBuilder();
                while (i < len && content[i] != ']')
                {
                    if (content[i] == '(')
                    {
                        i++;
                        int depth = 1;
                        while (i < len && depth > 0)
                        {
                            if (content[i] == '\\' && i + 1 < len)
                            {
                                arrSb.Append(content[i + 1]);
                                i += 2;
                                continue;
                            }
                            if (content[i] == '(') depth++;
                            else if (content[i] == ')') depth--;

                            if (depth > 0) arrSb.Append(content[i]);
                            i++;
                        }
                    }
                    else
                    {
                        i++;
                    }
                }
                if (i < len && content[i] == ']') i++;

                // Check following TJ
                while (i < len && (content[i] == ' ' || content[i] == '\t' || content[i] == '\r' || content[i] == '\n')) i++;
                if (i + 1 < len && content[i] == 'T' && content[i + 1] == 'J')
                {
                    var text = arrSb.ToString().Trim();
                    if (text.Length > 0)
                    {
                        output.Append(text).Append(' ');
                    }
                    i += 2;
                }
            }
            else
            {
                if (content[i] == '\n') output.AppendLine();
                i++;
            }
        }
    }

    private static string ExtractFromDocx(string filePath)
    {
        var sb = new StringBuilder();
        using var zip = ZipFile.OpenRead(filePath);
        var entry = zip.GetEntry("word/document.xml");
        if (entry == null) return "";

        using var stream = entry.Open();
        var doc = XDocument.Load(stream);
        XNamespace w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

        foreach (var p in doc.Descendants(w + "p"))
        {
            var lineSb = new StringBuilder();
            foreach (var t in p.Descendants(w + "t"))
            {
                lineSb.Append(t.Value);
            }
            if (lineSb.Length > 0)
            {
                sb.AppendLine(lineSb.ToString().Trim());
            }
        }

        return sb.ToString();
    }

    private static string ExtractFromPptx(string filePath)
    {
        var sb = new StringBuilder();
        using var zip = ZipFile.OpenRead(filePath);
        XNamespace a = "http://schemas.openxmlformats.org/drawingml/2006/main";

        var slideEntries = new List<ZipArchiveEntry>();
        foreach (var entry in zip.Entries)
        {
            if (Regex.IsMatch(entry.FullName, @"^ppt/slides/slide\d+\.xml$"))
            {
                slideEntries.Add(entry);
            }
        }

        slideEntries.Sort((x, y) =>
        {
            int nx = ExtractNumber(x.FullName);
            int ny = ExtractNumber(y.FullName);
            return nx.CompareTo(ny);
        });

        foreach (var entry in slideEntries)
        {
            using var stream = entry.Open();
            var doc = XDocument.Load(stream);

            foreach (var p in doc.Descendants(a + "p"))
            {
                var lineSb = new StringBuilder();
                foreach (var t in p.Descendants(a + "t"))
                {
                    lineSb.Append(t.Value);
                }
                if (lineSb.Length > 0)
                {
                    sb.AppendLine(lineSb.ToString().Trim());
                }
            }
            sb.AppendLine();
        }

        return sb.ToString();
    }

    private static int ExtractNumber(string text)
    {
        var match = Regex.Match(text, @"\d+");
        return match.Success && int.TryParse(match.Value, out int n) ? n : 0;
    }

    private static int IndexOf(byte[] src, byte[] pattern, int start)
    {
        int max = src.Length - pattern.Length;
        for (int i = start; i <= max; i++)
        {
            if (src[i] == pattern[0])
            {
                bool match = true;
                for (int j = 1; j < pattern.Length; j++)
                {
                    if (src[i + j] != pattern[j])
                    {
                        match = false;
                        break;
                    }
                }
                if (match) return i;
            }
        }
        return -1;
    }
}
