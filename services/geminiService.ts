import { AnalysisResult } from "../types";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// ===== Pattern Definitions =====
const DECISION_KEYWORDS = [
  "decided", "agreed", "approved", "finalized", "confirmed", "concluded",
  "go with", "go ahead", "proceed with", "let's do", "locked in", "set to",
  "target", "launch date", "go-live", "signed off", "ratified", "consensus",
  "we will use", "we'll use", "final decision", "moving forward with",
  "chose", "selected", "picked", "opted for", "determined", "resolved",
  "we'll go", "settled on", "committed to", "plan is to", "strategy is",
  "we're going with", "decision is", "ruling", "vote", "unanimously",
  "endorsed", "sanctioned", "authorized", "cleared", "greenlit"
];

const ACTION_KEYWORDS = [
  "need to", "needs to", "will do", "should do", "must", "shall",
  "follow up", "take care", "handle", "complete", "finish", "update",
  "prepare", "create", "send", "review", "check", "submit", "deliver",
  "write", "draft", "schedule", "arrange", "set up", "coordinate",
  "can you", "could you", "action item", "assigned to", "responsible for",
  "deadline", "due by", "by end of", "by next", "i'll", "i will",
  "i need to", "i can", "take ownership", "look into", "investigate",
  "reach out", "contact", "email", "call", "organize", "plan",
  "implement", "deploy", "fix", "resolve", "test", "verify",
  "document", "report", "compile", "gather", "collect", "present",
  "i'm going to", "let me", "i'll take", "my task", "i'll handle",
  "please", "make sure", "ensure", "confirm with", "get back to"
];

const BLOCKER_KEYWORDS = [
  "blocker", "blocked", "blocking", "obstacle", "impediment",
  "waiting on", "waiting for", "pending", "dependency", "depends on",
  "risk", "concern", "issue", "problem", "challenge", "delay",
  "hold up", "can't proceed", "cannot proceed", "not yet", "haven't received",
  "not approved", "not completed", "at risk", "critical", "urgent", "escalat",
  "bottleneck", "stuck", "stalled", "held up", "showstopper", "constraint",
  "limitation", "gap", "shortage", "missing", "unavailable", "broken",
  "failing", "failed", "outage", "downtime", "regression", "bug",
  "unclear", "ambiguous", "unresolved", "no response", "overdue",
  "overloaded", "under-resourced", "insufficient"
];

const COMMON_NON_NAMES = new Set([
  "The", "This", "That", "What", "When", "Where", "Who", "How", "Yes", "No",
  "Sure", "Great", "Good", "Thanks", "Perfect", "Okay", "Also", "Already",
  "Currently", "Here", "There", "Let", "But", "And", "For", "Not", "Our",
  "Any", "All", "One", "Two", "We", "So", "Now", "Well", "Just", "Still",
  "Then", "Next", "Last", "First", "Each", "Both", "Some", "May", "Can",
  "Right", "Sounds", "Agreed", "Absolutely", "Maybe", "However", "Alright",
  "Speaker", "Action", "Item", "Meeting", "Project", "Task", "Team",
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "January", "February", "March", "April", "June", "July", "August",
  "September", "October", "November", "December", "Please", "Would",
  "Could", "Should", "Might", "With", "From", "About", "After", "Before",
  "During", "Until", "Since", "Because", "While", "Although", "Though",
  "Despite", "Without", "Beyond", "Against", "Between", "Among", "Around",
  "Across", "Along", "Throughout", "Regarding", "Concerning", "Considering"
]);

// ===== Helper Functions =====

/**
 * Split text into meaningful sentences. Handles multiple formats:
 * bullet points, numbered lists, paragraph text, chat-like messages.
 */
function splitSentences(text: string): string[] {
  // Normalize line endings
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  const results: string[] = [];

  // Split on sentence-ending punctuation AND newlines (to handle bullet/list formats)
  const chunks = normalized.split(/(?<=[.!?])\s+|\n+/);

  for (const chunk of chunks) {
    const trimmed = chunk
      .replace(/^[\s•\-\*\d]+[.):\s]*/g, "") // strip bullet/list prefixes
      .trim();

    if (trimmed.length > 8) {
      results.push(trimmed);
    }
  }

  return results;
}

