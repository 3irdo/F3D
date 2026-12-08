import React from 'react';
import { MapPin, Mail, MessageCircle, Instagram, Linkedin, ArrowUpRight } from 'lucide-react';
import { withBase } from '../../lib/withBase';
import { BrandLogo } from '../ui/BrandLogo';

export const ContactSection: React.FC = () => {
  return (
    <section id="contacto" className="py-20 px-4 bg-primary-dark text-white">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-[1.3fr_1fr_1fr] gap-12 pb-14 border-b border-white/10">
          <div>
            <a href={withBase('')} aria-label="Fraktal 3D — inicio">
              <BrandLogo variant="dark" size="md" />
            </a>
            <p className="mt-5 text-sm leading-relaxed text-blue-100 max-w-sm">
              Plataforma de comercio electrónico y personalización para empresas
              de impresión 3D. Del diseño a tu espacio, sin que Fraktal 3D sea el fabricante.
            </p>
            <div className="flex items-center gap-2 mt-6 text-sm text-blue-100">
              <MapPin size={16} className="text-accent-yellow" />
              <span>Medellín, Antioquia — Colombia</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-accent-yellow mb-4">Plataforma</h3>
            <ul className="space-y-2.5 text-sm">
              <li><a href={withBase('store')} className="text-blue-100 hover:text-accent-yellow transition-colors">Tienda de mobiliario</a></li>
              <li><a href={withBase('store')} className="text-blue-100 hover:text-accent-yellow transition-colors">Configurador STL</a></li>
              <li><a href={withBase('register')} className="text-blue-100 hover:text-accent-yellow transition-colors">Para empresas 3D</a></li>
              <li><a href={withBase('login')} className="text-blue-100 hover:text-accent-yellow transition-colors">Iniciar sesión</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-accent-yellow mb-4">Contacto</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="mailto:contacto@fraktal3d.co" className="inline-flex items-center gap-2 text-blue-100 hover:text-accent-yellow transition-colors">
                  <Mail size={15} />
                  contacto@fraktal3d.co
                </a>
              </li>
              <li>
                <a href="#" className="inline-flex items-center gap-2 text-blue-100 hover:text-accent-yellow transition-colors">
                  <Instagram size={15} />
                  Instagram
                </a>
              </li>
              <li>
                <a href="#" className="inline-flex items-center gap-2 text-blue-100 hover:text-accent-yellow transition-colors">
                  <Linkedin size={15} />
                  LinkedIn
                </a>
              </li>
            </ul>
            <a href="mailto:contacto@fraktal3d.co" className="inline-flex items-center gap-2 mt-5 text-sm font-semibold text-accent-yellow hover:text-secondary-light transition-colors">
              Escríbenos
              <ArrowUpRight size={15} />
            </a>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-blue-200">
          <p>© {new Date().getFullYear()} Fraktal 3D. Plataforma para empresas de impresión 3D.</p>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-accent-yellow transition-colors">Privacidad</a>
            <a href="#" className="hover:text-accent-yellow transition-colors">Términos</a>
            <a href="#" className="hover:text-accent-yellow transition-colors">Cookies</a>
          </div>
        </div>

        <a
          href="mailto:contacto@fraktal3d.co"
          aria-label="Contactar a Fraktal 3D"
          className="hidden sm:flex fixed bottom-8 right-8 bg-accent-yellow hover:bg-secondary-light text-primary-dark p-4 rounded-full shadow-brand transition-colors"
        >
          <MessageCircle size={24} />
        </a>
      </div>
    </section>
  );
};
