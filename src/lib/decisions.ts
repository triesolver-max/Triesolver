import { GoogleGenAI } from '@google/genai';
import type { DecisionTriageData } from '../db/schema.ts';

function getDecisionsClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY']?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const BRIEF_READINESS_CRITERIA = [
  'Missing key context: unclear business type, goals, or contact context.',
  'Early idea: mentions a business type or broad wish but lacks concrete deliverables or area.',
  'Clear goal with partial details: states business type and primary goal, needs minor scoping.',
  'Ready for immediate proposal: specifies business type, services needed, timeline, and clear problem statement.',
];

export interface TriageBriefInput {
  businessType?: string;
  servicesSelected?: string[];
  preferredPackage?: string;
  mainGoal?: string;
  problemFirst?: string;
  budget?: string;
  addressArea?: string;
  freeTextSummary?: string;
}

export async function runLeadDecisionTriage(payload: TriageBriefInput): Promise<DecisionTriageData> {
  const decisionsAi = getDecisionsClient();

  const serializedPayload = JSON.stringify({
    businessType: payload.businessType ?? '',
    servicesSelected: payload.servicesSelected ?? [],
    preferredPackage: payload.preferredPackage ?? '',
    mainGoal: payload.mainGoal ?? '',
    problemFirst: payload.problemFirst ?? '',
    budget: payload.budget ?? '',
    addressArea: payload.addressArea ?? '',
    notes: payload.freeTextSummary ?? '',
  });

  const result = await decisionsAi.decisions.create({
    model: 'gemini-decision-1',
    input: [
      {
        type: 'text',
        text: `TrieSolver local business client enquiry brief (Silchar, Assam, India):\n${serializedPayload}`,
      },
    ],
    questions: {
      contains_sensitive_credentials: {
        type: 'noul',
        instructions:
          'Does this enquiry text appear to include sensitive login passwords, banking PINs, card numbers, or one-time verification codes (OTPs)?',
        criteria: {
          true_description:
            'Contains an explicit password, PIN, OTP, CVV, or private account credential.',
          false_description:
            'Normal business enquiry details, phone numbers, URLs, or budgets with no passwords or OTPs.',
        },
      },
      founder_routing: {
        type: 'choice',
        instructions:
          'Which TrieSolver founder or team should lead this enquiry based on the requested services and goal?',
        criteria: {
          debodeep:
            'Primarily website development, domain/hosting, local SEO, or Google Business Profile.',
          fahim:
            'Primarily social media management, graphic design, photography/videography, or offline print branding (flex, menus, flyers, cards, signboards).',
          sharuk:
            'Overall growth strategy, digital marketing/ads, pricing guidance, or custom multi-channel consulting.',
          team: 'Combined scope spanning both technical web/GBP and design/social/offline print deliverables.',
        },
      },
      recommended_track: {
        type: 'choice',
        instructions:
          'Which TrieSolver package best matches the client business needs, services, and budget?',
        criteria: {
          track_a_basic:
            'Track A Basic (Rs 999 one-time, 3 mo support): Google Business Profile clean-up and 1 starter graphic.',
          track_a_standard:
            'Track A Standard (Rs 1,999 one-time, 6 mo support): Google profile + 1-page website + 2 designs.',
          track_a_pro:
            'Track A Pro (Rs 3,999 one-time, 1 yr support): Full GBP + local SEO + multi-section site + 4 designs.',
          track_b_local:
            'Track B Basic Local Presence (Rs 1,999 setup + optional Rs 999/mo): Ongoing Google profile care.',
          track_b_growth:
            'Track B Growth (Rs 1,499 setup + Rs 3,999/mo): Monthly social media, GBP updates, and lead growth.',
          track_b_premium:
            'Track B Premium (Rs 14,999 5-page site + Rs 4,999/mo): Full 5-page site + monthly digital marketing.',
          offline_branding:
            'Offline Branding (from Rs 499/design): Flex banners, menus, flyers, visiting cards, or signboards only.',
          custom_quote:
            'Custom Quote: Complex photography/videography shoots, large multi-branch setups, or custom requests.',
        },
      },
      brief_readiness: {
        type: 'score',
        instructions: 'How complete and proposal-ready is this client brief?',
        criteria: BRIEF_READINESS_CRITERIA,
      },
    },
  });

  if (!result.answers) {
    throw new Error('Decisions API did not return answers for this input.');
  }

  const sens = result.answers.contains_sensitive_credentials;
  const routing = result.answers.founder_routing;
  const track = result.answers.recommended_track;
  const readiness = result.answers.brief_readiness;

  const topReadinessKey =
    readiness?.type === 'score'
      ? Object.entries(readiness.probabilities).sort(([, a], [, b]) => b - a)[0]?.[0]
      : undefined;

  return {
    containsSensitiveCredentials: {
      flagged: sens?.type === 'noul' ? sens.noul >= 0.7 : false,
      probability: sens?.type === 'noul' ? Number(sens.noul.toFixed(3)) : 0,
      confidence: sens?.type === 'noul' ? Number(sens.confidence.toFixed(3)) : 0,
    },
    founderRouting: {
      founder: routing?.type === 'choice' ? routing.choice : 'sharuk',
      confidence: routing?.type === 'choice' ? Number(routing.confidence.toFixed(3)) : 0,
      probabilities: routing?.type === 'choice' ? routing.probabilities : {},
    },
    recommendedTrack: {
      trackId: track?.type === 'choice' ? track.choice : 'track_a_standard',
      confidence: track?.type === 'choice' ? Number(track.confidence.toFixed(3)) : 0,
      probabilities: track?.type === 'choice' ? track.probabilities : {},
    },
    briefReadiness: {
      score: readiness?.type === 'score' ? Number(readiness.score.toFixed(2)) : 0,
      normalized:
        readiness?.type === 'score'
          ? Number((readiness.score / (BRIEF_READINESS_CRITERIA.length - 1)).toFixed(3))
          : 0,
      levelLabel:
        readiness?.type === 'score' && topReadinessKey
          ? (readiness.legend[topReadinessKey] ?? BRIEF_READINESS_CRITERIA[0])
          : BRIEF_READINESS_CRITERIA[0],
      confidence: readiness?.type === 'score' ? Number(readiness.confidence.toFixed(3)) : 0,
    },
    scoredAt: new Date().toISOString(),
  };
}
