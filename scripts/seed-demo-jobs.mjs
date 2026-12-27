/**
 * Seed 100 demo jobs and a set of demo applications for the TalentOS walkthrough.
 *
 * Run from the repository root with the fixture password in the environment:
 *
 *   SEED_PASSWORD=... node scripts/seed-demo-jobs.mjs
 *   SEED_PASSWORD=... node scripts/seed-demo-jobs.mjs --reset
 *
 * The script never contains a password or key. It reads the public Supabase URL
 * and publishable key from .env.local (or process.env), signs in as the
 * documented fixture accounts, inserts jobs through each employer's own
 * session, approves them as the admin fixture, and applies as the candidate
 * fixtures. Existing jobs carrying the demo marker are left alone unless
 * --reset is passed.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = process.cwd();
const fileEnv = {};
const envPath = path.join(root, ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) fileEnv[match[1]] = match[2];
  }
}
const env = (name) => (process.env[name] ?? fileEnv[name] ?? "").trim();

const SUPABASE_URL = env("NEXT_PUBLIC_SUPABASE_URL");
const SUPABASE_KEY = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const PASSWORD = env("SEED_PASSWORD") || env("E2E_USER_PASSWORD");
if (!SUPABASE_URL || !SUPABASE_KEY || !PASSWORD) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (in .env.local) or SEED_PASSWORD.",
  );
  process.exit(1);
}

const EMAILS = {
  employerA:
    env("SEED_EMPLOYER_A_EMAIL") ||
    env("E2E_EMPLOYER_EMAIL") ||
    "employer.a@example.test",
  employerB: env("SEED_EMPLOYER_B_EMAIL") || "employer.b@example.test",
  admin: env("SEED_ADMIN_EMAIL") || env("E2E_ADMIN_EMAIL") || "admin@example.test",
  candidateA:
    env("SEED_CANDIDATE_A_EMAIL") || env("E2E_USER_EMAIL") || "candidate.a@example.test",
  candidateB:
    env("SEED_CANDIDATE_B_EMAIL") ||
    env("E2E_USER_B_EMAIL") ||
    "candidate.b@example.test",
};

const MARKER = "TalentOS demo seed";
const RESET = process.argv.includes("--reset");

function newClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function signIn(email) {
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password: PASSWORD,
  });
  if (error || !data.user)
    throw new Error(`Could not sign in ${email}: ${error?.message ?? "no user"}`);
  return { client, userId: data.user.id };
}

function makeRng(seed) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const ROLE_TEMPLATES = [
  {
    title: "Frontend Engineer",
    skills: ["React", "TypeScript", "Next.js", "JavaScript", "UI Design"],
  },
  {
    title: "Backend Engineer",
    skills: ["Node.js", "PostgreSQL", "REST APIs", "Docker", "Go"],
  },
  {
    title: "Full Stack Engineer",
    skills: ["React", "Node.js", "TypeScript", "SQL", "Git"],
  },
  {
    title: "Mobile Engineer (iOS)",
    skills: ["JavaScript", "TypeScript", "UI Design", "Git", "Problem Solving"],
  },
  {
    title: "Mobile Engineer (Android)",
    skills: ["Java", "REST APIs", "Git", "Problem Solving", "Automated Testing"],
  },
  { title: "DevOps Engineer", skills: ["AWS", "Docker", "Kubernetes", "CI/CD", "Linux"] },
  {
    title: "Site Reliability Engineer",
    skills: ["AWS", "Linux", "Kubernetes", "CI/CD", "Azure"],
  },
  {
    title: "Data Engineer",
    skills: ["Python", "SQL", "Data Engineering", "PostgreSQL", "AWS"],
  },
  {
    title: "Data Scientist",
    skills: ["Python", "Machine Learning", "Statistics", "pandas", "NumPy"],
  },
  {
    title: "Machine Learning Engineer",
    skills: ["Machine Learning", "Python", "Data Engineering", "Docker", "AWS"],
  },
  {
    title: "QA Automation Engineer",
    skills: ["Automated Testing", "Jira", "Agile", "JavaScript", "Problem Solving"],
  },
  {
    title: "Product Manager",
    skills: [
      "Product Management",
      "Roadmapping",
      "User Stories",
      "Stakeholder Management",
      "Agile",
    ],
  },
  {
    title: "Product Designer",
    skills: ["Figma", "UI Design", "UX Research", "Prototyping", "Design Systems"],
  },
  {
    title: "UX Researcher",
    skills: [
      "UX Research",
      "Market Research",
      "Interaction Design",
      "Figma",
      "Communication",
    ],
  },
  {
    title: "Business Analyst",
    skills: ["Data Analysis", "SQL", "Excel", "Stakeholder Management", "User Stories"],
  },
  {
    title: "Project Manager",
    skills: ["Project Management", "Agile", "Scrum", "Jira", "Leadership"],
  },
  {
    title: "Digital Marketing Specialist",
    skills: [
      "SEO",
      "Google Analytics",
      "Content Marketing",
      "Email Marketing",
      "Social Media Marketing",
    ],
  },
  {
    title: "Content Writer",
    skills: [
      "Copywriting",
      "Content Marketing",
      "SEO",
      "Communication",
      "Brand Strategy",
    ],
  },
  {
    title: "Customer Success Manager",
    skills: [
      "Account Management",
      "CRM",
      "Communication",
      "Problem Solving",
      "Salesforce",
    ],
  },
  {
    title: "Sales Executive",
    skills: ["Sales", "Negotiation", "CRM", "Business Development", "Communication"],
  },
  {
    title: "HR Generalist",
    skills: [
      "Communication",
      "Teamwork",
      "Operations Management",
      "Time Management",
      "Presentation Skills",
    ],
  },
  {
    title: "Financial Analyst",
    skills: ["Financial Analysis", "Excel", "Accounting", "Budgeting", "Data Analysis"],
  },
  {
    title: "Cybersecurity Analyst",
    skills: ["Linux", "AWS", "Automated Testing", "Problem Solving", "CI/CD"],
  },
  {
    title: "Cloud Architect",
    skills: ["AWS", "Azure", "Google Cloud", "Kubernetes", "Docker"],
  },
  {
    title: "Technical Support Engineer",
    skills: ["Linux", "Problem Solving", "Communication", "REST APIs", "Teamwork"],
  },
];

const LEVELS = [
  { prefix: "Junior ", level: "Entry level", minYears: [0, 1], salary: [35000, 60000] },
  { prefix: "", level: "Mid level", minYears: [2, 4], salary: [60000, 100000] },
  { prefix: "Senior ", level: "Senior", minYears: [5, 8], salary: [95000, 150000] },
  { prefix: "Lead ", level: "Lead", minYears: [8, 12], salary: [130000, 200000] },
];

const LOCATIONS = [
  "Lahore, Pakistan",
  "Karachi, Pakistan",
  "Islamabad, Pakistan",
  "Dubai, UAE",
  "London, UK",
  "Berlin, Germany",
  "Toronto, Canada",
  "Singapore",
  "New York, USA",
  "Austin, USA",
  "Remote",
];

const EMPLOYMENT_TYPES = [
  "full_time",
  "full_time",
  "full_time",
  "full_time",
  "full_time",
  "full_time",
  "contract",
  "contract",
  "part_time",
  "internship",
  "temporary",
];
const ARRANGEMENTS = [
  "remote",
  "remote",
  "remote",
  "hybrid",
  "hybrid",
  "onsite",
  "onsite",
  "onsite",
];

function buildJobs() {
  const rand = makeRng(20261227);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const jobs = [];
  let index = 0;
  for (const role of ROLE_TEMPLATES) {
    for (const level of LEVELS) {
      const title = `${level.prefix}${role.title}`;
      const location = pick(LOCATIONS);
      const workArrangement = location === "Remote" ? "remote" : pick(ARRANGEMENTS);
      const employmentType = pick(EMPLOYMENT_TYPES);
      const minYears =
        level.minYears[0] +
        Math.floor(rand() * (level.minYears[1] - level.minYears[0] + 1));
      const baseMin = level.salary[0] + Math.floor(rand() * 6) * 2500;
      const salaryMin = Math.round(baseMin / 1000) * 1000;
      const salaryMax = Math.round((salaryMin * (1.25 + rand() * 0.25)) / 1000) * 1000;
      const companyKey = index % 2 === 0 ? "A" : "B";
      const companyName = companyKey === "A" ? "Alpha Test Co" : "Beta Test Co";
      const postedAt = new Date(
        Date.UTC(2026, 10, 28, 12, 0, 0) - index * 18 * 60 * 60 * 1000,
      ).toISOString();
      const skills = role.skills
        .slice()
        .sort(() => rand() - 0.5)
        .slice(0, 3 + Math.floor(rand() * 2));

      const description = [
        `${companyName} is looking for a ${title} to join our team in ${location}.`,
        "",
        "What you will do:",
        `- Own day-to-day work for ${role.title.toLowerCase()} projects and collaborate with product, design and engineering.`,
        `- Use ${skills.join(", ")} to deliver reliable, well-tested work.`,
        "- Share progress clearly, review your teammates' work and keep quality high.",
        "",
        "What we are looking for:",
        `- ${minYears === 0 ? "Some hands-on project experience" : `${minYears}+ years of relevant experience`} and a practical, curious approach.`,
        "- Clear communication and the ability to work with a distributed team.",
        "- A portfolio, GitHub or examples of work you are proud of.",
        "",
        `Employment type: ${employmentType.replace("_", " ")}. Work arrangement: ${workArrangement}.`,
        "",
        `[${MARKER}] Demo listing seeded for the TalentOS project walkthrough.`,
      ].join("\n");

      jobs.push({
        title,
        description,
        location,
        work_arrangement: workArrangement,
        employment_type: employmentType,
        experience_level: level.level,
        min_experience_years: minYears,
        salary_min: salaryMin,
        salary_max: salaryMax,
        salary_currency: "USD",
        status: "published",
        published_at: postedAt,
        created_at: postedAt,
        companyKey,
        skillNames: skills,
      });
      index += 1;
    }
  }
  return jobs;
}

async function main() {
  const admin = await signIn(EMAILS.admin);
  const empA = await signIn(EMAILS.employerA);
  const empB = await signIn(EMAILS.employerB);
  const candA = await signIn(EMAILS.candidateA);
  const candB = await signIn(EMAILS.candidateB);

  const existing = await admin.client
    .from("jobs")
    .select("id")
    .ilike("description", `%${MARKER}%`);
  if (existing.error) throw new Error(existing.error.message);
  if (existing.data?.length) {
    if (!RESET) {
      console.log(
        `Found ${existing.data.length} existing demo jobs. Run with --reset to recreate them.`,
      );
      return;
    }
    const del = await admin.client
      .from("jobs")
      .delete()
      .ilike("description", `%${MARKER}%`);
    if (del.error) throw new Error(`Could not reset demo jobs: ${del.error.message}`);
    console.log(`Removed ${existing.data.length} old demo jobs.`);
  }

  const employerProfile = async (session) => {
    const { data, error } = await session.client
      .from("employer_profiles")
      .select("company_id")
      .eq("profile_id", session.userId)
      .maybeSingle();
    if (error || !data?.company_id) throw new Error(`No company for ${session.userId}`);
    return data.company_id;
  };
  const companyA = await employerProfile(empA);
  const companyB = await employerProfile(empB);

  const skillsResult = await admin.client.from("skills").select("id, name");
  if (skillsResult.error) throw new Error(skillsResult.error.message);
  const skillIdByName = new Map(
    (skillsResult.data ?? []).map((row) => [row.name, row.id]),
  );

  const generated = buildJobs();
  const insertFor = async (session, companyId, companyKey) => {
    const rows = generated
      .filter((job) => job.companyKey === companyKey)
      .map((job) => ({
        title: job.title,
        description: job.description,
        location: job.location,
        work_arrangement: job.work_arrangement,
        employment_type: job.employment_type,
        experience_level: job.experience_level,
        min_experience_years: job.min_experience_years,
        salary_min: job.salary_min,
        salary_max: job.salary_max,
        salary_currency: job.salary_currency,
        status: job.status,
        published_at: job.published_at,
        created_at: job.created_at,
        company_id: companyId,
        created_by: session.userId,
      }));
    const { data, error } = await session.client
      .from("jobs")
      .insert(rows)
      .select("id, title");
    if (error) throw new Error(`Job insert failed: ${error.message}`);
    return data ?? [];
  };

  const jobsA = await insertFor(empA, companyA, "A");
  const jobsB = await insertFor(empB, companyB, "B");
  const insertedByTitle = new Map([
    ...jobsA.map((j) => [j.title, { ...j, companyKey: "A" }]),
    ...jobsB.map((j) => [j.title, { ...j, companyKey: "B" }]),
  ]);
  // Keep the generated order (alternating companies) so applications spread
  // across both employers instead of filling only the first company.
  const allJobs = generated.map((job) => insertedByTitle.get(job.title)).filter(Boolean);
  if (allJobs.length !== 100)
    throw new Error(`Expected 100 inserted jobs, got ${allJobs.length}`);

  const jobIdByTitle = new Map(allJobs.map((row) => [row.title, row.id]));
  const skillRowsByCompany = { A: [], B: [] };
  for (const job of generated) {
    const jobId = jobIdByTitle.get(job.title);
    if (!jobId) continue;
    for (const [index, skillName] of job.skillNames.entries()) {
      const skillId = skillIdByName.get(skillName);
      if (!skillId) continue;
      skillRowsByCompany[job.companyKey].push({
        job_id: jobId,
        skill_id: skillId,
        is_required: index === 0,
        weight: index === 0 ? 1 : 0.7,
      });
    }
  }
  const skillRows = [...skillRowsByCompany.A, ...skillRowsByCompany.B];
  for (const [key, session] of [
    ["A", empA],
    ["B", empB],
  ]) {
    const rows = skillRowsByCompany[key];
    for (let start = 0; start < rows.length; start += 100) {
      const batch = rows.slice(start, start + 100);
      const { error } = await session.client.from("job_skills").insert(batch);
      if (error) throw new Error(`Job skills insert failed: ${error.message}`);
    }
  }

  const allIds = allJobs.map((job) => job.id);
  const approve = await admin.client
    .from("jobs")
    .update({ moderation_status: "approved" })
    .in("id", allIds);
  if (approve.error) throw new Error(`Approval failed: ${approve.error.message}`);

  const candidateProfile = async (session) => {
    const { data, error } = await session.client
      .from("candidate_profiles")
      .select("id")
      .eq("profile_id", session.userId)
      .maybeSingle();
    if (error || !data?.id) throw new Error(`No candidate profile for ${session.userId}`);
    return data.id;
  };
  const profileA = await candidateProfile(candA);
  const profileB = await candidateProfile(candB);

  const resumesResult = await candA.client
    .from("resumes")
    .select("id, is_primary")
    .order("created_at", { ascending: false });
  if (resumesResult.error) throw new Error(resumesResult.error.message);
  const resumes = resumesResult.data ?? [];
  const primaryResume = resumes.find((row) => row.is_primary) ?? resumes[0] ?? null;

  const coverLetters = [
    "I am excited about this role and believe my background fits the team well.",
    "I have relevant hands-on experience and would love to contribute to your team.",
    "Your role matches my skills and career goals; I would welcome the chance to discuss it.",
    "I am confident I can make a strong contribution and would enjoy working with you.",
  ];

  // Candidate A applies to the first 24 demo jobs (12 per company).
  const candAJobs = allJobs.slice(0, 24);
  const candARows = candAJobs.map((job, index) => ({
    job_id: job.id,
    candidate_profile_id: profileA,
    resume_id: primaryResume?.id ?? null,
    cover_letter: coverLetters[index % coverLetters.length],
    consent_given: true,
  }));
  const { data: insertedA, error: appAError } = await candA.client
    .from("applications")
    .insert(candARows)
    .select("id, job_id");
  if (appAError) throw new Error(`Candidate A applications failed: ${appAError.message}`);

  // Candidate B applies to 10 demo jobs, overlapping 10 of candidate A's jobs.
  const candBJobs = allJobs.slice(10, 20);
  const candBRows = candBJobs.map((job, index) => ({
    job_id: job.id,
    candidate_profile_id: profileB,
    resume_id: null,
    cover_letter: coverLetters[(index + 1) % coverLetters.length],
    consent_given: true,
  }));
  const { data: insertedB, error: appBError } = await candB.client
    .from("applications")
    .insert(candBRows)
    .select("id, job_id");
  if (appBError) throw new Error(`Candidate B applications failed: ${appBError.message}`);

  // Move some of candidate A's applications through the pipeline so both the
  // employer pipeline and the candidate dashboard show varied real statuses.
  const appByJobA = new Map((insertedA ?? []).map((row) => [row.job_id, row.id]));
  const plan = [
    [], // submitted
    [],
    ["under_review"],
    ["under_review", "shortlisted"],
    ["under_review", "shortlisted", "interview"],
    ["under_review", "shortlisted", "interview", "offer"],
    ["rejected"],
    ["under_review", "shortlisted", "interview", "offer", "hired"],
  ];
  const jobCompany = new Map(candAJobs.map((job) => [job.id, job.companyKey]));
  for (const [index, job] of candAJobs.entries()) {
    const appId = appByJobA.get(job.id);
    if (!appId) continue;
    const steps = plan[index % plan.length];
    if (steps.length === 0) continue;
    const employer = jobCompany.get(job.id) === "B" ? empB : empA;
    for (const status of steps) {
      const { error } = await employer.client
        .from("applications")
        .update({ status })
        .eq("id", appId);
      if (error) {
        console.warn(
          `Could not move application ${appId} to ${status}: ${error.message}`,
        );
        break;
      }
    }
  }

  console.log(
    `Seeded ${allJobs.length} demo jobs (${jobsA.length} Alpha, ${jobsB.length} Beta), ` +
      `${skillRows.length} job-skill links, ${(insertedA ?? []).length} candidate A applications ` +
      `and ${(insertedB ?? []).length} candidate B applications.`,
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
