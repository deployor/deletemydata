export type GdprTemplateId =
  | "erasure_article17"
  | "access_article15"
  | "objection_article21"
  | "rectification_article16";

export type GdprTemplateParams = {
  companyName: string;
  identityEmail: string;
  replyToEmail: string;
  fullName?: string;
  country?: string;
  extraIdentifiers?: string;
};

export type RenderedEmail = {
  subject: string;
  text: string;
};

function commonFooter(p: GdprTemplateParams) {
  const parts: string[] = [];
  parts.push("If you require additional information to verify my identity, please specify what is required.");
  parts.push("\nKind regards,");
  if (p.fullName) parts.push(p.fullName);
  parts.push(p.identityEmail);
  return parts.join("\n");
}

export function renderGdprEmail(templateId: GdprTemplateId, p: GdprTemplateParams): RenderedEmail {
  const header = `Dear ${p.companyName},\n\n`;

  switch (templateId) {
    case "erasure_article17": {
      const subject = `GDPR request: erasure of personal data (Article 17) — ${p.identityEmail}`;
      const body = [
        "I am writing to request the erasure of my personal data under Article 17 GDPR (right to erasure / \"right to be forgotten\").",
        "",
        `Data subject email: ${p.identityEmail}`,
        `Reply-to contact: ${p.replyToEmail}`,
        p.country ? `Country of residence: ${p.country}` : null,
        p.extraIdentifiers ? `Additional identifiers: ${p.extraIdentifiers}` : null,
        "",
        "Please:",
        "1) Confirm whether you process personal data relating to me.",
        "2) Delete/erase any personal data you hold about me across your systems.",
        "3) Instruct your processors/subprocessors (and any third parties you shared my data with) to delete it as well, where applicable.",
        "4) Confirm completion of this request.",
        "",
        commonFooter(p),
      ]
        .filter(Boolean)
        .join("\n");
      return { subject, text: header + body + "\n" };
    }

    case "access_article15": {
      const subject = `GDPR request: access to personal data (Article 15) — ${p.identityEmail}`;
      const body = [
        "I am submitting a request for access to my personal data under Article 15 GDPR.",
        "",
        `Data subject email: ${p.identityEmail}`,
        `Reply-to contact: ${p.replyToEmail}`,
        "",
        "Please provide:",
        "1) Confirmation whether you process personal data about me.",
        "2) A copy of the personal data you hold about me.",
        "3) The purposes of processing, categories of data, and data sources.",
        "4) Recipients / categories of recipients the data has been disclosed to.",
        "5) Retention periods (or criteria used to determine them).",
        "6) Information about any automated decision-making / profiling, if applicable.",
        "",
        commonFooter(p),
      ]
        .filter(Boolean)
        .join("\n");
      return { subject, text: header + body + "\n" };
    }

    case "objection_article21": {
      const subject = `GDPR notice: objection to processing (Article 21) — ${p.identityEmail}`;
      const body = [
        "I object to the processing of my personal data under Article 21 GDPR.",
        "",
        `Data subject email: ${p.identityEmail}`,
        `Reply-to contact: ${p.replyToEmail}`,
        "",
        "If you process my data for direct marketing purposes, please stop such processing immediately.",
        "Please confirm you have complied with this objection.",
        "",
        commonFooter(p),
      ]
        .filter(Boolean)
        .join("\n");
      return { subject, text: header + body + "\n" };
    }

    case "rectification_article16": {
      const subject = `GDPR request: rectification of personal data (Article 16) — ${p.identityEmail}`;
      const body = [
        "I am writing to request rectification of my personal data under Article 16 GDPR.",
        "",
        `Data subject email: ${p.identityEmail}`,
        `Reply-to contact: ${p.replyToEmail}`,
        "",
        "Please let me know what personal data you currently hold and how it can be corrected.",
        "",
        commonFooter(p),
      ]
        .filter(Boolean)
        .join("\n");
      return { subject, text: header + body + "\n" };
    }

    default: {
      const _exhaustive: never = templateId;
      return _exhaustive;
    }
  }
}
