import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Bell, Bike, Check, ChevronDown, CircleHelp,
  Clock3, Compass, HandHeart, HeartHandshake, Leaf, LogOut, MapPin, Menu, PackageCheck, Plus,
  Search, ShieldCheck, Sparkles, Sprout, Truck, Users, Utensils, X
} from "lucide-react";
import { api, getErrorMessage } from "./api";
import { useAuth } from "./AuthContext";

const categories = ["produce", "bakery", "prepared", "dairy", "pantry", "other"];
const categoryLabels = { produce: "Fresh produce", bakery: "Bakery", prepared: "Prepared meals", dairy: "Dairy", pantry: "Pantry", other: "Other" };
const fmtDate = (value) => value ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "—";
const fmtNumber = (value) => Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 1 });
const userHome = (user) => user?.role === "admin" ? "/app/admin" : "/app";

function PageLoader() {
  return <div className="loader-wrap"><span className="spinner" /><span>Loading your workspace…</span></div>;
}

function Notice({ error, success, onClose }) {
  const message = error || success;
  if (!message) return null;
  return <div className={`notice ${error ? "notice-error" : "notice-success"}`} role="status">
    {error ? <CircleHelp size={18} /> : <Check size={18} />}<span>{message}</span>
    {onClose && <button className="icon-button" onClick={onClose} aria-label="Dismiss"><X size={16} /></button>}
  </div>;
}

