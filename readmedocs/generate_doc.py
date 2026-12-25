from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import os

doc = Document()

# --- STYLES ---
style = doc.styles['Normal']
font = style.font
font.name = 'Calibri'
font.size = Pt(11)

# --- HELPER ---
def set_cell_shading(cell, color):
    shading_elm = OxmlElement('w:shd')
    shading_elm.set(qn('w:fill'), color)
    cell._tc.get_or_add_tcPr().append(shading_elm)

def add_heading_styled(text, level=1):
    h = doc.add_heading(text, level=level)
    for run in h.runs:
        run.font.color.rgb = RGBColor(0x1a, 0x3c, 0x6e)
    return h

def add_bullet(text, bold_prefix=None):
    p = doc.add_paragraph(style='List Bullet')
    if bold_prefix:
        run = p.add_run(bold_prefix)
        run.bold = True
        p.add_run(text)
    else:
        p.add_run(text)
    return p

def add_table_with_data(headers, rows):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = 'Light Grid Accent 1'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr_cells = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr_cells[i].text = h
        for paragraph in hdr_cells[i].paragraphs:
            paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
            for run in paragraph.runs:
                run.bold = True
                run.font.size = Pt(10)
    for row_data in rows:
        row_cells = table.add_row().cells
        for i, val in enumerate(row_data):
            row_cells[i].text = str(val)
            for paragraph in row_cells[i].paragraphs:
                for run in paragraph.runs:
                    run.font.size = Pt(10)
    return table

# ============================================================================
# COVER PAGE
# ============================================================================
for _ in range(6):
    doc.add_paragraph()

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('NEUVA')
run.bold = True
run.font.size = Pt(36)
run.font.color.rgb = RGBColor(0x1a, 0x3c, 0x6e)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('Campus Task Marketplace')
run.font.size = Pt(18)
run.font.color.rgb = RGBColor(0x55, 0x55, 0x55)

doc.add_paragraph()

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('Risk Analysis & Market Sizing')
run.bold = True
run.font.size = Pt(20)
run.font.color.rgb = RGBColor(0x1a, 0x3c, 0x6e)

doc.add_paragraph()

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('Confidential Investment Document')
run.font.size = Pt(12)
run.font.color.rgb = RGBColor(0x88, 0x88, 0x88)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('June 2026')
run.font.size = Pt(12)
run.font.color.rgb = RGBColor(0x88, 0x88, 0x88)

doc.add_page_break()

# ============================================================================
# TABLE OF CONTENTS (manual)
# ============================================================================
add_heading_styled('Table of Contents', level=1)
toc_items = [
    '1. Executive Summary',
    '2. Risk Analysis',
    '    2.1 Marketplace Liquidity Risk (Cold-Start Problem)',
    '    2.2 Trust & Safety Risk',
    '    2.3 Payment & Escrow Risk',
    '    2.4 Operational & Support Risk',
    '    2.5 Technical & Security Risk',
    '    2.6 Competitive Risk',
    '    2.7 Regulatory & Compliance Risk',
    '    2.8 Risk Mitigation Summary Matrix',
    '3. Market Sizing',
    '    3.1 Total Addressable Market (TAM)',
    '    3.2 Serviceable Addressable Market (SAM)',
    '    3.3 Serviceable Obtainable Market (SOM)',
    '    3.4 Market Growth Drivers',
    '    3.5 Competitive Landscape',
    '    3.6 Revenue Projections',
    '    3.7 Valuation Benchmarks',
    '4. Key Takeaways for Investors',
]
for item in toc_items:
    p = doc.add_paragraph(item)
    p.paragraph_format.space_after = Pt(2)
    for run in p.runs:
        run.font.size = Pt(11)

doc.add_page_break()

# ============================================================================
# 1. EXECUTIVE SUMMARY
# ============================================================================
add_heading_styled('1. Executive Summary', level=1)

doc.add_paragraph(
    'Neuva is a campus-focused peer-to-peer task marketplace connecting students within their college '
    'networks. Task creators ("Givers") post short-form tasks with budgets in a virtual credit system '
    '("subs"), while helpers ("Doers") browse, apply, complete tasks, and earn credits. The platform '
    'manages the full lifecycle: posting, applying, approving, proof submission, rating, and escrow-based '
    'payment.'
)

