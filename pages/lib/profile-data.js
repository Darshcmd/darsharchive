// Facts from Darsh's own résumé (Darsh_Soni_Resume.pdf) and earlier portfolio (darsh.is-a.dev), shared by several windows.
// Left out on purpose: phone number, registration number, photos of other people.
const FORAGE = 'https://forage-uploads-prod.s3.amazonaws.com/completion-certificates/';
export const LINKS = [
  { id: 'email', label: 'Email', sub: 'darsh.codes@gmail.com', url: 'mailto:darsh.codes@gmail.com' },
  { id: 'linkedin', label: 'LinkedIn', sub: 'darshsoni04', url: 'https://www.linkedin.com/in/darshsoni04' },
  { id: 'github', label: 'GitHub', sub: 'Darshcmd', url: 'https://github.com/Darshcmd' },
  { id: 'youtube', label: 'YouTube', sub: '@dxrsh', url: 'https://www.youtube.com/@dxrsh' },
  { id: 'kaggle', label: 'Kaggle', sub: 'darshsoni', url: 'https://www.kaggle.com/darshsoni' },
  { id: 'dev', label: 'DEV', sub: 'darshsoni', url: 'https://dev.to/darshsoni' },
  { id: 'x', label: 'X', sub: '@arre_darsh', url: 'https://x.com/arre_darsh' },
  { id: 'archive', label: 'Darsh Archive', sub: 'darsh-archive.vercel.app', url: 'https://darsh-archive.vercel.app' },
];
export const VIDEOS = { 'railway-rover': 'https://youtu.be/V3Xvfi5Uw5U', braillearn: 'https://youtu.be/glY3Zs2khNY', glovecare: 'https://youtu.be/yCNV12_UVUA' };
// photo: a file in /data/photos (see PHOTOS in dev/projects.mjs)
export const CERTIFICATES = [
  { title: 'Winter Space Internship Certificate', by: 'India Space Labs, BSERC & IIT Madras', date: 'May 2026', photo: 'cert-space', url: 'https://www.linkedin.com/in/darshsoni04/' },
  { title: 'Gemini Certified University Student', by: 'Google', date: 'Jan 2026', photo: 'cert-gemu', url: 'https://edu.google.accredible.com/d795d1b8-ef11-4776-b187-88bfce7ed4d9#acc.m3uWED5X' },
  { title: 'Gemini Certified Educator', by: 'Google', date: 'Jan 2026', photo: 'cert-geme', url: 'https://edu.google.accredible.com/4507ee4a-330d-46aa-a81e-0cd71c65846d#acc.LdzmrAaJ' },
  { title: 'Google Certified Educator Level 1', by: 'Google', date: 'Jan 2026', photo: 'cert-l1', url: 'https://edu.google.accredible.com/05003c89-22ee-43e5-96fa-f11309a2de1f' },
  { title: 'AWS Solutions Architecture Job Simulation', by: 'Forage', date: 'Jul 2025', photo: 'cert-aws', url: FORAGE + 'pmnMSL4QiQ9JCgE3W/kkE9HyeNcw6rwCRGw_pmnMSL4QiQ9JCgE3W_NHgY8B6JqmEquMzFC_1752764432917_completion_certificate.pdf' },
  { title: 'Deloitte Australia Data Analytics Job Simulation', by: 'Forage', date: 'Jul 2025', photo: 'cert-del', url: FORAGE + '9PBTqmSxAf6zZTseP/io9DzWKe3PTsiS6GG_9PBTqmSxAf6zZTseP_NHgY8B6JqmEquMzFC_1752762838006_completion_certificate.pdf' },
  { title: 'Certificate of Participation', by: 'DevTown, GDG VIT-AP & MSG VIT-AP', date: 'Apr 2025', photo: 'cert-dev', url: 'https://www.linkedin.com/posts/darshsoni04_webdevelopment-html-css-ugcPost-7338447502985097216-qnpz' },
  { title: 'Google Student Ambassador', by: 'Google Gemini & Communique', date: '', photo: 'cert-gsa', url: 'https://www.linkedin.com/in/darshsoni04/' },
];
export const TIMELINE = [
  { title: 'AI Research Intern', org: 'Centre for Cyber Physical Systems, VIT Chennai', dates: 'May - Aug 2026', kind: 'Internship', text: 'Glacier-speed forecasting from radar, manuscript under review at Results in Engineering, and multi-robot work on AgileX PiperX and LIMO. Also working on a TurtleBot.' },
  { title: 'Space Technology Intern', org: 'BSERC, with India Space Labs and IIT Madras', dates: 'Feb - Mar 2026', kind: 'Internship', text: 'A Cessna 210 in NASA OpenVSP, CanSat and CubeSat telemetry, and rocketry concepts.' },
  { title: 'Open Source Contributor', org: "GirlScript Summer of Code '25", dates: 'Jul - Oct 2025', kind: 'Open source', text: 'Top 1%, with 24+ merged pull requests across open-source projects.' },
  { title: 'Team Lead', org: 'French Club, VIT Chennai', dates: 'Jul 2025 - Apr 2026', kind: 'Leadership', text: 'Coordinated activities and led the design, marketing and event departments.' },
  { title: 'Design Team Member', org: 'Animation Club, VIT Chennai', dates: 'Aug 2025 - Apr 2026', kind: 'Design', text: 'Creative and visual work for the club.' },
  { title: 'Google Student Ambassador', org: 'Google Gemini, Communique', dates: 'Aug 2025 - Jan 2026', kind: 'Ambassador', text: 'Sole student liaison for 34,000+ students at VIT Chennai; ran two GenAI workshops.' },
  { title: 'Founder', org: 'Scientific Paper Society', dates: 'Current', kind: 'Community', text: 'A student group for reading and writing research papers.' },
  { title: 'Team Lead', org: 'GDG VIT Chennai', dates: 'Current', kind: 'Community', text: 'Leads a team in the campus developer community.' },
  { title: 'Community Member', org: 'GDG Jaipur', dates: '2025 - present', kind: 'Community', text: 'Developer events and community learning.' },
  { title: 'B.Tech, Computer Science and Engineering (AI & Robotics)', org: 'Vellore Institute of Technology, Chennai', dates: 'Jul 2024 - Jul 2028', kind: 'Education', text: 'CGPA 8.38 / 10.' },
  { title: 'High school', org: 'Maheshwari Public School, Jaipur', dates: '2011 - 2024', kind: 'Education', text: '' },
];
export const MENTORS = [
  { name: 'Dr. Manas Ranjan Prusty', role: 'Director, Centre for Cyber Physical Systems', org: 'VIT Chennai', letter: 'https://darsh-archive.vercel.app/LOR_Manas_Sir.pdf' },
  { name: 'Dr. Ashis Tripathy', role: 'Associate Professor, Computer Science', org: 'VIT Chennai', letter: 'https://darsh-archive.vercel.app/LOR_Ashis_Sir.pdf' },
  { name: 'Dr. Natarajan B', role: 'Associate Professor, Computer Science', org: 'VIT Chennai' },
  { name: 'Dr. Rishikeshan CA', role: 'Associate Professor, Computer Science', org: 'VIT Chennai' },
  { name: 'Dr. Suseela S', role: 'Associate Professor, Computer Science', org: 'VIT Chennai' },
  { name: 'Ashok Saraswat', role: 'Computer Science teacher', org: 'Maheshwari Public School, Jaipur' },
];
