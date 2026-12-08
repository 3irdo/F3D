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
    <section id="nosotros" className="py-24 px-4 bg-background-base">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Plataforma Fraktal 3D</span>
          <h2 className="text-4xl md:text-5xl font-black text-primary-dark mt-3 mb-4 tracking-tight">
            Una plataforma, <span className="text-primary">dos modelos de negocio</span>
          </h2>
          <p className="text-lg md:text-xl text-text-secondary max-w-3xl mx-auto leading-relaxed">
            Fraktal 3D no fabrica el mobiliario: habilita digitalmente a empresas y usuarios.
            Centraliza comercio electrónico, personalización y gestión de pedidos para reducir
            el tiempo entre la solicitud y la producción de terceros.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="group bg-white p-7 rounded-2xl border border-slate-200/70 shadow-sm hover:shadow-lg hover:border-accent-yellow/60 transition-all duration-300"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 bg-primary/10 rounded-xl mb-5 group-hover:bg-accent-yellow/20 transition-colors">
                  <Icon size={28} className="text-primary" />
                </div>
                <h3 className="text-lg font-bold text-primary-dark mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-text-secondary leading-relaxed">{feature.description}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 rounded-2xl bg-primary-dark text-white p-8 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-accent-yellow text-xs font-bold uppercase tracking-[0.2em] mb-2">Para empresas de impresión 3D</p>
            <h3 className="text-2xl md:text-3xl font-bold">Abre tu tienda y vende mobiliario impreso en 3D.</h3>
          </div>
          <a
            href="#contacto"
            className="shrink-0 rounded-lg bg-accent-yellow hover:bg-secondary-light text-primary-dark font-bold px-6 py-3 text-center transition-colors"
          >
            Hablar con Fraktal 3D
          </a>
        </div>
      </div>
    </section>
  );
};
