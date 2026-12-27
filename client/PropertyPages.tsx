import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Heart,
  Share2,
  BedDouble,
  Bath,
  Maximize,
  Check,
  MessageSquare,
  GitCompareArrows,
  X,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { api, json } from './api';
import { useStore } from './store';
import { money, price, type Property, type Inquiry } from './types';
import { EmptyState, Loading, Modal, PropertyCard, SignInGate } from './components';

export function PropertyDetail() {
  const { id } = useParams();
  const { user, favourites, toggleSave, compare, toggleCompare, openAuth, notify } = useStore();
  const [p, setProperty] = useState<Property | null>(null);
  const [error, setError] = useState('');
  const [inquire, setInquire] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    setProperty(null);
    setError('');
    setSent(false);
    api<{ property: Property }>(`/properties/${id}`)
      .then((d) => {
        if (active) setProperty(d.property);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  if (error)
    return (
      <section className="page-width">
        <EmptyState
          title="This place is no longer here."
          text={error}
          action={
            <Link to="/" className="button">
              Back to discovering
              <ArrowRight size={16} />
            </Link>
          }
        />
      </section>
    );
  if (!p) return <Loading />;
  const saved = favourites.some((f) => f.id === p.id);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const message = new FormData(e.currentTarget).get('message');
    try {
      await api('/inquiries', json('POST', { propertyId: p!.id, message }));
      setInquire(false);
      setSent(true);
      notify('Your inquiry is on its way. Follow the conversation in My inquiries.');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function startInquiry() {
    if (!user) openAuth();
    else if (user.role !== 'seeker') notify('Sign in with a seeker account to send an inquiry.');
    else setInquire(true);
  }
  return (
    <section className="page-width detail-page">
      <div className="breadcrumbs">
        <Link to="/">Discover</Link>
        <span>/</span>
        <Link to={`/?location=${encodeURIComponent(p.location)}`}>{p.location}</Link>
        <span>/</span>
        <span>{p.title}</span>
      </div>
      <div className="detail-heading">
        <div>
          <div className="inline-badges">
            <span className="pill">For {p.transactionType === 'buy' ? 'sale' : 'rent'}</span>
            <span className="type-label">{p.type}</span>
            <span className={`availability ${p.status === 'available' ? '' : 'unavailable'}`}>
              <i />
              {p.status === 'available' ? 'Available' : p.status === 'sold' ? 'Sold' : 'Rented'}
            </span>
          </div>
          <h1>{p.title}</h1>
          <p className="location">
            <MapPin size={16} />
            {p.address}
          </p>
        </div>
        <div className="detail-actions">
          <button className="button outline small" onClick={() => void toggleSave(p)}>
            <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
            {saved ? 'Saved' : 'Save'}
          </button>
          <button
            className="button outline small"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                notify('Property link copied.');
              } catch {
                notify('Copy the address from your browser to share this property.');
              }
            }}
          >
            <Share2 size={16} />
            Share
          </button>
        </div>
      </div>
      <div className="property-gallery">
        {p.images.map((image, i) => (
          <button
            key={`${image}-${i}`}
            onClick={() => setLightbox(i)}
            aria-label={`Open property photo ${i + 1}`}
          >
            <img src={image} alt={`${p.title}, view ${i + 1}`} />
            {i === 2 && (
              <span>
                View all photos
                <Maximize size={14} />
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="detail-layout">
        <div>
          <div className="detail-specs">
            {p.bedrooms > 0 && (
              <span>
                <BedDouble />
                <strong>{p.bedrooms} bedrooms</strong>
              </span>
            )}
            <span>
              <Bath />
              <strong>{p.bathrooms} bathrooms</strong>
            </span>
            <span>
              <Maximize />
              <strong>{p.area.toLocaleString()} sq.ft</strong>
            </span>
            <span>
              <Building2 />
              <strong>{p.type}</strong>
            </span>
          </div>
          <div className="detail-section">
            <div className="eyebrow">A CLOSER LOOK</div>
            <h2>Room for your kind of life.</h2>
            <p>{p.description}</p>
          </div>
          <div className="detail-section">
            <h2>The little things, considered.</h2>
            <div className="amenities">
              {p.amenities.map((a) => (
                <span key={a}>
                  <Check size={16} />
                  {a}
                </span>
              ))}
            </div>
          </div>
          <div className="detail-section">
            <h2>A neighbourhood to call yours.</h2>
            <p className="location">
              <MapPin size={17} />
              {p.location}, Bengaluru, Karnataka
            </p>
            <div className="location-panel">
              <div>
                <MapPin size={32} />
                <strong>{p.location}</strong>
                <span>Bengaluru</span>
              </div>
              <Link
                to={`/?location=${encodeURIComponent(p.location)}`}
                className="button outline small"
              >
                More in this neighbourhood
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
          <p className="fine-print">
            This is a fictional demo listing. Photography is illustrative and does not represent a
            verified address. Prices, ownership, and availability are sample data.
          </p>
        </div>
        <aside className="contact-card">
          <span className="eyebrow">YOUR NEXT CHAPTER, FROM</span>
          <h2>
            {money(p.price)}
            {p.transactionType === 'rent' && <small> / month</small>}
          </h2>
          <p className="muted">
            {p.transactionType === 'buy'
              ? `${money(Math.round(p.price / p.area))} per sq.ft · Asking price`
              : 'Monthly rental · Sample listing'}
          </p>
          <div className="provider-person">
            <span className="avatar large">{p.owner?.name.slice(0, 1) || 'P'}</span>
            <div>
              <strong>{p.owner?.name || 'Property provider'}</strong>
              <small>Listing provider</small>
            </div>
            <MessageSquare size={22} />
          </div>
          {sent ? (
            <Link to="/inquiries" className="button full">
              <Check size={18} />
              Inquiry sent — view conversation
            </Link>
          ) : (
            <button
              className="button full"
              disabled={p.status !== 'available'}
              onClick={startInquiry}
            >
              Contact provider
              <ArrowUpRight size={18} />
            </button>
          )}
          <button className="button outline full" onClick={() => toggleCompare(p.id)}>
            <GitCompareArrows size={17} />
            {compare.includes(p.id) ? 'Remove from comparison' : 'Add to comparison'}
          </button>
          <p className="contact-note">
            <MessageSquare size={14} />
            Conversations stay right here in EstateHub.
          </p>
        </aside>
      </div>
      <Link to="/" className="back-link">
        <ArrowLeft size={16} />
        Back to all properties
      </Link>
      {inquire && (
        <Modal title="Start a conversation." close={() => setInquire(false)}>
          <p className="muted">
            Ask {p.owner?.name.split(' ')[0] || 'the provider'} about {p.title}.
          </p>
          <form className="form-stack" onSubmit={send}>
            <label>
              Your message
              <textarea
                name="message"
                rows={5}
                minLength={10}
                maxLength={2000}
                required
                defaultValue={`Hi, I’m interested in ${p.title}. Could you share a little more about the property?`}
              />
            </label>
            <p className="fine-print">
              Your name and account email will be shared with the listing provider.
            </p>
            <button className="button full" disabled={busy}>
              {busy ? 'Sending…' : 'Send inquiry'}
              <ArrowUpRight size={18} />
            </button>
          </form>
        </Modal>
      )}
      {lightbox !== null && (
        <Modal
          title={`${p.title} · ${lightbox + 1} of ${p.images.length}`}
          wide
          close={() => setLightbox(null)}
        >
          <img
            className="lightbox-image"
            src={p.images[lightbox]}
            alt={`Property view ${lightbox + 1}`}
          />
          <div className="lightbox-controls">
            <button
              className="button outline small"
              onClick={() => setLightbox((lightbox + p.images.length - 1) % p.images.length)}
            >
              <ChevronLeft size={17} />
              Previous
            </button>
            <button
              className="button outline small"
              onClick={() => setLightbox((lightbox + 1) % p.images.length)}
            >
              Next
              <ChevronRight size={17} />
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}

export function SavedHomes() {
  const { user, ready, favourites } = useStore();
  return (
    <section className="page-width collection-page">
      <div className="eyebrow">KEEP THE GOOD ONES CLOSE</div>
      <h1>
        Places you’re drawn to<span>.</span>
      </h1>
      <p className="lead">A little collection of possibilities, saved for another look.</p>
      {!ready ? (
        <Loading />
      ) : !user ? (
        <SignInGate text="Sign in to keep your favourite properties together, wherever your search takes you." />
      ) : user.role !== 'seeker' ? (
        <EmptyState
          title="A space for seekers."
          text="Saved homes belong to seeker accounts. You can manage your properties in your dashboard."
          action={
            <Link className="button" to="/dashboard">
              Open dashboard
              <ArrowRight size={16} />
            </Link>
          }
        />
      ) : favourites.length ? (
        <>
          <p className="collection-count">
            {favourites.length} saved {favourites.length === 1 ? 'property' : 'properties'}
          </p>
          <div className="property-grid">
            {favourites.map((p) => (
              <PropertyCard key={p.id} p={p} />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          icon={<Heart size={30} />}
          title="Your favourites will feel at home here."
          text="Tap the heart on a property to save it. Come back anytime for a second look."
          action={
            <Link className="button" to="/">
              Find a place you love
              <ArrowRight size={16} />
            </Link>
          }
        />
      )}
    </section>
  );
}

export function CompareHomes() {
  const { compare, toggleCompare } = useStore();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all(
      compare.map((id) =>
        api<{ property: Property }>(`/properties/${id}`)
          .then((d) => d.property)
          .catch(() => null),
      ),
    )
      .then((items) => {
        if (active) {
          setProperties(items.filter((p) => p !== null));
          if (items.some((p) => !p))
            setError(
              'A selected listing is no longer available. Remove it below to make room for another.',
            );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [compare]);
  return (
    <section className="page-width collection-page">
      <div className="eyebrow">SIDE BY SIDE, A LITTLE CLEARER</div>
      <h1>
        Find your better fit<span>.</span>
      </h1>
      <p className="lead">Compare up to three spaces. See what makes each one yours.</p>
      {error && (
        <div className="notice">
          {error}
          {compare
            .filter((id) => !properties.some((p) => p.id === id))
            .map((id) => (
              <button key={id} className="text-button" onClick={() => toggleCompare(id)}>
                Remove unavailable listing #{id}
              </button>
            ))}
        </div>
      )}
      {loading ? (
        <Loading />
      ) : !properties.length ? (
        <EmptyState
          icon={<GitCompareArrows size={30} />}
          title="Good choices deserve a closer look."
          text="Select Compare on up to three property cards, then explore their details side by side."
          action={
            <Link to="/" className="button">
              Discover properties
              <ArrowRight size={16} />
            </Link>
          }
        />
      ) : (
        <div className="comparison-scroll">
          <div
            className="comparison-grid"
            style={{
              gridTemplateColumns: `150px repeat(${properties.length}, minmax(230px, 1fr))`,
            }}
          >
            <div className="comparison-label">YOUR SHORTLIST</div>
            {properties.map((p) => (
              <div className="comparison-property" key={p.id}>
                <button
                  className="save-button"
                  aria-label={`Remove ${p.title} from comparison`}
                  onClick={() => toggleCompare(p.id)}
                >
                  <X size={17} />
                </button>
                <Link to={`/properties/${p.id}`}>
                  <img src={p.images[0]} alt={p.title} />
                  <h3>{p.title}</h3>
                </Link>
                <p>{p.location}</p>
              </div>
            ))}
            {(
              [
                'Price',
                'Property type',
                'Looking to',
                'Bedrooms',
                'Bathrooms',
                'Area',
                'Availability',
                'Amenities',
              ] as const
            ).map((label) => (
              <CompareRow key={label} label={label} properties={properties} />
            ))}
            <div />
            {properties.map((p) => (
              <Link key={p.id} to={`/properties/${p.id}`} className="button small">
                Take a closer look
                <ArrowUpRight size={16} />
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
function CompareRow({ label, properties }: { label: string; properties: Property[] }) {
  return (
    <>
      <div className="comparison-label">{label}</div>
      {properties.map((p) => (
        <div className="comparison-cell" key={p.id}>
          {label === 'Price' ? (
            <strong>{price(p)}</strong>
          ) : label === 'Property type' ? (
            p.type
          ) : label === 'Looking to' ? (
            p.transactionType === 'buy' ? (
              'Buy'
            ) : (
              'Rent'
            )
          ) : label === 'Bedrooms' ? (
            p.bedrooms || '—'
          ) : label === 'Bathrooms' ? (
            p.bathrooms
          ) : label === 'Area' ? (
            `${p.area.toLocaleString()} sq.ft`
          ) : label === 'Availability' ? (
            p.status
          ) : (
            p.amenities.join(' · ')
          )}
        </div>
      ))}
    </>
  );
}

export function Inquiries({
  embedded = false,
  onUpdated,
}: {
  embedded?: boolean;
  onUpdated?: (wasNew: boolean) => void;
}) {
  const { user, ready, notify } = useStore();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reply, setReply] = useState<Inquiry | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    api<{ inquiries: Inquiry[] }>('/inquiries')
      .then((d) => {
        if (active) setInquiries(d.inquiries);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);
  async function sendReply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      await api(`/inquiries/${reply!.id}`, json('PATCH', values));
      setInquiries((items) =>
        items.map((i) =>
          i.id === reply!.id
            ? { ...i, reply: String(values.reply), status: values.status as Inquiry['status'] }
            : i,
        ),
      );
      onUpdated?.(reply!.status === 'new');
      setReply(null);
      notify('Conversation updated.');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const content = (
    <>
      {!embedded && (
        <>
          <div className="eyebrow">A CONVERSATION ABOUT WHAT’S NEXT</div>
          <h1>
            Your inquiries<span>.</span>
          </h1>
          <p className="lead">Every new beginning starts with a hello.</p>
        </>
      )}
      {!ready || loading ? (
        <Loading />
      ) : !user ? (
        <SignInGate text="Sign in to see your property inquiries and replies." />
      ) : error ? (
        <p className="form-error">{error}</p>
      ) : inquiries.length ? (
        <div className="inquiries-list">
          {inquiries.map((i) => (
            <article key={i.id} className="inquiry-card">
              <Link to={`/properties/${i.property_id}`}>
                <img src={JSON.parse(i.images)[0]} alt={i.title} />
              </Link>
              <div className="inquiry-content">
                <div className="inquiry-heading">
                  <div>
                    <Link to={`/properties/${i.property_id}`}>
                      <h3>
                        {i.title}
                        <ArrowUpRight size={16} />
                      </h3>
                    </Link>
                    <p className="location">
                      <MapPin size={13} />
                      {i.location}
                    </p>
                  </div>
                  <span className={`status-pill ${i.status}`}>
                    {i.status === 'new'
                      ? 'Awaiting reply'
                      : i.status === 'replied'
                        ? 'Replied'
                        : 'Closed'}
                  </span>
                </div>
                <p className="inquiry-message">{i.message}</p>
                <div className="inquiry-meta">
                  <span>
                    <CalendarDays size={13} />
                    {new Date(i.created_at.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  {user.role !== 'seeker' && (
                    <span>
                      From {i.sender} · {i.email}
                    </span>
                  )}
                </div>
                {i.reply && (
                  <div className="inquiry-reply">
                    <strong>Provider’s reply</strong>
                    <p>{i.reply}</p>
                  </div>
                )}
                {user.role !== 'seeker' && (
                  <button className="button outline small" onClick={() => setReply(i)}>
                    <MessageSquare size={15} />
                    {i.reply ? 'Update conversation' : 'Reply to inquiry'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<MessageSquare size={30} />}
          title={
            user?.role === 'seeker'
              ? 'Your next conversation starts with a place.'
              : 'Your inbox has room for new beginnings.'
          }
          text={
            user?.role === 'seeker'
              ? 'Open a property and contact its provider. Your messages and their replies will appear here.'
              : 'When a seeker contacts you about a property, their inquiry will appear here.'
          }
          action={
            <Link to="/" className="button">
              Explore properties
              <ArrowRight size={16} />
            </Link>
          }
        />
      )}
      {reply && (
        <Modal title="Keep the conversation going." close={() => setReply(null)}>
          <p className="muted">
            Reply to {reply.sender} about {reply.title}.
          </p>
          <blockquote>{reply.message}</blockquote>
          <form className="form-stack" onSubmit={sendReply}>
            <label>
              Your reply
              <textarea name="reply" rows={4} maxLength={2000} defaultValue={reply.reply || ''} />
            </label>
            <label>
              Conversation status
              <select name="status" defaultValue={reply.status === 'closed' ? 'closed' : 'replied'}>
                <option value="replied">Replied</option>
                <option value="closed">Closed</option>
              </select>
            </label>
            <button className="button full" disabled={busy}>
              {busy ? 'Saving…' : 'Save reply'}
              <ArrowRight size={16} />
            </button>
          </form>
        </Modal>
      )}
    </>
  );
  return embedded ? content : <section className="page-width collection-page">{content}</section>;
}
