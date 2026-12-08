import React from 'react';
import { Store, Boxes, Download, Workflow } from 'lucide-react';

export const AboutSection: React.FC = () => {
  const features = [
    {
      icon: Store,
      title: 'Tiendas B2B',
      description: 'E-commerce listo para empresas de impresión 3D: catálogo, pedidos y seguimiento en un solo lugar.'
    },
    {
      icon: Boxes,
      title: 'Catálogo modular',
      description: 'Mobiliario impreso en 3D organizado por empresa, categoría y disponibilidad.'
    },
    {
      icon: Download,
      title: 'STL listo para imprimir',
      description: 'El configurador B2C genera un archivo STL de estanterías modulares a la medida.'
    },
    {
      icon: Workflow,
      title: 'Fabricación conectada',
      description: 'Conecta la solicitud del cliente con talleres y empresas de impresión bajo demanda.'
    }
  ];

  return (
    <section id="nosotros" className="bg-canvas py-20 md:py-24 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl">
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">Plataforma Fraktal 3D</span>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-ink mt-3">
            Una plataforma, <span className="text-brand-strong">dos modelos de negocio</span>
          </h2>
          <p className="text-base text-ink-muted max-w-2xl mt-4 leading-relaxed">
            Fraktal 3D no fabrica el mobiliario: habilita digitalmente a empresas y usuarios.
            Centraliza comercio electrónico, personalización y gestión de pedidos para reducir
            el tiempo entre la solicitud y la producción de terceros.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10 mt-12">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div key={index} className="border-t border-line pt-5">
                <Icon size={20} className="text-ink-muted" aria-hidden="true" />
                <h3 className="text-base font-semibold text-ink mt-3">
                  {feature.title}
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed mt-2">{feature.description}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-14 bg-ink text-white rounded-xl p-8 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/50 mb-2">Para empresas de impresión 3D</p>
            <h3 className="text-2xl md:text-3xl font-semibold tracking-tight">Abre tu tienda y vende mobiliario impreso en 3D.</h3>
          </div>
          <a
            href="#contacto"
            className="shrink-0 inline-flex items-center justify-center bg-action text-ink hover:bg-action-hover hover:text-white h-11 px-6 rounded-lg text-sm font-medium transition-colors"
          >
            Hablar con Fraktal 3D
          </a>
        </div>
      </div>
    </section>
  );
};
