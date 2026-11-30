import { NoticeParser } from "./core.ts";
import type { ParsedLead } from "./core.ts";

export class MacombCountyParser extends NoticeParser {
  public countyIdentifier = "MI_MACOMB";

  public parse(text: string, source: string = "Automated Intake"): ParsedLead {
    const cleanText = this.cleanText(text);

    let ownerName = "Unknown Owner";
    let propertyAddress = "Unknown Address";
    let city = "";
    let zip = "";
    let saleDateStr = undefined;
    let needsAddressMatch = false;

    // Heuristic 1: Sale Date
    const dateMatch = cleanText.match(/(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}/i);
    if (dateMatch) {
      saleDateStr = new Date(dateMatch[0]).toISOString();
    }

    // Heuristic 2: Owner Name
    // Terminators must be whole words/delimiters: bare "an"/"to" alternatives
    // matched INSIDE names (lazy capture stopped at the "an" in "Jane",
    // returning "J").
    const mortgagorMatch = cleanText.match(/(?:made by|mortgagor\(s\),|mortgagor:)\s+([A-Za-z][A-Za-z\s]*?)(?:,|\s+to\s+|\s+husband\b|\s+wife\b|\s+an\s+|\s+a single\b)/i);
    if (mortgagorMatch && mortgagorMatch[1]) {
      ownerName = mortgagorMatch[1].trim();
    }

    // Heuristic 3: Property Address vs Legal Description
    // Structured capture (street / city / zip as separate groups). The old
    // greedy trailing class ate the rest of the sentence, and its unanchored
    // lazy city split returned a single letter ("S" for "Sterling Heights");
    // the unbounded suffix alternation also matched "Pl" inside "Pleasant",
    // misclassifying legal descriptions as street addresses.
    const addressMatch = cleanText.match(/(\d+\s+[A-Za-z][A-Za-z0-9\s]*?\s(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Court|Ct|Lane|Ln|Trail|Way|Place|Pl)\b\.?)(?:\s*,\s*([A-Za-z][A-Za-z\s]*?)(?=\s*(?:,\s*MI\b|\d{5}\b|$)))?(?:\s*,\s*MI)?\s*(\d{5})?\b/i);

    if (addressMatch) {
      propertyAddress = addressMatch[0].trim();
      if (addressMatch[2]) city = addressMatch[2].trim();
      if (addressMatch[3]) zip = addressMatch[3].trim();
    } else {
      const legalDescMatch = cleanText.match(/(?:Lot|Parcel|Block)\s+[A-Za-z0-9\s,]+/i);
      if (legalDescMatch) {
        propertyAddress = legalDescMatch[0].trim();
        needsAddressMatch = true;
      }
    }

    return {
      ownerName,
      propertyAddress,
      city,
      zip,
      saleDate: saleDateStr,
      rawNoticeText: text,
      source,
      needsAddressMatch
    };
  }
}
