import nodemailer from "nodemailer";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function POST(req: Request) {
  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const first = String(data.first ?? "").trim().slice(0, 100);
  const last = String(data.last ?? "").trim().slice(0, 100);
  const email = String(data.email ?? "").trim().slice(0, 200);
  const message = String(data.message ?? "").trim().slice(0, 5000);

  if (!first || !last || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Please fill in all fields correctly." }, { status: 400 });
  }

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    return Response.json({ error: "Email service is not configured." }, { status: 500 });
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  try {
    await transporter.sendMail({
      from: `"Sevafit Website" <${user}>`,
      to: process.env.CONTACT_TO || user,
      replyTo: `"${first} ${last}" <${email}>`,
      subject: `Website enquiry from ${first} ${last}`,
      text: `${message}\n\n— ${first} ${last}\n${email}`,
      html: `<p>${esc(message).replace(/\n/g, "<br>")}</p><hr><p><b>${esc(first)} ${esc(last)}</b><br>${esc(email)}</p>`,
    });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Contact mail failed:", err);
    return Response.json({ error: "Could not send your message. Please try again." }, { status: 500 });
  }
}
