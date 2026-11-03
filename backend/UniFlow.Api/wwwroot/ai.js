// ========================================
// UNIFLOW - AI ASSISTANT (INTEGRATED & ENHANCED)
// ========================================
// Load this file AFTER script.js (and auth.js):
//   <script src="./auth.js" defer></script>
//   <script src="./script.js" defer></script>
//   <script src="./ai.js" defer></script>

const AI_CONFIG = {
    endpoint: "/api/assistant/chat",
    useMock: false,          // Connect to ASP.NET Core assistant engine
    timeoutMs: 60000,
    historyLimit: 12
};

let aiMessages = [];
let aiBusy = false;
let aiSelection = {
    courseId: "all",
    fileId: "",
    count: "5",
    difficulty: "Medium",
    type: "mcq"
};

// Quiz interactive tracking: messageIndex -> { questionIndex: { selectedAnswer, isCorrect } }
let aiQuizState = {};

// ========================================
// STYLES
// ========================================

(() => {
    if (document.getElementById("uniflow-ai-styles")) return;

    const css = `
        .ai-page {
            display: flex;
            flex-direction: column;
            gap: 22px;
            animation: aiFadeIn 0.25s ease-out;
        }

        @keyframes aiFadeIn {
            from { opacity: 0; transform: translateY(6px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .ai-hero {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 24px;
            padding: 28px 32px;
            border-radius: 20px;
            color: #ffffff;
            background: linear-gradient(135deg, #0d1b34 0%, #15294e 55%, #3d2f85 100%);
            position: relative;
            overflow: hidden;
            box-shadow: 0 10px 30px rgba(13, 27, 52, 0.12);
        }

        .ai-hero::after {
            content: "";
            position: absolute;
            right: -60px;
            top: -70px;
            width: 260px;
            height: 260px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(90, 145, 255, 0.28), transparent 70%);
            pointer-events: none;
        }

        .ai-hero > * { position: relative; z-index: 1; }
        .ai-eyebrow {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            font-size: 11px;
            letter-spacing: 1.4px;
            font-weight: 800;
            color: #9ec5ff;
            text-transform: uppercase;
        }
        .ai-hero h1 {
            margin: 6px 0 8px;
            font-size: 26px;
            font-weight: 700;
            color: #ffffff;
        }
        .ai-hero p {
            margin: 0;
            color: #cdd9ef;
            font-size: 13.5px;
            line-height: 1.65;
            max-width: 600px;
        }
        .ai-demo-badge {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: rgba(255, 214, 102, 0.18);
            color: #ffe699;
            border: 1px solid rgba(255, 214, 102, 0.35);
            border-radius: 999px;
            padding: 3px 10px;
            font-size: 11px;
            font-weight: 700;
            margin-top: 8px;
        }
        .ai-demo-badge::before {
            content: "✦";
            font-size: 10px;
        }

        .ai-hero-icon {
            width: 72px;
            height: 72px;
            border-radius: 20px;
            display: grid;
            place-items: center;
            font-size: 36px;
            background: rgba(255, 255, 255, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.2);
            flex-shrink: 0;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
        }

        .ai-layout {
            display: grid;
            grid-template-columns: 1fr 340px;
            gap: 22px;
            align-items: start;
        }

        .ai-chat-card, .ai-side-card {
            background: #ffffff;
            border: 1px solid #e3eaf4;
            border-radius: 18px;
            box-shadow: 0 4px 20px rgba(13, 27, 52, 0.04);
        }

        .ai-chat-card {
            display: flex;
            flex-direction: column;
            height: calc(100vh - 190px);
            min-height: 560px;
            overflow: hidden;
        }

        .ai-messages {
            flex: 1;
            overflow-y: auto;
            padding: 22px;
            display: flex;
            flex-direction: column;
            gap: 16px;
            scroll-behavior: smooth;
            background: #fafcff;
        }

        .ai-msg {
            display: flex;
            gap: 12px;
            max-width: 90%;
            animation: aiFadeIn 0.2s ease-out;
        }
        .ai-msg.user {
            align-self: flex-end;
            flex-direction: row-reverse;
        }

        .ai-avatar {
            width: 36px;
            height: 36px;
            border-radius: 12px;
            flex-shrink: 0;
            display: grid;
            place-items: center;
            font-size: 17px;
            background: #eaf1ff;
            color: #2f6fe0;
            border: 1px solid #d5e3fc;
            box-shadow: 0 2px 6px rgba(47, 111, 224, 0.1);
        }
        .ai-msg.user .ai-avatar {
            background: #2f6fe0;
            color: #ffffff;
            font-size: 12px;
            font-weight: 800;
            border-color: #265ec4;
        }

        .ai-bubble {
            padding: 13px 17px;
            border-radius: 16px;
            font-size: 13.5px;
            line-height: 1.65;
            background: #ffffff;
            color: #14233f;
            min-width: 0;
            overflow-wrap: anywhere;
            border: 1px solid #e3eaf4;
            box-shadow: 0 2px 8px rgba(13, 27, 52, 0.03);
        }
        .ai-msg.user .ai-bubble {
            background: #2f6fe0;
            color: #ffffff;
            border-color: #2f6fe0;
            border-bottom-right-radius: 4px;
            box-shadow: 0 3px 12px rgba(47, 111, 224, 0.25);
        }
        .ai-msg.assistant .ai-bubble {
            border-top-left-radius: 4px;
        }
        .ai-msg.error .ai-bubble {
            background: #fff5f5;
            color: #b3261e;
            border-color: #f7c5c5;
        }

        .ai-bubble p { margin: 0 0 9px; }
        .ai-bubble p:last-child { margin-bottom: 0; }
        .ai-bubble ul { margin: 6px 0 10px; padding-left: 20px; }
        .ai-bubble li { margin-bottom: 4px; }
        .ai-bubble code {
            background: rgba(13, 27, 52, 0.07);
            padding: 2px 6px;
            border-radius: 6px;
            font-size: 12.5px;
            font-family: monospace;
        }
        .ai-msg.user .ai-bubble code {
            background: rgba(255, 255, 255, 0.2);
            color: #ffffff;
        }

        .ai-disclosure-tag {
            display: inline-block;
            background: #f1f4f9;
            color: #576781;
            border: 1px solid #dbe3ee;
            border-radius: 6px;
            padding: 2px 8px;
            font-size: 11px;
            font-weight: 700;
            margin-bottom: 10px;
        }

        /* Quick Pills / Suggestions */
        .ai-quick-pills {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            background: #ffffff;
            border-top: 1px solid #edf2f9;
            overflow-x: auto;
            scrollbar-width: none;
        }
        .ai-quick-pills::-webkit-scrollbar { display: none; }
        .ai-pill {
            background: #f1f5fb;
            border: 1px solid #dbe4f2;
            color: #1e3a6d;
            border-radius: 20px;
            padding: 5px 12px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            white-space: nowrap;
            transition: all 0.15s ease;
            display: inline-flex;
            align-items: center;
            gap: 5px;
        }
        .ai-pill:hover {
            background: #2f6fe0;
            color: #ffffff;
            border-color: #2f6fe0;
        }

        /* Composer */
        .ai-composer {
            border-top: 1px solid #e3eaf4;
            padding: 12px 16px;
            display: flex;
            gap: 10px;
            align-items: flex-end;
            background: #ffffff;
        }
        .ai-composer textarea {
            flex: 1;
            resize: none;
            max-height: 120px;
            min-height: 44px;
            padding: 11px 14px;
            border: 1.5px solid #e3eaf4;
            border-radius: 12px;
            font: inherit;
            font-size: 13.5px;
            outline: none;
            background: #fbfcfe;
            color: #14233f;
            box-sizing: border-box;
            transition: border-color 0.15s, box-shadow 0.15s;
        }
        .ai-composer textarea:focus {
            border-color: #2f6fe0;
            box-shadow: 0 0 0 3px rgba(47, 111, 224, 0.12);
            background: #ffffff;
        }
        .ai-send {
            border: none;
            border-radius: 12px;
            padding: 0 20px;
            height: 44px;
            cursor: pointer;
            color: #ffffff;
            font-weight: 700;
            font-size: 13.5px;
            background: linear-gradient(135deg, #2f6fe0, #1b51b3);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            transition: opacity 0.15s, transform 0.1s;
        }
        .ai-send:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(47, 111, 224, 0.3);
        }
        .ai-send:disabled {
            opacity: 0.5;
            cursor: not-allowed;
            transform: none;
        }

        /* Sidebar Card */
        .ai-side-card {
            padding: 22px;
            display: flex;
            flex-direction: column;
            gap: 16px;
        }
        .ai-side-card h3 {
            margin: 0;
            font-size: 16px;
            font-weight: 700;
            color: #14233f;
        }
        .ai-side-card .ai-side-note {
            margin: 0;
            font-size: 12.5px;
            color: #7a8aa3;
            line-height: 1.55;
        }

        /* Active Lecture Preview Box */
        .ai-lecture-preview {
            background: #f4f8ff;
            border: 1px solid #cfe0fc;
            border-radius: 12px;
            padding: 12px 14px;
            display: flex;
            align-items: center;
            gap: 12px;
        }
        .ai-lecture-preview-icon {
            width: 36px;
            height: 36px;
            border-radius: 9px;
            background: #2f6fe0;
            color: #ffffff;
            display: grid;
            place-items: center;
            font-weight: 800;
            font-size: 12px;
            flex-shrink: 0;
        }
        .ai-lecture-preview-meta {
            min-width: 0;
            flex: 1;
        }
        .ai-lecture-preview-title {
            font-size: 13px;
            font-weight: 700;
            color: #14233f;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .ai-lecture-preview-sub {
            font-size: 11.5px;
            color: #5c6f8c;
            margin-top: 2px;
        }

        .ai-field {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .ai-field label {
            font-size: 12px;
            font-weight: 700;
            color: #14233f;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .ai-field select {
            padding: 10px 12px;
            border: 1.5px solid #e3eaf4;
            border-radius: 10px;
            background: #fbfcfe;
            font: inherit;
            font-size: 13px;
            color: #14233f;
            outline: none;
            width: 100%;
            box-sizing: border-box;
            cursor: pointer;
            transition: border-color 0.15s;
        }
        .ai-field select:focus {
            border-color: #2f6fe0;
        }
        .ai-row {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 8px;
        }
        .ai-divider {
            height: 1px;
            background: #edf1f8;
            margin: 2px 0;
        }

        .ai-action {
            width: 100%;
            text-align: left;
            border: 1.5px solid #e3eaf4;
            background: #ffffff;
            border-radius: 12px;
            padding: 11px 13px;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 12px;
            font: inherit;
            color: #14233f;
            transition: all 0.15s ease;
        }
        .ai-action:hover:not(:disabled) {
            border-color: #2f6fe0;
            background: #f4f8ff;
            transform: translateY(-1px);
            box-shadow: 0 3px 10px rgba(47, 111, 224, 0.08);
        }
        .ai-action:disabled {
            opacity: 0.5;
            cursor: not-allowed;
            transform: none;
        }
        .ai-action-icon {
            font-size: 20px;
            flex-shrink: 0;
        }
        .ai-action strong {
            display: block;
            font-size: 13px;
            font-weight: 700;
        }
        .ai-action small {
            color: #7a8aa3;
            font-size: 11.5px;
        }

        /* Lectures Table */
        .ai-table-wrap {
            overflow-x: auto;
            margin-top: 10px;
            border: 1px solid #e3eaf4;
            border-radius: 12px;
            background: #ffffff;
        }
        .ai-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
        }
        .ai-table th {
            text-align: left;
            background: #f2f6fc;
            color: #14233f;
            padding: 10px 12px;
            white-space: nowrap;
            font-weight: 700;
            border-bottom: 1px solid #e3eaf4;
        }
        .ai-table td {
            padding: 10px 12px;
            border-top: 1px solid #edf1f8;
            color: #33425f;
            vertical-align: middle;
        }
        .ai-table tr:hover td {
            background: #f9fbfe;
        }
        .ai-table-badge {
            display: inline-block;
            background: #e9f0fc;
            color: #2f6fe0;
            padding: 2px 7px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 700;
        }
        .ai-table-select-btn {
            border: 1px solid #2f6fe0;
            background: #ffffff;
            color: #2f6fe0;
            border-radius: 8px;
            padding: 4px 9px;
            font-size: 11.5px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.15s ease;
        }
        .ai-table-select-btn:hover {
            background: #2f6fe0;
            color: #ffffff;
        }

        /* Interactive Quiz Card */
        .ai-questions {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-top: 10px;
        }
        .ai-question {
            background: #ffffff;
            border: 1px solid #e3eaf4;
            border-radius: 14px;
            padding: 14px 16px;
            box-shadow: 0 2px 8px rgba(13, 27, 52, 0.02);
        }
        .ai-question-head {
            font-weight: 700;
            color: #14233f;
            margin-bottom: 10px;
            font-size: 13.5px;
            line-height: 1.5;
        }
        .ai-question-head small {
            color: #2f6fe0;
            font-weight: 800;
            margin-right: 6px;
            background: #eaf1ff;
            padding: 2px 6px;
            border-radius: 6px;
            font-size: 11px;
        }

        .ai-options {
            list-style: none;
            margin: 0 0 10px;
            padding: 0;
            display: grid;
            gap: 7px;
        }
        .ai-option-btn {
            width: 100%;
            text-align: left;
            padding: 9px 12px;
            background: #f4f7fc;
            border: 1.5px solid #e3eaf4;
            border-radius: 10px;
            font: inherit;
            font-size: 13px;
            color: #14233f;
            cursor: pointer;
            transition: all 0.15s ease;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
        .ai-option-btn:hover:not(:disabled) {
            background: #eaf2ff;
            border-color: #2f6fe0;
        }
        .ai-option-btn.correct {
            background: #ebf9f1 !important;
            border-color: #2da44e !important;
            color: #176b42 !important;
            font-weight: 600;
        }
        .ai-option-btn.incorrect {
            background: #ffeef0 !important;
            border-color: #cf222e !important;
            color: #a40e26 !important;
        }
        .ai-option-btn:disabled {
            cursor: default;
        }

        .ai-reveal {
            border: 1px solid #d7e3f7;
            background: #ffffff;
            color: #2f6fe0;
            border-radius: 8px;
            padding: 5px 11px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            transition: background 0.15s;
        }
        .ai-reveal:hover {
            background: #eef4ff;
        }
        .ai-answer {
            display: none;
            margin-top: 10px;
            padding: 10px 14px;
            background: #f4fbf7;
            border: 1px solid #c8ecd7;
            border-radius: 10px;
            font-size: 13px;
            color: #176b42;
        }
        .ai-answer.visible {
            display: block;
        }

        .ai-quiz-score-bar {
            margin-top: 10px;
            padding: 9px 14px;
            background: #f0f4fa;
            border-radius: 10px;
            font-size: 12.5px;
            font-weight: 700;
            color: #233a60;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        /* Typing Dots */
        .ai-typing {
            display: inline-flex;
            gap: 5px;
            padding: 6px 4px;
        }
        .ai-typing span {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #9db2d4;
            animation: aiDot 1.2s infinite ease-in-out;
        }
        .ai-typing span:nth-child(2) { animation-delay: 0.18s; }
        .ai-typing span:nth-child(3) { animation-delay: 0.36s; }
        @keyframes aiDot {
            0%, 80%, 100% { opacity: 0.3; transform: translateY(0); }
            40% { opacity: 1; transform: translateY(-4px); }
        }

        @media (max-width: 1020px) {
            .ai-layout { grid-template-columns: 1fr; }
            .ai-chat-card { height: 65vh; min-height: 480px; }
            .ai-hero-icon { display: none; }
        }
    `;

    const style = document.createElement("style");
    style.id = "uniflow-ai-styles";
    style.textContent = css;
    document.head.appendChild(style);
})();

