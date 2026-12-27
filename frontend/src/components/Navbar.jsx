import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../lib/wishlist';
import { useCategories } from '../context/CategoryContext';
import { useAdminAuth } from '../context/AdminAuth';
import { categoryUrl } from '../categories';

function DropdownChevron({ open }) {
  return (
    <svg
      className={`ml-1 h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
    </svg>
  );
}

function NavDropdown({
  id,
  label,
  to,
  links,
  children,
  align = 'left',
  widthClass = 'min-w-[140px]',
  openMenu,
  setOpenMenu,
  setOpen,
  menuRefs,
  dropdownBtn,
}) {
  const isOpen = openMenu === id;
  return (
    <div
      className="relative flex items-center"
      data-nav-item
      onMouseEnter={() => setOpenMenu(id)}
      onMouseLeave={() => setOpenMenu(null)}
      onFocusCapture={() => setOpenMenu(id)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpenMenu(null);
      }}
    >
      {to && (
        <NavLink
          to={to}
          end
          className={({ isActive }) => `${dropdownBtn} ${isActive ? 'bg-[#FF1F1F] text-white font-semibold' : ''}`}
          onClick={() => { setOpenMenu(null); setOpen(false); }}
        >
          {label}
        </NavLink>
      )}
      <button
        type="button"
        className={`${dropdownBtn} ${to ? '!px-1.5 -ml-1' : ''}`}
        aria-label={to ? `Show ${label} menu` : undefined}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-controls={`nav-menu-${id}`}
        onClick={() => setOpenMenu(isOpen ? null : id)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpenMenu(null);
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpenMenu(id);
            requestAnimationFrame(() => {
              menuRefs.current[id]?.querySelector('a')?.focus();
            });
          }
        }}
      >
        {!to && label}
        <DropdownChevron open={isOpen} />
      </button>
      <div
        id={`nav-menu-${id}`}
        ref={(node) => { menuRefs.current[id] = node; }}
        className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} top-full pt-1 z-50 ${isOpen ? 'block' : 'hidden'}`}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpenMenu(null);
            event.currentTarget.closest('[data-nav-item]')?.querySelector('button')?.focus();
          }
        }}
      >
        <div className={`bg-[#2B2B2B] border border-white/10 rounded-md shadow-lg py-1 ${widthClass}`}>
          {children || links.map((link) => (
            <Link
              key={`${link.to}-${link.label}`}
              to={link.to}
              onClick={() => { setOpenMenu(null); setOpen(false); }}
              className="block whitespace-nowrap px-3 py-1.5 text-sm text-[#E8E8E8]/85 hover:bg-white/10 hover:text-white focus:bg-white/10 focus:text-white focus:outline-none"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Navbar() {
  const { count } = useCart();
  const { count: wishCount } = useWishlist();
  const { categories } = useCategories();
  const { isAuthenticated } = useAdminAuth();
  const [open, setOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileGroup, setMobileGroup] = useState(null);
  const [query, setQuery] = useState('');
  const menuRefs = useRef({});
  const navigate = useNavigate();

  const onSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      navigate(`/search?q=${encodeURIComponent(q)}`);
      setOpen(false);
    }
  };

  const primaryCategories = categories.filter(
    (cat) => cat.navGroup !== 'accessories' && cat.showInNav !== false
  );
  const accessoryCategories = categories.filter(
    (cat) => cat.navGroup === 'accessories'
  );
  const clothCategories = primaryCategories.filter((cat) => cat.children?.length > 0);

  const linkClass = ({ isActive }) =>
    `px-3 py-1.5 text-xs uppercase tracking-wide rounded-md transition-all duration-200 whitespace-nowrap h-[31px] flex items-center ${
      isActive
        ? 'bg-[#FF1F1F] text-white font-semibold'
        : 'text-[#E8E8E8]/75 hover:text-white hover:bg-white/10'
    }`;

  const dropdownBtn =
    'px-3 py-1.5 text-xs uppercase tracking-wide rounded-md transition-all duration-200 whitespace-nowrap h-[31px] flex items-center text-[#E8E8E8]/75 hover:text-white hover:bg-white/10';

  const dropdownProps = { openMenu, setOpenMenu, setOpen, menuRefs, dropdownBtn };

  return (
    <header className="sticky top-0 z-50 bg-[#2B2B2B]/95 backdrop-blur border-b border-[#FF1F1F]/25">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16 nav-shell">
        <Link to="/" className="flex items-center gap-2" aria-label="Wear Out home">
          <img src="/assets/logo.webp" alt="Wearout - Premium Streetwear in Pakistan" className="h-11 w-auto" fetchpriority="high" />
        </Link>

        <nav className="hidden md:flex items-center gap-1.5" aria-label="Main navigation">
          <NavLink to="/" end className={linkClass}>
            Home Page
          </NavLink>

          {primaryCategories.map((cat) =>
            cat.children?.length > 0 ? (
              <NavDropdown
                {...dropdownProps}
                key={cat.slug}
                id={cat.slug}
                label={cat.label}
                to={categoryUrl(cat)}
                widthClass="min-w-[190px]"
              >
                <NavLink
                  to={categoryUrl(cat)}
                  onClick={() => { setOpenMenu(null); setOpen(false); }}
                  className="block px-3 py-1.5 text-sm text-white/95 hover:bg-white/10 focus:bg-white/10 focus:outline-none border-b border-white/10 mb-1"
                >
                  All {cat.label}
                </NavLink>
                {cat.children.map((child) => (
                  <NavLink
                    key={child.slug}
                    to={categoryUrl(cat, child)}
                    onClick={() => { setOpenMenu(null); setOpen(false); }}
                    className="block px-3 py-1.5 text-sm text-[#E8E8E8]/85 hover:bg-white/10 hover:text-white focus:bg-white/10 focus:text-white focus:outline-none"
                  >
                    {child.label}
                  </NavLink>
                ))}
              </NavDropdown>
            ) : (
              <NavLink key={cat.slug} to={categoryUrl(cat)} className={linkClass}>
                {cat.label}
              </NavLink>
            )
          )}

          {accessoryCategories.length > 0 && (
            <NavDropdown
              {...dropdownProps}
              id="accessories"
              label="Accessories"
              links={accessoryCategories.map((cat) => ({ to: categoryUrl(cat), label: cat.label }))}
            />
          )}

          <NavDropdown
            {...dropdownProps}
            id="about"
            label="About"
            links={[
              { to: '/about/', label: 'About' },
              { to: '/contact/', label: 'Contact' },
              { to: '/blog/', label: 'Blog' },
              { to: '/track/', label: 'Track Order' },
              { to: '/returns/', label: 'Return & Exchange' },
            ]}
          />

          <NavLink to="/bulk-orders/" className={linkClass}>
            Bulk Orders
          </NavLink>
        </nav>

        <form onSubmit={onSearch} className="hidden md:flex items-center ml-4" role="search">
          <label htmlFor="nav-search" className="sr-only">Search products</label>
          <input
            id="nav-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products…"
            className="w-40 lg:w-56 rounded-md border border-white/20 bg-white/5 text-[#E8E8E8] placeholder:text-[#E8E8E8]/40 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF1F1F]/60 focus:border-[#FF1F1F]"
          />
        </form>

        <div className="flex items-center gap-3 ml-3">
          <Link to="/wishlist/" className="relative text-[#E8E8E8] hover:text-[#FF1F1F] transition-colors" aria-label="Wishlist">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
            </svg>
            {wishCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-[#FF1F1F] text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                {wishCount}
              </span>
            )}
          </Link>
          <Link to="/cart/" className="relative text-[#E8E8E8] hover:text-[#FF1F1F] transition-colors" aria-label="Cart">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {count > 0 && (
              <span className="absolute -top-2 -right-2 bg-[#FF1F1F] text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                {count}
              </span>
            )}
          </Link>
          {isAuthenticated && (
            <Link to="/admin" className="text-sm text-[#E8E8E8]/80 hover:text-[#FF1F1F] transition-colors hidden sm:block">
              Admin
            </Link>
          )}
          <button
            type="button"
            className="md:hidden text-[#E8E8E8]"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="md:hidden bg-[#2B2B2B] border-t border-white/10 px-4 py-3 max-h-[calc(100vh-4rem)] overflow-y-auto">
          <form onSubmit={onSearch} className="mb-3" role="search">
            <label htmlFor="mobile-search" className="sr-only">Search products</label>
            <input
              id="mobile-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products…"
              className="w-full rounded-md border border-white/20 bg-white/5 text-[#E8E8E8] placeholder:text-[#E8E8E8]/40 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF1F1F]/60 focus:border-[#FF1F1F]"
            />
          </form>
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
              Home Page
            </NavLink>

            {primaryCategories.map((cat) => {
              const hasChildren = cat.children?.length > 0;
              const isExpanded = mobileGroup === cat.slug;
              if (!hasChildren) {
                return (
                  <NavLink key={cat.slug} to={categoryUrl(cat)} className={linkClass} onClick={() => setOpen(false)}>
                    {cat.label}
                  </NavLink>
                );
              }
              return (
                <div key={cat.slug}>
                  <div className="flex items-center gap-1">
                    <NavLink
                      to={categoryUrl(cat)}
                      end
                      className={linkClass}
                      onClick={() => { setOpen(false); setMobileGroup(null); }}
                    >
                      {cat.label}
                    </NavLink>
                    <button
                      type="button"
                      className={`${linkClass({ isActive: false })} !px-2`}
                      aria-label={`Show ${cat.label} subcategories`}
                      aria-expanded={isExpanded}
                      aria-controls={`mobile-${cat.slug}`}
                      onClick={() => setMobileGroup(isExpanded ? null : cat.slug)}
                    >
                      <DropdownChevron open={isExpanded} />
                    </button>
                  </div>
                  {isExpanded && (
                    <div id={`mobile-${cat.slug}`} className="pl-3 border-l border-white/10 ml-3 my-1 flex flex-col gap-1">
                      <NavLink to={categoryUrl(cat)} end className={linkClass} onClick={() => setOpen(false)}>
                        All {cat.label}
                      </NavLink>
                      {cat.children.map((child) => (
                        <NavLink key={child.slug} to={categoryUrl(cat, child)} className={linkClass} onClick={() => setOpen(false)}>
                          {child.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {accessoryCategories.length > 0 && (
              <div>
                <button
                  type="button"
                  className={`${linkClass({ isActive: false })} w-full justify-between`}
                  aria-expanded={mobileGroup === 'accessories'}
                  aria-controls="mobile-accessories"
                  onClick={() => setMobileGroup(mobileGroup === 'accessories' ? null : 'accessories')}
                >
                  Accessories
                  <DropdownChevron open={mobileGroup === 'accessories'} />
                </button>
                {mobileGroup === 'accessories' && (
                  <div id="mobile-accessories" className="pl-3 border-l border-white/10 ml-3 my-1 flex flex-col gap-1">
                    {accessoryCategories.map((cat) => (
                      <NavLink key={cat.slug} to={categoryUrl(cat)} className={linkClass} onClick={() => setOpen(false)}>
                        {cat.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )}

            <NavLink to="/bulk-orders/" className={linkClass} onClick={() => setOpen(false)}>
              Bulk Orders
            </NavLink>
            <div className="mt-1 border-t border-white/10 pt-1">
              <p className="px-2 py-1 text-[11px] uppercase tracking-widest text-white/40">About</p>
              <NavLink to="/about/" className={linkClass} onClick={() => setOpen(false)}>About</NavLink>
              <NavLink to="/contact/" className={linkClass} onClick={() => setOpen(false)}>Contact</NavLink>
              <NavLink to="/blog/" className={linkClass} onClick={() => setOpen(false)}>Blog</NavLink>
              <NavLink to="/track/" className={linkClass} onClick={() => setOpen(false)}>Track Order</NavLink>
              <NavLink to="/returns/" className={linkClass} onClick={() => setOpen(false)}>Return & Exchange</NavLink>
              <NavLink to="/wishlist/" className={linkClass} onClick={() => setOpen(false)}>Wishlist</NavLink>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