doc.add_paragraph(
    'This document presents a comprehensive risk analysis identifying the key challenges facing the '
    'platform, along with a detailed market sizing exercise to quantify the opportunity. The analysis '
    'draws on primary research from India\'s student gig economy (including TimBuckDo\'s Doers\' Report '
    '2025), NITI Aayog data on gig workforce projections, and global marketplace benchmarks.'
)

doc.add_paragraph(
    'Neuva is seeking INR 75,00,000 (~$90k USD) to fund its 12-month runway toward product hardening, '
    'campus rollout, and monetization. The risk analysis herein is designed to give investors a clear-eyed '
    'view of the challenges ahead, while the market sizing demonstrates the substantial upside in India\'s '
    'rapidly growing student gig economy.'
)

doc.add_page_break()

# ============================================================================
# 2. RISK ANALYSIS
# ============================================================================
add_heading_styled('2. Risk Analysis', level=1)

# --- 2.1 ---
add_heading_styled('2.1 Marketplace Liquidity Risk (Cold-Start Problem)', level=2)

doc.add_paragraph(
    'The most critical risk for any two-sided marketplace is achieving liquidity on both sides simultaneously. '
    'Neuva needs a critical mass of task posters (supply of tasks) and task completers (demand for tasks) '
    'within each campus to create a viable experience.'
)

add_heading_styled('Impact', level=3)
add_bullet('If a campus has tasks but no helpers, task posters leave and never return.')
add_bullet('If a campus has helpers but no tasks, helpers churn and spread negative word-of-mouth.')
add_bullet('Each campus is a separate "cold start" problem — liquidity does not spill over between colleges.')
add_bullet('Student attention is fragmented; competing with Instagram, WhatsApp groups, and existing informal networks.')

add_heading_styled('Mitigation', level=3)
add_bullet('Phase rollout: launch 1-2 pilot campuses with concentrated marketing and campus ambassador programs.')
add_bullet('Seed both sides: recruit anchor task posters (e.g., campus businesses, student clubs) and anchor helpers simultaneously.')
add_bullet('Use referral incentives: 50 subs per referral to drive organic growth within a campus.')
add_bullet('Build "task guarantee" — if a posted task is not fulfilled in N hours, Neuva provides a refund or credit.')

# --- 2.2 ---
add_heading_styled('2.2 Trust & Safety Risk', level=2)

doc.add_paragraph(
    'As a peer-to-peer platform handling real-money-equivalent transactions, trust and safety are paramount. '
    'Students are transacting with peers they may not know personally, creating risks around fraud, '
    'disputes, and quality of work.'
)

add_heading_styled('Key Risks', level=3)
add_bullet('Fraudulent task posters: post fake tasks, reject legitimate proof, or collude to game the system.')
add_bullet('Fraudulent helpers: submit fake or stolen proof, abandon tasks after acceptance, or deliver poor quality.')
add_bullet('Disputes: subjective quality disputes where neither side agrees on completion.')
add_bullet('Impersonation: users creating fake profiles to build trust then committing fraud.')
add_bullet('Off-platform transactions: users circumventing the platform to avoid commission, losing Neuva revenue and exposing users to risk.')

add_heading_styled('Mitigation', level=3)
add_bullet('College email verification (`.ac.in` or `.edu` domain) adds a strong identity anchor.')
add_bullet('Rating system: bidirectional ratings after each completed task build reputation over time.')
add_bullet('Escrow model: credits are held by the platform, not released until the giver approves proof — reduces payment risk.')
add_bullet('Proof submission: photo-based proof with metadata verification (timestamp, location) reduces fake submissions.')
add_bullet('Dispute resolution: a formal review process with admin intervention for contested tasks.')
add_bullet('Minimum transaction history: new users have lower task limits until they build a track record.')

# --- 2.3 ---
add_heading_styled('2.3 Payment & Escrow Risk', level=2)

doc.add_paragraph(
    'Neuva operates a virtual credit system ("subs") as an intermediate currency before real-money '
    'payment gateway integration (Razorpay). This introduces several financial risks.'
)

add_heading_styled('Key Risks', level=3)
add_bullet('Escrow accounting errors: if credits_held balances become inconsistent, users lose trust and the platform faces financial exposure.')
add_bullet('Payment gateway failure: Razorpay integration may fail or incur unexpected costs (processing fees, settlement delays).')
add_bullet('Refund complexity: handling partial refunds, disputed refunds, and platform commission clawbacks is administratively heavy.')
add_bullet('Currency mismatch: 1 sub = 1 INR peg must be maintained; any devaluation through oversupply of subs (e.g., referral abuse) breaks the model.')
add_bullet('Commission leakage: off-platform transactions or cash-in-hand settlements bypass the platform entirely.')