// ========================================
// HELPERS & METADATA ACCESS
// ========================================

function aiFormatSize(bytes) {
    const num = Number(bytes);
    if (!num || isNaN(num)) return "0 B";
    if (num < 1024) return num + " B";
    if (num < 1024 * 1024) return (num / 1024).toFixed(1) + " KB";
    return (num / (1024 * 1024)).toFixed(1) + " MB";
}

function aiFormatDate(iso) {
    if (!iso) return "—";
    const date = new Date(iso);
    return isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function aiGetCourseName(courseId) {
    if (typeof getCourse === "function") {
        const c = getCourse(courseId);
        if (c && c.name) return c.name;
    }
    if (typeof liveCourses !== "undefined" && Array.isArray(liveCourses)) {
        const c = liveCourses.find(item => item.id === courseId);
        if (c && c.name) return c.name;
    }
    return courseId || "General Course";
}

function aiGetCourseList() {
    const map = new Map();
    if (typeof getCourses === "function") {
        const base = getCourses() || [];
        base.forEach(c => {
            if (c && c.id) map.set(c.id, c.name);
        });
    }
    if (typeof files !== "undefined" && Array.isArray(files)) {
        files.forEach(f => {
            if (f && f.courseId && !map.has(f.courseId)) {
                map.set(f.courseId, f.courseName || f.courseId);
            }
        });
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
}

function aiGetLectures(courseId = "all") {
    if (typeof files === "undefined" || !Array.isArray(files)) return [];

    return files.filter(file => {
        const isLecture = (file.category || "").trim().toLowerCase() === "lectures";
        const matchesCourse = courseId === "all" || file.courseId === courseId;
        return isLecture && matchesCourse;
    });
}

function aiGetAllUploadedFiles(courseId = "all") {
    if (typeof files === "undefined" || !Array.isArray(files)) return [];
    return files.filter(file => courseId === "all" || file.courseId === courseId);
}

function aiGetSelectedLecture() {
    if (!aiSelection.fileId) return null;
    const list = typeof files !== "undefined" && Array.isArray(files) ? files : [];
    return list.find(f => f.id === aiSelection.fileId) || null;
}

// Mini markdown formatter
function aiFormatText(text) {
    const escaped = typeof escapeHTML === "function"
        ? escapeHTML(String(text ?? ""))
        : String(text ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));

    const lines = escaped.split("\n");
    let html = "";
    let inList = false;

    const inline = value => value
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>");

    lines.forEach(line => {
        const bullet = line.match(/^\s*[-•]\s+(.*)$/);

        if (bullet) {
            if (!inList) { html += "<ul>"; inList = true; }
            html += "<li>" + inline(bullet[1]) + "</li>";
            return;
        }

        if (inList) { html += "</ul>"; inList = false; }
        if (line.trim()) html += "<p>" + inline(line) + "</p>";
    });

    if (inList) html += "</ul>";
    return html;
}

function aiTableHTML(table) {
    if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows)) return "";

    const escapeFn = typeof escapeHTML === "function" ? escapeHTML : s => s;

    return `
        <div class="ai-table-wrap">
            <table class="ai-table">
                <thead>
                    <tr>${table.columns.map(c => `<th>${escapeFn(c)}</th>`).join("")}</tr>
                </thead>
                <tbody>
                    ${table.rows.map(row => `
                        <tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function aiQuestionsHTML(questions, messageIndex) {
    if (!Array.isArray(questions) || !questions.length) return "";

    const escapeFn = typeof escapeHTML === "function" ? escapeHTML : s => s;
    const labels = { mcq: "MCQ", tf: "True / False", short: "Short Answer" };

    const qState = aiQuizState[messageIndex] || {};
    let answeredCount = 0;
    let correctCount = 0;

    questions.forEach((q, i) => {
        if (qState[i]) {
            answeredCount++;
            if (qState[i].isCorrect) correctCount++;
        }
    });

    return `
        <div class="ai-questions">
            ${questions.map((q, index) => {
                const userChoice = qState[index]?.selectedAnswer;
                const isAnswered = typeof userChoice !== "undefined";

                return `
                    <div class="ai-question" id="ai-q-${messageIndex}-${index}">
                        <div class="ai-question-head">
                            <small>Q${index + 1} · ${escapeFn(labels[q.type] || "Practice")}</small>
                            ${escapeFn(q.question)}
                        </div>

                        ${Array.isArray(q.options) && q.options.length ? `
                            <div class="ai-options">
                                ${q.options.map((option, i) => {
                                    const optLetter = String.fromCharCode(65 + i);
                                    let btnClass = "ai-option-btn";

                                    if (isAnswered) {
                                        const isThisCorrect = (q.answer === optLetter || q.answer === option || (q.type === "tf" && String(q.answer).toLowerCase() === String(option).toLowerCase()));
                                        const isThisSelected = (userChoice === optLetter || userChoice === option || (qState[index]?.selectedValue && qState[index].selectedValue === option));

                                        if (isThisCorrect) {
                                            btnClass += " correct";
                                        } else if (isThisSelected) {
                                            btnClass += " incorrect";
                                        }
                                    }

                                    const isCorrectOpt = isAnswered && (q.answer === optLetter || q.answer === option || (q.type === "tf" && String(q.answer).toLowerCase() === String(option).toLowerCase()));
                                    const isSelectedOpt = isAnswered && (userChoice === optLetter || userChoice === option || (qState[index]?.selectedValue && qState[index].selectedValue === option));

                                    return `
                                        <button type="button" class="${btnClass}"
                                            ${isAnswered ? "disabled" : ""}
                                            data-ai-answer-click="${messageIndex}-${index}-${optLetter}"
                                            data-ai-option-val="${escapeFn(option)}">
                                            <span><strong>${optLetter}.</strong> ${escapeFn(option)}</span>
                                            ${isCorrectOpt ? "<span>✓ Correct</span>" : ""}
                                            ${isSelectedOpt && !isCorrectOpt ? "<span>✗</span>" : ""}
                                        </button>
                                    `;
                                }).join("")}
                            </div>
                        ` : ""}

                        <div style="display: flex; gap: 8px; align-items: center; margin-top: 6px;">
                            <button type="button" class="ai-reveal"
                                data-ai-reveal="${messageIndex}-${index}">
                                Show Answer
                            </button>
                        </div>

                        <div class="ai-answer ${isAnswered ? "visible" : ""}" id="ai-answer-${messageIndex}-${index}">
                            <strong>Correct Answer:</strong> ${escapeFn(q.answer)}
                            ${q.explanation ? `<br><span>💡 ${escapeFn(q.explanation)}</span>` : ""}
                        </div>
                    </div>
                `;
            }).join("")}

            ${questions.length > 0 ? `
                <div class="ai-quiz-score-bar">
                    <span>Quiz Progress: <strong>${answeredCount} / ${questions.length} answered</strong></span>
                    <span>Score: <strong>${correctCount} Correct</strong></span>
                </div>
            ` : ""}
        </div>
    `;
}

