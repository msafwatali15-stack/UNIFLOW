
let liveCourses = [];
let files = [];
let tasks = [];
let scheduleLectures = [];
let notifications = [];
let studentProfile = null;

let currentPage = "dashboard";
let selectedCourseId = null;

const pageContent = document.getElementById("page-content");
const specialization = document.getElementById("specialization");
const globalSearch = document.getElementById("global-search");

const uploadModal = document.getElementById("upload-modal");
const uploadForm = document.getElementById("upload-form");
const uploadCourse = document.getElementById("upload-course");
const fileInput = document.getElementById("file-input");



function escapeHTML(value) {
    if (value === null || value === undefined) return "";
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function escapeValue(value) {
    return escapeHTML(value);
}

function getCourses() {
    return liveCourses;
}

function getCourse(courseId) {
    return liveCourses.find(course => course.id === courseId);
}

function getCourseFiles(courseId) {
    return files.filter(file => file.courseId === courseId);
}

function getFileExtension(filename) {
    const parts = (filename || "").split(".");

    return parts.length > 1
        ? parts.pop().toUpperCase()
        : "FILE";
}

function getFileIcon(extension) {
    if (extension === "PDF") return "PDF";

    if (["DOC", "DOCX"].includes(extension)) return "DOC";
    if (["PPT", "PPTX"].includes(extension)) return "PPT";
    if (["JPG", "JPEG", "PNG"].includes(extension)) return "IMG";

    return extension.slice(0, 5);
}

function getTotalFileCount() {
    return files.filter(file => getCourse(file.courseId)).length;
}

function updateNotificationBadge() {
    const unreadCount = notifications.filter(n => !n.read).length;
    const btn = document.querySelector(".notification-button");
    if (!btn) return;
    let badge = btn.querySelector("span");
    if (unreadCount > 0) {
        if (!badge) {
            badge = document.createElement("span");
            btn.appendChild(badge);
        }
    } else {
        if (badge) {
            badge.remove();
        }
    }
}



async function loadProfileFromApi() {
    try {
        if (typeof window.uniflowApiFetch !== "function") return;
        const response = await window.uniflowApiFetch("/api/student/profile");
        if (!response.ok) return;
        studentProfile = await response.json();

        if (studentProfile) {
            const userInfo = document.querySelector(".user-info");
            if (userInfo) {
                const nameEl = userInfo.querySelector("h4");
                if (nameEl) nameEl.textContent = studentProfile.fullName;
            }
            const avatar = document.querySelector(".avatar");
            if (avatar && studentProfile.fullName) {
                avatar.textContent = studentProfile.fullName
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map(p => p[0].toUpperCase())
                    .join("");
            }
            if (specialization && studentProfile.specialization) {
                specialization.value = studentProfile.specialization;
            }
        }
    } catch (err) {
        console.error("loadProfileFromApi:", err);
    }
}

async function loadCoursesFromApi() {
    try {
        if (typeof window.uniflowApiFetch !== "function") return;
        const spec = specialization ? specialization.value : "AI";
        const response = await window.uniflowApiFetch(
            `/api/student/courses?specialization=${encodeURIComponent(spec)}`
        );
        if (!response.ok) throw new Error("Could not load courses.");
        const data = await response.json();
        liveCourses = Array.isArray(data) ? data : [];
    } catch (err) {
        console.error("loadCoursesFromApi:", err);
        liveCourses = [];
    }
}

async function loadFilesFromApi() {
    try {
        if (typeof window.uniflowApiFetch !== "function") return;
        const response = await window.uniflowApiFetch("/api/student/files");
        if (!response.ok) throw new Error("Could not load files.");
        const data = await response.json();
        files = Array.isArray(data) ? data : [];
    } catch (err) {
        console.error("loadFilesFromApi:", err);
        files = [];
    }
}

async function loadTasksFromApi() {
    try {
        if (typeof window.uniflowApiFetch !== "function") return;
        const response = await window.uniflowApiFetch("/api/student/tasks");
        if (!response.ok) throw new Error("Could not load tasks.");
        const data = await response.json();
        tasks = Array.isArray(data) ? data : [];
    } catch (err) {
        console.error("loadTasksFromApi:", err);
        tasks = [];
    }
}

async function loadScheduleFromApi() {
    try {
        if (typeof window.uniflowApiFetch !== "function") return;
        const response = await window.uniflowApiFetch("/api/student/schedule");
        if (!response.ok) throw new Error("Could not load schedule.");
        const data = await response.json();
        scheduleLectures = Array.isArray(data) ? data : [];
    } catch (err) {
        console.error("loadScheduleFromApi:", err);
        scheduleLectures = [];
    }
}

async function loadNotificationsFromApi() {
    try {
        if (typeof window.uniflowApiFetch !== "function") return;
        const response = await window.uniflowApiFetch("/api/student/notifications");
        if (!response.ok) throw new Error("Could not load notifications.");
        const data = await response.json();
        notifications = Array.isArray(data) ? data : [];
        updateNotificationBadge();
    } catch (err) {
        console.error("loadNotificationsFromApi:", err);
        notifications = [];
        updateNotificationBadge();
    }
}

async function createNotificationOnServer(title, message) {
    try {
        if (typeof window.uniflowApiFetch !== "function") return;
        await window.uniflowApiFetch("/api/student/notifications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, message })
        });
        await loadNotificationsFromApi();
    } catch (e) {
        console.error("createNotificationOnServer:", e);
    }
}

async function refreshData() {
    await Promise.all([
        loadProfileFromApi(),
        loadCoursesFromApi(),
        loadFilesFromApi(),
        loadTasksFromApi(),
        loadScheduleFromApi(),
        loadNotificationsFromApi()
    ]);
    renderPage();
}

if (typeof window.uniflowOnLogin === "function") {
    window.uniflowOnLogin(async function (user) {
        await refreshData();
    });
} else {
    document.addEventListener("uniflow:login", async function () {
        await refreshData();
    });
}



function setActiveNavigation(page) {
    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === page);
    });
}

function navigateTo(page) {
    currentPage = page;
    renderPage();
}

