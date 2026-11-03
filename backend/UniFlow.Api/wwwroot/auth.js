
(() => {
    "use strict";

    
    const API_BASE = "/api";
    const SESSION_KEY = "uniflow-auth-v1";
    const SESSION_IDLE_MS = 30 * 60 * 1000;
    const MIN_PASSWORD_LENGTH = 10;

    const COMMON_PASSWORDS = [
        "password", "password1", "password123", "12345678", "123456789",
        "1234567890", "qwerty123", "qwertyuiop", "iloveyou", "admin123",
        "welcome123", "letmein123", "abc12345", "uniflow123"
    ];

    for (const key of ["uniflow-session", "uniflow-demo-session"]) {
        try { sessionStorage.removeItem(key); } catch { /* ignore */ }
    }

    
    const styles = `
        .auth-screen {
            --auth-navy: #0d1b34;
            --auth-blue: #2f6fe0;
            --auth-blue-dark: #2358b8;
            --auth-text: #14233f;
            --auth-muted: #7a8aa3;
            --auth-border: #e3eaf4;
            --auth-danger: #c93b3b;
            --auth-success: #1b8a52;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background:
                radial-gradient(900px 500px at 10% -10%, #dce9ff 0%, transparent 60%),
                radial-gradient(800px 500px at 110% 110%, #e6dcff 0%, transparent 55%),
                #f3f6fc;
            font-family: Inter, "Segoe UI", system-ui, sans-serif;
            box-sizing: border-box;
        }

        .auth-screen *, .auth-screen *::before, .auth-screen *::after {
            box-sizing: border-box;
        }

        .auth-container {
            display: grid;
            grid-template-columns: 1.05fr 1fr;
            width: 100%;
            max-width: 1000px;
            min-height: 640px;
            background: #fff;
            border-radius: 28px;
            overflow: hidden;
            box-shadow: 0 30px 80px rgba(13, 27, 52, .16);
            animation: authIn .5s ease both;
        }

        @keyframes authIn {
            from { opacity: 0; transform: translateY(14px) scale(.985); }
            to   { opacity: 1; transform: none; }
        }

        /* ---------- Brand panel ---------- */
        .auth-brand {
            position: relative;
            overflow: hidden;
            color: #fff;
            padding: 56px 46px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background: linear-gradient(155deg, #0d1b34 0%, #152a52 55%, #1f3f7d 100%);
        }

        .auth-brand::before, .auth-brand::after {
            content: "";
            position: absolute;
            border-radius: 50%;
            pointer-events: none;
        }

        .auth-brand::before {
            width: 340px; height: 340px;
            right: -120px; top: -110px;
            background: radial-gradient(circle, rgba(98,160,255,.35), transparent 70%);
        }

        .auth-brand::after {
            width: 300px; height: 300px;
            left: -110px; bottom: -120px;
            background: radial-gradient(circle, rgba(167,139,250,.30), transparent 70%);
        }

        .auth-brand > * { position: relative; z-index: 1; }

        .auth-logo {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 26px;
            font-weight: 800;
            letter-spacing: -.3px;
        }

        .auth-logo-mark {
            width: 42px; height: 42px;
            border-radius: 12px;
            display: grid;
            place-items: center;
            font-size: 22px;
            background: rgba(255,255,255,.12);
            border: 1px solid rgba(255,255,255,.18);
            backdrop-filter: blur(6px);
        }

        .auth-logo span.accent { color: #7db4ff; }

        .auth-hero h1 {
            font-size: 36px;
            line-height: 1.25;
            margin: 0 0 16px;
            letter-spacing: -.5px;
        }

        .auth-hero p {
            color: #c3d0e8;
            line-height: 1.8;
            font-size: 15px;
            margin: 0;
        }

        .auth-features {
            list-style: none;
            padding: 0;
            margin: 0;
            display: grid;
            gap: 12px;
        }

        .auth-features li {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 14px;
            color: #e4ecfa;
            padding: 11px 14px;
            background: rgba(255,255,255,.07);
            border: 1px solid rgba(255,255,255,.10);
            border-radius: 12px;
        }

        .auth-features li span:first-child { font-size: 17px; }

        /* ---------- Form panel ---------- */
        .auth-form-area {
            padding: 48px 46px;
            display: flex;
            flex-direction: column;
            justify-content: center;
        }

        .auth-form-area h2 {
            color: var(--auth-text);
            font-size: 28px;
            margin: 0 0 8px;
            letter-spacing: -.4px;
        }

        .auth-subtitle {
            color: var(--auth-muted);
            font-size: 14px;
            margin: 0 0 24px;
            line-height: 1.6;
        }

        .auth-tabs {
            position: relative;
            display: grid;
            grid-template-columns: 1fr 1fr;
            background: #f1f5fb;
            padding: 5px;
            border-radius: 13px;
            margin-bottom: 22px;
        }

        .auth-tab {
            position: relative;
            z-index: 1;
            border: none;
            padding: 11px;
            border-radius: 9px;
            cursor: pointer;
            font-weight: 600;
            font-size: 14px;
            background: transparent;
            color: var(--auth-muted);
            transition: color .2s, background .2s, box-shadow .2s;
        }

        .auth-tab.active {
            background: #fff;
            color: var(--auth-blue);
            box-shadow: 0 2px 10px rgba(13,27,52,.10);
        }

        .auth-form { display: flex; flex-direction: column; gap: 15px; }

        .auth-field { display: flex; flex-direction: column; gap: 7px; }
        .auth-field[hidden] { display: none; }

        .auth-field label {
            font-size: 13px;
            font-weight: 600;
            color: var(--auth-text);
        }

        .auth-input-wrap { position: relative; }

        .auth-input-wrap .auth-icon {
            position: absolute;
            left: 14px; top: 50%;
            transform: translateY(-50%);
            font-size: 15px;
            opacity: .55;
            pointer-events: none;
        }

        .auth-input-wrap input {
            width: 100%;
            padding: 13px 44px 13px 42px;
            border: 1.5px solid var(--auth-border);
            border-radius: 12px;
            outline: none;
            font-size: 14px;
            background: #fbfcfe;
            color: var(--auth-text);
            transition: border-color .2s, box-shadow .2s, background .2s;
            font-family: inherit;
        }

        .auth-input-wrap input:focus {
            border-color: var(--auth-blue);
            background: #fff;
            box-shadow: 0 0 0 4px rgba(47,111,224,.12);
        }

        .auth-input-wrap input[aria-invalid="true"] {
            border-color: var(--auth-danger);
            box-shadow: 0 0 0 4px rgba(201,59,59,.08);
        }

        .auth-toggle-pass {
            position: absolute;
            right: 8px; top: 50%;
            transform: translateY(-50%);
            border: none;
            background: transparent;
            cursor: pointer;
            font-size: 16px;
            padding: 6px 8px;
            border-radius: 8px;
            opacity: .65;
        }

        .auth-toggle-pass:hover { opacity: 1; background: #eef3fb; }

        .auth-field-error {
            color: var(--auth-danger);
            font-size: 12px;
            min-height: 0;
        }

        .auth-capslock {
            display: none;
            font-size: 12px;
            color: #b36a00;
        }
        .auth-capslock.visible { display: block; }

        /* Strength meter */
        .auth-strength[hidden] { display: none; }

        .auth-strength-bar {
            height: 6px;
            background: #eaf0f9;
            border-radius: 99px;
            overflow: hidden;
        }

        .auth-strength-fill {
            height: 100%;
            width: 0;
            border-radius: 99px;
            transition: width .3s, background .3s;
        }

        .auth-strength-label {
            font-size: 12px;
            margin-top: 6px;
            color: var(--auth-muted);
        }

        .auth-rules {
            list-style: none;
            padding: 0;
            margin: 8px 0 0;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 4px 10px;
            font-size: 12px;
            color: var(--auth-muted);
        }

        .auth-rules li.ok { color: var(--auth-success); }
        .auth-rules li::before { content: "○ "; }
        .auth-rules li.ok::before { content: "● "; }

        .auth-submit {
            width: 100%;
            border: none;
            background: linear-gradient(135deg, #3b7bf0, #2358b8);
            color: #fff;
            padding: 14px;
            border-radius: 12px;
            font-size: 15px;
            font-weight: 700;
            cursor: pointer;
            margin-top: 4px;
            transition: transform .15s, box-shadow .2s, opacity .2s;
            box-shadow: 0 8px 22px rgba(47,111,224,.30);
            font-family: inherit;
        }

        .auth-submit:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 12px 28px rgba(47,111,224,.36);
        }

        .auth-submit:disabled { opacity: .6; cursor: not-allowed; box-shadow: none; }

        .auth-message {
            display: none;
            padding: 12px 14px;
            border-radius: 11px;
            font-size: 13px;
            line-height: 1.5;
            margin-bottom: 14px;
        }

        .auth-message.error   { display: block; background: #fff1f1; color: #b02f2f; border: 1px solid #f6d3d3; }
        .auth-message.success { display: block; background: #ebf9f1; color: #176b42; border: 1px solid #c9ecd9; }

        .auth-demo-note {
            color: var(--auth-muted);
            font-size: 11.5px;
            line-height: 1.7;
            margin: 20px 0 0;
            text-align: center;
        }

        .auth-logout {
            border: 1px solid #e3eaf4;
            background: #fff;
            color: #14233f;
            padding: 9px 13px;
            border-radius: 9px;
            cursor: pointer;
            font-size: 13px;
            font-weight: 600;
            margin-left: 10px;
        }

        .auth-logout:hover { background: #f3f6fc; }

        @media (max-width: 800px) {
            .auth-container { grid-template-columns: 1fr; max-width: 460px; min-height: 0; }
            .auth-brand { padding: 28px; gap: 18px; }
            .auth-hero h1 { font-size: 24px; }
            .auth-features { display: none; }
            .auth-form-area { padding: 30px 24px; }
            .auth-rules { grid-template-columns: 1fr; }
        }

        @media (prefers-reduced-motion: reduce) {
            .auth-container { animation: none; }
            .auth-screen * { transition: none !important; }
        }
    `;

    const styleElement = document.createElement("style");
    styleElement.textContent = styles;
    document.head.appendChild(styleElement);

    // ========================================
    // MARKUP (static only — no user data inserted)
    // ========================================

    const authScreen = document.createElement("section");
    authScreen.className = "auth-screen";
    authScreen.id = "uniflow-auth-screen";

    authScreen.innerHTML = `
        <div class="auth-container">

            <div class="auth-brand">
                <div class="auth-logo">
                    <div class="auth-logo-mark">🎓</div>
                    <div>Uni<span class="accent">Flow</span></div>
                </div>

                <div class="auth-hero">
                    <h1>Your university life, organized.</h1>
                    <p>
                        One place for your courses, lectures, assignments,
                        schedules, and university resources.
                    </p>
                </div>

                <ul class="auth-features">
                    <li><span>📚</span><span>Access your courses</span></li>
                    <li><span>📂</span><span>Organize your study materials</span></li>
                    <li><span>✅</span><span>Follow your academic tasks</span></li>
                    <li><span>🔔</span><span>Stay updated with university news</span></li>
                </ul>
            </div>

            <div class="auth-form-area">

                <h2 id="auth-heading">Welcome back!</h2>
                <p class="auth-subtitle" id="auth-subtitle">
                    Sign in to continue to your student dashboard.
                </p>

                <div class="auth-tabs" role="tablist">
                    <button type="button" class="auth-tab active" id="login-tab"
                        role="tab" aria-selected="true">Login</button>
                    <button type="button" class="auth-tab" id="register-tab"
                        role="tab" aria-selected="false">Register</button>
                </div>

                <div class="auth-message" id="auth-message"
                    role="status" aria-live="polite"></div>

                <form class="auth-form" id="auth-form" novalidate>

                    <div class="auth-field" id="name-field" hidden>
                        <label for="auth-name">Full name</label>
                        <div class="auth-input-wrap">
                            <span class="auth-icon">👤</span>
                            <input id="auth-name" type="text" maxlength="60"
                                placeholder="Enter your full name"
                                autocomplete="name">
                        </div>
                        <div class="auth-field-error" id="name-error"></div>
                    </div>

                    <div class="auth-field">
                        <label for="auth-email">University email</label>
                        <div class="auth-input-wrap">
                            <span class="auth-icon">✉️</span>
                            <input id="auth-email" type="email" maxlength="254"
                                placeholder="student@example.com"
                                autocomplete="email" autocapitalize="off"
                                spellcheck="false">
                        </div>
                        <div class="auth-field-error" id="email-error"></div>
                    </div>

                    <div class="auth-field">
                        <label for="auth-password">Password</label>
                        <div class="auth-input-wrap">
                            <span class="auth-icon">🔒</span>
                            <input id="auth-password" type="password" maxlength="128"
                                placeholder="Enter your password"
                                autocomplete="current-password">
                            <button type="button" class="auth-toggle-pass"
                                id="toggle-pass" aria-label="Show password">👁️</button>
                        </div>
                        <div class="auth-capslock" id="capslock-warning">
                            ⚠️ Caps Lock is on
                        </div>
                        <div class="auth-field-error" id="password-error"></div>

                        <div class="auth-strength" id="auth-strength" hidden>
                            <div class="auth-strength-bar">
                                <div class="auth-strength-fill" id="strength-fill"></div>
                            </div>
                            <div class="auth-strength-label" id="strength-label"></div>
                            <ul class="auth-rules" id="auth-rules">
                                <li data-rule="length">${MIN_PASSWORD_LENGTH}+ characters</li>
                                <li data-rule="lower">Lowercase letter</li>
                                <li data-rule="upper">Uppercase letter</li>
                                <li data-rule="digit">Number</li>
                                <li data-rule="symbol">Symbol (!@#$…)</li>
                                <li data-rule="common">Not a common password</li>
                            </ul>
                        </div>
                    </div>

                    <div class="auth-field" id="confirm-field" hidden>
                        <label for="auth-confirm">Confirm password</label>
                        <div class="auth-input-wrap">
                            <span class="auth-icon">🔐</span>
                            <input id="auth-confirm" type="password" maxlength="128"
                                placeholder="Confirm your password"
                                autocomplete="new-password">
                        </div>
                        <div class="auth-field-error" id="confirm-error"></div>
                    </div>

                    <button type="submit" class="auth-submit" id="auth-submit">
                        Login to UniFlow
                    </button>

                </form>

                <p class="auth-demo-note">
                    🔒 Accounts are authenticated by the UniFlow server.
                    Use HTTPS when the site is published.
                </p>

            </div>
        </div>
    `;

    document.body.prepend(authScreen);

    const app = document.querySelector(".app");

    if (!app) {
        console.error("UniFlow: Could not find the .app element.");
        return;
    }

    // ========================================
    // ELEMENTS
    // ========================================

    const $ = id => document.getElementById(id);

    const authForm = $("auth-form");
    const loginTab = $("login-tab");
    const registerTab = $("register-tab");
    const nameField = $("name-field");
    const confirmField = $("confirm-field");
    const nameInput = $("auth-name");
    const emailInput = $("auth-email");
    const passwordInput = $("auth-password");
    const confirmInput = $("auth-confirm");
    const heading = $("auth-heading");
    const subtitle = $("auth-subtitle");
    const submitButton = $("auth-submit");
    const message = $("auth-message");
    const strengthBox = $("auth-strength");
    const strengthFill = $("strength-fill");
    const strengthLabel = $("strength-label");
    const rulesList = $("auth-rules");
    const togglePass = $("toggle-pass");
    const capsWarning = $("capslock-warning");

    const fieldErrors = {
        name: $("name-error"),
        email: $("email-error"),
        password: $("password-error"),
        confirm: $("confirm-error")
    };

    let mode = "login";
    let busy = false;
    let idleTimer = null;
    let lastActivity = Date.now();
    let activityWatcherStarted = false;

    // ========================================
    // STORAGE HELPERS
    // ========================================

    function readJSON(storage, key, fallback) {
        try {
            const value = JSON.parse(storage.getItem(key));
            return value && typeof value === "object" ? value : fallback;
        } catch {
            return fallback;
        }
    }

    function writeJSON(storage, key, value) {
        try {
            storage.setItem(key, JSON.stringify(value));
            return true;
        } catch {
            return false;
        }
    }

    // ========================================
    // HTTP HELPERS - the server handles password hashing and lockout.
    // ========================================

    async function apiJson(path, data) {
        const response = await fetch(API_BASE + path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
            const details = payload.errors;
            let errorMessage = payload.message || payload.title || "Request failed.";
            if (Array.isArray(details) && details.length) {
                errorMessage = details.join(" ");
            } else if (details && typeof details === "object") {
                const firstMessages = Object.values(details).flat();
                if (firstMessages.length) errorMessage = firstMessages.join(" ");
            }
            throw new Error(errorMessage);
        }

        return payload;
    }

    // ========================================
    // VALIDATION
    // ========================================

    const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function normalizeEmail(value) {
        return value.trim().toLowerCase();
    }

    function normalizeName(value) {
        return value.replace(/\s+/g, " ").trim();
    }

    function getPasswordChecks(password, email) {
        const localPart = (email || "").split("@")[0];

        return {
            length: password.length >= MIN_PASSWORD_LENGTH,
            lower: /[a-z]/.test(password),
            upper: /[A-Z]/.test(password),
            digit: /\d/.test(password),
            symbol: /[^A-Za-z0-9]/.test(password),
            common:
                password.length > 0 &&
                !COMMON_PASSWORDS.includes(password.toLowerCase()) &&
                !(localPart.length >= 3 && password.toLowerCase().includes(localPart))
        };
    }

    function getStrength(password, email) {
        const checks = getPasswordChecks(password, email);
        let score = Object.values(checks).filter(Boolean).length;

        if (password.length >= 14) score += 1;
        if (password.length >= 18) score += 1;

        const levels = [
            { max: 2, label: "Very weak", color: "#d64545", width: 15 },
            { max: 4, label: "Weak", color: "#e8803a", width: 35 },
            { max: 5, label: "Fair", color: "#e3b23c", width: 60 },
            { max: 6, label: "Strong", color: "#4caf72", width: 82 },
            { max: 99, label: "Very strong", color: "#1b8a52", width: 100 }
        ];

        const level = levels.find(item => score <= item.max);
        return { checks, level };
    }

    function updateStrengthUI() {
        if (mode !== "register") return;

        const password = passwordInput.value;
        const { checks, level } = getStrength(
            password,
            normalizeEmail(emailInput.value)
        );

        strengthFill.style.width = password ? level.width + "%" : "0";
        strengthFill.style.background = level.color;
        strengthLabel.textContent = password ? "Strength: " + level.label : "";

        rulesList.querySelectorAll("li").forEach(item => {
            item.classList.toggle("ok", !!checks[item.dataset.rule]);
        });
    }

    // ========================================
    // UI HELPERS
    // ========================================

    function showMessage(text, type) {
        message.textContent = text;
        message.className = "auth-message " + type;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "auth-message";
    }

    function setFieldError(field, input, text) {
        fieldErrors[field].textContent = text || "";

        if (input) {
            if (text) input.setAttribute("aria-invalid", "true");
            else input.removeAttribute("aria-invalid");
        }
    }

    function clearFieldErrors() {
        setFieldError("name", nameInput, "");
        setFieldError("email", emailInput, "");
        setFieldError("password", passwordInput, "");
        setFieldError("confirm", confirmInput, "");
    }

    function setBusy(state, label) {
        busy = state;
        submitButton.disabled = state;

        if (label) submitButton.textContent = label;
    }

    function defaultSubmitLabel() {
        return mode === "register" ? "Create account" : "Login to UniFlow";
    }

    function updateMode(newMode) {
        mode = newMode;
        clearMessage();
        clearFieldErrors();

        const isRegister = mode === "register";

        loginTab.classList.toggle("active", !isRegister);
        registerTab.classList.toggle("active", isRegister);
        loginTab.setAttribute("aria-selected", String(!isRegister));
        registerTab.setAttribute("aria-selected", String(isRegister));

        nameField.hidden = !isRegister;
        confirmField.hidden = !isRegister;
        strengthBox.hidden = !isRegister;

        passwordInput.autocomplete = isRegister ? "new-password" : "current-password";
        passwordInput.placeholder = isRegister
            ? "Create a strong password"
            : "Enter your password";

        heading.textContent = isRegister ? "Create your account" : "Welcome back!";
        subtitle.textContent = isRegister
            ? "Join UniFlow and organize your semester."
            : "Sign in to continue to your student dashboard.";

        setBusy(false, defaultSubmitLabel());
        updateStrengthUI();
    }

    // ========================================
    // SERVER SESSION (JWT + idle timeout)
    // ========================================

    function createSession(result) {
        const tokenExpires = Date.parse(result.expiresAtUtc);
        const user = result.user;

        if (!result.token || !Number.isFinite(tokenExpires) ||
            tokenExpires <= Date.now() || !user || !user.email) {
            throw new Error("The server returned an invalid login session.");
        }

        const session = {
            token: result.token,
            tokenExpires,
            idleExpires: Date.now() + SESSION_IDLE_MS,
            user: {
                id: user.id,
                email: user.email,
                name: user.fullName || user.email,
                specialization: user.specialization || "AI"
            }
        };

        if (!writeJSON(sessionStorage, SESSION_KEY, session)) {
            throw new Error("Could not save the login session in this browser.");
        }

        return session;
    }

    function getValidSession() {
        const session = readJSON(sessionStorage, SESSION_KEY, null);
        if (!session || typeof session.token !== "string" ||
            typeof session.tokenExpires !== "number" ||
            typeof session.idleExpires !== "number" ||
            !session.user || typeof session.user.email !== "string" ||
            Date.now() >= session.tokenExpires ||
            Date.now() >= session.idleExpires) {
            sessionStorage.removeItem(SESSION_KEY);
            return null;
        }
        return session;
    }

    function touchSession() {
        const now = Date.now();
        if (now - lastActivity < 15000) return;
        lastActivity = now;

        const session = getValidSession();
        if (session) {
            // Activity extends idle time, never the JWT expiration.
            session.idleExpires = now + SESSION_IDLE_MS;
            writeJSON(sessionStorage, SESSION_KEY, session);
        }
    }

    function startIdleWatcher() {
        if (!activityWatcherStarted) {
            ["click", "keydown", "mousemove", "touchstart", "scroll"]
                .forEach(name => document.addEventListener(name, touchSession, { passive: true }));
            activityWatcherStarted = true;
        }

        clearInterval(idleTimer);
        idleTimer = setInterval(() => {
            if (!getValidSession() && app.style.display !== "none") {
                logout("Your session expired. Please sign in again.");
            }
        }, 15000);
    }

    function logout(text) {
        // JWT remains valid on the server until expiry; this removes the local copy.
        sessionStorage.removeItem(SESSION_KEY);
        clearInterval(idleTimer);

        try {
            if (typeof window.uniflowOnLogout === "function") window.uniflowOnLogout();
            document.dispatchEvent(new CustomEvent("uniflow:logout"));
        } catch (e) {
            console.error("Logout cleanup error:", e);
        }

        app.style.display = "none";
        authScreen.style.display = "flex";
        authForm.reset();
        updateMode("login");
        if (text) showMessage(text, "success");
    }

    // Authenticated fetch used by all pages.
    window.uniflowApiFetch = async function(path, options = {}) {
        const session = getValidSession();
        if (!session) {
            logout("Your session expired. Please sign in again.");
            throw new Error("Not signed in.");
        }

        const headers = new Headers(options.headers || {});
        headers.set("Authorization", "Bearer " + session.token);
        const url = path.startsWith("/api/") ? path : API_BASE + path;
        const response = await fetch(url, { ...options, headers });

        if (response.status === 401) {
            logout("Your session expired. Please sign in again.");
        }
        return response;
    };

    // Returns the current authenticated user object or null.
    window.uniflowGetUser = function() {
        const session = getValidSession();
        return session ? session.user : null;
    };

    // Register a callback to run when the user successfully logs in or when
    // a session is restored. Used by script.js to load live data from the API.
    const _loginCallbacks = [];
    window.uniflowOnLogin = function(callback) {
        if (typeof callback === "function") {
            _loginCallbacks.push(callback);
        }
    };

    function fireLoginCallbacks(user) {
        for (const cb of _loginCallbacks) {
            try { cb(user); } catch (err) { console.error("uniflowOnLogin cb error:", err); }
        }
    }

    // ========================================
    // SHOW APP
    // ========================================

    function showApp(user) {
        authScreen.style.display = "none";
        app.style.display = "";

        const userInfo = document.querySelector(".user-info");

        if (userInfo) {
            const nameElement = userInfo.querySelector("h4, h3, strong");
            if (nameElement) nameElement.textContent = user.name;
        }

        const avatar = document.querySelector(".avatar");

        if (avatar) {
            avatar.textContent = user.name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map(part => part[0].toUpperCase())
                .join("");
        }

        if (user.specialization) {
            const specSelect = document.getElementById("specialization");
            if (specSelect) specSelect.value = user.specialization;
        }

        document.getElementById("uniflow-logout")?.remove();

        const userArea = document.querySelector(".user-info")?.parentElement;

        if (userArea) {
            const button = document.createElement("button");
            button.id = "uniflow-logout";
            button.className = "auth-logout";
            button.type = "button";
            button.textContent = "Logout";
            button.addEventListener("click", () => logout("You have been logged out."));
            userArea.appendChild(button);
        }

        lastActivity = Date.now();
        startIdleWatcher();

        // Notify script.js and any other listeners that login succeeded.
        fireLoginCallbacks(user);

        // Also dispatch a DOM event for loose coupling.
        document.dispatchEvent(new CustomEvent("uniflow:login", { detail: { user } }));
    }

    // ========================================
    // REGISTER / LOGIN
    // ========================================

    async function handleRegister() {
        const name = normalizeName(nameInput.value);
        const email = normalizeEmail(emailInput.value);
        const password = passwordInput.value;
        let valid = true;

        if (name.length < 2) {
            setFieldError("name", nameInput, "Please enter your full name.");
            valid = false;
        }
        if (!EMAIL_PATTERN.test(email) || email.length > 254) {
            setFieldError("email", emailInput, "Enter a valid email address.");
            valid = false;
        }
        const checks = getPasswordChecks(password, email);
        if (!Object.values(checks).every(Boolean)) {
            setFieldError("password", passwordInput,
                "Password does not meet all the requirements.");
            valid = false;
        }
        if (password !== confirmInput.value) {
            setFieldError("confirm", confirmInput, "Passwords do not match.");
            valid = false;
        }
        if (!valid) return;

        setBusy(true, "Creating account…");
        await apiJson("/auth/register", {
            fullName: name, email, password
        });

        // Sign in to receive a real server-issued JWT after registration.
        try {
            const result = await apiJson("/auth/login", { email, password });
            const session = createSession(result);
            authForm.reset();
            showApp(session.user);
        } catch (error) {
            // Registration may have succeeded even if automatic login failed.
            updateMode("login");
            emailInput.value = email;
            showMessage("Account created. Please sign in to continue.", "success");
        }
    }

    async function handleLogin() {
        const email = normalizeEmail(emailInput.value);
        const password = passwordInput.value;
        if (!EMAIL_PATTERN.test(email) || !password) {
            showMessage("Enter your email and password.", "error");
            return;
        }

        setBusy(true, "Signing in…");
        const result = await apiJson("/auth/login", { email, password });
        const session = createSession(result);
        authForm.reset();
        showApp(session.user);
    }

    // ========================================
    // EVENTS
    // ========================================

    loginTab.addEventListener("click", () => updateMode("login"));
    registerTab.addEventListener("click", () => updateMode("register"));

    togglePass.addEventListener("click", () => {
        const show = passwordInput.type === "password";

        passwordInput.type = show ? "text" : "password";
        togglePass.textContent = show ? "🙈" : "👁️";
        togglePass.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });

    passwordInput.addEventListener("input", () => {
        setFieldError("password", passwordInput, "");
        updateStrengthUI();
    });

    emailInput.addEventListener("input", () => {
        setFieldError("email", emailInput, "");
        updateStrengthUI();
    });

    nameInput.addEventListener("input", () => setFieldError("name", nameInput, ""));
    confirmInput.addEventListener("input", () => setFieldError("confirm", confirmInput, ""));

    [passwordInput, confirmInput].forEach(input => {
        input.addEventListener("keyup", event => {
            if (typeof event.getModifierState === "function") {
                capsWarning.classList.toggle(
                    "visible",
                    event.getModifierState("CapsLock")
                );
            }
        });

        input.addEventListener("blur", () => capsWarning.classList.remove("visible"));
    });

    authForm.addEventListener("submit", async event => {
        event.preventDefault();

        if (busy) return;

        clearMessage();
        clearFieldErrors();

        // Password verification and account lockout run on the API server.

        try {
            if (mode === "register") await handleRegister();
            else await handleLogin();
        } catch (error) {
            console.error("UniFlow auth error:", error);
            showMessage(error.message || "Something went wrong. Please try again.", "error");
            setBusy(false, defaultSubmitLabel());
        }
    });

    // ========================================
    // INIT
    // ========================================

    app.style.display = "none";

    const session = getValidSession();

    if (session) {
        // Validate the JWT against the server before restoring the UI.
        window.uniflowApiFetch("/auth/me")
            .then(async response => {
                if (!response.ok) throw new Error("Unable to restore session.");
                const user = await response.json();
                const renewedSession = getValidSession();
                if (renewedSession) {
                    renewedSession.user = {
                        id: user.id,
                        email: user.email,
                        name: user.fullName || user.email
                    };
                    writeJSON(sessionStorage, SESSION_KEY, renewedSession);
                    showApp(renewedSession.user);
                }
            })
            .catch(error => {
                if (error instanceof TypeError) {
                    showMessage("Can't connect to UniFlow server. Please try again.", "error");
                } else {
                    sessionStorage.removeItem(SESSION_KEY);
                }
            });
    }
})();