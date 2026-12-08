import React from 'react';
import { MapPin, Mail, MessageCircle, ArrowUpRight } from 'lucide-react';
import { withBase } from '../../lib/withBase';
import { BrandLogo } from '../ui/BrandLogo';

export const ContactSection: React.FC = () => {
  return (
    <section id="contacto" className="bg-ink text-white py-16 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-[1.3fr_1fr_1fr] gap-12 pb-14 border-b border-white/10">
          <div>
            <a href={withBase('')} aria-label="Fraktal 3D — inicio">
              <BrandLogo variant="dark" size="md" />
            </a>
            <p className="mt-5 text-sm leading-relaxed text-white/70 max-w-sm">
              Plataforma de comercio electrónico y personalización para empresas
              de impresión 3D. Del diseño a tu espacio, sin que Fraktal 3D sea el fabricante.
            </p>
            <div className="flex items-center gap-2 mt-6 text-sm text-white/70">
              <MapPin size={16} className="text-action" aria-hidden="true" />
              <span>Medellín, Antioquia — Colombia</span>
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/50 mb-4">Plataforma</h3>
            <ul className="space-y-2.5 text-sm">
              <li><a href={withBase('store')} className="text-white/70 hover:text-white transition-colors">Tienda de mobiliario</a></li>
              <li><a href={withBase('seguimiento')} className="text-white/70 hover:text-white transition-colors">Seguir pedido</a></li>
              <li><a href={withBase('configurador')} className="text-white/70 hover:text-white transition-colors">Configurador STL</a></li>
              <li><a href={withBase('register')} className="text-white/70 hover:text-white transition-colors">Para empresas 3D</a></li>
              <li><a href={withBase('login')} className="text-white/70 hover:text-white transition-colors">Iniciar sesión</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/50 mb-4">Contacto</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="mailto:contacto@fraktal3d.co" className="inline-flex items-center gap-2 text-white/70 hover:text-white transition-colors">
                  <Mail size={15} className="text-action" aria-hidden="true" />
                  contacto@fraktal3d.co
                </a>
              </li>
            </ul>
            <a href="mailto:contacto@fraktal3d.co" className="inline-flex items-center gap-2 mt-5 text-sm font-medium text-action hover:text-white transition-colors">
              Escríbenos
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/50">
          <p>© {new Date().getFullYear()} Fraktal 3D. Plataforma para empresas de impresión 3D.</p>
        </div>

        <a
          href="mailto:contacto@fraktal3d.co"
          aria-label="Contactar a Fraktal 3D"
          className="hidden sm:flex items-center justify-center fixed bottom-8 right-8 bg-action text-ink hover:bg-action-hover hover:text-white p-4 rounded-full transition-colors"
        >
          <MessageCircle size={24} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
};