function renderPage() {
    setActiveNavigation(currentPage);

    switch (currentPage) {
        case "dashboard":
            renderDashboard();
            break;

        case "courses":
            renderCoursesPage();
            break;

        case "course":
            renderCourseDetails();
            break;

        case "files":
            renderAllFilesPage();
            break;

        case "upload":
            renderUploadPage();
            break;

        case "tasks":
            renderTasksPage();
            break;

        case "schedule":
            renderSchedule();
            break;

        case "notifications":
            renderNotifications();
            break;

        case "profile":
            renderProfile();
            break;

        case "assistant":
            if (typeof renderAssistant === "function") {
                renderAssistant();
            } else {
                renderComingSoon();
            }
            break;

        default:
            renderComingSoon();
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


function renderDashboard() {
    const courses = getCourses();
    const pendingTasks = tasks.filter(task => !task.completed).length;

    const latestFiles = files
        .filter(file => getCourse(file.courseId))
        .slice()
        .reverse()
        .slice(0, 4);

    pageContent.innerHTML = `
        <!-- Welcome Banner -->
        <section class="dashboard-hero">
            <div class="dashboard-hero-content">
                <span class="dashboard-eyebrow">
                    SPHINX UNIVERSITY · THIRD YEAR
                </span>

                <h1>Welcome back! 👋</h1>

                <p>
                    Everything you need for a productive semester,
                    organized in one place.
                </p>

                <div class="dashboard-hero-actions">
                    <button
                        class="dashboard-primary-button"
                        data-action="all-courses"
                    >
                        Explore My Courses →
                    </button>

                    <button
                        class="dashboard-secondary-button"
                        data-page="files"
                    >
                        Browse Files
                    </button>
                </div>
            </div>

            <div class="dashboard-hero-art">
                <div class="dashboard-art-circle">
                    🎓
                </div>

                <div class="dashboard-art-card">
                    <span>📚</span>
                    <div>
                        <strong>${courses.length} Courses</strong>
                        <small>Your semester at a glance</small>
                    </div>
                </div>
            </div>
        </section>

        <!-- Statistics -->
        <section class="dashboard-stats">
            <article class="dashboard-stat-card">
                <div class="dashboard-stat-top">
                    <div class="dashboard-stat-icon blue">📚</div>
                    <span class="dashboard-stat-label">ACADEMIC</span>
                </div>

                <p>My Courses</p>
                <h2>${courses.length}</h2>
                <span class="dashboard-stat-note">
                    Courses this semester
                </span>
            </article>

            <article class="dashboard-stat-card">
                <div class="dashboard-stat-top">
                    <div class="dashboard-stat-icon orange">✓</div>
                    <span class="dashboard-stat-label">TO DO</span>
                </div>

                <p>Pending Tasks</p>
                <h2>${pendingTasks}</h2>
                <span class="dashboard-stat-note">
                    Tasks to complete
                </span>
            </article>

            <article class="dashboard-stat-card">
                <div class="dashboard-stat-top">
                    <div class="dashboard-stat-icon purple">📁</div>
                    <span class="dashboard-stat-label">RESOURCES</span>
                </div>

                <p>Available Files</p>
                <h2>${getTotalFileCount()}</h2>
                <span class="dashboard-stat-note">
                    Study materials available
                </span>
            </article>
        </section>

        <!-- Courses -->
        <section class="dashboard-section">
            <div class="dashboard-section-heading">
                <div>
                    <span class="dashboard-section-label">
                        YOUR LEARNING SPACE
                    </span>

                    <h2>My Courses</h2>

                    <p>
                        Continue learning and access your course materials.
                    </p>
                </div>

                <button
                    class="dashboard-view-all"
                    data-action="all-courses"
                >
                    View all courses <span>→</span>
                </button>
            </div>

            <div class="dashboard-courses-grid">
                ${courses.length
            ? courses.slice(0, 8).map((course, index) => `
                            <button
                                class="dashboard-course-card"
                                data-course="${course.id}"
                                style="--card-index: ${index}"
                            >
                                <div class="dashboard-course-top">
                                    <div class="course-icon ${course.color}">
                                        ${course.icon}
                                    </div>

                                    <span class="dashboard-course-arrow">
                                        ↗️
                                    </span>
                                </div>

                                <div class="dashboard-course-details">
                                    <span class="dashboard-course-category">
                                        THIRD YEAR
                                    </span>

                                    <h3>${escapeHTML(course.name)}</h3>

                                    <p>
                                        Access lectures, sections and exams.
                                    </p>
                                </div>

                                <div class="dashboard-course-footer">
                                    <span>📁 ${getCourseFiles(course.id).length
                } files</span>

                                    <span class="dashboard-course-open">
                                        Open course →
                                    </span>
                                </div>
                            </button>
                        `).join("")
            : `
                            <div class="dashboard-empty">
                                No courses available yet.
                            </div>
                        `
        }
            </div>
        </section>

        <!-- Files and Tasks -->
        <section class="dashboard-bottom-grid">

            <div class="dashboard-panel">
                <div class="dashboard-section-heading">
                    <div>
                        <span class="dashboard-section-label">
                            STUDY RESOURCES
                        </span>

                        <h2>Recent Files</h2>

                        <p>Your recently added study materials.</p>
                    </div>

                    <button
                        class="dashboard-view-all"
                        data-action="all-files"
                    >
                        View all →
                    </button>
                </div>

                <div class="dashboard-recent-files">
                    ${latestFiles.length
            ? latestFiles.map(renderFileRow).join("")
            : `
                                <div class="dashboard-empty">
                                    <div>📂</div>
                                    <h3>No files yet</h3>
                                    <p>
                                        Your study materials will appear here.
                                    </p>

                                    <button
                                        class="dashboard-empty-button"
                                        data-page="upload"
                                    >
                                        + Add Material
                                    </button>
                                </div>
                            `
        }
                </div>
            </div>

            <div class="dashboard-panel">
                <div class="dashboard-section-heading">
                    <div>
                        <span class="dashboard-section-label">
                            STAY ORGANIZED
                        </span>

                        <h2>Upcoming Tasks</h2>

                        <p>Keep track of your academic deadlines.</p>
                    </div>

                    <button
                        class="dashboard-view-all"
                        data-page="tasks"
                    >
                        View all →
                    </button>
                </div>

                <div class="dashboard-task-list">
                    ${renderTasksList()}
                </div>
            </div>

        </section>

        <!-- Footer -->
        <footer class="dashboard-footer">
            <span>© 2026 UniFlow · Sphinx University</span>
            <span>Built for better learning 💙</span>
        </footer>
    `;
}


function renderProfile() {
    const defaultProfile = {
        name: "Student",
        email: "",
        studentId: "",
        university: "Sphinx University",
        faculty: "Faculty of Computers and Artificial Intelligence",
        year: "Third Year",
        specialization: "AI",
        bio: ""
    };

    const profile = {
        name: studentProfile?.fullName || defaultProfile.name,
        email: studentProfile?.email || defaultProfile.email,
        studentId: studentProfile?.studentIdNumber || defaultProfile.studentId,
        university: studentProfile?.university || defaultProfile.university,
        faculty: studentProfile?.faculty || defaultProfile.faculty,
        year: studentProfile?.year || defaultProfile.year,
        specialization: studentProfile?.specialization || defaultProfile.specialization,
        bio: studentProfile?.bio || defaultProfile.bio
    };

    const initials = (profile.name || "ST")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(p => p[0].toUpperCase())
        .join("") || "ST";

    const isEditing = window.profileEditMode === true;

    pageContent.innerHTML = `
        <section class="profile-page">

            <div class="profile-hero">
                <div class="profile-hero-content">
                    <span class="profile-eyebrow">
                        YOUR PERSONAL SPACE
                    </span>

                    <h1>My Profile</h1>

                    <p>
                        Manage your personal and academic information.
                    </p>
                </div>

                <div class="profile-hero-icon">
                    👨‍🎓
                </div>
            </div>

            <div class="profile-layout">

                <section class="profile-card profile-main-card">

                    <div class="profile-avatar">
                        ${escapeHTML(initials)}
                    </div>

                    <h2>${escapeHTML(profile.name)}</h2>

                    <p class="profile-specialization">
                        ${escapeHTML(profile.specialization)}
                    </p>

                    <span class="profile-student-badge">
                        🎓 ${escapeHTML(profile.year)}
                    </span>

                    <div class="profile-divider"></div>

                    <div class="profile-info-row">
                        <span>🏛️</span>
                        <div>
                            <small>University</small>
                            <strong>
                                ${escapeHTML(profile.university)}
                            </strong>
                        </div>
                    </div>

                    <div class="profile-info-row">
                        <span>📚</span>
                        <div>
                            <small>Faculty</small>
                            <strong>
                                ${escapeHTML(profile.faculty)}
                            </strong>
                        </div>
                    </div>

                </section>

                <section class="profile-card profile-details-card">

                    <div class="profile-details-heading">
                        <div>
                            <span class="profile-section-label">
                                ACCOUNT INFORMATION
                            </span>

                            <h2>Personal Details</h2>
                        </div>

                        <button
                            class="profile-edit-button"
                            data-action="edit-profile"
                        >
                            ${isEditing ? "Cancel" : "✏️ Edit Profile"}
                        </button>
                    </div>

                    <form id="profile-form">

                        <div class="profile-form-grid">

                            <div class="profile-field">
                                <label for="profile-name">
                                    Full Name
                                </label>

                                <input
                                    id="profile-name"
                                    name="name"
                                    type="text"
                                    value="${escapeHTML(profile.name)}"
                                    ${isEditing ? "" : "disabled"}
                                    required
                                >
                            </div>

                            <div class="profile-field">
                                <label for="profile-email">
                                    Email Address
                                </label>

                                <input
                                    id="profile-email"
                                    name="email"
                                    type="email"
                                    placeholder="Enter your email"
                                    value="${escapeHTML(profile.email)}"
                                    disabled
                                >
                            </div>

                            <div class="profile-field">
                                <label for="profile-student-id">
                                    Student ID
                                </label>

                                <input
                                    id="profile-student-id"
                                    name="studentId"
                                    type="text"
                                    placeholder="Enter your student ID"
                                    value="${escapeHTML(profile.studentId)}"
                                    ${isEditing ? "" : "disabled"}
                                >
                            </div>

                            <div class="profile-field">
                                <label for="profile-year">
                                    Academic Year
                                </label>

                                <input
                                    id="profile-year"
                                    name="year"
                                    type="text"
                                    value="${escapeHTML(profile.year)}"
                                    disabled
                                >
                            </div>

                            <div class="profile-field profile-field-full">
                                <label for="profile-specialization">
                                    Specialization
                                </label>

                                <select
                                    id="profile-specialization"
                                    name="specialization"
                                    ${isEditing ? "" : "disabled"}
                                >
                                    <option
                                        value="AI"
                                        ${profile.specialization === "AI" ? "selected" : ""}
                                    >
                                        AI
                                    </option>

                                    <option
                                        value="Cyber Security"
                                        ${profile.specialization === "Cyber Security" ? "selected" : ""}
                                    >
                                        Cyber Security
                                    </option>
                                </select>
                            </div>

                            <div class="profile-field profile-field-full">
                                <label for="profile-bio">
                                    About Me
                                </label>

                                <textarea
                                    id="profile-bio"
                                    name="bio"
                                    rows="4"
                                    placeholder="Tell us about yourself"
                                    ${isEditing ? "" : "disabled"}
                                >${escapeHTML(profile.bio)}</textarea>
                            </div>

                        </div>

                        ${isEditing
            ? `
                                    <div class="profile-form-actions">
                                        <button
                                            type="button"
                                            class="profile-cancel-button"
                                            data-action="edit-profile"
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            class="profile-save-button"
                                        >
                                            💾 Save Changes
                                        </button>
                                    </div>
                                `
            : ""
        }

                    </form>

                </section>

            </div>

            <!-- CHANGE PASSWORD SECTION -->
            <section class="profile-card profile-details-card" style="margin-top: 24px;">
                <div class="profile-details-heading">
                    <div>
                        <span class="profile-section-label">
                            SECURITY
                        </span>
                        <h2>Change Password</h2>
                    </div>
                </div>

                <form id="password-form">
                    <div class="profile-form-grid">
                        <div class="profile-field">
                            <label for="current-password">Current Password</label>
                            <input
                                id="current-password"
                                type="password"
                                required
                                placeholder="Enter current password"
                            >
                        </div>

                        <div class="profile-field">
                            <label for="new-password">New Password</label>
                            <input
                                id="new-password"
                                type="password"
                                required
                                minlength="6"
                                placeholder="At least 6 characters"
                            >
                        </div>
                    </div>

                    <div class="profile-form-actions" style="margin-top: 18px;">
                        <button type="submit" class="profile-save-button">
                            🔒 Update Password
                        </button>
                    </div>
                </form>
            </section>

        </section>
    `;

    const profileForm = document.getElementById("profile-form");
    if (profileForm) {
        profileForm.addEventListener("submit", async event => {
            event.preventDefault();

            if (!window.profileEditMode) {
                return;
            }

            const formData = new FormData(profileForm);
            const fullName = (formData.get("name") || "").trim();
            const spec = formData.get("specialization");
            const studentId = (formData.get("studentId") || "").trim();
            const bio = (formData.get("bio") || "").trim();

            if (!fullName) {
                alert("Please enter your name.");
                return;
            }

            try {
                const response = await window.uniflowApiFetch("/api/student/profile", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        fullName,
                        specialization: spec,
                        studentIdNumber: studentId,
                        bio
                    })
                });

                if (!response.ok) {
                    const err = await response.json().catch(() => ({}));
                    alert(err.message || "Failed to update profile.");
                    return;
                }

                window.profileEditMode = false;
                await refreshData();
                alert("Profile updated successfully!");
            } catch (error) {
                console.error("Profile update error:", error);
                alert("Unable to save your profile. Please check your connection.");
            }
        });
    }

    const passwordForm = document.getElementById("password-form");
    if (passwordForm) {
        passwordForm.addEventListener("submit", async event => {
            event.preventDefault();
            const currentPassword = document.getElementById("current-password").value;
            const newPassword = document.getElementById("new-password").value;

            if (!currentPassword || !newPassword) {
                alert("Please fill in both current and new password.");
                return;
            }

            try {
                const response = await window.uniflowApiFetch("/api/student/profile/change-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ currentPassword, newPassword })
                });

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    const errorMsg = data.errors ? data.errors.join("\n") : (data.message || "Failed to change password.");
                    alert(errorMsg);
                    return;
                }

                passwordForm.reset();
                alert("Password changed successfully!");
            } catch (err) {
                console.error("Change password error:", err);
                alert("An error occurred while changing password.");
            }
        });
    }
}
// ========================================
// COURSES PAGE
// ========================================

