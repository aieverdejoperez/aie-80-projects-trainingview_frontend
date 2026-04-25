// CMP-R001.C002-ComparatorTease — banda CTA "Ver tabla comparativa ↓" (Figma 8458:465).
// Lazy-load anchor a #comparator section (deuda: PricingComparator real con xlsx data).

export function PricingComparatorTease() {
  return (
    <section
      className="flex w-[880px] flex-col items-center gap-[20px]"
      data-component-id="CMP-R001.C002-ComparatorTease"
      data-figma-node="8458:465"
    >
      <h2 className="text-center font-[family-name:var(--font-display)] text-[24px] font-bold text-[#1e3575]">
        ¿Necesitas comparar planes en detalle?
      </h2>
      <a
        href="#comparator"
        className="flex h-[48px] w-[280px] items-center justify-center gap-2 rounded-[8px] border-[1.5px] border-[#1e3575] bg-white px-[24px] text-[15px] font-semibold text-[#1e3575] transition-colors duration-150 ease-out hover:bg-[#1e3575]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
      >
        Ver tabla comparativa <span aria-hidden="true">↓</span>
      </a>
    </section>
  );
}