function aiMessageHTML(message, index) {
    const isUser = message.role === "user";

    return `
        <div class="ai-msg ${message.role} ${message.error ? "error" : ""}">
            <div class="ai-avatar">${isUser ? "You" : "🤖"}</div>
            <div class="ai-bubble">
                ${message.disclosure ? `<div class="ai-disclosure-tag">${escapeHTML(message.disclosure)}</div>` : ""}
                ${aiFormatText(message.text)}
                ${aiTableHTML(message.table)}
                ${aiQuestionsHTML(message.questions, index)}
            </div>
        </div>
    `;
}

// ========================================
// SERVICE LAYER (MOCK & DETERMINISTIC ENGINE)
// ========================================

async function aiCallBackend(payload) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AI_CONFIG.timeoutMs);

    try {
        const fetchFn = typeof window.uniflowApiFetch === "function" ? window.uniflowApiFetch : fetch;
        const response = await fetchFn(AI_CONFIG.endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error("Server responded with " + response.status);
        }

        return await response.json();
    } finally {
        clearTimeout(timer);
    }
}

// Deterministic local demo responder.
// Adheres strictly to the requirement: does NOT pretend that templates are real AI inference.
async function aiMockRespond(payload) {
    await new Promise(resolve => setTimeout(resolve, 450));

    const file = aiGetSelectedLecture() || (typeof files !== "undefined" ? files.find(f => f.id === payload.fileId) : null);
    const courseName = file ? aiGetCourseName(file.courseId) : "General Course";

    // 1. Explain action
    if (payload.action === "explain") {
        if (!file) {
            return {
                reply:
                    "⚠️ **No lecture selected**\n" +
                    "Please select a lecture from the **Lecture Context** panel on the right so I can generate a structured outline for you.",
                disclosure: "Demo Mode · Local Assistant"
            };
        }

        const rawTitle = file.name.replace(/\.[^/.]+$/, "");
        const cleanTopic = rawTitle.replace(/^(\d+[\s\-_.]+)/, "").replace(/[-_]+/g, " ").trim();
        const ext = (file.name.split(".").pop() || "FILE").toUpperCase();

        return {
            disclosure: "Demo Mode · Deterministic Local Template Based on File Metadata",
            reply:
                `### 📖 Lecture Study Guide: **${file.name}**\n\n` +
                `*This summary is deterministically constructed from the uploaded file metadata and curriculum structure. No neural inference engine is active.*\n\n` +
                `**File Details:**\n` +
                `- **Course:** ${courseName}\n` +
                `- **Topic Scope:** ${cleanTopic || rawTitle}\n` +
                `- **Format & Size:** ${ext} (${aiFormatSize(file.size)})\n` +
                `- **Added Date:** ${aiFormatDate(file.addedAt)}\n\n` +
                `**Key Learning Objectives for this Topic:**\n` +
                `- Understand foundational concepts and terminology in **${cleanTopic}**.\n` +
                `- Identify core architectural/theoretical trade-offs discussed in **${courseName}**.\n` +
                `- Relate practical implementation examples to class assignments and section work.\n\n` +
                `**Recommended Study Steps:**\n` +
                `- Review lecture slides focusing on definitions and primary theorems.\n` +
                `- Generate sample practice questions using the **Generate Questions** button.\n` +
                `- Verify cross-references in companion section notes and past exams.`
        };
    }

    // 2. Quiz action
    if (payload.action === "quiz") {
        if (!file) {
            return {
                reply:
                    "⚠️ **No lecture selected**\n" +
                    "Please select a lecture from the right panel before generating questions.",
                disclosure: "Demo Mode · Local Assistant"
            };
        }

        const count = Math.min(Math.max(Number(payload.options?.count || 5), 1), 10);
        const difficulty = payload.options?.difficulty || "Medium";
        const type = payload.options?.type || "mcq";
        const rawTitle = file.name.replace(/\.[^/.]+$/, "");
        const cleanTopic = rawTitle.replace(/^(\d+[\s\-_.]+)/, "").replace(/[-_]+/g, " ").trim();

        const generatedQuestions = aiGenerateDeterministicQuiz(cleanTopic, courseName, count, difficulty, type);

        return {
            disclosure: `Demo Mode · Deterministic ${difficulty} Practice Questions (${count} ${type.toUpperCase()})`,
            reply:
                `Here are **${generatedQuestions.length} practice questions** tailored to **"${file.name}"** (${courseName}).\n` +
                `Click an option to test your knowledge with immediate feedback!`,
            questions: generatedQuestions
        };
    }

    // 3. Fallback / General chat
    return {
        disclosure: "Demo Mode · Local Assistant",
        reply:
            `I am running in **local demo mode** with \`AI_CONFIG.useMock = true\`.\n\n` +
            `Available local deterministic features:\n` +
            `- **Lectures Table:** View all uploaded files across your courses.\n` +
            `- **Explain Lecture:** Generate a structured study overview from metadata.\n` +
            `- **Practice Quiz:** Generate interactive self-test questions (MCQ, True/False, Short).\n\n` +
            `*To answer open-ended conversational queries, a backend AI inference service must be configured.*`
    };
}

