import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"

import { Wordmark } from "@/components/brand/logo"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How PostOS collects, uses, shares and protects your information.",
}

// Keep in step with the website's copy (postos-space/postos: app/privacy/page.tsx).
// Review these with whoever signs off on legal before publishing a new version.
const EFFECTIVE_DATE = "11 October 2026"
const CONTACT_EMAIL = "privacy@postos.space"

/** Public URL is the Privacy Policy URL for the Meta, Google, TikTok, Pinterest and Dribbble app reviews. */
export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-bg text-fg">
      <div className="mx-auto max-w-[760px] px-4 py-12 sm:px-8 sm:py-16">
        <Link href="/" aria-label="PostOS home" className="inline-block">
          <Wordmark className="h-6" />
        </Link>

        <header className="mt-10 border-b border-line pb-8">
          <h1 className="text-[34px] leading-tight font-medium tracking-[-0.01em]">Privacy Policy</h1>
          <p className="mt-3 font-mono text-[12px] tracking-[0.02em] text-faint">Effective {EFFECTIVE_DATE}</p>
          <p className="mt-6 text-muted">
            PostOS (“PostOS”, “we”, “us”) is an AI social-media workspace. It helps teams draft, adapt, approve,
            schedule, publish and measure posts across social networks. This policy covers our website, postos.space,
            and the PostOS app. It explains what information we collect, why we collect it, who we share it with, and
            the choices you have.
          </p>
        </header>

        <nav aria-label="Contents" className="mt-8">
          <ol className="grid gap-1.5 text-[14px] text-muted sm:grid-cols-2">
            {SECTIONS.map((section, index) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className={LINK}>
                  {index + 1}. {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {SECTIONS.map((section, index) => (
          <section key={section.id} id={section.id} className="mt-12 scroll-mt-8">
            <h2 className="text-[21px] font-medium tracking-[-0.005em]">
              {index + 1}. {section.title}
            </h2>
            <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-fg-soft [&_strong]:font-medium [&_strong]:text-fg">
              {section.body}
            </div>
          </section>
        ))}

        <footer className="mt-16 border-t border-line pt-6 font-mono text-[11px] tracking-[0.02em] text-faint">
          © {new Date().getFullYear()} PostOS · <Link href="/signup" className={LINK}>Create an account</Link>
        </footer>
      </div>
    </main>
  )
}

const LINK =
  "underline decoration-line-strong underline-offset-[3px] transition-colors hover:text-fg hover:decoration-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"

function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className={LINK} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

const Mail = () => (
  <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>
    {CONTACT_EMAIL}
  </a>
)

function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5 marker:text-faint">{children}</ul>
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-[10px] border border-line">
      <table className="w-full min-w-[520px] text-left text-[14px]">
        <thead className="bg-surface/40 text-fg">
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col" className="px-3.5 py-2.5 font-medium">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-t border-line align-top">
              {row.map((cell, c) => (
                <td key={c} className="px-3.5 py-2.5">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "information-we-collect",
    title: "Information we collect",
    body: (
      <>
        <p>
          <strong>When you visit postos.space.</strong> Usage analytics through PostHog: the pages you view, the demo
          controls you use, and your approximate location, browser and device. If you book a demo, the name, email and
          details you enter go to Cal.com, our scheduling provider. If you type your email into our “book a demo” form,
          we pass it to Cal.com only to pre-fill the booking.
        </p>
        <p>
          <strong>Account information.</strong> Your name, email address and password when you sign up for the app. We
          store only a one-way hash of your password (argon2id), never the password itself.
        </p>
        <p>
          <strong>Workspace and brand content.</strong> What you put into PostOS: brand profiles (tone, audience,
          industry, guidelines, do and don’t lists), campaigns, drafts, captions, scheduled and published posts, the
          images and videos you upload, and your conversations with the PostOS assistant.
        </p>
        <p>
          <strong>Connected social accounts.</strong> When you connect a social account, we receive and store the
          platform’s account ID, account name, profile picture, follower count and the permissions you granted, along
          with the access and refresh tokens that let us act for you. Tokens are encrypted before they are stored. We
          also store analytics for that account and for posts published through PostOS, such as impressions, reach,
          views, likes, comments and shares.
        </p>
        <p>
          <strong>Payment information.</strong> Your plan, billing period, amount, currency and the order and payment
          references from our payment processor, Razorpay. Card, UPI and bank details go directly to Razorpay; PostOS
          never receives or stores them.
        </p>
        <p>
          <strong>Session and technical information.</strong> When you sign in we record the IP address and browser
          (user agent) of that session so you and we can spot unfamiliar sign-ins. Our servers also keep standard
          request logs for security and debugging.
        </p>
        <p>
          <strong>Public information about other businesses.</strong> If you use competitor and trend research, PostOS
          reads publicly available information about the business or creator Instagram accounts you name (or approve
          from our suggestions), such as their public posts, captions, hashtags, and like, comment and view counts.
          It does this through Meta’s official Business Discovery API. We do not collect information about private
          individuals’ accounts.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use",
    title: "How we use your information",
    body: (
      <List>
        <li>To provide PostOS: create your workspace, draft and adapt posts, run approvals, schedule and publish to the accounts you connect, and show you analytics.</li>
        <li>To publish only what you approve. PostOS publishes to a social account only after someone in your workspace with permission approves the post.</li>
        <li>To suggest content: studying how your past posts performed and what is working for the accounts you track, so the assistant can propose better posts.</li>
        <li>To process payments and keep billing records.</li>
        <li>To understand how people use our website so we can improve it, and to schedule the demos you book.</li>
        <li>To keep the service secure: authentication, abuse and fraud prevention, rate limiting and troubleshooting.</li>
        <li>To communicate with you about your account, security and important changes to the service.</li>
        <li>To meet legal obligations and enforce our terms.</li>
      </List>
    ),
  },
  {
    id: "ai",
    title: "How PostOS uses AI",
    body: (
      <>
        <p>
          PostOS uses large language models and image models to write, adapt and check posts. To do this, we send the
          relevant content to our AI providers: your prompts, brand profile, drafts, assistant conversations, and the
          performance and public competitor signals the assistant needs. Our providers today are{" "}
          <strong>Google (Gemini API)</strong>, <strong>Anthropic (Claude API)</strong> and an image-generation service
          we run on <strong>Cloudflare</strong>.
        </p>
        <p>
          These providers process the content to return a result for us, under their commercial API terms. We do not sell
          your content, and we do not use it to train AI models of our own. AI output can be wrong, so PostOS always
          puts drafts in front of a person for approval before anything is published.
        </p>
      </>
    ),
  },
  {
    id: "social-platforms",
    title: "Data from social platforms",
    body: (
      <>
        <p>
          You choose which accounts to connect: X, Facebook, Instagram, LinkedIn, Threads, Bluesky, Mastodon, YouTube,
          TikTok, Pinterest and Dribbble. We request only the permissions needed to publish your posts and read their
          analytics. We use the data we receive only to provide PostOS features to you, and we do not sell it or use it
          for advertising.
        </p>
        <p>
          You can disconnect an account in PostOS at any time. Doing so deletes the stored access and refresh tokens
          straight away. You can also revoke PostOS’s access from the platform itself:
        </p>
        <List>
          <li><A href="https://myaccount.google.com/connections">Google / YouTube</A></li>
          <li><A href="https://www.facebook.com/settings?tab=business_tools">Facebook and Instagram (Business Integrations)</A></li>
          <li><A href="https://x.com/settings/connected_apps">X (Connected apps)</A></li>
          <li><A href="https://www.linkedin.com/psettings/permitted-services">LinkedIn (Permitted services)</A></li>
          <li>TikTok, Pinterest, Threads, Dribbble, Bluesky and Mastodon: in each app’s security, apps or connected services settings.</li>
        </List>
        <p>
          <strong>YouTube.</strong> PostOS uses YouTube API Services. By connecting a YouTube channel you agree to be
          bound by the <A href="https://www.youtube.com/t/terms">YouTube Terms of Service</A>, and Google’s handling of
          your data is described in the <A href="https://policies.google.com/privacy">Google Privacy Policy</A>. When you
          disconnect YouTube or revoke access, we delete the tokens immediately and delete the other YouTube data we
          stored within 30 days, unless you reconnect.
        </p>
        <p>
          <strong>Google API data.</strong> PostOS’s use and transfer to any other app of information received from
          Google APIs will adhere to the{" "}
          <A href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</A>,
          including the Limited Use requirements.
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "How we share information",
    body: (
      <>
        <p>We do not sell or rent your personal information. We share it only in these cases:</p>
        <Table
          head={["Who", "Why", "What"]}
          rows={[
            ["Amazon Web Services", "App hosting, databases, file storage, job queues", "All app data (stored in India, ap-south-1, unless noted)"],
            ["Cloudflare", "Website hosting, image generation, file storage and delivery", "Website requests, image prompts, generated and uploaded media"],
            ["Google (Gemini API)", "AI writing and checks", "Content described in “How PostOS uses AI”"],
            ["Anthropic (Claude API)", "AI writing, tagging and brand checks", "Content described in “How PostOS uses AI”"],
            ["Razorpay", "Payment processing", "Order amount, currency, plan and internal account IDs; the payment details you enter in Razorpay’s checkout"],
            ["PostHog", "Website analytics and error reports", "Pages viewed, clicks on the demo, approximate location, browser and device"],
            ["Cal.com", "Demo scheduling", "The name, email and notes you enter when booking"],
            ["Social platforms you connect", "Publishing and analytics", "The posts and media you approve, API requests for your analytics"],
          ]}
        />
        <p>
          Images on our website are served by Unsplash, which receives your IP address and browser details when they
          load. We may also share information when the law requires it, to protect the rights, safety and property of
          PostOS, our users or others, or as part of a merger, acquisition or sale of assets. In that case we will tell
          you before your information becomes subject to a different privacy policy.
        </p>
        <p>
          Inside a workspace, your name, the posts you create and approve, and the content you upload are visible to the
          other members of that workspace.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and local storage",
    body: (
      <>
        <p>
          We do not use advertising cookies. Our website uses PostHog analytics cookies; the PostOS app uses only what it
          needs to keep you signed in and remember your settings.
        </p>
        <Table
          head={["Name", "Where", "Purpose", "Lasts"]}
          rows={[
            [<code key="ph">ph_*_posthog</code>, "Website cookie", "Counts visits and sessions (PostHog analytics)", "Up to 1 year"],
            [<code key="theme">postos-theme</code>, "Website local storage", "Remembers light or dark mode", "Until you clear it"],
            [<code key="at">postos_at</code>, "App cookie (httpOnly)", "Keeps you signed in", "15 minutes"],
            [<code key="rt">postos_rt</code>, "App cookie (httpOnly)", "Renews your session", "30 days"],
            [<code key="ui">postos.ui.v2</code>, "App local storage", "Remembers your selected workspace and brand", "Until you log out"],
            ["Theme", "App local storage", "Remembers light or dark mode", "Until you clear it"],
          ]}
        />
        <p>
          You can block or delete cookies in your browser settings; the website still works without them. Cal.com and
          Razorpay may set their own cookies when their windows open. Those are covered by their privacy policies.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep information",
    body: (
      <List>
        <li><strong>Account and workspace content:</strong> for as long as your account is active, or until you delete it.</li>
        <li><strong>Social account tokens:</strong> until you disconnect the account, when they are deleted immediately.</li>
        <li><strong>Sign-in sessions:</strong> up to 30 days, or until you log out.</li>
        <li><strong>Competitor and trend research data:</strong> deleted automatically after 90 days.</li>
        <li><strong>Website analytics:</strong> for the retention period of our PostHog plan, or until you ask us to delete it.</li>
        <li><strong>Payment records:</strong> as long as tax and accounting laws require.</li>
        <li>
          <strong>After you delete your account:</strong> we delete or anonymise your personal information within 30 days,
          except what we must keep by law. Copies in backups are removed as those backups expire.
        </li>
      </List>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights and choices",
    body: (
      <>
        <p>
          Depending on where you live, including under India’s Digital Personal Data Protection Act, 2023 and the EU
          and UK GDPR, you may have the right to:
        </p>
        <List>
          <li>access the personal information we hold about you and get a copy of it;</li>
          <li>correct or update it;</li>
          <li>delete it;</li>
          <li>withdraw consent you have given, for example by disconnecting a social account;</li>
          <li>object to or restrict certain processing;</li>
          <li>nominate someone to exercise these rights for you if you are unable to; and</li>
          <li>complain to your local data protection authority.</li>
        </List>
        <p>
          You can edit your profile, brand content and posts, delete uploads and conversations, and disconnect social
          accounts in the app. For anything else, email <Mail />. We will respond within 30 days and may need to confirm
          your identity first.
        </p>
      </>
    ),
  },
  {
    id: "delete-your-data",
    title: "How to delete your data",
    body: (
      <>
        <p>To delete your PostOS account and the data linked to it, including data received from Facebook, Instagram, Threads, YouTube or any other connected platform:</p>
        <ol className="list-decimal space-y-2 pl-5 marker:text-faint">
          <li>Email <Mail /> from the address you signed up with, with the subject “Delete my account”.</li>
          <li>We confirm the request and delete your account, workspace content, connected-account tokens and analytics within 30 days.</li>
          <li>We email you when the deletion is complete.</li>
        </ol>
        <p>
          To remove only one platform’s data, disconnect that account in PostOS under Connections, or revoke PostOS’s
          access in that platform’s settings (see “Data from social platforms”), then email us if you also want its
          stored posts and analytics deleted.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        We protect your information with encryption in transit (HTTPS), encryption of social-account tokens at rest,
        hashed passwords and API keys, httpOnly session cookies, role-based access inside workspaces and restricted
        access to production systems. No system is perfectly secure. If we learn of a breach that affects your personal
        information, we will notify you and the relevant authorities as the law requires.
      </p>
    ),
  },
  {
    id: "international",
    title: "International transfers",
    body: (
      <p>
        We store app data in India. Some of our providers, including our AI, analytics and scheduling providers, process
        data in other countries such as the United States. When we transfer data abroad, we rely on our providers’ contractual
        commitments to protect it and comply with the transfer rules that apply to us.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        PostOS is a business tool and is not meant for anyone under 18. We do not knowingly collect personal information
        from children. If you believe a child has given us information, email <Mail /> and we will delete it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We will update this page when our practices change and revise the effective date above. If a change is
        significant, we will also tell you by email or in the app before it takes effect.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact and grievances",
    body: (
      <p>
        Questions, requests or complaints about privacy go to our grievance officer at <Mail />. We acknowledge
        complaints within 72 hours and aim to resolve them within 30 days.
      </p>
    ),
  },
]