function matchesKeywords(text: string, keywords: string[]): number {
  const lower = text.toLowerCase();
  return keywords.filter(k => lower.includes(k)).length;
}

/**
 * Extract speaker names from various transcript formats:
 *   - [Speaker 1 - Alice]: ...
 *   - Alice: ...
 *   - [Alice]: ...
 *   - ALICE: ...
 */
function extractSpeakerNames(text: string): string[] {
  const names = new Set<string>();
  const lines = text.split("\n");
  for (const line of lines) {
    // Match [Speaker X - Name] or [Name]
    const bracketMatch = line.match(/\[(?:Speaker\s*\d*\s*[-–—]?\s*)?([^\]]+)\]/i);
    if (bracketMatch) {
      const name = bracketMatch[1].trim().replace(/^Speaker\s*\d*\s*[-–—]\s*/i, "");
      if (name.length > 1 && !COMMON_NON_NAMES.has(name) && !/^\d+$/.test(name)) {
        names.add(name);
      }
    }

    // Match "Name:" at the start of a line (e.g. "Alice: ...")
    const colonMatch = line.match(/^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s*:/);
    if (colonMatch) {
      const name = colonMatch[1].trim();
      if (name.length > 1 && !COMMON_NON_NAMES.has(name)) {
        names.add(name);
      }
    }

    // Match "ALL CAPS NAME:" (e.g. "ALICE:")
    const capsMatch = line.match(/^([A-Z]{2,}(?:\s+[A-Z]{2,})?)\s*:/);
    if (capsMatch) {
      const raw = capsMatch[1].trim();
      const name = raw.charAt(0) + raw.slice(1).toLowerCase();
      if (name.length > 1 && !COMMON_NON_NAMES.has(name)) {
        names.add(name);
      }
    }
  }
  return Array.from(names);
}

function findOwner(sentence: string, speakers: string[]): string {
  for (const speaker of speakers) {
    const firstName = speaker.split(" ")[0];
    if (sentence.includes(firstName) || sentence.includes(speaker)) {
      return speaker;
    }
  }
  // Try to find any capitalized name in the sentence
  const nameMatch = sentence.match(/([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]+)?)/g);
  if (nameMatch) {
    for (const name of nameMatch) {
      if (!COMMON_NON_NAMES.has(name) && !COMMON_NON_NAMES.has(name.split(" ")[0])) {
        return name;
      }
    }
  }
  return "Unknown";
}

function findDate(sentence: string): string {
  const datePatterns = [
    /(\d{4}-\d{2}-\d{2})/,
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/,
    /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?)/i,
    /(the\s+\d{1,2}(?:st|nd|rd|th))/i,
    /(next\s+(?:week|month|monday|tuesday|wednesday|thursday|friday))/i,
    /(end\s+of\s+(?:this\s+)?(?:week|month|quarter|year|sprint))/i,
    /(by\s+(?:tomorrow|tonight|EOD|COB|end\s+of\s+(?:day|business|week)))/i,
    /(this\s+(?:monday|tuesday|wednesday|thursday|friday|weekend))/i,
    /(within\s+\d+\s+(?:days?|weeks?|months?))/i,
    /(\d+\s+(?:days?|weeks?|months?)\s+from\s+now)/i,
  ];
  for (const p of datePatterns) {
    const m = sentence.match(p);
    if (m) return m[1];
  }
  return "TBD";
}

/**
 * Calculate confidence based on keyword matches, context richness,
 * and specificity of the extracted item.
 */
function calcConfidence(
  keywordHits: number,
  hasOwner: boolean,
  hasDate: boolean,
  sentenceLength: number
): number {
  let score = 40;

  // More keyword hits → higher confidence
  score += Math.min(keywordHits * 12, 36);

  // Owner and date specificity boost
  if (hasOwner) score += 10;
  if (hasDate) score += 8;

  // Longer, more detailed sentences are more reliable
  if (sentenceLength > 100) score += 5;
  if (sentenceLength > 200) score += 3;

  // Short vague sentences get a penalty
  if (sentenceLength < 30) score -= 8;

  return Math.min(98, Math.max(25, score));
}

