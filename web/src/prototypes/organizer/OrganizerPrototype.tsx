// PROTOTYPE: три варианта кабинета организатора, /organizer?variant=A|B|C, пустые состояния — &empty=1.
import { useState } from "react";

import { PrototypeSwitcher } from "../PrototypeSwitcher";
import { VariantA } from "./VariantA";
import { VariantB } from "./VariantB";
import { VariantC } from "./VariantC";

const variants = [
  { key: "A", name: "Вкладки и таблицы" },
  { key: "B", name: "Секции на одной странице" },
  { key: "C", name: "Аккордеон и шкала времени" },
];

export function OrganizerPrototype({ initialVariant }: { initialVariant: string }) {
  const [variant, setVariant] = useState(
    variants.some((v) => v.key === initialVariant) ? initialVariant : "A",
  );
  const empty = new URLSearchParams(window.location.search).get("empty") === "1";

  const choose = (key: string) => {
    setVariant(key);
    const url = new URL(window.location.href);
    url.searchParams.set("variant", key);
    window.history.replaceState({}, "", url);
  };

  return (
    <>
      {variant === "A" && <VariantA empty={empty} />}
      {variant === "B" && <VariantB empty={empty} />}
      {variant === "C" && <VariantC empty={empty} />}
      <PrototypeSwitcher variants={variants} current={variant} onChange={choose} />
    </>
  );
}
