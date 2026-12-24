const LIFE = {
  exams: [
    { id: "x1", date: "2026-12-14", title: "Computational Thinking exam", note: "7:30 to 10:00 in the evening, room PGCLL 127" },
    { id: "x2", date: "2026-12-16", title: "Microeconomics exam", note: "4:00 to 6:00 in the afternoon, room IWC 2 (8)" },
    { id: "x3", date: "2026-12-18", title: "Linear Algebra exam", note: "4:00 to 6:30 in the afternoon, room PGCLL B138" },
    { id: "x4", date: "2026-12-21", title: "Calculus (Engineering Mathematics) exam", note: "9:00 to 11:30 in the morning, room IWC 2 (8)" },
    { id: "x5", date: "2026-12-22", title: "Python Programming exam", note: "4:00 to 6:00 in the afternoon, room IWC 1 (5)" }
  ],
  planned: [
    { id: "sw1", date: "2026-12-04", title: "Judge at Steamworks", note: "" },
    { id: "cn2", date: "2027-03-28", title: "Judging: Canadian National Leadership Conference", note: "Future Business Leaders of Canada" },
    { id: "os1", date: "2027-02-01", title: "Résumé and note about me ready for Linux Foundation", note: "Due ahead of the February 3 to 16 window" },
    { id: "os2", date: "2027-02-03", title: "Linux Foundation mentorship applications open", note: "Closes February 16. Answers March 3 to 5" },
    { id: "os3", date: "2027-03-15", title: "Google Summer of Code applications open", note: "Closes March 30" },
    { id: "os4", date: "2027-02-01", title: "Check the Outreachy form page", note: "Forms usually open in early February. Check weekly" }
  ],
  events: [
    { id: "e-rise-2026-12-21", date: "2026-12-21", title: "RISE Brampton fundraiser at Brampton Civic, 10 am to 4 pm" },
    { id: "e-rise-2026-12-22", date: "2026-12-22", title: "RISE Brampton fundraiser at Brampton Civic, 10 am to 4 pm" },
    { id: "e-rise-2026-12-23", date: "2026-12-23", title: "RISE Brampton fundraiser at Brampton Civic, 10 am to 4 pm" },
    { id: "e-wolfhacks-judge-2027-04-29", date: "2027-04-29", title: "Judging at WolfHacks" },
    { id: "e-wolfhacks-judge-2027-04-30", date: "2027-04-30", title: "Judging at WolfHacks" },
    { id: "e-wolfhacks-judge-2027-05-01", date: "2027-05-01", title: "Judging at WolfHacks" }
  ],
  // [id, title, note, default status, from, to, short name]
  apps: [
    ["a-delta", "DeltaHacks 13", "Hackathon at McMaster University", 2, "2027-01-09", "2027-01-10", "DeltaHacks"],
    ["a-canada", "Hack Canada 2027", "Hackathon at the University of Toronto", 0, "2027-01-08", "2027-01-10", "Hack Canada"],
    ["a-uoft", "University of Toronto Hacks 14", "Hackathon at the University of Toronto", 0, "2027-01-15", "2027-01-17", "Toronto Hacks"],
    ["a-brdr", "BRDRLESS sponsorship ambassador", "Volunteering. REVIVAL dance competition", 0, "2027-01-16", "2027-01-16", "REVIVAL"],
    ["a-nova", "TechNova 6", "Hackathon at the University of Waterloo", 0, "2027-01-22", "2027-01-24", "TechNova"],
    ["a-raas", "RAAS Motion general member", "Volunteering. Battle of the Raas", 0, "2027-02-27", "2027-02-28", "Raas"],
    ["a-fire", "Fireball photographer", "Volunteering with the McMaster Engineering Society", 0, "2027-01-22", "2027-01-22", "Fireball"],
    ["a-rbc", "Royal Bank of Canada Amplify developer", "Job. Applications were due November 15", 0, null, null, "RBC"],
    ["a-lfx", "Linux Foundation mentorship program, spring 2027", "Paid mentorship on a cloud native open source project for about 3 months. Pay depends on your country. Have your résumé and a short note about yourself ready by February 1", 4, "2027-02-03", "2027-02-16", "Linux Foundation"],
    ["a-gsoc", "Google Summer of Code 2027", "Paid, entirely online, with a mentor from the project. Pay is $750 to $6,600 by country and project size. Send up to 2 proposals", 4, "2027-03-15", "2027-03-30", "Summer of Code"],
    ["a-outreachy", "Outreachy internship 2027", "Paid, remote internship of 3 months at about 30 hours a week. Not open to anyone who already did Google Summer of Code. Dates not announced yet, so check weekly from late January", 4, null, null, "Outreachy"],
    ["a-forage", "The Forage virtual job simulations", "Free, self-paced job simulations built with employers such as KPMG, Mastercard and BCG. You earn a certificate. Sign up with a free account", 4, null, null, "The Forage"],
    ["a-parker", "Parker Dewey micro-internships", "Short, paid projects from employers for college students and recent graduates. Browse and sign up on the site. Pay is not listed", 4, null, null, "Parker Dewey"]
  ],
  // [id, title, url, note, from, to]
  wishes: [
    ["w-make", "MakeUofT", "https://makeuoft.ca/", "February 13 to 14, 2027. Applications open later", "2027-02-13", "2027-02-14"],
    ["w-north", "Hack the North", "https://hackthenorth.com/", "Next dates not posted. Last held September 2026", null, null],
    ["w-valley", "Hack the Valley", "https://hackthevalley.io/", "Next dates not posted. Last held October 2026", null, null],
    ["w-elle", "ElleHacks", "https://ellehacks.com/", "January 29 to 31, 2027, at York University", "2027-01-29", "2027-01-31"],
    ["w-genai", "GenAI Genesis", "https://genaigenesis.ca/", "March 12 to 14, 2027, at the University of Toronto", "2027-03-12", "2027-03-14"],
    ["w-ville", "Hackville", "https://apply.hackville.io/", "January 23 to 24, 2027, in Oakville. Applications are open", "2027-01-23", "2027-01-24"],
    ["w-mac", "Mac-a-Thon", "https://macathon.com/", "February 6 to 7, 2027, at McMaster. Run by the Google club", "2027-02-06", "2027-02-07"],
    ["w-hive", "HackHive", "https://www.hackhive.ca/", "January 29 to 31, 2027, in Oshawa", "2027-01-29", "2027-01-31"]
  ],
  goals: [
    { id: "coop", title: "Get a summer 2027 co-op in tech", note: "Dream places: Meta, Microsoft, Google, Royal Bank of Canada" },
    { id: "flake", title: "Finish Flakelab and show it on my portfolio", note: "" },
    { id: "notes", title: 'Build "Just Notes", my own university notebook app', note: "Handwriting, document annotation and study help" },
    { id: "mentor", title: "Find a mentor in Computer Science with co-op experience", note: "" },
    { id: "food", title: "Get food sponsors for WolfHacks", note: "" },
    { id: "deca", title: "Judge at DECA", note: "" },
    { id: "gsa", title: "Apply to the Gujarati Students' Association next year", note: "" },
    { id: "clubs", title: "Apply to more clubs", note: "" },
    { id: "oss", title: "Get 2 small fixes accepted by an open source project by mid-February", note: "Keep a contribution log with links for each one" },
    { id: "gsoc", title: "Pick 2 or 3 Python-based projects and apply to Google Summer of Code", note: "Applications March 15 to 30" },
    { id: "wie", title: "Join Women in Engineering", note: "" }
  ],
  // Found items from your saved list (status: 0 check, 1 applied, 2 accepted, 3 not accepted, 4 interested)
  found: [
    { id: "f-amd-longterm-intern", title: "Advanced Micro Devices software engineering long-term intern or co-op, starting May 2027", url: "https://hitmarker.net/jobs/amd-summer-2027-long-term-software-engineering-intern-co-op-4670023", note: "New find. Markham, hybrid or on site, 12 or 16 months from May 3, 2027. Entry level, Canadian university students. No deadline listed, so confirm it is still open on the company site", pri: 2, updated: "2026-12-15" },
    { id: "f-autodesk-intern", title: "Autodesk software development internship, summer 2027", url: "https://jobs.autodesk.com/careers/job/1443153772173-software-development-internship-summer-2027--amer-canada-ontario-toronto-university-ave?domain=autodesk.com", note: "New find. Job in Toronto. Check that it is still open", pri: 1, removed: true, updated: "2026-12-23" },
    { id: "f-bearhacks", title: "BearHacks 2027", url: "https://bearhacks2027.devpost.com/", note: "New find. Sheridan College in Mississauga, April 23 to 25, 2027. Ages 18 and older", from: "2027-04-23", to: "2027-04-25", removed: true, updated: "2026-12-23" },
    { id: "f-bmo-developer", title: "Bank of Montreal junior software developer co-op, summer 2027", url: "https://internshipdaily.com/company/bmo-31342", note: "New find. Toronto, 4 or 8 months. Related postings close December 27, so confirm on the bank's job site", pri: 1, due: "2026-12-27", status: 3, removed: true, updated: "2026-12-23" },
    { id: "f-bollywood-dance-school", title: "Bollywood Dance School Canada", url: "https://www.bollywooddanceschool.ca/courses", note: "New find. Brampton classes. 5 weeks for $249 plus tax, with a chance to perform", pri: 2, updated: "2026-12-14" },
    { id: "f-camera-club", title: "Hamilton Camera Club", url: "https://hamiltoncameraclub.com/events-grid-style/", note: "New find. Photography critiques, clinics and outings through 2027", removed: true, updated: "2026-12-12" },
    { id: "f-contact-photo", title: "CONTACT Photography Festival open call", url: "https://contactphoto.com/festival/open-exhibitions", note: "New find. Free. Register your own exhibition with a venue by January 18, 2027; shows run in May", removed: true, updated: "2026-12-12" },
    { id: "f-cosmo-hacks", title: "Cosmo Hacks 2026", url: "https://cosmohacks.devpost.com/", note: "New find. Free online student hackathon, beginners welcome. December 19, 2026 to January 18, 2027. Submit your project by January 18", from: "2026-12-19", to: "2027-01-18", due: "2027-01-18", pri: 2, removed: true, updated: "2026-12-14" },
    { id: "f-danceshala", title: "danceShala Bollywood classes", url: "https://www.danceshala.ca/", note: "New find. Brampton and Mississauga. $90 a month plus $27 to register. Ask about stage performances", pri: 2, removed: true, updated: "2026-12-14" },
    { id: "f-deerhacks", title: "DeerHacks 2027", url: "https://deerhacks.ca/", note: "New find. Hackathon at the University of Toronto Mississauga. 2027 dates and applications are marked as coming soon, so turn on the site's notification", pri: 2, removed: true, updated: "2026-12-23" },
    { id: "f-designto-photo", title: "DesignTO Festival volunteer photographer", url: "https://designto.org/volunteer/", note: "New find. Toronto, January 22 to 31, 2027. Sign up until positions are filled. Starts the same weekend as TechNova", from: "2027-01-22", to: "2027-01-31", pri: 1, removed: true, updated: "2026-12-14" },
    { id: "f-dynasty-bhangra", title: "Dynasty Bhangra and Giddha Festival 2027, volunteer or team", url: "https://dynastyartsorganization.com/", note: "New find. Rose Theatre, Brampton, March 13, 2027. Volunteer form opens soon; team registration details and deadlines are not posted yet", from: "2027-03-13", to: "2027-03-13", pri: 2, removed: true, updated: "2026-12-14" },
    { id: "f-enroute-photographer", title: "Enroute 2 Success photographer and videographer volunteer, Brampton", url: "https://www.idealist.org/en/volunteer-opportunity/6496a387ee53492faae03200c1c8a9ab-photographervideographer-volunteer-enroute-2-success-brampton", note: "New find. Brampton, recurring youth chess, golf and fundraiser events. Bring your own camera. No deadline listed, so confirm it is still open", pri: 2, removed: true, updated: "2026-12-23" },
    { id: "f-federal-student", title: "Federal Student Work Experience Program", url: "https://www.canada.ca/en/public-service-commission/jobs/services/recruitment/students/federal-student-work-program.html", note: "New find. Government of Canada student jobs, including information technology", updated: "2026-12-12" },
    { id: "f-global-hack-week-beginners", title: "Major League Hacking Global Hack Week: Beginners", url: "https://ghw.mlh.com/", note: "New find. Free and open to anyone, with live online sessions, January 8 to 15, 2027. Overlaps DeltaHacks weekend", from: "2027-01-08", to: "2027-01-15", pri: 3, removed: true, updated: "2026-12-14" },
    { id: "f-google-summer-of-code", title: "Google Summer of Code 2027", url: "https://summerofcode.withgoogle.com/programs/2027", note: "New find. Remote, paid open source coding. Contributors apply March 15 to 30, 2027. Ages 18 and older", due: "2027-03-30", pri: 2, updated: "2026-12-14" },
    { id: "f-hack-the-6ix", title: "Hack the 6ix", url: "https://hackthe6ix.carrd.co/", note: "New find. Toronto summer hackathon, usually August. 2027 dates not posted", pri: 3, updated: "2026-12-12" },
    { id: "f-infrahacks", title: "InfraHacks 2027", url: "https://infrahacks.org/", note: "New find. Waterloo, January 23 to 24, 2027. Same weekend as TechNova", from: "2027-01-23", to: "2027-01-24", pri: 2, removed: true, updated: "2026-12-12" },
    { id: "f-ja-photographer", title: "Event photographer for Junior Achievement, Brampton", url: "https://volunteersuccess.com/opportunities/event-photographer-ja-central-ontario-2026-10-23-09.12.59", note: "New find. Brampton. Photograph youth and community events, with an honorarium. Good for a portfolio", pri: 1, removed: true, updated: "2026-12-12" },
    { id: "f-lovable-toronto-hackathon", title: "Lovable Toronto Hackathon 2027", url: "https://luma.com/dksy4rs4", note: "New find. Downtown Toronto, February 27, 2027, free, ages 18 and older, no coding experience needed. Request to join on the page, subject to host approval, no deadline listed", from: "2027-02-27", to: "2027-02-27", pri: 2, status: 1, updated: "2026-12-23" },
    { id: "f-lunarfest-photographer", title: "LunarFest 2027 volunteer photographer", url: "https://artstomorrow.ca/onsite-volunteer/", note: "New find. Varley Art Gallery, Markham, February 13 to 14, 2027. Bring your own camera and send a portfolio. No deadline listed. Same weekend as MakeUofT", from: "2027-02-13", to: "2027-02-14", pri: 2, removed: true, updated: "2026-12-17" },
    { id: "f-mac-dance", title: "McMaster dance team (MAC Dance)", url: "https://www.instagram.com/macdanceteam/", note: "New find. Recreational and competitive dance. Check for winter sign-ups", removed: true, updated: "2026-12-12" },
    { id: "f-mackenzie-data-engineer", title: "Mackenzie Investments data engineer intern, summer 2027", url: "https://careersen-mackenzieinvestments.icims.com/jobs/6750/job?mobile=true&needsRedirect=false", note: "New find. Toronto, May to August 2027. Computer Science undergraduates returning to school in September 2027. Send resume and transcripts by January 24, 2027", due: "2027-01-24", pri: 2, updated: "2026-12-16" },
    { id: "f-mackenzie-data-science", title: "Mackenzie Investments data science intern, summer 2027", url: "https://careersen-mackenzieinvestments.icims.com/jobs/6746/job?mobile=true&needsRedirect=false", note: "New find. Toronto, summer 2027. Computer Science undergraduates returning to school afterward, no year listed. Send resume and transcripts by January 24, 2027", due: "2027-01-24", pri: 2, updated: "2026-12-17" },
    { id: "f-manulife-software-intern", title: "Manulife software engineering intern, summer 2027", url: "https://manulife.wd3.myworkdayjobs.com/en-US/MFCJH_adminJobs/job/Waterloo-Ontario/Summer-Intern-2027---Software-Engineering_JR26081686-1", note: "New find. Waterloo, Ontario. Any undergraduate year can apply as written. No deadline, reviewed as applications arrive, so apply soon and confirm it is still open", pri: 1, removed: true, updated: "2026-12-23" },
    { id: "f-mchacks", title: "McHacks 14", url: "https://mchacks.ca/", note: "New find. Montreal, January 16 to 17, 2027. Apply by December 15 (from a hackathon list, so check)", from: "2027-01-16", to: "2027-01-17", removed: true, updated: "2026-12-12" },
    { id: "f-mcmaster-world-congress", title: "McMaster World Congress (business conference)", url: "https://worldcongress.mcmaster.ca/", note: "New find. Free, at McMaster, February 4 to 5, 2027. Spots are limited", from: "2027-02-04", to: "2027-02-05", pri: 1, removed: true, updated: "2026-12-14" },
    { id: "f-microsoft-explore", title: "Microsoft Explore internship for first-year students", url: "https://careers.microsoft.com/v2/global/en/universityinternship", note: "New find. Job in Redmond, United States, number 200042630. Takes applications the first week of each month through February 2027 or until full", pri: 4, removed: true, updated: "2026-12-12" },
    { id: "f-mlh-fellowship", title: "Major League Hacking Fellowship, spring 2027", url: "https://fellowship.mlh.com/", note: "New find. Remote, January 25 to April 16, about 20 hours a week. Apply by January 4, 2027", from: "2027-01-25", to: "2027-04-16", due: "2027-01-04", removed: true, updated: "2026-12-17" },
    { id: "f-ontario-summer", title: "Ontario Public Service summer student jobs", url: "https://www.ontario.ca/page/careers-summer-employment-opportunities", note: "New find. Includes technology jobs. Summer 2027 postings come out in fall and winter", updated: "2026-12-12" },
    { id: "f-qhacks", title: "QHacks", url: "https://qhacks.io/", note: "New find. Kingston, January 29 to 31, 2027", from: "2027-01-29", to: "2027-01-31", removed: true, updated: "2026-12-12" },
    { id: "f-raas-marauders", title: "McMaster RaasMarauders, Raas and Garba team", url: "https://www.facebook.com/raasmarauders/", note: "New find. Ask about tryout dates and whether the team is still active", status: 3, updated: "2026-12-12" },
    { id: "f-rewriting-the-code", title: "Rewriting the Code, community for women in technology", url: "https://rewritingthecode.org/", note: "New find. Remote and free to join, with mentorship. Lists Canadian students among its member groups. No deadline listed", pri: 3, removed: true, updated: "2026-12-17" },
    { id: "f-rom-photo", title: "Royal Ontario Museum Wildlife Photo Contest", url: "https://www.rom.on.ca/whats-on/special-programs/rom-wildlife-photo-contest", note: "New find. Enter a wildlife photo through Instagram by January 3, 2027", due: "2027-01-03", pri: 2, removed: true, updated: "2026-12-12" },
    { id: "f-scotiabank-banking-tech", title: "Scotiabank Canadian Banking technology and analysis intern, summer 2027", url: "https://jobs.scotiabank.com/job/Toronto-Canadian-Banking-Technology-&-Analysis-InternshipCo-op-Summer-2027-ON/608957617/", note: "New find. Toronto, May to August 2027. Current post-secondary students, no year listed. Apply by January 15, 2027", due: "2027-01-15", pri: 2, updated: "2026-12-16" },
    { id: "f-scotiabank-wealth-data", title: "Scotiabank wealth management data analytics intern, summer 2027", url: "https://jobs.scotiabank.com/job/Toronto-Wealth-Management-Data-Analytics-InternshipCo-op-Summer-2027-ON/608855217/", note: "New find. Toronto, May to August 2027. No year listed. Uses a personality assessment and recorded video interview instead of a resume. Apply by January 15, 2027", due: "2027-01-15", pri: 2, updated: "2026-12-16" },
    { id: "f-shehacks", title: "SheHacks+ 11", url: "https://www.shehacks.ca/", note: "New find. London, Ontario, January 8 to 10, 2027. Check the application deadline", from: "2027-01-08", to: "2027-01-10", removed: true, updated: "2026-12-12" },
    { id: "f-silhouette", title: "Photographer for The Silhouette, McMaster's student newspaper", url: "https://www.thesil.ca/get-involved/", note: "New find. Volunteer photography", removed: true, updated: "2026-12-12" },
    { id: "f-sony-photo-awards", title: "Sony World Photography Awards 2027, single image competition", url: "https://www.sony.co.uk/presscentre/sony-world-photography-awards-2027-competition-launch", note: "New find. Free to enter online. Closes the morning of January 5, 2027, so submit by January 4", due: "2027-01-04", pri: 3, removed: true, updated: "2026-12-23" },
    { id: "f-soti", title: "SOTI software developer internship, Mississauga", url: "https://devsunite.com/jobs/soti-software-developer-intern-may-2027-12-months-mississauga-nov2026-025570", note: "New find. 12 months starting May 2027, hybrid. Listed until January 17, so apply soon", due: "2027-01-17", pri: 1, removed: true, updated: "2026-12-23" },
    { id: "f-steel-intern", title: "Steel software engineer internship, summer 2027", url: "https://simplify.jobs/p/135b8fde-7c9d-4852-a29b-385efc07e7b4", note: "New find. In person in Toronto. No year of study requirement listed and no closing date, so apply soon", pri: 1, removed: true, updated: "2026-12-23" },
    { id: "f-summer-research", title: "McMaster summer research awards", url: "https://math.mcmaster.ca/undergraduate/useful-links/opportunities-for-undergraduate-research/", note: "New find. Paid 16 week research. Ask a professor early; applications are usually due January or February", updated: "2026-12-12" },
    { id: "f-sunnyhacks-january", title: "SunnyHacks January 2027", url: "https://sunnyhacks-jan-2027.devpost.com/", note: "New find. Free online student hackathon, January 25 to 31, 2027. Alone or in teams of up to four. Submit by January 31", from: "2027-01-25", to: "2027-01-31", due: "2027-01-31", pri: 3, removed: true, updated: "2026-12-14" },
    { id: "f-toronto-tech-week", title: "Toronto Tech Week 2027", url: "https://betakit.com/toronto-tech-week-announces-dates-for-2027-edition/", note: "New find. Events across Toronto, May 31 to June 4, 2027. No single ticket", from: "2027-05-31", to: "2027-06-04", pri: 3, updated: "2026-12-14" },
    { id: "f-united-hacks-v8", title: "United Hacks V8", url: "https://unitedhacksv8.devpost.com/", note: "New find. Free online student hackathon, beginners welcome, January 8 to 10, 2027. Same weekend as DeltaHacks, so only if there is time", from: "2027-01-08", to: "2027-01-10", due: "2027-01-10", pri: 3, removed: true, updated: "2026-12-17" },
    { id: "f-uottahack", title: "uOttaHack 9", url: "https://2027.uottahack.ca/", note: "New find. Ottawa, January 15 to 17, 2027. Apply by December 20", from: "2027-01-15", to: "2027-01-17", removed: true, updated: "2026-12-12" },
    { id: "f-utra-hacks", title: "University of Toronto Robotics Association Hacks", url: "https://hackathon.utra.ca/index.html", note: "New find. Beginner robotics hackathon in Toronto, January 30, 2027", from: "2027-01-30", to: "2027-01-30", removed: true, updated: "2026-12-12" },
    { id: "f-women-in-computing-conference", title: "Canadian Celebration of Women in Computing", url: "https://cscan-infocan.ca/", note: "New find. Conference for women in computing. 2027 dates not posted, the 2026 one was in November", pri: 3, removed: true, updated: "2026-12-17" },
    { id: "f-women-science-engineering-conference", title: "Women in Science and Engineering National Conference 2027", url: "https://conference.wise.skule.ca/", note: "New find. Toronto, January 23 to 24, 2027. Ticket $120 ($20 off with code EARLYBIRD while it lasts). Competition sign-ups close December 31. Same weekend as TechNova", from: "2027-01-23", to: "2027-01-24", due: "2026-12-31", pri: 3, removed: true, updated: "2026-12-12" },
    { id: "f-womenhack", title: "WomenHack Toronto networking and hiring night", url: "https://womenhack.com/women-in-tech/canada/", note: "New find. Toronto, January 26, 2027. Check that students can attend", from: "2027-01-26", to: "2027-01-26", pri: 3, removed: true, updated: "2026-12-12" },
    { id: "f-wsib-summer", title: "Workplace Safety and Insurance Board summer students, 2027", url: "https://www.wsib.ca/en/student-programs", note: "New find. May 3 to September 3, 2027. Full-time students can apply. Postings are not up yet", from: "2027-05-03", to: "2027-09-03", pri: 2, updated: "2026-12-14" }
  ]
};

