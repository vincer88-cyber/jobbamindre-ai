// Skickar ett automatiskt tackmejl till den som fyller i intresseformuläret.
// Netlify kör den här funktionen av sig själv varje gång ett formulär skickas in.
// Kräver miljövariabeln RESEND_API_KEY i Netlify.

const FROM = "Vince på jobbamindre.ai <info@jobbamindre.ai>";
const REPLY_TO = "info@jobbamindre.ai";

const texts = {
  intresse: {
    subject: "Tack för din intresseanmälan – jobbamindre.ai",
    greeting: (name) => (name ? `Hej ${name}!` : "Hej!"),
    body: [
      "Tack för din intresseanmälan till jobbamindre.ai.",
      "Vi har tagit emot dina uppgifter och hör av oss så snart vi kan, oftast inom 1–2 arbetsdagar, för att boka ett kort, gratis samtal.",
      "Har du frågor redan nu? Svara bara på det här mejlet.",
    ],
    signoff: "Vänliga hälsningar,<br>Vince<br>jobbamindre.ai",
    signoffText: "Vänliga hälsningar,\nVince\njobbamindre.ai",
    site: "https://jobbamindre.ai",
  },
  interest: {
    subject: "Thank you for registering your interest – worklessai.agency",
    greeting: (name) => (name ? `Hi ${name}!` : "Hi!"),
    body: [
      "Thank you for registering your interest with worklessai.agency.",
      "We have received your details and will get back to you as soon as possible, usually within 1–2 working days, to book a short, free call.",
      "Any questions in the meantime? Just reply to this email.",
    ],
    signoff: "Best regards,<br>Vince<br>worklessai.agency",
    signoffText: "Best regards,\nVince\nworklessai.agency",
    site: "https://worklessai.agency",
  },
};

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

exports.handler = async (event) => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log("RESEND_API_KEY saknas – inget tackmejl skickat.");
    return { statusCode: 200, body: "no api key" };
  }

  const { payload } = JSON.parse(event.body || "{}");
  const formName = payload && payload.form_name;
  const data = (payload && payload.data) || {};
  const t = texts[formName];
  const to = (data.epost || data.email || "").trim();

  if (!t || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    console.log("Hoppar över: okänt formulär eller ogiltig e-post", formName);
    return { statusCode: 200, body: "skipped" };
  }

  const firstName = String(data.namn || "").trim().split(/\s+/)[0] || "";
  const greeting = t.greeting(escapeHtml(firstName));

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#0B2A30;max-width:560px">
<p>${greeting}</p>
${t.body.map((p) => `<p>${p}</p>`).join("\n")}
<p>${t.signoff}</p>
<p style="font-size:13px;color:#5C7175"><a href="${t.site}" style="color:#0A7FA0">${t.site.replace("https://", "")}</a></p>
</div>`;
  const text = [t.greeting(firstName), "", ...t.body.flatMap((p) => [p, ""]), t.signoffText, t.site].join("\n");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, subject: t.subject, html, text }),
  });

  if (!res.ok) {
    console.log("Resend-fel", res.status, await res.text());
  }
  return { statusCode: 200, body: "ok" };
};
