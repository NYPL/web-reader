import AxeBuilder from '@axe-core/playwright';
import { Page, TestInfo } from '@playwright/test';
import suppressionsJson from './a11y-suppressions.json';

// Ordered least-to-most severe so a threshold can be compared with indexOf().
type Impact = 'minor' | 'moderate' | 'serious' | 'critical';

const IMPACT_ORDER: Impact[] = ['minor', 'moderate', 'serious', 'critical'];

// Add suppression entries to playwright/support/a11y-suppressions.json, e.g.:
//   {
//     "ruleId": "color-contrast",
//     "ticket": "SCHOL-123",
//     "expires": "2026-11-01",
//     "reason": "Design system fix tracked in ISW-123",
//     "urlPattern": "/contact"
//   }
interface Suppression {
  ruleId: string; // axe rule ID, e.g. "color-contrast"
  ticket: string; // tracking issue/ticket reference
  expires: string; // ISO date (YYYY-MM-DD); suppression stops applying after this date
  reason?: string; // why this is suppressed, for reviewers
  urlPattern?: string; // optional regex/substring to scope to matching page URLs; omit to suppress everywhere
}

const SUPPRESSIONS: Suppression[] = suppressionsJson as Suppression[];

function isActive(suppression: Suppression): boolean {
  // End-of-day so the expiration date itself is still covered.
  return new Date(`${suppression.expires}T23:59:59`) >= new Date();
}

function matchesUrl(suppression: Suppression, url: string): boolean {
  if (!suppression.urlPattern) return true;
  try {
    return new RegExp(suppression.urlPattern).test(url);
  } catch {
    return url.includes(suppression.urlPattern);
  }
}

function findSuppression(ruleId: string, url: string): Suppression | undefined {
  return SUPPRESSIONS.find(
    (s) => s.ruleId === ruleId && isActive(s) && matchesUrl(s, url)
  );
}

interface CheckA11yOptions {
  tags?: string[]; // WCAG/best-practice rule sets to run; defaults to WCAG 2.1 AA below
  include?: string[]; // scope the scan to these selectors only
  exclude?: string[]; // carve out elements not under the team's control (e.g. 3rd-party widgets)
  disableRules?: string[]; // turn off specific rule IDs entirely; prefer the suppressions file instead
  failOn?: Impact; // minimum impact that fails the test; default "serious"
}

export async function checkA11y(
  page: Page,
  testInfo: TestInfo,
  options: CheckA11yOptions = {}
) {
  const {
    tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
    include,
    exclude,
    disableRules,
    failOn = 'serious',
  } = options;

  let builder = new AxeBuilder({ page }).withTags(tags);
  if (include) include.forEach((sel) => (builder = builder.include(sel)));
  if (exclude) exclude.forEach((sel) => (builder = builder.exclude(sel)));
  if (disableRules) builder = builder.disableRules(disableRules);

  // Runs axe-core against the current page state
  const results = await builder.analyze();

  const pageUrl = page.url();

  // Splits violations covered by an active suppression
  const suppressed: {
    violation: (typeof results.violations)[number];
    suppression: Suppression;
  }[] = [];
  const activeViolations = results.violations.filter((v) => {
    const suppression = findSuppression(v.id, pageUrl);
    if (suppression) {
      suppressed.push({ violation: v, suppression });
      return false;
    }
    return true;
  });

  // Flags suppressions that have expired
  SUPPRESSIONS.filter(
    (s) =>
      !isActive(s) &&
      results.violations.some(
        (v) => v.id === s.ruleId && matchesUrl(s, pageUrl)
      )
  ).forEach((s) => {
    console.warn(
      `Suppression for "${s.ruleId}" (${s.ticket}) expired on ${s.expires}; violation is active again.`
    );
  });

  // Converts failOn to a numeric threshold and keeps violations at or above it.
  const minIndex = IMPACT_ORDER.indexOf(failOn);
  const blocking = activeViolations.filter(
    (v) => IMPACT_ORDER.indexOf(v.impact as Impact) >= minIndex
  );

  // Attach full results to the HTML report even when passing, for visibility.
  await testInfo.attach('axe-results', {
    body: JSON.stringify(
      {
        violations: results.violations,
        suppressed: suppressed.map(({ violation, suppression }) => ({
          ruleId: violation.id,
          ticket: suppression.ticket,
          expires: suppression.expires,
          reason: suppression.reason,
        })),
      },
      null,
      2
    ),
    contentType: 'application/json',
  });

  if (blocking.length) {
    // v.id is the axe rule identifier (e.g. color-contrast, image-alt) — useful for
    // looking up the rule or adding it to the suppressions file.
    const summary = blocking
      .map(
        (v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`
      )
      .join('\n');
    throw new Error(`Accessibility violations found:\n${summary}`);
  }
}
