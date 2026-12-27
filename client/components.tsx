import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  House,
  ArrowUpRight,
  ArrowRight,
  Heart,
  Plus,
  MapPin,
  BedDouble,
  Bath,
  Maximize,
  X,
  GitCompareArrows,
  ChevronDown,
  LogOut,
  LayoutDashboard,
  MessageSquare,
  Check,
  LoaderCircle,
  Menu,
} from 'lucide-react';
import { api, json } from './api';
import { useStore } from './store';
import { money, type Property, type User, type Role } from './types';

export function Logo() {
  return (
    <Link className="logo" to="/" aria-label="EstateHub home">
      <span className="logo-symbol">
        <House size={22} strokeWidth={1.7} />
      </span>
      estate<span>hub</span>
      <span className="logo-dot">.</span>
    </Link>
  );
}
export function Header() {
  const { user, openAuth, logout, favourites, compare } = useStore();
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const transaction = new URLSearchParams(location.search).get('transaction');
  useEffect(() => {
    if (location.pathname !== '/' || !transaction) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById('properties')?.scrollIntoView({ behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname, transaction]);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo />
        <nav className={menu ? 'main-nav mobile-open' : 'main-nav'} aria-label="Main navigation">
          <Link
            className={location.pathname === '/' && !transaction ? 'active' : ''}
            aria-current={location.pathname === '/' && !transaction ? 'page' : undefined}
            to="/"
            onClick={() => setMenu(false)}
          >
            Discover
          </Link>
          <Link
            className={location.pathname === '/' && transaction === 'buy' ? 'active' : ''}
            aria-current={location.pathname === '/' && transaction === 'buy' ? 'page' : undefined}
            to="/?transaction=buy"
            onClick={() => setMenu(false)}
          >
            Buy a home
          </Link>
          <Link
            className={location.pathname === '/' && transaction === 'rent' ? 'active' : ''}
            aria-current={location.pathname === '/' && transaction === 'rent' ? 'page' : undefined}
            to="/?transaction=rent"
            onClick={() => setMenu(false)}
          >
            Rent a home
          </Link>
          <NavLink to="/saved" onClick={() => setMenu(false)}>
            Saved homes{' '}
            {favourites.length > 0 && <span className="nav-count">{favourites.length}</span>}
          </NavLink>
        </nav>
        <div className="header-actions">
          <Link
            className="icon-button compare-link"
            to="/compare"
            aria-label={`Compare properties, ${compare.length} selected`}
          >
            <GitCompareArrows size={20} />
            {compare.length > 0 && <span className="count-bubble">{compare.length}</span>}
          </Link>
          {user ? (
            <details className="account-menu">
              <summary>
                <span className="avatar">{user.name.slice(0, 1)}</span>
                <span className="account-name">{user.name.split(' ')[0]}</span>
                <ChevronDown size={14} />
              </summary>
              <div className="dropdown">
                <small>Signed in as {user.role}</small>
                <strong>{user.name}</strong>
                <Link
                  to={user.role === 'seeker' ? '/inquiries' : '/dashboard'}
                  onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}
                >
                  {user.role === 'seeker' ? (
                    <MessageSquare size={17} />
                  ) : (
                    <LayoutDashboard size={17} />
                  )}
                  {user.role === 'seeker' ? 'My inquiries' : 'Dashboard'}
                </Link>
                <button
                  onClick={() => {
                    void logout();
                    navigate('/');
                  }}
                >
                  <LogOut size={17} />
                  Sign out
                </button>
              </div>
            </details>
          ) : (
            <button className="text-button sign-in" onClick={openAuth}>
              Sign in
            </button>
          )}
          <button
            className="button small list-property"
            onClick={() => {
              if (!user) openAuth();
              else if (user.role === 'seeker') navigate('/list-property');
              else navigate('/dashboard?create=true');
            }}
          >
            <Plus size={17} />
            List a property
          </button>
          <button
            className="icon-button mobile-menu"
            onClick={() => setMenu(!menu)}
            aria-label="Toggle navigation"
            aria-expanded={menu}
          >
            <Menu size={23} />
          </button>
        </div>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="footer-main">
        <div>
          <Logo />
          <p>Good places. New beginnings.</p>
        </div>
        <div className="footer-links">
          <Link to="/">Explore properties</Link>
          <Link to="/list-property">
            Become a provider <ArrowUpRight size={14} />
          </Link>
          <Link to="/about">About EstateHub</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} EstateHub. Made for your next chapter.</span>
        <span>Educational demo · Fictional listings & illustrative photos</span>
        <span>
          Bengaluru, India <span className="green-dot" />
        </span>
      </div>
    </footer>
  );
}
export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? 'wide' : ''}`}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
      aria-label={title}
    >
      <div className="modal-header">
        <h2>{title}</h2>
        <button className="icon-button" onClick={close} aria-label="Close dialog">
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function AuthModal() {
  const { closeAuth, setUser, notify } = useStore();
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      const response = await api<{ user: User }>(
        `/auth/${register ? 'register' : 'login'}`,
        json('POST', data),
      );
      setUser(response.user);
      closeAuth();
      notify(`Welcome${register ? '' : ' back'}, ${response.user.name.split(' ')[0]}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function demo(role: Role) {
    setBusy(true);
    setError('');
    try {
      const d = await api<{ user: User }>(
        '/auth/login',
        json('POST', { email: `${role}@estatehub.local`, password: 'EstateHub123!' }),
      );
      setUser(d.user);
      closeAuth();
      notify(`Exploring EstateHub as a ${role}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={register ? 'A new beginning starts here.' : 'Welcome to your next chapter.'}
      close={closeAuth}
    >
      <p className="muted">
        {register
          ? 'Create an account to find a place or share yours.'
          : 'Sign in to save the places you love and connect with providers.'}
      </p>
      <form onSubmit={submit} className="form-stack">
        {register && (
          <label>
            Full name
            <input
              name="name"
              autoComplete="name"
              placeholder="Your name"
              minLength={2}
              maxLength={80}
              required
            />
          </label>
        )}
        <label>
          Email address
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            placeholder="At least 8 characters"
            minLength={8}
            maxLength={128}
            required
          />
        </label>
        {register && (
          <label>
            I’m here to
            <select name="role">
              <option value="seeker">Find a property</option>
              <option value="provider">List my properties</option>
            </select>
          </label>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button full" disabled={busy}>
          {busy ? (
            <LoaderCircle className="spin" size={18} />
          ) : (
            <>
              {register ? 'Create account' : 'Sign in'}
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>
      <p className="auth-switch">
        {register ? 'Already have an account?' : 'New to EstateHub?'}{' '}
        <button
          className="text-button green"
          onClick={() => {
            setRegister(!register);
            setError('');
          }}
        >
          {register ? 'Sign in' : 'Create an account'}
        </button>
      </p>
      <div className="demo-logins">
        <span>JUST LOOKING AROUND? TRY A DEMO</span>
        <div>
          {(['seeker', 'provider', 'admin'] as Role[]).map((role) => (
            <button
              disabled={busy}
              className="button outline small"
              key={role}
              onClick={() => void demo(role)}
            >
              {role[0].toUpperCase() + role.slice(1)}
            </button>
          ))}
        </div>
        <small>Demo accounts are shared and reset only when the database is removed.</small>
      </div>
    </Modal>
  );
}
export function PropertyCard({ p }: { p: Property }) {
  const { favourites, toggleSave, compare, toggleCompare } = useStore();
  const saved = favourites.some((f) => f.id === p.id);
  const compared = compare.includes(p.id);
  return (
    <article className="property-card">
      <div className="card-photo">
        <Link to={`/properties/${p.id}`} tabIndex={-1} aria-hidden="true">
          <img src={p.images[0]} alt={`${p.title} in ${p.location}`} loading="lazy" />
        </Link>
        <div className="card-badges">
          <span className="badge">For {p.transactionType === 'buy' ? 'sale' : 'rent'}</span>
          {p.featured && <span className="badge featured">Featured</span>}
          {p.status !== 'available' && <span className="badge">{p.status}</span>}
        </div>
        <button
          className={`save-button ${saved ? 'saved' : ''}`}
          aria-label={`${saved ? 'Unsave' : 'Save'} ${p.title}`}
          aria-pressed={saved}
          onClick={() => void toggleSave(p)}
        >
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
        </button>
        <span className="photo-count">
          <span /> <span /> <span />
        </span>
      </div>
      <div className="card-body">
        <div className="card-price">
          <strong>
            {money(p.price)}
            {p.transactionType === 'rent' && <small> / month</small>}
          </strong>
          <span className="type-label">{p.type}</span>
        </div>
        <h3>
          <Link to={`/properties/${p.id}`}>{p.title}</Link>
        </h3>
        <p className="location">
          <MapPin size={14} />
          {p.location}, Bengaluru
        </p>
        <div className="property-specs">
          {p.bedrooms > 0 && (
            <span>
              <BedDouble size={16} />
              {p.bedrooms} beds
            </span>
          )}
          <span>
            <Bath size={16} />
            {p.bathrooms} baths
          </span>
          <span>
            <Maximize size={15} />
            {p.area.toLocaleString()} sq.ft
          </span>
        </div>
        <div className="card-bottom">
          <button
            className={`compare-button ${compared ? 'selected' : ''}`}
            onClick={() => toggleCompare(p.id)}
            aria-pressed={compared}
          >
            {compared ? <Check size={15} /> : <GitCompareArrows size={15} />}
            {compared ? 'Added to compare' : 'Compare'}
          </button>
          <Link to={`/properties/${p.id}`}>
            View details
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
export function EmptyState({
  icon = <House size={30} />,
  title,
  text,
  action,
}: {
  icon?: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span>{icon}</span>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={24} />
      Finding your next chapter…
    </div>
  );
}
export function SignInGate({ text }: { text: string }) {
  const { openAuth } = useStore();
  return (
    <EmptyState
      title="Make yourself at home."
      text={text}
      action={
        <button className="button" onClick={openAuth}>
          Sign in to continue
          <ArrowRight size={17} />
        </button>
      }
    />
  );
}
