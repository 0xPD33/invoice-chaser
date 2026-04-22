import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const OUT_DIR = join(process.cwd(), "public", "examples");

type Manifest = {
  filename: string;
  label: string;
  badge?: string;
  expected_extraction: Record<string, unknown>;
};

const saasStyles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#0f172a",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 32,
  },
  brand: { fontSize: 18, fontWeight: 700, color: "#0f172a" },
  brandSub: { color: "#64748b", marginTop: 2, fontSize: 9 },
  meta: { textAlign: "right" },
  metaLabel: { color: "#64748b", fontSize: 9 },
  metaValue: { fontWeight: 700, fontSize: 11, marginTop: 1 },
  parties: { flexDirection: "row", marginBottom: 28 },
  partyCol: { flex: 1, paddingRight: 20 },
  partyLabel: {
    color: "#64748b",
    fontSize: 8,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  partyName: { fontWeight: 700, fontSize: 11 },
  partyLine: { color: "#334155", marginTop: 1, fontSize: 9 },
  table: {
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    marginBottom: 16,
  },
  thead: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  tr: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  cellDesc: { flex: 4, fontSize: 9 },
  cellQty: { flex: 1, textAlign: "right", fontSize: 9 },
  cellRate: { flex: 1.4, textAlign: "right", fontSize: 9 },
  cellAmt: { flex: 1.4, textAlign: "right", fontSize: 9 },
  thLabel: {
    color: "#64748b",
    fontSize: 8,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  totals: { alignSelf: "flex-end", width: 220 },
  totalsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  totalsLabel: { color: "#64748b", fontSize: 10 },
  totalsValue: { fontSize: 10 },
  grandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: "#0f172a",
  },
  grandLabel: { fontSize: 11, fontWeight: 700 },
  grandValue: { fontSize: 13, fontWeight: 700 },
  footer: {
    marginTop: 32,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
  },
  footerLabel: {
    color: "#64748b",
    fontSize: 8,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  footerText: { fontSize: 9, color: "#334155", lineHeight: 1.5 },
});

