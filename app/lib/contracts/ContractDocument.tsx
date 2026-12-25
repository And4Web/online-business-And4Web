import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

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
    fontSize: 9.5,
    color: "#1e293b",
    lineHeight: 1.5,
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#2563eb",
    paddingBottom: 12,
    marginBottom: 22,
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
    fontSize: 19,
    fontFamily: "Helvetica-Bold",
    marginBottom: 8,
    color: "#0f172a",
  },
  intro: {
    color: "#475569",
    marginBottom: 16,
  },
  section: {
    marginTop: 13,
  },
  sectionHeading: {
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#1d4ed8",
    borderBottomWidth: 0.7,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 4,
  },
  sectionContent: {
    // Content is allowed to continue onto the next page.
  },
  paragraph: {
    marginBottom: 5,
    textAlign: "justify",
  },
  bullet: {
    marginLeft: 12,
    marginBottom: 4,
    textAlign: "justify",
  },
  label: {
    fontFamily: "Helvetica-Bold",
    color: "#334155",
  },
  infoBox: {
    backgroundColor: "#f1f5f9",
    borderRadius: 5,
    padding: 12,
    marginTop: 8,
    marginBottom: 5,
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
    <View style={styles.section}>
      <View style={styles.sectionHeading} wrap={false}>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>

      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

function BulletList({ items }: { items: string[] }) {
  const validItems = items.filter((item) => item.trim().length > 0);

  if (!validItems.length) {
    return <Text style={styles.paragraph}>Not specified.</Text>;
  }

  return (
    <View>
      {validItems.map((item, index) => (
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
      <Text>And4Web · and4web.co.in</Text>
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

  const sections = [
    {
      title: "PROJECT AND SCOPE",
      content: (
        <>
          <Text style={styles.paragraph}>
            <Text style={styles.label}>Project: </Text>
            {data.project.title}
          </Text>
          <Text style={styles.paragraph}>{data.project.description}</Text>
          <Text style={styles.paragraph}>
            The service provider will carry out the work described in this
            agreement and provide the deliverables listed below. Any work not
            reasonably included in the agreed description or deliverables will
            be treated as additional work and handled under the change request
            terms of this agreement.
          </Text>
        </>
      ),
    },
    {
      title: "DELIVERABLES",
      content: (
        <>
          <Text style={styles.paragraph}>
            The service provider will provide the following project
            deliverables:
          </Text>
          <BulletList items={data.project.deliverables} />
        </>
      ),
    },
    {
      title: "EXCLUSIONS",
      content: (
        <>
          <Text style={styles.paragraph}>
            The following items are outside the agreed project scope unless both
            parties approve them separately in writing:
          </Text>
          <BulletList items={data.project.exclusions} />
        </>
      ),
    },
    {
      title: "PROJECT PRICE AND PAYMENT",
      content: (
        <>
          <Text style={styles.paragraph}>
            <Text style={styles.label}>Agreed project amount: </Text>
            {money}
          </Text>
          <Text style={styles.paragraph}>{data.terms.paymentTerms}</Text>
          <Text style={styles.paragraph}>
            The customer agrees to make payments according to the agreed payment
            schedule and provide any required payment confirmation. Work,
            delivery, access to project files, or handover may be paused where a
            payment due under the agreed schedule remains outstanding.
          </Text>
          <Text style={styles.paragraph}>
            Any additional work, expenses, or services that may increase the
            agreed project amount must be approved by the customer before the
            service provider proceeds with them.
          </Text>
        </>
      ),
    },
    {
      title: "PROJECT TIMELINE AND CUSTOMER RESPONSIBILITIES",
      content: (
        <>
          <Text style={styles.paragraph}>{data.terms.timeline}</Text>
          <Text style={styles.paragraph}>
            The customer agrees to provide the information, content, materials,
            approvals, access credentials, and feedback reasonably required to
            complete the project.
          </Text>
          <Text style={styles.paragraph}>
            If the customer delays providing required information, approvals,
            feedback, or payments, the project timeline may be extended by a
            reasonable period. The service provider will communicate significant
            delays where reasonably possible.
          </Text>
          <Text style={styles.paragraph}>
            The customer is responsible for ensuring that materials and
            information supplied for the project are accurate and that the
            customer has the necessary rights or permissions to use them.
          </Text>
        </>
      ),
    },
    {
      title: "REVISIONS AND ADDITIONAL WORK",
      content: (
        <Text style={styles.paragraph}>
          {data.terms.revisions ||
            "The customer may request up to five revision rounds within six months after project delivery. A revision round means one consolidated list of reasonable changes to the agreed design, content, or existing functionality. Requests must remain within the original project scope. New features, substantial changes to approved requirements, additional integrations, or work requiring significant additional development time are not included as revisions. Such requests will be treated as additional work. The service provider will explain any additional charges and timeline impact and obtain the customer's approval before proceeding."}
        </Text>
      ),
    },
    {
      title: "INTELLECTUAL PROPERTY AND SOURCE CODE",
      content: (
        <>
          <Text style={styles.paragraph}>
            {data.terms.intellectualProperty ||
              "Upon receipt of full payment of all amounts due under this agreement, the service provider assigns to the customer the rights and ownership in the original project-specific deliverables created specifically for the customer, including the final custom source code, to the extent those rights can legally be transferred. Before full payment, ownership of those deliverables remains with the service provider."}
          </Text>
          <Text style={styles.paragraph}>
            This transfer does not include the service provider&apos;s
            pre-existing software, reusable components, libraries, frameworks,
            development tools, templates, methods, general-purpose code, or
            technical know-how. These remain the property of their respective
            owners.
          </Text>
          <Text style={styles.paragraph}>
            Third-party and open-source software, fonts, images, APIs, and other
            external materials remain subject to their respective licences and
            terms. The customer is responsible for complying with those terms
            where applicable.
          </Text>
        </>
      ),
    },
    {
      title: "SUPPORT AND MAINTENANCE",
      content: (
        <Text style={styles.paragraph}>
          {data.terms.support ||
            "The service provider will provide six months of complimentary support beginning from the date of project completion and delivery. This support covers investigation and correction of reproducible defects that cause the delivered project to materially fail to meet the agreed project description or specifications. It does not include new features, design changes, additional integrations, content updates, hosting or domain charges, third-party service failures, changes made by the customer or other developers, or issues caused by misuse or unauthorised modifications. Any work outside this support scope may be separately quoted and undertaken with the customer's approval. Ongoing maintenance after the complimentary support period is not included unless separately agreed in writing."}
        </Text>
      ),
    },
    {
      title: "CONFIDENTIALITY",
      content: (
        <Text style={styles.paragraph}>
          Each party agrees to take reasonable care of confidential business,
          technical, financial, and personal information received from the other
          party in connection with the project. Such information should only be
          used for purposes related to this agreement and should not be
          disclosed to others except where required to perform the agreed work,
          authorised by the other party, or required by law. This obligation
          does not apply to information that is already publicly available
          through no fault of the receiving party or lawfully obtained from
          another source.
        </Text>
      ),
    },
    {
      title: "HOSTING, THIRD-PARTY SERVICES AND CUSTOMER MATERIALS",
      content: (
        <>
          <Text style={styles.paragraph}>
            The project may rely on third-party platforms, hosting providers,
            APIs, payment services, software libraries, domains, or other
            external services. These services may have their own fees,
            availability limits, licence conditions, and terms of use.
          </Text>
          <Text style={styles.paragraph}>
            Unless expressly included in the project scope, third-party
            subscriptions, hosting charges, domain registration, API usage fees,
            and other external service charges are the customer&apos;s
            responsibility.
          </Text>
          <Text style={styles.paragraph}>
            The service provider is not responsible for interruptions, policy
            changes, pricing changes, or failures caused by third-party services
            outside the service provider&apos;s reasonable control.
          </Text>
        </>
      ),
    },
    {
      title: "TESTING, REVIEW AND ACCEPTANCE",
      content: (
        <Text style={styles.paragraph}>
          The customer will have a reasonable opportunity to review the
          delivered work against the agreed project description and
          deliverables. The customer should report any material issues or
          missing agreed features with sufficient detail so they can be
          reviewed. The service provider will address verified issues that fall
          within the agreed scope. Requests for new features or changes to
          approved requirements will be handled as additional work.
        </Text>
      ),
    },
    {
      title: "TERMINATION",
      content: (
        <>
          <Text style={styles.paragraph}>
            {data.terms.termination ||
              "Either party may terminate this agreement if the other party commits a material breach and fails to remedy that breach within fourteen days after receiving written notice describing the breach. The customer may also request cancellation by giving written notice to the service provider. In such a case, the customer remains responsible for payment for work completed up to the effective cancellation date and any previously approved, non-cancellable expenses."}
          </Text>
          <Text style={styles.paragraph}>
            On termination, the customer remains responsible for amounts
            properly due for work completed, approved expenses, and other
            payment obligations arising under this agreement up to the effective
            termination date. The service provider will provide any agreed
            handover of completed and paid-for work, subject to the applicable
            payment and intellectual property terms.
          </Text>
          <Text style={styles.paragraph}>
            Termination does not affect rights or obligations that have already
            accrued or any provision that is intended to continue after
            termination. Nothing in this section removes any termination right
            that cannot legally be excluded.
          </Text>
        </>
      ),
    },
    {
      title: "REFUNDS",
      content: (
        <Text style={styles.paragraph}>
          {data.terms.refundPolicy ||
            "Payments for work already completed are generally non-refundable, except where a refund is required by applicable law or expressly agreed in writing. If the customer reports a material defect showing that the delivered project does not substantially meet the agreed specifications, the service provider will be given a reasonable opportunity to investigate and correct the issue. If the issue cannot be reasonably corrected, the parties will discuss an appropriate proportionate refund for the affected or undelivered portion of the work, subject to applicable law. Any project-specific refund conditions or separately identified refund policy agreed by the parties will also apply."}
        </Text>
      ),
    },
    {
      title: "LIMITATION OF LIABILITY",
      content: (
        <Text style={styles.paragraph}>
          Each party will be responsible for losses directly caused by its own
          breach of this agreement, negligence, or misconduct, to the extent
          provided by applicable law. The service provider will not be
          responsible for indirect or consequential losses, loss of anticipated
          profits, or issues caused by unauthorised changes, misuse,
          customer-supplied materials, or third-party services outside the
          service provider&apos;s reasonable control. Nothing in this agreement
          excludes or limits liability that cannot legally be excluded or
          limited under applicable law.
        </Text>
      ),
    },
    {
      title: "GOVERNING LAW AND DISPUTE RESOLUTION",
      content: (
        <Text style={styles.paragraph}>
          This agreement will be governed by the laws of India. If a
          disagreement arises, both parties will first make a reasonable effort
          to resolve it through good-faith communication. If the matter cannot
          be resolved amicably, the courts at Prayagraj, Uttar Pradesh, India
          will have jurisdiction, subject to applicable law.
        </Text>
      ),
    },
    ...(data.terms.additionalTerms?.trim()
      ? [
          {
            title: "ADDITIONAL AGREED TERMS",
            content: (
              <Text style={styles.paragraph}>{data.terms.additionalTerms}</Text>
            ),
          },
        ]
      : []),
    {
      title: "ELECTRONIC ACCEPTANCE AND AGREEMENT",
      content: (
        <>
          <Text style={styles.paragraph}>
            The parties agree that this agreement may be signed and executed
            electronically. Each party confirms that they have had the
            opportunity to review the agreement and that their electronic
            signature is intended to indicate their acceptance of its terms.
          </Text>
          <Text style={styles.paragraph}>
            This agreement becomes effective when both parties have completed
            the signing process. The electronically signed agreement and its
            associated signing records may be retained as evidence of the
            parties&apos; acceptance, subject to applicable law.
          </Text>
          <Text style={styles.paragraph}>
            This agreement relates to the custom software development services
            and project described in it. Purchases of ready-made software
            products from And4Web are governed by the applicable product terms
            or licence conditions presented for those purchases, unless a
            separate written agreement states otherwise.
          </Text>
        </>
      ),
    },
  ];

  return (
    <Document
      title={`Project Services Agreement - ${data.contractNumber}`}
      author="Divine Flame IT Solutions (And4Web)"
      subject={data.project.title}
      creator="Divine Flame IT Solutions"
    >
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.header}>
          <Text style={styles.brand}>And4Web</Text>
          <Text style={styles.subtitle}>
            Software Development & Digital Solutions
          </Text>
        </View>

        <Text style={styles.title}>PROJECT SERVICES AGREEMENT</Text>

        <Text style={styles.intro}>
          This Project Services Agreement (&quot;Agreement&quot;) is entered
          into between the customer and Divine Flame IT Solutions, a sole
          proprietorship represented by its proprietor, Anand Shukla, operating
          under the brand name And4Web (&quot;Service Provider&quot;), for the
          software development project described in this document. By signing
          this Agreement, both parties agree to follow the terms set out below.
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
            Divine Flame IT Solutions (Sole Proprietorship)
          </Text>

          <Text style={styles.infoLine}>
            <Text style={styles.label}>Proprietor: </Text>
            Anand Shukla
          </Text>

          <Text style={styles.infoLine}>
            <Text style={styles.label}>Brand name: </Text>
            And4Web / and4web.co.in
          </Text>

          <Text style={styles.infoLine}>
            <Text style={styles.label}>Business address: </Text>
            Building 39B/4, Ganga Road, near Sita Nursery Shivkuti, Shiv Kuti,
            Prayagraj, Uttar Pradesh 211004, India.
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

        {sections.map((section, index) => (
          <Section
            key={`${index}-${section.title}`}
            title={`${index + 1}. ${section.title}`}
          >
            {section.content}
          </Section>
        ))}

        <Footer contractNumber={data.contractNumber} />
      </Page>

      <Page size="A4" style={styles.signaturePage}>
        <View style={styles.header}>
          <Text style={styles.brand}>And4Web</Text>
          <Text style={styles.subtitle}>
            Software Development & Digital Solutions
          </Text>
        </View>

        <Text style={styles.signatureHeading}>SIGNATURES</Text>

        <Text style={styles.signatureIntro}>
          By signing below, both parties confirm that they have read,
          understood, and agreed to the terms of this Project Services
          Agreement. Each party confirms that they are authorised to enter into
          this agreement.
        </Text>

        <View style={[styles.signatureBlock, styles.clientBlock]}>
          <Text style={styles.signatureLabel}>CUSTOMER</Text>
          <View style={styles.signatureLine} />

          <Text style={styles.signatureName}>Name: {data.customer.name}</Text>

          <Text style={styles.signatureName}>Email: {data.customer.email}</Text>

          <Text style={styles.signatureName}>Date: __________________</Text>
        </View>

        <View style={[styles.signatureBlock, styles.providerBlock]}>
          <Text style={styles.signatureLabel}>SERVICE PROVIDER</Text>
          <View style={styles.signatureLine} />

          <Text style={styles.signatureName}>Proprietor: Anand Shukla</Text>

          <Text style={styles.signatureName}>
            Business: Divine Flame IT Solutions
          </Text>

          <Text style={styles.signatureName}>
            Brand: And4Web / and4web.co.in
          </Text>

          <Text style={styles.signatureName}>Date: __________________</Text>
        </View>

        <View style={styles.footer}>
          <Text>And4Web · and4web.co.in</Text>
          <Text>Contract {data.contractNumber}</Text>
          <Text>Signature page</Text>
        </View>
      </Page>
    </Document>
  );
}
