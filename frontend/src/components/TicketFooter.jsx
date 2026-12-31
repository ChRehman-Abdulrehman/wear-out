import { useState } from 'react';
import toast from 'react-hot-toast';
import TicketStubFooter from './ui/ticket-stub-footer';
import ProgressButton from './motion/ProgressButton';
import { useConfig } from '../context/ConfigContext';
import { useCategories } from '../context/CategoryContext';
import { categoryUrl } from '../categories';
import api from '../api';

const LEGAL = [
  { label: `© ${new Date().getFullYear()} Wearout.shop — All rights reserved`, href: '/' },
  { label: 'Return & Exchange', href: '/returns/' },
];

export default function TicketFooter() {
  const config = useConfig();
  const { categories } = useCategories();
  const sections = [
    { label: 'Home', href: '/' },
    ...categories.map((top) => ({ label: top.label, href: categoryUrl(top) })),
  ];
  const c = config?.contact || {};
  const [email, setEmail] = useState('');
  const [sub, setSub] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [justSubscribed, setJustSubscribed] = useState(false);

  const subscribe = async (e) => {
    e.preventDefault();
    if (!email.trim() || subscribing) return;
    setSubscribing(true);
    try {
      await api.newsletterSubscribe(email.trim());
      setSubscribing(false);
      setJustSubscribed(true);
      setEmail('');
      toast.success("You're subscribed! 🎉");
      window.setTimeout(() => setSub(true), 950);
    } catch (err) {
      setSubscribing(false);
      toast.error(err?.response?.data?.message || 'Could not subscribe');
    }
  };

  const connect = [];
    if (c.whatsapp) connect.push({ label: 'WhatsApp', href: `https://wa.me/${c.whatsapp}` });
    if (c.phone) connect.push({ label: 'Call Now', href: `tel:${c.phone}` });
    if (c.email) connect.push({ label: 'Email Us', href: `mailto:${c.email}` });
    else connect.push({ label: 'Email Us', href: 'mailto:support@wearout.shop' });
  if (c.facebook) connect.push({ label: 'Facebook', href: c.facebook });
  if (c.instagram) connect.push({ label: 'Instagram', href: c.instagram });
  if (c.whatsappCommunity) connect.push({ label: 'WhatsApp Community', href: c.whatsappCommunity });
  if (connect.length === 0) connect.push({ label: 'Contact', href: '/contact/' });

  return (
    <div className="border-t border-[#FF1F1F]/25">
      <div className="bg-[#2B2B2B] border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#E8E8E8]">Get drop alerts + exclusive deals</p>
        {sub ? (
              <p className="text-sm text-green-400">Subscribed - watch your inbox.</p>
            ) : (
            <form onSubmit={subscribe} className="flex gap-2 w-full sm:w-auto">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="flex-1 sm:w-64 rounded-md border border-white/20 bg-white/5 text-[#E8E8E8] placeholder:text-[#E8E8E8]/40 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF1F1F]/60 focus:border-[#FF1F1F]"
              />
              <ProgressButton
                type="submit"
                loading={subscribing}
                success={justSubscribed}
                loadingText="Subscribing…"
                successText="Subscribed"
                className="btn-gold !py-2 px-4 text-sm shrink-0"
              >
                Subscribe
              </ProgressButton>
            </form>
          )}
        </div>
      </div>
      <TicketStubFooter
        brand="Wear Out"
        company="Wear Out"
        year={new Date().getFullYear()}
        sections={sections}
        defaultSection={0}
        eyebrow={['New streetwear drops weekly', 'Cash on delivery · Pan-Pakistan', 'Bulk orders for shopkeepers & resellers']}
        headline={['Bold fits.', 'Clean lines.']}
        description="Premium streetwear built to make a statement — COD available across Pakistan, fast dispatch and easy exchange & return."
        cta={{ label: 'Shop the Collection', href: '/shirts/' }}
        linkGroups={[
          {
            title: 'Pages',
            links: [
              { label: 'Homepage', href: '/' },
              { label: 'About Us', href: '/about/' },
              { label: 'Contact', href: '/contact/' },
              { label: 'Track Order', href: '/track/' },
              { label: 'Return & Exchange', href: '/returns/' },
              { label: 'Wishlist', href: '/wishlist/' },
              { label: 'Bulk Orders', href: '/bulk-orders/' },
              { label: 'FAQ', href: '/faq/' },
              { label: 'Blog', href: '/blog/' },
            ],
          },
          { title: 'Connect', links: connect },
        ]}
        statusLabels={['Open', 'Closed']}
        statusCaption="Store Status"
        count={12480}
        countLabel="Orders Delivered"
        rate={0.4}
        blurb="Shop premium shirts, pants, winter wear, shoes, caps, watches, accessories and unstitched fabric. Cash on delivery everywhere in Pakistan, with bulk & reseller pricing for shopkeepers."
        legal={LEGAL}
        background="#2B2B2B"
        ink="#E8E8E8"
        muted="#9a9a9a"
        accent="#FF1F1F"
        accentDeep="#CC0000"
        accentInk="#ffffff"
      />
    </div>
  );
}

