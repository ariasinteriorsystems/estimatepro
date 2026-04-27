"use client";

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Estimate, LineItem, Profile } from "@/lib/types";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#0f172a" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  brandBlock: { flexDirection: "column" },
  logo: { width: 48, height: 48, marginBottom: 8 },
  companyName: { fontSize: 16, fontWeight: 700, color: "#0f172a" },
  small: { fontSize: 9, color: "#475569" },
  proposalLabel: { fontSize: 10, color: "#64748b", textTransform: "uppercase" },
  proposalTitle: { fontSize: 22, fontWeight: 700, marginTop: 4, color: "#0f172a" },
  twoCol: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  col: { flex: 1 },
  sectionLabel: {
    fontSize: 9,
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  body: { fontSize: 10, color: "#0f172a", marginBottom: 2 },
  table: { marginTop: 8 },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  tableHeaderCell: { fontSize: 9, color: "#475569", fontWeight: 700 },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  cellTrade: { width: "18%" },
  cellDesc: { width: "42%" },
  cellQty: { width: "8%", textAlign: "right" },
  cellUnit: { width: "8%", textAlign: "right" },
  cellPrice: { width: "12%", textAlign: "right" },
  cellTotal: { width: "12%", textAlign: "right" },
  totalRow: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 6,
    backgroundColor: "#f8fafc",
    marginTop: 4,
    borderRadius: 4,
  },
  totalLabel: { width: "88%", textAlign: "right", fontWeight: 700 },
  totalValue: { width: "12%", textAlign: "right", fontWeight: 700 },
  termsTitle: { fontSize: 11, fontWeight: 700, marginTop: 24, marginBottom: 6 },
  termsBody: { fontSize: 9, color: "#334155", lineHeight: 1.5 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    textAlign: "center",
    fontSize: 8,
    color: "#94a3b8",
  },
});

export function ProposalPDF({
  estimate,
  lineItems,
  profile,
}: {
  estimate: Estimate;
  lineItems: LineItem[];
  profile: Profile | null;
}) {
  const total = lineItems.reduce(
    (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
    0
  );

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.brandBlock}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            {profile?.logo_url && (
              <Image src={profile.logo_url} style={styles.logo} />
            )}
            <Text style={styles.companyName}>
              {profile?.company_name || "Your Company"}
            </Text>
            {profile?.address && <Text style={styles.small}>{profile.address}</Text>}
            {profile?.email && <Text style={styles.small}>{profile.email}</Text>}
            {profile?.phone && <Text style={styles.small}>{profile.phone}</Text>}
          </View>
          <View>
            <Text style={styles.proposalLabel}>Proposal</Text>
            <Text style={styles.proposalTitle}>{estimate.project_name}</Text>
            <Text style={styles.small}>Date: {formatDate(estimate.updated_at)}</Text>
            <Text style={styles.small}>Ref: {estimate.id.slice(0, 8).toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.sectionLabel}>Prepared for</Text>
            <Text style={styles.body}>{estimate.client_name || "—"}</Text>
            {estimate.client_email && (
              <Text style={styles.small}>{estimate.client_email}</Text>
            )}
            {estimate.client_phone && (
              <Text style={styles.small}>{estimate.client_phone}</Text>
            )}
            {estimate.client_address && (
              <Text style={styles.small}>{estimate.client_address}</Text>
            )}
          </View>
          <View style={styles.col}>
            <Text style={styles.sectionLabel}>Project</Text>
            <Text style={styles.body}>{estimate.project_name}</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.cellTrade]}>Trade</Text>
            <Text style={[styles.tableHeaderCell, styles.cellDesc]}>Description</Text>
            <Text style={[styles.tableHeaderCell, styles.cellQty]}>Qty</Text>
            <Text style={[styles.tableHeaderCell, styles.cellUnit]}>Unit</Text>
            <Text style={[styles.tableHeaderCell, styles.cellPrice]}>Unit price</Text>
            <Text style={[styles.tableHeaderCell, styles.cellTotal]}>Total</Text>
          </View>
          {lineItems.map((item) => (
            <View key={item.id} style={styles.tableRow}>
              <Text style={styles.cellTrade}>{item.trade}</Text>
              <Text style={styles.cellDesc}>{item.description}</Text>
              <Text style={styles.cellQty}>{item.quantity}</Text>
              <Text style={styles.cellUnit}>{item.unit}</Text>
              <Text style={styles.cellPrice}>
                {formatCurrency(Number(item.unit_price))}
              </Text>
              <Text style={styles.cellTotal}>
                {formatCurrency(Number(item.quantity) * Number(item.unit_price))}
              </Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Grand total</Text>
            <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
          </View>
        </View>

        {estimate.terms && (
          <>
            <Text style={styles.termsTitle}>Terms & conditions</Text>
            <Text style={styles.termsBody}>{estimate.terms}</Text>
          </>
        )}

        <Text style={styles.footer}>
          Thank you for the opportunity to bid on this project.
        </Text>
      </Page>
    </Document>
  );
}