function renderCoursesPage() {
    const search = globalSearch.value.trim().toLowerCase();
    const allCourses = getCourses();

    const courses = allCourses.filter(course =>
        course.name.toLowerCase().includes(search)
    );

    const totalFiles = allCourses.reduce(
        (total, course) => total + getCourseFiles(course.id).length,
        0
    );

    const aiCourses = allCourses.filter(course =>
        !["Cyber Security"].includes(course.name)
    );

    pageContent.innerHTML = `
        <div class="courses-page">

            <!-- Page Header -->
            <section class="courses-page-header">

                <div class="courses-header-content">
                    <span class="courses-eyebrow">
                        SPHINX UNIVERSITY · THIRD YEAR
                    </span>

                    <h1>My Courses <span>📚</span></h1>

                    <p>
                        Your academic journey, organized in one place.
                        Explore your subjects and access your study materials.
                    </p>

                    <div class="courses-header-actions">
                        <button
                            class="courses-header-btn"
                            data-page="files"
                        >
                            📂 Browse Materials
                        </button>
                    </div>
                </div>

                <div class="courses-header-visual">
                    <div class="courses-visual-circle">
                        <span>🎓</span>
                    </div>

                    <div class="courses-floating-badge">
                        <span>📖</span>
                        <div>
                            <strong>${allCourses.length} Courses</strong>
                            <small>Your learning space</small>
                        </div>
                    </div>
                </div>

            </section>


            <!-- Statistics -->
            <section class="courses-stats-grid">

                <div class="courses-stat-card">
                    <div class="courses-stat-icon courses-stat-blue">
                        📚
                    </div>

                    <div class="courses-stat-content">
                        <span>Total Courses</span>
                        <h2>${allCourses.length}</h2>
                        <p>Available subjects</p>
                    </div>

                    <span class="courses-stat-decoration">01</span>
                </div>

                <div class="courses-stat-card">
                    <div class="courses-stat-icon courses-stat-green">
                        📂
                    </div>

                    <div class="courses-stat-content">
                        <span>Study Materials</span>
                        <h2>${totalFiles}</h2>
                        <p>Registered files</p>
                    </div>

                    <span class="courses-stat-decoration">02</span>
                </div>

                <div class="courses-stat-card">
                    <div class="courses-stat-icon courses-stat-purple">
                        🎯
                    </div>

                    <div class="courses-stat-content">
                        <span>My Specialization</span>
                        <h2 class="courses-specialization-value">
                            ${escapeHTML(specialization.value)}
                        </h2>
                        <p>Your selected track</p>
                    </div>

                    <span class="courses-stat-decoration">03</span>
                </div>

            </section>


            <!-- Courses List -->
            <section class="courses-catalog">

                <div class="courses-catalog-heading">
                    <div>
                        <span class="courses-section-label">
                            YOUR LEARNING SPACE
                        </span>

                        <h2>Explore Your Courses</h2>

                        <p>
                            Choose a subject to view its details and materials.
                        </p>
                    </div>

                    <div class="courses-results-badge">
                        <span>${courses.length}</span>
                        ${courses.length === 1 ? "Course" : "Courses"}
                    </div>
                </div>


                <!-- Search and Filters -->
                <div class="courses-filter-bar">

                    <div class="courses-search-wrapper">
                        <span class="courses-search-icon">⌕</span>

                        <input
                            type="text"
                            id="course-search"
                            placeholder="Search by course name..."
                            value="${escapeHTML(globalSearch.value)}"
                            autocomplete="off"
                        />

                        <button
                            type="button"
                            id="clear-course-search"
                            class="courses-clear-search"
                            aria-label="Clear search"
                            style="${search ? "" : "display:none;"}"
                        >
                            ×
                        </button>
                    </div>

                    <div class="courses-filter-info">
                        <span>⌘</span>
                        <span>Search your subjects</span>
                    </div>

                </div>


                <!-- Course Cards -->
                <div class="courses-modern-grid">

                    ${courses.length > 0
            ? courses.map((course, index) => {
                const fileCount =
                    getCourseFiles(course.id).length;

                return `
                                    <button
                                        type="button"
                                        class="courses-modern-card"
                                        data-course="${course.id}"
                                        style="--course-index:${index}"
                                    >

                                        <div class="courses-card-top">

                                            <div class="courses-card-icon ${escapeHTML(course.color)}">
                                                ${course.icon}
                                            </div>

                                            <span class="courses-card-arrow">
                                                ↗️
                                            </span>

                                        </div>


                                        <div class="courses-card-body">

                                            <span class="courses-card-label">
                                                THIRD YEAR · COURSE
                                            </span>

                                            <h3>
                                                ${escapeHTML(course.name)}
                                            </h3>

                                            <p>
                                                Explore lectures, notes,
                                                assignments and other materials.
                                            </p>

                                        </div>


                                        <div class="courses-card-divider"></div>


                                        <div class="courses-card-footer">

                                            <div class="courses-file-count">
                                                <span>📁</span>

                                                <span>
                                                    ${fileCount}
                                                    ${fileCount === 1 ? "file" : "files"}
                                                </span>
                                            </div>

                                            <span class="courses-open-link">
                                                View Details
                                                <span>→</span>
                                            </span>

                                        </div>

                                    </button>
                                `;
            }).join("")
            : `
                                <div class="courses-empty-state">

                                    <div class="courses-empty-icon">
                                        🔎
                                    </div>

                                    <h3>No courses found</h3>

                                    <p>
                                        We couldn't find a subject matching
                                        "${escapeHTML(search)}".
                                    </p>

                                    <button
                                        type="button"
                                        id="reset-course-search"
                                    >
                                        Clear Search
                                    </button>

                                </div>
                            `
        }

                </div>

                <div class="courses-catalog-footer">
                    <span>🎓</span>

                    <p>
                        Stay organized, keep learning, and make every
                        semester count.
                    </p>
                </div>

            </section>

        </div>
    `;


    // Search
    const courseSearch = document.getElementById("course-search");

    courseSearch.addEventListener("input", () => {
        const cursorPosition = courseSearch.selectionStart;

        globalSearch.value = courseSearch.value;

        renderCoursesPage();

        const updatedSearch =
            document.getElementById("course-search");

        updatedSearch.focus();

        updatedSearch.setSelectionRange(
            cursorPosition,
            cursorPosition
        );
    });


    // Clear search
    const clearButton =
        document.getElementById("clear-course-search");

    clearButton.addEventListener("click", () => {
        globalSearch.value = "";

        renderCoursesPage();

        document.getElementById("course-search").focus();
    });


    // Reset search when no courses match
    const resetButton =
        document.getElementById("reset-course-search");

    if (resetButton) {
        resetButton.addEventListener("click", () => {
            globalSearch.value = "";
            renderCoursesPage();
        });
    }
}

// ========================================
// COURSE DETAILS
// ========================================