// Generate realistic questions deterministically based on topic and course
function aiGenerateDeterministicQuiz(topic, courseName, count, difficulty, type) {
    const bank = [];

    if (type === "tf") {
        bank.push(
            {
                type: "tf",
                question: `In ${courseName}, the core concepts of "${topic}" require validation against formal system specifications.`,
                options: ["True", "False"],
                answer: "True",
                explanation: `True. In ${courseName}, topic concepts must align with the foundational requirements and constraints of the architecture.`
            },
            {
                type: "tf",
                question: `"${topic}" assumes that resource constraints and environmental factors can be completely ignored in practice.`,
                options: ["True", "False"],
                answer: "False",
                explanation: "False. Real-world applications must always account for latency, resource boundaries, and external failure modes."
            },
            {
                type: "tf",
                question: `A key goal of studying "${topic}" is improving system reliability and reducing architectural complexity.`,
                options: ["True", "False"],
                answer: "True",
                explanation: "True. Sound foundational principles directly aim to optimize maintainability, throughput, and robustness."
            },
            {
                type: "tf",
                question: `Applying techniques from "${topic}" eliminates the need for ongoing testing and monitoring.`,
                options: ["True", "False"],
                answer: "False",
                explanation: "False. Continuous verification and performance evaluation remain necessary across all modern systems."
            },
            {
                type: "tf",
                question: `Theoretical models in "${topic}" provide formal abstractions to analyze scalability and correctness.`,
                options: ["True", "False"],
                answer: "True",
                explanation: "True. Abstraction models isolate core variables to verify expected behavior under scale."
            }
        );
    } else if (type === "short") {
        bank.push(
            {
                type: "short",
                question: `What is the primary objective of studying "${topic}" in ${courseName}?`,
                answer: "To understand core theoretical foundations and apply robust design patterns.",
                explanation: "Mastering foundational concepts provides the baseline for advanced engineering and problem-solving."
            },
            {
                type: "short",
                question: `Name one critical metric used to evaluate systems built with "${topic}".`,
                answer: "Throughput, latency, correctness, or fault-tolerance.",
                explanation: "Performance metrics assess whether the theoretical model meets practical quality benchmarks."
            },
            {
                type: "short",
                question: `How does "${topic}" handle component failure or unexpected edge cases?`,
                answer: "Through graceful degradation, redundancy, and validated exception policies.",
                explanation: "Resilient systems anticipate anomalies and isolate faults to protect overall continuity."
            },
            {
                type: "short",
                question: `Why is abstraction essential when modeling "${topic}"?`,
                answer: "It hides low-level complexity to enable modular analysis.",
                explanation: "Abstraction allows engineers to reason about high-level behavior without getting lost in implementation specifics."
            },
            {
                type: "short",
                question: `What is the relationship between "${topic}" and modern software scalability?`,
                answer: "Foundational rules dictate how workload can be distributed without bottlenecks.",
                explanation: "Scalability depends directly on minimizing shared state and eliminating sequential synchronization."
            }
        );
    } else {
        // Default MCQ
        bank.push(
            {
                type: "mcq",
                question: `What is the central concept addressed in the lecture on "${topic}"?`,
                options: [
                    `Foundational principles and operational mechanisms of ${topic}`,
                    "Unrelated administrative guidelines for Sphinx University",
                    "Deprecated legacy database backup strategies",
                    "Random non-deterministic computational processes"
                ],
                answer: "A",
                explanation: `Option A correctly reflects the core focus of the lecture materials on ${topic}.`
            },
            {
                type: "mcq",
                question: `Which quality attribute is most directly influenced by the methods in "${topic}"?`,
                options: [
                    "System performance, reliability, and modular clarity",
                    "Font selection on presentation slides",
                    "External network hardware manufacturing cost",
                    "Physical room temperature during examinations"
                ],
                answer: "A",
                explanation: "Academic study in computing focuses on throughput, reliability, safety, and modularity."
            },
            {
                type: "mcq",
                question: `When implementing solutions based on "${topic}" in ${courseName}, which trade-off is common?`,
                options: [
                    "Balancing computational complexity against execution latency",
                    "Choosing between paper notebooks versus text editors",
                    "Eliminating all code documentation entirely",
                    "Running tests only after deployment"
                ],
                answer: "A",
                explanation: "Algorithmic design consistently evaluates space/time complexity against operational responsiveness."
            },
            {
                type: "mcq",
                question: `Why is thorough validation critical when applying principles from "${topic}"?`,
                options: [
                    "To prevent cascading failures and guarantee correctness under edge cases",
                    "Because software never behaves deterministically",
                    "Only to fulfill formal assignment submission guidelines",
                    "It is optional and rarely recommended in production"
                ],
                answer: "A",
                explanation: "Validation protects against boundary condition errors and unexpected input variations."
            },
            {
                type: "mcq",
                question: `How does "${topic}" connect to other subjects in the ${courseName} curriculum?`,
                options: [
                    "It establishes theoretical building blocks utilized in subsequent sections and labs",
                    "It is completely isolated from all other computer science courses",
                    "It replaces all practical programming exercises with rote memorization",
                    "It applies only to non-digital physical computing"
                ],
                answer: "A",
                explanation: "University curricula build sequentially upon introductory theory toward applied development."
            },
            {
                type: "mcq",
                question: `At a ${difficulty} level, what should a student master first regarding "${topic}"?`,
                options: [
                    "Core definitions, state transitions, and governing assumptions",
                    "Memorizing compiler binary opcodes",
                    "Re-implementing the operating system kernel from scratch",
                    "Overriding all built-in safety controls"
                ],
                answer: "A",
                explanation: "Mastery begins with clear conceptual vocabulary and an understanding of underlying constraints."
            },
            {
                type: "mcq",
                question: `What distinguishes effective practice in "${topic}" from superficial review?`,
                options: [
                    "Active recall, self-testing, and analyzing counter-examples",
                    "Passively highlighting text without testing comprehension",
                    "Skipping all exercises and reviewing only the title slide",
                    "Reading only the first paragraph of every chapter"
                ],
                answer: "A",
                explanation: "Cognitive research confirms that active self-assessment is dramatically more effective for retention."
            },
            {
                type: "mcq",
                question: `In real-world deployment, how should models from "${topic}" be monitored?`,
                options: [
                    "With continuous health metrics, logging, and automated alerts",
                    "By ignoring exceptions unless the system crashes entirely",
                    "By manual inspection once every academic year",
                    "Monitoring is unnecessary once code is compiled"
                ],
                answer: "A",
                explanation: "Production architectures rely on continuous telemetry to maintain service availability."
            },
            {
                type: "mcq",
                question: `Which strategy best helps resolve ambiguity when reviewing "${topic}"?`,
                options: [
                    "Consulting course slides, asking section instructors, and solving practice problems",
                    "Guessing without checking reference materials",
                    "Removing ambiguous sections from study notes",
                    "Waiting until the final exam to clarify concepts"
                ],
                answer: "A",
                explanation: "Proactive clarification with faculty and structured practice prevents misconceptions."
            },
            {
                type: "mcq",
                question: `What is the expected long-term takeaway from "${topic}" for a student?`,
                options: [
                    "A disciplined problem-solving approach applicable to scalable software systems",
                    "Transient knowledge forgotten after the semester ends",
                    "Specific keyboard shortcuts for a single editor",
                    "A collection of unverified code snippets"
                ],
                answer: "A",
                explanation: "Foundational university education instills enduring engineering principles."
            }
        );
    }

    return bank.slice(0, count);
}

