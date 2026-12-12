// Darsh's chatbot. No API, no cloud: every reply below is hand-written.
// Plain first person, the way Darsh would actually answer. Facts come only
// from the resume and the site.

type Intent = {
    id: string;
    // plain words/phrases match on word boundaries; RegExp used as-is
    match: (string | RegExp)[];
    weight?: number; // specific things (one project, one person) beat generic ones
    replies: string[];
    more?: string[]; // what "tell me more" says right after this topic
};

const intents: Intent[] = [
    // ───────────── small talk ─────────────
    {
        id: "greet",
        match: ["hi", "hii", "hiii", "hello", "hey", "heyy", "yo", "sup", "wassup", "whats up", "hola", "howdy", "good morning", "good evening", "gm"],
        replies: [
            "Hey! What would you like to know?",
            "Hi, I'm Darsh. Ask me about my projects, internships or anything else on here.",
            "Hello! Happy to answer anything about my work.",
        ],
    },
    {
        id: "namaste",
        match: ["namaste", "namaskar", "kaise ho", "kya haal", "kya chal raha", "kaisa hai", "bhai", "arre"],
        replies: [
            "Namaste! Main badhiya hoon. Aap batao, kya jaanna hai?",
            "Sab badhiya! Projects ya internships ke baare mein kuch bhi poochiye.",
        ],
    },
    {
        id: "bonjour",
        match: ["bonjour", "salut", "ca va", "comment ca va", "merci beaucoup", "francais", "french"],
        replies: [
            "Bonjour ! Yes, I speak French. I was Team Lead of the French Club at VIT Chennai. The chat works best in English though.",
            "Salut ! You can switch the whole site to French from the language picker at the top.",
        ],
    },
    {
        id: "howareyou",
        match: ["how are you", "how r u", "how you doing", "hows it going", "you good", "how is life", "hows life"],
        weight: 2,
        replies: [
            "I'm good, thanks! Busy with research and a couple of side projects. How about you?",
            "Doing well, thanks for asking. What brings you here?",
        ],
    },
    {
        id: "thanks",
        match: ["thanks", "thank you", "thx", "ty", "tysm", "appreciate", "shukriya", "dhanyavaad", "merci"],
        replies: [
            "Anytime!",
            "Glad that helped. If you want to talk properly, email me at darsh.codes@gmail.com.",
            "No problem. Have a look around the projects page too.",
        ],
    },
    {
        id: "compliment",
        match: ["cool", "nice", "awesome", "amazing", "impressive", "love this", "great site", "nice site", "sick", "fire", "insane", "beautiful", "mast", "badhiya"],
        replies: [
            "Thank you, that means a lot!",
            "Thanks! I put a lot of time into this site.",
            "Appreciate it. Let me know if you want to know more about anything.",
        ],
    },
    {
        id: "bye",
        match: ["bye", "goodbye", "see you", "see ya", "cya", "good night", "gn", "alvida"],
        replies: [
            "Bye! Thanks for stopping by.",
            "See you! Feel free to email me anytime.",
        ],
    },
    {
        id: "who",
        match: ["who are you", "what are you", "are you real", "are you ai", "are you a bot", "is this ai", "are you human", "chatgpt", "real darsh"],
        weight: 3,
        replies: [
            "I'm Darsh, sort of. There's no AI here, I wrote all of these answers myself. For the real me, email darsh.codes@gmail.com.",
            "It's not ChatGPT. I wrote every reply myself, so it only knows what I've told it.",
        ],
    },
    {
        id: "help",
        match: ["help", "what can i ask", "what can you do", "options", "menu", "commands", "what do you know"],
        weight: 2,
        replies: [
            "You can ask me about my projects (IHateResume, Peeka, PingBot, the Braille system), my internships, research, skills, hackathons, or how to contact me.",
            "Try something like \"What have you built?\", \"Tell me about Peeka\" or \"Are you open to work?\"",
        ],
    },

    // ───────────── about ─────────────
    {
        id: "about",
        match: ["about", "about you", "about yourself", "who is darsh", "tell me about yourself", "introduce", "bio", "background", "yourself"],
        replies: [
            "I'm Darsh, a CSE student at VIT Chennai specialising in AI and Robotics. I like building things end to end, from research models to hardware to apps people actually use.",
            "I'm from Jaipur and study AI and Robotics at VIT Chennai. Most of my time goes into research, robotics and side projects like IHateResume and Peeka.",
        ],
        more: [
            "Outside of projects, I founded the Scientific Paper Society at VIT Chennai, led the French Club, did design for the Animation Club, and was a Google Student Ambassador.",
            "I speak English, Hindi and French, and I post videos on youtube.com/@dxrsh.",
        ],
    },
    {
        id: "education",
        match: ["education", "study", "studies", "studying", "college", "university", "vit", "degree", "btech", "b tech", "school", "academic", "major"],
        replies: [
            "I'm doing a B.Tech in Computer Science (AI & Robotics) at VIT Chennai, 2024 to 2028. Before that I was at Maheshwari Public School in Jaipur.",
        ],
    },
    {
        id: "from",
        match: ["where are you from", "hometown", "jaipur", "where do you live", "location", "based", "chennai"],
        replies: ["I'm from Jaipur, and I'm in Chennai for college."],
    },
    {
        id: "age",
        match: ["age", "how old", "birthday", "born"],
        weight: 2,
        replies: ["I was born on 5 November 2004."],
    },
    {
        id: "languages-spoken",
        match: ["languages do you speak", "what languages", "speak", "hindi", "multilingual"],
        replies: ["English, Hindi and French. The site works in all three, you can switch at the top."],
    },
    {
        id: "hobbies",
        match: ["hobby", "hobbies", "free time", "outside of coding", "interests", "passion", "youtube", "video", "videos", "animation", "design"],
        replies: [
            "Design, animation and making videos. I was on the Animation Club's design team, and I post on youtube.com/@dxrsh. Hackathons take up a lot of weekends too.",
        ],
    },

    // ───────────── projects ─────────────
    {
        id: "projects",
        match: ["project", "projects", "built", "build", "made", "portfolio", "what have you built", "what did you build", "github", "repo", "repos"],
        replies: [
            "My main recent ones are IHateResume (119 free resume tools), Peeka (a teleprompter app for macOS), PingBot (all my AI accounts in one place), a Braille learning system, GloveCare and a railway crack detection system. Ask about any of them.",
            "Lately: IHateResume, Peeka, PingBot, a Braille tutor, a rehab glove, a railway safety system and a robot arm. Which one do you want to hear about?",
        ],
        more: [
            "Older ones include an NL to ER diagram and SQL generator, Oasis, Saheli, a mess management system for VIT, a Cessna 210 model in OpenVSP, a LAN chat app, a port scanner and Tetris.",
            "Everything's on my GitHub: github.com/Darshcmd",
        ],
    },
    {
        id: "favorite",
        match: ["favorite project", "favourite project", "best project", "proudest", "coolest project", "top project", "which project"],
        weight: 4,
        replies: [
            "Probably Peeka. I built it to fix a problem I had myself, and it ended up as a real app with 50+ downloads.",
        ],
    },
    {
        id: "ihateresume",
        match: ["ihateresume", "i hate resume", "i hate resumes", "hate resume", "ats", "resume tool", "resume tools", "resume website", "resume site", "resume scanner", "resume builder", "resume checker", "job search tools"],
        weight: 5,
        replies: [
            "IHateResume is a site with 119 free resume and job search tools, like an ATS scanner, a job description matcher and a resume builder. No sign-up, and your resume never leaves your browser. It got 10k+ visitors in 3 days. It's at ihateresume.net",
        ],
        more: [
            "It's built with React and TypeScript and has no backend, so nothing gets uploaded. The resume rules are backed by 114 cited sources, and the builder has 30 templates.",
        ],
    },
    {
        id: "glovecare",
        match: ["glovecare", "glove care", "glove", "carpal tunnel", "rehab", "rehabilitation"],
        weight: 3,
        replies: [
            "GloveCare is a smart glove for carpal tunnel rehab. It has sensors on an Arduino, a machine learning model in Python and a dashboard for monitoring. There's a video at youtu.be/yCNV12_UVUA",
        ],
        more: ["The code is on GitHub: github.com/Darshcmd/glove"],
    },
    {
        id: "peeka",
        match: ["peeka", "teleprompter", "notch", "macos app", "mac app", "swift", "swiftui", "meeting assistant"],
        weight: 3,
        replies: [
            "Peeka is a macOS app that turns the MacBook notch into a teleprompter, right under your camera. It scrolls as you speak, shows live captions, translates, takes meeting notes, and doesn't show up on screen share. It's at usepeeka.pages.dev",
        ],
        more: [
            "It's built in Swift. The audio runs on-device with AVAudioEngine and Core Audio, mixing mic and system audio into one recognizer, and it can use Gemini, Claude or any OpenAI-compatible model.",
            "It also has a mock interview mode. About 50 people have downloaded it so far.",
        ],
    },
    {
        id: "railway",
        match: ["railway", "rail", "train", "trains", "crack", "obstacle", "patent", "yolo"],
        weight: 3,
        replies: [
            "It's a railway safety prototype that detects cracks and obstacles on tracks in real time. It uses MPU6050, IR and ultrasonic sensors, plus OpenCV and YOLO for the camera side. It's part of a patent application we filed.",
        ],
        more: ["The vision model also classifies what kind of obstacle it sees. There's a demo at youtu.be/V3Xvfi5Uw5U and the code is on GitHub."],
    },
    {
        id: "braille",
        match: ["braille", "braillearn", "blind", "visually impaired", "tactile", "accessibility"],
        weight: 3,
        replies: [
            "It's a Braille learning system with a tactile board I built on Arduino, plus an AI tutor with voice interaction. It tracks how each student is doing and builds practice around their weak spots. Live at braille-steel.vercel.app",
        ],
        more: ["Every learner gets their own profile, and practice uses spaced repetition so they don't keep repeating what they already know. There's a video at youtu.be/glY3Zs2khNY"],
    },
    {
        id: "arm",
        match: ["robotic arm", "robot arm", "arm", "gesture", "5 dof", "5dof", "5-dof", "dof", "servo", "servos", "pca9685", "manipulator"],
        weight: 3,
        replies: [
            "It's a 5-DOF robot arm you control with hand gestures. A camera tracks your hand with OpenCV, I calculate the joint angles, and an Arduino moves the servos through a PCA9685 driver.",
        ],
        more: ["The motors kept jittering at first, so I wrote a small binary protocol between the laptop and the Arduino with some filtering. That fixed it."],
    },
    {
        id: "pingbot",
        match: ["pingbot", "ping bot", "gateway", "llm routing", "ai accounts", "self hosted", "selfhosted"],
        weight: 3,
        replies: ["PingBot puts all my AI accounts behind one door. It runs in the cloud for free, routes between models, runs agents and I can ping it on WhatsApp. It's at pingbot.pages.dev"],
        more: ["I wrote the whole story on dev.to/darshsoni, and the code is at github.com/Darshcmd/PingBot"],
    },
    {
        id: "maps",
        match: ["better google maps", "google maps", "maps", "routing", "congestion", "traffic"],
        weight: 3,
        replies: ["Better Google Maps does routing that accounts for congestion. The backend uses FastAPI, OSMnx and NetworkX, the map is Leaflet, and it simulates traffic. It's at darshcmd.github.io/BetterGoogleMaps"],
    },
    {
        id: "nl2sql",
        match: ["nl to er", "nl to sql", "nl2sql", "er diagram", "sql generator", "text to sql", "ieee", "sql"],
        weight: 3,
        replies: ["You describe a database in plain English and it generates the ER diagram and SQL for different database dialects, using agentic AI. It was an IEEE research project."],
    },
    {
        id: "oasis",
        match: ["oasis", "water", "water management"],
        weight: 3,
        replies: ["Oasis is a water management dashboard I made at a hackathon. It uses IoT sensors and Firebase for real-time monitoring."],
    },
    {
        id: "saheli",
        match: ["saheli", "women safety", "safety app"],
        weight: 3,
        replies: ["Saheli is a women's safety system we built at a hackathon, combining IoT hardware, AI and CAD design."],
    },
    {
        id: "netflix",
        match: ["netflix", "clone"],
        weight: 3,
        replies: ["That was one of my first frontend projects, just HTML, CSS and JavaScript. It's live at darshcmd.github.io/Netflix_clone"],
    },
    {
        id: "mess",
        match: ["mess", "laundry", "mess management", "hostel"],
        weight: 3,
        replies: ["It's a mess and laundry management system for VIT hostels, built with React, Node.js and MySQL."],
    },
    {
        id: "cessna",
        match: ["cessna", "openvsp", "aircraft", "plane", "aerospace", "nasa"],
        weight: 3,
        replies: ["I modelled NASA's variant of the Cessna 210 in OpenVSP during my internship at BSERC, IIT Madras."],
    },
    {
        id: "lanchat",
        match: ["lan chat", "chat app", "socket", "sockets", "tcp"],
        weight: 3,
        replies: ["A chat app for local networks, written in Python with sockets and multithreading. I made it to learn how networking works."],
    },
    {
        id: "portscan",
        match: ["port scanner", "port scan", "cybersecurity", "security", "nmap"],
        weight: 3,
        replies: ["A simple port scanner in Python, using sockets and TCP/IP. I built it to understand how tools like nmap work."],
    },
    {
        id: "tetris",
        match: ["tetris", "game", "pygame", "amazon q"],
        weight: 3,
        replies: ["I made Tetris with Python and Pygame using Amazon Q CLI. AWS featured it in a community article."],
    },

    // ───────────── experience & research ─────────────
    {
        id: "experience",
        match: ["experience", "internship", "internships", "intern", "work", "worked", "job", "jobs", "professional", "career"],
        replies: [
            "I've done two internships: AI research at CCPS, VIT Chennai (May to Aug 2026), and space tech at BSERC, IIT Madras (Jan to Mar 2026). Want details on either?",
        ],
        more: ["I was also a Google Student Ambassador, finished in the top 1% at GSSoC 2025, and led a few clubs at VIT Chennai."],
    },
    {
        id: "ccps",
        match: ["ccps", "cyber physical", "research intern", "glacier", "sentinel", "sar", "swin", "remote sensing", "satellite"],
        weight: 3,
        replies: [
            "At CCPS I worked on forecasting how fast a glacier moves, using Sentinel-1 satellite radar data from 2017 to 2025. We've submitted the paper to Results in Engineering.",
        ],
        more: ["The model is a Persistence-Gated Residual Swin network. It got an R² of 0.856 and an RMSE of 0.568 m/day. I'm also working on cobot research there with Agile PiperX and LIMO robots."],
    },
    {
        id: "bserc",
        match: ["bserc", "iit madras", "iitm", "space", "isro", "drone", "drones", "cubesat", "cansat", "rocket", "rocketry"],
        weight: 3,
        replies: ["At BSERC, IIT Madras I worked on drones, PCB prototyping, GIS and remote sensing, and learned about CanSats, CubeSats and rocketry."],
        more: ["That's also where I built the Cessna 210 model in OpenVSP."],
    },
    {
        id: "research",
        match: ["research", "paper", "papers", "publication", "publications", "journal", "publish"],
        replies: ["I have a journal paper under review on glacier velocity forecasting, a patent application for the railway system, and the NL to ER/SQL research project. The Braille system and GloveCare are on the research side too. I also started the Scientific Paper Society at VIT Chennai."],
    },
    {
        id: "gssoc",
        match: ["gssoc", "girlscript", "open source", "opensource", "pull request", "prs"],
        weight: 3,
        replies: ["I took part in GirlScript Summer of Code 2025 and finished in the top 1%, with 24+ merged pull requests."],
    },
    {
        id: "ambassador",
        match: ["ambassador", "google student", "gemini", "genai workshop", "workshop", "workshops"],
        weight: 3,
        replies: ["I was the Google Student Ambassador for VIT Chennai, the only one for 34,000+ students. I ran workshops on generative AI, and I'm a Gemini Certified Educator."],
    },
    {
        id: "clubs",
        match: ["club", "clubs", "leadership", "french club", "animation club", "gdg", "society", "founder", "scientific paper society"],
        weight: 2,
        replies: ["I founded the Scientific Paper Society at VIT Chennai, and I've been a team lead at the French Club, the Animation Club and GDG VIT Chennai."],
    },
    {
        id: "hackathons",
        match: ["hackathon", "hackathons", "competition", "won", "win", "award", "awards", "achievement", "achievements"],
        weight: 2,
        replies: ["I came 2nd at the MediCode Hackathon and 3rd at the TechnoVIT CloudOps Hackathon, and I've been a finalist at five other national hackathons."],
    },

    // ───────────── skills ─────────────
    {
        id: "skills",
        match: ["skill", "skills", "tech stack", "stack", "technologies", "tools", "good at", "expertise", "programming languages"],
        replies: [
            "Mostly AI/ML (PyTorch, computer vision, YOLO, RAG, agents), robotics (ROS, kinematics, PCB design, Arduino) and web (SvelteKit, React, Node). Languages: Python, Java, C, C++, Swift, JavaScript and MATLAB.",
        ],
        more: ["I've also got the CS basics covered: DSA, system design, operating systems, networks and concurrency. For robot simulation I use Gazebo and Isaac Sim."],
    },
    {
        id: "language-fav",
        match: ["favorite language", "favourite language", "best language", "which language", "favorite programming"],
        weight: 4,
        replies: ["Depends on what I'm building. Python for ML, Swift for Mac apps, C for hardware."],
    },
    {
        id: "ai",
        match: ["ai", "ml", "machine learning", "deep learning", "pytorch", "llm", "llms", "computer vision", "opencv", "rag", "agents", "agentic"],
        replies: ["AI is what I focus on most. I use PyTorch for research, OpenCV and YOLO for vision, and LLMs with RAG and agents in apps like Peeka and PingBot."],
    },
    {
        id: "robotics",
        match: ["robotics", "robot", "robots", "ros", "arduino", "embedded", "hardware", "pcb", "iot", "cobot"],
        replies: ["Robotics is my specialisation. I've worked with ROS, kinematics, PCB design and Arduino, built the robot arm and the railway system, and I'm doing cobot research at CCPS right now."],
    },
    {
        id: "web",
        match: ["web", "website", "frontend", "backend", "react", "svelte", "sveltekit", "node", "full stack", "fullstack"],
        replies: ["I do web too. This site is built with SvelteKit, and I've used React and Node.js for full-stack projects and FastAPI for Better Google Maps."],
    },

    // ───────────── certs, mentors, contact, hiring ─────────────
    {
        id: "certs",
        match: ["certification", "certifications", "certificate", "certificates", "cert", "certs", "certified", "credential", "aws", "deloitte", "forage"],
        replies: ["I'm a Gemini Certified Educator and Google Certified Educator Level 1. I've also done the AWS Solutions Architecture and Deloitte Data Analytics job simulations, and got a certificate from my BSERC internship."],
    },
    {
        id: "mentors",
        match: ["mentor", "mentors", "referee", "reference", "references", "professor", "professors", "recommendation", "lor", "prusty", "manas", "ashis", "tripathy"],
        replies: ["A few professors at VIT Chennai have mentored me. Dr. Manas Ranjan Prusty, Director of CCPS, and Dr. Ashis Tripathy both wrote me letters of recommendation. You can read them on the Experience page."],
    },
    {
        id: "resume",
        match: ["resume", "cv", "résumé", "pdf"],
        weight: 3,
        replies: ["My resume is in the cards just below this chat. It's up to date."],
    },
    {
        id: "contact",
        match: ["contact", "email", "mail", "reach", "reach out", "linkedin", "dm", "talk to you", "socials", "twitter", "insta"],
        weight: 2,
        replies: ["Email is best: darsh.codes@gmail.com. I'm also on LinkedIn (linkedin.com/in/darshsoni04) and GitHub (github.com/Darshcmd)."],
    },
    {
        id: "blog",
        match: ["blog", "blogs", "article", "articles", "dev to", "devto", "writing", "medium"],
        weight: 2,
        replies: ["I write on DEV: dev.to/darshsoni. The main post there is about how I put all my AI accounts behind one door with PingBot."],
    },
    {
        id: "hire",
        match: ["hire", "hiring", "recruit", "recruiter", "available", "open to work", "opportunity", "opportunities", "full time", "looking for", "job offer", "work with you", "collaborate", "collab"],
        weight: 3,
        replies: [
            "Yes, I'm open to internships and research collaborations, especially in AI and robotics. Email me at darsh.codes@gmail.com and I'll get back to you.",
        ],
    },
    {
        id: "why-hire",
        match: ["why should i hire", "why hire", "what makes you", "strength", "strengths", "unique", "stand out"],
        weight: 5,
        replies: [
            "I finish what I start. Peeka went from an idea to an app people actually use, and I'm comfortable across research, hardware and product, so I can pick things up without much hand-holding.",
        ],
    },
    {
        id: "weakness",
        match: ["weakness", "weaknesses", "bad at", "worst"],
        weight: 5,
        replies: ["I take on too much at once. I'm getting better at saying no to things."],
    },

    // ───────────── site & misc ─────────────
    {
        id: "theme",
        match: ["dark mode", "light mode", "theme", "themes", "colors", "colours", "pink", "amber", "crt", "green", "mono", "white mode", "black mode", "palette"],
        weight: 3,
        replies: ["You can pick pink, amber, green or mono at the top right, and the sun/moon button switches between light and dark. Mono gives you a plain white or black mode."],
    },
    {
        id: "site",
        match: ["this site", "this website", "how did you make this", "made this site", "built this site"],
        weight: 4,
        replies: ["I built it with SvelteKit. The chat runs entirely in your browser, no AI or server behind it."],
    },
    {
        id: "joke",
        match: ["joke", "funny", "make me laugh", "lol", "lmao", "haha"],
        weight: 2,
        replies: [
            "My robot arm has five degrees of freedom. I have about zero during exam week.",
            "I built a system to detect cracks in railway tracks. Still working on one for my sleep schedule.",
        ],
    },
    {
        id: "insult",
        match: ["stupid", "dumb", "useless", "trash", "you suck", "bad bot", "idiot", "sucks", "boring"],
        weight: 2,
        replies: ["Fair enough, it's just a set of prewritten answers. If you want a proper conversation, email me at darsh.codes@gmail.com."],
    },
    {
        id: "love",
        match: ["love you", "marry", "girlfriend", "boyfriend", "single", "crush"],
        weight: 3,
        replies: ["Ha, let's keep this about my projects."],
    },
    {
        id: "sudo",
        match: [/\bsudo\b/, /rm\s+-rf/, "hack", "password", "admin", "root"],
        weight: 3,
        replies: ["Nice try."],
    },
    {
        id: "food",
        match: ["food", "eat", "pizza", "coffee", "chai", "tea"],
        replies: ["Ha, I can only really talk about my work here. Ask me about a project?"],
    },
];

