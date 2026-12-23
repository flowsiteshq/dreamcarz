import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { dollars, getVehicleRentalRate } from "@/lib/rentalRates";
import "./purpose.css";
export default function Home(){
 return <div className="dc-home"><Navigation/><main className="dc-purpose">
<div className="hero">
<div className="wrap hero-grid">
<div>
<p className="eyebrow">Congratulations!</p>
<h1>You have discovered the <span>best rental program on the planet!</span></h1>
<p className="lead"><strong>Why just rent a car when you can rent with a purpose?</strong> At Dream Carz, your rental payment can be a step toward a better financial and transportation future.</p>
<div className="actions"><a className="btn primary" href="/fleet">Find my vehicle</a><a className="btn ghost" href="/get-started?program=rent-to-own">Apply now</a><a className="btn ghost concierge-trigger"  data-topic="general" href="/concierge">Ask our AI Concierge</a></div>
<div className="pills"><span>No hard credit check for Rent-to-Own</span><span>Build your TrustScore™</span><span>Earn toward ownership</span></div>
</div>
<div className="hero-visual">
<img src="/drives/holiday-collection.webp" alt="Three vehicles with red Christmas bows in a bright winter setting"/>
<div className="photo-tag"><strong>Your past doesn't define your future.</strong><small>Your dream. Your journey. Your Dream Carz.</small></div>
</div>
</div>
</div>
<div className="strip"><div className="wrap">
<h2 className="payment-benefit-title">Every on-time, verified rental payment can:</h2>
<div className="benefit-strip payment-benefits">
<div><strong><span className="benefit-num">1.</span> Help build your good credit standing with Dream Carz.</strong></div>
<div><strong><span className="benefit-num">2.</span> Earn eligible credits toward ownership.</strong></div>
<div><strong><span className="benefit-num">3.</span> Help build personal credit history through Credit Builder™.*</strong></div>
</div><p className="payment-note">*Personal credit building requires enrollment in an eligible Credit Builder account with qualifying reportable payment activity. Score increases are not guaranteed. TrustScore and ownership credits are separate from personal credit bureau reporting.</p>
</div></div>
<section id="concierge" className="concierge"><div className="wrap concierge-grid">
<div className="concierge-copy"><p className="eyebrow">Your personal Dream Carz AI Concierge</p><h2>Have questions?<br/><span>We have answers.</span></h2><p>Not sure which program fits your needs? Let our Concierge guide you through your options and help you take the next step. Tell us a little about yourself first so we can personalize your experience and follow up with you.</p><a className="btn primary concierge-trigger"  data-topic="general" href="/concierge">Start a conversation</a></div>
<div className="question-panel"><h3>What can we help you with?</h3><div className="question-grid">
<a  className="question concierge-trigger" data-topic="rent" href="/concierge?ask=How does Rent-to-Own work?">How does Rent-to-Own work?</a>
<a  className="question concierge-trigger" data-topic="trust" href="/concierge?ask=How do I build my TrustScore?">How do I build my TrustScore?</a>
<a  className="question concierge-trigger" data-topic="credit" href="/concierge?ask=How can I build personal credit?">How can I build personal credit?</a>
<a  className="question concierge-trigger" data-topic="down" href="/concierge?ask=What goes toward ownership?">What goes toward ownership?</a>
<a  className="question concierge-trigger" data-topic="rates" href="/concierge?ask=What are the rental rates?">What are the rental rates?</a>
<a  className="question concierge-trigger" data-topic="vehicle" href="/concierge?ask=Which vehicle is right for me?">Which vehicle is right for me?</a>
</div><p className="question-caption">Get help with vehicles, payments, deposits, mileage, credit-building and ownership.</p></div>
</div></section>
<section className="path" id="rent-to-own"><div className="wrap">
<div className="section-heading"><div><p className="eyebrow">Rent to Own</p><h2>Every payment can move you forward.</h2></div><p>Traditional rental companies normally charge you for using a vehicle. With Dream Carz, you can build a relationship, establish good credit standing with us, and earn eligible ownership credits as you drive.</p></div>
<div className="step-grid">
<article className="step"><div className="symbol" aria-hidden="true">✓</div><h3 className="step-name">Get behind the wheel.</h3><p>Choose a vehicle, review your rental terms and start driving. Rent-to-Own requires authorization for a soft credit inquiry; no hard credit inquiry is required.</p></article>
<article className="step"><div className="symbol" aria-hidden="true">$</div><h3 className="step-name">Build ownership credits.</h3><p><strong>Up to 50%</strong> of eligible rental payments may count toward a future lease under your written Dream Carz agreement.</p></article>
<article className="step"><div className="symbol" aria-hidden="true">★</div><h3 className="step-name">Make your next move.</h3><p>Work toward vehicle ownership by building your payment history and satisfying applicable down payment, affordability and vehicle requirements.</p></article>
</div>
<div className="actions" style={{marginTop:"25px"}}><a href="/rent-to-own" className="btn primary">Explore Rent to Own</a><a className="btn ghost concierge-trigger"  data-topic="rent" href="/concierge?ask=How does Rent-to-Own work?">Ask our Concierge</a></div>
</div></section>
<section id="trustscore" className="trust"><div className="wrap trust-wrap">
<div className="trust-copy"><p className="eyebrow">Dream Carz TrustScore™</p><h2>You don't have to bring good credit.<br/><span>Build it with us.</span></h2>
<p>With Dream Carz TrustScore™, your rental payment performance helps establish your internal credit standing. We give you an opportunity to show us how you pay today, instead of letting your past define your future.</p>
<ul className="checks">
<li><span className="check">✓</span><span>Build your internal score through verified, consistent rental payments.</span></li>
<li><span className="check">✓</span><span>Ask our team to review your payment history and ownership progress.</span></li>
<li><span className="check">✓</span><span>Work toward eligibility for internal vehicle ownership review without an outside credit check where permitted.</span></li>
</ul>
<a className="btn primary concierge-trigger"  data-topic="trust" href="/concierge?ask=How do I build my TrustScore?">Discover my path to ownership</a>
<p className="note">TrustScore measures internal payment reliability, not a FICO score or an external credit report. Ownership eligibility depends on applicable payment history, down payment, affordability, vehicle and lender requirements.</p>
</div>
<div className="dashboard" aria-label="How Dream Carz TrustScore works">
<div className="dash-top"><strong>Dream Carz TrustScore™</strong><span className="status">Internal</span></div>
<div className="dash-title">Build your road to ownership.</div>
<p>Your payment habits can move you closer to your next vehicle.</p>
<div className="trust-stages">
<div className="trust-stage"><div className="stage-icon">✓</div><div><h3>Pay on time</h3><p>Verified payments establish a dependable record with Dream Carz.</p></div></div>
<div className="trust-stage"><div className="stage-icon">↗</div><div><h3>Build your TrustScore</h3><p>Consistent performance helps strengthen your internal credit standing.</p></div></div>
<div className="trust-stage"><div className="stage-icon">★</div><div><h3>Unlock your opportunity</h3><p>Meet the required benchmarks and other program requirements to be considered for ownership.</p></div></div>
</div>
<div className="dash-note">Track your progress and work toward a vehicle you can call your own. Qualification and approval are not guaranteed.</div>
</div>
</div></section>
<section className="fleet" id="vehicles"><div className="wrap">
<div className="section-heading"><div><p className="eyebrow">Your next ride</p><h2>Find a vehicle that fits your life.</h2></div><a className="btn ghost" href="/fleet">View all vehicles</a></div>
<div className="fleet-grid">
{confirmedInventory.slice(0,3).map(v=>{
 const rate=getVehicleRentalRate(v);
 return <a key={v.id} className="vehicle" href={"/vehicle?id="+encodeURIComponent(v.id)}>
 <img loading="lazy" src={v.image} alt={v.color+" "+v.make+" "+v.model}/>
 <div className="vehicle-info"><span className="class">{v.type}</span><h3>{v.year} {v.make} {v.model}</h3>
 <div className="price">{rate ? <>From {dollars(rate.baseCents)} <span>/ day</span></> : "Request rates"}</div>
 <span className="vehicle-cta">View vehicle</span></div></a>
})}
</div>
<p className="note">Base rate estimates exclude mileage. Deposit required. Confirm current rates, mileage plan, vehicle availability and terms when booking. <a href="/pricing" style={{color:"#a40a33",fontWeight:"700"}}>Compare mileage plans.</a></p>
</div></section>
<section id="credit-builder" className="credit"><div className="wrap"><div className="credit-card">
<div><p className="eyebrow">Dream Carz Credit Builder™</p><h2>Drive today.<br/>Build credit.<br/>Own tomorrow.™</h2><p>Dream Carz Credit Builder gives you another opportunity to build your personal credit history through qualifying accounts. Combine transportation, internal payment progress and a separate credit-building opportunity in one Dream Carz experience.</p><a className="btn light concierge-trigger"  data-topic="credit" href="/concierge?ask=How can I build personal credit?">Ask about Credit Builder</a><p className="fine">Personal credit reporting is separate from TrustScore and ownership credits. Reporting depends on qualifying accounts and applicable terms; personal credit score improvements are not guaranteed.</p></div>
<div className="credit-list"><div>Dream Carz TrustScore™ — internal payment reliability.</div><div>Ownership credits — eligible value toward a future vehicle.</div><div>Credit Builder™ — separate personal credit reporting.</div></div>
</div></div></section>
<section className="compare"><div className="wrap"><div className="section-heading"><div><p className="eyebrow">A different way to drive</p><h2>Not just a better rental.<br/>A better opportunity.</h2></div></div>
<div className="table-wrap"><table><thead><tr><th>What you're working toward</th><th>Typical short-term rental</th><th>Dream Carz Rent-to-Own</th></tr></thead><tbody><tr><td>Use of a rental vehicle</td><td>Yes</td><td>Yes</td></tr><tr><td>Eligible rental payments toward future ownership</td><td>Not typically included</td><td>Up to 50%, subject to agreement</td></tr><tr><td>Internal payment-performance tracking toward ownership</td><td>Not typically included</td><td>Build your Dream Carz TrustScore™</td></tr><tr><td>Personal credit-building opportunity</td><td>Not typically included</td><td>Credit Builder™ — qualifying accounts</td></tr></tbody></table></div>
</div></section>
<section><div className="wrap faq"><div><p className="eyebrow">Your questions, answered</p><h2>Ready to make your next move?</h2><p className="note">Ask our personal Concierge about any question, and discover how Dream Carz can help you move forward.</p><a className="btn primary concierge-trigger"  data-topic="general" style={{marginTop:"20px"}} href="/concierge">Ask our Concierge</a></div><div>
<div className="faq-prompts">
<a  className="question concierge-trigger" data-topic="rent" href="/concierge?ask=Do I need good credit to rent?">Do I need good credit to rent?</a>
<a  className="question concierge-trigger" data-topic="down" href="/concierge?ask=How much of my payments can go toward ownership?">How much of my payments can go toward ownership?</a>
<a  className="question concierge-trigger" data-topic="trust" href="/concierge?ask=Is TrustScore my personal credit bureau score?">Is TrustScore my personal credit bureau score?</a>
<a  className="question concierge-trigger" data-topic="qualify" href="/concierge?ask=Does reaching a certain score guarantee ownership?">Does reaching a certain score guarantee ownership?</a>
<a  className="question concierge-trigger" data-topic="vehicle" href="/concierge?ask=Where can I get started?">Where can I get started?</a>
</div></div></div></section>
<section className="final"><div className="wrap"><h2>Don't just rent.<br/>Build your future.</h2><p>Dream Carz is about giving you a meaningful opportunity to move forward — one payment, one mile, one goal at a time.</p><div className="actions"><a className="btn primary" href="/get-started?program=rent-to-own">Start your journey</a><a className="btn light concierge-trigger"  data-topic="general" href="/concierge">Get personal guidance</a></div></div></section>
</main><Footer/></div>
}