function App() {
  const { ready } = useAuth();
  if (!ready) return <PageLoader />;
  return <Routes>
    <Route element={<PublicLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/how-it-works" element={<HowPage />} />
      <Route path="/food" element={<FoodPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
    </Route>
    <Route path="/app/*" element={<ProtectedWorkspace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();
  useEffect(() => setMenuOpen(false), [location.pathname]);
  return <>
    <header className="site-header">
      <div className="container nav-row">
        <Link className="brand" to="/" aria-label="AgriFood Link home">
          <span className="brand-mark"><Sprout size={24} strokeWidth={2.2} /></span>
          <span className="brand-name">AgriFood<span> Link</span><small>FOOD, SHARED WELL</small></span>
        </Link>
        <button className="mobile-menu icon-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">
          {menuOpen ? <X /> : <Menu />}
        </button>
        <nav className={`main-nav ${menuOpen ? "is-open" : ""}`}>
          <Link to="/about">Our mission</Link>
          <Link to="/how-it-works">How it works</Link>
          <Link to="/food">Available food</Link>
          <Link to="/contact">Contact</Link>
        </nav>
        <div className="nav-actions">
          {user ? <>
            <Link to={userHome(user)} className="nav-dashboard">Dashboard <ArrowRight size={16} /></Link>
            <button className="avatar-button" onClick={signOut} title="Sign out"><LogOut size={17} /></button>
          </> : <>
            <Link className="login-link" to="/login">Log in</Link>
            <Link className="button button-green button-small" to="/register">Join the network <ArrowRight size={15} /></Link>
          </>}
        </div>
      </div>
    </header>
    <main><Outlet /></main>
    <Footer />
  </>;
}

function Footer() {
  return <footer className="site-footer">
    <div className="container footer-main">
      <div className="footer-brand"><span className="brand-mark"><Sprout size={22} /></span><div><strong>AgriFood Link</strong><p>Good food deserves a good next stop.</p></div></div>
      <div className="footer-links"><Link to="/about">Our mission</Link><Link to="/how-it-works">How it works</Link><Link to="/food">Find food</Link><Link to="/contact">Contact</Link></div>
      <div className="footer-note"><Leaf size={17} /> Built for more thoughtful food sharing.</div>
    </div>
    <div className="container footer-bottom"><span>© {new Date().getFullYear()} AgriFood Link</span><span>Community-powered redistribution</span></div>
  </footer>;
}

function HomePage() {
  const { user } = useAuth();
  const [foodCount, setFoodCount] = useState(null);
  useEffect(() => { api.get("/donations").then(({ data }) => setFoodCount(data.donations.length)).catch(() => setFoodCount(null)); }, []);
  return <>
    <section className="hero">
      <div className="hero-orb hero-orb-one" /><div className="hero-orb hero-orb-two" />
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> A better next stop for good food</div>
          <h1>Good food.<br /><em>Good people.</em><br />No good reason to waste.</h1>
          <p>We connect local food businesses with the community organizations ready to share their surplus—quickly, safely, and close to home.</p>
          <div className="hero-actions"><Link className="button button-green" to={user ? userHome(user) : "/register"}>{user ? "Go to your workspace" : "Join the community"} <ArrowRight size={17} /></Link><Link className="button button-outline" to="/how-it-works">See how it works</Link></div>
          <div className="hero-proof"><div className="proof-avatars"><span>M</span><span>A</span><span>R</span><span>+</span></div><div><strong>Local hands, shared purpose</strong><small>For food donors & community organizations</small></div></div>
        </div>
        <div className="hero-art" aria-label="Illustration of a harvest basket">
          <div className="art-sun" /><div className="art-leaf leaf-a"><Leaf /></div><div className="art-leaf leaf-b"><Leaf /></div>
          <div className="harvest-card"><div className="harvest-image"><span className="produce tomato" /><span className="produce orange" /><span className="produce greens" /><span className="produce bread" /><span className="produce carrot" /></div><div className="harvest-label"><div><span className="harvest-icon"><HandHeart size={20} /></span><div><strong>Fresh from nearby</strong><small>Ready to be shared</small></div></div><span className="live-tag"><i /> LIVE</span></div></div>
          <div className="floating-note note-top"><span className="note-icon"><Clock3 size={17} /></span><span><b>Time matters</b><small>Smart, timely matches</small></span></div>
          <div className="floating-note note-bottom"><span className="note-icon note-heart"><HeartHandshake size={18} /></span><span><b>Community first</b><small>Food where it's needed</small></span></div>
          <div className="art-stamp"><span>SHARE</span><HeartHandshake size={21} /><span>MORE</span></div>
        </div>
      </div>
    </section>
    <section className="impact-strip"><div className="container impact-inner"><div><span className="impact-icon"><PackageCheck size={20} /></span><p><strong>{foodCount == null ? "Local" : foodCount}</strong><small>{foodCount == null ? "food opportunities" : "available listings"}</small></p></div><span className="impact-divider" /><div><span className="impact-icon impact-icon-peach"><Users size={20} /></span><p><strong>One network</strong><small>Donors meet local need</small></p></div><span className="impact-divider" /><div><span className="impact-icon impact-icon-blue"><ShieldCheck size={20} /></span><p><strong>Safety-led</strong><small>Clear expiry & handling details</small></p></div><span className="impact-caption">Every connection begins with a simple share.</span></div></section>
    <section className="section section-cream">
      <div className="container">
        <SectionHeading eyebrow="A simple idea, thoughtfully connected" title={<>A little less surplus.<br /><em>A lot more possibility.</em></>} description="Good food often has a short window and a long list of people who could use it. We help the two find each other." />
        <div className="steps-grid">
          <StepCard number="01" icon={<Utensils />} title="Share what you have" text="Donors list safe, in-date surplus with the details recipients need to plan a pickup." />
          <StepCard number="02" icon={<Sparkles />} title="Find the right fit" text="Clear recommendations consider food type, available quantity, shelf life, location and stated demand." />
          <StepCard number="03" icon={<Bike />} title="Get it where it matters" text="Organizations request what they can use, then both sides follow the handoff through delivery." />
        </div>
        <div className="center-action"><Link className="text-link" to="/how-it-works">Explore the process <ArrowRight size={16} /></Link></div>
      </div>
    </section>
    <section className="section section-white">
      <div className="container split-feature">
        <div className="feature-illustration"><div className="feature-card feature-card-top"><span className="feature-badge"><MapPin size={16} /></span><div><b>Close to your community</b><small>Distance is part of every match</small></div></div><div className="map-visual"><span className="map-path" /><span className="map-pin pin-one"><Utensils size={18} /></span><span className="map-pin pin-two"><HandHeart size={18} /></span><span className="map-pin pin-three"><Sprout size={18} /></span><span className="map-dot dot-one" /><span className="map-dot dot-two" /><span className="map-dot dot-three" /></div><div className="feature-card feature-card-bottom"><span className="feature-badge badge-green"><BadgeCheck size={16} /></span><div><b>Transparent by design</b><small>See why a match is recommended</small></div></div></div>
        <div className="feature-copy"><div className="eyebrow"><span className="eyebrow-dot" /> Matching with meaning</div><h2>Not just what's available.<br /><em>What works for you.</em></h2><p>Our recommendations use straightforward, visible criteria—not mystery scores. You can see the fit across category, amount, safe remaining time, distance, and recipient demand.</p><ul className="check-list"><li><Check size={17} /> Expired food is never recommended</li><li><Check size={17} /> Suggested amounts respect available quantity</li><li><Check size={17} /> A rule-based score, clearly explained</li></ul><Link className="text-link" to="/food">See available food <ArrowRight size={16} /></Link></div>
      </div>
    </section>
    <Callout />
  </>;
}

function SectionHeading({ eyebrow, title, description }) {
  return <div className="section-heading"><div className="eyebrow"><span className="eyebrow-dot" /> {eyebrow}</div><h2>{title}</h2><p>{description}</p></div>;
}

function StepCard({ number, icon, title, text }) {
  return <article className="step-card"><div className="step-top"><span className="step-icon">{icon}</span><span className="step-number">{number}</span></div><h3>{title}</h3><p>{text}</p></article>;
}

function Callout() {
  return <section className="callout-section"><div className="container"><div className="callout-card"><div className="callout-deco"><Sprout size={120} /></div><div className="callout-copy"><span className="callout-kicker">There's room at the table</span><h2>Be part of a better<br />food story.</h2><p>Whether you have food to share or people to serve, this network starts with you.</p></div><div className="callout-actions"><Link className="button button-white" to="/register">Create your account <ArrowRight size={16} /></Link><Link className="callout-login" to="/login">Already a member? Log in</Link></div></div></div></section>;
}

function AboutPage() {
  return <div className="content-page"><div className="container narrow-content"><div className="eyebrow"><span className="eyebrow-dot" /> Our mission</div><h1>Good food connects us.<br /><em>Let's make more of it.</em></h1><p className="lead">AgriFood Link is a coordination platform for food donors and community organizations. We make it easier to share timely surplus with people who can put it to good use.</p><div className="prose-grid"><article><h2>What we believe</h2><p>Useful food can have a very short window. Clear information, local coordination, and a dependable handoff can help communities make better use of what is already available.</p></article><article><h2>How we work</h2><p>We bring donors and registered recipients together with a practical workflow: list, match, request, and track. Recommendations are rule-based and explain the factors behind each score.</p></article></div><div className="honesty-box"><ShieldCheck /><div><strong>Honest about impact</strong><p>AgriFood Link does not claim measured waste reduction or a trained AI model. The platform tracks operational activity; real-world impact requires independent evaluation.</p></div></div></div></div>;
}

function HowPage() {
  return <div className="content-page"><div className="container"><SectionHeading eyebrow="How it works" title={<>A clear path from<br /><em>surplus to shared.</em></>} description="A simple workflow built around timely food, thoughtful requests, and a traceable handoff." /><div className="how-steps"><StepCard number="01" icon={<Users />} title="Register your organization" text="Donors and eligible community recipients create role-specific accounts and share the profile details that help coordination." /><StepCard number="02" icon={<Plus />} title="List safe surplus" text="Donors add the food type, quantity, preparation and expiry times, allergens, pickup location, and safety confirmation." /><StepCard number="03" icon={<Compass />} title="Review recommendations" text="Recipients browse available listings or review ranked matches with visible category, quantity, expiry, distance, and demand factors." /><StepCard number="04" icon={<Truck />} title="Request and coordinate" text="A donor accepts or declines requests. Accepted quantities are reserved and the pickup and delivery status can be tracked." /></div><div className="info-panel"><Clock3 /><p><strong>Food safety comes first.</strong> Only list food you are permitted and able to redistribute safely. Follow applicable local food-safety and transport guidance; the platform is not a substitute for professional safety review.</p></div></div></div>;
}

function FoodPage() {
  const [food, setFood] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {};
    if (category) params.category = category;
    if (city.trim()) params.city = city.trim();
    api.get("/donations", { params }).then(({ data }) => { if (active) setFood(data.donations); })
      .catch((e) => { if (active) setError(getErrorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category, city]);
  return <div className="content-page content-page-tint"><div className="container"><div className="page-title-row"><div><div className="eyebrow"><span className="eyebrow-dot" /> Shared nearby</div><h1>Food worth finding.</h1><p className="lead">Browse active food listings. Sign in as a recipient to request a suitable amount.</p></div><Link className="button button-green" to="/register">Join as a recipient <ArrowRight size={16} /></Link></div><div className="filter-bar"><label className="search-field"><Search size={18} /><input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Search by city" /></label><label className="select-field"><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((item) => <option value={item} key={item}>{categoryLabels[item]}</option>)}</select><ChevronDown size={16} /></label></div><Notice error={error} />{loading ? <PageLoader /> : food.length ? <div className="food-grid">{food.map((item) => <FoodCard key={item._id} donation={item} />)}</div> : <EmptyState title="No food listings yet" text="Try another category or city, or check back soon for new local listings." icon={<Leaf />} />}</div></div>;
}

function FoodCard({ donation, compact = false }) {
  const hours = Math.max(0, Math.round((new Date(donation.expiresAt) - new Date()) / 3600000));
  return <article className={`food-card ${compact ? "food-card-compact" : ""}`}><div className={`food-card-art food-art-${donation.category}`}><span className="food-category">{categoryLabels[donation.category] || donation.category}</span><div className="food-symbol">{donation.category === "bakery" ? "🥖" : donation.category === "prepared" ? "🍲" : donation.category === "dairy" ? "🥛" : donation.category === "pantry" ? "🥫" : "🥬"}</div><span className="expiry-pill"><Clock3 size={13} /> {hours < 24 ? `${hours}h left` : `${Math.ceil(hours / 24)} days left`}</span></div><div className="food-card-body"><div className="food-card-heading"><div><h3>{donation.foodName}</h3><p>{donation.donor?.organization || donation.donor?.name || "Community donor"}</p></div><span className="quantity-badge">{fmtNumber(donation.remainingKg ?? donation.quantityKg)}<small> kg</small></span></div><div className="food-card-meta"><span><MapPin size={14} /> {donation.pickupLocation?.city || "Local pickup"}</span><span><Clock3 size={14} /> Until {fmtDate(donation.expiresAt)}</span></div>{donation.description && <p className="food-description">{donation.description}</p>}{donation.allergens?.length > 0 && <div className="allergen-list">Allergens: {donation.allergens.join(", ")}</div>}</div></article>;
}

function ContactPage() {
  return <div className="content-page"><div className="container contact-layout"><div><div className="eyebrow"><span className="eyebrow-dot" /> Get in touch</div><h1>Good things start<br /><em>with a conversation.</em></h1><p className="lead">Questions about joining, food listings, or how the platform works? Reach out and tell us what you need.</p><a className="contact-email" href="mailto:hello@agrifoodlink.org">hello@agrifoodlink.org <ArrowUpRight size={17} /></a></div><div className="contact-card"><span className="contact-card-icon"><HandHeart /></span><h2>Building local connections</h2><p>We’re working to make food-sharing coordination clearer for donors and community organizations.</p><div className="contact-note"><Clock3 size={17} /><span>For urgent food-safety concerns, contact the relevant local authority directly.</span></div></div></div></div>;
}

function AuthPage({ mode }) {
  const register = mode === "register";
  const [role, setRole] = useState("recipient");
  const [form, setForm] = useState({ name: "", email: "", password: "", organization: "", city: "", longitude: "", latitude: "", capacityKg: "", weeklyDemandKg: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  if (user) return <Navigate to={userHome(user)} replace />;
  const change = (event) => setForm((value) => ({ ...value, [event.target.name]: event.target.value }));
  async function submit(event) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      if (register && Boolean(form.longitude) !== Boolean(form.latitude)) throw new Error("Enter both longitude and latitude, or leave both blank.");
      const signedIn = register
        ? await signUp({ ...form, role, coordinates: form.longitude && form.latitude ? [Number(form.longitude), Number(form.latitude)] : undefined, capacityKg: form.capacityKg ? Number(form.capacityKg) : undefined, weeklyDemandKg: form.weeklyDemandKg ? Number(form.weeklyDemandKg) : undefined })
        : await signIn({ email: form.email, password: form.password });
      navigate(userHome(signedIn));
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  }
  return <div className="auth-page"><div className="auth-decoration"><div className="auth-deco-circle" /><div className="auth-quote"><span>“</span><p>What we share<br />can nourish more<br />than one table.</p><small>THE AGRIFOOD LINK COMMUNITY</small></div><div className="auth-deco-leaf"><Sprout size={130} /></div></div><div className="auth-panel"><div className="auth-form-wrap"><Link to="/" className="auth-back">← Back to home</Link><div className="eyebrow"><span className="eyebrow-dot" /> {register ? "Join the network" : "Welcome back"}</div><h1>{register ? "Make room for good." : "Good to see you."}</h1><p className="auth-subtitle">{register ? "Create your account to start sharing or finding surplus food." : "Sign in to continue to your AgriFood Link workspace."}</p><Notice error={error} />{register && <div className="role-picker"><button className={role === "recipient" ? "selected" : ""} onClick={() => setRole("recipient")} type="button"><HandHeart size={18} /><span><b>I'm a recipient</b><small>NGO, kitchen or community org</small></span></button><button className={role === "donor" ? "selected" : ""} onClick={() => setRole("donor")} type="button"><Sprout size={18} /><span><b>I'm a donor</b><small>Business or food provider</small></span></button></div>}<form className="stack-form" onSubmit={submit}>{register && <><FormField label="Your name" name="name" value={form.name} onChange={change} placeholder="e.g. Maya Patel" required /><FormField label="Organization" name="organization" value={form.organization} onChange={change} placeholder="Organization or business name" /><FormField label="City" name="city" value={form.city} onChange={change} placeholder="Your city" /><div className="form-two"><FormField label="Longitude (optional)" type="number" step="any" min="-180" max="180" name="longitude" value={form.longitude} onChange={change} placeholder="73.8567" /><FormField label="Latitude (optional)" type="number" step="any" min="-90" max="90" name="latitude" value={form.latitude} onChange={change} placeholder="18.5204" /></div>{role === "recipient" && <div className="form-two"><FormField label="Pickup capacity (kg)" type="number" min="0" name="capacityKg" value={form.capacityKg} onChange={change} placeholder="e.g. 50" /><FormField label="Weekly demand (kg)" type="number" min="0" name="weeklyDemandKg" value={form.weeklyDemandKg} onChange={change} placeholder="e.g. 30" /></div>}</>}<FormField label="Email address" type="email" name="email" value={form.email} onChange={change} placeholder="you@organization.org" required /><FormField label="Password" type="password" name="password" value={form.password} onChange={change} placeholder={register ? "At least 10 characters" : "Enter your password"} minLength={register ? 10 : 1} required /><button className="button button-green button-full" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"} <ArrowRight size={16} /></button></form><p className="auth-switch">{register ? "Already part of the network?" : "New to the network?"} <Link to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link></p></div></div></div>;
}

function FormField({ label, ...props }) {
  return <label className="form-field"><span>{label}</span><input {...props} /></label>;
}

function ProtectedWorkspace() {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <PageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <Workspace />;
}

const workspaceLinks = [
  { to: "/app", label: "Overview", icon: <Compass size={18} />, roles: ["donor", "recipient"] },
  { to: "/app/admin", label: "Overview", icon: <Compass size={18} />, roles: ["admin"] },
  { to: "/app/donations/new", label: "Add food", icon: <Plus size={18} />, roles: ["donor"] },
  { to: "/app/donations", label: "My donations", icon: <PackageCheck size={18} />, roles: ["donor"] },
  { to: "/app/matches", label: "Recommended", icon: <Sparkles size={18} />, roles: ["recipient"] },
  { to: "/app/food", label: "Browse food", icon: <Search size={18} />, roles: ["recipient"] },
  { to: "/app/requests", label: "Requests", icon: <HeartHandshake size={18} />, roles: ["donor", "recipient", "admin"] },
  { to: "/app/deliveries", label: "Delivery tracking", icon: <Truck size={18} />, roles: ["donor", "recipient", "admin"] },
  { to: "/app/admin/users", label: "Manage users", icon: <Users size={18} />, roles: ["admin"] },
  { to: "/app/admin/donations", label: "Manage donations", icon: <Utensils size={18} />, roles: ["admin"] },
  { to: "/app/admin/analytics", label: "Analytics & reports", icon: <ArrowUpRight size={18} />, roles: ["admin"] },
  { to: "/app/admin/evaluation", label: "Matching evaluation", icon: <Sparkles size={18} />, roles: ["admin"] },
  { to: "/app/profile", label: "My profile", icon: <ShieldCheck size={18} />, roles: ["donor", "recipient", "admin"] }
];

function Workspace() {
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const links = workspaceLinks.filter((item) => item.roles.includes(user.role));
  const active = links.find((item) => item.to === location.pathname);
  useEffect(() => setSidebarOpen(false), [location.pathname]);
  return <div className="workspace">
    <aside className={`workspace-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
      <Link to="/" className="brand workspace-brand"><span className="brand-mark"><Sprout size={22} /></span><span className="brand-name">AgriFood<span> Link</span><small>YOUR COMMUNITY HUB</small></span></Link>
      <div className="sidebar-profile"><span className="profile-avatar">{user.name?.slice(0, 1).toUpperCase()}</span><div><strong>{user.organization || user.name}</strong><small>{user.role} account</small></div><span className="online-dot" /></div>
      <div className="sidebar-label">WORKSPACE</div>
      <nav className="workspace-nav">{links.map((item) => <Link key={item.to} to={item.to} className={active?.to === item.to ? "active" : ""}>{item.icon}<span>{item.label}</span>{item.to === "/app/requests" && <span className="nav-arrow"><ArrowRight size={14} /></span>}</Link>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-help"><span><Leaf size={18} /></span><b>Good food, shared well.</b><small>Every connection counts.</small></div><button className="sidebar-signout" onClick={signOut}><LogOut size={17} /> Sign out</button><Link className="back-site-link" to="/">← Back to website</Link></div>
    </aside>
    <div className="workspace-main"><header className="workspace-topbar"><button className="mobile-menu icon-button workspace-menu" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle workspace menu"><Menu /></button><div className="breadcrumb"><span>Workspace</span><ArrowRight size={14} /><strong>{active?.label || "Overview"}</strong></div><div className="topbar-actions"><span className="topbar-date">{new Date().toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}</span><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /></button><span className="topbar-avatar">{user.name?.slice(0, 1).toUpperCase()}</span></div></header>
      <div className="workspace-content"><WorkspacePage user={user} /></div>
    </div>
  </div>;
}

function WorkspacePage({ user }) {
  const location = useLocation();
  const path = location.pathname;
  if (path === "/app/profile") return <ProfilePage user={user} />;
  if (path === "/app/donations/new") return <DonationForm />;
  if (path === "/app/donations") return <MyDonations />;
  if (path === "/app/matches") return <MatchesPage />;
  if (path === "/app/food") return <BrowseWorkspace />;
  if (path === "/app/requests") return <RequestsPage />;
  if (path === "/app/deliveries") return <DeliveriesPage />;
  if (path === "/app/admin/users") return <AdminUsers />;
  if (path === "/app/admin/donations") return <AdminDonations />;
  if (path === "/app/admin/analytics") return <AdminAnalytics />;
  if (path === "/app/admin/evaluation") return <MatchingEvaluation />;
  if (path === "/app/admin" && user.role === "admin") return <AdminDashboard />;
  return <DashboardHome user={user} />;
}

function PageTitle({ eyebrow, title, subtitle, action }) {
  return <div className="workspace-title-row"><div><div className="eyebrow"><span className="eyebrow-dot" /> {eyebrow || "Your workspace"}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function StatCard({ label, value, note, icon, tone = "" }) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><div className="stat-label">{label}</div><strong>{value}</strong><small>{note}</small></article>;
}

function useResource(url, refreshKey = 0) {
  const [value, setValue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    api.get(url).then(({ data }) => { if (active) setValue(data); })
      .catch((e) => { if (active) setError(getErrorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [url, refreshKey]);
  return { value, loading, error, setValue };
}

function DashboardHome({ user }) {
  const donor = user.role === "donor";
  const { value: donationsData, loading: donationsLoading, error: donationsError } = useResource(donor ? "/donations/mine" : "/donations/recommendations");
  const { value: requestData, loading: requestsLoading, error: requestsError } = useResource("/requests");
  const { value: deliveryData, loading: deliveriesLoading, error: deliveriesError } = useResource("/requests/deliveries");
  const donations = donor ? donationsData?.donations || [] : donationsData?.recommendations || [];
  const requests = requestData?.requests || [];
  const deliveries = deliveryData?.deliveries || [];
  const loadError = donationsError || requestsError || deliveriesError;
  const loading = donationsLoading || requestsLoading || deliveriesLoading;
  const now = new Date();
  const active = donations.filter((entry) => (entry.donation || entry).status === "available" || (entry.donation || entry).status === "partially_reserved");
  const greetingName = user.name?.split(" ")[0] || "there";
  if (loading) return <PageLoader />;
  return <div className="dashboard-page"><PageTitle eyebrow={donor ? "Donor workspace" : "Recipient workspace"} title={<>Good day, {greetingName}.</>} subtitle={donor ? "Here's what your generosity is making possible." : "Here's what's available to support your community."} action={<span className="today-tag"><span /> {now.toLocaleDateString([], { month: "long", day: "numeric" })}</span>} /><Notice error={loadError} />
    <div className="welcome-banner"><div><span className="welcome-eyebrow">{donor ? "YOUR IMPACT STARTS HERE" : "YOUR COMMUNITY NEEDS YOU"}</span><h2>{donor ? "Have something good to share?" : "Find a match that fits."}</h2><p>{donor ? "List surplus in a few steps and connect with nearby organizations." : "Recommendations consider demand, quantity, safe shelf life, and distance."}</p><Link className="button button-white button-small" to={donor ? "/app/donations/new" : "/app/matches"}>{donor ? "Add a food listing" : "View recommendations"} <ArrowRight size={15} /></Link></div><div className="welcome-art"><span className="welcome-circle"><Sprout size={57} /></span><span className="welcome-leaf leaf-left"><Leaf /></span><span className="welcome-leaf leaf-right"><Leaf /></span></div></div>
    <div className="stats-grid">{donor ? <>
      <StatCard label="Active listings" value={active.length} note="Food available to request" icon={<PackageCheck />} tone="stat-green" />
      <StatCard label="Requests to review" value={requests.filter((item) => item.status === "pending").length} note="Waiting for your decision" icon={<Bell />} tone="stat-peach" />
      <StatCard label="Food shared" value={`${fmtNumber(requests.filter((item) => ["collected", "delivered"].includes(item.status)).reduce((sum, item) => sum + item.quantityKg, 0))} kg`} note="Collected or delivered" icon={<HandHeart />} tone="stat-lilac" />
      <StatCard label="In coordination" value={deliveries.filter((item) => item.status !== "delivered").length} note="Pickups to follow" icon={<Truck />} tone="stat-blue" />
    </> : <>
      <StatCard label="Recommended matches" value={donations.length} note="Based on your profile & available food" icon={<Sparkles />} tone="stat-green" />
      <StatCard label="Open requests" value={requests.filter((item) => ["pending", "accepted"].includes(item.status)).length} note="Requests in progress" icon={<Bell />} tone="stat-peach" />
      <StatCard label="Food received" value={`${fmtNumber(requests.filter((item) => item.status === "delivered").reduce((sum, item) => sum + item.quantityKg, 0))} kg`} note="Recorded as delivered" icon={<HandHeart />} tone="stat-lilac" />
      <StatCard label="Delivery updates" value={deliveries.filter((item) => item.status !== "delivered").length} note="Active handoffs" icon={<Truck />} tone="stat-blue" />
    </>}</div>
    <div className="dashboard-columns"><section className="panel"><div className="panel-heading"><div><h2>{donor ? "Your active listings" : "A few good matches"}</h2><p>{donor ? "Keep an eye on food shared with your community." : "A quick look at available nearby food."}</p></div><Link className="panel-link" to={donor ? "/app/donations" : "/app/matches"}>View all <ArrowRight size={15} /></Link></div>{donations.length ? <div className="mini-list">{donations.slice(0, 3).map((entry) => { const donation = entry.donation || entry; return <div className="mini-list-row" key={donation._id}><span className={`mini-food-icon food-icon-${donation.category}`}>{donation.category === "bakery" ? "🥖" : donation.category === "prepared" ? "🍲" : "🥬"}</span><div><strong>{donation.foodName}</strong><small>{donation.pickupLocation?.city || "Local"} · {fmtNumber(donation.remainingKg ?? donation.quantityKg)} kg available</small></div><span className="mini-status">{entry.match ? `${entry.match.score}% match` : donation.status}</span></div>; })}</div> : <EmptyState title={donor ? "No listings yet" : "No recommendations yet"} text={donor ? "Your new food listing will show here." : "Complete your demand profile and check back when local food is available."} icon={<Leaf />} />}</section><section className="panel panel-highlight"><div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest requests and handoffs.</p></div><Link className="panel-link" to="/app/requests">Requests <ArrowRight size={15} /></Link></div>{requests.length ? <div className="activity-list">{requests.slice(0, 4).map((item) => <div className="activity-row" key={item._id}><span className={`activity-dot status-${item.status}`} /><div><strong>{item.donation?.foodName || "Food request"}</strong><small>{fmtDate(item.createdAt)}</small></div><span className={`status-pill status-pill-${item.status}`}>{item.status}</span></div>)}</div> : <EmptyState title="A fresh start" text="Requests and updates will appear here." icon={<Clock3 />} />}</section></div>
  </div>;
}

function DonationForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const editId = new URLSearchParams(location.search).get("edit");
  const [loaded, setLoaded] = useState(!editId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [estimate, setEstimate] = useState(null);
  const [form, setForm] = useState({ foodName: "", category: "produce", quantityKg: "", preparedAt: "", expiresAt: "", address: user.address || "", city: user.location?.city || "", description: "", allergens: "", safetyConfirmed: false });
  useEffect(() => {
    if (!editId) return;
    api.get(`/donations/${editId}`).then(({ data }) => {
      const item = data.donation;
      setForm({ foodName: item.foodName, category: item.category, quantityKg: item.quantityKg, preparedAt: item.preparedAt ? new Date(item.preparedAt).toISOString().slice(0, 16) : "", expiresAt: new Date(item.expiresAt).toISOString().slice(0, 16), address: item.pickupLocation.address, city: item.pickupLocation.city, description: item.description || "", allergens: item.allergens?.join(", ") || "", safetyConfirmed: item.safetyConfirmed });
    }).catch((e) => setError(getErrorMessage(e))).finally(() => setLoaded(true));
  }, [editId]);
  const change = (event) => setForm((value) => ({ ...value, [event.target.name]: event.target.type === "checkbox" ? event.target.checked : event.target.value }));
  async function estimateSurplus() {
    setError(""); setEstimate(null);
    try { const { data } = await api.post("/donations/estimate", { quantityKg: Number(form.quantityKg), category: form.category }); setEstimate(data.estimate); }
    catch (e) { setError(getErrorMessage(e)); }
  }
  async function submit(event) {
    event.preventDefault(); setError(""); setBusy(true);
    const payload = {
      foodName: form.foodName, category: form.category, quantityKg: Number(form.quantityKg),
      preparedAt: form.preparedAt ? new Date(form.preparedAt).toISOString() : undefined,
      expiresAt: new Date(form.expiresAt).toISOString(),
      pickupLocation: { address: form.address, city: form.city, coordinates: user.location?.coordinates },
      description: form.description, allergens: form.allergens.split(",").map((part) => part.trim()).filter(Boolean),
      safetyConfirmed: form.safetyConfirmed
    };
    try {
      if (editId) await api.patch(`/donations/${editId}`, payload);
      else await api.post("/donations", payload);
      navigate("/app/donations");
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  }
  if (!loaded) return <PageLoader />;
  return <div className="dashboard-page form-page"><PageTitle eyebrow={editId ? "Update listing" : "Donor workspace"} title={editId ? "Edit your listing." : "Share good food."} subtitle="The details help nearby organizations make a safe, timely plan." /><Notice error={error} /><div className="form-layout"><form className="panel donation-form" onSubmit={submit}><div className="form-section-title"><span>01</span><div><h2>Food details</h2><p>What would you like to share?</p></div></div><FormField label="Food name" name="foodName" value={form.foodName} onChange={change} placeholder="e.g. Seasonal vegetable boxes" required /><div className="form-two"><label className="form-field"><span>Category</span><select name="category" value={form.category} onChange={change}>{categories.map((category) => <option value={category} key={category}>{categoryLabels[category]}</option>)}</select></label><FormField label="Available quantity (kg)" type="number" min="0.1" step="0.1" name="quantityKg" value={form.quantityKg} onChange={change} placeholder="e.g. 24" required /></div><div className="form-two"><FormField label="Prepared / harvested at" type="datetime-local" name="preparedAt" value={form.preparedAt} onChange={change} /><FormField label="Use by / expires at" type="datetime-local" name="expiresAt" value={form.expiresAt} onChange={change} required /></div><div className="estimate-inline"><div><Sparkles size={18} /><span><strong>Estimate potential sharing</strong><small>Uses active recipients' stated demand for this category.</small></span></div><button type="button" className="button button-outline button-small" onClick={estimateSurplus} disabled={!form.quantityKg}>Estimate</button></div>{estimate && <div className="estimate-result"><strong>{fmtNumber(estimate.estimatedMatchableKg)} kg estimated matchable</strong><span>About {fmtNumber(estimate.estimatedUnmatchedKg)} kg may remain unmatched, based on currently listed demand. This is a rule-based estimate, not a forecast.</span></div>}<div className="form-section-title form-section-spaced"><span>02</span><div><h2>Pickup & safety</h2><p>Make the handoff clear and responsible.</p></div></div><FormField label="Pickup address" name="address" value={form.address} onChange={change} placeholder="Street address or pickup point" required /><FormField label="City" name="city" value={form.city} onChange={change} placeholder="City" required /><label className="form-field"><span>Description & handling notes</span><textarea name="description" rows="3" maxLength="1000" value={form.description} onChange={change} placeholder="Storage, packaging, pickup notes…" /></label><FormField label="Allergens (comma separated)" name="allergens" value={form.allergens} onChange={change} placeholder="e.g. wheat, dairy, peanuts" /><label className="safety-confirm"><input type="checkbox" name="safetyConfirmed" checked={form.safetyConfirmed} onChange={change} required /><span>I confirm these details are accurate and that the food has been handled and stored safely for redistribution.</span></label><div className="form-actions"><Link className="button button-outline" to="/app/donations">Cancel</Link><button className="button button-green" disabled={busy}>{busy ? "Saving…" : editId ? "Save changes" : "Publish food listing"} <ArrowRight size={16} /></button></div></form><aside className="form-aside"><div className="aside-tip"><span><ShieldCheck size={19} /></span><h3>Safety first</h3><p>Only list food that is safe and suitable to redistribute. Include allergens, storage details, and an accurate use-by time.</p></div><div className="aside-tip aside-tip-mint"><span><Clock3 size={19} /></span><h3>Make time visible</h3><p>Shorter safe windows are highlighted so recipients can coordinate pickup in time.</p></div></aside></div></div>;
}

function MyDonations() {
  const [refresh, setRefresh] = useState(0);
  const { value, loading, error } = useResource("/donations/mine", refresh);
  const navigate = useNavigate();
  const [actionError, setActionError] = useState("");
  async function cancelDonation(id) {
    if (!window.confirm("Cancel this food listing?")) return;
    try { await api.delete(`/donations/${id}`); setRefresh((n) => n + 1); }
    catch (e) { setActionError(getErrorMessage(e)); }
  }
  const donations = value?.donations || [];
  return <div className="dashboard-page"><PageTitle title="My donations." subtitle="Manage your food listings and keep pickup details up to date." action={<Link className="button button-green button-small" to="/app/donations/new"><Plus size={16} /> Add food</Link>} /><Notice error={error || actionError} />{loading ? <PageLoader /> : donations.length ? <div className="donation-list">{donations.map((item) => <article className="donation-row panel" key={item._id}><div className={`donation-row-icon food-icon-${item.category}`}>{item.category === "bakery" ? "🥖" : item.category === "prepared" ? "🍲" : "🥬"}</div><div className="donation-row-main"><div className="donation-row-heading"><h3>{item.foodName}</h3><span className={`status-pill status-pill-${item.status}`}>{item.status.replace("_", " ")}</span></div><p>{categoryLabels[item.category]} · {fmtNumber(item.remainingKg ?? item.quantityKg)} kg available · {item.pickupLocation?.city}</p><small>Expires {fmtDate(item.expiresAt)}</small></div><div className="donation-row-actions"><button className="button button-outline button-small" onClick={() => navigate(`/app/donations/new?edit=${item._id}`)}>Edit</button>{["available", "partially_reserved"].includes(item.status) && <button className="button button-subtle button-small" onClick={() => cancelDonation(item._id)}>Cancel</button>}</div></article>)}</div> : <EmptyState title="No donations to show" text="When you publish a listing, it will appear here." icon={<PackageCheck />} action={<Link to="/app/donations/new" className="button button-green button-small"><Plus size={15} /> Add your first listing</Link>} />}</div>;
}

function MatchesPage() {
  const { value, loading, error } = useResource("/donations/recommendations");
  const recommendations = value?.recommendations || [];
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");
  async function requestFood(entry) {
    setBusyId(entry.donation._id); setNotice("");
    try { await api.post("/requests", { donationId: entry.donation._id, quantityKg: entry.match.recommendedQuantityKg }); setNotice(`Request sent for ${entry.donation.foodName}.`); }
    catch (e) { setNotice(getErrorMessage(e)); }
    finally { setBusyId(""); }
  }
  return <div className="dashboard-page"><PageTitle eyebrow="Rule-based recommendations" title="Matches with meaning." subtitle="Ranked with visible factors. Expired and category-incompatible food is excluded." /><div className="matching-explainer"><Sparkles size={19} /><p><strong>How the score works:</strong> category 25% · quantity 25% · shelf-life urgency 20% · distance 20% · stated demand 10%. {value?.responseMs != null && <span>Responded in {value.responseMs} ms for this request.</span>}</p></div><Notice error={error} success={notice} />{loading ? <PageLoader /> : recommendations.length ? <div className="recommendation-grid">{recommendations.map((entry) => <article className="recommendation-card panel" key={entry.donation._id}><div className="recommendation-top"><span className="match-score"><Sparkles size={16} /><strong>{entry.match.score}</strong><small>match</small></span><span className="urgency-tag"><Clock3 size={14} /> {fmtNumber(entry.match.hoursUntilExpiry)}h remaining</span></div><FoodCard donation={entry.donation} compact /><div className="match-factors">{Object.entries(entry.match.factors).map(([name, score]) => <div key={name}><span>{({ categoryFit: "Category", quantityFit: "Quantity", shelfLifeUrgency: "Shelf life", geographicFit: "Distance", demandFit: "Demand" })[name]}</span><div className="factor-track"><i style={{ width: `${score}%` }} /></div><b>{score}</b></div>)}</div><p className="match-distance">{entry.match.distanceKm == null ? "Distance unavailable" : `${fmtNumber(entry.match.distanceKm)} km away`} · Up to {fmtNumber(entry.match.recommendedQuantityKg)} kg suitable</p><button className="button button-green button-full button-small" disabled={busyId === entry.donation._id} onClick={() => requestFood(entry)}>{busyId === entry.donation._id ? "Sending request…" : "Request this food"} <ArrowRight size={15} /></button></article>)}</div> : <EmptyState title="No suitable matches right now" text="Try browsing all active listings or update your profile with demand categories, capacity, and location." icon={<Sparkles />} action={<Link className="button button-outline button-small" to="/app/profile">Update profile</Link>} />}</div>;
}

function BrowseWorkspace() {
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [key, setKey] = useState(0);
  const [food, setFood] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/donations", { params: { category: category || undefined, city: city || undefined } })
      .then(({ data }) => { setFood(data.donations); setError(""); }).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, [category, key]);
  return <div className="dashboard-page"><PageTitle title="Browse available food." subtitle="Filter live listings from nearby donors." action={<button className="button button-outline button-small" onClick={() => setKey((n) => n + 1)}>Refresh</button>} /><div className="filter-bar filter-bar-workspace"><label className="select-field"><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((item) => <option value={item} key={item}>{categoryLabels[item]}</option>)}</select><ChevronDown size={16} /></label><label className="search-field"><Search size={18} /><input value={city} onChange={(event) => setCity(event.target.value)} onKeyDown={(event) => event.key === "Enter" && setKey((n) => n + 1)} placeholder="City (press Enter to search)" /></label></div><Notice error={error} />{loading ? <PageLoader /> : food.length ? <div className="food-grid">{food.map((item) => <FoodCard key={item._id} donation={item} />)}</div> : <EmptyState title="No active food listings" text="There are no matching donations at the moment." icon={<Leaf />} />}</div>;
}

function RequestsPage() {
  const { user } = useAuth();
  const [refresh, setRefresh] = useState(0);
  const { value, loading, error } = useResource(user.role === "admin" ? "/admin/requests" : "/requests", refresh);
  const requests = value?.requests || [];
  const [actionError, setActionError] = useState("");
  async function decide(id, status) {
    setActionError("");
    try { await api.patch(user.role === "admin" ? `/admin/requests/${id}/status` : `/requests/${id}/status`, { status }); setRefresh((n) => n + 1); }
    catch (e) { setActionError(getErrorMessage(e)); }
  }
  return <div className="dashboard-page"><PageTitle title="Requests & handoffs." subtitle={user.role === "donor" ? "Review incoming requests and coordinate accepted pickups." : "Follow each request from decision to delivery."} /><Notice error={error || actionError} />{loading ? <PageLoader /> : requests.length ? <div className="table-card panel"><div className="table-scroll"><table><thead><tr><th>Food</th><th>{user.role === "donor" ? "Recipient" : "Donor"}</th><th>Quantity</th><th>Requested</th><th>Status</th><th>Action</th></tr></thead><tbody>{requests.map((item) => <tr key={item._id}><td><strong>{item.donation?.foodName || "Donation"}</strong><small>{categoryLabels[item.donation?.category] || ""}</small></td><td>{user.role === "donor" ? item.recipient?.organization || item.recipient?.name : item.donation?.donor?.organization || item.donation?.donor?.name || "Local donor"}</td><td>{fmtNumber(item.quantityKg)} kg</td><td>{fmtDate(item.createdAt)}</td><td><span className={`status-pill status-pill-${item.status}`}>{item.status}</span></td><td>{user.role === "donor" && item.status === "pending" ? <div className="table-actions"><button className="button button-green button-tiny" onClick={() => decide(item._id, "accepted")}>Accept</button><button className="button button-subtle button-tiny" onClick={() => decide(item._id, "rejected")}>Decline</button></div> : user.role === "recipient" && item.status === "pending" ? <button className="button button-subtle button-tiny" onClick={() => decide(item._id, "cancelled")}>Cancel request</button> : user.role === "admin" && item.status === "pending" ? <button className="button button-subtle button-tiny" onClick={() => decide(item._id, "cancelled")}>Cancel request</button> : "—"}</td></tr>)}</tbody></table></div></div> : <EmptyState title="No requests yet" text={user.role === "donor" ? "Incoming requests for your listings will show here." : "When you request food, its progress will show here."} icon={<HeartHandshake />} action={user.role === "recipient" && <Link to="/app/matches" className="button button-green button-small">Find a match <ArrowRight size={15} /></Link>} />}</div>;
}

function DeliveriesPage() {
  const { user } = useAuth();
  const [refresh, setRefresh] = useState(0);
  const { value, loading, error } = useResource("/requests/deliveries", refresh);
  const deliveries = value?.deliveries || [];
  const [actionError, setActionError] = useState("");
  async function updateDelivery(id, status) {
    setActionError("");
    try { await api.patch(`/requests/deliveries/${id}`, { status }); setRefresh((n) => n + 1); }
    catch (e) { setActionError(getErrorMessage(e)); }
  }
  return <div className="dashboard-page"><PageTitle title="Delivery tracking." subtitle="Stay in sync from accepted request through the final handoff." /><Notice error={error || actionError} />{loading ? <PageLoader /> : deliveries.length ? <div className="delivery-grid">{deliveries.map((delivery) => <article className="delivery-card panel" key={delivery._id}><div className="delivery-card-top"><span className="delivery-icon"><Truck /></span><span className={`status-pill status-pill-${delivery.status}`}>{delivery.status.replace("_", " ")}</span></div><h3>{delivery.request?.donation?.foodName || "Food handoff"}</h3><p>{fmtNumber(delivery.request?.quantityKg)} kg · {delivery.request?.donation?.pickupLocation?.city || "Pickup location"}</p><div className="delivery-route"><span><i /> Pickup arranged</span><span className="route-line" /><span><i /> Delivered to {delivery.request?.recipient?.organization || delivery.request?.recipient?.name || "recipient"}</span></div><div className="delivery-date">Updated {fmtDate(delivery.updatedAt)}</div>{delivery.status !== "delivered" && delivery.status !== "issue_reported" && <div className="delivery-actions">{delivery.status === "scheduled" && user.role === "donor" && <button className="button button-outline button-small" onClick={() => updateDelivery(delivery._id, "picked_up")}>Mark picked up</button>}<button className="button button-green button-small" onClick={() => updateDelivery(delivery._id, "delivered")}>Mark delivered <Check size={15} /></button></div>}</article>)}</div> : <EmptyState title="No deliveries in progress" text="Accepted requests create a delivery record that will appear here." icon={<Truck />} />}</div>;
}

function ProfilePage({ user }) {
  const { setUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name || "", organization: user.organization || "", phone: user.phone || "", address: user.address || "",
    city: user.location?.city || "", longitude: user.location?.coordinates?.[0] ?? "", latitude: user.location?.coordinates?.[1] ?? "", demandCategories: user.demandCategories || [],
    capacityKg: user.capacityKg ?? "", weeklyDemandKg: user.weeklyDemandKg ?? ""
  });
  const [error, setError] = useState(""); const [success, setSuccess] = useState(""); const [busy, setBusy] = useState(false);
  function change(event) { setForm((state) => ({ ...state, [event.target.name]: event.target.value })); }
  function toggleCategory(value) { setForm((state) => ({ ...state, demandCategories: state.demandCategories.includes(value) ? state.demandCategories.filter((item) => item !== value) : [...state.demandCategories, value] })); }
  async function submit(event) {
    event.preventDefault(); setError(""); setSuccess(""); setBusy(true);
    if (Boolean(form.longitude) !== Boolean(form.latitude)) { setError("Enter both longitude and latitude, or leave both blank."); setBusy(false); return; }
    const { longitude, latitude, ...profile } = form;
    const payload = { ...profile, coordinates: longitude && latitude ? [Number(longitude), Number(latitude)] : undefined, capacityKg: form.capacityKg === "" ? undefined : Number(form.capacityKg), weeklyDemandKg: form.weeklyDemandKg === "" ? undefined : Number(form.weeklyDemandKg) };
    try { const { data } = await api.patch("/auth/me", payload); setUser(data.user); setSuccess("Profile updated."); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  }
  return <div className="dashboard-page"><PageTitle title="Your profile." subtitle="Keep your organization and matching details up to date." /><Notice error={error} success={success} /><form className="panel profile-form" onSubmit={submit}><div className="profile-head"><span className="profile-avatar profile-avatar-large">{user.name?.slice(0, 1).toUpperCase()}</span><div><h2>{user.organization || user.name}</h2><p>{user.email} · {user.role}</p></div></div><div className="form-two"><FormField label="Contact name" name="name" value={form.name} onChange={change} required /><FormField label="Organization" name="organization" value={form.organization} onChange={change} /></div><div className="form-two"><FormField label="Phone" name="phone" value={form.phone} onChange={change} /><FormField label="City" name="city" value={form.city} onChange={change} /></div><FormField label="Pickup / organization address" name="address" value={form.address} onChange={change} /><div className="form-two"><FormField label="Longitude (optional)" type="number" step="any" min="-180" max="180" name="longitude" value={form.longitude} onChange={change} placeholder="73.8567" /><FormField label="Latitude (optional)" type="number" step="any" min="-90" max="90" name="latitude" value={form.latitude} onChange={change} placeholder="18.5204" /></div><p className="profile-coordinate-hint">Add decimal coordinates to enable distance-aware matching. Coordinates are optional; without them, recommendations use a neutral distance factor.</p><div className="form-two"><FormField label="Pickup capacity (kg)" type="number" min="0" name="capacityKg" value={form.capacityKg} onChange={change} /><FormField label="Weekly demand (kg)" type="number" min="0" name="weeklyDemandKg" value={form.weeklyDemandKg} onChange={change} /></div>{user.role === "recipient" && <fieldset className="category-fieldset"><legend>Food categories your organization can use</legend><div className="category-chips">{categories.map((item) => <button type="button" key={item} className={form.demandCategories.includes(item) ? "selected" : ""} onClick={() => toggleCategory(item)}>{form.demandCategories.includes(item) && <Check size={13} />}{categoryLabels[item]}</button>)}</div></fieldset>}<div className="form-actions"><button className="button button-green" disabled={busy}>{busy ? "Saving…" : "Save profile"} <Check size={16} /></button></div></form></div>;
}

function AdminDashboard() {
  const { value, loading, error } = useResource("/admin/overview");
  const data = value?.overview;
  if (loading) return <PageLoader />;
  return <div className="dashboard-page"><PageTitle eyebrow="Administrator" title="Platform overview." subtitle="A live snapshot from current database records." action={<Link className="button button-outline button-small" to="/app/admin/analytics">View analytics <ArrowRight size={15} /></Link>} /><Notice error={error} /><div className="stats-grid admin-stats">{data && <>
    <StatCard label="Active donors" value={fmtNumber(data.donors)} note="Registered donor accounts" icon={<Sprout />} tone="stat-green" />
    <StatCard label="Recipients" value={fmtNumber(data.recipients)} note="Active organizations" icon={<Users />} tone="stat-peach" />
    <StatCard label="Food listings" value={fmtNumber(data.donations)} note="All donation records" icon={<PackageCheck />} tone="stat-lilac" />
    <StatCard label="Requests" value={fmtNumber(data.requests)} note="All request records" icon={<HeartHandshake />} tone="stat-blue" />
    <StatCard label="Redistributed" value={fmtNumber(data.successfulRedistributions)} note="Deliveries marked complete" icon={<Truck />} tone="stat-green" />
    <StatCard label="Expired records" value={fmtNumber(data.expiredFood)} note="Not a waste-prevention metric" icon={<Clock3 />} tone="stat-peach" />
  </>}</div><div className="dashboard-columns"><section className="panel"><div className="panel-heading"><div><h2>Redistribution activity</h2><p>Recorded successful handoffs</p></div></div><div className="admin-kg"><strong>{fmtNumber(data?.redistributedKg)}<small> kg</small></strong><span>Based on requests marked delivered; this is an operational count, not independently measured waste reduction.</span></div></section><section className="panel panel-highlight"><div className="panel-heading"><div><h2>Quick management</h2><p>Review platform operations</p></div></div><div className="quick-links"><Link to="/app/admin/users"><Users /> Manage accounts <ArrowRight /></Link><Link to="/app/admin/donations"><PackageCheck /> Review donations <ArrowRight /></Link><Link to="/app/requests"><HeartHandshake /> Manage requests <ArrowRight /></Link></div></section></div></div>;
}

function AdminUsers() {
  const { value, loading, error } = useResource("/admin/users");
  const [users, setUsers] = useState([]);
  const [actionError, setActionError] = useState("");
  useEffect(() => { if (value) setUsers(value.users); }, [value]);
  async function toggle(user) {
    try { const { data } = await api.patch(`/admin/users/${user._id}/status`, { isActive: !user.isActive }); setUsers((items) => items.map((item) => item._id === user._id ? data.user : item)); }
    catch (e) { setActionError(getErrorMessage(e)); }
  }
  return <div className="dashboard-page"><PageTitle title="People & organizations." subtitle="Review account status for registered donors and recipients." /><Notice error={error || actionError} />{loading ? <PageLoader /> : <div className="table-card panel"><div className="table-scroll"><table><thead><tr><th>Account</th><th>Role</th><th>Location</th><th>Joined</th><th>Status</th><th>Action</th></tr></thead><tbody>{users.map((user) => <tr key={user._id}><td><strong>{user.organization || user.name}</strong><small>{user.email}</small></td><td><span className="role-tag">{user.role}</span></td><td>{user.location?.city || "—"}</td><td>{fmtDate(user.createdAt)}</td><td><span className={`status-pill ${user.isActive ? "status-pill-delivered" : "status-pill-cancelled"}`}>{user.isActive ? "Active" : "Inactive"}</span></td><td><button className="button button-outline button-tiny" onClick={() => toggle(user)}>{user.isActive ? "Deactivate" : "Activate"}</button></td></tr>)}</tbody></table></div>{users.length === 0 && <EmptyState title="No accounts yet" text="Registered platform accounts will appear here." icon={<Users />} />}</div>}</div>;
}

function AdminDonations() {
  const { value, loading, error } = useResource("/admin/donations");
  const donations = value?.donations || [];
  return <div className="dashboard-page"><PageTitle title="Donation oversight." subtitle="Monitor food listings, quantities, expiry, and donor details." /><Notice error={error} />{loading ? <PageLoader /> : <div className="table-card panel"><div className="table-scroll"><table><thead><tr><th>Food listing</th><th>Donor</th><th>Quantity</th><th>Pickup city</th><th>Expiry</th><th>Status</th></tr></thead><tbody>{donations.map((item) => <tr key={item._id}><td><strong>{item.foodName}</strong><small>{categoryLabels[item.category]}</small></td><td>{item.donor?.organization || item.donor?.name || "—"}</td><td>{fmtNumber(item.remainingKg ?? item.quantityKg)} / {fmtNumber(item.quantityKg)} kg</td><td>{item.pickupLocation?.city || "—"}</td><td>{fmtDate(item.expiresAt)}</td><td><span className={`status-pill status-pill-${item.status}`}>{item.status.replace("_", " ")}</span></td></tr>)}</tbody></table></div>{donations.length === 0 && <EmptyState title="No donations recorded" text="Food listings will be shown here." icon={<PackageCheck />} />}</div>}</div>;
}

function AdminAnalytics() {
  const { value, loading, error } = useResource("/admin/analytics");
  const analytics = value?.analytics;
  if (loading) return <PageLoader />;
  const maxCategory = Math.max(1, ...(analytics?.donationsByCategory || []).map((item) => item.count));
  return <div className="dashboard-page"><PageTitle title="Analytics & reports." subtitle="Metrics calculated from the connected database, with definitions and limits." /><Notice error={error} /><div className="analytics-grid"><section className="panel"><div className="panel-heading"><div><h2>Listings by category</h2><p>Count of donation records</p></div></div>{analytics?.donationsByCategory?.length ? <div className="bar-list">{analytics.donationsByCategory.map((item) => <div className="bar-row" key={item._id}><div><span>{categoryLabels[item._id] || item._id}</span><b>{item.count}</b></div><span className="bar-track"><i style={{ width: `${(item.count / maxCategory) * 100}%` }} /></span><small>{fmtNumber(item.quantityKg)} kg listed in total</small></div>)}</div> : <EmptyState title="No category data" text="Donation activity will appear as records are created." icon={<Utensils />} />}</section><section className="panel"><div className="panel-heading"><div><h2>Request outcomes</h2><p>Current request state counts</p></div></div><div className="metric-list">{(analytics?.requestsByStatus || []).map((item) => <div key={item._id}><span className={`activity-dot status-${item._id}`} />{item._id}<strong>{item.count}</strong></div>)}</div><div className="rate-callout"><span>Successful redistribution rate</span><strong>{fmtNumber(analytics?.successfulRedistributionRate)}%</strong><small>Delivered delivery records divided by all requests.</small></div></section><section className="panel evaluation-panel"><div className="panel-heading"><div><h2>Evaluation & safeguards</h2><p>Research indicators and measurement boundaries</p></div><span className="evaluation-icon"><ShieldCheck /></span></div><div className="evaluation-row"><span>Expired donation records</span><strong>{fmtNumber(analytics?.expiredFoodRecords)}</strong></div><div className="evaluation-note"><strong>Recommendation relevance</strong><p>No reviewer ground-truth labels are collected, so relevance is not represented as a measured accuracy result. Match factors are visible to recipients.</p></div><div className="evaluation-note"><strong>Waste reduction</strong><p>Delivered kilograms are operational records only; they are not a verified or causal waste-reduction estimate.</p></div><Link to="/app/admin/evaluation" className="text-link">View baseline comparison <ArrowRight size={15} /></Link></section></div></div>;
}

function MatchingEvaluation() {
  const { value, loading, error } = useResource("/admin/evaluation");
  const evaluation = value?.evaluation;
  const rows = evaluation ? [["Rule-based ranker", evaluation.ruleBased], ["Expiry-first baseline", evaluation.baselineExpiryFirst]] : [];
  return <div className="dashboard-page"><PageTitle eyebrow="Live database evaluation" title="Matching evaluation." subtitle="Compare the explainable score ranker to a simple expiry-first baseline on the same eligible records." /><Notice error={error} />{loading ? <PageLoader /> : evaluation ? <><div className="matching-explainer"><Sparkles size={19} /><p><strong>Current dataset:</strong> {evaluation.dataset.activeRecipients} active recipient profiles and {evaluation.dataset.eligibleDonationRecords} active, in-date donation records. This is a snapshot from your configured database, not a pilot study.</p></div><div className="comparison-grid">{rows.map(([label, stats]) => <section className="panel comparison-card" key={label}><h2>{label}</h2><span>Top-k candidates <b>{stats.recommendationCount}</b></span><span>Mean transparent-score proxy <b>{stats.meanTransparentScoreProxy ?? "—"}</b></span><span>Response time <b>{stats.responseMs} ms</b></span><span>Expired recommendations <b>{stats.expiredRecommendations}</b></span></section>)}</div><section className="panel evaluation-detail"><h2>Method and interpretation</h2><p>{evaluation.method}</p><p>{evaluation.measuredOutcomes}</p><p>Successful redistribution and delivered kilograms are reported separately in Analytics &amp; Reports. Do not interpret them as independently verified food-waste reduction.</p></section></> : null}</div>;
}

function EmptyState({ title, text, icon, action }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><h3>{title}</h3><p>{text}</p>{action}</div>;
}

export default App;
