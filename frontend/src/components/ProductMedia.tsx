import { AccessoryIcon } from "./AccessoryIcon";
import { LaptopArt } from "./LaptopArt";

/** Real photo when the admin uploaded one, otherwise the stylised illustration. */
export function LaptopMedia({
  slug, brand, model, color, images, className = "", imageClassName = "",
}: {
  slug: string; brand: string; model?: string; color: string; images?: string[]; className?: string; imageClassName?: string;
}) {
  if (images && images.length > 0) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={images[0]} alt={`${brand} ${model ?? ""}`} loading="lazy" className={`object-cover ${imageClassName}`} />
    );
  }
  return <LaptopArt id={slug} brand={brand} model={model} color={color} className={className} />;
}

export function AccessoryMedia({ image, icon, name, size = "md" }: { image?: string; icon: string; name: string; size?: "sm" | "md" | "lg" }) {
  const box = { sm: "size-12 rounded-xl", md: "size-full rounded-2xl", lg: "size-full rounded-3xl" }[size];
  const iconSize = { sm: "size-6", md: "size-14", lg: "size-24" }[size];
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt={name} loading="lazy" className={`${box} object-cover`} />;
  }
  return (
    <span className={`${box} grid place-items-center bg-gradient-to-br from-brand-50 to-sky-50 text-brand-500`}>
      <AccessoryIcon name={icon} className={iconSize} />
    </span>
  );
}
