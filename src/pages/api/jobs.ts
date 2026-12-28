import type { APIRoute } from 'astro';
import { initialCeipalJobs, ceipalJobCodeToPortalId, type CeipalJob } from '../../data/ceipalJobs';

export const prerender = false;

const CANDIDATE_PORTAL_URL = 'https://candidateportal.ceipal.com/api/jobs/getJobsList/1';
const CANDIDATE_PORTAL_COMPANY_ID = process.env.CANDIDATE_PORTAL_COMPANY_ID || '';

const CEIPAL_API_KEY = process.env.CEIPAL_API_KEY || '';
const CEIPAL_CP_ID = process.env.CEIPAL_CP_ID || '';

function decodeHtmlEntities(str: string): string {
  if (!str) return '';
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&rsquo;/gi, '’')
    .replace(/&lsquo;/gi, '‘')
    .replace(/&rdquo;/gi, '”')
    .replace(/&ldquo;/gi, '“')
    .replace(/&bull;/gi, '•')
    .replace(/&hellip;/gi, '…')
    .replace(/&middot;/gi, '·')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (match, dec) => {
      try {
        return String.fromCharCode(parseInt(dec, 10));
      } catch (e) {
        return match;
      }
    });
}

function stripHtml(htmlStr: string): string {
  if (!htmlStr) return '';
  return decodeHtmlEntities(htmlStr)
    .replace(/<(?:br|div|p|h[1-6]|li)[\s/]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/<[^>]*$/g, '') // Strip trailing unclosed tag if truncated by ATS
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractPayRate(desc: string, payInfo?: string): string {
  if (payInfo && payInfo !== 'N/A' && payInfo.trim().length > 0) {
    return payInfo.trim();
  }
  const match = desc.match(/(?:Pay\s*Rate|Rates?|Salary\s*Range?)\s*:\s*([^\r\n;]+)/i);
  if (!match) return '';
  const val = stripHtml(match[1]).replace(/[\.]+$/, '').trim();
  if (val.length > 35) return '';
  return val;
}

function extractLocation(loc?: string, state?: string): string {
  if (loc && loc !== 'N/A, Location not specified' && loc !== 'N/A') {
    const cleaned = loc.replace(/[\[\]()]/g, '').trim();
    if (cleaned.length > 0) return cleaned;
  }
  if (state && state !== 'N/A') return state;
  return '';
}

function extractSummary(desc: string): string {
  if (!desc) return '';
  const clean = desc
    .replace(/<(?:br|div|p|h[1-6]|li)[\s/]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  const normalized = clean.replace(
    /([^\r\n])\s+(Job Title|Position Title|Role|Job Location|Location|Pay Rate|Rates?|Salary Range?|Salary|Employment Type|Job Type|Shift|Work Schedule|Travel Required|Travel|Security Clearance|Clearance Required|Clearance Level|Clearance|Citizenship|Workplace Model|Work Model|Years of Experience)\s*:\s*/gi,
    '$1\n$2: '
  );

  const lines = normalized.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  const HEADING_KEYWORDS = /(Overview|Summary|Responsibilities|Duties|Qualifications|Requirements|Skills|Education|Experience|Certifications|Benefits|Offer|Scope|Purpose|Description|About)/i;

  for (const line of lines) {
    const cleanHeader = line.replace(/^[*_#\s]+/, '').replace(/[*_#\s:]+$/, '').trim();
    if (cleanHeader.length < 3) continue;

    // Skip section headings
    const colonIdx = line.indexOf(':');
    const afterColon = colonIdx !== -1 ? line.slice(colonIdx + 1).trim() : '';
    if ((colonIdx !== -1 && afterColon.length === 0) || (colonIdx === -1 && HEADING_KEYWORDS.test(cleanHeader))) {
      continue;
    }

    // Skip metadata lines
    const metaMatch = line.match(/^([A-Za-z0-9\s/&–—\-]{2,40})\s*:\s*(.+)$/);
    if (metaMatch && !/^(Note|Please note|Important)$/i.test(metaMatch[1].trim())) {
      const val = metaMatch[2].trim();
      const sentences = val.split(/(?<=[.!?])\s+/);
      if (sentences.length > 1 && val.length > 40) {
        const potential = sentences.slice(1).join(' ').trim();
        if (potential.length > 25) {
          return potential.length > 180 ? potential.slice(0, 180).trim() + '...' : potential;
        }
      }
      continue;
    }

    const cleanLine = line.replace(/^[•\-\*▪–\d\.\)]\s*/, '').trim();
    if (
      /^(Job Title|Position Title|Role|Title)\b/i.test(line) ||
      cleanLine.length < 25
    ) {
      continue;
    }
    return cleanLine.length > 180 ? cleanLine.slice(0, 180).trim() + '...' : cleanLine;
  }

  return '';
}

export const GET: APIRoute = async () => {
  try {
    // --------------------------------------------------------------------------
    // 1. PRIMARY STRATEGY: Live Ceipal Candidate Portal API (Direct Requisitions)
    // --------------------------------------------------------------------------
    // This directly returns each job's candidateportal `id`.
    // When ANY new job is posted tomorrow in Ceipal, it is fetched live here
    // and its applyUrl points straight to https://candidateportal.ceipal.com/job-details/{id}.
    if (!CANDIDATE_PORTAL_COMPANY_ID) throw new Error("Portal ID not configured");
    const portalResponse = await fetch(CANDIDATE_PORTAL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Origin': 'https://candidateportal.ceipal.com',
        'Referer': 'https://candidateportal.ceipal.com/career-jobs',
      },
      body: JSON.stringify({
        companyId: CANDIDATE_PORTAL_COMPANY_ID,
        first: 0,
        rows: 100, // Retrieves up to 100 live positions in one high-speed call
        sortField: 'JobPosting.id',
        sortOrder: -1, // Newest postings first
      }),
    });

    if (portalResponse.ok) {
      const portalData = await portalResponse.json();
      const records = portalData?.data?.records;
      const totalCount = portalData?.data?.totalRecords || (Array.isArray(records) ? records.length : 0);

      if (Array.isArray(records) && records.length > 0) {
        const jobs: CeipalJob[] = records.map((r: any): CeipalJob => {
          const portalId = r.id;
          const cached = initialCeipalJobs.find((c) => c.id === portalId || (c.jobCode && c.jobCode === r.jobCode));
          
          // ALWAYS prefer cached fullDescription which contains the complete, untruncated description from Ceipal
          const fullDesc = cached?.fullDescription || (r.publicJobDescription ? r.publicJobDescription.replace(/<[a-zA-Z\/][^>\n]*$/gm, '') : '');
          const stateVal = (r.stateName && r.stateName !== 'N/A') ? r.stateName : (cached?.state || '');
          
          const expVal = (r.minExperience && r.minExperience !== 'N/A') ? r.minExperience : (cached?.experience || '');
          const payVal = (r.payRateInfo && r.payRateInfo !== 'N/A') ? r.payRateInfo.trim() : (cached?.payRate || extractPayRate(fullDesc));
          
          return {
            id: portalId,
            jobCode: r.jobCode || (cached?.jobCode || ''),
            title: (r.positionTitle ? r.positionTitle.replace(/^JPC\s*-\s*\d+\s*[-–—:]\s*/i, '').trim() : '') || (cached?.title || ''),
            location: extractLocation(r.location, stateVal) || (cached?.location || ''),
            state: stateVal,
            country: (r.countryName && r.countryName !== 'N/A') ? r.countryName : (cached?.country || ''),
            employmentType: r.jobType || (cached?.employmentType || ''),
            experience: expVal,
            payRate: payVal,
            skills: cached?.skills || [],
            summary: cached?.summary || extractSummary(fullDesc),
            fullDescription: fullDesc,
            postedDate: r.postedOn || (cached?.postedDate || ''),
            // Direct canonical link to this exact requisition in Ceipal:
            applyUrl: `https://candidateportal.ceipal.com/job-details/${portalId}`,
          };
        });

        return new Response(
          JSON.stringify({
            success: true,
            count: totalCount,
            num_pages: Math.ceil(totalCount / 10),
            jobs,
          }),
          {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'public, max-age=900, s-maxage=1800', // 15 mins cache
            },
          }
        );
      }
    }
  } catch (err) {
    console.warn('Using the alternate jobs feed.');
  }

  // --------------------------------------------------------------------------
  // 2. SECONDARY STRATEGY: Ceipal ATS Widget API Fallback with code-to-portal map
  // --------------------------------------------------------------------------
  try {
    if (!CEIPAL_API_KEY || !CEIPAL_CP_ID) throw new Error("ATS not configured");
    const atsResponse = await fetch(
      `https://careerapi.ceipal.com/${CEIPAL_API_KEY}/CareerPortalJobPostings/?page=1`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Referer-Host': 'https://jobsapi.ceipal.com/',
          'Referer': 'https://jobsapi.ceipal.com/APISource/v3/index.html',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: `cp_id=${CEIPAL_CP_ID}`,
      }
    );

    if (atsResponse.ok) {
      const data = await atsResponse.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        const jobs: CeipalJob[] = data.results.map((raw: any): CeipalJob => {
          const desc = stripHtml(raw.public_job_desc || '');
          const code = (raw.job_code || '').trim();
          const portalId = ceipalJobCodeToPortalId[code];
          const directApplyUrl = portalId
            ? `https://candidateportal.ceipal.com/job-details/${portalId}`
            : (raw.apply_job_login || `https://candidateportal.ceipal.com/submit-resume/wnBXqpgx6GIS7DcUrUSC9Kxp7hfuvSNAkWYPXe-Odl0/PQyIYUggnWdV4ut_3CpHn3osOqjfErNC4IFHJThZhoA`);

          return {
            id: raw.id,
            jobCode: raw.job_code || '',
            title: raw.public_job_title || '',
            location: extractLocation(raw.multpile_job_location, raw.state),
            state: raw.state || '',
            country: raw.country || '',
            employmentType: raw.tax_terms || '',
            experience: '',
            payRate: extractPayRate(desc),
            skills: [],
            summary: extractSummary(desc),
            fullDescription: desc,
            postedDate: raw.updated || '',
            applyUrl: directApplyUrl,
          };
        });

        return new Response(
          JSON.stringify({
            success: true,
            count: data.count || jobs.length,
            num_pages: Math.ceil((data.count || jobs.length) / 10),
            jobs,
          }),
          {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'public, max-age=900, s-maxage=1800',
            },
          }
        );
      }
    }
  } catch (err) {
    console.warn('Using the bundled job list.');
  }

  // --------------------------------------------------------------------------
  // 3. TERTIARY FAILSAFE: Initial Dataset (Guarantees zero-blank UI)
  // --------------------------------------------------------------------------
  return new Response(
    JSON.stringify({
      success: true,
      count: initialCeipalJobs.length,
      num_pages: Math.ceil(initialCeipalJobs.length / 10),
      jobs: initialCeipalJobs,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600',
      },
    }
  );
};