async function aiRequest(payload) {
    if (AI_CONFIG.useMock) {
        return await aiMockRespond(payload);
    }
    try {
        return await aiCallBackend(payload);
    } catch (err) {
        console.warn("Backend assistant call failed, falling back to local grounded engine:", err);
        return await aiMockRespond(payload);
    }
}

// ========================================
// ACTIONS & INTENT
// ========================================

function aiBuildLecturesTable() {
    const lectures = aiGetLectures(aiSelection.courseId);
    const escapeFn = typeof escapeHTML === "function" ? escapeHTML : s => s;

    if (!lectures.length) {
        const allCourseFiles = aiGetAllUploadedFiles(aiSelection.courseId);
        const courseLabel = aiSelection.courseId !== "all" ? ` for "${aiGetCourseName(aiSelection.courseId)}"` : "";

        return {
            reply:
                `I couldn't find any files in the **Lectures** category${courseLabel}.\n\n` +
                (allCourseFiles.length
                    ? `*Note: You have ${allCourseFiles.length} other file(s) uploaded in categories like Sections/Exams. Make sure to categorize lecture slides as **"Lectures"** during upload.*`
                    : `Upload a course file in the **Lectures** category to view it here.`),
            table: null
        };
    }

    const courseLabel = aiSelection.courseId !== "all"
        ? ` for **${aiGetCourseName(aiSelection.courseId)}**`
        : " across all courses";

    let totalBytes = 0;
    lectures.forEach(f => { totalBytes += (f.size || 0); });

    return {
        reply: `Here are the **${lectures.length} uploaded lecture${lectures.length === 1 ? "" : "s"}**${courseLabel} (Total: ${aiFormatSize(totalBytes)}):`,
        table: {
            columns: ["#", "Lecture Name", "Course", "Type", "Added", "Size", "Action"],
            rows: lectures.map((file, index) => {
                const ext = (file.name.split(".").pop() || "FILE").toUpperCase();
                const courseName = aiGetCourseName(file.courseId);

                return [
                    String(index + 1),
                    `<strong>${escapeFn(file.name)}</strong>`,
                    escapeFn(courseName),
                    `<span class="ai-table-badge">${escapeFn(ext)}</span>`,
                    escapeFn(aiFormatDate(file.addedAt)),
                    escapeFn(aiFormatSize(file.size)),
                    `<button type="button" class="ai-table-select-btn" data-ai-pick-file="${escapeFn(file.id)}">Select</button>`
                ];
            })
        }
    };
}