add_heading_styled('Mitigation', level=3)
add_bullet('Database-level constraints and Supabase RLS policies to enforce escrow invariants (credits = credits_available + credits_held).')
add_bullet('Idempotent payment flows to prevent double-charging or double-crediting.')
add_bullet('Audit logging for every credit movement (grant, hold, release, refund).')
add_bullet('Anti-abuse limits on referral rewards to prevent artificial inflation of the sub supply.')
add_bullet('Phased payment rollout: start with credits-only (pre-funded balances), then introduce Razorpay for top-ups.')

# --- 2.4 ---
add_heading_styled('2.4 Operational & Support Risk', level=2)

doc.add_paragraph(
    'As transaction volume grows, the operational burden of dispute resolution, user support, '
    'content moderation, and platform administration increases linearly with users.'
)

add_heading_styled('Key Risks', level=3)
add_bullet('Support team scalability: responding to disputes, account issues, and abuse reports requires dedicated headcount.')
add_bullet('Moderation costs: reviewing task listings, proof submissions, and chat messages for policy violations.')
add_bullet('Campus-specific issues: each college has different social dynamics, norms, and potential for misuse.')
add_bullet('Fraud investigation: detecting and investigating sophisticated fraud requires tooling and expertise.')

add_heading_styled('Mitigation', level=3)
add_bullet('Community-driven moderation: trusted student moderators per campus (paid in subs or small stipends).')
add_bullet('Automated flagging: use keyword and pattern detection for risky listings or messages.')
add_bullet('Admin dashboard: build internal tooling for support workflows before scaling to many campuses.')
add_bullet('Clear policies: publish and enforce community guidelines, task policies, and dispute procedures upfront.')

# --- 2.5 ---
add_heading_styled('2.5 Technical & Security Risk', level=2)

add_heading_styled('Key Risks', level=3)
add_bullet('Data breach: student PII (email, phone, college, payment info) is highly sensitive — a breach destroys trust irreparably.')
add_bullet('Supabase dependency: single-cloud, single-provider dependency on Supabase for auth, DB, and storage creates concentration risk.')
add_bullet('Scalability: Supabase free/pro-tier may not handle concurrency across many campuses; connection pooling and query optimization needed.')
add_bullet('Mobile app reliability: React Native / Expo crashes, performance issues, or OS compatibility problems on older student devices.')
add_bullet('Real-time infrastructure: chat and notification latency degrades UX, especially during high-usage periods (exam season, semester starts).')

add_heading_styled('Mitigation', level=3)
add_bullet('Implement proper RLS policies and encryption at rest for all PII fields.')
add_bullet('Set up Supabase project monitoring (connection pool usage, query performance, storage limits).')
add_bullet('CI/CD with EAS Build and automated testing before any production deployment.')
add_bullet('Offline-first architecture considerations for areas with poor connectivity.')
add_bullet('Regular third-party security audits before handling real payment data.')

# --- 2.6 ---
add_heading_styled('2.6 Competitive Risk', level=2)

doc.add_paragraph(
    'The student gig economy in India is gaining significant traction, with TimBuckDo emerging as the '
    'largest player (4.5 lakh+ students, Doers\' Report 2025). Other competitors include traditional '
    'freelance platforms (Upwork, Fiverr), hyperlocal services (Urban Company), and informal campus '
    'networks (WhatsApp groups, college notice boards).'
)

add_heading_styled('Key Competitors', level=3)

add_table_with_data(
    ['Competitor', 'Strengths', 'Weaknesses', 'Neuva Advantage'],
    [
        ['TimBuckDo', 'Large user base, brand recognition, diverse gig categories', 'Broad focus beyond campus; not college-restricted', 'College-exclusive network = higher trust; integrated escrow + proof workflow'],
        ['WhatsApp / Telegram groups', 'Zero friction, ubiquitous', 'No trust/escrow/payments; no dispute resolution; spam', 'Structured workflow, ratings, payments, safety'],
        ['Upwork / Fiverr', 'Global reach, established brand', 'Not student-focused; high commission (20%); complex', 'Simpler tasks, local campus focus, lower commission (10%)'],
        ['Urban Company', 'Trusted brand, trained professionals', 'Service provider model (not P2P); higher prices', 'Peer-to-peer pricing; students helping students'],
        ['College notice boards / word-of-mouth', 'Free, zero tech barrier', 'No scale, no tracking, no accountability', 'Digital reach, tracking, accountability, analytics'],
    ]
)