// Priorities from your planner: 1 do first, 2 good next, 3 when there is time, 4 hard to reach by GO Transit
const LIFE_PRI = { "w-mac": 1, "w-north": 3, "w-valley": 3, "a-lfx": 1, "a-gsoc": 1, "a-outreachy": 2 };
const LIFE_STATUS = ["Check if sent", "Applied", "Accepted", "Not accepted", "Interested"];
const LIFE_GROUPS = [[0, "Applied or going"], [1, "Do first"], [2, "Good next options"], [3, "When you have time"], [4, "Hard to reach by GO Transit"]];
// Changes you already made in your saved planner (statuses and removals), copied across
const LIFE_OVER = {
  "a-brdr": { removed: true, removedAt: "2026-12-12" },
  "a-rbc": { removed: true, removedAt: "2026-12-12" },
  "a-canada": { status: 3 },
  "a-fire": { status: 1 }, "a-nova": { status: 1 }, "a-raas": { status: 1 }, "a-uoft": { status: 2 },
  "w-elle": { status: 1 }, "w-mac": { status: 1 },
  "w-hive": { removed: true, removedAt: "2026-12-12" },
  "w-ville": { removed: true, removedAt: "2026-12-12" },
  "clubs": { removed: true, removedAt: "2026-12-12" },
  "flake": { removed: true, removedAt: "2026-12-12" },
  "food": { removed: true, removedAt: "2026-12-12" },
  "mentor": { removed: true, removedAt: "2026-12-12" },
  "notes": { removed: true, removedAt: "2026-12-12" }
};