function ModernSaasInvoice() {
  return (
    <Document>
      <Page size="A4" style={saasStyles.page}>
        <View style={saasStyles.header}>
          <View>
            <Text style={saasStyles.brand}>Northwind Studio</Text>
            <Text style={saasStyles.brandSub}>
              Brand & product design, Brooklyn NY
            </Text>
          </View>
          <View style={saasStyles.meta}>
            <Text style={saasStyles.metaLabel}>Invoice</Text>
            <Text style={saasStyles.metaValue}>INV-2026-00847</Text>
            <Text style={[saasStyles.metaLabel, { marginTop: 8 }]}>
              Issued
            </Text>
            <Text style={saasStyles.metaValue}>February 18, 2026</Text>
            <Text style={[saasStyles.metaLabel, { marginTop: 8 }]}>Due</Text>
            <Text style={saasStyles.metaValue}>March 20, 2026</Text>
          </View>
        </View>

        <View style={saasStyles.parties}>
          <View style={saasStyles.partyCol}>
            <Text style={saasStyles.partyLabel}>From</Text>
            <Text style={saasStyles.partyName}>Northwind Studio LLC</Text>
            <Text style={saasStyles.partyLine}>
              68 Jay Street, Suite 312
            </Text>
            <Text style={saasStyles.partyLine}>Brooklyn, NY 11201</Text>
            <Text style={saasStyles.partyLine}>billing@northwind.studio</Text>
            <Text style={saasStyles.partyLine}>EIN 84-2914703</Text>
          </View>
          <View style={saasStyles.partyCol}>
            <Text style={saasStyles.partyLabel}>Bill to</Text>
            <Text style={saasStyles.partyName}>Helio Robotics, Inc.</Text>
            <Text style={saasStyles.partyLine}>1450 Folsom Street, 4F</Text>
            <Text style={saasStyles.partyLine}>San Francisco, CA 94103</Text>
          </View>
        </View>

        <View style={saasStyles.table}>
          <View style={saasStyles.thead}>
            <Text style={[saasStyles.cellDesc, saasStyles.thLabel]}>
              Description
            </Text>
            <Text style={[saasStyles.cellQty, saasStyles.thLabel]}>Qty</Text>
            <Text style={[saasStyles.cellRate, saasStyles.thLabel]}>Rate</Text>
            <Text style={[saasStyles.cellAmt, saasStyles.thLabel]}>Amount</Text>
          </View>
          <View style={saasStyles.tr}>
            <Text style={saasStyles.cellDesc}>
              Sprint 14 — product onboarding redesign
            </Text>
            <Text style={saasStyles.cellQty}>40</Text>
            <Text style={saasStyles.cellRate}>$165.00</Text>
            <Text style={saasStyles.cellAmt}>$6,600.00</Text>
          </View>
          <View style={saasStyles.tr}>
            <Text style={saasStyles.cellDesc}>
              Marketing site landing pages (3)
            </Text>
            <Text style={saasStyles.cellQty}>1</Text>
            <Text style={saasStyles.cellRate}>$3,200.00</Text>
            <Text style={saasStyles.cellAmt}>$3,200.00</Text>
          </View>
          <View style={saasStyles.tr}>
            <Text style={saasStyles.cellDesc}>
              Component library upkeep (Feb retainer)
            </Text>
            <Text style={saasStyles.cellQty}>1</Text>
            <Text style={saasStyles.cellRate}>$1,200.00</Text>
            <Text style={saasStyles.cellAmt}>$1,200.00</Text>
          </View>
        </View>

        <View style={saasStyles.totals}>
          <View style={saasStyles.totalsRow}>
            <Text style={saasStyles.totalsLabel}>Subtotal</Text>
            <Text style={saasStyles.totalsValue}>$11,000.00</Text>
          </View>
          <View style={saasStyles.totalsRow}>
            <Text style={saasStyles.totalsLabel}>Tax</Text>
            <Text style={saasStyles.totalsValue}>$0.00</Text>
          </View>
          <View style={saasStyles.grandRow}>
            <Text style={saasStyles.grandLabel}>Total due (USD)</Text>
            <Text style={saasStyles.grandValue}>$11,000.00</Text>
          </View>
        </View>

        <View style={saasStyles.footer}>
          <Text style={saasStyles.footerLabel}>Payment</Text>
          <Text style={saasStyles.footerText}>
            Net 30. Pay via ACH (routing 026013576, account 4839572019, name
            Northwind Studio LLC) or by Stripe link sent separately. Reference
            invoice number INV-2026-00847 on transfer.
          </Text>
          <Text style={[saasStyles.footerLabel, { marginTop: 12 }]}>Notes</Text>
          <Text style={saasStyles.footerText}>
            Thanks for the work this sprint. Questions? Reply to this email or
            ping me directly at sam@northwind.studio.
          </Text>
        </View>
      </Page>
    </Document>
  );
}

const disputeStyles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  vendor: { fontSize: 14, fontWeight: 700 },
  vendorSub: { fontSize: 9, color: "#555", marginTop: 2 },
  invoiceTitle: { fontSize: 22, fontWeight: 700, letterSpacing: 2 },
  block: { marginBottom: 14 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  label: { color: "#555", fontSize: 9 },
  value: { fontSize: 10 },
  divider: { height: 1, backgroundColor: "#1a1a1a", marginVertical: 8 },
  th: {
    flexDirection: "row",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
  },
  td: {
    flexDirection: "row",
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: "#bbb",
  },
  c1: { flex: 5, fontSize: 9 },
  c2: { flex: 1, fontSize: 9, textAlign: "right" },
  c3: { flex: 1.5, fontSize: 9, textAlign: "right" },
  c4: { flex: 1.5, fontSize: 9, textAlign: "right" },
  thText: { fontWeight: 700, fontSize: 9 },
  partial: { color: "#a83232", fontWeight: 700 },
  notes: {
    marginTop: 16,
    padding: 10,
    backgroundColor: "#fff7ed",
    borderLeftWidth: 3,
    borderLeftColor: "#ea580c",
    fontSize: 9,
    lineHeight: 1.5,
  },
});

