// PROTOTYPE: три варианта страницы записи, переключение через ?variant=A|B|C на /book.
import { useState } from "react";

import { PrototypeSwitcher } from "../PrototypeSwitcher";
import { VariantA } from "./VariantA";
import { VariantB } from "./VariantB";
import { VariantC } from "./VariantC";

const variants = [
  { key: "A", name: "Мастер по шагам" },
  { key: "B", name: "Всё на одном экране" },
  { key: "C", name: "Лента дней с модалкой" },
];

export function BookPrototype({ initialVariant }: { initialVariant: string }) {
  const [variant, setVariant] = useState(
    variants.some((v) => v.key === initialVariant) ? initialVariant : "A",
  );

  const choose = (key: string) => {
    setVariant(key);
    const url = new URL(window.location.href);
    url.searchParams.set("variant", key);

    window.history.replaceState({}, "", url);
  };

  return (
    <>
      {variant === "A" && <VariantA />}
      {variant === "B" && <VariantB />}
      {variant === "C" && <VariantC />}
      <PrototypeSwitcher variants={variants} current={variant} onChange={choose} />
    </>
  );
}