doc.add_paragraph()

add_heading_styled('Mitigation', level=3)
add_bullet('Focus on college-exclusive networks: trust is higher when both parties belong to the same institution.')
add_bullet('Integrated escrow + proof + rating workflow is a complete package competitors lack for the campus segment.')
add_bullet('First-mover advantage in each campus: once liquidity is established, switching costs increase for users.')
add_bullet('Target colleges ignored by larger players (tier-2 and tier-3 cities) where student gig demand is growing fastest.')

# --- 2.7 ---
add_heading_styled('2.7 Regulatory & Compliance Risk', level=2)

add_heading_styled('Key Risks', level=3)
add_bullet('Student labor laws: regulations around minors (under-18 students) earning income through platform work.')
add_bullet('Payment and finance regulations: operating a credit/escrow system may require NBFC-P2P registration with RBI if subs are treated as monetary value.')
add_bullet('Data protection: compliance with India\'s Digital Personal Data Protection Act (DPDP) 2023 for handling student PII.')
add_bullet('Tax compliance: TDS on payments, GST on platform commission, income tax reporting for high-earning students.')
add_bullet('Platform liability: legal responsibility for disputes, fraud, or damages arising from tasks completed through the platform.')

add_heading_styled('Mitigation', level=3)
add_bullet('Legal consultation specific to marketplace/platform liability and student employment classification.')
add_bullet('Terms of Service and Privacy Policy drafted by a lawyer specializing in Indian tech/platform law.')
add_bullet('Age gating: require users to confirm 18+ or require parental consent for minors.')
add_bullet('Treat "subs" as platform credits/gamification tokens, not currency, until proper financial licensing is obtained.')
add_bullet('Budget line item (INR 7.5L) for legal and compliance in the funding plan.')

# --- 2.8 ---
add_heading_styled('2.8 Risk Mitigation Summary Matrix', level=2)

add_table_with_data(
    ['Risk Category', 'Severity', 'Likelihood', 'Risk Level', 'Primary Mitigation'],
    [
        ['Marketplace Liquidity (Cold Start)', 'High', 'High', 'CRITICAL', 'Phased campus rollout; seed both sides; ambassador program'],
        ['Trust & Safety (Fraud/Disputes)', 'High', 'Medium', 'HIGH', 'College email verification; escrow; ratings; proof workflow'],
        ['Payment & Escrow', 'High', 'Medium', 'HIGH', 'DB constraints; audit logs; phased payment rollout'],
        ['Operational & Support', 'Medium', 'High', 'HIGH', 'Community moderation; admin tooling; clear policies'],
        ['Technical & Security', 'High', 'Low', 'MEDIUM', 'RLS policies; encryption; CI/CD; security audits'],
        ['Competitive', 'Medium', 'Medium', 'MEDIUM', 'College-exclusive focus; integrated workflow; tier-2/tier-3 targeting'],
        ['Regulatory & Compliance', 'Medium', 'Low', 'MEDIUM', 'Legal consultation; DPDP compliance; age gating'],
    ]
)

doc.add_page_break()

# ============================================================================
# 3. MARKET SIZING
# ============================================================================
add_heading_styled('3. Market Sizing', level=1)

doc.add_paragraph(
    'The following market sizing uses a top-down approach based on publicly available data from India\'s '
    'Ministry of Education, NITI Aayog, TimBuckDo\'s Doers\' Report 2025, and global marketplace benchmarks.'
)

# --- 3.1 ---
add_heading_styled('3.1 Total Addressable Market (TAM)', level=2)

doc.add_paragraph(
    'The TAM is defined as the total value of peer-to-peer task transactions among college students in India.'
)

add_heading_styled('India\'s Higher Education Landscape', level=3)