function aiDetectIntent(text) {
    const value = text.toLowerCase().trim();

    if (/^(clear|reset|مسح|امسح|جديد)$/i.test(value)) return "clear";
    if (/^(help|مساعدة|ماذا تستطيع|capabilities)$/i.test(value)) return "help";
    if (/^(courses|المواد|المقررات|show courses)$/i.test(value)) return "courses";
    if (/^(upload|رفع|اضافة|إضافة|how to upload)$/i.test(value)) return "upload";
    if (/^(table|list|جدول|المحاضرات|محاضرات|اعرض|قائمة|show lectures|list lectures)$/i.test(value)) return "table";

    // Whole lecture summary/outline intent
    if (/^(explain|summarize|summary|overview|اشرح|شرح|لخص|تلخيص|عن ماذا تدور)(\s+(lecture|the lecture|this lecture|this|المحاضرة|الملف))?$/i.test(value)) {
        return "explain";
    }

    // Quiz generation intent
    if (/^(quiz|practice quiz|generate quiz|test|exam|اختبار|أسئلة|اسئلة|امتحان|تدريب)(\s+(me|questions|اختبار|اسئلة))?$/i.test(value)) {
        return "quiz";
    }

    // Default to concept Q&A or chat
    return "chat";
}

async function aiSend(text, forcedAction = null) {
    if (aiBusy) return;

    const clean = (text || "").trim();
    const action = forcedAction || aiDetectIntent(clean);

    if (!clean && !forcedAction) return;

    const labels = {
        table: "Show me the table of uploaded lectures",
        explain: "Explain the selected lecture",
        quiz: "Generate practice questions for the selected lecture",
        clear: "Clear conversation history",
        help: "What can you help me with?",
        courses: "Show my available courses",
        upload: "How do I upload new lecture files?"
    };

    aiMessages.push({ role: "user", text: clean || labels[forcedAction] || clean });

    // Handle instant local intents
    if (action === "clear") {
        aiMessages = [];
        aiQuizState = {};
        aiInitWelcomeMessage();
        aiRefreshMessages();
        return;
    }

    if (action === "table") {
        const tableResult = aiBuildLecturesTable();
        aiMessages.push({ role: "assistant", ...tableResult });
        aiRefreshMessages();
        return;
    }

    if (action === "help") {
        aiMessages.push({
            role: "assistant",
            disclosure: "UniFlow AI Assistant Guide",
            text:
                "### 🤖 UniFlow Assistant Capabilities\n\n" +
                "Here is how you can use me to study:\n" +
                "- **📋 Lectures Table:** Type `show lectures` or click **Lectures table** to inspect uploaded materials.\n" +
                "- **📖 Explain Lecture:** Select a lecture on the right, then ask me to explain it or click **Explain lecture**.\n" +
                "- **❓ Practice Quiz:** Customize the count, level, and question type on the right, then test your understanding with instant feedback.\n" +
                "- **💡 Lecture Context:** Use the panel on the right to focus questions on a specific course or lecture."
        });
        aiRefreshMessages();
        return;
    }

    if (action === "courses") {
        const courses = aiGetCourseList();
        aiMessages.push({
            role: "assistant",
            text:
                `You have **${courses.length} courses** currently available:\n` +
                courses.map(c => `- **${c.name}** (\`${c.id}\`)`).join("\n") +
                `\n\nSelect a course in the right panel to filter its lectures.`
        });
        aiRefreshMessages();
        return;
    }

    if (action === "upload") {
        aiMessages.push({
            role: "assistant",
            text:
                "### ⇧ Uploading Lecture Files\n\n" +
                "To add study files to your courses:\n" +
                "1. Click the **Upload Files** tab in the sidebar (or click the upload button in My Courses).\n" +
                "2. Select your course from the dropdown.\n" +
                "3. Set the file category to **Lectures**.\n" +
                "4. Choose your PDF, DOCX, or PPTX file and submit.\n\n" +
                "Once uploaded, your lectures will immediately appear here for review and quizzing!"
        });
        aiRefreshMessages();
        return;
    }

    // Check lecture selection requirement for explain and quiz
    if ((action === "explain" || action === "quiz") && !aiSelection.fileId) {
        const availableLectures = aiGetLectures(aiSelection.courseId);

        aiMessages.push({
            role: "assistant",
            error: true,
            text:
                "⚠️ **Please choose a lecture first**\n" +
                "Select a lecture from the **Lecture context** panel on the right so I know which topic to work on." +
                (availableLectures.length ? ` (${availableLectures.length} lecture(s) available for selection).` : " You can also ask me for the **Lectures table**.")
        });
        aiRefreshMessages();
        return;
    }

    aiBusy = true;
    aiRefreshMessages(true);

    const payload = {
        action,
        message: clean,
        fileId: aiSelection.fileId || null,
        courseId: aiSelection.courseId === "all" ? null : aiSelection.courseId,
        options: action === "quiz"
            ? {
                count: Number(aiSelection.count || 5),
                difficulty: aiSelection.difficulty || "Medium",
                type: aiSelection.type || "mcq"
            }
            : null,
        history: aiMessages
            .slice(-AI_CONFIG.historyLimit - 1, -1)
            .map(item => ({ role: item.role, text: item.text }))
    };

    try {
        const result = await aiRequest(payload);

        aiMessages.push({
            role: "assistant",
            disclosure: result.disclosure || null,
            text: String(result.reply ?? ""),
            table: result.table || null,
            questions: result.questions || null
        });
    } catch (error) {
        console.error("UniFlow AI error:", error);

        aiMessages.push({
            role: "assistant",
            error: true,
            text:
                error.name === "AbortError"
                    ? "⏱️ **Request timed out.** The assistant took too long to reply. Please try again."
                    : "⚠️ **Connection issue:** I couldn't reach the assistant endpoint right now. Please check your network connection or backend configuration."
        });
    }

    aiBusy = false;
    aiRefreshMessages();
}

function aiSelectLecture(fileId) {
    if (!fileId) return;
    const targetFile = (typeof files !== "undefined" && Array.isArray(files))
        ? files.find(f => f.id === fileId)
        : null;

    if (!targetFile) return;

    aiSelection.fileId = targetFile.id;
    if (targetFile.courseId && aiSelection.courseId !== "all" && aiSelection.courseId !== targetFile.courseId) {
        aiSelection.courseId = targetFile.courseId;
        const courseSelect = document.getElementById("ai-course");
        if (courseSelect) courseSelect.value = targetFile.courseId;
    }

    aiFillLectureSelect();
    aiUpdateSelectedLectureUI();

    const courseName = aiGetCourseName(targetFile.courseId);
    aiMessages.push({
        role: "assistant",
        text: `Selected **${targetFile.name}** (${courseName}) as your lecture context. You can now click **Explain lecture** or **Generate questions**!`
    });
    aiRefreshMessages();
}

// ========================================
// RENDERING & UI UPDATES
// ========================================

