import React from 'react';
import { Boxes, LayoutGrid, Shapes, ArrowRight } from 'lucide-react';
import { withBase } from '../../lib/withBase';

const categories = [
  {
    icon: Boxes,
    title: 'Estanterías modulares',
    description: 'Módulos que crecen contigo y se adaptan a cualquier espacio.',
    tag: 'B2C · STL',
    href: 'configurador',
    cta: 'Configurar estantería'
  },
  {
    icon: LayoutGrid,
    title: 'Organizadores a medida',
    description: 'Piezas para colecciones, escritorios y espacios de trabajo.',
    tag: 'B2C · Configurable',
    href: 'store',
    cta: 'Ver en la tienda'
  },
  {
    icon: Shapes,
    title: 'Decoración y figuras',
    description: 'Series de talleres y empresas de impresión 3D, listas para producir.',
    tag: 'B2B · Catálogo',
    href: 'store',
    cta: 'Ver en la tienda'
  }
];

export const ProductsSection: React.FC = () => {
  return (
    <section id="catalogo" className="bg-surface py-20 md:py-24 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl">
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">Catálogo</span>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-ink mt-3">
            Mobiliario impreso <span className="text-brand-strong">en 3D</span>
          </h2>
          <p className="text-base text-ink-muted max-w-2xl mt-4 leading-relaxed">
            Un escaparate para las empresas de impresión 3D: piezas modulares,
            personalización y archivos STL listos para fabricar bajo demanda.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-x-8 gap-y-10 mt-12">
          {categories.map((category, index) => {
            const Icon = category.icon;
            return (
              <div key={category.title} className="border-t border-line pt-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs tabular-nums text-ink-muted">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <Icon size={20} className="text-ink-muted" aria-hidden="true" />
                </div>
                <span className="block text-[11px] uppercase tracking-[0.14em] text-ink-muted mt-4">
                  {category.tag}
                </span>
                <h3 className="text-lg font-semibold text-ink mt-2">{category.title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed mt-2">{category.description}</p>
                <a
                  href={withBase(category.href)}
                  className="inline-flex items-center gap-1.5 mt-4 text-sm font-medium text-brand-strong hover:underline"
                >
                  {category.cta}
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
              </div>
            );
          })}
        </div>

        <div className="mt-12">
          <a
            href={withBase('store')}
            className="inline-flex items-center justify-center bg-action text-ink hover:bg-action-hover hover:text-white h-11 px-6 rounded-lg text-sm font-medium transition-colors"
          >
            Explorar la tienda
          </a>
        </div>
      </div>
    </section>
  );
};