add_table_with_data(
    ['Metric', 'Value', 'Source'],
    [
        ['Total college students (India)', '~43 million', 'Ministry of Education (AISHE 2023-24)'],
        ['Total higher education institutions', '~43,800', 'Ministry of Education (AISHE 2023-24)'],
        ['Students in private colleges', '~25 million', 'Estimated (~58% of total enrollment)'],
        ['Students in tier-1 cities', '~8 million', 'Estimated (metros + large cities)'],
        ['Students in tier-2 cities', '~12 million', 'Estimated'],
        ['Students in tier-3+ cities/towns', '~23 million', 'Estimated'],
        ['Smartphone penetration among students', '~75-80%', 'Kantar/IMRB reports'],
        ['Average monthly student living expense (tier-1)', '₹16,500 - ₹43,000', 'TimBuckDo Doers\' Report 2025'],
        ['Average monthly student living expense (tier-2/3)', '₹10,300 - ₹20,000', 'TimBuckDo Doers\' Report 2025'],
    ]
)

doc.add_paragraph()

add_heading_styled('TAM Calculation', level=3)

doc.add_paragraph(
    'We estimate the TAM based on the addressable student population multiplied by average gig earnings. '
    'TimBuckDo\'s Doers\' Report 2025 reports average monthly student gig payout of ₹8,000 across their '
    'platform of 4.5 lakh students. Using a conservative penetration assumption:'
)

add_table_with_data(
    ['Parameter', 'Conservative', 'Moderate', 'Aggressive'],
    [
        ['Addressable student population (smartphone + willing to gig)', '5 million (12%)', '10 million (23%)', '15 million (35%)'],
        ['Average annual spend per student on gig tasks', '₹15,000', '₹25,000', '₹40,000'],
        ['Platform commission (Neuva take rate)', '10%', '10%', '12%'],
        ['Implied TAM (annual gross transaction value)', '₹75,000 Cr (~$9B)', '₹2,50,000 Cr (~$30B)', '₹6,00,000 Cr (~$72B)'],
    ]
)

doc.add_paragraph()
p = doc.add_paragraph()
run = p.add_run('TAM Estimate: ₹75,000 Cr - ₹6,00,000 Cr ($9B - $72B)')
run.bold = True
run.font.color.rgb = RGBColor(0x1a, 0x3c, 0x6e)

doc.add_paragraph(
    'This represents the total value of peer-to-peer task transactions that could theoretically be '
    'captured if every eligible student participated. The conservative estimate is most realistic for '
    'near-term planning.'
)

# --- 3.2 ---
add_heading_styled('3.2 Serviceable Addressable Market (SAM)', level=2)

doc.add_paragraph(
    'The SAM narrows the TAM to the segment Neuva can realistically serve: students in colleges where '
    'Neuva can establish operations within 3 years, focusing on colleges with strong smartphone penetration '
    'and active student communities.'
)

add_table_with_data(
    ['Parameter', 'Conservative', 'Moderate', 'Aggressive'],
    [
        ['Target colleges (year 1-3)', '50 (pilot)', '200', '500'],
        ['Average students per target college', '5,000', '8,000', '12,000'],
        ['Active platform penetration (of college)', '8%', '12%', '20%'],
        ['Active users served', '20,000', '1,92,000', '12,00,000'],
        ['Avg. annual transactions per active user', '₹12,000', '₹18,000', '₹30,000'],
        ['SAM (annual GTV)', '₹24 Cr ($2.9M)', '₹346 Cr ($42M)', '₹3,600 Cr ($432M)'],
    ]
)

doc.add_paragraph()
p = doc.add_paragraph()
run = p.add_run('SAM Estimate (3-year): ₹24 Cr - ₹3,600 Cr ($2.9M - $432M)')
run.bold = True
run.font.color.rgb = RGBColor(0x1a, 0x3c, 0x6e)

doc.add_paragraph(
    'The moderate scenario (200 colleges, ~2 lakh active users) is the most achievable 3-year target '
    'with the requested funding of INR 75L.'
)

# --- 3.3 ---
add_heading_styled('3.3 Serviceable Obtainable Market (SOM)', level=2)

doc.add_paragraph(
    'The SOM represents the share of SAM Neuva can realistically capture given competition, budget, '
    'and execution constraints. This is the basis for revenue projections.'
)

add_table_with_data(
    ['Year', 'Colleges Live', 'Active Users', 'GTV per User (Annual)', 'Total GTV', 'Platform Revenue (10%)', 'Market Share of SAM'],
    [
        ['Year 1', '5-10', '2,000 - 5,000', '₹6,000', '₹1.2 - 3 Cr', '₹12 - 30 Lakhs', '<1%'],
        ['Year 2', '25-50', '15,000 - 40,000', '₹10,000', '₹15 - 40 Cr', '₹1.5 - 4 Cr', '~1-2%'],
        ['Year 3', '100-200', '75,000 - 2,00,000', '₹15,000', '₹112 - 300 Cr', '₹11 - 30 Cr', '~5-10%'],
    ]
)