function renderCourseDetails() {
    const course = getCourse(selectedCourseId);

    if (!course) {
        currentPage = "courses";
        renderCoursesPage();
        return;
    }

    const courseFiles = getCourseFiles(course.id);

    const categories = [
        "All",
        "Lectures",
        "Sections",
        "Sheets",
        "Exams",
        "Summaries",
        "Other"
    ];

    function getCategoryFiles(category) {
        if (category === "All") {
            return courseFiles;
        }

        return courseFiles.filter(file => file.category === category);
    }

    const lectures = getCategoryFiles("Lectures");
    const sections = getCategoryFiles("Sections");
    const sheets = getCategoryFiles("Sheets");
    const exams = getCategoryFiles("Exams");
    const summaries = getCategoryFiles("Summaries");

    pageContent.innerHTML = `
        <div class="course-breadcrumb">
            <button class="view-button" data-action="all-courses">
                ← All Courses
            </button>

            <span>/</span>
            <span>${escapeHTML(course.name)}</span>
        </div>

        <section class="course-hero">
            <div class="course-hero-content">

                <div class="course-hero-label">
                    <span class="course-live-dot"></span>
                    THIRD YEAR · ${escapeHTML(specialization.value)}
                </div>

                <h1>${escapeHTML(course.name)}</h1>

                <p>
                    Your complete academic workspace.
                    Access lectures, sections, exams and study materials
                    in one organized place.
                </p>

                <div class="course-hero-actions">
                    <button
                        class="course-main-button"
                        data-course-scroll="materials"
                    >
                        Explore Materials →
                    </button>

                    <button
                        class="course-outline-button"
                        data-action="upload-course"
                    >
                        + Upload File
                    </button>
                </div>
            </div>

            <div class="course-hero-decoration">
                <div class="course-hero-icon">
                    ${course.icon}
                </div>

                <div class="floating-course-card">
                    <span>📚</span>

                    <div>
                        <strong>${courseFiles.length} Files</strong>
                        <small>Study resources</small>
                    </div>
                </div>
            </div>
        </section>

        <section class="course-metrics">

            <div class="course-metric-card">
                <div class="course-metric-icon blue">📁</div>

                <div>
                    <p>Total Materials</p>
                    <h2>${courseFiles.length}</h2>
                    <span>Available files</span>
                </div>
            </div>

            <div class="course-metric-card">
                <div class="course-metric-icon purple">📖</div>

                <div>
                    <p>Lectures</p>
                    <h2>${lectures.length}</h2>
                    <span>Lecture resources</span>
                </div>
            </div>

            <div class="course-metric-card">
                <div class="course-metric-icon green">📝</div>

                <div>
                    <p>Sections</p>
                    <h2>${sections.length}</h2>
                    <span>Practice materials</span>
                </div>
            </div>

            <div class="course-metric-card">
                <div class="course-metric-icon orange">🎯</div>

                <div>
                    <p>Exams</p>
                    <h2>${exams.length}</h2>
                    <span>Exam resources</span>
                </div>
            </div>

        </section>

        <section class="course-content-layout">

            <div class="course-main-column">

                <section class="course-panel" id="course-materials">

                    <div class="course-panel-heading">
                        <div>
                            <span class="course-section-kicker">
                                LEARNING RESOURCES
                            </span>

                            <h2>Course Materials</h2>

                            <p>Everything you need for this subject.</p>
                        </div>

                        <button
                            class="course-upload-button"
                            data-action="upload-course"
                        >
                            + Add Material
                        </button>
                    </div>

                    <div class="course-category-tabs">
                        ${categories.map((category, index) => `
                            <button
                                class="course-category-tab ${index === 0 ? "active" : ""
        }"
                                data-category="${category}"
                            >
                                ${category}
                            </button>
                        `).join("")}
                    </div>

                    <div id="course-files-list">
                        ${renderCourseFiles(courseFiles)}
                    </div>

                </section>

                <section class="course-panel course-summary-panel">

                    <div class="course-panel-heading">
                        <div>
                            <span class="course-section-kicker">
                                STUDY OVERVIEW
                            </span>

                            <h2>Resource Breakdown</h2>

                            <p>
                                See how your study materials are organized.
                            </p>
                        </div>
                    </div>

                    <div class="resource-breakdown">
                        ${[
            {
                name: "Lectures",
                count: lectures.length,
                icon: "📖",
                color: "blue"
            },
            {
                name: "Sections",
                count: sections.length,
                icon: "✏️",
                color: "green"
            },
            {
                name: "Exams",
                count: exams.length,
                icon: "📝",
                color: "orange"
            },
            {
                name: "Summaries",
                count: summaries.length,
                icon: "📑",
                color: "purple"
            }
        ].map(item => {
            const percentage = courseFiles.length
                ? Math.round(
                    item.count / courseFiles.length * 100
                )
                : 0;

            return `
                                <div class="resource-item">

                                    <div class="resource-item-top">
                                        <div class="resource-item-name">
                                            <span class="resource-item-icon ${item.color}">
                                                ${item.icon}
                                            </span>

                                            <strong>${item.name}</strong>
                                        </div>

                                        <span>${item.count} files</span>
                                    </div>

                                    <div class="resource-progress">
                                        <div
                                            class="resource-progress-fill ${item.color}"
                                            style="width: ${percentage}%"
                                        ></div>
                                    </div>

                                </div>
                            `;
        }).join("")}
                    </div>

                </section>

            </div>

            <aside class="course-side-column">

                <section class="course-panel course-info-panel">

                    <div class="course-panel-heading">
                        <div>
                            <span class="course-section-kicker">
                                COURSE INFORMATION
                            </span>

                            <h2>Overview</h2>
                        </div>
                    </div>

                    <div class="course-info-list">

                        <div class="course-info-item">
                            <span class="course-info-symbol">🎓</span>

                            <div>
                                <small>Academic Year</small>
                                <strong>Third Year</strong>
                            </div>
                        </div>

                        <div class="course-info-item">
                            <span class="course-info-symbol">🏛️</span>

                            <div>
                                <small>University</small>
                                <strong>Sphinx University</strong>
                            </div>
                        </div>

                        <div class="course-info-item">
                            <span class="course-info-symbol">💻</span>

                            <div>
                                <small>Specialization</small>
                                <strong>${escapeHTML(specialization.value)}</strong>
                            </div>
                        </div>

                        <div class="course-info-item">
                            <span class="course-info-symbol">📂</span>

                            <div>
                                <small>Study Materials</small>
                                <strong>${courseFiles.length} resources</strong>
                            </div>
                        </div>

                    </div>

                </section>

                <section class="course-tip-card">
                    <div class="course-tip-icon">💡</div>

                    <h3>Study Tip</h3>

                    <p>
                        Organize your materials by category and review
                        your lecture notes before practicing with exams.
                    </p>

                    <button
                        class="course-tip-button"
                        data-category="Exams"
                        data-course-scroll="materials"
                    >
                        Explore Exam Files →
                    </button>
                </section>

            </aside>

        </section>
    `;

    // Category filtering
    const categoryButtons = document.querySelectorAll(
        ".course-category-tab[data-category]"
    );

    categoryButtons.forEach(button => {
        button.addEventListener("click", () => {
            categoryButtons.forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            const filteredFiles = getCategoryFiles(button.dataset.category);

            document.getElementById("course-files-list").innerHTML =
                renderCourseFiles(filteredFiles);
        });
    });

    // Scroll to materials
    document.querySelectorAll("[data-course-scroll]").forEach(button => {
        button.addEventListener("click", () => {
            const category = button.dataset.category;

            if (category) {
                const categoryButton = Array.from(categoryButtons).find(
                    item => item.dataset.category === category
                );

                if (categoryButton) {
                    categoryButton.click();
                }
            }

            const materialsSection =
                document.getElementById("course-materials");

            if (materialsSection) {
                materialsSection.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        });
    });
}

// ========================================
// RENDER COURSE FILES
// ========================================

function renderCourseFiles(courseFiles) {
    if (!courseFiles.length) {
        return `
            <div class="course-empty-state">
                <div class="course-empty-icon">📂</div>

                <h3>No materials available</h3>

                <p>
                    This category is empty. Upload your first study
                    material to get started.
                </p>

                <button
                    class="course-upload-button"
                    data-action="upload-course"
                >
                    + Upload Material
                </button>
            </div>
        `;
    }

    return `
        <div class="course-files-container">
            ${courseFiles.map(renderFileRow).join("")}
        </div>
    `;
}

// ========================================
// ALL FILES PAGE
// ========================================

// ========================================
// ALL FILES PAGE
// ========================================

