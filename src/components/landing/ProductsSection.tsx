import React from 'react';
import { Boxes, LayoutGrid, Shapes, ArrowRight } from 'lucide-react';
import { withBase } from '../../lib/withBase';

const categories = [
  {
    icon: Boxes,
    title: 'Estanterías modulares',
    description: 'Módulos que crecen contigo y se adaptan a cualquier espacio.',
    tag: 'B2C · STL'
  },
  {
    icon: LayoutGrid,
    title: 'Organizadores a medida',
    description: 'Piezas para colecciones, escritorios y espacios de trabajo.',
    tag: 'B2C · Configurable'
  },
  {
    icon: Shapes,
    title: 'Decoración y figuras',
    description: 'Series de talleres y empresas de impresión 3D, listas para producir.',
    tag: 'B2B · Catálogo'
  }
];

export const ProductsSection: React.FC = () => {
  return (
    <section id="catalogo" className="py-24 px-4 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Catálogo</span>
          <h2 className="text-4xl md:text-5xl font-black text-primary-dark mt-3 mb-4 tracking-tight">
            Mobiliario impreso <span className="text-primary">en 3D</span>
          </h2>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            Un escaparate para las empresas de impresión 3D: piezas modulares,
            personalización y archivos STL listos para fabricar bajo demanda.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {categories.map((category) => {
            const Icon = category.icon;
            return (
              <div
                key={category.title}
                className="group relative overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50 p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-primary/10 blur-2xl group-hover:bg-accent-yellow/20 transition-colors" />
                <div className="relative">
                  <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-primary text-white mb-6 shadow-sm">
                    <Icon size={28} />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">{category.tag}</span>
                  <h3 className="text-xl font-bold text-primary-dark mt-2 mb-3">{category.title}</h3>
                  <p className="text-sm text-text-secondary leading-relaxed">{category.description}</p>
                  <a
                    href={withBase('store')}
                    className="inline-flex items-center gap-1.5 mt-6 text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
                  >
                    Ver en la tienda
                    <ArrowRight size={15} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <a
            href={withBase('store')}
            className="inline-block bg-primary hover:bg-primary-light text-white font-semibold py-3 px-8 rounded-lg transition-colors"
          >
            Explorar la tienda
          </a>
        </div>
      </div>
    </section>
  );
};