doc.add_paragraph()
p = doc.add_paragraph()
run = p.add_run('SOM Estimate (Year 3): ¥112 Cr - ¥300 Cr GTV, ¥11-30 Cr Revenue')
run.bold = True
run.font.color.rgb = RGBColor(0x1a, 0x3c, 0x6e)

# --- 3.4 ---
add_heading_styled('3.4 Market Growth Drivers', level=2)

add_heading_styled('Structural Tailwinds', level=3)

add_bullet('India\'s gig economy is growing at 17% CAGR and projected to reach 23.5 million workers by 2030 (NITI Aayog).')
add_bullet('India leads global gig economy growth at 21% CAGR (CMR data).')
add_bullet('Student gig work is shifting from "pocket money" to "survival income" — TimBuckDo reports 40-100% of living costs covered by gig earnings for tier-2 city students.')
add_bullet('Smartphone penetration among Indian students is 75-80% and growing.')
add_bullet('UPI and digital payments adoption removes friction for on-platform transactions.')
add_bullet('Rising college costs are driving students to seek additional income sources.')

add_heading_styled('Platform-Specific Catalysts', level=3)
add_bullet('College email exclusivity creates trust — a key differentiator from open gig platforms.')
add_bullet('Campus network effects: once a college reaches critical mass, organic word-of-mouth drives adoption.')
add_bullet('Semester-based usage cycles: predictable demand spikes (exam season for tutoring, assignment help; semester start for buying/selling).')

# --- 3.5 ---
add_heading_styled('3.5 Competitive Landscape', level=2)

doc.add_paragraph(
    'The student gig platform space in India is still nascent but rapidly growing. Below is a '
    'comparative analysis of key players:'
)

add_table_with_data(
    ['Player', 'Focus', 'Users', 'Funding', 'Business Model', 'Campus-Exclusive?'],
    [
        ['TimBuckDo', 'Student gigs (broad)', '4.5L+ students', 'Series A (undisclosed)', 'Commission + premium listings', 'No (any student)'],
        ['GigHour', 'Hourly/part-time jobs', '~50k+ (est.)', 'Bootstrapped / seed', 'Job listing fees', 'No'],
        ['Upwork India', 'Professional freelancing', 'Large (global)', 'Public company', '20% commission', 'No'],
        ['Fiverr', 'Micro-services', 'Large (global)', 'Public company', '20-25% commission', 'No'],
        ['WhatsApp Groups', 'Informal campus tasks', 'Ubiquitous', 'N/A', 'Free (zero revenue model)', 'Often college-specific'],
        ['Neuva', 'Campus P2P tasks', 'Pre-revenue', 'Seeking ¥75L seed', '10% commission + premium', 'Yes (college email)'],
    ]
)

doc.add_paragraph()
doc.add_paragraph(
    'Key insight: No existing player combines (a) college-exclusive networks, (b) integrated escrow, '
    '(c) proof-of-completion workflow, and (d) in-app chat. Neuva\'s integrated workflow is a '
    'differentiator that reduces fraud and increases trust relative to fragmented alternatives.'
)

# --- 3.6 ---
add_heading_styled('3.6 Revenue Projections', level=2)

doc.add_paragraph(
    'Based on the SOM model and assuming the requested INR 75L funding, the following revenue '
    'projections use the moderate growth scenario:'
)

add_heading_styled('Revenue Streams', level=3)

add_table_with_data(
    ['Revenue Stream', 'Year 1', 'Year 2', 'Year 3', 'Notes'],
    [
        ['Platform commission (10%)', '¥12-30L', '¥1.5-4 Cr', '¥11-30 Cr', 'On completed task value'],
        ['Premium subscriptions (¥299/mo)', '¥0.5-1L', '¥5-15L', '¥25-60L', '~5% power user conversion'],
        ['Featured task listings (¥99/task)', '¥0.5-1L', '¥3-8L', '¥12-25L', '~3% of tasks upgraded'],
        ['Promoted helper profiles (¥199/mo)', 'Negligible', '¥2-5L', '¥10-20L', 'Top-rated helpers'],
        ['Total Revenue', '¥13-32L', '¥2.5-5 Cr', '¥19-35 Cr', ''],
        ['Gross Margin', '~70%', '~75%', '~80%', 'Platform commissions are high margin'],
    ]
)