function renderAllFilesPage() {
    const search = globalSearch.value.trim().toLowerCase();

    const allVisibleFiles = files.filter(file =>
        getCourse(file.courseId)
    );

    function getFileType(file) {
        const name = file.name || "";
        const parts = name.split(".");
        const extension = parts.length > 1
            ? parts.pop().toLowerCase()
            : "file";

        if (extension === "pdf") return "PDF";
        if (["doc", "docx"].includes(extension)) return "Word";
        if (["ppt", "pptx"].includes(extension)) return "PowerPoint";
        if (["xls", "xlsx", "csv"].includes(extension)) return "Excel";

        if (["jpg", "jpeg", "png", "gif", "webp"].includes(extension)) {
            return "Image";
        }

        if (["zip", "rar", "7z"].includes(extension)) return "Archive";

        return "Other";
    }

    function getTypeIcon(type) {
        const icons = {
            PDF: "📕",
            Word: "📘",
            PowerPoint: "📙",
            Excel: "📗",
            Image: "🖼️",
            Archive: "🗜️",
            Other: "📄"
        };

        return icons[type] || "📄";
    }

    function getCategory(file) {
        return file.category || "Other";
    }

    function escapeValue(value) {
        return escapeHTML(String(value ?? ""));
    }

    const coursesList = getCourses();

    const categories = [
        ...new Set(allVisibleFiles.map(getCategory))
    ].sort();

    const fileTypes = [
        "PDF",
        "Word",
        "PowerPoint",
        "Excel",
        "Image",
        "Archive",
        "Other"
    ];

    // Read existing filter selections.
    const selectedCourse =
        document.getElementById("files-course-filter")?.value || "all";

    const selectedType =
        document.getElementById("files-type-filter")?.value || "all";

    const selectedCategory =
        document.getElementById("files-category-filter")?.value || "all";

    // Filter files.
    function getFilteredFiles() {
        return allVisibleFiles.filter(file => {
            const course = getCourse(file.courseId);

            if (!course) return false;

            const type = getFileType(file);
            const category = getCategory(file);

            const searchableText = [
                file.name,
                course.name,
                category,
                type
            ].join(" ").toLowerCase();

            return (
                searchableText.includes(globalSearch.value.trim().toLowerCase()) &&
                (selectedCourse === "all" ||
                    String(file.courseId) === selectedCourse) &&
                (selectedType === "all" || type === selectedType) &&
                (selectedCategory === "all" || category === selectedCategory)
            );
        });
    }

    const filteredFiles = getFilteredFiles();

    pageContent.innerHTML = `
        <div class="files-page">

            <section class="files-hero">
                <div class="files-hero-content">

                    <span class="files-eyebrow">
                        SPHINX UNIVERSITY · STUDY RESOURCES
                    </span>

                    <h1>Course Files <span>📂</span></h1>

                    <p>
                        All your study materials in one organized space.
                        Find lectures, summaries and exam resources quickly.
                    </p>

                    <button
                        class="files-upload-button"
                        data-action="upload"
                    >
                        <span>＋</span>
                        Upload New File
                    </button>

                </div>

                <div class="files-hero-art">
                    <div class="files-art-circle">
                        <span>📚</span>
                    </div>

                    <div class="files-art-card">
                        <span>📄</span>

                        <div>
                            <strong>Study Materials</strong>
                            <small>One organized library</small>
                        </div>
                    </div>
                </div>
            </section>

            <section class="files-stats-grid">

                <div class="files-stat-card">
                    <div class="files-stat-icon files-blue">📁</div>

                    <div>
                        <span>Total Files</span>
                        <h2>${allVisibleFiles.length}</h2>
                        <p>Available resources</p>
                    </div>
                </div>

                <div class="files-stat-card">
                    <div class="files-stat-icon files-green">📚</div>

                    <div>
                        <span>Courses</span>
                        <h2>${new Set(
        allVisibleFiles.map(file => String(file.courseId))
    ).size}</h2>
                        <p>With registered files</p>
                    </div>
                </div>

                <div class="files-stat-card">
                    <div class="files-stat-icon files-purple">🗂️</div>

                    <div>
                        <span>File Categories</span>
                        <h2>${categories.length}</h2>
                        <p>Different categories</p>
                    </div>
                </div>

            </section>

            <section class="files-library">

                <div class="files-library-heading">
                    <div>
                        <span class="files-section-label">
                            YOUR RESOURCE CENTER
                        </span>

                        <h2>Study Materials</h2>

                        <p>
                            Search and filter your files to find what you need.
                        </p>
                    </div>

                    <span class="files-results-count">
                        ${filteredFiles.length} results
                    </span>
                </div>

                <div class="files-search-wrapper">

                    <span class="files-search-icon">⌕</span>

                    <input
                        type="text"
                        id="files-search"
                        placeholder="Search by file, course or category..."
                        value="${escapeValue(globalSearch.value)}"
                        autocomplete="off"
                    >

                    <button
                        type="button"
                        id="files-clear-search"
                        class="files-clear-search"
                        aria-label="Clear search"
                        style="${search ? "" : "display:none;"}"
                    >
                        ×
                    </button>

                </div>

                <div class="files-filters">

                    <label class="files-filter-field">
                        <span>📚 Course</span>

                        <select id="files-course-filter">
                            <option value="all">All Courses</option>

                            ${coursesList.map(course => `
                                <option
                                    value="${escapeValue(course.id)}"
                                    ${String(course.id) === selectedCourse ? "selected" : ""}
                                >
                                    ${escapeValue(course.name)}
                                </option>
                            `).join("")}
                        </select>
                    </label>

                    <label class="files-filter-field">
                        <span>📄 File Type</span>

                        <select id="files-type-filter">
                            <option value="all">All Types</option>

                            ${fileTypes.map(type => `
                                <option
                                    value="${type}"
                                    ${type === selectedType ? "selected" : ""}
                                >
                                    ${type}
                                </option>
                            `).join("")}
                        </select>
                    </label>

                    <label class="files-filter-field">
                        <span>🗂️ Category</span>

                        <select id="files-category-filter">
                            <option value="all">All Categories</option>

                            ${categories.map(category => `
                                <option
                                    value="${escapeValue(category)}"
                                    ${category === selectedCategory ? "selected" : ""}
                                >
                                    ${escapeValue(category)}
                                </option>
                            `).join("")}
                        </select>
                    </label>

                </div>

                <div class="files-list-heading">
                    <h3>Available Files</h3>

                    <span>
                        Showing ${filteredFiles.length} of ${allVisibleFiles.length}
                    </span>
                </div>

                <div class="files-modern-list" id="files-modern-list">
                    ${renderFilesList(filteredFiles)}
                </div>

                <div class="files-library-footer">
                    <span>💡</span>

                    <p>
                        Tip: Filter by course and file type to find
                        your study materials faster.
                    </p>
                </div>

            </section>
        </div>
    `;

    // Render the list of files.
    function renderFilesList(results) {
        if (!results.length) {
            return `
                <div class="files-empty-state">
                    <div>📂</div>

                    <h3>No files found</h3>

                    <p>
                        Try changing your search or filters,
                        or upload a new study material.
                    </p>

                    <button
                        type="button"
                        data-action="upload"
                    >
                        ＋ Upload File
                    </button>
                </div>
            `;
        }

        return results.map(file => {
            const course = getCourse(file.courseId);
            const type = getFileType(file);

            return `
                <article class="files-modern-item">

                    <div class="files-item-icon files-type-${type.toLowerCase()}">
                        ${getTypeIcon(type)}
                    </div>

                    <div class="files-item-info">
                        <h4 title="${escapeValue(file.name)}">
                            ${escapeValue(file.name)}
                        </h4>

                        <div class="files-item-meta">
                            <span>📚 ${escapeValue(course.name)}</span>
                            <span class="files-meta-dot">•</span>
                            <span>${escapeValue(getCategory(file))}</span>
                        </div>
                    </div>

                    <div class="files-item-type">
                        ${type}
                    </div>

                    <div class="files-item-actions" style="display:flex;gap:6px;align-items:center;">
                        <button
                            type="button"
                            class="files-course-button"
                            data-course="${escapeValue(file.courseId)}"
                            title="Open course"
                        >
                            View Course
                        </button>
                        <button
                            type="button"
                            class="files-course-button"
                            data-download="${escapeValue(file.id)}"
                            title="Open/Download file"
                        >
                            Open
                        </button>
                        ${(file.isOwner === true || ((studentProfile?.id || (typeof window.uniflowGetUser === "function" && window.uniflowGetUser()?.id)) && file.uploadedByUserId === (studentProfile?.id || window.uniflowGetUser()?.id))) ? `
                        <button
                            type="button"
                            class="files-course-button"
                            data-action="delete-file"
                            data-file-id="${escapeValue(file.id)}"
                            style="background:#fde8e8;color:#c93b3b;border-color:#f8b4b4;"
                            title="Delete file"
                        >
                            Delete
                        </button>` : ""}
                    </div>

                </article>
            `;
        }).join("");
    }

    // Search.
    const searchInput = document.getElementById("files-search");

    searchInput.addEventListener("input", () => {
        const cursorPosition = searchInput.selectionStart;

        globalSearch.value = searchInput.value;

        renderAllFilesPage();

        const updatedInput = document.getElementById("files-search");

        updatedInput.focus();
        updatedInput.setSelectionRange(cursorPosition, cursorPosition);
    });

    // Clear search.
    document.getElementById("files-clear-search")
        .addEventListener("click", () => {
            globalSearch.value = "";
            renderAllFilesPage();

            document.getElementById("files-search").focus();
        });

    // Filters.
    [
        "files-course-filter",
        "files-type-filter",
        "files-category-filter"
    ].forEach(filterId => {
        document.getElementById(filterId).addEventListener("change", () => {
            renderAllFilesPage();
        });
    });
}

// ========================================
// FILE ROW
// ========================================