function findSpeakerOfSentence(sentence: string, text: string, speakers: string[]): string {
  const lines = text.split("\n");
  // Use a reasonable prefix to match location in transcript
  const searchStr = sentence.substring(0, Math.min(30, sentence.length));
  for (const line of lines) {
    if (line.includes(searchStr)) {
      for (const speaker of speakers) {
        const firstName = speaker.split(" ")[0];
        if (line.includes(speaker) || line.includes(firstName)) return speaker;
      }
    }
  }
  return "";
}

/**
 * Generate a human-readable summary from the analysis results.
 */
function buildSummary(
  transcript: string,
  speakers: string[],
  decisions: AnalysisResult["decisions"],
  actionItems: AnalysisResult["actionItems"],
  blockers: AnalysisResult["blockers"]
): string {
  const parts: string[] = [];

  // Mention participants
  if (speakers.length > 0) {
    parts.push(`Participants identified: ${speakers.join(", ")}.`);
  }

  // Build an overall topic hint from the first ~200 chars
  const previewText = transcript.substring(0, 300).replace(/\[.*?\]/g, "").replace(/\n/g, " ").trim();
  if (previewText.length > 20) {
    const topicSnippet = previewText.length > 120 ? previewText.substring(0, 120) + "..." : previewText;
    parts.push(`Meeting context: "${topicSnippet}"`);
  }

  if (decisions.length > 0) {
    parts.push(`${decisions.length} decision(s) were identified.`);
  }
  if (actionItems.length > 0) {
    parts.push(`${actionItems.length} action item(s) were extracted with assigned owners and deadlines.`);
  }
  if (blockers.length > 0) {
    parts.push(`${blockers.length} risk(s)/blocker(s) were flagged for attention.`);
  }

  // Avg confidence
  const allConfidences = [
    ...decisions.map(d => d.confidence),
    ...actionItems.map(a => a.confidence),
  ];
  if (allConfidences.length > 0) {
    const avg = Math.round(allConfidences.reduce((a, b) => a + b, 0) / allConfidences.length);
    parts.push(`Overall extraction confidence: ${avg}%.`);
  }

  if (parts.length === 0) {
    parts.push(
      "The transcript was analyzed but no structured decisions, action items, or blockers were clearly identified. The file may not contain meeting-style content. Consider uploading a meeting transcript with clear discussions."
    );
  }

  return parts.join(" ");
}


// ===== Main Analysis Functions =====

export const transcribeAudio = async (_fileBase64: string, _mimeType: string): Promise<string> => {
  await delay(1500);
  throw new Error(
    "Audio transcription requires an AI service. Please upload a .txt transcript file instead."
  );
};

