
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";

export type ContractDocumentData = {
  contractNumber: string;
  createdAt: Date | string;
  customer: {
    name: string;
    email: string;
    address?: string;
  };
  project: {
    title: string;
    description: string;
    deliverables: string[];
    exclusions: string[];
  };
  terms: {
    amount: number;
    currency: string;
    paymentTerms: string;
    timeline: string;
    revisions: string;
    intellectualProperty: string;
    support: string;
    termination: string;
    refundPolicy: string;
    additionalTerms: string;
  };
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 55,
    paddingHorizontal: 50,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1e293b",
    lineHeight: 1.55,
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#2563eb",
    paddingBottom: 12,
    marginBottom: 25,
  },
  brand: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: "#1d4ed8",
  },
  subtitle: {
    fontSize: 9,
    color: "#64748b",
    marginTop: 3,
  },
  title: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    marginBottom: 8,
    color: "#0f172a",
  },
  intro: {
    color: "#475569",
    marginBottom: 18,
  },
  section: {
    marginTop: 15,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#1d4ed8",
    marginBottom: 6,
    borderBottomWidth: 0.7,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 4,
  },
  paragraph: {
    marginBottom: 5,
    textAlign: "justify",
  },
  bullet: {
    marginLeft: 12,
    marginBottom: 4,
  },
  label: {
    fontFamily: "Helvetica-Bold",
    color: "#334155",
  },
  infoBox: {
    backgroundColor: "#f1f5f9",
    borderRadius: 5,
    padding: 12,
    marginTop: 10,
  },
  infoLine: {
    marginBottom: 5,
  },
  signaturePage: {
    paddingTop: 48,
    paddingHorizontal: 50,
    paddingBottom: 55,
    fontFamily: "Helvetica",
    color: "#1e293b",
  },
  signatureHeading: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
    marginBottom: 12,
  },
  signatureIntro: {
    fontSize: 10,
    color: "#475569",
    lineHeight: 1.6,
  },
  signatureBlock: {
    position: "absolute",
    top: 340,
    width: 220,
  },
  clientBlock: {
    left: 50,
  },
  providerBlock: {
    left: 325,
  },
  signatureLabel: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    marginBottom: 9,
  },
  signatureLine: {
    height: 58,
    borderBottomWidth: 1,
    borderBottomColor: "#64748b",
    marginBottom: 10,
  },
  signatureName: {
    fontSize: 9,
    color: "#475569",
    marginBottom: 5,
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 50,
    right: 50,
    borderTopWidth: 0.7,
    borderTopColor: "#cbd5e1",
    paddingTop: 7,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#94a3b8",
  },
});

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section} wrap={false}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function BulletList({ items }: { items: string[] }) {
  if (!items.length) {
    return <Text style={styles.paragraph}>Not specified.</Text>;
  }

  return (
    <View>
      {items.map((item, index) => (
        <Text key={`${index}-${item}`} style={styles.bullet}>
          • {item}
        </Text>
      ))}
    </View>
  );
}

function Footer({ contractNumber }: { contractNumber: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text>Nexora · and4web.co.in</Text>
      <Text>Contract {contractNumber}</Text>
      <Text
        render={({ pageNumber, totalPages }) =>
          `Page ${pageNumber} of ${totalPages}`
        }
      />
    </View>
  );
}

