import React, { useState } from 'react';
import { AppProviders } from '../components/providers/AppProviders';
import { Navbar } from '../components/navigation/Navbar';
import { ProductGrid } from '../components/store/ProductGrid';
import { ProductDetail } from '../components/store/ProductDetail';
import { CartDrawer } from '../components/store/CartDrawer';
import { ContactSection } from '../components/landing/ContactSection';
import { useCart } from '../context/CartContext';

export const StoreApp: React.FC = () => {
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <AppProviders>
      <Inner onCartClick={() => setCartOpen(true)} />
      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </AppProviders>
  );
};

const Inner: React.FC<{ onCartClick: () => void }> = ({ onCartClick }) => {
  const { totalItems } = useCart();
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [categoryName, setCategoryName] = useState<string | undefined>(undefined);

  const handleSelectProduct = (product: any, name?: string) => {
    setSelectedProduct(product);
    setCategoryName(name);
    window.scrollTo(0, 0);
  };

  const handleBack = () => {
    setSelectedProduct(null);
    setCategoryName(undefined);
    window.scrollTo(0, 0);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar
        isLanding={false}
        onCartClick={onCartClick}
        totalCartItems={totalItems}
        showNavLinks
      />
      <main className="mx-auto w-full max-w-7xl flex-grow px-4 pb-20 pt-8 md:pt-10">
        {selectedProduct ? (
          <ProductDetail
            product={selectedProduct}
            categoryName={categoryName}
            onBack={handleBack}
          />
        ) : (
          <ProductGrid onSelectProduct={handleSelectProduct} />
        )}
      </main>
      <ContactSection />
    </div>
  );
};
