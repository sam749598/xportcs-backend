// src/lib/email.ts
// Nodemailer transporter + email templates

import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: process.env.EMAIL_SECURE === "true",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ── Generic send helper ──────────────────────────────────
export async function sendEmail(options: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}) {
  return transporter.sendMail({
    from: process.env.EMAIL_FROM,
    ...options,
  });
}

// ── Template: New contact message → owner ───────────────
export function contactOwnerTemplate(data: {
  name: string;
  email: string;
  company?: string;
  country?: string;
  phone?: string;
  subject?: string;
  message: string;
}) {
  return `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
      <h2 style="color:#1a1a2e;border-bottom:2px solid #e8b84b;padding-bottom:8px">
        📬 New Contact Message — xportcs
      </h2>
      <table style="width:100%;border-collapse:collapse;margin-top:16px">
        <tr><td style="padding:8px;color:#666;width:120px">Name</td>
            <td style="padding:8px;font-weight:600">${data.name}</td></tr>
        <tr style="background:#f9f9f9">
            <td style="padding:8px;color:#666">Email</td>
            <td style="padding:8px"><a href="mailto:${data.email}">${data.email}</a></td></tr>
        ${data.company ? `<tr><td style="padding:8px;color:#666">Company</td><td style="padding:8px">${data.company}</td></tr>` : ""}
        ${data.country ? `<tr style="background:#f9f9f9"><td style="padding:8px;color:#666">Country</td><td style="padding:8px">${data.country}</td></tr>` : ""}
        ${data.phone ? `<tr><td style="padding:8px;color:#666">Phone</td><td style="padding:8px">${data.phone}</td></tr>` : ""}
        ${data.subject ? `<tr style="background:#f9f9f9"><td style="padding:8px;color:#666">Subject</td><td style="padding:8px">${data.subject}</td></tr>` : ""}
      </table>
      <div style="margin-top:16px;padding:16px;background:#f0f0f0;border-radius:8px">
        <strong>Message:</strong>
        <p style="margin-top:8px;white-space:pre-wrap">${data.message}</p>
      </div>
      <p style="margin-top:24px;color:#999;font-size:12px">
        Sent via xportcs.com contact form
      </p>
    </div>
  `;
}

// ── Template: Auto-reply to contact sender ───────────────
export function contactAutoReplyTemplate(name: string) {
  return `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
      <h2 style="color:#1a1a2e">Thank you for reaching out, ${name}!</h2>
      <p>We have received your message and will get back to you within <strong>24–48 hours</strong>.</p>
      <p>At <strong>Creative Solution (xportcs)</strong>, we are committed to honest and prompt communication with every partner.</p>
      <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
      <p style="color:#666">📍 Shibganj, Rajshahi, Bangladesh</p>
      <p style="color:#666">🌐 <a href="https://xportcs.com">xportcs.com</a></p>
      <p style="margin-top:24px;color:#999;font-size:12px">
        This is an automated response. Please do not reply to this email.
      </p>
    </div>
  `;
}

// ── Template: New RFQ → owner ────────────────────────────
export function rfqOwnerTemplate(data: {
  name: string;
  email: string;
  company?: string;
  country: string;
  phone?: string;
  productName: string;
  quantity?: string;
  targetPrice?: string;
  deliveryPort?: string;
  additionalInfo?: string;
}) {
  return `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
      <h2 style="color:#1a1a2e;border-bottom:2px solid #e8b84b;padding-bottom:8px">
        🚢 New RFQ / Inquiry — xportcs
      </h2>
      <table style="width:100%;border-collapse:collapse;margin-top:16px">
        <tr><td style="padding:8px;color:#666;width:140px">Name</td>
            <td style="padding:8px;font-weight:600">${data.name}</td></tr>
        <tr style="background:#f9f9f9">
            <td style="padding:8px;color:#666">Email</td>
            <td style="padding:8px"><a href="mailto:${data.email}">${data.email}</a></td></tr>
        ${data.company ? `<tr><td style="padding:8px;color:#666">Company</td><td style="padding:8px">${data.company}</td></tr>` : ""}
        <tr style="background:#f9f9f9">
            <td style="padding:8px;color:#666">Country</td>
            <td style="padding:8px">${data.country}</td></tr>
        ${data.phone ? `<tr><td style="padding:8px;color:#666">Phone</td><td style="padding:8px">${data.phone}</td></tr>` : ""}
        <tr style="background:#f4e8c1">
            <td style="padding:8px;color:#666;font-weight:700">Product</td>
            <td style="padding:8px;font-weight:700;font-size:16px">${data.productName}</td></tr>
        ${data.quantity ? `<tr><td style="padding:8px;color:#666">Quantity</td><td style="padding:8px">${data.quantity}</td></tr>` : ""}
        ${data.targetPrice ? `<tr style="background:#f9f9f9"><td style="padding:8px;color:#666">Target Price</td><td style="padding:8px">${data.targetPrice}</td></tr>` : ""}
        ${data.deliveryPort ? `<tr><td style="padding:8px;color:#666">Delivery Port</td><td style="padding:8px">${data.deliveryPort}</td></tr>` : ""}
      </table>
      ${
        data.additionalInfo
          ? `<div style="margin-top:16px;padding:16px;background:#f0f0f0;border-radius:8px">
          <strong>Additional Info:</strong>
          <p style="margin-top:8px;white-space:pre-wrap">${data.additionalInfo}</p>
        </div>`
          : ""
      }
      <p style="margin-top:24px;color:#999;font-size:12px">Sent via xportcs.com inquiry form</p>
    </div>
  `;
}

// ── Template: Auto-reply to RFQ sender ──────────────────
export function rfqAutoReplyTemplate(name: string, productName: string) {
  return `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
      <h2 style="color:#1a1a2e">Your inquiry has been received, ${name}!</h2>
      <p>We have received your request for quotation on <strong>${productName}</strong>.</p>
      <p>Our team will review your requirements and respond with a detailed quotation within <strong>1–2 business days</strong>.</p>
      <p>We appreciate your interest in sourcing from Bangladesh through <strong>Creative Solution (xportcs)</strong>.</p>
      <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
      <p style="color:#666">📍 Shibganj, Rajshahi, Bangladesh</p>
      <p style="color:#666">🌐 <a href="https://xportcs.com">xportcs.com</a></p>
    </div>
  `;
}
