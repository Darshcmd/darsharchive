// Darsh's résumé, word for word as in data/Darsh_Soni_CV.pdf (Darsh's own PDF, with the phone number taken out and the BSERC start month set to Feb 2026, as on the certificate).
// My Resume shows the PDF page itself; this text is what screen readers get there, and what About Me and Ask Darsh use.
// When the PDF changes: replace both copies of it, run `pdftocairo -svg data/Darsh_Soni_CV.pdf data/resume-page.svg`,
// then update this text and the link boxes (`pdfinfo -url` lists the addresses).
export const resume = {
  name: 'Darsh Soni',
  nickname: 'Darsh',
  tagline: 'AI & Robotics',
  location: 'Chennai, India',
  summary: 'B.Tech student in Computer Science and Engineering (AI & Robotics) at Vellore Institute of Technology, Chennai.',

  education: [
    { title: 'Vellore Institute of Technology, Chennai', org: 'B.Tech in Computer Science and Engineering (AI & Robotics)', dates: 'Jul 2024 - Jul 2028', note: 'CGPA: 8.38/10' },
  ],
  experience: [
    {
      title: 'Centre for Cyber Physical Systems, VIT Chennai', org: 'AI Research Intern | Manuscript under review, Results in Engineering', dates: 'May 2026 - Aug 2026',
      bullets: [
        'Proposed a Persistence-Gated Residual Swin model forecasting 12-day glacier velocity using 8 years of Sentinel-1 SAR via ESA SNAP offset tracking; R² 0.856, RMSE 0.568 m/day.',
        'Benchmarked against 7 baselines, cutting MAE 46-49% vs Linear Trend, CNN and SimVP; validated via grouped 5-fold cross-validation, Wilcoxon tests and ablations.',
        'Researching multi-robot interaction on AgileX PiperX and LIMO cobots.',
      ],
    },
    {
      title: 'BSERC, IIT Madras', org: 'Space Technology Intern', dates: 'Feb 2026 - Mar 2026',
      bullets: ['Modelled a Cessna 210 in NASA OpenVSP using parametric 3-view references; explored CanSat/CubeSat telemetry and rocketry concepts.'],
    },
  ],
  projects: [
    {
      title: 'IHateResume.net: 119 Free Resume, ATS & PDF Tools, No Login', org: 'Live Product (5,000+ visitors in 3 days)',
      bullets: [
        'Built a 119-tool web platform (including ATS scanner, job-description matcher, 30-template resume builder and PDF tools) that runs entirely in the browser: no uploads, no backend, with rules backed by 114 cited sources.',
        'Engineered in React + TypeScript with prerendered SEO pages; Lighthouse score: 100.',
      ],
    },
    {
      title: 'Peeka: AI Teleprompter & Meeting Assistant for macOS', org: 'Product (50+ downloads)',
      bullets: [
        'Shipped a native Swift/SwiftUI notch app with wake-word voice control (13+ commands), live captions, translation and AI meeting notes across 6 releases.',
        'Engineered real-time audio capture via Core Audio process taps with ScreenCaptureKit fallback, merging mic and call audio into one on-device recognizer for LLM summaries.',
      ],
    },
    {
      title: 'AI-Based Railway Crack & Obstacle Detection System', org: 'Patent Filed',
      bullets: [
        'Built a real-time track-safety pipeline using YOLOv8 person/object tracking from webcam and video & rail-crack detection with automatic alerts.',
        'Designed a multi-sensor architecture fusing MPU6050, IR and ultrasonic data for a filed patent application, outputting annotated video and JSON for edge deployment.',
      ],
    },
    {
      title: 'Personalized Braille Learning System', org: 'YUKTI Innovation',
      bullets: [
        'Designed a tactile Braille tutor: an Arduino Uno driving 6 servos forms dots, which learners copy on 6 buttons, linked to a Svelte + TypeScript dashboard via the Web Serial API.',
        'Engineered a spaced-repetition engine that resurfaces symbols below 70% accuracy across 3 curricula (letters, numbers, contractions), with speech guidance from 148 audio clips.',
      ],
    },
    {
      title: 'Gesture-Controlled 5-DOF Robotic Arm using Computer Vision',
      bullets: [
        'Built a real-time gesture-driven 5-DOF robotic manipulator using OpenCV visual tracking (HSV color segmentation, contour processing, and kinematic joint calculation) with tracking accuracy of 85%.',
        'Programmed an Arduino Uno with a PCA9685 I2C servo driver and a filtered binary serial protocol to eliminate motor chatter.',
      ],
    },
  ],
  skills: [
    { label: 'Languages', items: ['Java', 'Python', 'C++', 'C', 'Swift', 'JavaScript'] },
    { label: 'Robotics', items: ['ROS 1', 'PCB Design (KiCad/EasyEDA)', 'Gazebo', 'Isaac Sim'] },
    { label: 'AI/ML', items: ['PyTorch', 'Deep Learning', 'Computer Vision', 'OpenCV', 'YOLO', 'NLP'] },
    { label: 'Development & Data', items: ['Git', 'Docker', 'REST APIs', 'SvelteKit', 'React', 'Oracle SQL', 'MongoDB', 'AWS'] },
  ],
  achievements: [
    'Founder of Scientific Paper Society; Team Lead, GDG VIT Chennai.',
    'Google Student Ambassador, sole student liaison for 34,000+ students at VIT Chennai; conducted 2 GenAI workshops.',
    '3rd Place - TechnoVIT CloudOps Hackathon; 2nd Place - MediCode Hackathon; Finalist in 5 other national-level hackathons.',
    'Top 1% - GirlScript Summer of Code 2025, with 24+ merged pull requests across open-source projects.',
  ],

  // the links on the PDF page: label, address, box in points from the top left of the 612 x 792 page
  links: [
    ['Email', 'mailto:darsh.codes@gmail.com', [151.4, 68.6, 103.2, 20.4]],
    ['Website', 'https://darsh.is-a.dev/', [255.9, 68.6, 60.0, 20.4]],
    ['GitHub', 'https://github.com/darshcmd', [317.6, 68.6, 91.4, 20.4]],
    ['LinkedIn', 'https://linkedin.com/in/darshsoni04', [410.7, 68.6, 115.9, 20.4]],
    ['Cessna 210 on GitHub', 'https://github.com/Darshcmd/Cessna210_OpenVSP', [547.4, 245.8, 29.3, 12.0]],
    ['IHateResume', 'https://ihateresume.net/', [557.3, 300.2, 19.9, 11.5]],
    ['Peeka', 'https://usepeeka.pages.dev/', [557.3, 353.0, 19.9, 11.5]],
    ['Railway system on YouTube', 'https://youtu.be/V3Xvfi5Uw5U', [507.6, 417.8, 36.7, 11.5]],
    ['Railway system on GitHub', 'https://github.com/Darshcmd/railway-detection-system', [547.0, 417.8, 29.5, 11.5]],
    ['Braille tutor', 'https://braille-steel.vercel.app/', [523.7, 483.4, 20.2, 11.5]],
    ['Braille tutor on GitHub', 'https://github.com/Darshcmd/Braille', [546.5, 483.4, 29.5, 11.5]],
    ['Robotic arm on GitHub', 'https://github.com/Darshcmd/RoboticArm', [548.2, 548.9, 29.5, 11.5]],
  ],

  // About Me window
  languages: ['English', 'Hindi', 'French'],
  highlights: [
    { key: 'ice', title: 'AI Research Intern, CCPS', text: 'Four months forecasting glacier speed 12 days ahead from radar. R² 0.856, paper submitted to Results in Engineering.' },
    { key: 'peeka', title: 'Peeka', text: 'A teleprompter in the MacBook notch, native Swift. 60+ downloads.' },
    { key: 'ping', title: 'PingBot', text: 'AI orchestration: about 20 providers behind one address, for Rs 0.' },
    { key: 'rover', title: 'Patent filed', text: 'AI-based railway crack and obstacle detection, with YOLOv8, IR and ultrasonic data.' },
    { key: 'web', title: 'IHateResume', text: '119 free tools that run in the browser. 20,000+ views.' },
    { key: 'arm', title: 'Robotics', text: 'A gesture-controlled 5-DOF robotic arm and a tactile Braille tutor.' },
  ],
  chips: ['Python', 'C++', 'Java', 'Swift', 'JavaScript', 'PyTorch', 'OpenCV', 'YOLO', 'ROS 1', 'KiCad', 'Gazebo', 'Isaac Sim', 'SvelteKit', 'React', 'AWS', 'Docker', 'MongoDB'],
};

export default resume;