const moreWords = ["more", "tell me more", "go on", "continue", "and", "elaborate", "details", "explain", "what else", "anything else", "aur batao", "aur", "then", "ok and", "interesting"];

const fallbacks = [
    "I don't have an answer for that one. Try asking about my projects, internships or skills.",
    "Not sure about that. You can email me at darsh.codes@gmail.com and I'll answer properly.",
    "I didn't get that. Type \"help\" to see what you can ask.",
];

// ───────────── engine ─────────────

let lastTopic: Intent | null = null;
const lastPick = new Map<string, number>();

function normalize(text: string): string {
    const clean = text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9\s+-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    return ` ${clean} `;
}

function hits(input: string, pattern: string | RegExp): boolean {
    if (pattern instanceof RegExp) return pattern.test(input);
    return input.includes(normalize(pattern));
}

function pick(key: string, list: string[]): string {
    if (list.length === 1) return list[0];
    let i = Math.floor(Math.random() * list.length);
    if (i === lastPick.get(key)) i = (i + 1) % list.length;
    lastPick.set(key, i);
    return list[i];
}

export function getAnswer(question: string): string {
    const input = normalize(question);
    if (!input.trim()) return "Type a question and I'll answer it.";

    // short follow-ups like "tell me more" continue the last topic
    const words = input.trim().split(" ").length;
    if (lastTopic?.more && words <= 4 && moreWords.some((w) => hits(input, w))) {
        return pick(`${lastTopic.id}:more`, lastTopic.more);
    }

    let best: Intent | null = null;
    let bestScore = 0;
    for (const intent of intents) {
        let n = 0;
        for (const p of intent.match) if (hits(input, p)) n++;
        if (!n) continue;
        const score = n * (intent.weight ?? 1);
        if (score > bestScore) {
            best = intent;
            bestScore = score;
        }
    }

    if (!best) return pick("fallback", fallbacks);

    lastTopic = best;
    return pick(best.id, best.replies);
}