export const analyzeMeetingTranscript = async (transcript: string): Promise<AnalysisResult> => {
  await delay(1200);

  if (!transcript || transcript.trim().length < 10) {
    return {
      summary: "The provided transcript is too short or empty to analyze. Please upload a file with more content.",
      decisions: [],
      actionItems: [],
      blockers: [],
    };
  }

  const sentences = splitSentences(transcript);
  const speakers = extractSpeakerNames(transcript);

  const decisions: AnalysisResult["decisions"] = [];
  const actionItems: AnalysisResult["actionItems"] = [];
  const blockers: AnalysisResult["blockers"] = [];

  for (const sentence of sentences) {
    const decisionHits = matchesKeywords(sentence, DECISION_KEYWORDS);
    const actionHits = matchesKeywords(sentence, ACTION_KEYWORDS);
    const blockerHits = matchesKeywords(sentence, BLOCKER_KEYWORDS);

    // --- Extract Decisions ---
    if (decisionHits > 0 && decisionHits >= actionHits && decisionHits >= blockerHits) {
      let text = sentence
        .replace(/^\[.*?\]\s*:?\s*/, "")
        .replace(/^[A-Z][a-z]+\s*:\s*/, "")
        .trim();
      if (text.length > 12) {
        decisions.push({
          text,
          confidence: calcConfidence(decisionHits, false, false, text.length),
        });
      }
    }

    // --- Extract Action Items ---
    if (actionHits > 0 && actionHits >= blockerHits) {
      let taskText = sentence
        .replace(/^\[.*?\]\s*:?\s*/, "")
        .replace(/^[A-Z][a-z]+\s*:\s*/, "")
        .trim();
      if (taskText.length > 8) {
        const speaker = findSpeakerOfSentence(sentence, transcript, speakers);
        const mentionedOwner = findOwner(sentence, speakers);

        // Determine who owns this action
        const selfAction = /\b(I'?ll|I\s+will|I\s+can|I\s+need\s+to|I'm\s+going\s+to|Let\s+me)\b/i.test(sentence);
        const owner = selfAction && speaker
          ? speaker
          : mentionedOwner !== "Unknown"
            ? mentionedOwner
            : speaker || "Unknown";

        const dueDate = findDate(sentence);
        const confidence = calcConfidence(actionHits, owner !== "Unknown", dueDate !== "TBD", taskText.length);
        const reason = confidence < 70
          ? "This item was inferred from context. Owner or deadline may not have been explicitly stated."
          : undefined;

        actionItems.push({ task: taskText, owner, dueDate, confidence, reason });
      }
    }

    // --- Extract Blockers ---
    if (blockerHits > 0 && blockerHits > actionHits) {
      let desc = sentence
        .replace(/^\[.*?\]\s*:?\s*/, "")
        .replace(/^[A-Z][a-z]+\s*:\s*/, "")
        .trim();
      if (desc.length > 8) {
        blockers.push({
          description: desc,
          confidence: calcConfidence(blockerHits, false, false, desc.length),
        });
      }
    }
  }

  // --- If no structured items found, try harder with looser matching ---
  if (decisions.length === 0 && actionItems.length === 0 && blockers.length === 0) {
    // Attempt to extract any sentence that looks like it contains actionable content
    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();

      // Look for any sentence with a verb + person pattern
      if (/\b(will|shall|should|must|going to|plan to|intend to|need)\b/i.test(lower) && sentence.length > 15) {
        const taskText = sentence
          .replace(/^\[.*?\]\s*:?\s*/, "")
          .replace(/^[A-Z][a-z]+\s*:\s*/, "")
          .trim();
        const speaker = findSpeakerOfSentence(sentence, transcript, speakers);
        const owner = findOwner(sentence, speakers);
        actionItems.push({
          task: taskText,
          owner: owner !== "Unknown" ? owner : speaker || "Unknown",
          dueDate: findDate(sentence),
          confidence: 40, // Low confidence for loose matches
          reason: "This item was loosely inferred. No strong action keywords were found.",
        });
      }

      // Look for any sentence mentioning problems
      if (/\b(problem|issue|difficult|hard|can't|cannot|won't|struggling|unclear)\b/i.test(lower) && sentence.length > 15) {
        const desc = sentence
          .replace(/^\[.*?\]\s*:?\s*/, "")
          .replace(/^[A-Z][a-z]+\s*:\s*/, "")
          .trim();
        blockers.push({
          description: desc,
          confidence: 35,
        });
      }
    }
  }

  const uniqueDecisions = dedup(decisions, d => d.text);
  const uniqueActions = dedup(actionItems, a => a.task);
  const uniqueBlockers = dedup(blockers, b => b.description);

  const summary = buildSummary(transcript, speakers, uniqueDecisions, uniqueActions, uniqueBlockers);

  return {
    summary,
    decisions: uniqueDecisions,
    actionItems: uniqueActions,
    blockers: uniqueBlockers,
  };
};

function dedup<T>(items: T[], keyFn: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter(item => {
    const key = keyFn(item).toLowerCase().substring(0, 50);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