export default function ContractDocument({
  data,
}: {
  data: ContractDocumentData;
}) {
  const date = new Date(data.createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: data.terms.currency,
  }).format(data.terms.amount);

  return (
    <Document
      title={`Project Services Agreement - ${data.contractNumber}`}
      author="Nexora - and4web.co.in"
      subject={data.project.title}
      creator="Nexora"
    >
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.header}>
          <Text style={styles.brand}>NEXORA</Text>
          <Text style={styles.subtitle}>
            Software Development & Digital Solutions
          </Text>
        </View>

        <Text style={styles.title}>PROJECT SERVICES AGREEMENT</Text>
        <Text style={styles.intro}>
          This agreement records the terms mutually agreed between the
          customer and the independent service provider for the project
          described below.
        </Text>

        <View style={styles.infoBox}>
          <Text style={styles.infoLine}>
            <Text style={styles.label}>Contract number: </Text>
            {data.contractNumber}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.label}>Agreement date: </Text>
            {date}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.label}>Service provider: </Text>
            Anand Shukla, operating as Nexora / and4web.co.in
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.label}>Business address: </Text>
            Building 39B/4, Ganga Road, near Sita Nursery Shivkuti,
            Shiv Kuti, Prayagraj, Uttar Pradesh 211004, India.
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.label}>Customer: </Text>
            {data.customer.name}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.label}>Customer email: </Text>
            {data.customer.email}
          </Text>
          {!!data.customer.address && (
            <Text style={styles.infoLine}>
              <Text style={styles.label}>Customer address: </Text>
              {data.customer.address}
            </Text>
          )}
        </View>

        <Section title="1. PROJECT AND SCOPE">
          <Text style={styles.paragraph}>
            <Text style={styles.label}>Project: </Text>
            {data.project.title}
          </Text>
          <Text style={styles.paragraph}>
            {data.project.description}
          </Text>
        </Section>

        <Section title="2. DELIVERABLES">
          <BulletList items={data.project.deliverables} />
        </Section>

        <Section title="3. EXCLUSIONS">
          <BulletList items={data.project.exclusions} />
        </Section>

        <Section title="4. PROJECT PRICE AND PAYMENT">
          <Text style={styles.paragraph}>
            <Text style={styles.label}>Agreed project amount: </Text>
            {money}
          </Text>
          <Text style={styles.paragraph}>
            {data.terms.paymentTerms}
          </Text>
        </Section>

        <Section title="5. PROJECT TIMELINE">
          <Text style={styles.paragraph}>{data.terms.timeline}</Text>
        </Section>

        <Section title="6. REVISIONS AND ADDITIONAL WORK">
          <Text style={styles.paragraph}>
            {data.terms.revisions ||
              "Any revision limits or additional work requirements must be agreed in writing by both parties before the additional work begins."}
          </Text>
        </Section>

        <Section title="7. INTELLECTUAL PROPERTY AND SOURCE CODE">
          <Text style={styles.paragraph}>
            {data.terms.intellectualProperty}
          </Text>
        </Section>

        <Section title="8. SUPPORT AND MAINTENANCE">
          <Text style={styles.paragraph}>
            {data.terms.support ||
              "Any ongoing maintenance, hosting, or support beyond the agreed project scope must be separately agreed in writing."}
          </Text>
        </Section>

        <Section title="9. TERMINATION">
          <Text style={styles.paragraph}>{data.terms.termination}</Text>
        </Section>

        <Section title="10. REFUNDS">
          <Text style={styles.paragraph}>
            {data.terms.refundPolicy}
          </Text>
        </Section>

        {!!data.terms.additionalTerms && (
          <Section title="11. ADDITIONAL AGREED TERMS">
            <Text style={styles.paragraph}>
              {data.terms.additionalTerms}
            </Text>
          </Section>
        )}

        <Section title="12. ELECTRONIC ACCEPTANCE AND AGREEMENT">
          <Text style={styles.paragraph}>
            The parties agree that this agreement may be executed
            electronically. Each party confirms that they have had the
            opportunity to review the terms and that their electronic
            signature is intended to indicate acceptance of this agreement.
          </Text>
          <Text style={styles.paragraph}>
            This agreement becomes effective when both parties have
            completed the signing process.
          </Text>
        </Section>

        <Footer contractNumber={data.contractNumber} />
      </Page>

      <Page size="A4" style={styles.signaturePage}>
        <View style={styles.header}>
          <Text style={styles.brand}>NEXORA</Text>
          <Text style={styles.subtitle}>
            Software Development & Digital Solutions
          </Text>
        </View>

        <Text style={styles.signatureHeading}>SIGNATURES</Text>
        <Text style={styles.signatureIntro}>
          By signing below, both parties confirm that they have read,
          understood, and agreed to the terms of this project services
          agreement.
        </Text>

        <View style={[styles.signatureBlock, styles.clientBlock]}>
          <Text style={styles.signatureLabel}>CUSTOMER</Text>
          <View style={styles.signatureLine} />
          <Text style={styles.signatureName}>
            Name: {data.customer.name}
          </Text>
          <Text style={styles.signatureName}>
            Email: {data.customer.email}
          </Text>
          <Text style={styles.signatureName}>Date: __________________</Text>
        </View>

        <View style={[styles.signatureBlock, styles.providerBlock]}>
          <Text style={styles.signatureLabel}>SERVICE PROVIDER</Text>
          <View style={styles.signatureLine} />
          <Text style={styles.signatureName}>Name: Anand Shukla</Text>
          <Text style={styles.signatureName}>
            Business: Nexora / and4web.co.in
          </Text>
          <Text style={styles.signatureName}>Date: __________________</Text>
        </View>

        <View style={styles.footer}>
          <Text>Nexora · and4web.co.in</Text>
          <Text>Contract {data.contractNumber}</Text>
          <Text>Signature page</Text>
        </View>
      </Page>
    </Document>
  );
}
