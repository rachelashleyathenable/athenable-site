import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getResend, NOTIFY_FROM, NOTIFY_TO } from "@/lib/resend";

type SignupBody = {
  name?: string;
  company?: string;
  email?: string;
};

// Demande de compte "Athenable pour entreprise" (MedTech Innovation Suite),
// cf. page /entreprise/creer-un-compte. Athenable crée le compte manuellement
// après l'appel Calendly et le paiement — ce endpoint se contente d'enregistrer
// la demande et de notifier l'équipe.
export async function POST(request: Request) {
  const body = (await request.json()) as SignupBody;
  const { name, company, email } = body;

  if (!name || !company || !email || !email.includes("@")) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  await sql`
    insert into medtech_signup_requests (name, company, email)
    values (${name}, ${company}, ${email})
  `;

  if (NOTIFY_TO) {
    await getResend().emails.send({
      from: NOTIFY_FROM,
      to: NOTIFY_TO,
      subject: `Nouvelle demande MedTech Innovation Suite — ${company}`,
      text: `${name} (${email})\nEntreprise : ${company}`,
    });
  }

  return NextResponse.json({ ok: true });
}