function DisputedInvoice() {
  return (
    <Document>
      <Page size="A4" style={disputeStyles.page}>
        <View style={disputeStyles.topBar}>
          <View>
            <Text style={disputeStyles.vendor}>Cascade Consulting Group</Text>
            <Text style={disputeStyles.vendorSub}>
              Strategy & operations advisory
            </Text>
            <Text style={disputeStyles.vendorSub}>
              22 Yarra Street, Level 3, Melbourne VIC 3000, Australia
            </Text>
            <Text style={disputeStyles.vendorSub}>
              accounts@cascade-consulting.com.au — ABN 47 219 308 442
            </Text>
          </View>
          <View>
            <Text style={disputeStyles.invoiceTitle}>INVOICE</Text>
            <Text style={[disputeStyles.label, { textAlign: "right", marginTop: 6 }]}>
              # CCG-2025-0418
            </Text>
          </View>
        </View>

        <View style={disputeStyles.block}>
          <View style={disputeStyles.row}>
            <View>
              <Text style={disputeStyles.label}>Bill to</Text>
              <Text style={[disputeStyles.value, { fontWeight: 700, marginTop: 2 }]}>
                Meridian Logistics Pty Ltd
              </Text>
              <Text style={disputeStyles.value}>
                Attn: Accounts Payable
              </Text>
              <Text style={disputeStyles.value}>
                14 Lonsdale Street, Melbourne VIC 3000
              </Text>
            </View>
            <View>
              <View style={disputeStyles.row}>
                <Text style={[disputeStyles.label, { marginRight: 12 }]}>
                  Issued:
                </Text>
                <Text style={disputeStyles.value}>04 Nov 2025</Text>
              </View>
              <View style={[disputeStyles.row, { marginTop: 4 }]}>
                <Text style={[disputeStyles.label, { marginRight: 12 }]}>
                  Due:
                </Text>
                <Text style={disputeStyles.value}>04 Dec 2025</Text>
              </View>
              <View style={[disputeStyles.row, { marginTop: 4 }]}>
                <Text style={[disputeStyles.label, { marginRight: 12 }]}>
                  Terms:
                </Text>
                <Text style={disputeStyles.value}>Net 30</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={disputeStyles.th}>
          <Text style={[disputeStyles.c1, disputeStyles.thText]}>
            Description
          </Text>
          <Text style={[disputeStyles.c2, disputeStyles.thText]}>Hrs</Text>
          <Text style={[disputeStyles.c3, disputeStyles.thText]}>Rate</Text>
          <Text style={[disputeStyles.c4, disputeStyles.thText]}>Amount</Text>
        </View>
        <View style={disputeStyles.td}>
          <Text style={disputeStyles.c1}>
            Q4 supply-chain review — discovery & stakeholder interviews
          </Text>
          <Text style={disputeStyles.c2}>32</Text>
          <Text style={disputeStyles.c3}>$285.00</Text>
          <Text style={disputeStyles.c4}>$9,120.00</Text>
        </View>
        <View style={disputeStyles.td}>
          <Text style={disputeStyles.c1}>
            Vendor benchmarking report (deliverable D2)
          </Text>
          <Text style={disputeStyles.c2}>18</Text>
          <Text style={disputeStyles.c3}>$285.00</Text>
          <Text style={disputeStyles.c4}>$5,130.00</Text>
        </View>
        <View style={disputeStyles.td}>
          <Text style={disputeStyles.c1}>
            Workshop facilitation — Sydney offsite (3 days)
          </Text>
          <Text style={disputeStyles.c2}>24</Text>
          <Text style={disputeStyles.c3}>$285.00</Text>
          <Text style={disputeStyles.c4}>$6,840.00</Text>
        </View>
        <View style={disputeStyles.td}>
          <Text style={disputeStyles.c1}>
            Travel & accommodation (per agreement, schedule B)
          </Text>
          <Text style={disputeStyles.c2}>—</Text>
          <Text style={disputeStyles.c3}>—</Text>
          <Text style={disputeStyles.c4}>$2,410.00</Text>
        </View>

        <View style={[disputeStyles.row, { marginTop: 12, justifyContent: "flex-end" }]}>
          <View style={{ width: 240 }}>
            <View style={disputeStyles.row}>
              <Text style={disputeStyles.label}>Subtotal</Text>
              <Text style={disputeStyles.value}>$23,500.00</Text>
            </View>
            <View style={[disputeStyles.row, { marginTop: 4 }]}>
              <Text style={disputeStyles.label}>GST (10%)</Text>
              <Text style={disputeStyles.value}>$2,350.00</Text>
            </View>
            <View style={disputeStyles.divider} />
            <View style={disputeStyles.row}>
              <Text style={[disputeStyles.label, { fontWeight: 700 }]}>
                Total
              </Text>
              <Text style={[disputeStyles.value, { fontWeight: 700 }]}>
                AUD $25,850.00
              </Text>
            </View>
            <View style={[disputeStyles.row, { marginTop: 4 }]}>
              <Text style={disputeStyles.label}>Less: partial payment 14 Dec</Text>
              <Text style={[disputeStyles.value, disputeStyles.partial]}>
                -$10,000.00
              </Text>
            </View>
            <View style={disputeStyles.divider} />
            <View style={disputeStyles.row}>
              <Text style={[disputeStyles.label, { fontWeight: 700 }]}>
                Balance due
              </Text>
              <Text style={[disputeStyles.value, { fontWeight: 700 }]}>
                AUD $15,850.00
              </Text>
            </View>
          </View>
        </View>

        <View style={disputeStyles.notes}>
          <Text style={{ fontWeight: 700, marginBottom: 4 }}>
            Outstanding dispute — please review
          </Text>
          <Text>
            Client has flagged the workshop facilitation line and travel
            schedule as outside the original SOW (email from
            kim.tran@meridian-logistics.com on 22 Dec). Partial payment of
            $10,000 received covering the discovery and benchmarking work. The
            balance of $15,850 remains in dispute pending the call we agreed to
            schedule for the first week of January.
          </Text>
        </View>

        <View style={{ marginTop: 14 }}>
          <Text style={disputeStyles.label}>Payment</Text>
          <Text style={disputeStyles.value}>
            Bank: Commonwealth Bank of Australia. BSB 062-000. Account
            10293847. Reference: CCG-2025-0418.
          </Text>
        </View>
      </Page>
    </Document>
  );
}

