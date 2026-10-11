/**
 * Sujal Academy - Learning Hub Core Logic
 * Handles interactive lessons, code previews, live HTML runner,
 * quizzes with instant feedback, flashcards, focus sprint timer,
 * and Supabase cloud progress synchronization via SujalAuth.
 */
(function () {
    "use strict";

    const $ = id => document.getElementById(id);
    const $$ = sel => Array.from(document.querySelectorAll(sel));

    // Audio SFX Engine (Paper, Chalk, Click transients)
    let audioCtx = null;
    let sfxOn = false;

    function initAudio() {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) audioCtx = new AudioContextClass();
        }
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume();
        }
    }

    function playClickSound() {
        if (!sfxOn || !audioCtx) return;
        try {
            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.exponentialRampToValueAtTime(80, now + 0.03);
            gain.gain.setValueAtTime(0.04, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.03);
        } catch (e) { }
    }

    // Sound toggle
    const soundToggle = $("soundToggle");
    if (soundToggle) {
        soundToggle.addEventListener("click", () => {
            initAudio();
            sfxOn = !sfxOn;
            soundToggle.classList.toggle("active", sfxOn);
            const icon = soundToggle.querySelector(".sound-icon");
            const label = soundToggle.querySelector(".sound-label");
            if (sfxOn) {
                if (icon) icon.textContent = "🔊";
                if (label) label.textContent = "SFX ON";
                playClickSound();
            } else {
                if (icon) icon.textContent = "🔈";
                if (label) label.textContent = "SFX OFF";
            }
        });
    }

    // Mobile navbar toggle
    const menuButton = document.querySelector(".menu-button");
    const navbar = document.querySelector(".navbar");
    if (menuButton && navbar) {
        menuButton.addEventListener("click", () => {
            navbar.classList.toggle("nav-open");
            const open = navbar.classList.contains("nav-open");
            menuButton.setAttribute("aria-expanded", String(open));
            menuButton.textContent = open ? "✕" : "☰";
        });
    }

    /* ================= COMPREHENSIVE CURRICULUM DATA ================= */
    const LESSONS = [
        // --- MATHEMATICS (CLASSES 6-10) ---
        {
            id: "maths-linear",
            subject: "maths",
            level: "Classes 8–10",
            symbol: "∑",
            title: "Linear Equations, Decoded",
            desc: "Understand the geometry and story hidden inside y = mx + c.",
            tags: ["Algebra", "Slope", "Graphs"],
            notes: [
                ["The Concept", "A linear equation describes a straight line on a Cartesian plane. The variables x and y change in direct proportion."],
                ["The Slope (m)", "Slope tells you how steep the line is: how much y changes every time x steps forward by 1. Positive climbs upward, negative falls, zero is completely flat."],
                ["The Y-Intercept (c)", "Set x = 0. The point (0, c) is exactly where the line cuts through the vertical y-axis."]
            ],
            tryTask: "For y = 3x + 2: the slope is 3 and the line crosses the y-axis at (0, 2). If x increases by 2, y increases by 6.",
            quiz: [
                {
                    q: "In the equation y = 4x + 7, what is the slope (gradient)?",
                    o: ["7", "4", "x", "11"],
                    a: 1,
                    e: "The coefficient multiplying x is the slope, so m = 4."
                },
                {
                    q: "Where does the line y = 2x + 5 cross the y-axis?",
                    o: ["(5, 0)", "(0, 2)", "(0, 5)", "(2, 5)"],
                    a: 2,
                    e: "At the y-axis, x = 0. Plugging in x = 0 gives y = 5, so the point is (0, 5)."
                },
                {
                    q: "What does a negative slope mean for a line moving left to right?",
                    o: ["It rises upward", "It slopes downward", "It stays horizontal", "It is vertical"],
                    a: 1,
                    e: "A negative slope means that as x increases, y decreases, so the line drops downward."
                }
            ]
        },
        {
            id: "maths-fractions",
            subject: "maths",
            level: "Classes 6–8",
            symbol: "½",
            title: "Fractions Without Fear",
            desc: "Equivalent fractions, common denominators, and calculating parts of wholes.",
            tags: ["Arithmetic", "Foundations"],
            notes: [
                ["Equivalent Fractions", "Multiplying or dividing both the numerator and denominator by the same non-zero number produces a fraction of equal value."],
                ["Adding & Subtracting", "Find a common denominator first so the parts are the same size, then add the numerators."],
                ["Parts of a Quantity", "To find 3/4 of 20: divide by the denominator (20 ÷ 4 = 5), then multiply by the numerator (5 × 3 = 15)."]
            ],
            tryTask: "Three quarters of 24 is 24 ÷ 4 × 3 = 18.",
            quiz: [
                {
                    q: "Which fraction is equivalent to 1/2?",
                    o: ["2/3", "3/6", "4/6", "5/8"],
                    a: 1,
                    e: "3/6 simplifies to 1/2 when you divide both numerator and denominator by 3."
                },
                {
                    q: "What is 1/4 + 1/4?",
                    o: ["1/8", "1/4", "1/2", "2/8"],
                    a: 2,
                    e: "1/4 + 1/4 = 2/4, which simplifies directly to 1/2."
                },
                {
                    q: "What is 3/4 of 20?",
                    o: ["5", "10", "15", "16"],
                    a: 2,
                    e: "20 divided by 4 is 5. Then 5 multiplied by 3 gives 15."
                }
            ]
        },
        {
            id: "maths-percentage",
            subject: "maths",
            level: "Classes 6–8",
            symbol: "%",
            title: "Percentage Power-Up",
            desc: "Convert between fractions, decimals, and percentages in everyday situations.",
            tags: ["Arithmetic", "Real Life"],
            notes: [
                ["Meaning of Percent", "Percent literally means 'per hundred'. 25% = 25/100 = 1/4 = 0.25."],
                ["Finding Percentages", "Convert percentage to decimal or fraction, then multiply by the total."],
                ["Percentage Change", "Formula: (Change ÷ Original value) × 100%. Always compare to the original starting value."]
            ],
            tryTask: "10% of 250 is 25, because 10% is one-tenth. 20% of 250 is 50.",
            quiz: [
                {
                    q: "What is 10% of 250?",
                    o: ["2.5", "15", "25", "50"],
                    a: 2,
                    e: "10% is 10/100 = 1/10. 250 ÷ 10 = 25."
                },
                {
                    q: "What is 25% simplified as a fraction?",
                    o: ["1/2", "1/3", "1/4", "3/4"],
                    a: 2,
                    e: "25/100 simplifies to 1/4."
                },
                {
                    q: "A score increases from 40 to 50. What is the percentage increase?",
                    o: ["10%", "20%", "25%", "40%"],
                    a: 2,
                    e: "The increase is 10. (10 / 40) × 100% = 25%."
                }
            ]
        },

        // --- SCIENCE (CLASSES 6-10) ---
        {
            id: "science-motion",
            subject: "science",
            level: "Classes 8–10",
            symbol: "↗",
            title: "Motion, Speed & Force",
            desc: "Connect speed, acceleration, and Newton’s laws to everyday movement.",
            tags: ["Physics", "Mechanics"],
            notes: [
                ["Speed vs Velocity", "Speed is distance covered per unit time. Velocity includes both speed and the direction of movement."],
                ["Acceleration", "Acceleration is the rate of change of velocity: a = (v - u) / t. Measured in m/s²."],
                ["Newton's Second Law", "Force = mass × acceleration (F = ma). A larger net force on a given mass yields greater acceleration."]
            ],
            tryTask: "A runner covers 100 metres in 20 seconds. Their average speed is 100 ÷ 20 = 5 m/s.",
            quiz: [
                {
                    q: "How is average speed calculated?",
                    o: ["Distance × time", "Distance ÷ time", "Time ÷ distance", "Mass × acceleration"],
                    a: 1,
                    e: "Speed = total distance divided by total time."
                },
                {
                    q: "What is the SI unit of force?",
                    o: ["Joule", "Watt", "Pascal", "Newton"],
                    a: 3,
                    e: "Force is measured in Newtons (N), where 1 N = 1 kg·m/s²."
                },
                {
                    q: "If the net force acting on an object is zero, what happens to its velocity?",
                    o: ["It must stop immediately", "It does not change", "It speeds up", "It reverses direction"],
                    a: 1,
                    e: "By Newton's First Law, zero net force means zero acceleration, so velocity remains unchanged."
                }
            ]
        },
        {
            id: "science-light",
            subject: "science",
            level: "Classes 8–10",
            symbol: "✧",
            title: "Light: Reflection & Refraction",
            desc: "Understand why light bounces off mirrors and bends through glass and water.",
            tags: ["Physics", "Optics"],
            notes: [
                ["Reflection", "Light bounces off surfaces. The angle of incidence equals the angle of reflection (∠i = ∠r), measured from the normal line."],
                ["The Normal", "An imaginary line drawn perpendicular (at 90°) to the surface at the point of incidence."],
                ["Refraction", "Light changes speed when travelling from one medium to another (e.g. air to glass), causing its ray to bend."]
            ],
            tryTask: "When light travels from air into water, it slows down and bends towards the normal line.",
            quiz: [
                {
                    q: "From where are the angles of incidence and reflection measured?",
                    o: ["The surface plane", "The normal line", "The reflected ray", "The mirror edge"],
                    a: 1,
                    e: "Both angles are measured between the ray and the normal (perpendicular) line."
                },
                {
                    q: "What causes light to bend during refraction?",
                    o: ["Change in its colour", "Change in its speed between media", "Reflection from dust", "Change in brightness"],
                    a: 1,
                    e: "Light bends at boundaries because its speed changes in different transparent media."
                }
            ]
        },
        {
            id: "science-ecosystem",
            subject: "science",
            level: "Classes 6–8",
            symbol: "❋",
            title: "Ecosystems & Food Webs",
            desc: "Explore producers, consumers, and how energy flows through living systems.",
            tags: ["Biology", "Ecology"],
            notes: [
                ["Producers", "Plants and algae produce their own food via photosynthesis and form the foundation of ecosystems."],
                ["Consumers", "Herbivores consume producers (primary consumers), while carnivores eat other animals (secondary consumers)."],
                ["Decomposers", "Fungi and bacteria recycle dead organic matter back into essential soil nutrients."]
            ],
            tryTask: "Draw a simple food chain: Grass (producer) → Grasshopper (primary) → Frog (secondary) → Snake (tertiary).",
            quiz: [
                {
                    q: "In an ecosystem, which organism produces its own food?",
                    o: ["Herbivore", "Carnivore", "Green plant (producer)", "Fungus"],
                    a: 2,
                    e: "Producers use sunlight, water, and carbon dioxide to make food via photosynthesis."
                },
                {
                    q: "In a food web diagram, what does an arrow point towards?",
                    o: ["The food source", "The organism doing the eating", "The sun", "The ground"],
                    a: 1,
                    e: "The arrow indicates the direction of energy flow, pointing to the consumer."
                }
            ]
        },

        // --- PROGRAMMING: PYTHON ---
        {
            id: "python-variables",
            subject: "python",
            level: "Beginner",
            symbol: "{ }",
            title: "Python: Variables & Types",
            desc: "Store names, numbers, and text in named variables and print them.",
            tags: ["Python", "Variables"],
            codeLang: "python",
            codeSample: 'name = "Asha"\nage = 15\nprint("Hello,", name)\nprint("Next year you will be", age + 1)',
            codeOutput: "Hello, Asha\nNext year you will be 16",
            notes: [
                ["Variables as Labels", "A variable is a name that points to a value in memory. Python automatically determines the data type."],
                ["Basic Types", "Strings ('hello'), integers (42), and floating-point numbers (3.14)."],
                ["Printing", "print() outputs text and variables to the console."]
            ],
            tryTask: "Create variables for your favorite city and current temperature, then print them in a sentence.",
            quiz: [
                {
                    q: "What does the code x = 5 do in Python?",
                    o: ["Tests if x equals 5", "Assigns the integer 5 to variable x", "Prints 5", "Creates a loop"],
                    a: 1,
                    e: "The single equals sign '=' is the assignment operator in Python."
                },
                {
                    q: "Which of these is a Python string?",
                    o: ["15", "True", '"Hello World"', "3.14"],
                    a: 2,
                    e: 'Strings are enclosed in quotes, such as "Hello World".'
                }
            ]
        },
        {
            id: "python-loops",
            subject: "python",
            level: "Beginner",
            symbol: "↻",
            title: "Python: Loops & Sequences",
            desc: "Repeat actions automatically with for-loops and while-loops without copying code.",
            tags: ["Python", "Loops"],
            codeLang: "python",
            codeSample: 'for i in range(1, 6):\n    print(i, "squared is", i * i)',
            codeOutput: "1 squared is 1\n2 squared is 4\n3 squared is 9\n4 squared is 16\n5 squared is 25",
            notes: [
                ["Why Loops Matter", "Loops let you execute a block of instructions multiple times efficiently."],
                ["range(start, stop)", "range(1, 6) generates numbers 1, 2, 3, 4, 5. The stop number is excluded."],
                ["Indentation", "Python uses 4 spaces of indentation to mark code belonging inside the loop."]
            ],
            tryTask: "Print the 7 times table from 7 x 1 to 7 x 10 using a single for loop.",
            quiz: [
                {
                    q: "How many times does 'for i in range(5):' run?",
                    o: ["4 times", "5 times", "6 times", "Infinite"],
                    a: 1,
                    e: "range(5) generates five numbers: 0, 1, 2, 3, and 4."
                },
                {
                    q: "How does Python know which lines belong inside a loop?",
                    o: ["Curly braces { }", "Indentation (leading spaces)", "Semicolons", "Parentheses"],
                    a: 1,
                    e: "Python defines code blocks using consistent indentation."
                }
            ]
        },

        // --- PROGRAMMING: WEB & HTML ---
        {
            id: "web-tags",
            subject: "web",
            level: "Beginner",
            symbol: "</>",
            title: "Web & HTML: Tags & Structure",
            desc: "Headings, paragraphs, links, and how HTML describes a webpage to a browser.",
            tags: ["HTML", "Web"],
            isLiveHtml: true,
            codeLang: "html",
            codeSample: '<h1>My Learning Space</h1>\n<p>Welcome to <strong>Sujal Academy</strong>.</p>\n<ul>\n  <li>Mathematics</li>\n  <li>Science</li>\n  <li>Programming</li>\n</ul>',
            notes: [
                ["HTML Tags", "HTML uses tags in pairs: an opening tag like <p> and a closing tag like </p>."],
                ["Headings & Text", "<h1> is the primary heading, <h2> to <h6> are subheadings, and <p> is for body text."],
                ["Lists", "<ul> creates an unordered bulleted list, while <ol> creates a numbered list with <li> items."]
            ],
            tryTask: "Change the heading to your name and add a bullet point for your favorite project.",
            quiz: [
                {
                    q: "Which tag is used for the main title heading on a webpage?",
                    o: ["<head>", "<heading>", "<h1>", "<title>"],
                    a: 2,
                    e: "<h1> represents the top-level main heading on an HTML page."
                },
                {
                    q: "Which tag creates a clickable hyperlink in HTML?",
                    o: ["<link>", "<a>", "<href>", "<nav>"],
                    a: 1,
                    e: "The <a> (anchor) tag with the href attribute creates a link."
                }
            ]
        },
        {
            id: "web-forms",
            subject: "web",
            level: "Beginner",
            symbol: "☑",
            title: "Web & HTML: Forms & Input",
            desc: "Collect user input with text boxes, checkboxes, buttons, and submit handlers.",
            tags: ["HTML", "Forms"],
            isLiveHtml: true,
            codeLang: "html",
            codeSample: '<form onsubmit="event.preventDefault(); alert(\'Hello, \' + this.student.value + \'!\');">\n  <label>Your Name: <input name="student" required></label><br><br>\n  <button type="submit">Say Hello</button>\n</form>',
            notes: [
                ["<form>", "Groups input controls together to submit user data."],
                ["<input>", "The versatile input element supports types like text, email, number, and checkbox."],
                ["Labels", "The <label> tag associates descriptive text with an input for usability and accessibility."]
            ],
            tryTask: "Add an email input field with type='email' and test submitting the form.",
            quiz: [
                {
                    q: "Which HTML attribute specifies that an input field cannot be left blank?",
                    o: ["validate", "must-fill", "required", "strict"],
                    a: 2,
                    e: "The required attribute prevents form submission if the field is empty."
                }
            ]
        },

        // --- PROGRAMMING: C & JAVA ---
        {
            id: "cj-logic",
            subject: "cj",
            level: "Intermediate",
            symbol: "#",
            title: "C & Java: Logic & Conditionals",
            desc: "Make decisions with if, else if, and boolean comparisons in structured languages.",
            tags: ["C", "Java", "Logic"],
            codeLang: "c",
            codeSample: '#include <stdio.h>\n\nint main() {\n    int marks = 75;\n    if (marks >= 90) printf("Grade: A\\n");\n    else if (marks >= 60) printf("Grade: B\\n");\n    else printf("Keep practicing!\\n");\n    return 0;\n}',
            codeOutput: "Grade: B",
            notes: [
                ["Conditionals", "Both C and Java use if (condition) { ... } else { ... } to branch execution."],
                ["Comparison Operators", "== tests equality, != tests inequality, > and < test numerical order."],
                ["Data Types", "Unlike Python, C and Java require you to explicitly declare variable types like int, float, or char."]
            ],
            tryTask: "Add an extra check for marks >= 40 giving 'Grade: C'.",
            quiz: [
                {
                    q: "In C and Java, which operator checks if two values are equal?",
                    o: ["=", "==", "===", "equals"],
                    a: 1,
                    e: "'==' is the comparison operator for equality, while '=' is for assignment."
                },
                {
                    q: "What must every statement end with in C and Java?",
                    o: ["Period .", "Colon :", "Semicolon ;", "Indent"],
                    a: 2,
                    e: "Statements in C and Java must end with a semicolon ';'."
                }
            ]
        },
        {
            id: "cj-oop",
            subject: "cj",
            level: "Intermediate",
            symbol: "⌘",
            title: "Java: Classes & Objects",
            desc: "Group data and functions into classes with Object-Oriented Programming (OOP).",
            tags: ["Java", "OOP"],
            codeLang: "java",
            codeSample: 'class Student {\n    String name;\n    int marks;\n\n    Student(String name, int marks) {\n        this.name = name;\n        this.marks = marks;\n    }\n\n    void display() {\n        System.out.println(name + " has " + marks + " marks");\n    }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        Student s = new Student("Ravi", 88);\n        s.display();\n    }\n}',
            codeOutput: "Ravi has 88 marks",
            notes: [
                ["Classes & Blueprints", "A class is a blueprint defining variables (attributes) and methods (actions)."],
                ["Objects & Instances", "An object is an actual instance created using the 'new' keyword."],
                ["Constructors", "A constructor method runs automatically when an object is created to set initial values."]
            ],
            tryTask: "Create a second student object for 'Meera' with 94 marks and call display() on it.",
            quiz: [
                {
                    q: "Which keyword is used in Java to instantiate a new object from a class?",
                    o: ["make", "create", "new", "class"],
                    a: 2,
                    e: "The 'new' keyword allocates memory and invokes the constructor."
                }
            ]
        }
    ];

    /* ================= FLASHCARD SETS ================= */
    const FLASHCARDS = [
        ["MATHEMATICS", "What does slope (m) measure in y = mx + c?", "Slope measures how much y changes for every 1-unit increase in x. It is the rate of change."],
        ["MATHEMATICS", "What is 25% expressed as a fraction in simplest terms?", "25% = 25/100, which simplifies to 1/4."],
        ["PHYSICS", "What is Newton's Second Law of Motion?", "Force = mass × acceleration (F = ma). For a given mass, more force produces more acceleration."],
        ["PHYSICS", "Why does light bend during refraction?", "Because its speed changes as it passes from one transparent medium into another."],
        ["PROGRAMMING", "What is the difference between '=' and '==' in programming?", "'=' assigns a value to a variable, while '==' compares two values for equality."],
        ["PROGRAMMING", "What does range(5) produce in Python?", "0, 1, 2, 3, and 4 (five numbers starting from 0, excluding the endpoint)."]
    ];

    /* ================= STATE ================= */
    let activeSubject = "all";
    let searchQuery = "";
    let activeQuiz = null;
    let quizLocked = false;
    let flashIndex = 0;
    let flashFlipped = false;
    let timerSeconds = 600;
    let timerInterval = null;

    let userProgress = { activities: {}, scores: {} };

    // Toast notification
    let toastTimeout = null;
    function showToast(msg) {
        const toast = $("learnToast");
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add("show");
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => toast.classList.remove("show"), 2800);
    }

    /* ================= PROGRESS & SUPABASE SYNC ================= */
    async function loadProgress() {
        if (window.SujalAuth) {
            userProgress = await window.SujalAuth.getLearningProgress();
        } else {
            try {
                userProgress = JSON.parse(localStorage.getItem("sa-learning-progress-v2") || "{}");
            } catch (e) {
                userProgress = {};
            }
        }
        userProgress.activities = userProgress.activities || {};
        userProgress.scores = userProgress.scores || {};
        renderDashboard();
        renderLessons();
    }

    async function recordActivity(id) {
        userProgress.activities[id] = true;
        renderDashboard();
        renderLessons();
        if (window.SujalAuth) {
            await window.SujalAuth.saveLearningProgress(userProgress);
            if (window.SujalAuth.user) {
                showToast("Saved to your student account ✓");
            } else {
                showToast("Saved to this device ✓");
            }
        }
    }

    async function recordQuizScore(id, score, total) {
        const old = userProgress.scores[id] || { score: 0, total };
        userProgress.scores[id] = {
            score: Math.max(old.score, score),
            total,
            lastScore: score
        };
        userProgress.activities[id] = true;
        renderDashboard();
        renderLessons();
        if (window.SujalAuth) {
            await window.SujalAuth.saveLearningProgress(userProgress);
        }
    }

    function renderDashboard() {
        const doneCount = Object.keys(userProgress.activities || {}).length;
        const totalLessons = LESSONS.length;
        const pct = Math.min(100, Math.round((doneCount / totalLessons) * 100));

        const compEl = $("progressCompleted");
        const barEl = $("progressBar");
        const noteEl = $("progressNote");
        const bestEl = $("bestScore");
        const syncEl = $("authSyncNotice");

        if (compEl) compEl.textContent = doneCount;
        if (barEl) barEl.style.width = pct + "%";

        if (noteEl) {
            if (doneCount === 0) noteEl.textContent = "Your first activity is waiting below.";
            else if (doneCount >= totalLessons) noteEl.textContent = "Outstanding! Every activity explored.";
            else noteEl.textContent = `${totalLessons - doneCount} activities remaining on your trail.`;
        }

        // Quiz scores
        const scores = Object.values(userProgress.scores || {});
        if (bestEl) {
            if (scores.length) {
                const maxPct = Math.max(...scores.map(s => Math.round((s.score / s.total) * 100)));
                bestEl.textContent = maxPct + "%";
            } else {
                bestEl.textContent = "—";
            }
        }

        // Account sync indicator
        if (syncEl) {
            if (window.SujalAuth && window.SujalAuth.user) {
                const p = window.SujalAuth.profile;
                const name = (p && p.full_name) || "Student";
                syncEl.innerHTML = `<span style="color:#8cd6af">✓ Syncing to student account (${escapeHtml(name)})</span>`;
            } else {
                syncEl.innerHTML = `<span>Browsing as guest. <a href="portal.html?redirect=learn.html">Log in to sync progress →</a></span>`;
            }
        }
    }

    /* ================= LESSON RENDERING ================= */
    function renderLessons() {
        const grid = $("lessonGrid");
        const empty = $("lessonEmpty");
        if (!grid) return;

        const q = searchQuery.toLowerCase().trim();
        const filtered = LESSONS.filter(l => {
            const matchesSub = (activeSubject === "all") || (l.subject === activeSubject);
            const matchesText = !q || [l.title, l.desc, l.level, ...l.tags].join(" ").toLowerCase().includes(q);
            return matchesSub && matchesText;
        });

        if (empty) empty.hidden = (filtered.length > 0);

        grid.innerHTML = filtered.map(l => {
            const isDone = !!userProgress.activities[l.id];
            return `
                <article class="lesson-card" data-lesson-id="${escapeHtml(l.id)}">
                    <div class="lesson-card-top">
                        <span class="lesson-subject">${escapeHtml(l.subject.toUpperCase())} • ${escapeHtml(l.level)}</span>
                        <span class="lesson-symbol" aria-hidden="true">${escapeHtml(l.symbol)}</span>
                    </div>
                    <h3>${escapeHtml(l.title)}</h3>
                    <p>${escapeHtml(l.desc)}</p>
                    <div class="lesson-tags">
                        ${l.tags.map(t => `<span>${escapeHtml(t)}</span>`).join("")}
                        ${isDone ? '<span class="is-done">✓ EXPLORED</span>' : ''}
                    </div>
                    <div class="lesson-actions">
                        <button type="button" class="lesson-action" data-act="explore" data-id="${escapeHtml(l.id)}">Explore lesson ↗</button>
                        ${l.quiz ? `<button type="button" class="lesson-action secondary" data-act="quiz" data-id="${escapeHtml(l.id)}">Quick quiz</button>` : ''}
                        ${l.codeLang ? `<a href="compiler.html#${l.codeLang}" class="lesson-action secondary">Code Lab ↗</a>` : ''}
                    </div>
                </article>
            `;
        }).join("");
    }

    /* ================= MODALS: FIELD NOTES & CODE ================= */
    function openModal(kicker, title, desc, bodyHtml, actionsHtml) {
        $("modalKicker").textContent = kicker;
        $("modalTitle").textContent = title;
        $("modalDescription").textContent = desc || "";
        $("modalBody").innerHTML = bodyHtml;
        $("modalActions").innerHTML = actionsHtml;
        $("learnModal").hidden = false;
        document.body.style.overflow = "hidden";
        $("modalClose").focus();
    }

    function closeModal() {
        $("learnModal").hidden = true;
        document.body.style.overflow = "";
        activeQuiz = null;
        quizLocked = false;
    }

    function showFieldNotes(id) {
        const l = LESSONS.find(x => x.id === id);
        if (!l) return;

        let body = `
            <div class="lesson-note">
                ${l.notes.map(([h, p]) => `<h3>${escapeHtml(h)}</h3><p>${escapeHtml(p)}</p>`).join("")}
                <h3>✎ Try it yourself</h3>
                <p>${escapeHtml(l.tryTask)}</p>
            </div>
        `;

        if (l.isLiveHtml) {
            body += `
                <div class="modal-code-box">
                    <div class="modal-code-top"><span>HTML & CSS LIVE RUNNER</span><span>Editable</span></div>
                    <div class="modal-live-lab">
                        <textarea id="liveHtmlEditor" spellcheck="false" aria-label="Live HTML Code">${escapeHtml(l.codeSample)}</textarea>
                        <iframe id="liveHtmlFrame" sandbox="allow-scripts" title="Preview Frame"></iframe>
                    </div>
                </div>
            `;
        } else if (l.codeSample) {
            body += `
                <div class="modal-code-box">
                    <div class="modal-code-top">
                        <span>${escapeHtml(l.codeLang.toUpperCase())} CODE SAMPLE</span>
                        <button type="button" id="copyModalCodeBtn">Copy</button>
                    </div>
                    <pre><code>${escapeHtml(l.codeSample)}</code></pre>
                </div>
                ${l.codeOutput ? `<p style="font-family:var(--mono);font-size:0.85rem;color:var(--chalk);">Output: ${escapeHtml(l.codeOutput)}</p>` : ''}
            `;
        }

        let actions = `
            <button type="button" class="btn btn-primary" id="markExploredBtn">Mark Explored ✓</button>
            ${l.quiz ? `<button type="button" class="btn btn-secondary" id="modalStartQuizBtn">Test Understanding →</button>` : ''}
            ${l.codeLang ? `<a href="compiler.html#${l.codeLang}" class="btn btn-secondary">Open in Code Lab ↗</a>` : ''}
        `;

        openModal("FIELD NOTES • " + l.subject.toUpperCase(), l.title, l.desc, body, actions);

        if (l.isLiveHtml) {
            const ed = $("liveHtmlEditor");
            const fr = $("liveHtmlFrame");
            const updateFrame = () => {
                if (fr && ed) fr.srcdoc = `<body style="font-family:sans-serif;padding:12px;color:#111;">${ed.value}</body>`;
            };
            if (ed) {
                ed.addEventListener("input", updateFrame);
                updateFrame();
            }
        }

        const copyBtn = $("copyModalCodeBtn");
        if (copyBtn && l.codeSample) {
            copyBtn.onclick = async () => {
                try {
                    await navigator.clipboard.writeText(l.codeSample);
                    copyBtn.textContent = "Copied!";
                    setTimeout(() => { copyBtn.textContent = "Copy"; }, 1400);
                } catch (e) { }
            };
        }

        $("markExploredBtn").onclick = () => {
            recordActivity(id);
            closeModal();
        };

        const quizBtn = $("modalStartQuizBtn");
        if (quizBtn) {
            quizBtn.onclick = () => startQuiz(id);
        }
    }

    /* ================= QUIZ ARENA ================= */
    function startQuiz(id) {
        const l = LESSONS.find(x => x.id === id);
        if (!l || !l.quiz) return;
        activeQuiz = {
            id,
            title: l.title,
            questions: l.quiz,
            index: 0,
            score: 0
        };
        quizLocked = false;
        renderQuizQuestion();
    }

    function renderQuizQuestion() {
        const qz = activeQuiz;
        if (!qz) return;
        const q = qz.questions[qz.index];
        const pct = Math.round((qz.index / qz.questions.length) * 100);

        const body = `
            <div class="quiz-progress"><span style="width:${pct}%"></span></div>
            <div class="quiz-meta">
                <span>QUESTION ${qz.index + 1} OF ${qz.questions.length}</span>
                <span>SCORE: ${qz.score}</span>
            </div>
            <div class="quiz-question">${escapeHtml(q.q)}</div>
            <div class="quiz-options">
                ${q.o.map((opt, i) => `<button type="button" class="quiz-answer" data-opt="${i}">${escapeHtml(opt)}</button>`).join("")}
            </div>
            <div class="quiz-feedback" id="quizFeedback" hidden aria-live="polite"></div>
        `;

        const isLast = qz.index === qz.questions.length - 1;
        const actions = `
            <button type="button" class="btn btn-secondary" id="exitQuizBtn">Exit Quiz</button>
            <button type="button" class="btn btn-primary" id="nextQuizBtn" disabled>${isLast ? 'See Results' : 'Next Question →'}</button>
        `;

        openModal("QUIZ ARENA • QUESTION " + (qz.index + 1), qz.title, "Choose an answer. You will get immediate feedback.", body, actions);

        $$(".quiz-answer").forEach(btn => {
            btn.onclick = () => handleAnswer(Number(btn.dataset.opt));
        });

        $("exitQuizBtn").onclick = () => showFieldNotes(qz.id);
        $("nextQuizBtn").onclick = () => {
            if (qz.index < qz.questions.length - 1) {
                qz.index++;
                quizLocked = false;
                renderQuizQuestion();
            } else {
                showQuizResults();
            }
        };
    }

    function handleAnswer(choiceIdx) {
        if (!activeQuiz || quizLocked) return;
        quizLocked = true;
        const qz = activeQuiz;
        const q = qz.questions[qz.index];
        const isCorrect = (choiceIdx === q.a);
        if (isCorrect) qz.score++;

        playClickSound();

        $$(".quiz-answer").forEach((btn, i) => {
            btn.disabled = true;
            if (i === q.a) btn.classList.add("correct");
            else if (i === choiceIdx) btn.classList.add("incorrect");
        });

        const feedback = $("quizFeedback");
        if (feedback) {
            feedback.hidden = false;
            feedback.innerHTML = `
                <strong style="color:${isCorrect ? '#8cd6af' : '#f7a89b'}">${isCorrect ? 'Correct! ✦' : 'Good try! Here is why:'}</strong><br>
                ${escapeHtml(q.e)}
            `;
        }

        const nextBtn = $("nextQuizBtn");
        if (nextBtn) nextBtn.disabled = false;
    }

    function showQuizResults() {
        const qz = activeQuiz;
        if (!qz) return;
        const total = qz.questions.length;
        const score = qz.score;
        recordQuizScore(qz.id, score, total);

        let msg = "Review the notes and try again to improve your score.";
        if (score === total) msg = "Perfect score! You mastered every concept in this challenge.";
        else if (score >= Math.ceil(total / 2)) msg = "Well done! Solid understanding across these topics.";

        const body = `
            <div class="result-score">${score} / ${total}</div>
            <p style="font-size:1.1rem;color:var(--ink);margin:0 0 10px;">${escapeHtml(msg)}</p>
            <p style="color:var(--muted);font-size:0.9rem;">Your quiz score is recorded on your learning trail.</p>
        `;

        const actions = `
            <button type="button" class="btn btn-primary" id="retryQuizBtn">Retry Quiz ↻</button>
            <button type="button" class="btn btn-secondary" id="closeResultsBtn">Back to Lessons</button>
        `;

        openModal("QUIZ COMPLETE", qz.title, "Great effort! Recall strengthens understanding.", body, actions);

        $("retryQuizBtn").onclick = () => startQuiz(qz.id);
        $("closeResultsBtn").onclick = closeModal;
    }

    /* ================= FLASHCARD GYM ================= */
    function renderFlashcard() {
        const card = FLASHCARDS[flashIndex];
        if (!card) return;
        $("flashCategory").textContent = card[0];
        $("flashQuestion").textContent = card[1];
        $("flashAnswer").textContent = card[2];
        $("flashCount").textContent = `CARD ${String(flashIndex + 1).padStart(2, "0")} / ${String(FLASHCARDS.length).padStart(2, "0")}`;
        $("flashPrompt").textContent = flashFlipped ? "Can you explain it in your own words?" : "Think of the concept before revealing.";
        const fEl = $("flashcard");
        if (fEl) fEl.dataset.flipped = String(flashFlipped);
        const flipBtn = $("flashFlipBtn");
        if (flipBtn) flipBtn.textContent = flashFlipped ? "Hide Answer" : "Reveal Answer";
    }

    function flipCard() {
        playClickSound();
        flashFlipped = !flashFlipped;
        renderFlashcard();
    }

    /* ================= 10-MIN STUDY SPRINT TIMER ================= */
    function formatTime(s) {
        const m = Math.floor(s / 60);
        const rem = s % 60;
        return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
    }

    function updateTimerUI() {
        const d = $("timerDisplay");
        if (d) d.textContent = formatTime(timerSeconds);
    }

    function toggleTimer() {
        playClickSound();
        const startBtn = $("timerStart");
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
            if (startBtn) startBtn.textContent = "Resume";
        } else {
            if (timerSeconds <= 0) timerSeconds = 600;
            if (startBtn) startBtn.textContent = "Pause";
            timerInterval = setInterval(() => {
                timerSeconds--;
                updateTimerUI();
                if (timerSeconds <= 0) {
                    clearInterval(timerInterval);
                    timerInterval = null;
                    if (startBtn) startBtn.textContent = "Start";
                    showToast("Focus sprint complete! Take a well-earned break ✦");
                }
            }, 1000);
        }
    }

    function resetTimer() {
        playClickSound();
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
        timerSeconds = 600;
        const startBtn = $("timerStart");
        if (startBtn) startBtn.textContent = "Start";
        updateTimerUI();
    }

    function escapeHtml(s) {
        return String(s || "").replace(/[&<>"']/g, c => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        }[c]));
    }

    /* ================= INITIALIZATION & EVENT BINDINGS ================= */
    document.addEventListener("DOMContentLoaded", () => {
        loadProgress();

        // Listen for Supabase auth state change events to update sync notice and progress
        window.addEventListener("sujal:auth-changed", () => {
            loadProgress();
        });

        // Search & Subject Filter
        const searchInput = $("lessonSearch");
        if (searchInput) {
            searchInput.addEventListener("input", e => {
                searchQuery = e.target.value;
                renderLessons();
            });
        }

        $$("[data-subject]").forEach(btn => {
            btn.addEventListener("click", () => {
                activeSubject = btn.dataset.subject;
                $$("[data-subject]").forEach(b => b.classList.toggle("active", b === btn));
                renderLessons();
            });
        });

        // Grid delegation
        const grid = $("lessonGrid");
        if (grid) {
            grid.addEventListener("click", e => {
                const actBtn = e.target.closest("[data-act]");
                if (!actBtn) return;
                const act = actBtn.dataset.act;
                const id = actBtn.dataset.id;
                if (act === "explore") showFieldNotes(id);
                else if (act === "quiz") startQuiz(id);
            });
        }

        // Daily Challenge Button in Hero
        const dailyBtn = $("dailyChallengeBtn");
        if (dailyBtn) {
            dailyBtn.addEventListener("click", () => {
                const quizLessons = LESSONS.filter(l => l.quiz);
                const pick = quizLessons[Math.floor(Math.random() * quizLessons.length)];
                startQuiz(pick.id);
            });
        }

        // Modal Close
        const closeBtn = $("modalClose");
        if (closeBtn) closeBtn.onclick = closeModal;

        const modalBackdrop = $("learnModal");
        if (modalBackdrop) {
            modalBackdrop.addEventListener("click", e => {
                if (e.target === modalBackdrop) closeModal();
            });
        }

        document.addEventListener("keydown", e => {
            if (e.key === "Escape" && modalBackdrop && !modalBackdrop.hidden) {
                closeModal();
            }
        });

        // Flashcards
        const fCard = $("flashcard");
        if (fCard) {
            fCard.addEventListener("click", flipCard);
            fCard.addEventListener("keydown", e => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    flipCard();
                }
            });
        }
        const flipBtn = $("flashFlipBtn");
        if (flipBtn) flipBtn.addEventListener("click", flipCard);

        const prevBtn = $("flashPrevBtn");
        if (prevBtn) {
            prevBtn.addEventListener("click", () => {
                playClickSound();
                flashIndex = (flashIndex - 1 + FLASHCARDS.length) % FLASHCARDS.length;
                flashFlipped = false;
                renderFlashcard();
            });
        }

        const nextBtn = $("flashNextBtn");
        if (nextBtn) {
            nextBtn.addEventListener("click", () => {
                playClickSound();
                flashIndex = (flashIndex + 1) % FLASHCARDS.length;
                flashFlipped = false;
                renderFlashcard();
            });
        }

        const knownBtn = $("flashKnownBtn");
        if (knownBtn) {
            knownBtn.addEventListener("click", () => {
                recordActivity("flash-" + flashIndex);
                showToast("Flashcard recall logged ✓");
                flashIndex = (flashIndex + 1) % FLASHCARDS.length;
                flashFlipped = false;
                renderFlashcard();
            });
        }

        // Timer
        const tStart = $("timerStart");
        if (tStart) tStart.addEventListener("click", toggleTimer);
        const tReset = $("timerReset");
        if (tReset) tReset.addEventListener("click", resetTimer);

        // Initial renders
        renderFlashcard();
        updateTimerUI();
    });
})();