function renderFileRow(file) {
    const course = getCourse(file.courseId);

    if (!course) {
        return "";
    }

    const extension = getFileExtension(file.name);
    const currentUserId = (studentProfile && studentProfile.id) || (typeof window.uniflowGetUser === "function" && window.uniflowGetUser()?.id);
    const isOwner = file.isOwner === true || Boolean(currentUserId && file.uploadedByUserId === currentUserId);

    return `
        <div class="file-row">
            <div class="file-badge">
                ${escapeHTML(getFileIcon(extension))}
            </div>

            <div class="file-info">
                <h4>${escapeHTML(file.name)}</h4>

                <p>
                    ${escapeHTML(course.name)}
                    · ${escapeHTML(file.category)}
                </p>
            </div>

            <div class="file-row-actions" style="display:flex;gap:8px;align-items:center;">
                <button
                    class="view-button"
                    data-download="${escapeHTML(file.id)}"
                >
                    Open
                </button>
                ${isOwner ? `
                <button
                    type="button"
                    class="view-button"
                    data-action="delete-file"
                    data-file-id="${escapeHTML(file.id)}"
                    style="background:#fde8e8;color:#c93b3b;border-color:#f8b4b4;"
                    title="Delete file"
                >
                    Delete
                </button>` : ""}
            </div>
        </div>
    `;
}

// ========================================
// UPLOAD PAGE
// ========================================

function renderUploadPage() {
    pageContent.innerHTML = `
        <section class="welcome-section">
            <div>
                <p class="section-label">CONTRIBUTE TO YOUR CLASS</p>

                <h1>Upload Study Material ⬆️</h1>

                <p class="welcome-description">
                    Share lecture notes, exams and summaries with your class.
                </p>
            </div>
        </section>

        <section class="section-card upload-page-card">
            <div class="upload-page-icon">⇧</div>

            <h2>Share Your Study Materials</h2>

            <p>
                Choose the course, category and file you want to add.
                Supported formats: PDF, DOC, DOCX, PPT, PPTX, PNG, JPG (max 50 MB).
            </p>

            <button class="primary-button" data-action="upload-course">
                Choose File
            </button>
        </section>
    `;
}

// ========================================
// TASKS
// ========================================
function renderTasksList() {
    if (!tasks.length) {
        return `
            <div class="empty-state">
                <h3>No tasks available</h3>
                <p>Add your first task to get started.</p>
                <button class="primary-button" data-action="add-task">
                    + Add Task
                </button>
            </div>
        `;
    }

    return tasks.map(task => `
        <div class="task-row ${task.completed ? "completed" : ""}">

            <input
                type="checkbox"
                class="task-checkbox"
                data-task="${task.id}"
                ${task.completed ? "checked" : ""}
            >

            <div class="task-info">
                <h4>${escapeHTML(task.title)}</h4>

                <p>
                    ${escapeHTML(task.course)}
                    · Due ${escapeHTML(task.due)}
                </p>
            </div>

            <span class="priority ${escapeHTML(task.priority)}">
                ${escapeHTML(task.priority)}
            </span>

            <div class="task-actions">
                <button
                    class="secondary-button"
                    data-action="edit-task"
                    data-task-id="${task.id}">
                    Edit
                </button>

                <button
                    class="secondary-button"
                    data-action="delete-task"
                    data-task-id="${task.id}">
                    Delete
                </button>
            </div>

        </div>
    `).join("");
}
function renderTasksPage() {
    const completedTasks = tasks.filter(task => task.completed).length;
    const pendingTasks = tasks.length - completedTasks;

    pageContent.innerHTML = `
        <section class="welcome-section">
            <div>
                <p class="section-label">STAY ORGANIZED</p>
                <h1>My Tasks ☑️</h1>
                <p class="welcome-description">
                    Track your assignments and deadlines.
                </p>
            </div>

            <button class="primary-button" data-action="add-task">
                + Add Task
            </button>
        </section>

        <section class="schedule-summary">
            <div class="schedule-stat">
                <span>Total Tasks</span>
                <strong>${tasks.length}</strong>
            </div>

            <div class="schedule-stat">
                <span>Completed</span>
                <strong>${completedTasks}</strong>
            </div>

            <div class="schedule-stat">
                <span>Pending</span>
                <strong>${pendingTasks}</strong>
            </div>
        </section>

        <section class="schedule-form-container" id="task-form-container" hidden>
            <h2 id="task-form-title">Add Task</h2>

            <form id="task-form">
                <input type="hidden" id="task-edit-id" value="">

                <label for="task-title">Task Name</label>
                <input type="text" id="task-title"
                    placeholder="e.g. AI Project" required>

                <label for="task-course">Course</label>
                <input type="text" id="task-course"
                    placeholder="Course name" required>

                <label for="task-due">Deadline</label>
                <input type="date" id="task-due" required>

                <label for="task-priority">Priority</label>
                <select id="task-priority" required>
                    <option value="high">High</option>
                    <option value="medium" selected>Medium</option>
                    <option value="low">Low</option>
                </select>

                <div class="schedule-form-actions">
                    <button type="submit" class="primary-button">
                        Save Task
                    </button>

                    <button type="button" class="secondary-button"
                        data-action="cancel-task">
                        Cancel
                    </button>
                </div>
            </form>
        </section>

        <section class="section-card">
            <h2>All Tasks</h2>
            <div id="tasks-list">
                ${renderTasksList()}
            </div>
        </section>
    `;
}
// ========================================
// PLACEHOLDER PAGES
// ========================================
function renderComingSoon() {

    if (currentPage === "profile") {
        renderProfile();
        return;
    }

    if (currentPage === "schedule") {
        renderSchedule();
        return;
    }

    if (currentPage === "notifications") {
        renderNotifications();
        return;
    }

    const pageNames = {
        announcements: "Announcements"
    };

    const name = pageNames[currentPage] || "UniFlow";

    pageContent.innerHTML = `
        <section class="section-card empty-state">
            <div>✦</div>
            <h2>${escapeHTML(name)}</h2>
            <p>This section will be added in a future update.</p>

            <button class="primary-button" data-action="dashboard">
                Back to Dashboard
            </button>
        </section>
    `;
}


function renderNotifications() {
    const unreadCount = notifications.filter(
        notification => !notification.read
    ).length;

    pageContent.innerHTML = `
        <section class="welcome-section">
            <div>
                <p class="section-label">STAY UPDATED</p>
                <h1>Notifications 🔔</h1>
                <p class="welcome-description">
                    Keep track of your latest updates.
                </p>
            </div>

            <button
                class="secondary-button"
                data-action="mark-all-read"
                ${unreadCount === 0 ? "disabled" : ""}
            >
                Mark All as Read
            </button>
        </section>

        <section class="schedule-summary">
            <div class="schedule-stat">
                <span>Total Notifications</span>
                <strong>${notifications.length}</strong>
            </div>

            <div class="schedule-stat">
                <span>Unread</span>
                <strong>${unreadCount}</strong>
            </div>
        </section>

        <section class="section-card">
            ${notifications.length === 0
            ? `
                        <div class="empty-state">
                            <div>🔔</div>
                            <h2>You're all caught up!</h2>
                            <p>New notifications will appear here.</p>
                        </div>
                    `
            : notifications.map(notification => `
                        <article class="notification-item ${notification.read ? "read" : "unread"
                }">
                            <div class="notification-content">
                                <h3>${escapeHTML(notification.title)}</h3>
                                <p>${escapeHTML(notification.message)}</p>
                                <small>${escapeHTML(notification.time)}</small>
                            </div>

                            <div class="notification-actions">
                                ${notification.read
                    ? ""
                    : `
                                            <button
                                                class="secondary-button"
                                                data-action="read-notification"
                                                data-notification-id="${notification.id}"
                                            >
                                                Mark as Read
                                            </button>
                                        `
                }

                                <button
                                    class="secondary-button"
                                    data-action="delete-notification"
                                    data-notification-id="${notification.id}"
                                >
                                    Delete
                                </button>
                            </div>
                        </article>
                    `).join("")
        }
        </section>
    `;
}

// ========================================
// UPLOAD MODAL
// ========================================

function openUploadModal(courseId = selectedCourseId) {
    uploadCourse.innerHTML = getCourses().map(course => `
        <option
            value="${course.id}"
            ${course.id === courseId ? "selected" : ""}
        >
            ${escapeHTML(course.name)}
        </option>
    `).join("");

    uploadModal.classList.remove("hidden");
}

function closeUploadModal() {
    uploadModal.classList.add("hidden");
    uploadForm.reset();
}

uploadForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const courseId = uploadCourse.value;
    const category = document.getElementById("upload-category").value;
    const selectedFile = fileInput.files[0];
    const submitBtn = uploadForm.querySelector("button[type='submit']");

    if (!selectedFile) {
        showUploadMessage("Please select a file.", "error");
        return;
    }

    const maxSize = 50 * 1024 * 1024;

    if (selectedFile.size > maxSize) {
        showUploadMessage("Maximum file size is 50 MB.", "error");
        return;
    }

    // Build multipart/form-data payload for the real API.
    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("courseId", courseId);
    formData.append("category", category);

    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Uploading…"; }

    try {
        const response = await window.uniflowApiFetch("/api/student/files", {
            method: "POST",
            body: formData
            // Do NOT set Content-Type — the browser sets it with the boundary.
        });

        if (!response.ok) {
            if (response.status === 413) {
                throw new Error("Maximum file size is 50 MB.");
            }
            const err = await response.json().catch(() => ({}));
            throw new Error(err.message || `Upload failed (${response.status}).`);
        }

        const created = await response.json();

        // Refresh the local files array from the API.
        await loadFilesFromApi();
        if (typeof window.aiOnFilesChanged === "function") {
            window.aiOnFilesChanged();
        }

        closeUploadModal();

        selectedCourseId = created.courseId || courseId;
        currentPage = "course";
        renderPage();

        addNotification(
            "File Uploaded",
            `${selectedFile.name} was uploaded successfully.`
        );
    } catch (err) {
        console.error("Upload error:", err);
        showUploadMessage(err.message || "Upload failed. Please try again.", "error");
    } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Add File"; }
    }
});