async function renderReactPdf(node: React.ReactElement, filename: string) {
  const blob = await pdf(node).toBuffer();
  const path = join(OUT_DIR, filename);
  await writeFile(path, blob);
  console.log(`wrote ${path}`);
}

async function renderLegacyUgly(filename: string) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const courier = await doc.embedFont(StandardFonts.Courier);
  const courierBold = await doc.embedFont(StandardFonts.CourierBold);
  const times = await doc.embedFont(StandardFonts.TimesRoman);
  const timesBold = await doc.embedFont(StandardFonts.TimesRomanBold);

  const black = rgb(0, 0, 0);
  const grey = rgb(0.45, 0.45, 0.45);

  page.drawText("INVOICE", {
    x: 220,
    y: 740,
    size: 28,
    font: timesBold,
    color: black,
  });
  page.drawLine({
    start: { x: 50, y: 728 },
    end: { x: 562, y: 728 },
    thickness: 1,
    color: black,
  });
  page.drawLine({
    start: { x: 50, y: 724 },
    end: { x: 562, y: 724 },
    thickness: 0.5,
    color: black,
  });

  page.drawText("Hartwell & Sons Plumbing Co.", {
    x: 50,
    y: 700,
    size: 11,
    font: timesBold,
  });
  page.drawText("4218 Industrial Pkwy", { x: 50, y: 686, size: 9, font: times });
  page.drawText("Cleveland, OH 44114", { x: 50, y: 674, size: 9, font: times });
  page.drawText("Phone: (216) 555-0193   Fax: (216) 555-0194", {
    x: 50,
    y: 662,
    size: 9,
    font: times,
  });
  page.drawText("EIN: 34-1928374", { x: 50, y: 650, size: 9, font: times });

  page.drawRectangle({
    x: 380,
    y: 638,
    width: 182,
    height: 64,
    borderColor: black,
    borderWidth: 1,
  });
  page.drawText("INVOICE NO:", { x: 388, y: 686, size: 9, font: timesBold });
  page.drawText("4127", { x: 480, y: 686, size: 9, font: courier });
  page.drawText("DATE:", { x: 388, y: 672, size: 9, font: timesBold });
  page.drawText("11/15/2025", { x: 480, y: 672, size: 9, font: courier });
  page.drawText("DUE DATE:", { x: 388, y: 658, size: 9, font: timesBold });
  page.drawText("12/15/2025", { x: 480, y: 658, size: 9, font: courier });
  page.drawText("TERMS:", { x: 388, y: 644, size: 9, font: timesBold });
  page.drawText("NET 30", { x: 480, y: 644, size: 9, font: courier });

  page.drawText("BILL TO:", { x: 50, y: 615, size: 10, font: timesBold });
  page.drawRectangle({
    x: 50,
    y: 555,
    width: 280,
    height: 56,
    borderColor: grey,
    borderWidth: 0.5,
  });
  page.drawText("Riverside Apartments LLC", {
    x: 56,
    y: 596,
    size: 10,
    font: timesBold,
  });
  page.drawText("Attn: Property Management", { x: 56, y: 583, size: 9, font: times });
  page.drawText("1875 Lakeshore Boulevard", { x: 56, y: 572, size: 9, font: times });
  page.drawText("Cleveland, OH 44102", { x: 56, y: 561, size: 9, font: times });

  const tableTop = 525;
  const colX = [50, 320, 380, 450, 520];
  const headers = ["DESCRIPTION", "QTY", "RATE", "AMOUNT", ""];
  page.drawRectangle({
    x: 50,
    y: tableTop - 16,
    width: 512,
    height: 18,
    color: rgb(0.85, 0.85, 0.85),
  });
  for (let i = 0; i < 4; i++) {
    page.drawText(headers[i], {
      x: colX[i] + 4,
      y: tableTop - 11,
      size: 9,
      font: courierBold,
    });
  }
  for (const x of [50, 320, 380, 450, 562]) {
    page.drawLine({
      start: { x, y: tableTop + 2 },
      end: { x, y: tableTop - 16 },
      thickness: 0.5,
      color: black,
    });
  }

  type Row = [string, string, string, string];
  const rows: Row[] = [
    ["Emergency main line clearing - 2nd floor unit 14", "4.5", "175.00", "787.50"],
    ["Replacement of corroded copper supply line", "1", "412.00", "412.00"],
    ["Materials: 3/4 inch copper, fittings, solder", "1", "186.40", "186.40"],
    ["Bathroom fixture install - vanity faucet x 2", "2", "245.00", "490.00"],
    ["Service call fee", "1", "85.00", "85.00"],
    ["After-hours surcharge (Sat 11/08)", "1", "150.00", "150.00"],
  ];

  let y = tableTop - 16;
  for (const r of rows) {
    y -= 18;
    page.drawRectangle({
      x: 50,
      y: y,
      width: 512,
      height: 18,
      borderColor: grey,
      borderWidth: 0.4,
    });
    page.drawText(r[0], { x: colX[0] + 4, y: y + 5, size: 8.5, font: times });
    page.drawText(r[1], { x: colX[1] + 4, y: y + 5, size: 8.5, font: courier });
    page.drawText(r[2], { x: colX[2] + 4, y: y + 5, size: 8.5, font: courier });
    page.drawText(r[3], { x: colX[3] + 4, y: y + 5, size: 8.5, font: courier });
    for (const x of [50, 320, 380, 450, 562]) {
      page.drawLine({
        start: { x, y: y + 18 },
        end: { x, y: y },
        thickness: 0.4,
        color: grey,
      });
    }
  }

  y -= 30;
  page.drawText("SUBTOTAL:", { x: 380, y: y, size: 9, font: timesBold });
  page.drawText("2,110.90", { x: 478, y: y, size: 9, font: courier });
  y -= 14;
  page.drawText("TAX (8.0%):", { x: 380, y: y, size: 9, font: timesBold });
  page.drawText("168.87", { x: 478, y: y, size: 9, font: courier });
  y -= 14;
  page.drawLine({
    start: { x: 378, y: y + 8 },
    end: { x: 562, y: y + 8 },
    thickness: 0.5,
    color: black,
  });
  page.drawText("TOTAL DUE:", { x: 380, y: y - 4, size: 11, font: timesBold });
  page.drawText("$2,279.77", {
    x: 478,
    y: y - 4,
    size: 11,
    font: courierBold,
  });

  y -= 50;
  page.drawText("PAYMENT INSTRUCTIONS:", {
    x: 50,
    y,
    size: 9,
    font: timesBold,
  });
  y -= 12;
  page.drawText(
    "Make checks payable to: Hartwell & Sons Plumbing Co.",
    { x: 50, y, size: 9, font: times },
  );
  y -= 11;
  page.drawText("Mail to address above. Reference invoice # on check.", {
    x: 50,
    y,
    size: 9,
    font: times,
  });
  y -= 11;
  page.drawText(
    "ACH: Routing 041000124  Acct 0019283746  Huntington Bank",
    { x: 50, y, size: 9, font: courier },
  );

  y -= 28;
  page.drawText(
    "Late payments are subject to a finance charge of 1.5% per month (18% annual).",
    { x: 50, y, size: 7.5, font: times, color: grey },
  );
  y -= 10;
  page.drawText(
    "All disputes must be reported in writing within 10 days of invoice date.",
    { x: 50, y, size: 7.5, font: times, color: grey },
  );
  y -= 10;
  page.drawText("Thank you for your business!", {
    x: 240,
    y: y - 10,
    size: 10,
    font: timesBold,
  });

  const bytes = await doc.save();
  const path = join(OUT_DIR, filename);
  await writeFile(path, bytes);
  console.log(`wrote ${path}`);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  await renderReactPdf(<ModernSaasInvoice />, "modern-saas.pdf");
  await renderLegacyUgly("legacy-ugly.pdf");
  await renderReactPdf(<DisputedInvoice />, "disputed-partial.pdf");

  const manifest: Manifest[] = [
    {
      filename: "modern-saas.pdf",
      label: "Dev studio — 30 days overdue",
      badge: "Most common",
      expected_extraction: {
        vendor: { name: "Northwind Studio LLC" },
        client: { name: "Helio Robotics, Inc." },
        invoice_number: "INV-2026-00847",
        issue_date: "2026-02-18",
        due_date: "2026-03-20",
        payment_terms: "Net 30",
        currency: "USD",
        subtotal: 11000,
        total: 11000,
        line_items_count: 3,
      },
    },
    {
      filename: "legacy-ugly.pdf",
      label: "Trades invoice — 75 days overdue",
      badge: "Ugly PDF",
      expected_extraction: {
        vendor: { name: "Hartwell & Sons Plumbing Co." },
        client: { name: "Riverside Apartments LLC" },
        invoice_number: "4127",
        issue_date: "2025-11-15",
        due_date: "2025-12-15",
        payment_terms: "NET 30",
        currency: "USD",
        subtotal: 2110.9,
        total: 2279.77,
        line_items_count: 6,
      },
    },
    {
      filename: "disputed-partial.pdf",
      label: "Consulting — disputed, partial payment",
      badge: "Dispute",
      expected_extraction: {
        vendor: { name: "Cascade Consulting Group" },
        client: { name: "Meridian Logistics Pty Ltd" },
        invoice_number: "CCG-2025-0418",
        issue_date: "2025-11-04",
        due_date: "2025-12-04",
        payment_terms: "Net 30",
        currency: "AUD",
        subtotal: 23500,
        total: 25850,
        line_items_count: 4,
      },
    },
  ];
  await writeFile(
    join(OUT_DIR, "manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  console.log(`wrote ${join(OUT_DIR, "manifest.json")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