function aiInitWelcomeMessage() {
    if (!aiMessages.length) {
        const selectedFile = aiGetSelectedLecture();
        const lectureHint = selectedFile ? ` Currently focused on: **${selectedFile.name}**.` : "";

        aiMessages.push({
            role: "assistant",
            disclosure: "UniFlow AI Study Assistant",
            text:
                "👋 **Welcome to your UniFlow Study Assistant!**\n\n" +
                "I help you review lectures, understand difficult concepts, and practice with self-test questions." +
                lectureHint + "\n\n" +
                "**What would you like to do?**\n" +
                "- 📋 **List Lectures:** View all uploaded lecture files.\n" +
                "- 📖 **Explain Lecture:** Get a structured study breakdown of your chosen lecture.\n" +
                "- ❓ **Practice Questions:** Generate interactive self-testing questions.\n\n" +
                "*Choose an action below or pick a lecture on the right to begin!*"
        });
    }
}

function aiRefreshMessages(showTyping = false) {
    const container = document.getElementById("ai-messages");
    if (!container) return;

    container.innerHTML = aiMessages.map((msg, idx) => aiMessageHTML(msg, idx)).join("") + (
        showTyping
            ? `<div class="ai-msg assistant">
                   <div class="ai-avatar">🤖</div>
                   <div class="ai-bubble">
                       <div class="ai-typing"><span></span><span></span><span></span></div>
                   </div>
               </div>`
            : ""
    );

    container.scrollTop = container.scrollHeight;

    const sendBtn = document.getElementById("ai-send");
    const input = document.getElementById("ai-input");

    if (sendBtn) sendBtn.disabled = aiBusy;
    if (input) input.disabled = aiBusy;

    document.querySelectorAll(".ai-action").forEach(button => {
        const needsLecture = button.dataset.aiAction === "explain" || button.dataset.aiAction === "quiz";
        button.disabled = aiBusy || (needsLecture && !aiSelection.fileId);
    });

    if (!aiBusy && input) {
        input.focus();
    }
}

function aiFillLectureSelect() {
    const select = document.getElementById("ai-lecture");
    if (!select) return;

    const lectures = aiGetLectures(aiSelection.courseId);

    if (aiSelection.fileId && !lectures.some(file => file.id === aiSelection.fileId)) {
        // Keep selected if in all files, otherwise clear
        const existsInAny = typeof files !== "undefined" && Array.isArray(files) && files.some(f => f.id === aiSelection.fileId);
        if (!existsInAny) aiSelection.fileId = "";
    }

    if (!aiSelection.fileId && lectures.length > 0) {
        aiSelection.fileId = lectures[0].id;
    }

    if (!lectures.length) {
        select.innerHTML = `<option value="">No lectures in this course</option>`;
        select.disabled = true;
    } else {
        select.disabled = false;
        select.innerHTML =
            `<option value="">-- Choose a lecture (${lectures.length} available) --</option>` +
            lectures.map(file => {
                const courseName = aiGetCourseName(file.courseId);
                const sizeStr = aiFormatSize(file.size);
                return `
                    <option value="${escapeHTML(file.id)}" ${file.id === aiSelection.fileId ? "selected" : ""}>
                        ${escapeHTML(file.name)} (${escapeHTML(courseName)} · ${sizeStr})
                    </option>
                `;
            }).join("");
    }

    aiUpdateSelectedLectureUI();
}

function aiUpdateSelectedLectureUI() {
    const previewContainer = document.getElementById("ai-selected-preview");
    if (!previewContainer) return;

    const file = aiGetSelectedLecture();
    if (!file) {
        previewContainer.innerHTML = `
            <div style="font-size: 12.5px; color: #7a8aa3; padding: 10px 12px; background: #fbfcfe; border: 1.5px dashed #e3eaf4; border-radius: 11px; text-align: center;">
                No lecture selected.<br>Pick one above or click <strong>Select</strong> in the lectures table.
            </div>
        `;
        return;
    }

    const ext = (file.name.split(".").pop() || "FILE").toUpperCase();
    const courseName = aiGetCourseName(file.courseId);

    previewContainer.innerHTML = `
        <div class="ai-lecture-preview">
            <div class="ai-lecture-preview-icon">${escapeHTML(ext.slice(0, 4))}</div>
            <div class="ai-lecture-preview-meta">
                <div class="ai-lecture-preview-title" title="${escapeHTML(file.name)}">${escapeHTML(file.name)}</div>
                <div class="ai-lecture-preview-sub">
                    <strong>${escapeHTML(courseName)}</strong> · ${aiFormatSize(file.size)}
                </div>
            </div>
        </div>
    `;
}

