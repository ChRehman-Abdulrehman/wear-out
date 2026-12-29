import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import SEO from '../../components/SEO';
import api from '../../api';
import HeroSection from '../../components/HeroSection';

export default function HeroPage() {
  const { pathname } = useLocation();
  const pagePath = pathname.replace(/\/+$/, '') === '/hero' ? '/hero/' : '/home-page/';
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getProducts({ featured: 'true' })
      .then((res) => {
        const p = res.products || res;
        setProducts(p.slice(0, 20));
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <SEO
        title="Wear Out - Streetwear Hero"
        description="Streetwear that speaks. Bold fits, clean lines. Shop premium shirts, pants, winter wear, shoes, caps, watches, accessories & unstitched fabric."
        url={pagePath}
        robots="noindex, follow"
      />
      <HeroSection products={products} loading={loading} />
    </div>
  );
}