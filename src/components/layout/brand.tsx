import Image from "next/image";

export function Brand({ eager = false }: { eager?: boolean }) {
  return <div className="brand">
    <Image className="brand-mark" src="/hospital-logo.png" alt="" width={42} height={42} unoptimized loading={eager ? "eager" : undefined} />
    <span>مدیریت بیمارستان</span>
  </div>;
}