function showUploadMessage(text, type) {
    let msgEl = document.getElementById("upload-message");
    if (!msgEl) {
        msgEl = document.createElement("p");
        msgEl.id = "upload-message";
        msgEl.style.cssText = "margin:8px 0 0;font-size:13px;padding:8px 12px;border-radius:8px;";
        uploadForm.insertBefore(msgEl, uploadForm.querySelector("button[type='submit']"));
    }
    msgEl.textContent = text;
    msgEl.style.background = type === "error" ? "#fff1f1" : "#ebf9f1";
    msgEl.style.color = type === "error" ? "#b02f2f" : "#176b42";
}

document.getElementById("close-modal").addEventListener(
    "click",
    closeUploadModal
);

uploadModal.addEventListener("click", event => {
    if (event.target === uploadModal) {
        closeUploadModal();
    }
});

// ========================================
// CLICK HANDLING
// ========================================
document.addEventListener("click", event => {
    const courseButton = event.target.closest("[data-course]");

    if (courseButton) {
        selectedCourseId = courseButton.dataset.course;
        currentPage = "course";
        renderPage();
        return;
    }

    const pageButton = event.target.closest("[data-page]");

    if (pageButton) {
        event.preventDefault();
        navigateTo(pageButton.dataset.page);
        return;
    }

    const actionButton = event.target.closest("[data-action]");

    if (actionButton) {
        const action = actionButton.dataset.action;

        if (action === "all-courses") {
            navigateTo("courses");
        } else if (action === "all-files") {
            navigateTo("files");
        } else if (
            action === "upload" ||
            action === "upload-course"
        ) {
            openUploadModal();
        } else if (action === "dashboard") {
            navigateTo("dashboard");
        } else if (action === "assistant") {
            navigateTo("assistant");
        } else if (action === "edit-profile") {
            window.profileEditMode = !window.profileEditMode;
            renderProfile();
        } else if (action === "delete-file") {
            const fileId = actionButton.dataset.fileId;
            deleteFile(fileId);
        }

        return;
    }

    const downloadButton = event.target.closest("[data-download]");

    if (downloadButton) {
        const fileId = downloadButton.dataset.download;
        const file = files.find(item => item.id === fileId);

        if (file) {
            downloadFile(fileId, file.name);
        }
    }
});

async function downloadFile(fileId, fileName) {
    try {
        const response = await window.uniflowApiFetch(
            `/api/student/files/${encodeURIComponent(fileId)}/download`
        );

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            alert(err.message || "The file could not be downloaded.");
            return;
        }

        // Create a temporary link and trigger browser download.
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName || "download";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
        console.error("Download error:", err);
        alert("Download failed. Please check your connection and try again.");
    }
}

async function deleteFile(fileId) {
    const file = files.find(f => f.id === fileId);
    const fileName = file ? file.name : "this file";
    if (!confirm(`Are you sure you want to delete "${fileName}"? This action cannot be undone.`)) {
        return;
    }

    try {
        const response = await window.uniflowApiFetch(
            `/api/student/files/${encodeURIComponent(fileId)}`,
            { method: "DELETE" }
        );

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            alert(err.message || "Failed to delete file.");
            return;
        }

        alert("File deleted successfully.");
        await loadFilesFromApi();
        if (typeof window.aiOnFilesChanged === "function") {
            window.aiOnFilesChanged(fileId);
        }
        renderPage();
    } catch (err) {
        console.error("deleteFile error:", err);
        alert("An error occurred while deleting the file.");
    }
}

// ========================================
// TASK CHECKBOXES
// ========================================

