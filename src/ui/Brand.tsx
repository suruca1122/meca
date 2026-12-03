export const BRAND_SUBTITLE = 'IES Rey Don García · Departamento de Administración';

export default function Brand({ tag }: { tag?: string }) {
  return (
    <div className="brand">
      <div className="brand-logo" aria-hidden="true">M</div>
      <div>
        <div className="brand-name">
          Meca-Rey{tag && <span className="brand-tag">{tag}</span>}
        </div>
        <div className="brand-sub">{BRAND_SUBTITLE}</div>
      </div>
    </div>
  );
}
