import { describe, expect, it } from "vitest";
import {
  extractDatePoints,
  extractDateRange,
  extractEmail,
  extractPhone,
  parseCvText,
} from "./parse";

const CV = `Ayesha Khan
ayesha.khan@example.com | +92 300 1234567 | Lahore

Profile
Backend engineer with five years building payment systems.

Work Experience
Senior Backend Engineer | Northwind Payments | Mar 2021 - Present
- Led the ledger service and the settlement pipeline
Software Engineer | Acme Corp | Jan 2019 - Feb 2021
- Built the checkout flow

Education
BSc Computer Science
University of the Punjab
2015 - 2019
First class
MSc Software Engineering
FAST NUC-SEECS
2019 - 2021
Distinction

Skills
TypeScript, PostgreSQL, Go, Docker
Kubernetes, PostgreSQL
`;

describe("contact extraction", () => {
  it("finds and lowercases an email", () => {
    expect(extractEmail("Reach me at Ayesha.Khan@Example.com")).toBe(
      "ayesha.khan@example.com",
    );
  });

  it("returns null when there is no email", () => {
    expect(extractEmail("No contact details here")).toBeNull();
  });

  it("finds an international phone number", () => {
    expect(extractPhone("Call +92 300 1234567 any time")).toBe("+92 300 1234567");
  });

  it("ignores a number that is too short to be a phone", () => {
    expect(extractPhone("Born in 2015")).toBeNull();
  });
});

describe("date points", () => {
  const iso = (text: string) => extractDatePoints(text).map((point) => point.iso);

  it("reads a named month", () => {
    expect(iso("Jan 2020")).toEqual(["2020-01-01"]);
    expect(iso("March 2019")).toEqual(["2019-03-01"]);
  });

  it("reads numeric month/year in either order", () => {
    expect(iso("01/2020")).toEqual(["2020-01-01"]);
    expect(iso("2020-01")).toEqual(["2020-01-01"]);
  });

  it("keeps an ambiguous year range at year precision", () => {
    expect(iso("2019-2021")).toEqual(["2019-01-01", "2021-01-01"]);
  });

  it("keeps a lone year", () => {
    expect(iso("Graduated 2018")).toEqual(["2018-01-01"]);
  });
});

describe("date ranges", () => {
  it("treats Present as an open end", () => {
    expect(extractDateRange("Mar 2021 - Present")).toEqual({
      startDate: "2021-03-01",
      endDate: null,
      isCurrent: true,
    });
  });

  it("reads a closed range", () => {
    expect(extractDateRange("2017 - 2021")).toEqual({
      startDate: "2017-01-01",
      endDate: "2021-01-01",
      isCurrent: false,
    });
  });

  it("handles a single year", () => {
    expect(extractDateRange("2020")).toEqual({
      startDate: "2020-01-01",
      endDate: null,
      isCurrent: false,
    });
  });
});

describe("full draft", () => {
  const parsed = parseCvText(CV);

  it("reads the contact block", () => {
    expect(parsed.email).toBe("ayesha.khan@example.com");
    expect(parsed.phone).toBe("+92 300 1234567");
  });

  it("keeps the summary in the CV's own words and never invents a headline", () => {
    expect(parsed.summary).toBe(
      "Backend engineer with five years building payment systems.",
    );
    expect(parsed.headline).toBeNull();
  });

  it("reads both roles, with dates and no bullet leaking into a title", () => {
    expect(parsed.experience).toEqual([
      {
        title: "Senior Backend Engineer",
        company: "Northwind Payments",
        location: null,
        startDate: "2021-03-01",
        endDate: null,
        isCurrent: true,
      },
      {
        title: "Software Engineer",
        company: "Acme Corp",
        location: null,
        startDate: "2019-01-01",
        endDate: "2021-02-01",
        isCurrent: false,
      },
    ]);
  });

  it("reads both degrees, keeping the grade on the right one", () => {
    expect(parsed.education).toEqual([
      {
        institution: "University of the Punjab",
        degree: "BSc Computer Science",
        field: "Computer Science",
        startDate: "2015-01-01",
        endDate: "2019-01-01",
        grade: "First class",
      },
      {
        institution: "FAST NUC-SEECS",
        degree: "MSc Software Engineering",
        field: "Software Engineering",
        startDate: "2019-01-01",
        endDate: "2021-01-01",
        grade: "Distinction",
      },
    ]);
  });

  it("splits and de-duplicates the skills line", () => {
    expect(parsed.skills).toEqual([
      "TypeScript",
      "PostgreSQL",
      "Go",
      "Docker",
      "Kubernetes",
    ]);
  });
});

describe("honest gaps", () => {
  it("returns nothing rather than guessing when there are no headings", () => {
    const parsed = parseCvText("I worked at Acme from 2019 to 2021.");
    expect(parsed.experience).toEqual([]);
    expect(parsed.education).toEqual([]);
    expect(parsed.skills).toEqual([]);
  });

  it("drops a date with no title and no company", () => {
    const parsed = parseCvText("Experience\n2020 - 2021");
    expect(parsed.experience).toEqual([]);
  });

  it("keeps a title that sits on the same line as the dates", () => {
    const parsed = parseCvText("Experience\nData Analyst | Beta Ltd | 2018 - 2020");
    expect(parsed.experience).toEqual([
      {
        title: "Data Analyst",
        company: "Beta Ltd",
        location: null,
        startDate: "2018-01-01",
        endDate: "2020-01-01",
        isCurrent: false,
      },
    ]);
  });

  it("reads a skills section written as bullets", () => {
    const parsed = parseCvText("Skills\n- Python\n- SQL\n- Python");
    expect(parsed.skills).toEqual(["Python", "SQL"]);
  });
});