document.addEventListener("change", async event => {
    const checkbox = event.target.closest("[data-task]");

    if (!checkbox) {
        return;
    }

    const taskId = Number(checkbox.dataset.task);
    const task = tasks.find(
        item => item.id === taskId
    );

    if (task) {
        const previousState = task.completed;
        task.completed = checkbox.checked;

        try {
            const response = await window.uniflowApiFetch(`/api/student/tasks/${taskId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: task.title,
                    course: task.course,
                    due: task.due,
                    priority: task.priority,
                    completed: checkbox.checked
                })
            });

            if (!response.ok) {
                task.completed = previousState;
                checkbox.checked = previousState;
                return;
            }

            if (checkbox.checked) {
                await createNotificationOnServer(
                    "Task Completed",
                    `You completed "${task.title}".`
                );
            }
        } catch (err) {
            console.error("Update task status error:", err);
            task.completed = previousState;
            checkbox.checked = previousState;
        }

        renderPage();
    }
});

// ========================================
// SEARCH
// ========================================

globalSearch.addEventListener("input", () => {
    if (currentPage === "dashboard") {
        renderDashboard();
    } else if (currentPage === "courses") {
        renderCoursesPage();
    } else if (currentPage === "files") {
        renderAllFilesPage();
    }
});

// ========================================
// SPECIALIZATION
// ========================================

specialization.addEventListener("change", async () => {
    selectedCourseId = null;
    currentPage = "dashboard";
    const newSpec = specialization.value;

    try {
        if (studentProfile) {
            await window.uniflowApiFetch("/api/student/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fullName: studentProfile.fullName,
                    specialization: newSpec,
                    studentIdNumber: studentProfile.studentIdNumber || "",
                    bio: studentProfile.bio || ""
                })
            });
            studentProfile.specialization = newSpec;
        }
    } catch (err) {
        console.error("Failed to update specialization:", err);
    }

    await refreshData();
});

// ========================================
// INITIALIZE
// ========================================

renderPage();
// ========================================
// UNIFLOW - MY SCHEDULE
// ========================================


function renderSchedule() {
    const days = [
        "Saturday",
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday"
    ];

    pageContent.innerHTML = `
        <section class="schedule-page">

            <div class="schedule-header">
                <div>
                    <h1>My Schedule</h1>
                    <p>Organize your lectures and sections</p>
                </div>

                <button
                    class="primary-button"
                    data-action="add-lecture"
                >
                    + Add Lecture
                </button>
            </div>

            <div class="schedule-summary">
                <div class="schedule-stat">
                    <span>Total Lectures</span>
                    <strong>${scheduleLectures.length}</strong>
                </div>

                <div class="schedule-stat">
                    <span>Study Days</span>
                    <strong>
                        ${new Set(scheduleLectures.map(
        lecture => lecture.day
    )).size}
                    </strong>
                </div>
            </div>

            <div class="schedule-form-container" id="schedule-form-container" hidden>
                <h2 id="schedule-form-title">Add Lecture</h2>

                <form id="schedule-form">
                <input type="hidden" id="schedule-edit-id" value="">
                    <label for="lecture-title">Course Name</label>
                    <input
                        type="text"
                        id="lecture-title"
                        placeholder="e.g. Cloud Architecture"
                        required
                    >

                    <label for="lecture-type">Type</label>
                    <select id="lecture-type" required>
                        <option value="Lecture">Lecture</option>
                        <option value="Section">Section</option>
                        <option value="Lab">Lab</option>
                    </select>

                    <label for="lecture-day">Day</label>
                    <select id="lecture-day" required>
                        ${days.map(day => `
                            <option value="${day}">${day}</option>
                        `).join("")}
                    </select>

                    <div class="schedule-time-fields">
                        <div>
                            <label for="lecture-start">Start Time</label>
                            <input
                                type="time"
                                id="lecture-start"
                                required
                            >
                        </div>

                        <div>
                            <label for="lecture-end">End Time</label>
                            <input
                                type="time"
                                id="lecture-end"
                                required
                            >
                        </div>
                    </div>

                    <label for="lecture-room">Room</label>
                    <input
                        type="text"
                        id="lecture-room"
                        placeholder="e.g. Room 204"
                    >

                    <label for="lecture-instructor">Doctor / Instructor</label>
                    <input
                        type="text"
                        id="lecture-instructor"
                        placeholder="Instructor name"
                    >

                    <div class="schedule-form-actions">
                        <button type="submit" class="primary-button">
                            Save Lecture
                        </button>

                        <button
                            type="button"
                            class="secondary-button"
                            data-action="cancel-lecture"
                        >
                            Cancel
                        </button>
                    </div>

                </form>
            </div>

            <div class="schedule-list" id="schedule-list">
                ${renderScheduleLectures()}
            </div>

        </section>
    `;
}

function renderScheduleLectures() {
    if (scheduleLectures.length === 0) {
        return `
            <div class="section-card empty-state">
                <div>📅</div>
                <h2>Your schedule is empty</h2>
                <p>Add your lectures and sections to organize your week.</p>
                <button
                    class="primary-button"
                    data-action="add-lecture"
                >
                    + Add Your First Lecture
                </button>
            </div>
        `;
    }

    const sortedLectures = [...scheduleLectures].sort((a, b) => {
        const dayOrder = [
            "Saturday",
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday"
        ];

        const dayDifference =
            dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);

        return dayDifference || a.start.localeCompare(b.start);
    });

    return sortedLectures.map(lecture => `
        <article class="schedule-lecture">

            <div class="schedule-lecture-time">
                <strong>${escapeHTML(lecture.start)}</strong>
                <span>to</span>
                <strong>${escapeHTML(lecture.end)}</strong>
            </div>

            <div class="schedule-lecture-info">
                <span class="schedule-type">
                    ${escapeHTML(lecture.type)}
                </span>

                <h3>${escapeHTML(lecture.title)}</h3>

                <p>
                    📅 ${escapeHTML(lecture.day)}
                    ${lecture.room
            ? ` · 📍 ${escapeHTML(lecture.room)}`
            : ""}
                </p>

                ${lecture.instructor
            ? `<p>👨‍🏫 ${escapeHTML(lecture.instructor)}</p>`
            : ""}
            </div>

            <div class="schedule-lecture-actions">
                <button
                    class="secondary-button"
                    data-action="edit-lecture"
                    data-lecture-id="${lecture.id}"
                >
                    Edit
                </button>

                <button
                    class="secondary-button"
                    data-action="delete-lecture"
                    data-lecture-id="${lecture.id}"
                >
                    Delete
                </button>
            </div>

        </article>
    `).join("");
}

// Open the lecture form
function openScheduleForm(lectureId = null) {
    const container = document.getElementById(
        "schedule-form-container"
    );

    const form = document.getElementById("schedule-form");

    const title = document.getElementById("schedule-form-title");

    if (!container || !form) return;

    form.reset();

    const lecture = lectureId === null
        ? null
        : scheduleLectures.find(item => item.id === lectureId);

    document.getElementById("schedule-edit-id").value =
        lecture ? String(lecture.id) : "";

    title.textContent = lecture ? "Edit Lecture" : "Add Lecture";

    if (lecture) {
        document.getElementById("lecture-title").value = lecture.title;
        document.getElementById("lecture-type").value = lecture.type;
        document.getElementById("lecture-day").value = lecture.day;
        document.getElementById("lecture-start").value = lecture.start;
        document.getElementById("lecture-end").value = lecture.end;
        document.getElementById("lecture-room").value = lecture.room;
        document.getElementById("lecture-instructor").value =
            lecture.instructor;
    }

    container.hidden = false;
    container.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}
// ========================================
// SCHEDULE ACTIONS
// ========================================
// ========================================
// SCHEDULE ACTIONS
// ========================================

pageContent.addEventListener("click", async event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;

    if (action === "add-lecture") {
        openScheduleForm();
    } else if (action === "cancel-lecture") {
        renderSchedule();
    } else if (action === "edit-lecture") {
        openScheduleForm(Number(button.dataset.lectureId));
    } else if (action === "delete-lecture") {
        const lectureId = Number(button.dataset.lectureId);
        if (confirm("Are you sure you want to delete this lecture from your schedule?")) {
            try {
                const response = await window.uniflowApiFetch(`/api/student/schedule/${lectureId}`, {
                    method: "DELETE"
                });
                if (!response.ok) {
                    const err = await response.json().catch(() => ({}));
                    alert(err.message || "Failed to delete schedule entry.");
                    return;
                }
                await loadScheduleFromApi();
                renderSchedule();
            } catch (err) {
                console.error("delete-lecture error:", err);
            }
        }
    }
});

// ========================================
// SAVE SCHEDULE LECTURE
// ========================================

document.addEventListener("submit", async event => {
    if (event.target.id !== "schedule-form") return;

    event.preventDefault();

    const editId = document.getElementById("schedule-edit-id").value;
    const title = document.getElementById("lecture-title").value.trim();
    const type = document.getElementById("lecture-type").value;
    const day = document.getElementById("lecture-day").value;
    const start = document.getElementById("lecture-start").value;
    const end = document.getElementById("lecture-end").value;
    const room = document.getElementById("lecture-room").value.trim();
    const instructor = document.getElementById("lecture-instructor").value.trim();

    if (start >= end) {
        alert("End time must be after start time.");
        return;
    }

    const lectureData = {
        title,
        type,
        day,
        start,
        end,
        room,
        instructor
    };

    if (editId !== "") {
        try {
            const response = await window.uniflowApiFetch(`/api/student/schedule/${editId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(lectureData)
            });
            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                alert(err.message || "Failed to update schedule entry.");
                return;
            }
        } catch (err) {
            console.error(err);
            alert("Error updating schedule entry.");
            return;
        }
    } else {
        try {
            const response = await window.uniflowApiFetch("/api/student/schedule", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(lectureData)
            });
            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                alert(err.message || "Failed to save schedule entry.");
                return;
            }
            await createNotificationOnServer(
                "Schedule Updated",
                `Added ${type}: "${title}" on ${day} (${start} - ${end}).`
            );
        } catch (err) {
            console.error(err);
            alert("Error saving schedule entry.");
            return;
        }
    }

    await loadScheduleFromApi();
    renderSchedule();
});

// Open and close the task form
function openTaskForm(taskId = null) {
    const container = document.getElementById("task-form-container");
    const form = document.getElementById("task-form");

    if (!container || !form) return;

    form.reset();

    const task = taskId === null
        ? null
        : tasks.find(item => item.id === taskId);

    document.getElementById("task-edit-id").value =
        task ? String(task.id) : "";

    document.getElementById("task-form-title").textContent =
        task ? "Edit Task" : "Add Task";

    if (task) {
        document.getElementById("task-title").value = task.title;
        document.getElementById("task-course").value = task.course;
        document.getElementById("task-priority").value = task.priority;

        if (task.due) {
            document.getElementById("task-due").value = task.due;
        }
    }

    container.hidden = false;
    container.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Handle task form submission
document.addEventListener("submit", async function (event) {
    if (event.target.id !== "task-form") return;

    event.preventDefault();

    const editId = document.getElementById("task-edit-id").value;

    const taskData = {
        title: document.getElementById("task-title").value.trim(),
        course: document.getElementById("task-course").value.trim(),
        due: document.getElementById("task-due").value,
        priority: document.getElementById("task-priority").value,
        completed: false
    };

    if (editId !== "") {
        const existing = tasks.find(task => task.id === Number(editId));
        if (existing) {
            taskData.completed = existing.completed;
        }
        try {
            const res = await window.uniflowApiFetch(`/api/student/tasks/${editId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(taskData)
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                alert(err.message || "Failed to update task.");
                return;
            }
        } catch (e) {
            console.error(e);
            alert("Error updating task.");
            return;
        }
    } else {
        try {
            const res = await window.uniflowApiFetch("/api/student/tasks", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(taskData)
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                alert(err.message || "Failed to add task.");
                return;
            }
            await createNotificationOnServer(
                "New Task Added",
                `You added "${taskData.title}" in ${taskData.course}.`
            );
        } catch (e) {
            console.error(e);
            alert("Error adding task.");
            return;
        }
    }

    await loadTasksFromApi();
    renderTasksPage();
});

// Handle task buttons
document.addEventListener("click", async function (event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;

    if (action === "add-task") {
        openTaskForm();
    } else if (action === "cancel-task") {
        renderTasksPage();
    } else if (action === "edit-task") {
        openTaskForm(Number(button.dataset.taskId));
    } else if (action === "delete-task") {
        const taskId = Number(button.dataset.taskId);
        if (confirm("Are you sure you want to delete this task?")) {
            try {
                const res = await window.uniflowApiFetch(`/api/student/tasks/${taskId}`, {
                    method: "DELETE"
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    alert(err.message || "Failed to delete task.");
                    return;
                }
                await loadTasksFromApi();
                renderTasksPage();
            } catch (e) {
                console.error(e);
            }
        }
    }
});

// Handle notification actions
document.addEventListener("click", async function (event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;

    if (action === "mark-all-read") {
        try {
            await window.uniflowApiFetch("/api/student/notifications/read-all", {
                method: "PUT"
            });
            await loadNotificationsFromApi();
            renderNotifications();
        } catch (e) {
            console.error(e);
        }
    } else if (action === "read-notification") {
        const notificationId = Number(button.dataset.notificationId);
        try {
            await window.uniflowApiFetch(`/api/student/notifications/${notificationId}/read`, {
                method: "PUT"
            });
            await loadNotificationsFromApi();
            renderNotifications();
        } catch (e) {
            console.error(e);
        }
    } else if (action === "delete-notification") {
        const notificationId = Number(button.dataset.notificationId);
        try {
            await window.uniflowApiFetch(`/api/student/notifications/${notificationId}`, {
                method: "DELETE"
            });
            await loadNotificationsFromApi();
            renderNotifications();
        } catch (e) {
            console.error(e);
        }
    }
});

function addNotification(title, message) {
    createNotificationOnServer(title, message);
}

window.uniflowOnLogout = function() {
    files = [];
    tasks = [];
    studentProfile = null;
    selectedCourseId = "cloud";
    currentPage = "dashboard";
    if (typeof window.aiResetUserContext === "function") {
        window.aiResetUserContext();
    }
};
document.addEventListener("uniflow:logout", window.uniflowOnLogout);