function renderAssistant() {
    aiInitWelcomeMessage();

    const courses = aiGetCourseList();
    const activeFile = aiGetSelectedLecture();

    pageContent.innerHTML = `
        <section class="ai-page">

            <!-- HERO -->
            <div class="ai-hero">
                <div>
                    <span class="ai-eyebrow">✦ SPHINX UNIVERSITY · AI STUDY SUITE</span>
                    <h1>UniFlow AI Assistant 🤖</h1>
                    <p>
                        Analyze your uploaded course lectures, view structured topic summaries,
                        and test your comprehension with interactive self-assessment quizzes.
                    </p>
                    ${AI_CONFIG.useMock
                        ? '<div class="ai-demo-badge">Demo Mode Active · Deterministic Local Logic</div>'
                        : '<div class="ai-demo-badge" style="background: rgba(46, 204, 113, 0.2); color: #2ecc71;">Backend Connected</div>'}
                </div>
                <div class="ai-hero-icon">✨</div>
            </div>

            <!-- MAIN WORKSPACE -->
            <div class="ai-layout">

                <!-- CHAT CONTAINER -->
                <section class="ai-chat-card">
                    <div class="ai-messages" id="ai-messages" aria-live="polite"></div>

                    <!-- QUICK SUGGESTIONS -->
                    <div class="ai-quick-pills">
                        <button type="button" class="ai-pill" data-ai-quick="table">📋 Lectures Table</button>
                        <button type="button" class="ai-pill" data-ai-quick="explain">📖 Explain Selected</button>
                        <button type="button" class="ai-pill" data-ai-quick="quiz">❓ Practice Quiz</button>
                        <button type="button" class="ai-pill" data-ai-quick="courses">▦ My Courses</button>
                        <button type="button" class="ai-pill" data-ai-quick="help">💡 Help & Tips</button>
                        <button type="button" class="ai-pill" data-ai-quick="clear" style="margin-left: auto; color: #a40e26;">🗑️ Clear Chat</button>
                    </div>

                    <!-- COMPOSER -->
                    <form class="ai-composer" id="ai-form">
                        <textarea id="ai-input" rows="1" maxlength="2000"
                            placeholder="Ask about your lectures or type a question…"></textarea>
                        <button type="submit" class="ai-send" id="ai-send">
                            <span>Send</span>
                            <span>➔</span>
                        </button>
                    </form>
                </section>

                <!-- SIDEBAR CONTROLS -->
                <aside class="ai-side-card">
                    <div>
                        <h3>Lecture Context</h3>
                        <p class="ai-side-note">
                            Select the course and lecture material for explanations and self-tests.
                        </p>
                    </div>

                    <div class="ai-field">
                        <label for="ai-course">Course</label>
                        <select id="ai-course">
                            <option value="all">All Courses</option>
                            ${courses.map(course => `
                                <option value="${escapeHTML(course.id)}"
                                    ${course.id === aiSelection.courseId ? "selected" : ""}>
                                    ${escapeHTML(course.name)}
                                </option>
                            `).join("")}
                        </select>
                    </div>

                    <div class="ai-field">
                        <label for="ai-lecture">Lecture</label>
                        <select id="ai-lecture"></select>
                    </div>

                    <!-- ACTIVE SELECTION PREVIEW -->
                    <div id="ai-selected-preview"></div>

                    <div class="ai-divider"></div>

                    <button type="button" class="ai-action" data-ai-action="table">
                        <span class="ai-action-icon">📋</span>
                        <span>
                            <strong>Lectures Table</strong>
                            <small>Display all uploaded course materials</small>
                        </span>
                    </button>

                    <button type="button" class="ai-action" data-ai-action="explain">
                        <span class="ai-action-icon">📖</span>
                        <span>
                            <strong>Explain Lecture</strong>
                            <small>Structured overview & key takeaways</small>
                        </span>
                    </button>

                    <button type="button" class="ai-action" data-ai-action="quiz">
                        <span class="ai-action-icon">❓</span>
                        <span>
                            <strong>Generate Questions</strong>
                            <small>Self-test with interactive scoring</small>
                        </span>
                    </button>

                    <div class="ai-divider"></div>

                    <div>
                        <label style="font-size: 11px; font-weight: 800; color: #7a8aa3; text-transform: uppercase; letter-spacing: 0.5px;">Quiz Options</label>
                        <div class="ai-row" style="margin-top: 6px;">
                            <div class="ai-field">
                                <label for="ai-count">Count</label>
                                <select id="ai-count">
                                    ${["3", "5", "10"].map(val => `
                                        <option value="${val}" ${aiSelection.count === val ? "selected" : ""}>${val}</option>
                                    `).join("")}
                                </select>
                            </div>

                            <div class="ai-field">
                                <label for="ai-difficulty">Level</label>
                                <select id="ai-difficulty">
                                    ${["Easy", "Medium", "Hard"].map(val => `
                                        <option value="${val}" ${aiSelection.difficulty === val ? "selected" : ""}>${val}</option>
                                    `).join("")}
                                </select>
                            </div>

                            <div class="ai-field">
                                <label for="ai-type">Type</label>
                                <select id="ai-type">
                                    <option value="mcq" ${aiSelection.type === "mcq" ? "selected" : ""}>MCQ</option>
                                    <option value="tf" ${aiSelection.type === "tf" ? "selected" : ""}>T / F</option>
                                    <option value="short" ${aiSelection.type === "short" ? "selected" : ""}>Short</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </aside>

            </div>
        </section>
    `;

    aiFillLectureSelect();
    aiRefreshMessages();

    // Form submission
    const form = document.getElementById("ai-form");
    const input = document.getElementById("ai-input");

    form.addEventListener("submit", event => {
        event.preventDefault();
        const text = input.value;
        input.value = "";
        input.style.height = "auto";
        aiSend(text);
    });

    input.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            form.requestSubmit();
        }
    });

    input.addEventListener("input", () => {
        input.style.height = "auto";
        input.style.height = Math.min(input.scrollHeight, 120) + "px";
    });

    // Course & lecture change
    document.getElementById("ai-course").addEventListener("change", event => {
        aiSelection.courseId = event.target.value;
        aiFillLectureSelect();
        aiRefreshMessages();
    });

    document.getElementById("ai-lecture").addEventListener("change", event => {
        aiSelection.fileId = event.target.value;
        aiUpdateSelectedLectureUI();
        aiRefreshMessages();
    });

    // Quiz options
    [
        ["ai-count", "count"],
        ["ai-difficulty", "difficulty"],
        ["ai-type", "type"]
    ].forEach(([id, key]) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener("change", event => {
                aiSelection[key] = event.target.value;
            });
        }
    });

    // Action buttons in side card
    document.querySelectorAll(".ai-action").forEach(button => {
        button.addEventListener("click", () => {
            aiSend("", button.dataset.aiAction);
        });
    });

    // Quick pills
    document.querySelectorAll(".ai-pill").forEach(pill => {
        pill.addEventListener("click", () => {
            const act = pill.dataset.aiQuick;
            if (act) aiSend("", act);
        });
    });

    // Click handler within messages container
    document.getElementById("ai-messages").addEventListener("click", event => {
        // Table "Select" button
        const pickBtn = event.target.closest("[data-ai-pick-file]");
        if (pickBtn) {
            aiSelectLecture(pickBtn.dataset.aiPickFile);
            return;
        }

        // Show/hide answer
        const revealBtn = event.target.closest("[data-ai-reveal]");
        if (revealBtn) {
            const answerEl = document.getElementById("ai-answer-" + revealBtn.dataset.aiReveal);
            if (!answerEl) return;
            const visible = answerEl.classList.toggle("visible");
            revealBtn.textContent = visible ? "Hide Answer" : "Show Answer";
            return;
        }

        // Interactive quiz option selection
        const optionBtn = event.target.closest("[data-ai-answer-click]");
        if (optionBtn && !optionBtn.disabled) {
            const parts = optionBtn.dataset.aiAnswerClick.split("-");
            const messageIdx = Number(parts[0]);
            const questionIdx = Number(parts[1]);
            const selectedLetter = parts[2];

            const msg = aiMessages[messageIdx];
            if (!msg || !msg.questions || !msg.questions[questionIdx]) return;

            const question = msg.questions[questionIdx];
            const selectedVal = optionBtn.dataset.aiOptionVal || selectedLetter;
            const isCorrect = (
                question.answer === selectedLetter ||
                question.answer === selectedVal ||
                (question.type === "tf" && String(question.answer).toLowerCase() === String(selectedVal).toLowerCase())
            );

            if (!aiQuizState[messageIdx]) aiQuizState[messageIdx] = {};
            aiQuizState[messageIdx][questionIdx] = {
                selectedAnswer: selectedLetter,
                selectedValue: selectedVal,
                isCorrect
            };

            // Re-render messages to show selected state, correct badge, and updated score
            aiRefreshMessages();
        }
    });
}

// ========================================
// SIDEBAR LINK INTEGRATION (SAFEGUARD)
// ========================================

(() => {
    // If already in DOM, ensure class and behavior are hooked
    const existing = document.querySelector('.nav-link[data-page="assistant"]');
    if (existing) {
        existing.classList.add("ai-nav-link");
        return;
    }

    // Fallback: inject if not in HTML
    const nav = document.querySelector(".navigation");
    if (!nav) return;

    const link = document.createElement("a");
    link.href = "#";
    link.className = "nav-link ai-nav-link";
    link.dataset.page = "assistant";
    link.innerHTML = `<span>🤖</span> AI Assistant`;

    nav.appendChild(link);
})();

// Export globally
window.renderAssistant = renderAssistant;
window.aiSend = aiSend;
window.aiSelectLecture = aiSelectLecture;
window.AI_CONFIG = AI_CONFIG;


function aiOnFilesChanged(deletedFileId) {
    if (deletedFileId && aiSelection.fileId === deletedFileId) {
        aiSelection.fileId = "";
    }
    if (typeof aiFillLectureSelect === "function") {
        aiFillLectureSelect();
    }
    if (typeof aiUpdateSelectedLectureUI === "function") {
        aiUpdateSelectedLectureUI();
    }
}
window.aiOnFilesChanged = aiOnFilesChanged;


function aiResetUserContext() {
    aiSelection = {
        courseId: "all",
        fileId: "",
        count: "5",
        difficulty: "Medium",
        type: "mcq"
    };
    aiMessages = [];
    aiQuizState = {};
    if (typeof aiFillLectureSelect === "function") {
        aiFillLectureSelect();
    }
    if (typeof aiUpdateSelectedLectureUI === "function") {
        aiUpdateSelectedLectureUI();
    }
    if (typeof aiRefreshMessages === "function") {
        aiRefreshMessages();
    }
}
window.aiResetUserContext = aiResetUserContext;
