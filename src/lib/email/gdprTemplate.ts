import { renderGdprEmail } from "@/lib/email/templates";

export function buildGdprEmail(params: {
  companyName: string;
  fromEmail: string;
  identityEmail: string;
}) {
  return renderGdprEmail("erasure_article17", {
    companyName: params.companyName,
    identityEmail: params.identityEmail,
    replyToEmail: params.fromEmail,
  });
}
