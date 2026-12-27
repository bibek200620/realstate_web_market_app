import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Search,
  ChevronDown,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Building2,
  House,
  Trees,
  BriefcaseBusiness,
  X,
  ChevronLeft,
  ChevronRight,
  Compass,
  ShieldCheck,
  MessagesSquare,
  Sparkles,
} from 'lucide-react';
import { api } from './api';
import { PropertyCard, Modal, EmptyState } from './components';
import { money, propertyTypes, type Catalog } from './types';
import { useStore } from './store';

const categoryIcons = [Building2, House, Trees, BriefcaseBusiness];
const purchaseBudgets = [
  200_000, 300_000, 500_000, 1_000_000, 2_500_000, 5_000_000, 7_500_000, 10_000_000, 15_000_000,
  20_000_000, 30_000_000,
];
const monthlyBudgets = [15_000, 20_000, 25_000, 30_000, 40_000, 50_000, 60_000, 80_000, 100_000];

function budgetOptions(transaction: string) {
  if (transaction === 'rent') return monthlyBudgets;
  if (transaction === 'buy') return purchaseBudgets;
  return [...monthlyBudgets, ...purchaseBudgets];
}

export default function Discover() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<Catalog | null>(null);
  const [meta, setMeta] = useState<{ total: number; locations: string[] } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<{ total: number; locations: string[] }>('/meta', { signal: controller.signal })
      .then(setMeta)
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterTransaction, setFilterTransaction] = useState<string | null>(null);
  const [list, setList] = useState(false);
  const transaction = params.get('transaction') || 'buy';
  const [tab, setTab] = useState(transaction);
  const budgets = budgetOptions(tab);
  const maxPrice = tab === transaction ? Number(params.get('maxPrice')) : 0;
  const customBudget =
    Number.isSafeInteger(maxPrice) && maxPrice > 0 && !budgets.includes(maxPrice);
  const query = params.toString();
  useEffect(() => {
    setTab(transaction);
  }, [transaction, query]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api<Catalog>(`/properties?${query}`, { signal: controller.signal })
      .then(setData)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const next = new URLSearchParams();
    fields.forEach((value, key) => {
      if (String(value).trim()) next.set(key, String(value).trim());
    });
    next.set('transaction', tab);
    setParams(next);
    document.getElementById('properties')?.scrollIntoView({ behavior: 'smooth' });
  }
  const active = [
    'q',
    'transaction',
    'location',
    'type',
    'minPrice',
    'maxPrice',
    'bedrooms',
  ].filter((key) => params.has(key));
  return (
    <>
      <section className="hero">
        <div className="hero-photo" />
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="eyebrow light">
            <span /> A PLACE FOR WHAT’S NEXT
          </div>
          <h1>
            More than a place.
            <br />A <em>new beginning.</em>
          </h1>
          <p>
            Find a home that feels like you.
            <br className="mobile-break" /> Explore thoughtfully chosen spaces across Bengaluru.
          </p>
          <div className="hero-note">
            <span className="note-line" />
            Your next chapter starts with a great address.
          </div>
        </div>
        <div className="hero-caption">
          <span className="caption-dot" />
          <span>
            Spaces to grow.
            <br />
            <strong>Room to be you.</strong>
          </span>
          <ArrowUpRight size={30} strokeWidth={1} />
        </div>
        <div className="search-panel">
          <div className="search-tabs">
            <button className={tab === 'buy' ? 'active' : ''} onClick={() => setTab('buy')}>
              Buy a property
            </button>
            <button className={tab === 'rent' ? 'active' : ''} onClick={() => setTab('rent')}>
              Rent a property
            </button>
            <span>Let’s find your kind of place.</span>
          </div>
          <form onSubmit={submit} key={query} className="hero-search">
            <label className="search-location">
              <span>
                <MapPin size={16} />
                LOCATION
              </span>
              <input
                name="q"
                aria-label="Search neighbourhood or property"
                placeholder="Where would you like to live?"
                defaultValue={params.get('q') || params.get('location') || ''}
              />
            </label>
            <label>
              <span>
                <Building2 size={16} />
                PROPERTY TYPE
              </span>
              <div className="select-wrap">
                <select
                  name="type"
                  aria-label="Property type"
                  defaultValue={params.get('type') || ''}
                >
                  <option value="">All property types</option>
                  {propertyTypes.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </div>
            </label>
            <label>
              <span>
                <span className="rupee">₹</span>YOUR BUDGET
              </span>
              <div className="select-wrap">
                <select
                  key={tab}
                  name="maxPrice"
                  aria-label="Maximum budget"
                  defaultValue={maxPrice || ''}
                >
                  <option value="">Any budget</option>
                  {(customBudget ? [maxPrice, ...budgets] : budgets).map((v) => (
                    <option key={v} value={v}>
                      Up to {money(v)}
                      {tab === 'rent' ? '/mo' : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </div>
            </label>
            <button className="button search-submit">
              <Search size={19} />
              Find my place
              <ArrowRight size={18} />
            </button>
          </form>
        </div>
      </section>
      <div className="trust-strip">
        <span>
          <Compass size={17} />
          {meta?.total ?? '…'} spaces. Endless possibilities.
        </span>
        <i />
        <span>
          <MapPin size={17} />
          {meta?.locations.length ?? '…'} Bengaluru neighbourhoods
        </span>
        <i />
        <span>
          <MessagesSquare size={17} />
          Connect directly with providers
        </span>
        <span className="demo-label">
          A thoughtfully built demo <Sparkles size={13} />
        </span>
      </div>
      <section className="catalog section-width" id="properties">
        <div className="section-heading">
          <div className="section-title">
            <div className="eyebrow">FIND YOUR EVERYDAY EXTRAORDINARY</div>
            <h2>
              A place for every kind of life<span>.</span>
            </h2>
            <p>City energy or a quieter corner. There’s something here for you.</p>
          </div>
          <button
            className="button outline filter-button"
            onClick={() => setFilterTransaction(params.get('transaction') || '')}
          >
            <SlidersHorizontal size={17} />
            All filters{active.length > 0 && <span>{active.length}</span>}
          </button>
        </div>
        <div className="catalog-toolbar">
          <div className="category-tabs">
            <button
              className={!params.get('type') ? 'active' : ''}
              onClick={() => update('type', '')}
            >
              <LayoutGrid size={16} />
              All properties
            </button>
            {propertyTypes.map((type, i) => {
              const Icon = categoryIcons[i];
              return (
                <button
                  key={type}
                  className={params.get('type') === type ? 'active' : ''}
                  onClick={() => update('type', type)}
                >
                  <Icon size={17} />
                  {type === 'Plot'
                    ? 'Plots & land'
                    : type === 'Commercial'
                      ? 'Commercial'
                      : `${type}s`}
                </button>
              );
            })}
          </div>
          <div className="view-toggle">
            <button
              className={!list ? 'active' : ''}
              onClick={() => setList(false)}
              aria-label="Grid view"
              aria-pressed={!list}
            >
              <LayoutGrid size={17} />
            </button>
            <button
              className={list ? 'active' : ''}
              onClick={() => setList(true)}
              aria-label="List view"
              aria-pressed={list}
            >
              <List size={19} />
            </button>
          </div>
        </div>
        <div className="results-toolbar">
          <p>
            <strong>
              {data?.total ?? '…'} {data?.total === 1 ? 'property' : 'properties'}
            </strong>{' '}
            <span>
              to make your own
              {params.get('transaction')
                ? ` · For ${params.get('transaction') === 'buy' ? 'sale' : 'rent'}`
                : ''}
            </span>
          </p>
          <label>
            Sort by:
            <select
              aria-label="Sort properties"
              value={params.get('sort') || 'recommended'}
              onChange={(e) => update('sort', e.target.value)}
            >
              <option value="recommended">Recommended</option>
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="area-desc">Largest first</option>
            </select>
            <ChevronDown size={13} />
          </label>
        </div>
        {active.length > 0 && (
          <div className="active-filters">
            {active.map((key) => (
              <button key={key} onClick={() => update(key, '')}>
                {key === 'maxPrice'
                  ? `Up to ${money(Number(params.get(key)))}`
                  : key === 'minPrice'
                    ? `From ${money(Number(params.get(key)))}`
                    : key === 'bedrooms'
                      ? `${params.get(key)}+ bedrooms`
                      : key === 'transaction'
                        ? `For ${params.get(key) === 'buy' ? 'sale' : 'rent'}`
                        : params.get(key)}
                <X size={13} />
              </button>
            ))}
            <button className="clear-filters" onClick={() => setParams({})}>
              Clear all
            </button>
          </div>
        )}
        {loading ? (
          <div className="property-grid skeleton-grid">
            {Array.from({ length: 6 }, (_, i) => (
              <div className="skeleton" key={i}>
                <div />
                <span />
                <span />
                <span />
              </div>
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="We couldn’t load these places."
            text={error}
            action={
              <button className="button" onClick={() => setParams({})}>
                Reset search
              </button>
            }
          />
        ) : data?.properties.length ? (
          <div className={`property-grid ${list ? 'list-view' : ''}`}>
            {data.properties.map((p) => (
              <PropertyCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Search size={30} />}
            title="A little more room to explore."
            text="No properties match these filters. Try another neighbourhood or widen your budget."
            action={
              <button className="button" onClick={() => setParams({})}>
                Explore all properties
                <ArrowRight size={16} />
              </button>
            }
          />
        )}
        {data && data.pages > 1 && !loading && (
          <div className="pagination">
            <span>
              Showing {(data.page - 1) * 9 + 1}–{Math.min(data.page * 9, data.total)} of{' '}
              {data.total} properties
            </span>
            <div>
              <button
                className="icon-button"
                aria-label="Previous page"
                disabled={data.page === 1}
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.set('page', String(data.page - 1));
                  setParams(next);
                  document.getElementById('properties')?.scrollIntoView();
                }}
              >
                <ChevronLeft size={18} />
              </button>
              {Array.from({ length: data.pages }, (_, i) => (
                <button
                  aria-label={`Page ${i + 1}`}
                  aria-current={data.page === i + 1 ? 'page' : undefined}
                  className={data.page === i + 1 ? 'active' : ''}
                  key={i}
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.set('page', String(i + 1));
                    setParams(next);
                    document.getElementById('properties')?.scrollIntoView();
                  }}
                >
                  {i + 1}
                </button>
              ))}
              <button
                className="icon-button"
                aria-label="Next page"
                disabled={data.page === data.pages}
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.set('page', String(data.page + 1));
                  setParams(next);
                  document.getElementById('properties')?.scrollIntoView();
                }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </section>
      <section className="neighbourhood-section section-width">
        <div className="section-heading">
          <div>
            <div className="eyebrow">GET TO KNOW YOUR NEIGHBOURHOOD</div>
            <h2>Different corners. Same city to love.</h2>
          </div>
          <span className="neighbourhood-small">
            Find your Bengaluru <ArrowUpRight size={21} />
          </span>
        </div>
        <div className="neighbourhood-grid">
          {[
            ['Whitefield', 'Connected living, greener surroundings.', 'apartment'],
            ['Indiranagar', 'Cafés, culture, and a little more character.', 'interior'],
            ['Sarjapur Road', 'Space for everything that comes next.', 'villa'],
          ].map(([location, text, photo]) => (
            <button
              key={location}
              onClick={() => {
                setParams({ location });
                document.getElementById('properties')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <img
                src={`/images/${photo}.jpg`}
                alt={`Illustrative ${location} property`}
                loading="lazy"
              />
              <div>
                <h3>{location}</h3>
                <p>{text}</p>
              </div>
              <span>
                <ArrowUpRight size={23} />
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="provider-banner section-width">
        <div className="banner-icon">
          <House size={48} strokeWidth={1} />
          <span>+</span>
        </div>
        <div>
          <div className="eyebrow">YOUR SPACE. SOMEONE’S FRESH START.</div>
          <h2>Have a place worth discovering?</h2>
          <p>Bring your listing to life and connect with people looking for a place like yours.</p>
        </div>
        <Link to="/list-property" className="button">
          List your property
          <ArrowUpRight size={18} />
        </Link>
      </section>
      {filterTransaction !== null && (
        <Modal title="A place that fits your life." close={() => setFilterTransaction(null)}>
          <p className="muted">Narrow things down to what matters to you.</p>
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              const next = new URLSearchParams(params);
              const values = new FormData(e.currentTarget);
              values.forEach((v, k) => {
                if (v) next.set(k, String(v));
                else next.delete(k);
              });
              next.delete('page');
              setParams(next);
              setFilterTransaction(null);
            }}
          >
            <div className="form-grid">
              <label>
                Looking to
                <select
                  name="transaction"
                  value={filterTransaction}
                  onChange={(e) => setFilterTransaction(e.target.value)}
                >
                  <option value="">Buy or rent</option>
                  <option value="buy">Buy</option>
                  <option value="rent">Rent</option>
                </select>
              </label>
              <label>
                Property type
                <select name="type" defaultValue={params.get('type') || ''}>
                  <option value="">All types</option>
                  {propertyTypes.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Neighbourhood or property
              <input
                name="q"
                placeholder="e.g. Whitefield"
                defaultValue={params.get('q') || ''}
                maxLength={100}
              />
            </label>
            <div className="form-grid">
              <label>
                Minimum {filterTransaction === 'rent' ? 'rent (₹/mo)' : 'price (₹)'}
                <input
                  name="minPrice"
                  type="number"
                  list="budget-options"
                  min="0"
                  placeholder="No minimum"
                  defaultValue={params.get('minPrice') || ''}
                />
              </label>
              <label>
                Maximum {filterTransaction === 'rent' ? 'rent (₹/mo)' : 'price (₹)'}
                <input
                  name="maxPrice"
                  type="number"
                  min="1"
                  list="budget-options"
                  placeholder="No maximum"
                  defaultValue={params.get('maxPrice') || ''}
                />
                <datalist id="budget-options">
                  {budgetOptions(filterTransaction).map((value) => (
                    <option key={value} value={value} label={money(value)} />
                  ))}
                </datalist>
              </label>
            </div>
            <label>
              Bedrooms
              <select name="bedrooms" defaultValue={params.get('bedrooms') || ''}>
                <option value="">Any bedrooms</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}+ bedrooms
                  </option>
                ))}
              </select>
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setParams({});
                  setFilterTransaction(null);
                }}
              >
                Reset all
              </button>
              <button className="button">
                Show properties
                <ArrowRight size={17} />
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

export function About() {
  return (
    <section className="page-width about-page">
      <div className="eyebrow">A LITTLE ABOUT ESTATEHUB</div>
      <h1>
        Good places.
        <br />
        <em>New beginnings.</em>
      </h1>
      <p className="lead">A simpler way to find a space that feels like yours.</p>
      <img src="/images/hero.jpg" alt="An inviting home with natural light and garden views" />
      <div className="about-copy">
        <h2>A thoughtful place to start.</h2>
        <p>
          EstateHub brings property discovery, saved collections, comparison, and in-app
          conversations together. Seekers explore; providers share their spaces; administrators keep
          the catalogue organised.
        </p>
        <p>
          Built as an educational project based on the EstateHub case study, this application
          includes 30 fictional properties across 29 Bengaluru neighbourhoods. Photography is
          illustrative. Prices, ownership, and availability are sample data and are not
          independently verified.
        </p>
        <div className="about-features">
          <span>
            <Search />
            Find your fit
          </span>
          <span>
            <ShieldCheck />
            Clear role boundaries
          </span>
          <span>
            <MessagesSquare />
            Keep conversations together
          </span>
        </div>
        <Link className="button" to="/">
          Explore the neighbourhood
          <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  );
}

export function ProviderIntro() {
  return <ProviderIntroContent />;
}
function ProviderIntroContent() {
  const { user, openAuth } = useStore();
  return (
    <section className="page-width intro-page">
      <div>
        <div className="eyebrow">MAKE ROOM FOR A NEW CONNECTION</div>
        <h1>
          Your space.
          <br />
          <em>Their next chapter.</em>
        </h1>
        <p className="lead">
          A considered home deserves a thoughtful introduction. Share your property on EstateHub.
        </p>
        <ul className="intro-steps">
          <li>
            <span>01</span>
            <div>
              <h3>Create a provider account</h3>
              <p>Choose “List my properties” when you register.</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <h3>Tell your property’s story</h3>
              <p>Add the details, amenities, and a photo from our collection.</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <h3>Start a conversation</h3>
              <p>Receive and reply to inquiries in your dashboard.</p>
            </div>
          </li>
        </ul>
        {user && user.role !== 'seeker' ? (
          <Link to="/dashboard?create=true" className="button">
            Create your listing
            <ArrowUpRight size={18} />
          </Link>
        ) : user ? (
          <p className="notice">
            You’re signed in as a seeker. Sign out and create a provider account to publish
            properties.
          </p>
        ) : (
          <button className="button" onClick={openAuth}>
            Get started
            <ArrowRight size={17} />
          </button>
        )}
      </div>
      <img src="/images/villa.jpg" alt="A spacious contemporary villa with a garden" />
    </section>
  );
}