doc.add_paragraph()

add_heading_styled('Unit Economics (Year 3 Moderate Scenario)', level=3)
add_table_with_data(
    ['Metric', 'Value'],
    [
        ['Average revenue per paying user (ARPU)', '¥1,200 - ¥1,800/yr'],
        ['Customer acquisition cost (CAC)', '¥150 - ¥300 (organic-heavy via referrals)'],
        ['LTV:CAC ratio', '8:1 to 12:1 (healthy for marketplace)'],
        ['Platform commission take rate', '10%'],
    ]
)

# --- 3.7 ---
add_heading_styled('3.7 Valuation Benchmarks', level=2)

doc.add_paragraph(
    'Peer-to-peer marketplace valuations in India and globally provide useful benchmarks for Neuva\'s '
    'potential valuation trajectory:'
)

add_table_with_data(
    ['Company', 'Sector', 'Revenue Multiple', 'Notes'],
    [
        ['Urban Company (India)', 'Home services', '~8-12x ARR (private)', 'Marketplace model, ~$2.8B peak valuation'],
        ['TimBuckDo (India)', 'Student gigs', 'Undisclosed', 'Closest competitor; raised Series A 2024-25'],
        ['Fiverr (Global)', 'Micro-services', '~3-5x revenue (public)', 'Public comp, $500M+ revenue'],
        ['Upwork (Global)', 'Freelance', '~3-4x revenue (public)', 'Public comp, $700M+ revenue'],
        ['TaskRabbit (US)', 'Local tasks', 'Acquired by IKEA (2017)', '~$30-50M est. at acquisition (smaller scale)'],
        ['Neuva (projected Year 3)', 'Campus tasks', '10-15x ARR (seed stage target)', 'Comparable to early-stage marketplace multiples'],
    ]
)

doc.add_paragraph()
doc.add_paragraph(
    'If Neuva achieves ¥3 Cr revenue in Year 3 with strong growth trajectory (>100% YoY), '
    'a seed-stage marketplace multiple of 10-15x would imply a valuation of ¥30-45 Cr ($3.6-5.4M) '
    'by end of Year 3, representing a 4-6x return on the ¥75L seed investment.'
)

doc.add_page_break()

# ============================================================================
# 4. KEY TAKEAWAYS
# ============================================================================
add_heading_styled('4. Key Takeaways for Investors', level=1)

doc.add_paragraph(
    '1. Large and Growing Market: India\'s student gig economy is expanding at 17%+ CAGR, driven by '
    'rising living costs, smartphone penetration, and changing attitudes toward student work. The TAM '
    'ranges from ¥75,000 Cr to ¥6,00,000 Cr.'
)

doc.add_paragraph(
    '2. Clear Differentiation: No competitor combines college-exclusive networks with integrated escrow, '
    'proof-of-completion, and in-app chat. Neuva\'s trust-first approach addresses the core failure of '
    'informal campus task markets (WhatsApp groups, notice boards).'
)

doc.add_paragraph(
    '3. Managed Risk Profile: The risk matrix identifies marketplace liquidity as the critical risk, '
    'with a clear mitigation strategy of phased campus rollout, seeded liquidity, and ambassador programs. '
    'Payment and trust risks are addressed through architecture (escrow, proof verification, ratings).'
)

doc.add_paragraph(
    '4. Capital-Efficient Path: The ¥75L seed ask funds 12 months of focused execution. The moderate '
    'SOM scenario shows a path to ¥11-30 Cr in platform revenue by Year 3, implying a potential '
    'valuation of ¥30-45 Cr and a 4-6x return on seed investment.'
)

doc.add_paragraph(
    '5. Market Timing: Student gig work has crossed the chasm from "pocket money" to "survival income" '
    '(TimBuckDo Doers\' Report 2025). The post-COVID normalization of platform work, combined with '
    'India\'s demographic dividend, creates a narrow window for first-mover advantage in the campus '
    'task marketplace segment.'
)

doc.add_paragraph()

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('— End of Document —')
run.font.color.rgb = RGBColor(0x88, 0x88, 0x88)
run.italic = True

# ============================================================================
# SAVE
# ============================================================================
output_path = os.path.join(os.path.dirname(__file__), 'NEUVA_Risk_Analysis_Market_Sizing.doc')
doc.save(output_path)
print(f'Document saved to: {output_path}')
