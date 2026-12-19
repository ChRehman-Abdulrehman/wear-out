import { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { FAQS } from '../data/faqs.mjs';


export default function FAQ() {
  const [openIdx, setOpenIdx] = useState(null);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <SEO
        title="FAQ | Delivery, COD, Sizing & Returns | Wear Out Pakistan"
        description="Find answers to common questions about Wear Out orders, cash on delivery, delivery, sizes, returns, exchanges and bulk orders across Pakistan and online shopping."
        url="/faq/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQS.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.a,
            },
          })),
        }}
      />

      <h1 className="font-display text-4xl sm:text-5xl text-metallic tracking-wider mb-2">FAQ</h1>
      <p className="text-slate-500 mb-8">Frequently asked questions about Wear Out.</p>

      <div className="space-y-3">
        {FAQS.map((faq, i) => (
          <div key={i} className="bg-white border border-gold/20 rounded-xl overflow-hidden">
            <button
              onClick={() => setOpenIdx(openIdx === i ? null : i)}
              className="w-full flex items-center justify-between px-5 py-4 text-left"
            >
              <span className="font-medium text-ink pr-4">{faq.q}</span>
              <span className={`text-gold text-xl transition-transform duration-200 ${openIdx === i ? 'rotate-45' : ''}`}>+</span>
            </button>
            {openIdx === i && (
              <div className="px-5 pb-4 text-slate-600 text-sm leading-relaxed border-t border-slate-100 pt-3">
                {faq.a}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-12 text-center">
        <p className="text-slate-500 mb-4">Still have questions?</p>
        <Link to="/contact/" className="btn-gold inline-block px-8 py-3 text-sm font-semibold tracking-wider uppercase">
          Contact Us
        </Link>
      </div>
    </div>
  );
}
