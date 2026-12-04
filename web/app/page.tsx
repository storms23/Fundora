import type { Metadata } from "next";
import Image from "next/image";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Fundora for Android | Community awards",
  description: "Follow community awards from private evidence to independent review and payment on Stellar Testnet. Find Android release and project invitation details.",
};

export default function HomePage() {
  const release = process.env.FUNDORA_ANDROID_APK_URL;
  const apk = release && URL.canParse(release) ? new URL(release) : null;
  const download = apk?.protocol === "https:" && !apk.username && !apk.password ? apk.href : null;
  return (
    <div className={s.page}>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className={s.nav}>
        <Image src="/fundora/wordmark.webp" alt="Fundora" width={126} height={20} />
        <nav aria-label="Primary">
          <a href="#awards">How it works</a>
          <a href="#android">Android release</a>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <section className={s.hero}>
          <div>
            <p className={s.eyebrow}>Fundora for Android</p>
            <h1>Fund the work.<br /><em>See the proof.</em></h1>
            <p className={s.intro}>Fundora helps community projects connect awards to completed work. Recipients submit evidence, independent verifiers review it, and sponsors authorize payment.</p>
            <a className={s.cta} href="#android">Check Android availability <span aria-hidden="true">↓</span></a>
          </div>
          <figure className={s.photo}>
            <Image src="/fundora/workshop.webp" alt="Hands working together at a community workshop table" width={960} height={640} sizes="(max-width: 720px) 90vw, 42vw" priority />
            <figcaption>Illustrative community workshop</figcaption>
          </figure>
        </section>
        <section id="awards" className={s.workflow}>
          <div>
            <p className={s.eyebrow}>Open. Verify. Transact.</p>
            <h2>One award,<br />from start to finish.</h2>
            <p>Each award holds 20 Testnet XLM. Testnet assets have no monetary value.</p>
          </div>
          <ol>
            <li><strong>A sponsor sets the terms</strong><span>The sponsor names a recipient, sets the deadline and funds the award.</span></li>
            <li><strong>The recipient shows the work</strong><span>They send private completion evidence for the assigned verifier to review.</span></li>
            <li><strong>The verifier checks the evidence</strong><span>An independent review records whether the work meets the original terms.</span></li>
            <li><strong>The sponsor releases payment</strong><span>Once approved, the sponsor signs the payout to the enrolled recipient.</span></li>
          </ol>
        </section>
        <section id="android" className={s.release}>
          <div>
            <p className={s.eyebrow}>Stellar Testnet</p>
            <h2>Get Fundora for Android</h2>
            {download
              ? <a className={s.cta} href={download}>Download Android APK</a>
              : <p className={s.status}>Public APK pending release</p>}
            <p>To join a project as a recipient or verifier, ask its sponsor for an invitation.</p>
            <details><summary>Already using Fundora?</summary>
              <p>Existing Testnet participants can use a compatible preview to view awards and submit evidence when their server enables mobile access. Browser workspaces have closed. Use the latest approved build for account setup and signing with an enrolled phone wallet.</p>
            </details>
          </div>
          <figure>
            <Image src="/fundora/android-preview.webp" width={1720} height={945} sizes="(max-width: 720px) 90vw, 43vw" alt="Four earlier Android screens showing sign-in, an award list, a synthetic award and evidence upload" />
            <figcaption>Earlier Android preview with a synthetic project</figcaption>
          </figure>
        </section>
      </main>
      <footer className={s.footer}><span>Fundora · Open. Verify. Transact.</span><a href="#main">Back to top ↑</a></footer>
    </div>
  );
}
